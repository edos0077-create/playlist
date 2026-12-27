"""베이직 스킨(바니 오락실): GPT 가 그린 배경·부품을 오려 skins/room/ 에 넣는다.  python scripts/room.py <그림 폴더>  (bg.png, parts.png 1536x1024)"""
import pathlib, sys
import numpy as np
from PIL import Image
SRC = pathlib.Path(sys.argv[1]); ROOT = pathlib.Path(__file__).resolve().parent.parent; OUT = ROOT / "skins" / "room"; OUT.mkdir(parents=True, exist_ok=True); L = Image.LANCZOS
bg = Image.open(SRC / "bg.png").convert("RGB"); bg.save(OUT / "bg.webp", quality=86, method=6)
# 휴대폰: 비어 있는 가운데만 좁혀서 양쪽 오락기가 화면 안에 들어오게
m = Image.new("RGB", (580, 1024)); m.paste(bg.crop((190, 0, 430, 1024)), (0, 0)); m.paste(bg.crop((430, 0, 1106, 1024)).resize((100, 1024), L), (240, 0)); m.paste(bg.crop((1106, 0, 1346, 1024)), (340, 0)); m.save(OUT / "bg-m.webp", quality=84, method=6)
a = np.asarray(Image.open(SRC / "parts.png").convert("RGB")).astype(float); r, g, b = a[..., 0], a[..., 1], a[..., 2]
k = np.clip(np.minimum(r, b) - g, 0, 255); al = np.clip(1 - (k - 60) / 130, 0, 1) * 1.0; near = (np.abs(r - b) < 90) | (k > 200)  # 자홍만 뺀다(파랑·빨강은 남긴다)
al = np.where(near, al, 1); e = near & (k > 12); a[..., 0] = np.where(e, np.minimum(r, g + 20), r); a[..., 2] = np.where(e, np.minimum(b, g + 60), b)
P = Image.fromarray(np.dstack([a, al * 255]).astype("uint8"), "RGBA")
def cut(n, box, w=None, q=92):
    p = P.crop(box); p = p.crop(p.getchannel("A").point(lambda v: 255 if v > 90 else 0).getbbox())
    if w: p = p.resize((w, round(p.height * w / p.width)), L)
    if n[:4] == "pill": h = p.crop((p.width // 2, 0, p.width, p.height)).transpose(Image.FLIP_LEFT_RIGHT); p.paste(h, (p.width // 2 - h.width + p.width % 2, 0))  # 왼쪽의 번쩍임이 글씨와 겹쳐서 오른쪽 반을 뒤집어 덮는다
    p.save(OUT / f"{n}.webp", quality=q, method=6); print(n, p.size)
for n, x in (("red", 20), ("blue", 520), ("navy", 1015)): cut(n, (x, 45, x + 502, 310))
for n, x0, x1 in (("play", 40, 365), ("pause", 366, 685), ("prev", 686, 966), ("next", 970, 1258), ("green", 1264, 1492)): cut(n, (x0, 325, x1, 625 if n in ("play", "pause", "green") else 603), 240 if n in ("play", "pause") else 200)
cut("stick", (30, 640, 335, 1000), 220); cut("star", (336, 715, 556, 935), 96); cut("bunny", (556, 614, 1030, 998)); cut("pill-y", (1045, 660, 1475, 820)); cut("pill-b", (1040, 825, 1480, 985))
ball = P.crop((106, 653, 264, 803)).resize((72, 68), L); ball.save(OUT / "ball.webp", quality=95, method=6)
# 홈 칸
t = bg.crop((160, 60, 760, 660)).resize((528, 528), L); s = Image.open(OUT / "bunny.webp"); s = s.resize((470, round(s.height * 470 / s.width)), L); t.paste(s, (29, 528 - s.height - 40), s); bar = Image.open(OUT / "red.webp").resize((500, 250), L); t.paste(bar, (14, 528 - 62), bar); t.save(ROOT / "skins" / "round" / "basic.webp", quality=92, method=6)
