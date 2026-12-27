"""소니 릴 데크 스킨(chart-reel): GPT 가 그린 몸체·릴·부품을 오려 skins/reel/ 에 넣는다.  python scripts/reel.py <그림 폴더>
몸체 1177x1337 의 1px 이 skins.css 의 --u 1 이다. PC 는 원래 크기 그대로(body, reel), 휴대폰은 가벼운 것(body-m, reel-m)을 쓴다."""
import pathlib, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
SRC = pathlib.Path(sys.argv[1]); OUT = pathlib.Path(__file__).resolve().parent.parent / "skins" / "reel"; OUT.mkdir(parents=True, exist_ok=True); L = Image.LANCZOS


def keyed(f):  # 자홍색 바탕을 투명하게, 가장자리에 남은 자홍 기운은 뺀다
    a = np.asarray(Image.open(SRC / f).convert("RGB")).astype(float); r, g, b = a[..., 0], a[..., 1], a[..., 2]
    m = np.clip(np.minimum(r, b) - g, 0, 255); al = np.clip(1 - (m - 40) / 150, 0, 1); a[..., 0] = np.where(m > 12, np.minimum(r, g + 12), r); a[..., 2] = np.where(m > 12, np.minimum(b, g + 12), b)
    return Image.fromarray(np.dstack([a, al * 255]).astype("uint8"), "RGBA")


def save(im, n, q=90): im.save(OUT / f"{n}.webp", quality=q, method=6, alpha_quality=95)


body = Image.open(SRC / "g-body.png").convert("RGB")
# 몸체 바깥은 완전한 검정으로 (페이지 바탕과 이어지게)
a = np.asarray(body).copy(); out = np.zeros(a.shape[:2], bool); out[:46] = True; out[:, :46] = True; out[:, 1143:] = True; a[out] = 0; body = Image.fromarray(a)
# 모니터 스위치: 손잡이를 떼어 내고 그 자리를 빈 홈으로
handle = body.crop((1005, 1036, 1026, 1057)); save(handle, "slide", 95)
slot = body.crop((1005, 1057, 1026, 1078)); body.paste(slot, (1005, 1036))
save(body, "body", 93); save(body.resize((940, round(1337 * 940 / 1177)), L), "body-m", 84)

r = keyed("g-reel.png"); r = r.crop(r.getchannel("A").getbbox()); n = max(r.size); sq = Image.new("RGBA", (n, n)); sq.paste(r, ((n - r.width) // 2, (n - r.height) // 2)); print("릴", r.size)
save(sq.resize((960, 960), L), "reel", 90); save(sq.resize((520, 520), L), "reel-m", 84)

p = keyed("g-parts.png"); ks = ["rec", "rew", "stop", "play", "ff", "pause"]
for j, (y0, y1) in enumerate(((60, 318), (346, 604))):
    for i, k in enumerate(ks):
        c = [(28, 276), (276, 522), (522, 768), (768, 1012), (1012, 1258), (1258, 1510)][i]; m = p.crop((c[0], y0, c[1], y1)); m = m.crop(m.getchannel("A").point(lambda v: 255 if v > 60 else 0).getbbox()).resize((140, 140), L); save(m, ("on-" if j == 0 else "off-") + k)
for k, (b, s) in {"level": ((30, 625, 392, 995), 220), "small": ((410, 695, 668, 958), 130), "lever": ((704, 696, 964, 960), 140), "lamp": ((1004, 778, 1100, 876), 44)}.items():
    m = p.crop(b); m = m.crop(m.getchannel("A").point(lambda v: 255 if v > 60 else 0).getbbox()); save(m.resize((s, s), L), k)
for k, b in {"sw-0": (1140, 680, 1290, 970), "sw-1": (1340, 680, 1492, 970)}.items():
    m = p.crop(b); m = m.crop(m.getchannel("A").point(lambda v: 255 if v > 60 else 0).getbbox()); save(m.resize((66, 136), L), k)

# 아래 조작판·메뉴에 쓰는 빈 판과 단추 (g-face.png)
f = keyed("g-face.png")
def part(b, n, s=None, q=90):
    m = f.crop(b); m = m.crop(m.getchannel("A").point(lambda v: 255 if v > 60 else 0).getbbox()); save(m.resize(s, L) if s else m, n, q)
for n, x in (("dark", 100), ("silver", 866)):  # 헤어라인 바탕: 상하로 뒤집어 이어 붙여 이음매를 없앤다. 가로는 판 너비에 맞춰 늘려 쓴다
    t = f.crop((x, 150, x + 570, 366)).convert("RGB"); w = Image.new("RGB", (570, 432)); w.paste(t, (0, 0)); w.paste(t.transpose(Image.FLIP_TOP_BOTTOM), (0, 216)); save(w, "tex-" + n, 82)
c = f.crop((46, 126, 82, 162)); d = Image.new("L", (144, 144)); ImageDraw.Draw(d).ellipse((8, 8, 136, 136), fill=255); c.putalpha(d.resize((36, 36), L)); save(c, "screw", 95)
part((20, 476, 890, 650), "tray"); part((910, 478, 1520, 648), "win"); part((40, 726, 260, 940), "sq", (190, 190)); part((310, 726, 530, 940), "sq-dn", (190, 190))
g = f.crop((669, 765, 707, 803)); d = Image.new("L", (152, 152)); ImageDraw.Draw(d).ellipse((8, 8, 144, 144), fill=255); g.putalpha(d.resize((38, 38), L)); save(g, "led", 95)
cap = f.crop((1158, 783, 1220, 870)); save(cap, "cap", 95); save(cap.transpose(Image.ROTATE_270), "cap-r", 95); part((1310, 740, 1500, 920), "knob", (96, 96))
