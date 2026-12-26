"""시간이 없는 가사(music/곡 제목.lrc 에 글자만 있는 것)를 노래에 맞춰 자동으로 시간을 넣는다.

배포 때 GitHub Actions 가 실행한다. 손으로 할 때:
  python scripts/sync_lyrics.py --list          시간이 없는 가사 파일 보기
  python scripts/sync_lyrics.py --model 폴더     시간 넣기 (폴더: model.int8.onnx, tokens.txt)

방법: 음성 인식 모델(SenseVoice)이 0.06초마다 내는 글자 확률에, 이미 아는 가사를 순서대로 끼워 맞춘다(CTC 정렬).
그래서 가사는 노래에 나오는 순서대로, 반복되는 후렴도 모두 적혀 있어야 한다.
"""
import argparse
import pathlib
import re
import subprocess
import sys

MUSIC = pathlib.Path(__file__).resolve().parent.parent / "music"
AUDIO = (".mp3", ".m4a", ".aac", ".ogg", ".oga", ".wav", ".flac", ".opus", ".webm")
STEP = 0.06   # 모델이 내는 한 칸의 길이(초)
LEAD = 0.45   # 부르기 조금 전에 가사가 보이게
TIMED = re.compile(r"\[\d+:\d+(?:\.\d+)?\]")


def pending():
    for lrc in sorted(MUSIC.glob("*.lrc")):
        text = lrc.read_text(encoding="utf-8-sig")
        audio = next((a for e in AUDIO if (a := lrc.with_name(lrc.stem + e)).exists()), None)
        if audio and not TIMED.search(text) and lyric_lines(text):
            yield lrc, audio, text


def lyric_lines(text):
    out = []
    for line in text.splitlines():
        line = re.sub(r"\[[^\]]*\]", "", line).strip()  # [Chorus] 같은 표시는 부르는 말이 아니다
        if re.search(r"[A-Za-z0-9가-힣]", line):
            out.append(line)
    return out


class Aligner:
    def __init__(self, folder):
        import numpy as np
        import onnxruntime as ort
        self.np = np
        self.sess = ort.InferenceSession(str(folder / "model.int8.onnx"))
        meta = self.sess.get_modelmeta().custom_metadata_map
        self.mean = np.array([float(v) for v in meta["neg_mean"].split(",")], "f")
        self.std = np.array([float(v) for v in meta["inv_stddev"].split(",")], "f")
        self.ids = {}
        for line in (folder / "tokens.txt").read_text(encoding="utf-8").splitlines():
            piece, n = line.rsplit(" ", 1)
            self.ids[piece] = int(n)

    def tokens(self, line):
        out = []
        for w in re.findall(r"[A-Za-z']+|[가-힣]|\d", line):
            if re.match(r"[A-Za-z']", w):  # 영어는 가장 긴 조각부터
                w, i = "▁" + w.lower(), 0
                while i < len(w):
                    j = next((j for j in range(len(w), i, -1) if w[i:j] in self.ids), None)
                    if j:
                        out.append([self.ids[w[i:j]]])
                    i = j or i + 1
            else:
                v = [self.ids[t] for t in (w, "▁" + w) if t in self.ids]
                if v:
                    out.append(v)
        return out

    def scores(self, audio, lang=12):
        """0.06초마다 각 글자의 로그 확률. audio: 파일 또는 16kHz 소리 배열. lang: 12 한국어, 4 영어"""
        import kaldi_native_fbank as knf
        np = self.np
        pcm = audio if isinstance(audio, np.ndarray) else np.frombuffer(subprocess.run(
            ["ffmpeg", "-v", "error", "-i", str(audio), "-vn", "-ar", "16000", "-ac", "1", "-f", "f32le", "-"], capture_output=True, check=True).stdout, "f")
        opt = knf.FbankOptions()
        opt.frame_opts.dither, opt.frame_opts.window_type, opt.frame_opts.samp_freq = 0, "hamming", 16000
        opt.frame_opts.snip_edges, opt.mel_opts.num_bins = False, 80
        fb = knf.OnlineFbank(opt)
        fb.accept_waveform(16000, (pcm * 32768).tolist())
        fb.input_finished()
        f = np.stack([fb.get_frame(i) for i in range(fb.num_frames_ready)])
        f = (np.stack([f[i * 6:i * 6 + 7].reshape(-1) for i in range((len(f) - 7) // 6 + 1)]) + self.mean) * self.std
        out, size, pad = [], 250, 60  # 15초씩, 앞뒤 3.6초를 겹쳐서
        for i in range(0, len(f), size):
            a = max(0, i - pad)
            x = f[a:i + size + pad]
            y = self.sess.run(None, {"x": x[None].astype("f"), "x_length": np.array([len(x)], "int32"),
                                     "language": np.array([lang], "int32"), "text_norm": np.array([15], "int32")})[0][0][4:]
            y = y - y.max(-1, keepdims=True)
            y = y - np.log(np.exp(y).sum(-1, keepdims=True))
            out.append(y[i - a:i - a + size])
        return np.concatenate(out)

    def align(self, y, toks):
        """글자마다 (시작 칸, 끝 칸)."""
        np = self.np
        n, frames = len(toks), len(y)
        if frames < 2 * n:
            raise ValueError("노래에 비해 가사가 너무 길어요")
        e = np.maximum(np.stack([y[:, v].max(1) for v in toks], 1), -12)
        blank = np.maximum(y[:, 0], -4.0)  # 가사에 없는 소리(애드리브·코러스)는 적은 벌점으로 지나간다
        same = [j for j in range(3, 2 * n + 1, 2) if toks[j // 2] == toks[j // 2 - 1]]
        s = np.full(2 * n + 1, -1e9)
        s[0], s[1] = blank[0], e[0, 0]
        back, em = np.zeros((frames, 2 * n + 1), "i1"), np.empty(2 * n + 1)
        for t in range(1, frames):
            em[0::2], em[1::2] = blank[t], e[t]
            one, two = np.r_[-1e9, s[:-1]], np.r_[-1e9, -1e9, s[:-2]]
            two[0::2] = -1e9
            two[same] = -1e9
            z = np.stack([s, one, two])
            back[t] = z.argmax(0)
            s = z.max(0) + em
        j = 2 * n if s[2 * n] > s[2 * n - 1] else 2 * n - 1
        start, end = {}, {}
        for t in range(frames - 1, -1, -1):
            if j % 2:
                start[j // 2] = t
                end.setdefault(j // 2, t)
            j -= int(back[t][j])
        return [(start[i], end[i]) for i in range(n)]

    def sync(self, audio, text):
        """[(초, 가사)] — 오래 쉬는 곳에는 빈 줄을 넣어 자막을 지운다."""
        lines, toks, owner = lyric_lines(text), [], []
        for k, line in enumerate(lines):
            for t in self.tokens(line):
                toks.append(t)
                owner.append(k)
        if not toks:
            raise ValueError("맞출 수 있는 글자가 없어요")
        y = self.scores(audio)
        span = {}
        for k, (a, b) in zip(owner, self.align(y, toks)):
            span[k] = (span.get(k, (a,))[0], b)
        out, last, stop = [], 0.0, None
        for k, line in enumerate(lines):
            at = max(last, span[k][0] * STEP - LEAD) if k in span else last
            if stop is not None and at - stop > 6:
                out.append((stop + 2, ""))
            out.append((at, line))
            last = at + 0.01
            stop = span[k][1] * STEP if k in span else stop
        if stop is not None and len(y) * STEP - stop > 6:
            out.append((stop + 2, ""))
        return out


def stamp(sec):
    c = round(sec * 100)
    return f"[{c // 6000:02d}:{c // 100 % 60:02d}.{c % 100:02d}]"


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--list", action="store_true")
    p.add_argument("--model", type=pathlib.Path)
    a = p.parse_args()
    todo = list(pending())
    if a.list:
        for lrc, *_ in todo:
            print(lrc.name)
        return
    if not todo:
        return
    al, bad = Aligner(a.model), 0
    for lrc, audio, text in todo:
        try:
            rows = al.sync(audio, text)
        except Exception as e:  # 한 곡이 안 돼도 나머지는 계속한다
            print(f"::warning::{lrc.name}: 가사 시간을 맞추지 못했어요 ({e})")
            bad += 1
            continue
        lrc.write_text("".join(f"{stamp(t)}{w}\n" for t, w in rows), encoding="utf-8")
        print(f"{lrc.name}: {len(rows)}줄")
    sys.exit(1 if bad == len(todo) else 0)


if __name__ == "__main__":
    main()
