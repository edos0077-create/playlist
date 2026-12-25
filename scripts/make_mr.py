"""곡에서 목소리를 빼 노래방 반주(MR)를 만들고, 뺀 목소리에서 멜로디(음 높이)를 뽑는다. 노래방(karaoke.html)이 쓴다.

  python scripts/make_mr.py --model 모델.onnx --out mr [--limit 초]
  python scripts/make_mr.py --check --out mr    (만들지 않고, 바뀌거나 내린 곡의 옛 파일만 지운다. 만들 곡 수를 todo=개수 로 찍는다)
배포할 때는 mr 브랜치에 모아 둔 것을 가져다 쓰고, 빠진 곡은 배포가 끝난 뒤 만들어 다시 배포한다 (.github/workflows/deploy.yml).
곡마다 mr/<곡 id>.m4a (반주) 와 mr/<곡 id>.json ({"h": 음악 파일 해시, "n": [[시작, 길이, 음 높이(MIDI)], ...]}) 을 만든다.
이미 있고 음악 파일이 그대로면 건너뛰고, 목록에 없는 곡의 파일은 지운다. 새로 만든 곡이 있으면 마지막 줄에 new=개수 를 찍는다.
music/곡이름.mr.m4a 처럼 진짜 반주 파일을 넣어 두면 그것을 쓴다 (멜로디는 원곡 - 반주에서 뽑는다).
--words 폴더 를 주면 노래를 듣고 가사의 글자마다 부르는 시각을 찾아 같은 json 에 "w" 로 넣는다 (word_times.py. "wh": 가사 해시).
무한성 스킨의 비파가 혼자 칠 음은 "b", 노래와 함께 칠 음은 "bd", 아래를 받치는 거문고의 음은 "bl" (조율 어긋남 "bt", 판 "bh") 에 넣는다 (biwa.py).
박자는 "g" [첫 마디 박 번호, 첫 박(ms), 다음 박까지(ms), ...] (판 "gh") 에 넣는다. 노래방 탬버린과 조명이 쓴다.
모델: UVR-MDX-NET-Inst_HQ_4 (k2-fsa/sherpa-onnx 배포본)
"""
import argparse
import hashlib
import json
import pathlib
import subprocess
import time

import numpy as np

from song_levels import ROOT, ffmpeg, song_id
import biwa
from word_times import Aligner, parts, voice_of, word_times, words_hash

SR, HOP, DIM_T = 44100, 1024, 256
VER = "1"  # 만드는 방법을 바꾸면 올린다 (모두 새로 만든다)


def decode(path) -> np.ndarray:
    raw = subprocess.run([ffmpeg(), "-v", "error", "-i", str(path), "-vn", "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"], check=True, capture_output=True).stdout
    return np.frombuffer(raw, "<f4").reshape(-1, 2).T.copy()


def split(ses, x: np.ndarray, nfft: int, dim_f: int) -> np.ndarray:
    """목소리를 뺀 소리. 조각 앞뒤를 겹쳐 잘라 이음매가 들리지 않게 한다."""
    trim, size = nfft // 2, HOP * (DIM_T - 1)
    gen, n = size - 2 * trim, x.shape[1]
    w = np.hanning(nfft + 1)[:-1].astype("f")
    pad = np.concatenate([np.zeros((2, trim), "f"), x, np.zeros((2, gen + size), "f")], 1)
    norm = np.zeros(size + nfft, "f")
    for i in range(DIM_T):
        norm[i * HOP:i * HOP + nfft] += w * w
    out = np.zeros((2, n + gen), "f")
    for s in range(0, n, gen):
        c = np.pad(pad[:, s:s + size], ((0, 0), (nfft // 2, nfft // 2)), mode="reflect")
        fr = np.lib.stride_tricks.sliding_window_view(c, nfft, axis=1)[:, ::HOP][:, :DIM_T] * w
        f = np.fft.rfft(fr, axis=2)[:, :, :dim_f].transpose(0, 2, 1)
        spec = np.stack([f[0].real, f[0].imag, f[1].real, f[1].imag]).astype("f")[None]
        spec[:, :, :3] = 0
        y = ses.run(None, {ses.get_inputs()[0].name: spec})[0][0]
        g = np.zeros((2, DIM_T, nfft // 2 + 1), "complex64")
        g[0, :, :dim_f], g[1, :, :dim_f] = (y[0] + 1j * y[1]).T, (y[2] + 1j * y[3]).T
        t = np.fft.irfft(g, nfft, axis=2).astype("f") * w
        o = np.zeros((2, size + nfft), "f")
        for i in range(DIM_T):
            o[:, i * HOP:i * HOP + nfft] += t[:, i]
        o = (o / np.maximum(norm, 1e-6))[:, nfft // 2:nfft // 2 + size]
        out[:, s:s + gen] = o[:, trim:trim + gen]
    return out[:, :n]


def melody(voice: np.ndarray) -> list:
    """목소리의 음 높이를 [시작 초, 길이 초, MIDI] 음표로 묶는다."""
    k, sr = 4, SR // 4
    m = voice.mean(0)
    m = m[:len(m) // k * k].reshape(-1, k).mean(1)
    N, hop = 1024, 256
    fr = np.lib.stride_tricks.sliding_window_view(np.pad(m, (N // 2, N)), N)[::hop]
    lo, hi = int(sr / 900), int(sr / 75)
    pitch = np.zeros(len(fr), "f")
    rms = np.sqrt((fr ** 2).mean(1))
    gate = max(0.012, float(np.percentile(rms, 90)) * 0.16)
    for a in range(0, len(fr), 1024):
        b = fr[a:a + 1024] - fr[a:a + 1024].mean(1, keepdims=True)
        ac = np.fft.irfft(np.abs(np.fft.rfft(b, 2 * N, axis=1)) ** 2, axis=1)[:, :hi + 2]
        e = np.cumsum(b ** 2, 1)
        tot = e[:, -1:]
        lag = np.arange(hi + 2)
        den = np.where(lag > 0, e[:, N - 1 - lag] + tot - np.where(lag > 0, e[:, np.maximum(lag - 1, 0)], 0), 2 * tot)
        c = 2 * ac / (den + 1e-9)
        for i in range(len(b)):
            if rms[a + i] < gate:
                continue
            r = c[i]
            pk = np.flatnonzero((r[lo:hi] > r[lo - 1:hi - 1]) & (r[lo:hi] >= r[lo + 1:hi + 1])) + lo
            if not len(pk) or r[pk].max() < 0.72:
                continue
            p = pk[r[pk] >= 0.9 * r[pk].max()][0]
            d = r[p - 1] - 2 * r[p] + r[p + 1]
            pitch[a + i] = 69 + 12 * np.log2(sr / (p + (0.5 * (r[p - 1] - r[p + 1]) / d if d else 0)) / 440)
    on = pitch > 0
    if not on.any():
        return []
    for i in np.flatnonzero(on):  # 한 옥타브 튄 값은 주변 음에 맞춘다
        near = pitch[max(0, i - 20):i + 21]
        mid = np.median(near[near > 0])
        while pitch[i] - mid > 8:
            pitch[i] -= 12
        while mid - pitch[i] > 8:
            pitch[i] += 12
    notes, cur, gap, step = [], [], 0, hop / sr
    def close():
        if len(cur) >= 4:
            notes.append([round(cur[0][0] * step, 2), round((cur[-1][0] - cur[0][0] + 1) * step, 2), int(round(float(np.median([p for _, p in cur]))))])
        cur.clear()
    for i, p in enumerate(pitch):
        if p <= 0:
            gap += 1
            if gap > 2:
                close()
            continue
        gap = 0
        if cur and abs(p - np.median([q for _, q in cur[-9:]])) > 0.8:
            close()
        cur.append((i, float(p)))
    close()
    out = []
    for n in notes:  # 같은 음이 바로 이어지면 하나로
        if out and out[-1][2] == n[2] and n[0] - out[-1][0] - out[-1][1] < 0.07:
            out[-1][1] = round(n[0] + n[1] - out[-1][0], 2)
        else:
            out.append(n)
    return out


def make(ses, meta, src, out, h):
    x = decode(src)
    real = next((p for p in src.parent.glob(src.stem.replace("[", "[[]") + ".mr.*")), None)
    if real:
        inst = decode(real)[:, :x.shape[1]]
        inst = np.pad(inst, ((0, 0), (0, x.shape[1] - inst.shape[1])))
    else:
        inst = split(ses, x, int(meta["n_fft"]), int(meta["dim_f"]))
    notes = melody(x - inst)
    enc = subprocess.run([ffmpeg(), "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", "-af", "alimiter=limit=0.95:level=false", "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart", str(out.with_suffix(".m4a"))], input=inst.T.astype("<f4").tobytes())
    enc.check_returncode()
    out.with_suffix(".json").write_text(json.dumps({"h": h, "n": notes}, separators=(",", ":")), encoding="utf-8")
    return x, inst, notes


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--model")
    ap.add_argument("--check", action="store_true")
    ap.add_argument("--out", default=str(ROOT / "mr"))
    ap.add_argument("--words")
    ap.add_argument("--limit", type=float, default=1e9)
    a = ap.parse_args()
    ses, out, t0, new = None, pathlib.Path(a.out), time.time(), 0
    out.mkdir(exist_ok=True)
    keep = set()
    for t in json.loads((ROOT / "playlist.json").read_text(encoding="utf-8"))["tracks"]:
        if "locked" in t:
            continue
        src, i = ROOT / t["src"], song_id(t["src"])
        keep.add(i)
        h = hashlib.sha1(VER.encode() + src.read_bytes()).hexdigest()[:10]
        j = out / f"{i}.json"
        if j.exists() and (out / f"{i}.m4a").exists() and json.loads(j.read_text())["h"] == h:
            continue
        if a.check:
            new += 1
            for ext in (".json", ".m4a"):
                (out / (i + ext)).unlink(missing_ok=True)
            continue
        if time.time() - t0 > a.limit:
            print("시간이 다 되어 다음에 이어서:", t["title"])
            continue
        if ses is None:
            import onnxruntime as ort
            ses = ort.InferenceSession(a.model, providers=["CPUExecutionProvider"])
        s = time.time()
        try:
            *_, notes = make(ses, ses.get_modelmeta().custom_metadata_map, src, out / i, h)
        except Exception as e:  # 한 곡이 안 돼도 나머지는 만든다
            print(f"실패: {t['title']}: {e}", flush=True)
            continue
        new += 1
        print(f"{t['title']}: 음표 {len(notes)}개, {time.time() - s:.0f}초", flush=True)
    al = None
    for t in json.loads((ROOT / "playlist.json").read_text(encoding="utf-8"))["tracks"]:  # 가사의 글자 시각
        j = out / f"{song_id(t['src'])}.json"
        if "locked" in t or not t.get("lrc") or not (ROOT / t["lrc"]).exists() or not j.exists():
            continue
        text, d = (ROOT / t["lrc"]).read_text(encoding="utf-8-sig"), json.loads(j.read_text())
        if d.get("wh") == words_hash(text):
            continue
        if a.check:
            new += 1
            continue
        if not a.words or time.time() - t0 > a.limit:
            continue
        s, w = time.time(), []
        try:
            if al is None:
                al = Aligner(pathlib.Path(a.words))
            w = word_times(al, [voice_of(ROOT / t["src"], j.with_suffix(".m4a")), ROOT / t["src"]], text, d["n"])
        except Exception as e:  # 찾지 못해도 적어 두어, 배포할 때마다 다시 하지 않는다
            print(f"글자 시각 실패: {t['title']}: {e}", flush=True)
        j.write_text(json.dumps({**d, "wh": words_hash(text), "w": w}, separators=(",", ":")), encoding="utf-8")
        new += 1
        print(f"{t['title']}: 글자 시각 {len(w)}줄, {time.time() - s:.0f}초", flush=True)
    for t in json.loads((ROOT / "playlist.json").read_text(encoding="utf-8"))["tracks"]:  # 비파 악보
        j = out / f"{song_id(t['src'])}.json"
        if "locked" in t or not j.exists():
            continue
        d = json.loads(j.read_text())
        ver = f"{biwa.BVER}-{d['h']}-{d.get('wh', '')}"
        if d.get("bh") == ver or (a.check and new):
            continue
        if a.check:
            new += 1
            continue
        s, tune, b, duo, low, size = time.time(), 0, [], [], [], 1
        try:
            v, m = (x[:len(x) // 4 * 4].reshape(-1, 4).mean(1) for x in parts(ROOT / t["src"], j.with_suffix(".m4a"), biwa.SR * 4))
            tune, b, duo, low = biwa.score(v, m, d.get("w"), (ROOT / t["lrc"]).read_text(encoding="utf-8-sig") if t.get("lrc") and (ROOT / t["lrc"]).exists() else "")
            size = biwa.level(v + m)
        except Exception as e:
            print(f"비파 악보 실패: {t['title']}: {e}", flush=True)
        j.write_text(json.dumps({**d, "bh": ver, "bt": tune, "b": b, "bd": duo, "bl": low, "bv": size}, separators=(",", ":")), encoding="utf-8")
        new += 1
        print(f"{t['title']}: 비파 {len(b)}음, {time.time() - s:.0f}초", flush=True)
    for t in json.loads((ROOT / "playlist.json").read_text(encoding="utf-8"))["tracks"]:  # 박자 "g" (판 "gh")
        j = out / f"{song_id(t['src'])}.json"
        if "locked" in t or not j.exists():
            continue
        d = json.loads(j.read_text())
        ver = f"{biwa.GVER}-{d['h']}"
        if d.get("gh") == ver:
            continue
        new += 1
        if a.check:
            continue
        g = None
        try:
            r = subprocess.run(["ffmpeg", "-v", "error", "-i", str(j.with_suffix(".m4a")), "-ac", "1", "-ar", str(biwa.SR), "-f", "f32le", "-"], capture_output=True, check=True)
            g = biwa.grid(np.frombuffer(r.stdout, "f4"))
        except Exception as e:
            print(f"박자 찾기 실패: {t['title']}: {e}", flush=True)
        j.write_text(json.dumps({**d, "gh": ver, "g": g}, separators=(",", ":")), encoding="utf-8")
        print(f"{t['title']}: 박자 {g and round(6e4 / float(np.median(g[2:])), 1)}", flush=True)
    for p in out.iterdir():
        if p.stem not in keep:
            p.unlink()
    print(f"{'todo' if a.check else 'new'}={new}")


if __name__ == "__main__":
    main()
