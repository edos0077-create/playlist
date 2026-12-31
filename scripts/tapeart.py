"""레트로 카세트의 테이프: GPT 가 그린 케이스(창·배경 초록 #00FF00, 라벨 자리 마젠타 #FF00FF)와 속 부품(감긴 테이프, 바퀴)을 오린다.
python scripts/tapeart.py <그림 폴더>  (c0.png, c1.png … 케이스, reel.png 속 부품) → skins/tape/c<n>.webp(1100), s<n>.webp(목록용 340), pack.webp, hub.webp
화면에 찍히는 값(창과 라벨 자리, 테이프 너비 100 기준 [x, y, w, h])을 index.html 의 SHELL 에 넣는다"""
import glob, json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
D = sys.argv[1]; O = "skins/tape"; W, H = 1100, 704; out = []
rgb = lambda f: np.array(Image.open(f).convert("RGB")).astype(float)
save = lambda a, f, size, q: Image.fromarray(a.clip(0, 255).astype(np.uint8), "RGBA").resize(size, Image.LANCZOS).save(f"{O}/{f}.webp", quality=q, method=6)


def box(m): y, x = np.where(m); return x.min(), y.min(), x.max() + 1, y.max() + 1


for n in range(len(glob.glob(f"{D}/c[0-9].png"))):
    a = rgb(f"{D}/c{n}.png"); r, g, b = a[..., 0], a[..., 1], a[..., 2]
    kg = ((g - np.maximum(r, b) - 25) / 150).clip(0, 1); km = ((np.minimum(r, b) - g - 40) / 150).clip(0, 1)
    lab, _ = nd.label(kg > 0.5); edge = lab[2, lab.shape[1] // 2]; solid = nd.binary_opening(lab != edge, iterations=6); L, c = nd.label(solid); solid = L == 1 + np.argmax(nd.sum(solid, L, range(1, c + 1)))
    B = box(solid); size = nd.sum(kg > 0.5, lab, range(1, lab.max() + 1)); size[edge - 1] = 0; win = nd.binary_dilation(lab == 1 + np.argmax(size), iterations=2)
    m, c = nd.label(km > 0.5); m = m == 1 + np.argmax(nd.sum(km > 0.5, m, range(1, c + 1))); near = nd.binary_dilation(m, iterations=5); km = np.where(near, km, 0)
    ng = nd.binary_dilation(kg > 0.5, iterations=4); g2 = np.where(ng, np.minimum(g, np.maximum(r, b)), g)  # 가장자리에 묻은 초록·분홍 빼기
    r2 = np.where(near, np.minimum(r, g + 14), r); b2 = np.where(near, np.minimum(b, g + 14), b); al = (1 - kg) * (1 - km)
    # 구멍: 바닥이 어둡게 비친다. 라벨: 가장자리 그늘과 종이 결만 얇게. 창: 위쪽 그늘과 비스듬한 유리빛
    def shade(mask, k, off, amt): s = nd.gaussian_filter(nd.shift((~mask).astype(float), (off, 0), order=0, mode="nearest"), k); return (s * amt).clip(0, 1)
    dark = np.where(m, shade(m, 7, 2, 0.75), 0) + np.where(win, shade(win, 14, 9, 1.0), 0); hole = (kg > 0.5) & (lab != edge) & ~win; dark = np.where(hole, 0.9, dark).clip(0, 0.92)
    yy, xx = np.mgrid[: a.shape[0], : a.shape[1]]; t = xx + yy * 0.55; lite = np.where(win, 0.13 * ((t > 480) & (t < 640)) + 0.07 * ((t > 668) & (t < 716)) + 0.03, 0) * (1 - dark)
    lite = np.where(m, 0.05, lite); under = dark + lite * (1 - dark); uc = np.where(under > 0, 255 * lite * (1 - dark) / np.maximum(under, 1e-6), 0)
    A = al + under * (1 - al); mix = lambda c0: np.where(A > 0, (c0 * al + uc * under * (1 - al)) / np.maximum(A, 1e-6), 0)
    im = np.dstack([mix(r2), mix(g2), mix(b2), A * 255 * nd.binary_dilation(solid | win, iterations=1)])[B[1]:B[3], B[0]:B[2]]
    save(im, f"c{n}", (W, H), 88); save(im, f"s{n}", (340, 218), 80)
    sx, sy = 100 / (B[2] - B[0]), 64 / (B[3] - B[1]); q = lambda z: [round(float(v), 1) for v in ((z[0] - B[0]) * sx, (z[1] - B[1]) * sy, (z[2] - z[0]) * sx, (z[3] - z[1]) * sy)]
    out.append([q(box(win)), q(box(m))])
a = rgb(f"{D}/reel.png"); r, g, b = a[..., 0], a[..., 1], a[..., 2]; k = ((g - np.maximum(r, b) - 25) / 150).clip(0, 1); im = np.dstack([r, np.minimum(g, np.maximum(r, b)), b, (1 - k) * 255]); mid = a.shape[1] // 2
for f, x0, x1, s in (("pack", 0, mid, 560), ("hub", mid, a.shape[1], 320)):
    p = im[:, x0:x1]; q = box(nd.binary_opening(p[..., 3] > 128, iterations=3)); save(p[q[1]:q[3], q[0]:q[2]], f, (s, s), 90)
print(json.dumps(out).replace(" ", ""))
