// 바니 블록의 규칙. 화면(block.js)과 검사(scripts/arcade-test/block.mjs)가 함께 쓴다
// 판은 8x8 = 64칸. 0 은 빈 칸, 1~7 은 채소, 8 은 황금 당근. 조각은 { c: [[x, y], ...], w, h, v: 채소, g: 황금 칸 번호(-1 없음) }
export const N = 8, GOLD = 8;
const rot = (c) => { const h = Math.max(...c.map((q) => q[1])); return c.map(([x, y]) => [h - y, x]); }, norm = (c) => [...c].sort((a, b) => a[1] - b[1] || a[0] - b[0]), flip = (c) => { const w = Math.max(...c.map((q) => q[0])); return c.map(([x, y]) => [w - x, y]); };
const line = (n) => Array.from({ length: n }, (_, i) => [i, 0]), box = (w, h) => Array.from({ length: w * h }, (_, i) => [i % w, (i / w) | 0]);
// [모양, 뒤집은 것도, 무게]
const BASE = [[line(1), 0, 2], [line(2), 0, 5], [line(3), 0, 8], [line(4), 0, 8], [line(5), 0, 6], [box(2, 2), 0, 10], [box(2, 3), 0, 9], [box(3, 3), 0, 6], [[[0, 0], [0, 1], [1, 1]], 0, 7], [[[0, 0], [0, 1], [0, 2], [1, 2]], 1, 12], [[[0, 0], [1, 0], [2, 0], [1, 1]], 0, 8], [[[0, 0], [1, 0], [1, 1], [2, 1]], 1, 7], [[[0, 0], [0, 1], [0, 2], [1, 2], [2, 2]], 0, 7]];
export const SHAPES = BASE.flatMap(([c, both, k]) => { const all = new Map(); for (let s of both ? [c, flip(c)] : [c]) for (let i = 0; i < 4; i++) { s = norm(s); all.set(JSON.stringify(s), s); s = rot(s); } const l = [...all.values()]; return l.map((s) => ({ c: s, k: k / l.length, w: Math.max(...s.map((q) => q[0])) + 1, h: Math.max(...s.map((q) => q[1])) + 1 })); });

export const fits = (b, p, x, y) => x >= 0 && y >= 0 && x + p.w <= N && y + p.h <= N && p.c.every(([a, c]) => !b[(y + c) * N + x + a]);
export const spots = (b, p) => { const o = []; for (let y = 0; y + p.h <= N; y++) for (let x = 0; x + p.w <= N; x++) if (fits(b, p, x, y)) o.push([x, y]); return o; };
export const any = (b, p) => { for (let y = 0; y + p.h <= N; y++) for (let x = 0; x + p.w <= N; x++) if (fits(b, p, x, y)) return true; return false; };
export const full = (b, rows) => { const r = [], c = []; for (let i = 0; i < N; i++) { let a = 1, d = 1; for (let j = 0; j < N; j++) { if (!b[i * N + j]) a = 0; if (!b[j * N + i]) d = 0; } if (a) r.push(i); if (d && !rows) c.push(i); } return { r, c }; };
export const put = (b, p, x, y) => { const o = b.slice(); p.c.forEach(([a, c], i) => { o[(y + c) * N + x + a] = i === p.g ? GOLD : p.v || 1; }); return o; };
// 놓고 지운 뒤의 판. gone = 지워진 칸 번호
export function drop(b, p, x, y, rows) { const on = put(b, p, x, y), { r, c } = full(on, rows), gone = new Set(); for (const i of r) for (let j = 0; j < N; j++) gone.add(i * N + j); for (const i of c) for (let j = 0; j < N; j++) gone.add(j * N + i); const out = on.slice(); for (const i of gone) out[i] = 0; return { on, out, gone: [...gone], r, c, lines: r.length + c.length }; }

// 조각을 오른쪽으로 한 번 돌린다. 황금 칸도 따라간다
export function turn(p) { const q = p.c.map(([x, y], i) => [p.h - 1 - y, x, i]).sort((a, b) => a[1] - b[1] || a[0] - b[0]); return { ...p, c: q.map(([x, y]) => [x, y]), w: p.h, h: p.w, g: p.g < 0 || p.g == null ? -1 : q.findIndex((v) => v[2] === p.g) }; }
export const anyTurn = (b, p) => { for (let i = 0; i < 4; i++, p = turn(p)) if (any(b, p)) return true; return false; };
// 와르르(tumble): 가로줄만 지우고, 지우면 떠 있는 칸이 빈틈 없이 끝까지 내려온다. 내려와서 또 찬 줄은 계속 사라진다
// 세로줄까지 지우거나 밑에서 올라오는 줄이 없으면 판이 끝나지 않는다(자동으로 돌려 보고 정함). moves = [[어디서, 어디로], ...]
export function fall(b) { const out = new Array(N * N).fill(0), moves = []; for (let x = 0; x < N; x++) { let to = N - 1; for (let y = N - 1; y >= 0; y--) { const v = b[y * N + x]; if (!v) continue; out[to * N + x] = v; if (to !== y) moves.push([y * N + x, to * N + x]); to--; } } return { out, moves }; }
const NONE = { c: [], w: 0, h: 0 }, chain = (d, steps) => { while (d.lines) { steps.push(d); d.fell = fall(d.out); d = drop(d.fell.out, NONE, 0, 0, true); } return d.out; };
// 놓은 뒤 벌어지는 일을 차례로
export function play(b, p, x, y, tumble) { const d = drop(b, p, x, y, tumble); if (!tumble || !d.lines) return { steps: [d], out: d.out }; const steps = [], out = chain(d, steps); return { steps, out }; }
// 새 줄이 올라오기까지 놓는 수: 10 에서 시작해 스무 번에 걸쳐 4 까지 줄어든다
export const gap = (ups) => Math.max(4, Math.round(10 - (6 * ups) / 20));
// 밑에서 두 칸 빈 줄이 올라온다. 올라오기 전에 떠 있던 칸이 모두 내려앉고, 세로로 꽉 찬 곳이 있으면 넘친다
export const tall = (b) => Array.from({ length: N }, (_, x) => x).filter((x) => { for (let y = 0; y < N; y++) if (!b[y * N + x]) return false; return true; });
export function rise(b, rnd = Math.random) { const packed = fall(b); if (tall(b).length) return { dead: true, packed, out: packed.out, up: packed.out, steps: [] }; const a = (rnd() * N) | 0, c = (a + 1 + ((rnd() * (N - 1)) | 0)) % N, up = [...packed.out.slice(N), ...Array.from({ length: N }, (_, x) => (x === a || x === c ? 0 : 1 + ((rnd() * 7) | 0)))], steps = [], out = chain(drop(up, NONE, 0, 0, true), steps); return { packed, up, out, steps }; }

// 점수: 놓은 칸 수 + 줄(10·30·60·100·150·210) × 콤보(최대 10) + 황금 당근 50 + 밭을 다 비우면 300. 세 번 안에 또 지우면 콤보가 이어진다
export const KEEP = 3;
export function score(s, d, p) {
  const gold = d.gone.filter((i) => d.on[i] === GOLD).length, combo = d.lines ? s.combo + 1 : s.miss + 1 >= KEEP ? 0 : s.combo, miss = d.lines ? 0 : s.miss + 1, clean = d.lines > 0 && d.out.every((v) => !v);
  return { combo, miss, gold, clean, add: p.c.length + (d.lines ? 5 * d.lines * (d.lines + 1) * Math.min(10, combo) : 0) + gold * 50 + (clean ? 300 : 0) };
}

// 세 조각을 모두 놓을 차례가 있는가 (너무 오래 찾지는 않는다)
export function solvable(b, ps, left = { n: 6000 }, tumble = false) { if (!ps.length) return true; const seen = new Set(); for (let i = 0; i < ps.length; i++) { const k = JSON.stringify(ps[i].c); if (seen.has(k)) continue; seen.add(k); const rest = ps.filter((_, j) => j !== i); for (const [x, y] of spots(b, ps[i])) { if (--left.n < 0) return false; if (solvable(tumble ? play(b, ps[i], x, y, true).out : drop(b, ps[i], x, y).out, rest, left, tumble)) return true; } } return false; }
// 이 조각으로 지울 수 있는 가장 많은 줄
const best = (b, p, rows) => spots(b, p).reduce((m, [x, y]) => { const f = full(put(b, p, x, y), rows); return Math.max(m, f.r.length + f.c.length); }, 0);
// 새 조각 셋. 언제나 셋을 다 놓을 길이 있는 것만 준다. 점수가 오를수록 큰 조각이 늘고 도와주는 조각이 준다
export function deal(b, pts = 0, rnd = Math.random, tumble = false) {
  const hard = Math.min(1, pts / 6000), used = b.reduce((a, v) => a + !!v, 0) / 64, help = (used > 0.35 ? 0.75 : 0.4) - hard * 0.3, pick = (l, k) => { let t = rnd() * l.reduce((a, s) => a + k(s), 0); for (const s of l) if ((t -= k(s)) <= 0) return s; return l[l.length - 1]; };
  const size = (s) => { const n = s.c.length; return s.k * (n >= 5 ? 0.7 + hard * 0.7 : n <= 2 ? 1 - hard * 0.5 : 1) * (used > 0.55 && n >= 6 ? 0.45 : 1); };
  const open = SHAPES.filter((s) => any(b, s)), clear = open.map((s) => ({ s, n: best(b, s, tumble) })).filter((q) => q.n); let out = null;
  for (let i = 0; i < 24 && !out; i++) { const l = [0, 1, 2].map((j) => (j === 0 && clear.length && rnd() < help ? pick(clear, (q) => size(q.s) * q.n).s : pick(j ? SHAPES : open, size))); if (solvable(b, l, undefined, tumble)) out = l; }
  if (!out) { const small = open.filter((s) => s.c.length <= 3); for (let i = 0; i < 12 && !out; i++) { const l = [0, 1, 2].map(() => pick(small, (s) => s.k)); if (solvable(b, l, undefined, tumble)) out = l; } out ||= [0, 1, 2].map(() => SHAPES[0]); }
  for (let i = 2; i > 0; i--) { const j = (rnd() * (i + 1)) | 0; [out[i], out[j]] = [out[j], out[i]]; }
  const v = [1, 2, 3, 4, 5, 6, 7]; return out.map((s) => ({ c: s.c, w: s.w, h: s.h, v: v.splice((rnd() * v.length) | 0, 1)[0], g: rnd() < 0.12 ? (rnd() * s.c.length) | 0 : -1 }));
}
