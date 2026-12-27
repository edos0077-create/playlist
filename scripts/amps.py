# 레트로 앰프의 부품 그림: GPT 가 그린 부품 모음(silver.png 처럼 모습마다 한 장)을 오려 skins/amp/<이름>/ 로 내보낸다.
#   python scripts/amps.py <그림 폴더> <내보낼 폴더> [이름…]
# frame=화면이 있는 판, plate=금속만 있는 판, lcd=작은 화면 틀 (모두 border-image 로 늘려 쓴다). 끝에 찍히는 칸 크기를 skins.css 의 --f-* 에 넣는다
import os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as ni

SRC, OUT, *ONLY = sys.argv[1:]
S = 0.6    # 원본 → 내보낼 크기
C = 0.3    # 원본 → 화면 크기(css px)
# 줄 장식 시작·끝, 화면 홈 테의 위·아래(바닥에서)·옆 시작, 화면 안쪽까지의 폭, 그대로 둘 위·아래 테, 금속결을 뜰 띠(바닥에서 위·아래)
THEMES = {
    "silver": (45, 79, 112, 89, 20, 22, 17, 17), "black": (51, 87, 122, 65, 27, 12, 17, 17), "white": (45, 85, 124, 68, 34, 16, 17, 17),
    "win": (38, 90, 128, 42, 20, 14, 20, 20), "aqua": (48, 70, 118, 62, 36, 12, 30, 17), "hifi": (29, 80, 110, 48, 20, 18, 17, 17, 34, 8), "tube": (60, 104, 126, 64, 42, 24, 52, 64, 50, 27),
    "neon": (57, 96, 128, 54, 18, 26, 24, 24, 40, 24), "dot": (47, 97, 129, 80, 25, 16, 22, 20), "idol": (30, 64, 90, 46, 20, 14, 17, 12, 34, 10), "santa": (58, 90, 113, 118, 38, 14, 50, 48, 104, 50),
}
GREEN = {"neon", "idol"}                     # 배경이 초록인 그림 (나머지는 마젠타)
OLD = {"silver", "black", "white"}           # 모서리를 둥글게 다시 깎고 채워진 홈을 색으로 찾는 첫 그림들
CHAR = {"idol": (880, 1262, 628, 984), "santa": (934, 1254, 634, 985)}  # 바니

def cutrows(a, y0, y1):  # y0~y1 줄을 덜어 내고 여섯 줄을 섞어 잇는다
    n = 6
    if y1 - y0 <= n: return a
    f = np.linspace(0, 1, n)[:, None, None]
    return np.vstack([a[:y0], a[y0:y0 + n] * (1 - f) + a[y1 - n:y1] * f, a[y1:]])

for name, T in THEMES.items():
    if ONLY and name not in ONLY: continue
    r0, r1, top, bot, side, deep, et, eb = T[:8]; hi, lo = T[8:] or (bot - 16, 18)
    d = os.path.join(OUT, name); os.makedirs(d, exist_ok=True)
    p = np.asarray(Image.open(os.path.join(SRC, name + ".png")).convert("RGB")).astype(np.float32)
    raw = p.copy(); R_, G_, B_ = p[..., 0], p[..., 1], p[..., 2]
    m = ~((G_ > 150) & (R_ < 120) & (B_ < 120)) if name in GREEN else ~((R_ > 170) & (G_ < 120) & (B_ > 170))
    lab, _ = ni.label(ni.binary_opening(m, iterations=2))
    soft = np.clip((ni.gaussian_filter(ni.binary_erosion(ni.binary_opening(m, iterations=2), iterations=2).astype(np.float32), 1.6) - .35) / .4, 0, 1)
    if name not in OLD:  # 가장자리에 묻은 배경색을 뺀다
        edge = ni.binary_dilation(~m, iterations=9)
        if name in GREEN: p[..., 1] = np.where(edge, np.minimum(p[..., 1], np.maximum(p[..., 0], p[..., 2])), p[..., 1])
        else:
            over = np.where(edge, np.clip(np.minimum(p[..., 0], p[..., 2]) - p[..., 1], 0, None), 0) * (.9 if name != "dot" else .6)
            p[..., 0] -= over * .55 if name == "santa" else over; p[..., 2] -= over
    if name == "santa": p[790:940, 680:1015] = raw[790:940, 680:1015]  # 보랏빛 켜진 단추는 그대로
    rgba = np.dstack([p, soft * 255])
    box = [s for s in ni.find_objects(lab) if s[0].stop - s[0].start > 40]
    row = lambda y: sorted([s for s in box if abs((s[0].start + s[0].stop) / 2 - y) < 45 and s[1].stop - s[1].start > 100], key=lambda s: s[1].start)
    def save(a, f, size=None, q=90):
        im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
        im.resize(size or (round(a.shape[1] * S), round(a.shape[0] * S)), Image.LANCZOS).save(os.path.join(d, f + ".webp"), quality=q, method=6)
    pan = rgba[box[0]][3:-3, 4:-4].copy()
    if name == "dot":  # 두꺼운 테를 얇게: 옆 플라스틱과 화면 둘레 고무
        flip = lambda a: a.swapaxes(0, 1)
        def thin(a, cuts):
            n = a.shape[0]
            for a0, a1 in cuts: a = cutrows(a[::-1], a0, a1)[::-1]; a = cutrows(a, a0, a1)
            return a
        pan = flip(thin(flip(pan), [(68, 95), (10, 46)])); pan = cutrows(pan, 136, 162); pan = cutrows(pan[::-1], 84, 110)[::-1]
    h, w = pan.shape[:2]
    if name == "santa": v = pan[h - 114:h - 46, 52:222]; pan[h - 114:h - 46, 222:w - 222] = np.hstack([v[:, ::-1], v] * 4)[:, :w - 444]; q = pan[h - 60:, 90:w // 2 - 170].copy(); q = np.hstack([q, q[:, ::-1]] * 3)[:, :340]; pan[h - 60:, w // 2 - 170:w // 2 + 170] = q  # 아래쪽 은색 장식을 벨벳으로 덮는다
    def rounded(a, R):  # 모서리만 둥글게 뚫는다
        ah, aw = a.shape[:2]; y, x = np.mgrid[:ah, :aw] + .5
        dx = np.maximum(np.abs(x - aw / 2) - (aw / 2 - R), 0); dy = np.maximum(np.abs(y - ah / 2) - (ah / 2 - R), 0); k = np.clip(R - np.hypot(dx, dy) + .5, 0, 1) * 255; a[..., 3] = k if name in OLD or a is not pan else np.minimum(k, a[..., 3])
    if name != "santa": rounded(pan, 34)
    metal = pan[h - hi:h - lo, side + 10:w - side - 10].copy()                    # 화면 아래 금속 띠
    if name == "santa": metal = pan[h - hi:h - lo, 52:222]; metal = np.hstack([metal, metal[:, ::-1]] * 3)
    metal[..., 3] = 255; tile = np.vstack([metal, metal[::-1]])
    def trim(a):  # 제목 띠와 아래 테를 얇게
        a = cutrows(a, h - bot + 13, h - eb); a = cutrows(a, r1 + 7, top - 5); return cutrows(a, et, r0 - 8)
    fr = trim(pan); cut = max(0, r0 - 8 - et - 6) + max(0, top - 5 - r1 - 7 - 6); t2 = top - cut; b2 = fr.shape[0] - (h - bot - cut)
    save(fr, "frame", q=88)
    pl = pan.copy(); y0, y1, x0, x1 = top - 6, h - bot + 12, side - 6, w - side + 6
    big = np.vstack([tile] * ((y1 - y0) // tile.shape[0] + 1))[:y1 - y0]; big = np.asarray(Image.fromarray(big.astype(np.uint8)).resize((x1 - x0, y1 - y0))).astype(np.float32)
    yy, xx = np.mgrid[y0:y1, x0:x1]; k = np.clip(np.minimum(np.minimum(xx - x0, x1 - 1 - xx), np.minimum(yy - y0, y1 - 1 - yy)) / 6, 0, 1)[..., None]
    pl[y0:y1, x0:x1, :3] = pl[y0:y1, x0:x1, :3] * (1 - k) + big[..., :3] * k; save(trim(pl), "plate", q=86)
    lcd = pan[top - 2:h - bot + 4, side - 2:w - side + 2].copy(); lh, lw = lcd.shape[:2]    # 작은 화면 틀: 모서리만 둥글게
    rounded(lcd, 20); save(lcd, "lcd", q=86)
    save(np.hstack([tile, tile[:, ::-1]])[:, :, :3], "metal", (600, round(tile.shape[0] * S)), 82)
    a, dn, on = row(np.median([s[0].start for s in box[1:4]]) + 70)[:3]
    rgba[on][..., 3] = np.where(ni.binary_fill_holes(rgba[on][..., 3] > 128), 255, rgba[on][..., 3])
    for f, s in (("btn", a), ("btn-dn", dn), ("btn-on", on)): save(rgba[s], f, (160, 76))
    big, small = [s for s in box if 940 < s[0].start < 1160 and 80 < s[0].stop - s[0].start < 230 and 100 < s[1].stop - s[1].start < 700 and s[1].start < (620 if name in CHAR else 900)][:2]
    if small[1].stop - small[1].start > big[1].stop - big[1].start: big, small = small, big
    if name in CHAR: y0, y1, x0, x1 = CHAR[name]; save(rgba[y0:y1, x0:x1], "char", (round((x1 - x0) * .75), round((y1 - y0) * .75)))
    save(rgba[big], "grip", (156, 48)); save(rgba[small], "knob", (56, 56)); save(np.rot90(rgba[small]), "knob-r", (56, 56))
    g0, g1 = [s for s in box if s[0].start > 1150 and s[1].stop - s[1].start > 700][:2] if name != "santa" else ((slice(1262, 1386), slice(13, 1011)), (slice(1398, 1533), slice(13, 1011)))
    q = p[g1]; sat = q.max(2) - q.min(2); mid = sat[sat.shape[0] // 2]; xs = np.where(mid > 90)[0]; ys = np.where(sat[:, sat.shape[1] // 2] > 90)[0]
    in_ = (slice(ys[0] + (ys[-1] - ys[0]) // 5, ys[-1] - (ys[-1] - ys[0]) // 5), slice(xs[0] + 90, xs[-1] - 90))
    if name not in OLD: gh, gw = p[g1].shape[:2]; in_ = (slice(int(gh * .38), int(gh * .62)), slice(int(gw * .12), int(gw * .88)))
    save(p[g1][in_], "lit", (560, 32), 84); save(p[g0][in_], "groove", (560, 32), 84)
    sc = pan[h // 2, w // 2, :3].astype(int)
    c = lambda v: round(v * S); u = lambda v: round(v * C, 1); cx = side + deep + 8
    print(f"{name}: --f-sl: {c(t2 + deep + 8)} {c(cx)} {c(b2 + deep + 8)} {c(cx)}; --f-w: {u(t2 + deep + 8)}px {u(cx)}px {u(b2 + deep + 8)}px {u(cx)}px; --f-t: {u(t2)}px; --f-b: {u(b2)}px; --f-s: {u(side)}px; --l-sl: {c(deep + 10)}; --l-w: {u(deep + 10)}px; --a-scr: #{sc[0]:02x}{sc[1]:02x}{sc[2]:02x};")
