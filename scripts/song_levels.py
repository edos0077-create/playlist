"""곡의 박자와 음역별 세기를 1초에 30번씩 뽑아 lv/<곡 id>.bin 에 저장한다 (레트로 카세트의 스피커·파형 움직임용).

배포 때 GitHub Actions 가 실행한다:  python scripts/song_levels.py
잠긴 곡은 배포 때 열 수 없으므로 손으로 한 번 만들어 저장소에 넣어 둔다:  python scripts/song_levels.py 원본파일 <곡 id>
한 번 뽑은 곡은 .lv-cache/ 에 남겨 다음 배포 때 다시 쓴다 (파일이나 이 스크립트가 바뀌면 새로 뽑는다).
한 칸은 14바이트: 저음의 치는 세기, 전체 크기, 40Hz~10kHz 를 12개로 나눈 세기 (모두 0~255)
"""
import hashlib
import pathlib
import shutil
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor

import numpy as np

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT, KEEP = ROOT / "lv", ROOT / ".lv-cache"
SR, FPS, WIN = 22050, 30, 2048
HOP = SR // FPS


def song_id(src: str) -> str:
    """index.html 의 songId 와 같은 FNV-1a 해시."""
    h = 0x811C9DC5
    for c in src.encode("utf-8"):
        h = ((h ^ c) * 0x01000193) & 0xFFFFFFFF
    return format(h, "x")


def ffmpeg() -> str:
    if exe := shutil.which("ffmpeg"):
        return exe
    import imageio_ffmpeg  # 배포 서버에는 ffmpeg 이 없다. apt 는 가끔 몇 분씩 걸려서 PyPI 것을 쓴다
    return imageio_ffmpeg.get_ffmpeg_exe()


def levels(path) -> bytes:
    raw = subprocess.run([ffmpeg(), "-v", "error", "-i", str(path), "-vn", "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], check=True, capture_output=True).stdout
    x = np.frombuffer(raw, "<f4")
    x = np.concatenate([np.zeros(WIN // 2, "f"), x, np.zeros(WIN, "f")])  # 칸의 가운데가 그 시각이 되게
    n = (len(x) - WIN) // HOP
    w, freq = np.hanning(WIN).astype("f"), np.fft.rfftfreq(WIN, 1 / SR)
    edge = np.geomspace(40, 10000, 13)
    pick = [(freq >= a) & (freq < b) if ((freq >= a) & (freq < b)).any() else np.abs(freq - (a + b) / 2) < 8 for a, b in zip(edge, edge[1:])]
    low, bands, loud, bass = (freq >= 35) & (freq < 140), np.empty((n, 12), "f"), np.empty(n, "f"), np.empty(n, "f")
    for s in range(0, n, 512):
        e = min(n, s + 512)
        f = np.stack([x[i * HOP:i * HOP + WIN] for i in range(s, e)])
        p = np.abs(np.fft.rfft(f * w, axis=1)) ** 2
        bands[s:e] = np.stack([p[:, k].mean(1) for k in pick], 1)
        bass[s:e], loud[s:e] = np.sqrt(p[:, low].sum(1)), np.sqrt((f ** 2).mean(1))
    db = 10 * np.log10(bands + 1e-9)
    top = np.percentile(db, 98, axis=0)
    out = np.clip((db - top + 25) / 27, 0, 1) ** 1.3
    unit = lambda v: np.clip(v / (np.percentile(v, 97) + 1e-9), 0, 1.2)
    bass, loud = unit(bass), unit(loud)
    base = np.convolve(bass, np.ones(15) / 15, "same")  # 앞뒤 0.5초 평균보다 갑자기 커진 만큼 = 치는 박자
    kick = 0.4 * bass ** 1.3 + 1.1 * np.clip(bass - base, 0, None)
    all_ = np.concatenate([np.stack([np.clip(kick, 0, 1), np.clip(loud, 0, 1)], 1), out], 1)
    return (all_ * 255).round().astype("u1").tobytes()


def main():
    OUT.mkdir(exist_ok=True)
    if len(sys.argv) == 3:
        (OUT / f"{sys.argv[2]}.bin").write_bytes(levels(sys.argv[1]))
        return
    KEEP.mkdir(exist_ok=True)
    me, used = pathlib.Path(__file__).read_bytes(), set()

    def one(p):
        try:
            kept = KEEP / hashlib.sha256(me + p.read_bytes()).hexdigest()[:24]
            if not kept.exists():
                tmp = kept.with_suffix(".tmp")
                tmp.write_bytes(levels(p))
                tmp.replace(kept)
            used.add(kept.name)
            (OUT / f"{song_id('music/' + p.name)}.bin").write_bytes(kept.read_bytes())
        except Exception as e:  # 한 곡이 안 돼도 나머지는 계속 (그 곡은 화면에서 어림으로 움직인다)
            print(f"::warning::{p.name}: {e}")
    songs = [p for p in (ROOT / "music").iterdir() if p.suffix.lower() in (".mp3", ".m4a", ".aac", ".ogg", ".oga", ".wav", ".flac", ".opus", ".webm")]
    with ThreadPoolExecutor(4) as ex:
        list(ex.map(one, songs))
    for p in KEEP.iterdir():
        if p.name not in used:
            p.unlink()
    print(f"lv: {len(used)}/{len(songs)}곡")


if __name__ == "__main__":
    main()
