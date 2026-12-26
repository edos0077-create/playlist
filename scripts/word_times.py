"""노래방 가사를 글자 단위로 채우기 위해, 줄 시간이 있는 가사(.lrc)의 글자마다 부르기 시작하는 시각을 찾는다. make_mr.py 가 쓴다.

음성 인식 모델(SenseVoice, sync_lyrics.py 와 같은 것)이 0.06초마다 내는 글자 확률에 가사를 순서대로 끼워 맞추되,
글자는 자기 줄의 시간 안에만 놓이게 한다. 반주를 뺀 목소리로 하면 더 정확하다.
결과: [[줄 시각, [글자마다 시작 시각], 줄이 끝나는 시각], ...]. 잘 맞지 않은 줄은 빠지고, 노래방은 그 줄을 멜로디로 채운다.
"""
import hashlib
import re
import subprocess

import numpy as np

from sync_lyrics import STEP, Aligner

WVER = "1"  # 맞추는 방법을 바꾸면 올린다
LAG = 0.0  # 모델이 글자를 알아차리는 때와 부르기 시작하는 때의 차이(초)


def lines_of(text):
    """karaoke.js 의 parseLRC 와 같은 규칙: [(초, 가사)]"""
    out = []
    for line in text.splitlines():
        words = re.sub(r"\[[^\]]*\]", "", line).strip()
        out += [(int(m) * 60 + float(s), words) for m, s in re.findall(r"\[(\d+):(\d+(?:\.\d+)?)\]", line)]
    return sorted(out, key=lambda x: x[0])


def words_hash(text):
    return hashlib.sha1((WVER + text).encode()).hexdigest()[:10]


def parts(src, mr, sr=48000):
    """(원곡 - 반주 = 목소리, 반주). 압축하면서 생긴 두 파일의 시작 차이를 찾아 맞춘 뒤 뺀다."""
    def read(p):
        return np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", str(p), "-vn", "-ac", "1", "-ar", str(sr), "-f", "f32le", "-"], capture_output=True, check=True).stdout, "<f4")
    x, m = read(src), read(mr)
    n = min(len(x), len(m), sr * 90)
    size = 1 << int(np.ceil(np.log2(2 * n)))
    c = np.fft.irfft(np.fft.rfft(x[:n], size) * np.conj(np.fft.rfft(m[:n], size)))
    k = int(np.argmax(np.r_[c[-6000:], c[:6000]])) - 6000  # x[i + k] 와 m[i] 가 같은 순간
    m = np.r_[np.zeros(max(0, k), "f"), m[max(0, -k):]]
    m = np.pad(m, (0, max(0, len(x) - len(m))))[:len(x)]
    g = float(np.dot(x, m) / (np.dot(m, m) + 1e-9))
    return x - m * min(1.2, max(0.8, g)), m


def voice_of(src, mr):
    """16kHz 목소리"""
    v = parts(src, mr)[0]
    v = v[:len(v) // 3 * 3].reshape(-1, 3).mean(1)
    return (v / max(1e-3, float(np.percentile(np.abs(v), 99.5))) * 0.5).clip(-1, 1).astype("f")


def pieces(al, line):
    """[(모델 글자들, 첫 글자 자리, 끝 자리)]"""
    out = []
    for m in re.finditer(r"[A-Za-z'’]+|[가-힣]|\d", line):
        w, p = m.group(), m.start()
        if re.match(r"[A-Za-z'’]", w):
            w, i = "▁" + w.lower().replace("’", "'"), 0
            while i < len(w):
                j = next((j for j in range(len(w), i, -1) if w[i:j] in al.ids), None)
                if j:
                    out.append(([al.ids[w[i:j]]], p + max(0, i - 1), p + j - 1))
                i = j or i + 1
        elif v := [al.ids[t] for t in (w, "▁" + w) if t in al.ids]:
            out.append((v, p, p + 1))
    return [x for x in out if x[2] > x[1]]


def align(y, toks, lim):
    """글자마다 (시작 칸, 점수). lim: 글자마다 놓일 수 있는 칸 [처음, 끝]"""
    n, frames = len(toks), len(y)
    e = np.maximum(np.stack([y[:, v].max(1) for v in toks], 1), -10)
    t = np.arange(frames)[:, None]
    e = e - 4.0 * np.clip(np.maximum(lim[:, 0] - t, t - lim[:, 1]), 0, 25)
    blank = np.maximum(y[:, 0], -3.5)
    same = [j for j in range(3, 2 * n + 1, 2) if toks[j // 2] == toks[j // 2 - 1]]
    s = np.full(2 * n + 1, -1e9)
    s[0], s[1] = blank[0], e[0, 0]
    back, em = np.zeros((frames, 2 * n + 1), "i1"), np.empty(2 * n + 1)
    for f in range(1, frames):
        em[0::2], em[1::2] = blank[f], e[f]
        one, two = np.r_[-1e9, s[:-1]], np.r_[-1e9, -1e9, s[:-2]]
        two[0::2] = -1e9
        two[same] = -1e9
        z = np.stack([s, one, two])
        back[f] = z.argmax(0)
        s = z.max(0) + em
    j = 2 * n if s[2 * n] > s[2 * n - 1] else 2 * n - 1
    start, best = [0] * n, [-99.0] * n
    for f in range(frames - 1, -1, -1):
        if j % 2:
            start[j // 2] = f
            best[j // 2] = max(best[j // 2], e[f, j // 2])
        j -= int(back[f][j])
    return list(zip(start, best))


def word_times(al, audio, text, notes):
    """audio: 들어 볼 소리들 [목소리, 원곡]"""
    rows = [r for r in lines_of(text) if r[1]]
    toks, own, lim = [], [], []
    for k, (t, words) in enumerate(rows):
        nx = rows[k + 1][0] if k + 1 < len(rows) else t + 12
        for v, a, b in pieces(al, words):
            toks.append(v)
            own.append((k, a, b))
            lim.append(((t - 0.35) / STEP, (max(nx + 0.5, t + 1)) / STEP))
    if not toks:
        return []
    # 목소리만으로, 또 원곡 그대로도 들어 보고 칸마다 더 또렷한 쪽을 쓴다. 영어가 섞인 곡은 영어로도 듣는다
    eng = np.array([bool(re.search(r"[A-Za-z]", rows[k][1][a:b])) for k, a, b in own])
    ears = [al.scores(x) for x in audio] + ([al.scores(audio[0], 4)] if eng.any() else [])
    n = min(map(len, ears))
    y = np.max([e[:n] for e in ears], 0)
    y[:, 0] = np.mean([e[:n, 0] for e in ears], 0)
    got = align(y, toks, np.array(lim))
    by = {}
    for (k, a, b), (f, p) in zip(own, got):
        by.setdefault(k, []).append((f * STEP - LAG, p, a, b))
    out = []
    for k, (t, words) in enumerate(rows):
        g = by.get(k)
        if not g or np.mean([p > -4.5 for _, p, *_ in g]) < 0.5:
            continue
        nx = rows[k + 1][0] if k + 1 < len(rows) else 1e9
        # 알아본 글자의 시각을 기준점으로, 못 알아본 글자는 그 사이에 고르게
        at = [None] * len(words)
        for i, (s, p, a, b) in enumerate(g):
            if p > -4.5 or i == 0:
                at[a] = max(s, t - 0.3)
        end = g[-1][0] + 0.35
        for s, d, _ in notes:  # 마지막 글자는 목소리가 이어지는 데까지
            if s < end + 0.12 and s + d > end and s >= g[0][0] - 0.3:
                end = s + d
        end = min(end, max(nx, g[-1][0] + 0.15), g[-1][0] + 4)
        know = [i for i, x in enumerate(at) if x is not None] + [len(words)]
        val = [at[i] for i in know[:-1]] + [end]
        size = np.cumsum([0] + [0.25 if c == " " else 1 if "가" <= c <= "힣" else 0.45 for c in words])
        full = np.maximum.accumulate(np.interp(size[:-1], size[know], val))
        out.append([round(t, 2), [round(float(x), 2) for x in full], round(float(max(end, full[-1] + 0.05)), 2)])
    return out
