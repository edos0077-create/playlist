"""카카오톡 스킨의 그림: GPT 가 그린 이모티콘 두 장(초록 바탕)을 오려 skins/talk/ 에 넣는다. 바니 emo.png(4×4) → e1~e16, 작은 얼굴 face.png(5×4) → f1~f20. 프로필 prof.png(4×2, 바탕 그대로) → p1~p8. 폴더에 있는 것만 만든다.
python scripts/talk.py <그림 폴더>"""
import sys, os
import numpy as np
from PIL import Image
from scipy import ndimage
D = sys.argv[1]; O = "skins/talk"; os.makedirs(O, exist_ok=True)


def cut(name, cols, rows, size, tag):
    a = np.array(Image.open(f"{D}/{name}.png").convert("RGB")).astype(float); r, g, b = a[..., 0], a[..., 1], a[..., 2]
    m = np.maximum(r, b)
    al = np.clip(1 - (g - m - 30) / 150, 0, 1); al[(g > 170) & (np.maximum(r, b) < 70)] = 0
    g = np.where(al < 1, np.minimum(g, m), g); im = np.dstack([np.where(al > 0.02, r, 0), np.where(al > 0.02, g, 0), np.where(al > 0.02, b, 0), al * 255]).clip(0, 255).astype(np.uint8)
    H, W = al.shape; lab, n = ndimage.label(al > 0.3); cell = [[] for _ in range(cols * rows)]
    for i, s in enumerate(ndimage.find_objects(lab), 1):  # 조각마다 가운데가 든 칸에 넣는다 (옆 칸으로 조금 삐져나와도 잘리지 않게)
        cy, cx = (s[0].start + s[0].stop) / 2, (s[1].start + s[1].stop) / 2
        if (lab[s] == i).sum() > 30: cell[int(cy * rows / H) * cols + int(cx * cols / W)].append(i)
    for k, ids in enumerate(cell):
        q = im.copy(); q[~ndimage.binary_dilation(np.isin(lab, ids), iterations=3), 3] = 0
        c = Image.fromarray(q); c = c.crop(c.getchannel("A").getbbox()); s = max(c.size); o = Image.new("RGBA", (s, s)); o.paste(c, ((s - c.width) // 2, (s - c.height) // 2))
        o.resize((size, size), Image.LANCZOS).save(f"{O}/{tag}{k + 1}.webp", quality=90, method=6)


if os.path.exists(f"{D}/emo.png"): cut("emo", 4, 4, 280, "e"); cut("face", 5, 4, 96, "f")
if os.path.exists(f"{D}/prof.png"):
    im = Image.open(f"{D}/prof.png").convert("RGB"); w, hh = im.width / 4, im.height / 2
    for k, up in enumerate((1, .35, .6, .5, .15, .5, .6, .5)):  # 칸이 세로로 길어 얼굴이 가운데 오게 위아래를 덜어 낸다
        x, y = (k % 4) * w + 3, (k // 4) * hh + 3 + (hh - w) * up; s = w - 6
        im.crop((round(x), round(y), round(x + s), round(min(y + s, (k // 4 + 1) * hh - 3)))).resize((400, 400), Image.LANCZOS).save(f"{O}/p{k + 1}.webp", quality=86, method=6)
