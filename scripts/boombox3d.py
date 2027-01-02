"""레트로 카세트 스킨의 라디오 그림을 3D 로 만들어 렌더링한다 (배포와는 무관, 모양을 바꿀 때만 손으로 실행).
  pip install bpy==5.3.1 numpy
  python scripts/boombox3d.py <p|l|너비> <body|dial|cone|net|keys|knob> 출력.png [px/단위] [샘플]
p = 세로 화면용(너비 360), l = 가로 화면용(너비 500). 545·590·635·680 = 더 길쭉한 화면을 꽉 채우는 가로 본체. 높이는 292. 좌표는 skins.css 의 --u 단위와 같다.
dial = 주파수 창 안의 숨은 전구를 켠 모습(몸통 그림 위에 겹친다), net = 스피커 철망(움직이는 콘 위에 겹친다)."""
import math, sys
import bpy, numpy as np
from mathutils import Vector

V, PART, OUT = sys.argv[1:4]
PX = float(sys.argv[4]) if len(sys.argv) > 4 else 2
SPP = int(sys.argv[5]) if len(sys.argv) > 5 else 48
W, H, K = {"p": 360, "l": 500}.get(V) or int(V), 292, 0.01
C = W / 2
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
FONT = bpy.data.fonts.load("/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf") if True else None
P = lambda x, y, d=0: Vector(((x - C) * K, -d * K, -y * K))  # 화면 좌표(x, y)와 앞으로 나온 정도 d → 3D


def mat(name, color, metal=0.0, rough=0.4, coat=0.0, emit=0, bump=None):
    m = bpy.data.materials.new(name); m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links
    b = n["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*color, 1); b.inputs["Metallic"].default_value = metal
    b.inputs["Roughness"].default_value = rough; b.inputs["Coat Weight"].default_value = coat; b.inputs["Coat Roughness"].default_value = 0.04
    if emit: b.inputs["Emission Color"].default_value = (*color, 1); b.inputs["Emission Strength"].default_value = emit
    if bump:  # (scale xyz, strength, roughness 변화)
        t = n.new("ShaderNodeTexCoord"); mp = n.new("ShaderNodeMapping"); no = n.new("ShaderNodeTexNoise"); bp = n.new("ShaderNodeBump")
        mp.inputs["Scale"].default_value = bump[0]; no.inputs["Scale"].default_value = 1; no.inputs["Detail"].default_value = 4
        geo = n.new("ShaderNodeNewGeometry")
        l.new(geo.outputs["Position"], mp.inputs[0]); l.new(mp.outputs[0], no.inputs["Vector"]); l.new(no.outputs[0], bp.inputs["Height"])
        bp.inputs["Strength"].default_value = bump[1]; bp.inputs["Distance"].default_value = 0.004
        l.new(bp.outputs[0], b.inputs["Normal"])
        if len(bump) > 2:
            r = n.new("ShaderNodeMapRange"); r.inputs["To Min"].default_value = rough - bump[2]; r.inputs["To Max"].default_value = rough + bump[2]
            l.new(no.outputs[0], r.inputs["Value"]); l.new(r.outputs[0], b.inputs["Roughness"])
    return m


def sheen(m, lo=0.62, hi=1.0):
    """넓은 금속판에 비스듬한 밝고 어두운 띠 (스튜디오 조명이 비친 모습)"""
    n, l = m.node_tree.nodes, m.node_tree.links
    g = n.new("ShaderNodeNewGeometry"); d = n.new("ShaderNodeVectorMath"); d.operation = "DOT_PRODUCT"; d.inputs[1].default_value = (2.3, 0, 3.4)
    s = n.new("ShaderNodeMath"); s.operation = "SINE"; r = n.new("ShaderNodeMapRange"); r.inputs["From Min"].default_value = -1; r.inputs["To Min"].default_value = lo; r.inputs["To Max"].default_value = hi
    c = n.new("ShaderNodeCombineColor"); l.new(g.outputs["Position"], d.inputs[0]); l.new(d.outputs["Value"], s.inputs[0]); l.new(s.outputs[0], r.inputs[0])
    for i in range(3): l.new(r.outputs[0], c.inputs[i])
    l.new(c.outputs[0], n["Principled BSDF"].inputs["Base Color"])


LAMP = PART == "dial"
PLASTIC = mat("plastic", (0.016, 0.016, 0.0175), 0, 0.44, bump=((120, 120, 120), 0.85, 0.07))
RIB = mat("rib", (0.014, 0.014, 0.015), 0, 0.33)
GLOSS = mat("gloss", (0.008, 0.008, 0.009), 0, 0.16, 0.6)
HOLE = mat("hole", (0.002, 0.002, 0.002), 0, 0.6)
BRUSH = mat("brush", (0.62, 0.62, 0.63), 1, 0.3, bump=((1.2, 60, 260), 0.2, 0.12))
PLATE = mat("plate", (0.47, 0.47, 0.48), 1, 0.36, bump=((1.4, 60, 240), 0.24, 0.12))
sheen(BRUSH, 0.95, 1.6); sheen(PLATE, 0.8, 1.35)
CHROME = mat("chrome", (0.82, 0.82, 0.84), 1, 0.09)
STEEL = mat("steel", (0.8, 0.8, 0.82), 1, 0.25)
RED = mat("red", (0.62, 0.012, 0.018), 0, 0.3, 0.8)
KEYRED = mat("keyred", (0.36, 0.008, 0.012), 0.35, 0.2, 1)
KEYBLK = mat("keyblk", (0.02, 0.02, 0.022), 0.3, 0.2, 1)
PRINT = mat("print", (1, 0.74, 0.36) if LAMP else (0.8, 0.77, 0.68), 0, 0.5, emit=1.25 if LAMP else 0.1)
FACE = mat("face", (0.095, 0.075, 0.055) if LAMP else (0.022, 0.02, 0.018), 0, 0.5)
LINE = mat("line", (0.9, 0.03, 0.015) if LAMP else (0.3, 0.008, 0.01), 0, 0.35, 0.5, emit=0.22 if LAMP else 0)
WELL = mat("well", (0.02, 0.02, 0.021), 0, 0.5)
INK = mat("ink", (0.012, 0.012, 0.014), 0, 0.5)
GREYP = mat("greyp", (0.4, 0.4, 0.42), 0, 0.5)
RUBBER = mat("rubber", (0.016, 0.016, 0.017), 0, 0.5, bump=((90, 90, 90), 0.2))
PAPER = mat("paper", (0.06, 0.06, 0.064), 0, 0.62, bump=((70, 70, 70), 0.5))
CAP = mat("cap", (0.55, 0.55, 0.57), 0.9, 0.24)
for m, v in ((PLASTIC, 0.22), (RUBBER, 0.25), (WELL, 0.2), (FACE, 0.15), (LINE, 0.25)): m.node_tree.nodes["Principled BSDF"].inputs["Specular IOR Level"].default_value = v
objs = {}


def add(me, m, tag):
    me.materials.append(m); o = bpy.data.objects.new(tag, me); sc.collection.objects.link(o); objs.setdefault(tag, []).append(o); return o


def box(x, y, w, h, d0, d1, m, r=2, bev=1.0, tag="body", holes=(), cuts=()):
    """화면에서 (x, y, w, h), 앞뒤로 d0~d1 인 둥근 판"""
    r = min(r, w / 2 - 0.01, h / 2 - 0.01); bev = min(bev, max(r, 0.05), (d1 - d0) * 0.49)
    cu = bpy.data.curves.new("c", "CURVE"); cu.dimensions = "2D"; cu.fill_mode = "BOTH"
    pts = []
    for cx, cy, a in ((x + w - r, y + r, -90), (x + w - r, y + h - r, 0), (x + r, y + h - r, 90), (x + r, y + r, 180)):
        for i in range(9): t = math.radians(a + i * 11.25); pts.append((cx + r * math.cos(t), cy + r * math.sin(t)))
    sp = cu.splines.new("POLY"); sp.points.add(len(pts) - 1); sp.use_cyclic_u = True
    for q, (a, b) in zip(sp.points, pts): q.co = ((a - C) * K, -b * K, 0, 1)
    for hx, hy, hr in holes:
        sp = cu.splines.new("POLY"); sp.points.add(159); sp.use_cyclic_u = True
        for i, q in enumerate(sp.points): t = -2 * math.pi * i / 160; q.co = ((hx + (hr + bev) * math.cos(t) - C) * K, -(hy + (hr + bev) * math.sin(t)) * K, 0, 1)
    for hx, hy, hw, hh, hr in cuts:
        hx -= bev; hy -= bev; hw += 2 * bev; hh += 2 * bev; hr += bev; q = []
        for cx, cy, a in ((hx + hw - hr, hy + hr, -90), (hx + hw - hr, hy + hh - hr, 0), (hx + hr, hy + hh - hr, 90), (hx + hr, hy + hr, 180)):
            for i in range(9): t = math.radians(a + i * 11.25); q.append((cx + hr * math.cos(t), cy + hr * math.sin(t)))
        sp = cu.splines.new("POLY"); sp.points.add(len(q) - 1); sp.use_cyclic_u = True
        for p, (a, b) in zip(sp.points, reversed(q)): p.co = ((a - C) * K, -b * K, 0, 1)
    cu.offset = -bev * K; cu.bevel_depth = bev * K; cu.bevel_resolution = 4; cu.extrude = ((d1 - d0) / 2 - bev) * K
    o = bpy.data.objects.new(tag, cu); sc.collection.objects.link(o)
    o.rotation_euler = (math.pi / 2, 0, 0); o.location = (0, -(d0 + d1) / 2 * K, 0); cu.materials.append(m)
    objs.setdefault(tag, []).append(o); return o


def lathe(cx, cy, prof, m, n=128, tag="body", axis="y", smooth=True):
    """prof: [(반지름, 앞으로 나온 정도)] 를 돌려 만든다. axis='z' 면 세로축(손잡이)에 (반지름, 화면 y)"""
    vs, fs = [], []
    for r, d in prof:
        for i in range(n):
            t = 2 * math.pi * i / n
            vs.append(P(cx + r * math.cos(t), cy + r * math.sin(t), d) if axis == "y" else P(cx + r * math.cos(t), d, r * math.sin(t) + cy))
    for j in range(len(prof) - 1):
        for i in range(n): a, b = j * n + i, j * n + (i + 1) % n; fs.append((a, b, b + n, a + n))
    me = bpy.data.meshes.new("l"); me.from_pydata(vs, [], fs); me.update()
    if smooth: me.polygons.foreach_set("use_smooth", [True] * len(fs))
    import bmesh
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    o = add(me, m, tag)
    if smooth:
        o.modifiers.new("e", "EDGE_SPLIT").split_angle = math.radians(38)
    return o


def text(x, y, s, size, m, d, align="CENTER", sx=1, tag="body"):
    cu = bpy.data.curves.new("t", "FONT"); cu.body = s; cu.font = FONT; cu.size = size * 1.37 * K; cu.align_x = align; cu.extrude = 0.0006
    o = bpy.data.objects.new(tag, cu); sc.collection.objects.link(o); cu.materials.append(m)
    o.rotation_euler = (math.pi / 2, 0, 0); o.location = P(x, y, d); o.scale = (sx, 1, 1); objs.setdefault(tag, []).append(o)


def mesh_grille(cx, cy, r, d, dome, pitch=2.1, tag="body", hole=0.36):
    """구멍 뚫린 철망: 육각 배열 구멍을 투명하게"""
    m = mat("grille", (0.075, 0.075, 0.08), 0.75, 0.36); n, l = m.node_tree.nodes, m.node_tree.links
    N = 96; Nh = int(round(N * math.sqrt(3)))
    yy, xx = np.mgrid[0:Nh, 0:N]; u = xx / N; v = yy / Nh * math.sqrt(3)
    dd = np.full(u.shape, 9.0)
    for a, b in ((0, 0), (1, 0), (0, math.sqrt(3)), (1, math.sqrt(3)), (0.5, math.sqrt(3) / 2)): dd = np.minimum(dd, np.hypot(u - a, v - b))
    al = np.clip((dd - hole) / 0.05, 0, 1); im = bpy.data.images.new("dots", N, Nh, float_buffer=True); im.colorspace_settings.name = "Non-Color"
    im.pixels.foreach_set(np.dstack([al, al, al, np.ones_like(al)]).astype("f").ravel())
    t = n.new("ShaderNodeTexImage"); t.image = im; g = n.new("ShaderNodeNewGeometry"); mp = n.new("ShaderNodeMapping"); mp.inputs["Rotation"].default_value = (math.radians(-90), 0, 0)
    mp.inputs["Scale"].default_value = (1 / (pitch * K), 1 / (pitch * K * math.sqrt(3)), 1); se = n.new("ShaderNodeSeparateXYZ"); co = n.new("ShaderNodeCombineXYZ")
    l.new(g.outputs["Position"], se.inputs[0]); l.new(se.outputs[0], co.inputs[0]); l.new(se.outputs[2], co.inputs[1]); mp.inputs["Rotation"].default_value = (0, 0, 0)
    l.new(co.outputs[0], mp.inputs[0]); l.new(mp.outputs[0], t.inputs[0]); l.new(t.outputs[0], n["Principled BSDF"].inputs["Alpha"])
    lathe(cx, cy, [(r * i / 14 + 0.001, d + dome * (1 - (i / 14) ** 2)) for i in range(15)], m, tag=tag)
    b = n.new("ShaderNodeBump"); b.inputs["Strength"].default_value = 0.6; b.inputs["Distance"].default_value = 0.004; l.new(t.outputs[0], b.inputs["Height"]); l.new(b.outputs[0], n["Principled BSDF"].inputs["Normal"])


def ring(cx, cy, r0, r1, d, m, tag="body"):
    """안 r0, 밖 r1 인 둥근 금속 테"""
    w = r1 - r0; pr = [(r1, 0)]
    for i in range(13): t = math.pi * i / 12; pr.append(((r0 + r1) / 2 + w / 2 * math.cos(t), d + w * 0.42 * math.sin(t)))
    pr.append((r0, -6)); lathe(cx, cy, pr, m, 192, tag)


def screw(x, y, d):
    lathe(x, y, [(2.1, d - 0.4), (2.1, d + 0.5), (1.6, d + 0.9), (0.01, d + 1.0)], STEEL, 32)
    for a in (35, 125):
        o = box(x - 1.3, y - 0.22, 2.6, 0.44, d + 0.9, d + 1.05, INK, 0.05, 0.01)
        c = P(x, y, 0); from mathutils import Matrix
        o.matrix_world = Matrix.Translation(c) @ Matrix.Rotation(math.radians(a), 4, "Y") @ Matrix.Translation(-c) @ o.matrix_basis


R = 43 if V == "p" else 62          # 큰 스피커 구멍
SX, SY = (55, 212) if V == "p" else (77, 207)
KEYX, KEYW, KEYG = C - 80, 30, 2.5   # 윗버튼 5개


def body():
    # 손잡이
    for s in (-1, 1):
        x = C + s * (C - 9)
        box(x - 5, 6, 10, 74, -26, -16, BRUSH, 2, 0.8); box(x - 6, 3, 12, 18, -28, -12, CHROME, 3, 1.4)
        lathe(x, 74, [(4.2, -16), (4.2, -13), (3.4, -12), (0.01, -11.6)], CHROME, 48)
    box(14, 4, W - 28, 15, -28, -13, PLASTIC, 4, 3.4)
    for i in range(5): box(26, 6 + i * 2.5, W - 52, 1.1, -14, -12.4, PLASTIC, 0.5, 0.4)
    # 몸통: 주파수 창·데크·표시창은 안으로 파여 있다
    x0, x1, X = 64, W - 64, C - 180
    win = (x0 + 2.5, 70.5, x1 - x0 - 5, 49.6, 2); deck = (X + 115.4, 144, 129.2, 82, 2.5); lev = (X + 112.5, 248.6, 135, 28.8, 1.4)
    gap = C - 75.5 - 147; mx = 147 + gap / 2; mr = min(26, gap / 2 - 7); pr = min(mr * 0.78, 19); y2 = 272 - pr
    port = [(mx, y2, pr), (W - mx, y2, pr)] if gap > 40 else []
    box(3, 61, W - 6, 225, -90, 0, PLASTIC, 8, 3.4, holes=[(SX, SY, R + 1), (W - SX, SY, R + 1)] + port, cuts=[win, deck, lev])
    for x in (X + 104.6, X + 254.6): box(x, 128, 0.8, 156, -1, 0.12, HOLE, 0.2, 0.02)  # 가운데 칸 이음매
    for x in (SX, W - SX): lathe(x, SY, [(R + 1.5, -1), (R + 1.5, -40), (0.01, -40)], HOLE, 96)
    for x in (26, W - 60): box(x, 283, 34, 7, -40, -8, RUBBER, 2, 1)
    # 윗판 버튼 홈과 받침
    box(KEYX - 5, 55, 5 * (KEYW + KEYG) + 7.5, 9, -44, -14, GLOSS, 1.5, 0.8)
    # 은색 띠
    box(6, 64, W - 12, 62, -4, 3.4, BRUSH, 5, 2.0, cuts=[win])
    box(6, 126.4, W - 12, 1.2, -4, 0.6, HOLE, 0.5, 0.2)
    for x in (33, W - 33):
        box(x - 25, 68, 50, 54, 0, 5, PLATE, 3, 1.1)
        for a in (-20.5, 20.5):
            for y in (72.6, 117.4): screw(x + a, y, 5)
        lathe(x, 95, [(20, 5.2), (19.5, -2)], HOLE, 96)
        lathe(x, 95, [(20.2, 4), (0.01, 4)], HOLE, 96); ring(x, 95, 19.2, 21.6, 5, CHROME)
        lathe(x, 95, [(8, 4.4), (6.6, 6.4), (4, 7.6), (0.01, 8)], STEEL, 64); lathe(x, 95, [(17, 6.2), (9, 4.3)], PAPER, 96)
        mesh_grille(x, 95, 19.4, 5.4, 3.2, 1.75)
    # 주파수 창
    box(x0, 68, x1 - x0, 54.6, 0, 6.2, CHROME, 3.4, 1.2, cuts=[win])
    box(x0 - 2, 66, x1 - x0 + 4, 58, -14, -5.2, FACE, 1, 0.1)
    if LAMP:  # 창틀 위아래 뒤에 숨은 전구: 전구는 안 보이고 눈금판에 번진 빛만 보인다
        for k in range(5):
            x = x0 + (x1 - x0) * (k + 0.5) / 5
            light(x, 71.2, -1.6, 30, 1, 0.62, P(x, 92, -5.4), (1, .56, .2)); light(x, 119.4, -1.6, 30, 1, 0.045, P(x, 104, -5.4), (1, .5, .18))
    dd = -4.9; f = (x1 - x0 - 4) / 228
    tx = lambda v: x0 + 2 + (v - 66) * f
    text(tx(71), 82, "FM", 6.6, PRINT, dd, "LEFT"); text(tx(71), 100.4, "AM", 6.6, PRINT, dd, "LEFT")
    text(tx(289), 81.6, "MHz", 5, PRINT, dd, "RIGHT"); text(tx(289), 100, "KHz", 5, PRINT, dd, "RIGHT")
    for i, v in enumerate(("88", "91", "95", "98", "102", "105", "108")): text(tx(103 + i * 26), 82, v, 6.8, PRINT, dd)
    for i, v in enumerate(("530", "700", "900", "1100", "1300", "1500", "1620")): text(tx(103 + i * 26), 100.4, v, 5.9, PRINT, dd)
    box(tx(71), 86.2, tx(289) - tx(71), 2.6, -5.4, -4.7, LINE, 0.3, 0.05)
    for i in range(56 if V == "p" else 86):
        n = 55 if V == "p" else 85; q = i % 5 == 0
        box(tx(92) + (tx(270) - tx(92)) * i / n, 74.2 - (1 if q else 0) - 1.6, 0.5, 2 + (1 if q else 0), -5.3, -4.9, PRINT, 0.05, 0.01)
    box(x0 + 2.4, 105, x1 - x0 - 4.8, 14.8, -5.4, -4.7, LINE, 0.6, 0.1)  # 가사가 나오는 빨간 띠
    # 큰 스피커
    for x in (SX, W - SX):
        ring(x, SY, R + 0.6, R + 6.4, 2.2, CHROME); lathe(x, SY, [(R + 7.4, 0.2), (R + 6.2, 0.3)], HOLE, 160)
        lathe(x, SY, [(R + 0.8, 1), (R + 0.6, -1), (R - 0.5, -2.2)], HOLE, 160)
        g = R * 0.045  # 고무 테두리(엣지)
        e = [(R - 0.4, -2)] + [(R * 0.93 + R * 0.075 * math.cos(math.pi * i / 10), -2 + R * 0.06 * math.sin(math.pi * i / 10)) for i in range(11)] + [(R * 0.84, -2.6)]
        lathe(x, SY, e, RUBBER, 160); lathe(x, SY, [(R * 0.87, -2.6), (R * 0.5, -13), (0.01, -13)], PAPER, 160)
    # 넓은 본체: 우퍼와 데크 사이에 중음 스피커와 저음 구멍
    if port:
        q, z = mr, pr
        for x in (mx, W - mx):
            y = 131 + q + 8
            box(x - q - 5, y - q - 5, 2 * q + 10, 2 * q + 10, -1, 2.4, PLATE, 5, 1.1)
            for m in (-1, 1):
                for k in (-1, 1): screw(x + m * (q + 0.6), y + k * (q + 0.6), 2.4)
            lathe(x, y, [(q - 1, 2.7), (0.01, 2.7)], HOLE, 96); ring(x, y, q - 1.4, q + 1.6, 2.6, CHROME)
            lathe(x, y, [(q * 0.42, 2.8), (q * 0.34, 4.6), (q * 0.2, 5.8), (0.01, 6.2)], STEEL, 64); lathe(x, y, [(q * 0.86, 4.2), (q * 0.45, 2.75)], PAPER, 96)
            mesh_grille(x, y, q - 1.2, 3.2, 3.4, 1.9)
            ring(x, y2, z + 0.2, z + 3.4, 1, CHROME); lathe(x, y2, [(z + 0.6, 0.6), (z * 0.9, -2), (z * 0.78, -7), (z * 0.72, -16), (z * 0.72, -60), (0.01, -60)], GLOSS, 96)
    y = 131
    for x in ((11, W - 33) if V == "p" else (W * 0 + 150 - 7, W - 143 - 22 + 7 - 7)):
        if V == "p": box(x, y, 22, 13, -1, 2, STEEL, 1.6, 0.7); [box(x + 4, y + 2.7 + i * 3, 14, 1.6, 1.5, 2.2, INK, 0.3, 0.05) for i in range(3)]
    # 데크
    box(X + 107, 129, 146, 114, -2, 4.4, PLATE, 3, 1.5, cuts=[deck]); text(C, 138.8, "BUNNY", 7.2, INK, 4.45)
    box(X + 112.6, 141.2, 134.8, 87.6, 1, 5.6, GLOSS, 4, 1.1, cuts=[deck])
    box(X + 113, 142, 134, 86, -30, -16, WELL, 1, 0.1)
    for y in (150, 157): box(X + 122, y, 116, 1.4, -17, -15, RIB, 0.5, 0.3)
    for x in (X + 154, X + 206):
        lathe(x, 191, [(9, -16), (9, -11), (7.4, -10), (0.01, -10)], GLOSS, 64); lathe(x, 191, [(3, -11), (3, -2), (2.2, -1), (0.01, -0.9)], STEEL, 48)
        for i in range(3):
            o = box(x - 4.6, 190.4, 9.2, 1.2, -10, -4, STEEL, 0.3, 0.15); from mathutils import Matrix
            c = P(x, 191, 0); o.matrix_world = Matrix.Translation(c) @ Matrix.Rotation(math.radians(60 * i), 4, "Y") @ Matrix.Translation(-c) @ o.matrix_basis
    box(C - 28.6, 230.6, 57.2, 10.2, 3, 4.6, HOLE, 3.4, 0.1); box(C - 27.4, 231.6, 54.8, 8.2, 3, 6.2, PLATE, 2.6, 0.9); text(C, 237.9, "AUTO STOP", 5.6, INK, 6.25)
    # 아래 표시창 (안쪽은 화면에서 그린다)
    box(X + 107, 245, 146, 36, -2, 2.4, GLOSS, 2.5, 0.8, cuts=[(X + 109, 246.6, 142, 32.8, 1.6)]); box(X + 108, 246, 144, 34, -3, 0.2, HOLE, 1, 0.1, cuts=[lev])
    for i in range(22):  # 표시창 둘레의 가는 골
        y = 247.2 + i * 1.46
        if y < 248 or y > 277.8: box(X + 109.4, y, 141.2, 0.8, 0, 1.0, RIB, 0.3, 0.25)
        else: [box(x, y, 2.6, 0.8, 0, 1.0, RIB, 0.3, 0.25) for x in (X + 109.4, X + 248)]
    box(X + 111.6, 247.7, 136.8, 30.6, -2, 1.7, GLOSS, 1.8, 0.5, cuts=[lev]); box(X + 108, 246, 144, 34, -14, -6, HOLE, 1, 0.1)
    text(SX, 280 if V == "p" else 283, "STEREO", 4.2, GREYP, 0.1); text(W - SX, 280 if V == "p" else 283, "3-WAY 6 SPEAKER" if port else "2-WAY 4 SPEAKER", 4.2, GREYP, 0.1)


def cone():
    x = SX; r = R * 0.86
    pr = [(r, -2.2)] + [(r - (r - R * 0.34) * i / 10, -2.2 - (R * 0.3) * (i / 10) ** 1.15) for i in range(1, 11)]
    lathe(x, SY, pr, PAPER, 160, "cone")
    for k in (0.5, 0.64, 0.77):  # 콘의 동심원 골
        q = R * k; i = (r - q) / (r - R * 0.34); z = -2.2 - (R * 0.3) * i ** 1.15
        lathe(x, SY, [(q + 0.8, z + 0.1), (q, z + 0.9), (q - 0.8, z - 0.1)], PAPER, 160, "cone")
    c = R * 0.35; z = -2.2 - R * 0.29
    lathe(x, SY, [(c, z)] + [(c * math.cos(math.radians(a)), z + c * 0.62 * math.sin(math.radians(a))) for a in range(6, 91, 6)], CAP, 128, "cone")


def net():
    mesh_grille(SX, SY, R + 1.2, 0.2, R * 0.13, 2.15, "net", 0.37)


def keys():
    for i, m in enumerate((KEYBLK, KEYRED)):
        x = KEYX + i * (KEYW + KEYG)
        box(x, 41, KEYW, 30, -40, -16, m, 2.6, 1.6, "keys"); box(x + 1.2, 42, KEYW - 2.4, 1.5, -17, -15.4, CHROME, 0.6, 0.3, "keys")


def knob(i):
    for o in objs.pop("knob", []): bpy.data.objects.remove(o)
    cx, cy = 41, -30; a0 = math.radians(-66 + 11 * i)
    n = 48; vs, fs = [], []
    for y in (45.2, 45.9, 60, 62):
        for j in range(n * 4):
            t = 2 * math.pi * j / (n * 4) + a0; r = 19.6 + (0.75 if j % 4 in (1, 2) else 0) - (0.8 if y == 45.2 else 0)
            vs.append(P(cx + r * math.sin(t), y, cy + r * math.cos(t)))
    N = n * 4
    for q in range(3):
        for j in range(N): a, b = q * N + j, q * N + (j + 1) % N; fs.append((a, b, b + N, a + N))
    fs.append(tuple(range(N)))
    me = bpy.data.meshes.new("k"); me.from_pydata(vs, [], fs); me.update(); add(me, STEEL, "knob")
    lathe(cx, cy, [(18.8, 45.2), (17.6, 43), (15, 42.2), (0.01, 42)], CHROME, 128, "knob", "z")
    x = cx + 20.6 * math.sin(a0); o = box(-0.9 + cx, 46, 1.8, 15, 0, 1.2, RED, 0.6, 0.3, "knob")  # 빨간 표시선
    from mathutils import Matrix
    ax = P(cx, 0, cy); o.matrix_world = Matrix.Translation(ax) @ Matrix.Rotation(a0, 4, "Z") @ Matrix.Translation((0, -19.7 * K, 0)) @ Matrix.Translation(-P(cx, 0, 0)) @ o.matrix_basis


def light(x, y, d, w, h, e, look=None, c=(1, 1, 1)):
    la = bpy.data.lights.new("a", "AREA"); la.shape = "RECTANGLE"; la.size = w * K; la.size_y = h * K; la.energy = e; la.color = c
    o = bpy.data.objects.new("a", la); sc.collection.objects.link(o); o.location = P(x, y, d); t = look or P(C, 160, 0)
    o.rotation_euler = (t - o.location).to_track_quat("-Z", "Y").to_euler(); o.visible_camera = False


DIM = 0.12 if LAMP else 1
light(C - 300, -260, 330, 240, 190, 560 * DIM); light(C + 420, 20, 330, 90, 420, 130, c=(1, .97, .93)); light(C, 520, 420, 700, 90, 45, c=(.9, .95, 1)); light(C, -330, 50, 560, 120, 200)
w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; n, l = w.node_tree.nodes, w.node_tree.links
tc = n.new("ShaderNodeTexCoord"); sp = n.new("ShaderNodeSeparateXYZ"); cr = n.new("ShaderNodeValToRGB"); mr = n.new("ShaderNodeMapRange"); mr.inputs["From Min"].default_value = -1
l.new(tc.outputs["Generated"], sp.inputs[0]); l.new(sp.outputs[2], mr.inputs[0]); l.new(mr.outputs[0], cr.inputs[0]); l.new(cr.outputs[0], n["Background"].inputs[0])
e = cr.color_ramp.elements; e[0].position = 0.0; e[0].color = (.02, .02, .02, 1); e[1].position = 1; e[1].color = (.75, .76, .8, 1)
for p, v in ((.36, .05), (.47, .10), (.495, .8), (.56, .95), (.63, .16), (.8, .5)): q = e.new(p); q.color = (v, v, v * 1.02, 1)
n["Background"].inputs[1].default_value = 0.16 if LAMP else 0.5

cam = bpy.data.cameras.new("c"); cam.type = "ORTHO"; co = bpy.data.objects.new("c", cam); sc.collection.objects.link(co); sc.camera = co; co.rotation_euler = (math.pi / 2, 0, 0)


def shot(x, y, w, h, out):
    cam.ortho_scale = max(w, h) * K; co.location = P(x + w / 2, y + h / 2, 700); sc.render.resolution_x = round(w * PX); sc.render.resolution_y = round(h * PX)
    sc.render.filepath = out; bpy.ops.render.render(write_still=True)


r = sc.render; r.engine = "CYCLES"; sc.cycles.device = "CPU"; sc.cycles.samples = SPP; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 8; sc.cycles.transparent_max_bounces = 12
r.film_transparent = True; r.image_settings.file_format = "PNG"; r.image_settings.color_mode = "RGBA"; sc.view_settings.view_transform = "Standard"; sc.view_settings.exposure = -0.8
body()
hide = lambda: [setattr(o, "visible_camera", False) for o in objs["body"]]
if PART == "body": shot(0, 0, W, H, OUT)
if PART == "dial": shot(66.5, 70.5, W - 133, 49.6, OUT)
if PART == "net": hide(); net(); shot(SX - R - 2, SY - R - 2, R * 2 + 4, R * 2 + 4, OUT)
if PART == "cone": hide(); cone(); shot(SX - R, SY - R, R * 2, R * 2, OUT)
if PART == "keys": hide(); keys(); shot(KEYX, 40, KEYW * 2 + KEYG, 15, OUT)
if PART == "knob":
    hide()
    for i in range(13): knob(i); shot(17, 40, 48, 21, OUT.replace(".png", f"{i:02d}.png"))
