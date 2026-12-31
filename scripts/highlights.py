"""곡마다 하이라이트(후렴) 구간을 찾아 highlights.json 에 적는다 (하이라이트만 듣기용).

배포 때 GitHub Actions 가 새 곡·바뀐 곡만 잰다:  python scripts/highlights.py
highlights.json: { 곡 id: [시작(초), 끝(초), 파일 판] }. 사람이 귀로 고른 구간은 맨 뒤에 1 을 붙인다: [시작, 끝, 판, 1]
  → 음원이 그대로인 한 다시 재지 않는다 (판은 "음원-가사" 이고, 손으로 고른 곡은 음원 쪽만 본다)

찾는 법: 네 마디 단위 구간마다 ① 되풀이되는 가사가 많은지 ② 소리가 큰지 ③ 화음 흐름이 곡의 다른 곳에서 되풀이되는지
④ 되풀이되는 가사 묶음의 첫 줄에서 시작하는지를 더해 가장 높은 곳을 고르고, 노래가 시작하는 숨에 맞춰 다듬는다.
"""
import collections
import difflib
import hashlib
import json
import pathlib
import re
import shutil
import subprocess
import sys

import numpy as np

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "highlights.json"
SR, WIN, HOP = 11025, 4096, 1024
SEC, MIN, MAX = 30, 20, 38  # 한 곡에서 들려줄 길이(초): 바라는 값, 가장 짧게, 가장 길게


def song_id(src: str) -> str:
    """index.html 의 songId 와 같은 FNV-1a 해시."""
    h = 0x811C9DC5
    for c in src.encode("utf-8"):
        h = ((h ^ c) * 0x01000193) & 0xFFFFFFFF
    return format(h, "x")


def ffmpeg() -> str:
    if exe := shutil.which("ffmpeg"):
        return exe
    import imageio_ffmpeg
    return imageio_ffmpeg.get_ffmpeg_exe()


def lyrics(path):
    """[(초, 글, 되풀이되는 줄인가)]"""
    if not path or not path.exists():
        return []
    rows = []
    for line in path.read_text(encoding="utf-8-sig").splitlines():
        m = re.match(r"\[(\d+):(\d+(?:\.\d+)?)\](.*)", line)
        if m:
            rows.append((int(m[1]) * 60 + float(m[2]), re.sub(r"<[^>]*>|\[.*?\]", "", m[3]).strip()))
    rows.sort()
    key = [re.sub(r"[\W_]+", "", s).lower() for _, s in rows]
    def twin(i):
        return len(key[i]) >= 3 and any(j != i and abs(rows[i][0] - rows[j][0]) > 15 and key[j] and
                                        difflib.SequenceMatcher(None, key[i], key[j]).ratio() > 0.75 for j in range(len(key)))
    return [(t, s, twin(i)) for i, (t, s) in enumerate(rows)]


def find(path, lines, bars, title):
    raw = subprocess.run([ffmpeg(), "-v", "error", "-i", str(path), "-vn", "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], check=True, capture_output=True).stdout
    x = np.frombuffer(raw, "<f4")
    dur, n = len(x) / SR, (len(x) - WIN) // HOP
    if dur < SEC * 1.5:
        return [0, round(dur, 2)]
    P = np.abs(np.fft.rfft(np.stack([x[i * HOP:i * HOP + WIN] for i in range(n)]) * np.hanning(WIN), axis=1)) ** 2
    freq = np.fft.rfftfreq(WIN, 1 / SR)
    loud = np.sqrt((P * ((freq > 60) & (freq < 5000))).sum(1))
    use = (freq > 110) & (freq < 1800)
    pc = np.round(12 * np.log2(freq[use] / 440)).astype(int) % 12
    chroma = np.stack([np.sqrt(P[:, use][:, pc == k]).sum(1) for k in range(12)], 1)
    if len(bars) < 12:  # 마디를 모르면 2초를 한 마디로 친다
        bars = list(np.arange(0, dur, 2.0))
    bars = [b for b in bars if b < dur - 0.5]
    bar = float(np.median(np.diff(bars)))
    if bar < 1.4:  # 빠른 곡은 두 마디를 하나로
        bars, bar = bars[::2], bar * 2
    B = len(bars) - 1
    fr = lambda s: int(np.clip(s * SR / HOP, 0, n - 1))
    le = np.array([loud[fr(bars[b]):max(fr(bars[b]) + 1, fr(bars[b + 1]))].mean() for b in range(B)])
    le = np.clip(le / np.percentile(le, 92), 0, 1.1)
    half = []
    for b in range(B):
        w = (bars[b + 1] - bars[b]) / 2
        for h in (0, 1):
            a = fr(bars[b] + w * h)
            half.append(chroma[a:max(a + 1, fr(bars[b] + w * (h + 1)))].mean(0))
    C = np.array(half)
    C = C - C.mean(1, keepdims=True)
    C /= np.linalg.norm(C, axis=1, keepdims=True) + 1e-9
    S = C @ C.T
    ends = [t for t, _, _ in lines][1:] + [dur]
    sung = [(t, min(e, t + 8), s, r) for (t, s, r), e in zip(lines, ends) if s]
    heads = [i for i in range(len(sung)) if sung[i][3] and (i == 0 or not sung[i - 1][3] or sung[i][0] - sung[i - 1][1] > bar)]
    name = re.sub(r"\(.*?\)|[\W_]+", "", title).lower()
    best = None
    for L in sorted({max(4, round(s / bar / 4) * 4) for s in (24, SEC, 34)}):
        if not MIN - 2 <= L * bar <= MAX:
            continue
        for b in range(0, B - L + 1):
            t0, t1 = bars[b], bars[b + L]
            if t0 < 8 or t1 > dur - 4:
                continue
            rep = [S[np.arange(2 * b, 2 * (b + L)), np.arange(2 * b, 2 * (b + L)) + 2 * d].mean() for d in range(-b, B - b - L + 1) if abs(d) >= min(L, 8)]
            inside = [q for q in sung if t0 - 0.8 <= q[0] < t1 - 1]
            lr = sum(min(q[1], t1) - q[0] for q in inside if q[3]) / (L * bar)
            sing = sum(min(q[1], t1) - q[0] for q in inside) / (L * bar)
            head = max((1 - min(1, abs(sung[i][0] - t0 - 0.2) / bar) for i in heads), default=0)
            jump = le[b:b + 2].mean() - le[max(0, b - 2):b].mean() if b else 0
            hook = bool(name) and any(name in re.sub(r"[\W_]+", "", q[2]).lower() for q in inside)
            cut = any(q[0] < t1 - 0.6 and q[1] > t1 + 0.8 and t1 - q[0] < 3 for q in sung)  # 부르는 가운데에서 끊긴다
            mid = any(q[0] < t0 - 0.8 and q[1] > t0 + 0.8 for q in sung)
            v = (2.2 * le[b:b + L].mean() + 0.8 * max(rep, default=0) + 1.0 * min(lr, 0.9) + 0.35 * sing + 0.7 * head + 0.6 * np.clip(jump, -0.3, 0.5)
                 + 0.25 * hook - 0.2 * cut - 0.35 * mid - 0.02 * abs(L * bar - SEC) + 0.08 * (t0 / dur > 0.3))
            if best is None or v > best[0]:
                best = (float(v), t0, t1, float(le[b:b + L].mean()), float(lr), float(head))
    _, t0, t1, *why = best
    # 첫 줄을 부르기 직전에서 시작한다. 마디보다 조금 먼저 부르는 노래도 첫 글자가 잘리지 않게
    first = min((q[0] for q in sung if t0 - 0.9 <= q[0] <= t0 + 0.6), default=None)
    t0 = min(t0, first - 0.25) if first is not None else t0
    # 끝에 걸친 줄은 다 부르고 끝낸다
    for q in sung:
        if q[0] < t1 - 0.6 and t1 < q[1] < t1 + 2.5 and q[1] - t0 < MAX:
            t1 = q[1]
    return [round(max(0, t0), 2), round(min(dur, t1), 2), [round(w, 2) for w in why]]


def main():
    show = "--show" in sys.argv  # 찾은 구간의 가사를 함께 보여 준다
    tracks = json.loads((ROOT / "playlist.json").read_text(encoding="utf-8"))["tracks"]
    old = json.loads(OUT.read_text(encoding="utf-8")) if OUT.exists() else {}
    beats = json.loads((ROOT / "beats.json").read_text(encoding="utf-8")) if (ROOT / "beats.json").exists() else {}
    sheet = {}
    for t in tracks:
        k, src = song_id(t["src"]), ROOT / t["src"]
        if "locked" in t or not src.exists():
            if k in old:
                sheet[k] = old[k]
            continue
        lrc = ROOT / t["lrc"] if "lrc" in t else None
        sha = lambda p: hashlib.sha1(p.read_bytes()).hexdigest()[:6] if p else "0"
        ver, was = f"{sha(src)}-{sha(lrc)}", old.get(k)
        if was and (was[2] == ver or (len(was) > 3 and was[2].split("-")[0] == ver.split("-")[0])) and "--all" not in sys.argv:
            sheet[k] = was
            continue
        try:
            lines = lyrics(lrc)
            got = find(src, lines, list(np.cumsum(beats.get(k, [])) / 1000), t["title"])
        except Exception as e:  # 한 곡이 안 돼도 나머지는 계속 (그 곡은 화면에서 어림으로 고른다)
            print(f"::warning::{t['title']}: {e}")
            continue
        sheet[k] = [*got[:2], ver]
        print(f"{t['title']} [{k}] {got[0]:.1f}~{got[1]:.1f} ({got[1] - got[0]:.0f}초)", got[2:] or "")
        if show:
            for s, w, r in lines:
                if got[0] - 9 < s < got[1] + 5:
                    print(f"   {'|' if got[0] <= s < got[1] else ' '} {s:6.1f} {'*' if r else ' '} {w[:46]}")
    OUT.write_text("{\n" + ",\n".join(f" {json.dumps(k)}: {json.dumps(v)}" for k, v in sheet.items()) + "\n}\n", encoding="utf-8")
    print(f"highlights: {len(sheet)}/{len(tracks)}곡")


if __name__ == "__main__":
    main()
