"""아이파앗 세대별 몸체 그림 만들기: GPT 가 초록 바탕에 그린 정면 사진풍 그림(p-*.png)을 오려 내고 색을 입힌다.
python scripts/pods.py <그림 폴더> <내보낼 폴더>
자리: 1024x1536 그림에서 화면 1px = 2.4px, 몸체는 가운데. 둘레에 5px 씩 여유를 두고 자른다 (skins.css 의 --pw --ph --lt --ls --wy --wd 와 같은 값)."""
import sys
from pathlib import Path
import numpy as np
from PIL import Image

SRC, OUT = map(Path, sys.argv[1:3])
S, PAD = 2.4, 5
# 이름: 너비 높이 화면너비 화면위 휠가운데y 휠지름 가운데단추
G = {"g1": (340, 568, 262, 24, 386, 284, 80), "g2": (340, 568, 262, 24, 386, 284, 80), "g3": (340, 578, 262, 26, 436, 216, 80),
     "mini": (340, 622, 256, 30, 428, 258, 84), "g4": (340, 572, 262, 26, 394, 238, 78), "g5w": (340, 568, 296, 24, 404, 216, 88),
     "g5b": (340, 568, 296, 24, 404, 216, 88), "nano": (300, 620, 254, 22, 428, 212, 76), "g6": (340, 568, 296, 24, 404, 216, 84)}
MINI = {"silver": None, "gold": (226, 205, 150), "pink": (232, 150, 190), "blue": (96, 178, 214), "green": (164, 204, 88)}
NANO = {"silver": None, "pink": (232, 62, 140), "green": (150, 200, 48), "blue": (44, 150, 208), "black": (44, 45, 49), "red": (206, 24, 44)}


def cut(k):
    w, h, *_ = G[k]
    a = np.asarray(Image.open(SRC / f"p-{k}.png").convert("RGB")).astype(float)
    x, y = (1024 - w * S) / 2 - PAD * S, (1536 - h * S) / 2 - PAD * S
    W, H = round((w + 2 * PAD) * S), round((h + 2 * PAD) * S)
    m = np.maximum(a[..., 0], a[..., 2])
    al = 1 - np.clip((a[..., 1] - m - 24) / 150, 0, 1)
    a[..., 1] = np.minimum(a[..., 1], m + 2)  # 초록 번짐
    im = Image.fromarray(np.dstack([a, al * 255]).round().clip(0, 255).astype(np.uint8), "RGBA")
    return im.crop((round(x), round(y), round(x) + W, round(y) + H))


def zones(k):
    """휠 고리(가운데 단추 빼고) 자리: 0~1"""
    w, h, _, _, cy, d, c = G[k]
    yy, xx = np.mgrid[0:round((h + 2 * PAD) * S), 0:round((w + 2 * PAD) * S)]
    r = np.hypot(xx - (w / 2 + PAD) * S, yy - (cy + PAD) * S) / S
    return np.clip(d / 2 + .5 - r, 0, 1) * np.clip(r - c / 2 - .5, 0, 1)


def tint(im, k, col, dark=False):
    a = np.asarray(im).astype(float); L = a[..., :3].mean(2); ring = zones(k)[..., None]
    scr = np.zeros(L.shape); w, h, lw, ly, *_ = G[k]
    x0 = ((w - lw) / 2 + PAD) * S; scr[round((ly + PAD) * S):round((ly + PAD + 206) * S), round(x0):round(x0 + lw * S)] = 1
    base = np.median(L[(ring[..., 0] == 0) & (scr == 0) & (a[..., 3] > 250)]); q = (L / base)[..., None]; c = np.array(col, float)
    body = np.where(q <= 1, c * q ** (1.15 if not dark else 1), c + (255 - c) * np.clip((q - 1) / max(255 / base - 1, .05), 0, 1) * (.75 if not dark else .55))
    wl = np.median(L[ring[..., 0] > .9]); ink = np.clip((wl - L) / (wl * .38), 0, 1)[..., None]
    if dark: wheel = 30 * (1 - ink) + 236 * ink + np.clip(L - wl, 0, 40)[..., None] * .3; wheel = np.repeat(wheel, 3, 2)
    else: wheel = a[..., :3] * (1 - ink) + (c * .72 if k == "mini" else a[..., :3]) * ink
    a[..., :3] = body * (1 - ring) + wheel * ring
    return Image.fromarray(a.round().clip(0, 255).astype(np.uint8), "RGBA")


def redwheel(im):  # 5세대 검정 + 빨간 휠
    a = np.asarray(im).astype(float); L = a[..., :3].mean(2); ring = zones("g5b")[..., None]
    wl = np.median(L[ring[..., 0] > .9]); ink = np.clip((L - wl - 20) / (215 - wl), 0, 1)[..., None]
    red = np.array((206., 14, 30)) * np.clip(L / wl, .6, 1.2)[..., None]
    a[..., :3] = a[..., :3] * (1 - ring) + (red * (1 - ink) + 246 * ink) * ring
    return Image.fromarray(a.round().clip(0, 255).astype(np.uint8), "RGBA")


OUT.mkdir(parents=True, exist_ok=True)
save = lambda im, n: im.save(OUT / f"{n}.webp", quality=88, method=6)
for k in ("g1", "g2", "g3", "g4"): save(cut(k), k)
save(cut("g5w"), "g5-white"); b = cut("g5b"); save(b, "g5-black"); save(redwheel(b), "g5-red"); save(cut("g6"), "g6")
for k, cs in (("mini", MINI), ("nano", NANO)):
    im = cut(k)
    for n, c in cs.items(): save(tint(im, k, c, n == "black") if c else im, f"{k}-{n}")
