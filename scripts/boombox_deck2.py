# 레트로 카세트 가로 본체를 더블 데크로 다시 짠다 (데크 2개, 작은 스피커 없음).
#   python scripts/boombox_deck2.py <boombox_photo.py 가 내보낸 폴더> <내보낼 폴더>
# 아래쪽은 모두 body-wide 의 조각(가죽·큰 스피커·데크·표시창)으로 만들고, 손잡이와 주파수 창은 너비마다의 그림을 그대로 쓴다.
# 자리(1 = 배치 단위)는 skins.css 의 --r --sx --sy --dx --ds 와 같아야 한다
import os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage as ni

SRC, OUT = sys.argv[1:3]
K = 3.2
LAY = {500: (50, 12, 68, .9), 545: (55, 14, 73, .96), 590: (62, 15, 76.5, 1), 635: (62, 15, 84, 1), 680: (62, 15, 91.5, 1)}  # 스피커 반지름, 옆 여백, 데크 중심까지, 데크 크기
CY, BOT = 207, 242.7
px = lambda v: int(round(v * K))
w0 = Image.open(os.path.join(SRC, "body-wide.webp")).convert("RGBA").resize((px(500), px(292)), Image.LANCZOS)
W0 = np.asarray(w0).astype(np.float32)
rng = np.random.default_rng(7)

def leather(h, w):  # 스피커와 데크 사이 가죽 조각을 이어 붙여 넓은 가죽을 만든다
    pool = [W0[px(130):px(158), px(146):px(174), :3], W0[px(130):px(158), px(326):px(354), :3], W0[px(250):px(278), px(142):px(170), :3], W0[px(250):px(278), px(330):px(358), :3]]
    n = min(min(p.shape[:2]) for p in pool); mean = np.mean([p.mean((0, 1)) for p in pool], 0)
    pool = [p[:n, :n] - ni.gaussian_filter(p[:n, :n], (14, 14, 0)) for p in pool]
    f = np.clip(np.minimum(np.arange(n) + 1, n - np.arange(n)) / (n * .22), 0, 1); m = np.outer(f, f)[..., None] ** .5; s = int(n * .72)
    a = np.zeros((h + 2 * n, w + 2 * n, 3), np.float32); q = np.zeros((h + 2 * n, w + 2 * n, 1), np.float32)
    for y in range(0, h + n, s):
        for x in range(0, w + n, s):
            p = pool[rng.integers(len(pool))]; p = p[:, ::-1] if rng.random() < .5 else p
            a[y:y + n, x:x + n] += p * m; q[y:y + n, x:x + n] += m ** 2
    return (a / np.sqrt(np.maximum(q, 1e-3)))[n // 2:n // 2 + h, n // 2:n // 2 + w] + mean

def rect(h, w, soft, r):  # 모서리가 둥글고 가장자리가 옅어지는 네모
    y, x = np.mgrid[:h, :w]; d = np.hypot(np.maximum(np.abs(x - (w - 1) / 2) - (w / 2 - r), 0), np.maximum(np.abs(y - (h - 1) / 2) - (h / 2 - r), 0))
    return np.clip((r - d) / soft, 0, 1)[..., None]

def put(dst, src, m, x, y):
    h, w = src.shape[:2]; dst[y:y + h, x:x + w, :3] = dst[y:y + h, x:x + w, :3] * (1 - m) + src[..., :3] * m

def scaled(x0, y0, x1, y1, s):
    return np.asarray(w0.crop((px(x0), px(y0), px(x1), px(y1))).convert("RGB").resize((px((x1 - x0) * s), px((y1 - y0) * s)), Image.LANCZOS)).astype(np.float32)

font = ImageFont.truetype("C:/Windows/Fonts/arialbd.ttf" if os.name == "nt" else "Arial_Bold.ttf", px(8.4))
for W, (r, sx, dx, ds) in LAY.items():
    name = "wide" if W == 500 else str(W)
    top = Image.open(os.path.join(SRC, f"body-{name}.webp")).convert("RGBA").resize((px(W), px(292)), Image.LANCZOS); b = np.asarray(top).astype(np.float32).copy()
    # 손잡이와 위 뚜껑은 가장 깨끗한 body-wide 의 것. 끝과 가운데는 그대로, 그 사이만 옆으로 늘인다
    up, c0, c1 = px(62), px(W / 2 - 90), px(W / 2 + 90); part = lambda x0, x1, w: np.asarray(w0.crop((px(x0), 0, px(x1), up)).resize((w, up), Image.LANCZOS)).astype(np.float32)
    b[:up] = np.hstack([part(0, 40, px(40)), part(40, 160, c0 - px(40)), part(160, 340, c1 - c0), part(340, 460, b.shape[1] - px(40) - c1), part(460, 500, px(40))])
    y0, cut = px(125.5), px(150)
    low = np.zeros((px(292) - y0, px(W), 4), np.float32); low[..., 3] = 0
    low[:, :cut] = W0[y0:, :cut]; low[:, -cut:] = W0[y0:, -cut:]
    mid = W0[y0:, px(160):px(161)].mean(1, keepdims=True); low[:, cut:-cut] = mid  # 아래 모서리와 그늘은 그대로 잇는다
    le = leather(px(156), px(W)); m = rect(px(156), px(W) - 2 * px(145) + 2 * px(3), px(4), px(4)); x = px(142)
    put(low, le[:, x:x + m.shape[1]], m, x, px(127) - y0)
    f = np.linspace(0, 1, px(3))[:, None, None]; low[:px(3), :, :3] = b[y0:y0 + px(3), :, :3] * (1 - f) + low[:px(3), :, :3] * f; low[:px(3), :, 3] = b[y0:y0 + px(3), :, 3]
    b[y0:] = low
    for left in (True, False):
        if r != 62:  # 좁은 본체: 스피커를 조금 줄여 데크 두 개의 자리를 낸다
            c = 77 if left else W - 77; n = px(2 * 74); yy, xx = np.mgrid[:n, :n]; d = np.hypot(yy - n / 2, xx - n / 2); m = (np.clip((px(73.5) - d) / px(2), 0, 1) * np.clip((px(74 + 71) - yy) / px(1), 0, 1))[..., None]
            ex, ey = px(c - 74), px(CY - 74); put(b, le[:n, 40:40 + n], m, ex, ey)
            s = r / 62; o = 77 if left else 423; p = scaled(o - 68, CY - 68, o + 68, CY + 68, s); n = p.shape[0]; yy, xx = np.mgrid[:n, :n]; d = np.hypot(yy - n / 2, xx - n / 2); m = np.clip((n / 2 * .985 - d) / px(1.6), 0, 1)[..., None]
            c = sx + r if left else W - sx - r; put(b, p, m, px(c) - n // 2, px(CY) - n // 2)
        p = scaled(174.6, 127.4, 325.4, 244.4, ds); m = rect(*p.shape[:2], px(1.6), px(5)); c = W / 2 + (-dx if left else dx)
        put(b, p, m, px(c - 75.4 * ds), px(BOT + 1.7) - p.shape[0])
        im = Image.fromarray(np.clip(b, 0, 255).astype(np.uint8)); ImageDraw.Draw(im).text((px(c + 56 * ds), px(BOT - 106.4 * ds)), "A" if left else "B", font=font.font_variant(size=px(8.4 * ds)), fill=(20, 20, 22, 255), anchor="mm"); b = np.asarray(im).astype(np.float32).copy()
    # 표시창도 데크마다 하나씩, 데크와 같은 너비 (양 끝은 그대로 두고 가운데만 줄인다)
    p = scaled(175, 244.2, 325, 283, 1); n = px(75 * ds); p = np.hstack([p[:, :n], p[:, -n:]])
    for c in (W / 2 - dx, W / 2 + dx): put(b, p, rect(*p.shape[:2], px(1.2), px(3)), px(c) - n, px(244.2))
    Image.fromarray(np.clip(b, 0, 255).astype(np.uint8)).save(os.path.join(OUT, f"body-{name}.webp"), quality=90, method=6)

# 세로 본체도 손잡이와 위 뚜껑은 같은 조각으로
b = np.asarray(Image.open(os.path.join(SRC, "body.webp")).convert("RGBA")).astype(np.float32).copy(); k = b.shape[1] / 360; q = lambda v: int(round(v * k)); up = q(60.5)
part = lambda x0, x1, w: np.asarray(w0.crop((px(x0), 0, px(x1), px(60.5))).resize((w, up), Image.LANCZOS)).astype(np.float32)
b[:up] = np.hstack([part(0, 40, q(40)), part(40, 160, q(90) - q(40)), part(160, 340, q(270) - q(90)), part(340, 460, q(320) - q(270)), part(460, 500, b.shape[1] - q(320))])
Image.fromarray(np.clip(b, 0, 255).astype(np.uint8)).save(os.path.join(OUT, "body.webp"), quality=90, method=6)
