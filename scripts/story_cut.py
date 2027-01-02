"""바니 리듬 히어로의 이야기 그림 두 장을 장면별로 잘라 arcade/<폴더>/ 에 넣는다. 흰 칸 선은 스스로 찾는다.

  pip install pillow numpy
  python scripts/story_cut.py s3 시작그림.webp 결과그림.webp

시작 그림(2x2): intro a0 / a1 a2      결과 그림(4x2): w0 w1 w2 great / l0 l1 l2 fail
"""
import os, sys
import numpy as np
from PIL import Image

def cells(im, cols, rows):
    a = np.asarray(im).astype(int).min(2)
    def cut(line, n):  # 칸 선(거의 흰 줄)이 있는 곳에서 안쪽으로 6 픽셀 들여 자른다
        L, out = len(line), []
        for i in range(n):
            lo, hi = L * i // n, L * (i + 1) // n
            w = L // 40
            near = lambda c: [k for k in range(max(0, c - w), min(L, c + w)) if line[k] > 0.9]
            s, e = near(lo), near(hi)
            out.append(((max(s) if s else lo) + 6, (min(e) if e else hi) - 6))
        return out
    X, Y = cut((a > 225).mean(0), cols), cut((a > 225).mean(1), rows)
    return [(x[0], y[0], x[1], y[1]) for y in Y for x in X]

def main(folder, start, end):
    out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "arcade", folder)
    os.makedirs(out, exist_ok=True)
    for path, cols, names in ((start, 2, "intro a0 a1 a2"), (end, 4, "w0 w1 w2 great l0 l1 l2 fail")):
        im = Image.open(path).convert("RGB")
        for name, box in zip(names.split(), cells(im, cols, 2)):
            c = im.crop(box)
            c.save(os.path.join(out, name + ".webp"), quality=86, method=6)
            print(name, box, c.size)

if __name__ == "__main__":
    main(*sys.argv[1:4]) if len(sys.argv) == 4 else print(__doc__)
