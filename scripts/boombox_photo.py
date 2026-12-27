# 레트로 카세트 본체를 GPT 가 만든 사실적인 그림으로 바꾼다.
#   python scripts/boombox_photo.py <그림 폴더> <3D 그림 폴더> <내보낼 폴더>
# 그림 폴더: gp, g-wide, g-545, g-590, g-635, g-680 (.png, 초록 바탕의 본체), parts.png (콘·손잡이·단추)
# 3D 그림 폴더: boombox3d.py 가 만든 body*.webp, dial*.webp, cone, keys, knob. 자리와 테두리는 모두 이 그림에 맞춘다
import os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as ni
from scipy.optimize import minimize

SRC, OLD, OUT = sys.argv[1:4]
BODY = {"p": ("gp", "body", "dial", .82534, 174, 30, 360), "wide": ("g-wide", "body-wide", "dial-wide", .86824, 30, 81, 500), "545": ("g-545", "body-545", "dial-545", .84633, 30, 117, 545),
        "590": ("g-590", "body-590", "dial-590", .78178, 30, 147, 590), "635": ("g-635", "body-635", "dial-635", .72638, 30, 173, 635), "680": ("g-680", "body-680", "dial-680", .67831, 30, 195, 680)}
arr = lambda im: np.asarray(im).astype(np.float32)
load = lambda d, n: Image.open(os.path.join(d, n))
save = lambda a, n, q=90: Image.fromarray(np.clip(a + .5, 0, 255).astype(np.uint8)).save(os.path.join(OUT, n), quality=q, method=6)

def key(rgb):  # 초록 바탕 → 투명. 가장자리의 초록기는 안쪽 색으로 메운다
    over = rgb[..., 1] - np.maximum(rgb[..., 0], rgb[..., 2])
    a = np.clip(1 - (over - 12) / 150, 0, 1)
    bad = ni.binary_dilation(over > 10, iterations=2)
    i = ni.distance_transform_edt(bad, return_distances=False, return_indices=True)
    return rgb[i[0], i[1]], a

def edges(g):
    g = ni.gaussian_filter(g, 1.6)
    e = np.hypot(ni.sobel(g, 0), ni.sobel(g, 1))
    return np.minimum(e, 160)

def body(k):
    src, name, dial, s, ox, oy, W = BODY[k]
    if not os.path.exists(os.path.join(SRC, src + ".png")): return
    old = arr(load(OLD, name + ".webp").convert("RGBA")); H, w = old.shape[:2]
    rgb, cut = key(arr(load(SRC, src + ".png").convert("RGB").resize((1536, 1024), Image.LANCZOS)))
    # 자리 맞추기: 윤곽이 3D 그림과 가장 잘 겹치도록 1~2점 안에서 옮기고 늘인다
    base = np.where(old[..., 3:] > 128, old[..., :3], 60).mean(2); gray = rgb.mean(2)
    small = lambda g: g[::2, ::2]
    eo = small(edges(base)); eo = eo - eo.mean()
    def warp(ch, p, step=1):
        return ni.affine_transform(ch, [s * p[0] * step, s * p[1] * step], [oy + p[2], ox + p[3]], (len(range(0, H, step)), len(range(0, w, step))), order=1 if step > 1 else 3, mode="nearest")
    eg = edges(gray)
    def cost(q):
        e = warp(eg, (1 + q[0] / 500, 1 + q[1] / 500, q[2], q[3]), 2); e = e - e.mean()
        return -float((e * eo).sum() / np.sqrt((e * e).sum() * (eo * eo).sum()))
    r = minimize(cost, [0, 0, 0, 0], method="Powell", options={"xtol": .02, "ftol": 1e-5, "maxiter": 6})
    q = r.x if r.fun < cost([0, 0, 0, 0]) else [0, 0, 0, 0]; p = (1 + q[0] / 500, 1 + q[1] / 500, q[2], q[3])
    print(name, "맞춤", np.round(q, 2), round(-cost([0, 0, 0, 0]), 3), "→", round(-r.fun, 3), flush=True)
    new = np.dstack([warp(rgb[..., c], p) for c in range(3)])
    blur = ni.gaussian_filter(new, (1.1, 1.1, 0)); new = np.clip(new + (new - blur) * .55, 0, 255)
    near = ni.maximum_filter(old[..., 3], 9)  # 테두리는 새 그림의 것. 3D 그림에서 멀리 벗어난 점만 버린다
    save(np.dstack([new, np.minimum(np.clip(warp(cut, p), 0, 1) * 255, near)]), name + ".webp")
    # 불 켜진 주파수 창: 같은 그림에서 글자와 빨간 띠를 전구 색으로 밝히고, 위쪽에 숨은 전구빛을 얹는다
    u = H / 292; dw, dh = load(OLD, dial + ".webp").size
    x0, y0, x1, y1 = 66.5 * u, 70.5 * u, w - 66.5 * u, 120.1 * u
    d = arr(Image.fromarray(new.astype(np.uint8)).crop((round(x0), round(y0), round(x1), round(y1))).resize((dw, dh), Image.LANCZOS))
    lit0 = arr(load(OLD, dial + ".webp").convert("RGBA"))
    hi = d.max(2); lo = d.min(2); red = np.clip((hi - lo - 50) / 60, 0, 1)[..., None]; ink = np.clip((lo - 70) / 90, 0, 1)[..., None]
    yy = np.linspace(0, 1, dh)[:, None, None]; xx = np.arange(dw)[None, :, None] / dh
    lamps = .72 + .28 * np.cos(xx * 2 * np.pi / .94)
    glow = np.exp(-yy / .13) * lamps * np.array([128, 88, 44]) + np.array([22, 14, 6]) * (1 - yy * .5)
    lit = d * 1.05 + glow * (1 - red) * (1 - ink)
    lit = lit * (1 - ink) + np.array([255, 226, 158]) * (.72 + .28 * hi[..., None] / 255) * ink
    r2 = d * np.array([1.0, .9, .72]) + np.array([14, 18, 4]) + np.exp(-(1 - yy) / .1) * lamps * np.array([34, 24, 8])
    lit = lit * (1 - red) + r2 * red
    save(np.dstack([lit, lit0[..., 3]]), dial + ".webp", 88)

def parts():
    im = load(SRC, "parts.png").convert("RGB").resize((1536, 1024)); rgb, a = key(arr(im))
    lab, n = ni.label(a > .5); box = [b for i, b in enumerate(ni.find_objects(lab)) if (lab[b] == i + 1).sum() > 20000]
    box.sort(key=lambda b: (b[0].start > 600, b[1].start)); cone, knob, black, redk = box
    def cut(b, w, h):
        px = np.dstack([rgb[b], a[b] * 255]); pre = px.copy(); pre[..., :3] *= pre[..., 3:] / 255
        o = np.dstack([arr(Image.fromarray(pre[..., c]).resize((w, h), Image.LANCZOS)) for c in range(4)]); al = np.clip(o[..., 3:], 1, 255)
        return np.dstack([np.clip(o[..., :3] * 255 / al, 0, 255), np.clip(o[..., 3], 0, 255)])
    # 콘: 살짝 눌린 원을 바른 원으로
    o = arr(load(OLD, "cone.webp").convert("RGBA")); ys, xs = np.where(o[..., 3] > 128); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    c = np.zeros_like(o); c[y0:y1, x0:x1] = cut(cone, x1 - x0, y1 - y0); save(c, "cone.webp", 90)
    # 단추: 검정과 빨강을 나란히 (두 배 크기)
    o = arr(load(OLD, "keys.webp").convert("RGBA")); ys, xs = np.where(o[..., 3] > 128); t = 2 * ys.min(); k = np.zeros((240, 1000, 4), np.float32)
    for b, x in ((black, 0), (redk, 520)):
        e = cut((slice(b[0].start, b[0].stop - 12), b[1]), 480, 240 - t); k[t:, x:x + 480] = e
    save(k, "keys.webp", 92)
    # 손잡이 13장: 빨간 표시만 옮긴다 (두 배 크기)
    o = arr(load(OLD, "knob.webp").convert("RGBA")); f = []
    for i in range(13):
        g = o[:, i * 192:(i + 1) * 192]; ys, xs = np.where(g[..., 3] > 128); y0, x0, x1 = 2 * ys.min(), 2 * xs.min(), 2 * xs.max() + 2
        e = np.zeros((168, 384, 4), np.float32); e[y0:, x0:x1] = cut((slice(knob[0].start, knob[0].stop - 6), knob[1]), x1 - x0, 168 - y0)
        m = (g[..., 0] - np.maximum(g[..., 1], g[..., 2]) > 60) & (g[..., 3] > 128); my, mx = np.where(m)
        if len(mx):
            l, r, top = 2 * mx.min(), 2 * mx.max() + 2, 2 * my.min(); v = e[top:, l:r, :3].mean(2, keepdims=True); v = .55 + .45 * v / max(1, v.mean())
            e[top:, l:r, :3] = np.clip(np.array([200, 26, 32]) * v, 0, 255)
        f.append(e)
    save(np.hstack(f), "knob.webp", 90)

os.makedirs(OUT, exist_ok=True)
parts()
for k in (sys.argv[4].split(",") if len(sys.argv) > 4 else BODY): body(k)
