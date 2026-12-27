# 소리파도 스킨의 그림: GPT 가 그린 몸체(body.png)와 부품(parts.png)을 오려 skins/wave/ 로 내보낸다.
#   python scripts/wave.py <그림 폴더> <내보낼 폴더>
# 몸체는 위(이름판 포함) / 가운데(세로로 되풀이) / 아래 세 조각. 자리 비율은 skins.css 의 --wt --ws --wb 와 story.js 의 wave-silver 가 함께 쓴다
import os, sys
import numpy as np
from PIL import Image

SRC, OUT = sys.argv[1:3]
X0, Y0, X1, Y1, R = 12, 92, 1242, 1181, 116      # 몸체 자리와 모서리 반지름
SX0, SX1, SY0, SY1 = 62, 1192, 270, 1000          # 화면 홈의 바깥
os.makedirs(OUT, exist_ok=True)

def rounded(w, h, r):  # 모서리가 둥근 네모의 부드러운 가림판
    y, x = np.mgrid[:h, :w] + .5
    dx = np.maximum(np.abs(x - w / 2) - (w / 2 - r), 0); dy = np.maximum(np.abs(y - h / 2) - (h / 2 - r), 0)
    return np.clip(r - np.hypot(dx, dy) + .5, 0, 1)

def save(a, name, size=None, q=88):
    im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
    if size: im = im.resize(size, Image.LANCZOS)
    im.save(os.path.join(OUT, name + ".webp"), quality=q, method=6)

b = np.asarray(Image.open(os.path.join(SRC, "body.png")).convert("RGB")).astype(np.float32)[Y0:Y1, X0:X1]
h, w = b.shape[:2]
b = np.dstack([b, rounded(w, h, R) * 255])
# 이음매: 위아래 조각의 옆 테두리 밝기를 가운데 조각에 맞춰 간다
ref = b[360:580].mean(0, keepdims=True); t = SY0 - Y0 + 60; c = SY1 - Y0 - 30
side = np.clip((56 - np.minimum(np.arange(w), w - 1 - np.arange(w))) / 10, 0, 1)[None, :, None]
def meet(rows, near, ramp): b[rows] += (ref - b[near].mean(0, keepdims=True)) * ramp[:, None, None] * side
meet(slice(t - 100, t), slice(t - 24, t), np.linspace(0, 1, 100)); meet(slice(c, c + 100), slice(c, c + 24), np.linspace(1, 0, 100)); b[..., 3] = rounded(w, h, R) * 255
save(b[:t], "top")                       # 화면 홈의 위 모서리까지
save(b[c:], "bot")                       # 아래: Bunny 명판이 있는 것
m = b[360:360 + 220].copy(); save(np.vstack([m, m[::-1]]), "mid")   # 뒤집어 이어 이음매를 없앤다
low = b[c:].copy(); y0, y1, xa, xb, sh = 40, h - c - 42, 830, 1192, 380                       # 명판 없는 아래: 명판 자리를 왼쪽 금속 결로 덮고 밝기를 이웃에 맞춘다
src = low[y0:y1, xa - sh:xb - sh, :3]; k = np.linspace(0, 1, xb - xa)[None, :, None]
want = low[y0:y1, xa - 16:xa, :3].mean((0, 1)) * (1 - k) + low[y0:y1, xb:xb + 8, :3].mean((0, 1)) * k
from scipy import ndimage as ni
new = src - ni.gaussian_filter1d(src.mean(0, keepdims=True), 30, axis=1) + want
yy, xx = np.mgrid[y0:y1, xa:xb]; d = np.clip(np.minimum(np.minimum(xx - xa, xb - xx) / 14, np.minimum(yy - y0, y1 - yy) / 5), 0, 1)[..., None]
low[y0:y1, xa:xb, :3] = low[y0:y1, xa:xb, :3] * (1 - d) + new * d
cut0, cut1 = 34, h - c - R - 2; f = np.linspace(0, 1, 14)[:, None, None]  # 가운데 금속을 덜어 얇게
j = low[cut0:cut0 + 14] * (1 - f) + low[cut1:cut1 + 14] * f
save(np.vstack([low[:cut0], j, low[cut1 + 14:]]), "low")
e = b[SY1 - Y0 + 8:SY1 - Y0 + 70, 120:760, :3]; save(np.vstack([e, e[::-1]]), "metal", q=82)  # 금속 결
print("위", t / w, "아래", (h - c) / w, "얇은 아래", (cut0 + 14 + h - c - cut1 - 14) / w, "화면 위", (SY0 - Y0) / w, "옆", (SX0 - X0) / w, "화면 아래", (Y1 - SY1) / w)

p = np.asarray(Image.open(os.path.join(SRC, "parts.png")).convert("RGB")).astype(np.float32)
def part(name, x0, y0, x1, y1, size):
    k = 3; a = p[y0 + k:y1 - k, x0 + k:x1 - k]; hh, ww = a.shape[:2]
    save(np.dstack([a, rounded(ww, hh, min(ww, hh) / 2) * 255]), name, size)
part("b-black", 83, 107, 360, 387, (128, 128)); part("b-down", 449, 108, 726, 387, (128, 128)); part("b-silver", 810, 110, 1087, 386, (128, 128)); part("b-blue", 1172, 107, 1452, 387, (128, 128))
part("pill", 57, 477, 594, 677, (268, 100)); part("pill-on", 656, 478, 1195, 677, (268, 100)); part("knob", 1274, 478, 1476, 680, (96, 96))
e = p[820:900, 150:1386]; save(np.hstack([e, e[:, ::-1]]), "water", (1236, 40), 86)  # 좌우로 끝없이 이어지는 물결
