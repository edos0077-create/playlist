// 바니 블록의 규칙. 화면(block.js)과 검사(scripts/arcade-test/block.mjs)가 함께 쓴다
// 판은 8x8 = 64칸. 0 은 빈 칸, 1~7 은 채소, 8 은 황금 당근. 단계에는 9 호박 폭탄 · 10 바위 · 11 금 간 바위 · 12 얼음 · 13 두더지도 나온다. 조각은 { c: [[x, y], ...], w, h, v: 채소, g: 황금 칸 번호(-1 없음), x: 폭탄 칸 번호 }
export const N = 8, GOLD = 8, BOMB = 9, ROCK = 10, CRACK = 11, ICE = 12, MOLE = 13;
const rot = (c) => { const h = Math.max(...c.map((q) => q[1])); return c.map(([x, y]) => [h - y, x]); }, norm = (c) => [...c].sort((a, b) => a[1] - b[1] || a[0] - b[0]), flip = (c) => { const w = Math.max(...c.map((q) => q[0])); return c.map(([x, y]) => [w - x, y]); };
const line = (n) => Array.from({ length: n }, (_, i) => [i, 0]), box = (w, h) => Array.from({ length: w * h }, (_, i) => [i % w, (i / w) | 0]);
// [모양, 뒤집은 것도, 무게]
const BASE = [[line(1), 0, 2], [line(2), 0, 5], [line(3), 0, 8], [line(4), 0, 8], [line(5), 0, 6], [box(2, 2), 0, 10], [box(2, 3), 0, 9], [box(3, 3), 0, 6], [[[0, 0], [0, 1], [1, 1]], 0, 7], [[[0, 0], [0, 1], [0, 2], [1, 2]], 1, 12], [[[0, 0], [1, 0], [2, 0], [1, 1]], 0, 8], [[[0, 0], [1, 0], [1, 1], [2, 1]], 1, 7], [[[0, 0], [0, 1], [0, 2], [1, 2], [2, 2]], 0, 7]];
export const SHAPES = BASE.flatMap(([c, both, k]) => { const all = new Map(); for (let s of both ? [c, flip(c)] : [c]) for (let i = 0; i < 4; i++) { s = norm(s); all.set(JSON.stringify(s), s); s = rot(s); } const l = [...all.values()]; return l.map((s) => ({ c: s, k: k / l.length, w: Math.max(...s.map((q) => q[0])) + 1, h: Math.max(...s.map((q) => q[1])) + 1 })); });

export const fits = (b, p, x, y) => x >= 0 && y >= 0 && x + p.w <= N && y + p.h <= N && p.c.every(([a, c]) => !b[(y + c) * N + x + a]);
export const spots = (b, p) => { const o = []; for (let y = 0; y + p.h <= N; y++) for (let x = 0; x + p.w <= N; x++) if (fits(b, p, x, y)) o.push([x, y]); return o; };
export const any = (b, p) => { for (let y = 0; y + p.h <= N; y++) for (let x = 0; x + p.w <= N; x++) if (fits(b, p, x, y)) return true; return false; };
export const full = (b, rows) => { const r = [], c = []; for (let i = 0; i < N; i++) { let a = 1, d = 1; for (let j = 0; j < N; j++) { if (!b[i * N + j]) a = 0; if (!b[j * N + i]) d = 0; } if (a) r.push(i); if (d && !rows) c.push(i); } return { r, c }; };
export const tileOf = (p, i) => (i === p.g ? GOLD : i === p.x ? BOMB : p.v || 1);
export const put = (b, p, x, y) => { const o = b.slice(); p.c.forEach(([a, c], i) => { o[(y + c) * N + x + a] = tileOf(p, i); }); return o; };
// 놓고 지운 뒤의 판. gone = 지워진 칸, hit = 금이 간 바위, boom = 터진 폭탄. 폭탄은 둘레 여덟 칸까지 지우고 옆 폭탄도 터뜨린다
export function drop(b, p, x, y, rows) {
  const on = put(b, p, x, y), { r, c } = full(on, rows), all = new Set(), boom = []; for (const i of r) for (let j = 0; j < N; j++) all.add(i * N + j); for (const i of c) for (let j = 0; j < N; j++) all.add(j * N + i);
  for (const i of all) if (on[i] === BOMB) { boom.push(i); for (let q = -1; q < 2; q++) for (let w = -1; w < 2; w++) { const X = (i % N) + w, Y = ((i / N) | 0) + q; if (X >= 0 && X < N && Y >= 0 && Y < N && on[Y * N + X]) all.add(Y * N + X); } }
  for (const i of [...all]) for (const [d, ok] of [[-1, i % N], [1, i % N < N - 1], [-N, i >= N], [N, i < N * N - N]]) if (ok && on[i + d] === ICE) all.add(i + d); // 옆에서 수확하면 얼음이 녹는다
  const out = on.slice(), gone = [], hit = []; for (const i of all) if (on[i] === ROCK) { out[i] = CRACK; hit.push(i); } else { out[i] = 0; gone.push(i); } return { on, out, gone, hit, boom, r, c, lines: r.length + c.length };
}

// 조각을 오른쪽으로 한 번 돌린다. 황금 칸도 따라간다
export function turn(p) { const q = p.c.map(([x, y], i) => [p.h - 1 - y, x, i]).sort((a, b) => a[1] - b[1] || a[0] - b[0]); return { ...p, c: q.map(([x, y]) => [x, y]), w: p.h, h: p.w, g: p.g < 0 || p.g == null ? -1 : q.findIndex((v) => v[2] === p.g), ...(p.x >= 0 ? { x: q.findIndex((v) => v[2] === p.x) } : {}) }; }
export const anyTurn = (b, p) => { for (let i = 0; i < 4; i++, p = turn(p)) if (any(b, p)) return true; return false; };
// 와르르(tumble): 가로줄만 지우고, 지우면 떠 있는 칸이 빈틈 없이 끝까지 내려온다. 내려와서 또 찬 줄은 계속 사라진다
// 세로줄까지 지우거나 밑에서 올라오는 줄이 없으면 판이 끝나지 않는다(자동으로 돌려 보고 정함). moves = [[어디서, 어디로], ...]. 얼음은 얼어붙어 제자리에 있고 그 위에 쌓인다
export function fall(b) { const out = new Array(N * N).fill(0), moves = []; for (let x = 0; x < N; x++) { let to = N - 1; for (let y = N - 1; y >= 0; y--) { const v = b[y * N + x]; if (!v) continue; if (v === ICE) { out[y * N + x] = v; to = y - 1; continue; } out[to * N + x] = v; if (to !== y) moves.push([y * N + x, to * N + x]); to--; } } return { out, moves }; }
const NONE = { c: [], w: 0, h: 0 }, chain = (d, steps) => { while (d.lines) { steps.push(d); d.fell = fall(d.out); d = drop(d.fell.out, NONE, 0, 0, true); } return d.out; };
// 놓은 뒤 벌어지는 일을 차례로
export function play(b, p, x, y, tumble) { const d = drop(b, p, x, y, tumble); if (!tumble || !d.lines) return { steps: [d], out: d.out }; const steps = [], out = chain(d, steps); return { steps, out }; }
// 새 줄이 올라오기까지 놓는 수: 10 에서 시작해 스무 번에 걸쳐 4 까지 줄어든다
export const gap = (ups) => Math.max(4, Math.round(10 - (6 * ups) / 20));
// 밑에서 두 칸 빈 줄이 올라온다. 올라오기 전에 떠 있던 칸이 모두 내려앉고, 맨 윗줄에 남는 칸이 있으면 넘친다
export const tall = (b) => fall(b).out.slice(0, N).flatMap((v, x) => (v ? [x] : []));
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

// ── 단계 ── 모두 100. 스무 단계마다 장소가 바뀌고 새것이 하나씩 나온다: 당근밭(호박 폭탄) · 노을 농장(바위) · 달밤 밭(두더지) · 겨울 밭(얼음) · 수확 축제(모두)
// "+" 는 목표가 여럿, "!" 는 횟수 대신 시간. 열 단계마다 큰 고비
export const LAST = 100;
const PLAN = ["crop veg line crop link bomb veg crop! combo line+veg bomb gold line veg+bomb crop link line! combo crop bomb+line+veg",
  "rock veg rock line! link rock+veg bomb combo crop rock+line gold rock veg! link rock+bomb line rock! combo veg rock+bomb+veg",
  "mole line mole veg! rock+veg mole combo bomb mole! mole+line link mole+rock gold crop! mole+veg rock link+bomb mole+bomb line! mole+rock+veg",
  "ice veg ice+line combo! mole+veg ice+crop link rock+bomb ice! ice+mole gold ice+veg line! rock link ice+rock combo ice+bomb crop! ice+mole+rock",
  "bomb+rock mole+ice line! link+veg rock+mole combo ice+bomb crop! gold+rock mole+ice+line veg! bomb+link ice+rock mole! combo+bomb rock+ice line+mole gold! ice+mole+bomb rock+mole+ice"].flatMap((l) => l.split(" "));
// 처음에 깔린 모양: 세로줄마다 쌓인 높이
const LAND = [[0, 0, 0, 0, 0, 0, 0, 0], [2, 2, 2, 2, 2, 0, 2, 2], [4, 3, 1, 0, 0, 1, 3, 4], [0, 1, 3, 4, 4, 3, 1, 0], [0, 1, 1, 2, 2, 3, 3, 4], [3, 0, 3, 0, 3, 0, 3, 0], [0, 3, 3, 0, 0, 3, 3, 0], [4, 0, 2, 2, 2, 2, 0, 4], [3, 3, 0, 1, 1, 0, 3, 3]];
// 목표를 채우는 데 드는 횟수. 단계마다 자동으로 여러 판 돌려 얻었다 (목표나 모양을 고치면 다시 잰다)
export const NEED = [10, 11, 16, 8, 7, 10, 10, 9, 12, 13, 18, 13, 13, 13, 10, 22, 16, 16, 10, 16, 10, 10, 15, 12, 11, 11, 17, 10, 9, 12, 13, 13, 16, 21, 16, 19, 7, 16, 16, 18, 20, 13, 24, 13, 13, 23, 6, 17, 19, 23, 26, 22, 12, 14, 20, 10, 14, 16, 18, 16, 8, 13, 15, 13, 12, 16, 25, 19, 7, 16, 17, 13, 16, 10, 28, 11, 17, 16, 13, 24, 13, 15, 16, 11, 15, 13, 16, 10, 16, 19, 13, 19, 13, 23, 21, 13, 14, 19, 24, 28];
const seed = (n) => { let a = n * 7919 + 13; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
export function stage(n) {
  const c = ((n - 1) / 20) | 0, i = (n - 1) % 20, [w, quick] = PLAN[n - 1].split("!"), ks = w.split("+"), late = (i > 9 ? 1 : 0) + (c > 2 ? 1 : 0), f = (1 + 0.04 * i + 0.13 * c) * [1, 0.75, 0.62][ks.length - 1] * (n % 10 ? 1 : 1.25), big = n % 10 === 0;
  const size = { crop: 24, veg: 8, line: 5, link: (ks.length > 1 || n < 10 ? 1 : 2 + late + (c > 1 ? 1 : 0)) / f, combo: (3 + late) / f, gold: (1 + late) / f, bomb: 2, rock: 3, ice: 3, mole: 2 }, goals = ks.map((k) => ({ k, size: Math.max(1, Math.min(k === "rock" || k === "mole" ? 6 : k === "ice" ? 5 : 99, Math.round(size[k] * f))), v: k === "veg" ? 1 + ((n * 3) % 7) : 0 }));
  const need = NEED[n - 1] || 25, slack = Math.max(1.22, 1.6 - 0.004 * n) + (n < 6 ? 0.25 : 0), m = Math.ceil(need * slack);
  return { n, c, big, goals, m: quick == null ? m : 0, t: quick == null ? 0 : Math.max(40, Math.ceil((need * slack * 3.6) / 5) * 5), up: n < 4 ? 0 : Math.max(6, 11 - Math.ceil(c / 2) - ((i / 7) | 0)), land: n < 4 ? 0 : n % LAND.length, hard: 300 + n * 25 };
}
const COUNT = { crop: (g) => g.crop.slice(1, 9).reduce((a, v) => a + v, 0), veg: (g, q) => g.crop[q.v], line: (g) => g.lines, link: (g) => g.links, combo: (g) => g.top, gold: (g) => g.crop[GOLD], bomb: (g) => g.crop[BOMB], rock: (g) => g.crop[CRACK], ice: (g) => g.crop[ICE], mole: (g) => g.crop[MOLE] };
export const done = (q, g) => Math.min(q.size, COUNT[q.k](g, q)), cleared = (s, g) => s.goals.every((q) => done(q, g) >= q.size);
// 별: 남은 횟수(시간)가 많을수록. 깨기만 해도 하나
export const stars = (s, left) => { const k = left / (s.t || s.m); return k >= 0.34 ? 3 : k >= 0.16 ? 2 : 1; };
const goal = (s, k) => s.goals.find((q) => q.k === k), roof = (b, x) => { let y = 0; while (y < N && !b[y * N + x]) y++; return y - 1; }, count = (b, v) => b.filter((q) => q === v).length;
// 단계를 여는 판. 같은 단계는 다시 해도 같은 모양이다
export function field(s) {
  const rnd = seed(s.n), b = new Array(64).fill(0), any1 = (l) => l[(rnd() * l.length) | 0]; LAND[s.land].forEach((h, x) => { for (let y = 0; y < h; y++) b[(N - 1 - y) * N + x] = 1 + ((rnd() * 7) | 0); });
  const rocks = goal(s, "rock")?.size ?? (s.c > 0 && s.n % 3 === 0 ? 2 : 0), ices = goal(s, "ice")?.size ?? (s.c > 2 && s.n % 3 === 1 ? 2 : 0);
  for (let i = 0; i < rocks; i++) { const l = b.flatMap((v, q) => (v && v < 9 ? [q] : [])); if (l.length > 4) b[any1(l)] = ROCK; else { const x = any1([0, 1, 2, 3, 4, 5, 6, 7].filter((a) => roof(b, a) > 4)); b[roof(b, x) * N + x] = ROCK; } }
  for (let i = 0; i < ices; i++) { const l = b.flatMap((v, q) => (q >= 32 && v !== ROCK && v !== ICE && !full(b.map((w, e) => (e === q ? ICE : w)), true).r.length ? [q] : [])); b[any1(l)] = ICE; }
  const o = goal(s, "mole") ? moles(b, s, { crop: new Array(15).fill(0) }, rnd).up : b; for (const y of full(o, true).r) o[y * N + any1([0, 1, 2, 3, 4, 5, 6, 7].filter((x) => o[y * N + x] < 9))] = 0; return o; // 처음부터 꽉 찬 줄은 한 칸 비운다
}
// 두더지: 세 번 놓을 때마다 다른 세로줄 꼭대기로 도망간다. 잡을 것이 남아 있으면 둘까지 나온다. 옮겨 간 자리에서 줄이 차면 그대로 지워진다
export function moles(b, s, g, rnd = Math.random) {
  const q = goal(s, "mole"), up = b.slice(), to = []; if (!q) return null; const old = b.flatMap((v, i) => (v === MOLE ? [i] : [])), want = Math.min(2, q.size - done(q, g)), hop = (from) => { const l = [0, 1, 2, 3, 4, 5, 6, 7].filter((x) => x !== from % N && roof(up, x) >= 2); if (!l.length) return; const x = l[(rnd() * l.length) | 0], y = roof(up, x); if (from >= 0) up[from] = 0; up[y * N + x] = MOLE; to.push(y * N + x); };
  old.forEach(hop); for (let i = old.length; i < want; i++) hop(-1); if (!to.length) return null; const steps = [], out = chain(drop(up, NONE, 0, 0, true), steps); return { up, out, steps, to, from: old };
}
// 단계의 목표에 맞는 채소와 황금 당근이 더 자주 나오고, 여섯째 단계부터 호박 폭탄이 섞인다
export function suit(h, s, rnd = Math.random) {
  if (!s) return h; const one = () => h[(rnd() * 3) | 0], v = goal(s, "veg"); if (v && !h.some((p) => p.v === v.v)) one().v = v.v; if (goal(s, "gold") && !h.some((p) => p.g >= 0) && rnd() < 0.6) { const p = one(); p.g = (rnd() * p.c.length) | 0; }
  if (s.n > 5 && rnd() < (goal(s, "bomb") ? 0.75 : 0.22)) { const p = one(), l = p.c.map((_, i) => i).filter((i) => i !== p.g); if (l.length) p.x = l[(rnd() * l.length) | 0]; } return h;
}

// ── 순위 ── 타임어택과 끝없이는 놓은 것을 차례로 적어 두고(log), 서버(functions/rank.js)가 같은 규칙으로 다시 두어 점수를 셈한다
// 밑에서 올라오는 줄은 서버가 준 표(key)로 정해진다. 한 수는 세 글자(모양·자리·황금 칸), 타임어택에서 밭을 새로 간 것은 "~~~". 규칙이나 점수를 고치면 RANK 를 올린다
export const RANK = 1, TIMED = 90;
const AB = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_", KIND = new Map(SHAPES.map((s, i) => [JSON.stringify(s.c), i]));
export function dice(key, n) { let h = 0x811c9dc5; for (const c of key + ":" + n) h = Math.imul(h ^ c.charCodeAt(0), 0x01000193) >>> 0; return seed(h % 1e9); }
export const jot = (p, x, y) => AB[KIND.get(JSON.stringify(p.c))] + AB[y * N + x] + AB[(p.g ?? -1) + 1];
export function replay(mode, key, log) {
  if (log.length % 3 || log.length > 45000) return null; let b = new Array(64).fill(0), dead = false, left = gap(0), ups = 0, rose = 0, mv = 0, cells = 0, gold = 0, clears = 0, plows = 0; const s = { combo: 0, miss: 0, pts: 0, lines: 0 };
  const tally = (l, p) => l.forEach((d, k) => { const r = score(s, d, k ? NONE : p); s.combo = r.combo; s.miss = r.miss; s.pts += r.add; s.lines += d.lines; if (d.lines) clears++; });
  for (let i = 0; i < log.length; i += 3) {
    if (log.slice(i, i + 3) === "~~~") { if (mode !== "time") return null; b = new Array(64).fill(0); dead = false; ups = Math.max(0, ups - 4); left = gap(ups); s.combo = 0; plows++; continue; }
    const [a, q, g] = [0, 1, 2].map((j) => AB.indexOf(log[i + j])), m = SHAPES[a]; if (dead || !m || q < 0 || g < 0 || g > m.c.length) return null; const p = { ...m, v: 1, g: g - 1 }, x = q % N, y = (q / N) | 0; if (!fits(b, p, x, y)) return null;
    mv++; cells += m.c.length; if (g) gold++; const r = play(b, p, x, y, true); b = r.out; tally(r.steps, p); if (--left <= 0) { const u = rise(b, dice(key, rose++)); b = u.out; ups++; left = gap(ups); dead = !!u.dead; tally(u.steps, NONE); }
  }
  // 나올 수 없는 조각만 골라 온 판은 받지 않는다
  if (gold > 6 + mv * 0.25 || (mv >= 30 && cells < mv * 2) || (mode === "time" && mv > (TIMED + clears * 2) * 4)) return null; return { pts: s.pts, mv, lines: s.lines, plows };
}
