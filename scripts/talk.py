"""카카오톡 스킨의 그림: GPT 가 그린 이모티콘 두 장(초록 바탕)을 오려 skins/talk/ 에 넣는다. 바니 emo.png(4×4) → e1~e16, 작은 얼굴 face.png(5×4) → f1~f20.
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


cut("emo", 4, 4, 280, "e"); cut("face", 5, 4, 96, "f")
