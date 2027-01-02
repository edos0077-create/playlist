"""레트로 앰프 "클래식"·"아쿠아 젤리"·"블루 윈도": GPT 가 그린 빈 창과 단추 모음을 오려 skins/amp/<이름>/ 으로 내보낸다.

클래식과 아쿠아는 창 하나가 가로 275칸 × 세로 116칸, 윈도우는 398 × 448칸이다 (한 칸 = 4점). GPT 그림의 테두리·화면·홈·단추를 그 칸에 맞춰
다시 앉히고, 몸체는 부품을 지운 자리를 둘레 색으로 메운다. 자리는 skins.css 의 "클래식" 블록이 같은 칸 수(--w)로 잡는다.
실행: python scripts/amp_classic.py <그림 폴더>   (g-navy-w.png 창, g-navy-b.png 단추, aqua·win 도 같다)
"""
import pathlib
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont

SRC, OUT = pathlib.Path(sys.argv[1]), pathlib.Path(__file__).resolve().parent.parent / "skins/amp"
K = 4

GLYPH = {
    "A": ".##./#..#/####/#..#/#..#", "B": "###./#..#/###./#..#/###.", "C": ".###/#.../#.../#.../.###", "D": "###./#..#/#..#/#..#/###.", "E": "####/#.../###./#.../####", "F": "####/#.../###./#.../#...",
    "H": "#..#/#..#/####/#..#/#..#", "I": "#/#/#/#/#", "K": "#..#/#.#./##../#.#./#..#", "L": "#.../#.../#.../#.../####", "M": "#...#/##.##/#.#.#/#...#/#...#", "N": "#..#/##.#/#.##/#..#/#..#", "O": ".##./#..#/#..#/#..#/.##.",
    "P": "###./#..#/###./#.../#...", "Q": ".##./#..#/#..#/#.##/.###", "R": "###./#..#/###./#.#./#..#", "S": ".###/#.../.##./...#/###.", "T": "###/.#./.#./.#./.#.", "U": "#..#/#..#/#..#/#..#/.##.", "X": "#..#/.##./.##./.##./#..#", "Y": "#.#/#.#/.#./.#./.#.",
    "0": ".##./#..#/#..#/#..#/.##.", "1": ".#/##/.#/.#/.#", "2": "###./...#/.##./#.../####", "3": "###./...#/.##./...#/###.", "4": "#..#/#..#/####/...#/...#", "6": ".##./#.../###./#..#/.##.", "7": "####/...#/..#./.#../.#..",
    "+": ".../.#./###/.#./...", "-": ".../.../###/.../...", " ": "../../../../..",
    "k": "#.../#.../#.#./##../#.#.", "b": "#../#../###/#.#/###", "d": "..#/..#/###/#.#/###", "p": "..././###/#.#/###/#../#..".replace("..././", ".../"), "s": ".../.##/##./.##/##.", "z": ".../###/.#./#../###",
    "m": "...../####./#.#.#/#.#.#/#.#.#", "o": ".../###/#.#/#.#/###", "n": ".../##./#.#/#.#/#.#", "t": "#../###/#../#../.##", "e": ".../###/###/#../.##", "r": ".../#.#/##./#../#..",
}


def text(d, x, y, s, c):
    for ch in s:
        rows = GLYPH[ch].split("/")
        for j, r in enumerate(rows):
            for i, v in enumerate(r):
                if v == "#": d.point((x + i, y + j), c)
        x += len(rows[0]) + 1
    return x - 1


width = lambda s: sum(len(GLYPH[c].split("/")[0]) + 1 for c in s) - 1
L = Image.LANCZOS


def keyed(name):  # 자홍색 바탕을 투명하게
    im = Image.open(SRC / name).convert("RGB"); a = np.asarray(im).astype(float); r, g, b = a.T; r, g, b = r.T, g.T, b.T
    pink = np.clip((np.minimum(r, b) - g - 40) / 110, 0, 1) * (np.abs(r - b) < 90); al = 1 - pink
    k = np.maximum(al, .02)[..., None]; c = np.clip((a - np.array([255, 0, 255]) * (1 - al)[..., None]) / k, 0, 255)
    return Image.fromarray(np.dstack([c, al * 255]).astype("uint8"), "RGBA")


def cut(im, x, y, w, h): return im.crop((x, y, x + w, y + h))
def fit(im, w, h): return im.resize((round(w * K), round(h * K)), L)
def put(o, im, x, y): o.alpha_composite(im, (round(x * K), round(y * K)))


def nine(im, w, h, t, r, b, l, s):  # 테두리 크기는 배율 s 로, 가운데만 늘린다 (w, h 는 점)
    W, H = im.size; o = Image.new("RGBA", (w, h)); xs, ys = [0, l, W - r, W], [0, t, H - b, H]; X, Y = [0, round(l * s), w - round(r * s), w], [0, round(t * s), h - round(b * s), h]
    for i in range(3):
        for j in range(3): o.paste(im.crop((xs[i], ys[j], xs[i + 1], ys[j + 1])).resize((X[i + 1] - X[i], Y[j + 1] - Y[j]), L), (X[i], Y[j]))
    return o


def smooth(im, box, holes):  # box 안에서 부품(holes)을 지우고 둘레 색에 맞는 부드러운 바탕으로 메운다
    x0, y0, x1, y1 = box; a = np.asarray(im).astype(float).copy(); m = np.ones(a.shape[:2], bool)
    for hx0, hy0, hx1, hy1 in holes: m[hy0:hy1, hx0:hx1] = False
    yy, xx = np.mgrid[y0:y1, x0:x1]; u, v = (xx - x0) / (x1 - x0) * 2 - 1, (yy - y0) / (y1 - y0) * 2 - 1
    B = np.stack([u ** i * v ** j for i in range(7) for j in range(4) if i + j < 8], -1); ok = m[y0:y1, x0:x1]
    for c in range(3):
        w = np.linalg.lstsq(B[ok][::17], a[y0:y1, x0:x1, c][ok][::17], rcond=None)[0]; a[y0:y1, x0:x1, c] = np.clip(B @ w, 0, 255)
    return Image.fromarray(a.astype("uint8"), "RGBA")


def text(o, x, y, s, c):  # 작은 이름표: 점 글자와 같은 자리·너비에 맑은 글꼴로
    if not s.strip(): return x + width(s)
    q = 4; f = ImageFont.truetype("arialbd.ttf", round(7.4 * K * q)); m = Image.new("L", (400 * q, 60 * q)); ImageDraw.Draw(m).text((8 * q, 40 * q), s, 255, font=f, anchor="ls"); x0, _, x1, _ = m.getbbox()
    W = width(s) * K; w = min(W, round((x1 - x0) / q)); m = m.crop((x0, 0, x1, 60 * q)).resize((w, 60), L); at = (round(x * K + (W - w) / 2), round((y + 5) * K) - 40)
    t = Image.new("RGBA", m.size, tuple(c) if len(c) == 4 else (*c, 255)); t.putalpha(m); o.alpha_composite(t, at); return x + width(s)


def word(s, size, c, shade=None, font="arialbd.ttf", dots=1.0):  # 제목 글자: 작게 그려 점으로 키운다
    k = max(1, round(K * dots)); m = Image.new("L", (600, 60)); ImageDraw.Draw(m).text((4, 4), s, 255, font=ImageFont.truetype(font, round(size * K / k)), anchor="lt"); m = m.crop(m.getbbox()); m = m.resize((m.width * k, m.height * k), 0)
    o = Image.new("RGBA", (m.width + k, m.height + k))
    if shade: o.paste(shade, (k, k), m)
    o.paste(c, (0, 0), m); return o


def pressed(im):  # 눌린 모습: 한 칸 밀리고 어두워진다
    o = Image.new("RGBA", im.size); a = np.asarray(im).astype(float).copy(); a[..., :3] *= .82; q = Image.fromarray(a.astype("uint8"), "RGBA"); o.alpha_composite(q); o.alpha_composite(q.crop((0, 0, im.width - 8, im.height - 8)).crop((8, 8, im.width - 8, im.height - 8)), (12, 12)); return o


def stack(ims):
    o = Image.new("RGBA", (ims[0].width, sum(i.height for i in ims))); y = 0
    for i in ims: o.paste(i, (0, y)); y += i.height
    return o


def even(o, y0, y1):  # 늘어나는 옆 테두리는 한 줄로 고르게
    a = np.asarray(o).copy()
    for x in (slice(0, 9 * K), slice(-8 * K, None)): a[y0 * K:y1 * K, x] = a[y0 * K + 8, x]
    return Image.fromarray(a, "RGBA")


def saver(name):
    d = OUT / name; d.mkdir(parents=True, exist_ok=True)
    for f in d.glob("*.webp"): f.unlink()
    return lambda im, n: im.save(d / f"{n}.webp", quality=92, method=6, exact=False)


MINI = ["#...#/#..##/#.###/#..##/#...#", "#../##./###/##./#..", "##.##/##.##/##.##/##.##/##.##", "#####/#####/#####/#####/#####", "#...#/##..#/###.#/##..#/#...#", "..#../.###./#####/...../#####"]
BANDS = "60 170 310 600 1K 3K 6K 12K 14K 16K".split()


def mini(o, c, y=22):
    d = ImageDraw.Draw(o)
    for i, s in enumerate(MINI):
        for j, r in enumerate(s.split("/")):
            for k, v in enumerate(r):
                if v == "#": x = 133 + i * 15 + k; d.rectangle((x * K, (y + j) * K, x * K + 3, (y + j) * K + 3), fill=c)


def eqtext(o, ink, db, tick, shade=None):
    d = ImageDraw.Draw(o)
    for n, x in enumerate([21] + [78 + 18 * i for i in range(10)]):
        for y in (39, 69, 98):
            for a, b in ((x - 5 + (n > 0), x - 1), (x + 14, x + 18 - (n > 0))): d.rectangle((a * K, y * K, b * K + 3, y * K + 3), fill=tick)
    for y, s in ((37, "+12"), (67, "+0"), (96, "-12")):
        x = 44 + (y == 67) * 2
        if shade: text(o, text(o, x + 1, y + 1, s, shade) + 3, y + 1, "db", shade)
        text(o, text(o, x, y, s, db) + 3, y, "db", db)
    text(o, 17, 104, "PREAMP", ink)
    for i, s in enumerate(BANDS): text(o, 85 + 18 * i - width(s) // 2, 104, s, ink)


# ───────── 클래식
def navy():
    save, w, b = saver("navy"), keyed("g-navy-w.png"), keyed("g-navy-b.png"); S = 1100 / 1469
    main, eq = cut(w, 32, 21, 1469, 463), cut(w, 33, 498, 1468, 500); holes = [(38, 80, 536, 306), (546, 80, 1432, 234), (56, 316, 1418, 372)]
    main = smooth(main, (28, 70, 1442, 432), holes); bar = cut(w, 100, 42, 400, 24)
    clean = main.copy(); band = main.crop((560, 4, 590, 58)).resize((1270, 54)); clean.paste(band, (28, 4))  # 제목 줄에서 줄무늬와 글자를 지운다

    def window(W, H, s=None, on=True):
        o = nine(clean, W * K, H * K, 66, 170, 32, 30, S); d = ImageDraw.Draw(o)
        for p in ((6, 6), (7, 5), (8, 4), (8, 5), (9, 6), (9, 7), (6, 7), (10, 8), (10, 9), (11, 9), (12, 8), (13, 7), (13, 6)): d.rectangle((p[0] * K, p[1] * K - 2, p[0] * K + 3, p[1] * K + 1), fill=(240, 204, 120))
        t = word(s, 9.6, (255, 255, 255), (12, 12, 24), dots=.25) if s else None; tw = t.width if t else 0; x = (W * K - tw) // 2
        for a, e in ((17 * K, x - 5 * K), (x + tw + 5 * K, W * K - 33 * K)) if s else ((17 * K, W * K - 33 * K),): o.alpha_composite(bar.resize((e - a, 18), L), (a, 16))
        if t: o.alpha_composite(t, (x, 14))
        if not on: v = Image.new("RGBA", (W * K - 24, 40), (24, 24, 40, 40)); o.alpha_composite(v, (12, 6))
        return o

    o = window(275, 116, "WINAMP"); put(o, fit(cut(w, 78, 108, 485, 213), 93, 43), 11, 22); box = cut(w, 584, 106, 875, 71); put(o, fit(box, 158, 14), 109, 23)
    put(o, fit(cut(w, 584, 185, 124, 64), 21, 12), 109, 40); put(o, fit(cut(w, 820, 185, 100, 64), 16, 12), 154, 40)
    groove = cut(w, 94, 342, 1352, 45); groove.paste(groove.crop((420, 0, 1330, 45)).resize((1325, 45)), (12, 0)); put(o, fit(groove, 250, 10.5), 16, 72)
    for i, c in enumerate("OAIDU"): text(o, 14, 26 + i * 7, c, (128, 138, 166))
    d = ImageDraw.Draw(o)
    for y in range(44, 61, 2): d.rectangle((22 * K, y * K, 22 * K + 3, y * K + 3), fill=(74, 116, 170))
    for x in range(22, 102, 2): d.rectangle((x * K, 61 * K, x * K + 3, 61 * K + 3), fill=(74, 116, 170))
    W = (238, 238, 248); text(o, 133, 43, "kbps", W); text(o, 173, 43, "k", W); text(o, 178, 43, "H", W); text(o, 183, 43, "z", W); text(o, 217, 44, "mono", (112, 112, 140))
    g = Image.new("RGBA", o.size); q = ImageDraw.Draw(g)
    for r in range(14, 0, -2): q.rounded_rectangle((242 * K - r, 44 * K - r, (242 + width("stereo")) * K + r, 49 * K + r), 8, fill=(0, 190, 40, 90 - r * 6))
    o.alpha_composite(g); text(o, 242, 44, "stereo", (0, 236, 50)); put(o, fit(Image.open(OUT.parent / "logo/winamp.webp").convert("RGBA"), 18, 18), 248, 88); save(o, "main")  # 오른쪽 아래 번개 로고

    o = window(275, 116, "WINAMP EQUALIZER", False); d = ImageDraw.Draw(o); slot = cut(w, 158, 664, 35, 262)
    for i in range(10): d.rectangle(((87 + i * 12) * K, 18 * K, (87 + i * 12) * K + 2, 37 * K), fill=(128, 128, 178))
    for x in [21] + [78 + 18 * i for i in range(10)]: put(o, fit(slot, 7, 63), x + 3.5, 38)
    eqtext(o, (226, 226, 240), (228, 182, 80), (226, 226, 240), (52, 36, 8)); save(o, "eq")

    save(even(window(96, 64, None, False), 19, 54), "win"); o = even(window(96, 64, None, False), 20, 64); d = ImageDraw.Draw(o); d.rectangle((9 * K, 18 * K, 87 * K, 64 * K), fill=(14, 14, 26)); d.rectangle((10 * K, 19 * K, 87 * K - 1, 64 * K), fill=(0, 0, 0)); d.rectangle((87 * K, 19 * K, 87 * K + 3, 64 * K), fill=(104, 104, 150)); save(o, "list")
    for n, s in (("t-lyrics", "WINAMP LYRICS"), ("t-hl", "HIGHLIGHT MIX"), ("t-albums", "PRODUCER ALBUMS"), ("t-list", "WINAMP PLAYLIST")):
        t = word(s, 9.6, (222, 222, 236), (12, 12, 24), dots=.25); q = band.crop((0, 9, t.width + 40, 47)); q.alpha_composite(Image.new("RGBA", q.size, (24, 24, 40, 88))); q.alpha_composite(t, (20, 4)); save(q, n); print("navy", n, q.width / K, q.height / K)
    o = window(275, 80).crop((0, 42 * K, 275 * K, 80 * K)); put(o, fit(box, 94, 11), 128, 6); mini(o, (252, 240, 200)); save(o, "pl")

    row = {"prev": (85, 205), "play": (322, 199), "pause": (553, 199), "stop": (785, 200), "next": (1019, 201), "eject": (1254, 200)}
    for n, (x, wd) in row.items(): z = (22, 16) if n == "eject" else (23, 18); save(stack([fit(cut(b, x, 37, wd, 153), *z), fit(cut(b, x, 227, wd, 155), *z)]), "b-" + n)
    for n, p, q, z in (("shuf", (57, 420, 385, 121), (485, 420, 386, 121), (47, 15)), ("rep", (917, 419, 254, 123), (1216, 419, 260, 123), (28, 15)), ("eq", (58, 580, 213, 96), (58, 709, 214, 99), (23, 12)), ("pl", (311, 580, 207, 96), (312, 708, 206, 99), (23, 12)), ("on", (557, 580, 203, 96), (558, 708, 202, 99), (26, 12)), ("auto", (797, 580, 263, 96), (797, 709, 263, 98), (33, 12))):
        p, q = fit(cut(b, *p), *z), fit(cut(b, *q), *z); save(stack([p, pressed(p), q, pressed(q)]), "b-" + n)
    for n, p, z in (("presets", (1107, 580, 374, 96), (44, 12)), ("sel", (37, 853, 158, 136), (24, 18)), ("misc", (227, 853, 163, 136), (24, 18)), ("list", (422, 852, 178, 137), (24, 18))): p = fit(cut(b, *p), *z); save(stack([p, pressed(p)]), "b-" + n)
    p = cut(b, 1283, 860, 219, 121).resize((110, 64), L); q = Image.new("RGBA", (64, 64)); q.paste(p.crop((0, 0, 32, 64)), (0, 0)); q.paste(p.crop((78, 0, 110, 64)), (32, 0)); save(q, "btn")
    p = cut(b, 785, 227, 200, 155).resize((96, 72), L); q = Image.new("RGBA", (64, 64), p.getpixel((16, 16))); q.paste(p.crop((0, 0, 14, 14)), (0, 0))
    for (x0, y0, x1, y1), at, z in (((0, 14, 14, 24), (0, 14), (14, 36)), ((14, 0, 24, 14), (14, 0), (36, 14)), ((82, 0, 96, 14), (50, 0), (14, 14)), ((0, 58, 14, 72), (0, 50), (14, 14)), ((82, 58, 96, 72), (50, 50), (14, 14)), ((82, 14, 96, 24), (50, 14), (14, 36)), ((14, 58, 24, 72), (14, 50), (36, 14))): q.paste(p.crop((x0, y0, x1, y1)).resize(z), at)
    save(q, "btn-dn")
    save(fit(cut(b, 639, 865, 116, 115), 14, 11), "th-vol"); save(fit(cut(b, 789, 865, 122, 115), 11, 11).rotate(-90), "th-eq"); save(fit(cut(b, 953, 878, 287, 89), 29, 10), "th-pos")


# ───────── 아쿠아
def aqua():
    save, w, b = saver("aqua"), keyed("g-aqua-w.png"), keyed("g-aqua-b.png"); S = 1100 / 1444
    main, eq = cut(w, 46, 20, 1444, 483), cut(w, 46, 521, 1444, 483)
    rows = np.asarray(main).copy(); strip = rows[74:470, 8:30].mean(1)  # 가로 줄무늬 한 벌
    for c in range(3): rows[74:470, 12:1432, c] = strip[:, None, c]
    head = np.asarray(main)[4:66, 200:500].mean(1)
    main_c = rows.copy(); main_c[4:66, 520:930, :3] = head[:, None, :3]; eq_c = main_c.copy(); eq_c[:70] = np.asarray(eq)[:70]; eq_c[4:66, 520:930, :3] = head[:, None, :3]
    main_c, eq_c = Image.fromarray(main_c, "RGBA"), Image.fromarray(eq_c, "RGBA")

    def window(W, H, s=None, on=True):
        o = nine(main_c if on else eq_c, W * K, H * K, 70, 200, 14, 90, S)
        n = o.height - 53 - 11; y = np.arange(n); a = np.asarray(o).copy(); per = strip[(y * 1.0 / S).astype(int) % 383]; a[53:53 + n, 8:-8, :3] = per[:, None, :3]; o = Image.fromarray(a, "RGBA")  # 늘어난 줄무늬를 제 간격으로
        if s: t = word(s, 9.5, (22, 22, 26) if on else (104, 104, 110), None, "arialbd.ttf", .25); o.alpha_composite(t, ((W * K - t.width) // 2, 14))
        return o

    o = window(275, 116, "Mac OS X"); put(o, fit(cut(w, 84, 117, 496, 190), 95, 44), 9, 22); field = cut(w, 599, 117, 852, 130); put(o, fit(field, 160, 30), 108, 22); put(o, fit(cut(w, 106, 334, 1328, 35), 250, 6), 15, 74)
    for i, c in enumerate("OAIDU"): text(o, 13, 26 + i * 7, c, (196, 200, 208))
    d = ImageDraw.Draw(o)
    for y in range(44, 61, 2): d.rectangle((22 * K, y * K, 22 * K + 3, y * K + 3), fill=(112, 160, 214))
    for x in range(22, 100, 2): d.rectangle((x * K, 61 * K, x * K + 3, 61 * K + 3), fill=(112, 160, 214))
    INK = (40, 42, 48); text(o, 131, 42, "kbps", INK); text(o, 172, 42, "k", INK); text(o, 177, 42, "H", INK); text(o, 182, 42, "z", INK); text(o, 212, 42, "mono", (188, 190, 196)); text(o, 236, 42, "stereo", INK)
    gr = cut(w, 106, 334, 1328, 35); ends = lambda W: nine(gr, round(W * K), 22, 1, 26, 1, 26, .65)
    put(o, ends(66), 107.5, 60.5); put(o, ends(37), 177.5, 60.5); save(o, "main")

    o = window(275, 116, "Equalizer", False); slot = cut(w, 174, 643, 36, 299); put(o, fit(field, 115, 21), 85, 16)
    for x in [21] + [78 + 18 * i for i in range(10)]: put(o, fit(slot, 7, 63), x + 3.5, 38)
    eqtext(o, INK, INK, (120, 122, 130)); save(o, "eq")
    save(window(96, 64, None, False), "win"); o = window(96, 64, None, False); f = nine(field, 78 * K, 70 * K, 12, 12, 12, 12, .8); o.paste(f.crop((0, 0, 78 * K, 46 * K)), (9 * K, 18 * K)); o = even(o, 20, 64); a = np.asarray(o).copy(); a[20 * K:, 10 * K:86 * K, :3] = 254; save(Image.fromarray(a, "RGBA"), "list")
    for n, s in (("t-lyrics", "Lyrics"), ("t-hl", "Highlight Mix"), ("t-albums", "Producer Albums"), ("t-list", "Playlist")):
        t = word(s, 9.5, (104, 104, 110), None, "arialbd.ttf", .25); q = window(96, 64, None, False).crop((110, 10, 150, 46)).resize((t.width + 24, 36)); q.alpha_composite(t, (12, 4)); save(q, n); print("aqua", n, q.width / K, q.height / K)
    o = window(275, 80, None, False).crop((0, 42 * K, 275 * K, 80 * K)); put(o, fit(field, 96, 13), 127, 5); put(o, fit(field, 96, 13), 127, 18); mini(o, INK); save(o, "pl")

    def cell(im, W, H):  # 기호 둘레만 두고 좌우 빈 곳을 늘이거나 줄여 폭을 맞춘다
        im = im.resize((max(1, round(im.width * H * K / im.height)), H * K), L); a = np.asarray(im).astype(int); dark = (a[H:-H, :, 2] < 110) & (a[H:-H, :, :3].max(-1) < 110) & (a[H:-H, :, 3] > 200); c = np.where(dark[:, 8:-8].sum(0) > 1)[0] + 8
        if not len(c): return im.resize((W * K, H * K), L)
        x0, x1 = max(1, c.min() - 3), min(im.width - 1, c.max() + 4); rest = W * K - (x1 - x0)
        if rest < 8: return im.resize((W * K, H * K), L)
        l = rest // 2; o = Image.new("RGBA", (W * K, H * K)); o.paste(im.crop((0, 0, x0, im.height)).resize((l, H * K), L), (0, 0)); o.paste(im.crop((x0, 0, x1, im.height)), (l, 0)); o.paste(im.crop((x1, 0, im.width, im.height)).resize((rest - l, H * K), L), (l + x1 - x0, 0)); return o

    cuts = [0, 233, 460, 611, 834, 1072]
    for i, n in enumerate(("prev", "play", "pause", "stop", "next")): save(stack([cell(cut(b, 106 + cuts[i], y, cuts[i + 1] - cuts[i], h), 23, 19) for y, h in ((58, 161), (272, 160))]), "b-" + n)
    save(stack([fit(cut(b, 1231, y, 187, 173), 20, 19) for y in (53, 266)]), "b-eject")
    for n, p, q, z in (("shuf", (106, 481, 394, 135), (800, 481, 365, 135), (47, 16)), ("rep", (500, 481, 236, 135), (1165, 481, 263, 135), (28, 16)), ("eq", (54, 656, 180, 121), (418, 656, 183, 121), (24, 13)), ("pl", (234, 656, 150, 121), (601, 656, 152, 121), (22, 13)), ("on", (789, 656, 139, 121), (1146, 656, 140, 121), (26, 13)), ("auto", (928, 656, 192, 121), (1286, 656, 193, 121), (34, 13)), ("sel", (336, 831, 171, 118), None, (28, 18)), ("misc", (507, 831, 173, 118), None, (28, 18)), ("presets", (38, 831, 276, 118), None, (44, 13)), ("list", (702, 831, 194, 118), None, (30, 18))):
        p = fit(cut(b, *p), *z); dn = lambda i: Image.fromarray((np.asarray(i).astype(float) * [.72, .8, .95, 1]).astype("uint8"), "RGBA"); q = fit(cut(b, *q), *z) if q else None; save(stack([p, dn(p), q, dn(q)] if q else [p, dn(p)]), "b-" + n)
    save(cut(b, 918, 831, 223, 118), "btn"); save(cut(b, 1162, 831, 218, 118), "btn-dn"); knob = cut(b, 1402, 846, 96, 94).resize((48, 48), L); save(knob, "knob")


# ───────── 윈도우
def win():
    save, w, b = saver("win"), keyed("g-win-w.png"), keyed("g-win-b.png"); im = cut(w, 5, 4, 1173, 1316); d = ImageDraw.Draw(im); navy_ = im.getpixel((700, 40)); gray = im.getpixel((600, 100))
    logo = keyed("g-win-logo.png"); logo = logo.crop(logo.getchannel("A").getbbox()); logo.thumbnail((52, 46), L); rim = Image.new("RGBA", logo.size, (214, 220, 240, 255)); rim.putalpha(logo.getchannel("A").point(lambda v: 255 if v > 90 else 0)); d.rectangle((17, 9, 78, 64), fill=navy_)  # 토끼 자리를 지우고 윈도우 로고
    for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1)): im.alpha_composite(rim, (22 + dx, 38 - logo.height // 2 + dy))
    im.alpha_composite(logo, (22, 38 - logo.height // 2))
    bare = im.copy(); ImageDraw.Draw(bare).rectangle((78, 9, 980, 64), fill=navy_)
    d.rectangle((78, 9, 980, 64), fill=navy_); t = word("Windows Media Player", 11.5, (255, 255, 255), None, "tahoma.ttf", 1); t = t.resize((round(t.width * 1173 / 1592), round(t.height * 1173 / 1592)), L); im.alpha_composite(t, (88, 37 - t.height // 2))
    d.rectangle((14, 814, 1150, 862), fill=gray); im.paste(cut(w, 80, 826, 1066, 30).resize((1134, 30)), (14, 822))  # 손잡이를 지운 재생 홈
    save(im.resize((398 * 3, 448 * 3), L), "main")
    top = bare.crop((0, 0, 1173, 68)); o = Image.new("RGBA", (420, 300), gray); o.paste(top.crop((0, 0, 200, 68)), (0, 0)); o.paste(top.crop((953, 0, 1173, 68)), (200, 0)); o.paste(bare.crop((0, 820, 10, 870)).resize((10, 220)), (0, 68)); o.paste(bare.crop((1161, 870, 1173, 890)).resize((12, 220)), (408, 68)); o.paste(bare.crop((0, 1302, 200, 1316)), (0, 286)); o.paste(bare.crop((953, 1302, 1173, 1316)), (200, 286)); save(o, "win")
    X = [34, 222, 408, 595, 781, 967, 1153, 1340]
    for n, i in (("play", 0), ("pause", 1), ("stop", 2), ("prev", 3), ("next", 6), ("eject", 7)): save(stack([cut(b, X[i], 101, 165, 164).resize((96, 96), L), cut(b, X[i], 323, 166, 168).resize((96, 96), L)]), "b-" + n)
    for n, x, y in (("shuf", 31, 792), ("rep", 213, 974), ("like", 578, 1342)): save(stack([cut(b, x, 569, 166, 166).resize((96, 96), L), cut(b, y, 570, 168, 165).resize((96, 96), L)]), "b-" + n)
    save(cut(b, 50, 815, 101, 138).resize((66, 90), L), "spk"); save(cut(b, 180, 829, 280, 105), "vol"); save(cut(b, 512, 793, 69, 172).resize((36, 90), L), "th-vol"); save(cut(b, 657, 857, 82, 68).resize((48, 40), L), "th-pos"); save(cut(b, 808, 826, 318, 118), "btn"); save(cut(b, 1168, 826, 325, 118), "btn-dn")


navy(); aqua(); win()
