"""상표 로고를 스킨에 맞게 다듬어 skins/logo/ 로 내보내고, 카세트 라디오 몸체의 이름을 브리츠로 바꾼다.
쓰는 법: python scripts/logos.py <받은 로고가 든 폴더> [body] [wave]   (로고 원본은 저장소에 두지 않는다)"""
import sys, os, glob
import numpy as np
from PIL import Image, ImageFilter
D = sys.argv[1]; OUT = "skins/logo"


def smooth(m, k):  # 작은 흑백 모양을 키워도 가장자리가 매끈하게
    m = m.resize((m.width * k, m.height * k), Image.BICUBIC).filter(ImageFilter.GaussianBlur(k * 0.55))
    return m.point(lambda v: max(0, min(255, round((v - 128) * k * 0.9 + 128)))).resize((m.width * k // 2, m.height * k // 2), Image.LANCZOS)


def save(m, name, w=None):
    m = m.crop(m.getchannel("A").getbbox())
    if w: m = m.resize((w, round(m.height * w / m.width)), Image.LANCZOS)
    m.save(f"{OUT}/{name}.webp", quality=95, method=6); print(name, m.size)


# 브리츠: 검은 글자만 (® 는 작아서 뺀다)
b = np.array(Image.open(f"{D}/bz.png").convert("L")).astype(float); b[:, 335:] = 255
m = smooth(Image.fromarray(np.clip(255 - b, 0, 255).astype(np.uint8)), 6); m = m.crop(m.point(lambda v: 255 * (v > 40)).getbbox())
britz = Image.new("RGBA", m.size, (22, 22, 24, 255)); britz.putalpha(m); save(britz, "britz", 600)
# 소리바다: 흰 바탕을 지우고 글자의 색(회색 → 하늘색)은 그대로
s = np.array(Image.open(f"{D}/sb.png").convert("RGB")).astype(float)[20:140, 200:560]; lum = s.min(2)
m = smooth(Image.fromarray(np.clip((255 - lum) * 1.5, 0, 255).astype(np.uint8)), 6); col = np.zeros((*m.size[::-1], 4), np.uint8)
yy = np.linspace(0, 1, m.height)[:, None]; bb = m.point(lambda v: 255 * (v > 40)).getbbox(); t = np.clip((yy - bb[1] / m.height) / ((bb[3] - bb[1]) / m.height), 0, 1)
ink = s.copy(); dark = lum < 170; row = lambda x0, x1: [s[y, x0:x1][dark[y, x0:x1]].mean(0) if dark[y, x0:x1].sum() > 2 else None for y in range(s.shape[0])]
def ramp(x0, x1):
    r = row(x0, x1); ys = [i for i, v in enumerate(r) if v is not None]; v = np.array([r[i] for i in ys]); p = [np.polyfit(ys, v[:, c], 1) for c in range(3)]
    y = np.linspace(0, s.shape[0] - 1, m.height); y = np.clip(y, ys[0], ys[-1]); return np.stack([np.polyval(q, y) for q in p], 1)
cut = 368 - 200; X = np.linspace(0, s.shape[1], m.width) < cut
rgb = np.where(X[None, :, None], ramp(30, cut)[:, None], ramp(cut, 345)[:, None]); o = Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8)).convert("RGBA"); o.putalpha(m); save(o, "soribada", 640)
w = Image.new("RGBA", m.size, (255, 255, 255, 255)); w.putalpha(m); save(w, "soribada-w", 640)
# 애플: 흰색·검정은 화면에서 색을 입힌다 (모양만)
save(Image.open(f"{D}/ap.png").convert("RGBA"), "apple", 200)
# 윈앰프 번개: 바깥 흰 바탕만 지운다 (마름모 안의 흰색은 남긴다)
a = Image.open(f"{D}/wl.png").convert("RGB"); from PIL import ImageDraw
f = a.copy(); [ImageDraw.floodfill(f, p, (255, 0, 255), thresh=90) for p in ((0, 0), (599, 0), (0, 599), (599, 599))]
k = np.array(f); al = Image.fromarray((~((k[..., 0] == 255) & (k[..., 1] == 0) & (k[..., 2] == 255)) * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1.4)); a = a.filter(ImageFilter.GaussianBlur(0.8)).convert("RGBA"); a.putalpha(al); save(a, "winamp", 256)
# 귀멸의 칼날 무한성편
Image.MAX_IMAGE_PIXELS = None; save(Image.open(f"{D}/ka.png").convert("RGBA"), "castle", 900)

BZ = {  # 그림: (글자가 놓인 금속의 위, 아래, 글자 가운데들, 진하기)
    "skins/boombox/body.webp": (517, 566, (720,), 1), "skins/boombox/body-wide.webp": (452, 484, (583, 1018), 1), "skins/boombox/body-545.webp": (430, 464, (640, 1107), 1),
    "skins/boombox/body-590.webp": (416, 450, (705, 1195), 1), "skins/boombox/body-635.webp": (416, 450, (748, 1286), 1), "skins/boombox/body-680.webp": (416, 450, (797, 1383), 1),
    "skins/reel/t-chart-tape.webp": (271, 297, (380,), 1), "skins/round/chart-tape.webp": (373, 386, (368,), 1), "icons/chart-tape/icon-512.png": (229, 245, (256,), 0.8), "icons/chart-tape/icon-maskable-512.png": (235, 248, (256,), 0.8)}
if "body" in sys.argv[2:]:  # 카세트: BUNNY 를 옆 금속결로 덮고 그 자리에 브리츠 (아직 BUNNY 인 그림에만 한 번)
    lg = Image.open(f"{OUT}/britz.webp").convert("RGBA")
    for p, (y0, y1, cs, op) in BZ.items():
        im = Image.open(p).copy(); H = y1 - y0; a, b = y0 + round(H * 0.08), y1 - round(H * 0.04)
        for c in cs:
            n = round(H * 1.35) + 4; w = 2 * n; A = np.array(im); src = A[a:b, c - 2 * n - 4:c - n - 4].astype(float); t = np.concatenate([src[:, ::-1], src], 1); x = c - n  # 왼쪽 빈 금속을 거울처럼 이어 덮는다
            lr = np.linspace(0, 1, w)[None, :, None]; t += (A[a:b, x - 5:x].mean((0, 1)) * (1 - lr) + A[a:b, x + w:x + w + 5].mean((0, 1)) * lr) - t.mean((0, 1))
            e = max(2, round(H * 0.22)); ram = np.minimum(1, np.minimum(np.arange(w) + 1, np.arange(w)[::-1] + 1) / e)[None, :, None]; A[a:b, x:x + w] = np.clip(A[a:b, x:x + w] * (1 - ram) + t * ram, 0, 255); im = Image.fromarray(A)
            h = round(H * 0.74); L = lg.resize((round(lg.width * h / lg.height), h), Image.LANCZOS); L.putalpha(L.getchannel("A").point(lambda v: round(v * op))); im.paste(L, (c - L.width // 2, round((y0 + y1 - h) / 2)), L)
        im.save(p, **({"quality": 92, "method": 6} if p.endswith("webp") else {})); print(p)
    i = Image.open("icons/chart-tape/icon-512.png"); i.resize((192, 192), Image.LANCZOS).save("icons/chart-tape/icon-192.png"); i.resize((180, 180), Image.LANCZOS).save("icons/chart-tape/apple-touch-icon.png")

if "wave" in sys.argv[2:]:  # 소리바다 몸체: 이름판의 글자를 물결로 덮고 로고를 얹는다 (scripts/wave.py 로 새로 뽑은 그림에 한 번)
    from PIL import ImageDraw
    wt = Image.open("skins/wave/water.webp").convert("RGB")
    def plate(name, box, rad, lw, shift):
        im = Image.open(f"skins/wave/{name}.webp").convert("RGBA"); x0, y0, x1, y1 = box; w, h = x1 - x0, y1 - y0; k = h / wt.height * 1.15; W = wt.resize((round(wt.width * k), round(wt.height * k)), Image.LANCZOS).crop((shift, 4, shift + w, 4 + h))
        m = Image.new("L", (w, h)); ImageDraw.Draw(m).rounded_rectangle((5, 5, w - 6, h - 6), rad, fill=255); im.paste(W, (x0, y0), m.filter(ImageFilter.GaussianBlur(4)))
        L = Image.open(f"{OUT}/soribada-w.webp").convert("RGBA"); L = L.resize((lw, round(L.height * lw / L.width)), Image.LANCZOS); at = ((x0 + x1 - lw) // 2, (y0 + y1 - L.height) // 2)
        g = Image.new("RGBA", im.size); d = Image.new("RGBA", L.size, (2, 22, 70, 255)); d.putalpha(L.getchannel("A")); [g.alpha_composite(d, (at[0] + a, at[1] + b)) for a in range(-3, 4) for b in range(-3, 5)]; al = im.getchannel("A"); im.alpha_composite(g.filter(ImageFilter.GaussianBlur(0.8))); im.alpha_composite(L, at); im.putalpha(al)
        im.save(f"skins/wave/{name}.webp", quality=92, method=6)
    plate("top", (450, 42, 782, 146), 30, 270, 60); plate("bot", (884, 58, 1156, 132), 34, 200, 420)
