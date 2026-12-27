"""브리츠 카세트(chart-tape) 의 메뉴 부품: GPT 가 그린 판·건반·창·손잡이를 오려 skins/britz/ 에 넣는다.  python scripts/britz.py <그림 폴더>"""
import pathlib, sys
import numpy as np
from PIL import Image, ImageDraw
SRC = pathlib.Path(sys.argv[1]); OUT = pathlib.Path(__file__).resolve().parent.parent / "skins" / "britz"; OUT.mkdir(parents=True, exist_ok=True); L = Image.LANCZOS
a = np.asarray(Image.open(SRC / "parts.png").convert("RGB")).astype(float); r, g, b = a[..., 0], a[..., 1], a[..., 2]
m = np.clip(np.minimum(r, b) - g, 0, 255); al = np.clip(1 - (m - 40) / 150, 0, 1); a[..., 0] = np.where(m > 12, np.minimum(r, g + 12), r); a[..., 2] = np.where(m > 12, np.minimum(b, g + 12), b)
im = Image.fromarray(np.dstack([a, al * 255]).astype("uint8"), "RGBA"); K = im.width / 537  # 아래 자리는 폭 537 로 줄여 본 그림 기준


def part(x0, y0, x1, y1, w=None, h=None):
    c = im.crop([round(v * K) for v in (x0, y0, x1, y1)]); c = c.crop(c.getchannel("A").point(lambda v: 255 if v > 60 else 0).getbbox())
    return c.resize((w, h or round(c.height * w / c.width)), L) if w else c


def save(c, n, q=90): c.save(OUT / f"{n}.webp", quality=q, method=6, alpha_quality=95); print(n, c.size)


for n, x in (("dark", 13), ("silver", 274)):
    p = part(x, 34, x + 250, 119, 560); save(p, "pan-" + n)
    w, h = p.size; t = p.crop((70, 24, w - 70, h - 24)).convert("RGB"); d = Image.new("RGB", (t.width * 2, t.height * 2))  # 뒤집어 이어 붙여 이음매를 없앤다
    for i, f in enumerate((None, Image.FLIP_LEFT_RIGHT, Image.FLIP_TOP_BOTTOM, Image.ROTATE_180)): d.paste(t.transpose(f) if f is not None else t, (i % 2 * t.width, i // 2 * t.height))
    save(d, "tex-" + n, 82)
save(part(11, 148, 91, 210, 160), "key"); save(part(91, 148, 170, 210, 160), "key-dn"); save(part(170, 148, 248, 210, 160), "key-red"); save(part(250, 142, 528, 216, 560), "win")
c = part(32, 234, 87, 335, 60); save(c, "cap"); save(c.transpose(Image.ROTATE_270), "cap-r"); save(part(110, 235, 211, 336, 110), "knob"); save(part(230, 240, 383, 335, 300), "grille", 84)
save(part(402, 260, 453, 313, 44), "led"); save(part(462, 260, 513, 313, 44), "led-off")
s = Image.open(OUT / "pan-dark.webp").convert("RGBA").crop((14, 13, 42, 41)); d = Image.new("L", (112, 112)); ImageDraw.Draw(d).ellipse((4, 4, 108, 108), fill=255); s.putalpha(d.resize((28, 28), L)); save(s, "screw", 95)
