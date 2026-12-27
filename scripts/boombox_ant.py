"""레트로 카세트 안테나: GPT 가 초록 바탕에 나란히 세워 그린 다섯 마디(p-ant.png)를 한 줄 그림과 구슬로 나눈다.
python scripts/boombox_ant.py <그림> <내보낼 폴더>   ->  ant.webp (96x720 칸 5개, 가는 것부터) · ant-ball.webp"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
a = np.asarray(Image.open(sys.argv[1]).convert("RGB")).astype(float); out = Path(sys.argv[2])
m = np.maximum(a[..., 0], a[..., 2]); al = 1 - np.clip((a[..., 1] - m - 24) / 150, 0, 1); a[..., 1] = np.minimum(a[..., 1], m + 2)
im = Image.fromarray(np.dstack([a, al * 255]).round().clip(0, 255).astype(np.uint8), "RGBA")
col = (al[700:1200] > .9).mean(0) > .95; e = np.flatnonzero(np.diff(np.r_[0, col, 0].astype(int))).reshape(-1, 2); e = e[(e[:, 1] - e[:, 0]) > 30]
assert len(e) == 5, e
sh = Image.new("RGB", (480, 720))
for i, (x0, x1) in enumerate(e):
    r = np.flatnonzero((al[:, x0 + 2:x1 - 2] > .9).all(1)); r = r[r > 190]; print(i, x0, x1, r[0], r[-1])
    sh.paste(im.crop((x0 + 1, r[0] + 1, x1 - 1, r[-1] - 4)).convert("RGB").resize((96, 720), Image.LANCZOS), (i * 96, 0))
sh.save(out / "ant.webp", quality=90, method=6)
c = (e[0][0] + e[0][1]) // 2; b = np.flatnonzero((al[:, c - 60:c - 40] > .9).any(1)); w = np.flatnonzero(al[(b[0] + b[-1]) // 2, :260] > .5); print("구슬", w[0], w[-1], b[0], b[-1])
R = (w[-1] - w[0] + 5) // 2; cx, cy = (w[0] + w[-1]) // 2, (b[0] + b[-1]) // 2
im.crop((cx - R, cy - R, cx + R, cy + R)).resize((120, 120), Image.LANCZOS).save(out / "ant-ball.webp", quality=90, method=6)
