// 바니 숨바꼭질 규칙: 꽃밭(색)마다, 가로줄마다, 세로줄마다 토끼가 한 마리씩. 토끼끼리는 대각선으로도 붙지 않는다. 화면(find.js)과 문제 만들기(scripts/find-make.mjs)와 검사가 함께 쓴다
// 문제 하나 = { n, r: 칸마다 꽃밭 번호, a: 가로줄마다 토끼가 숨은 세로 자리 }. 모두 찍지 않고 차근차근 풀 수 있다
export const LAST = 100, HEART = 3;
const AB = "0123456789";
export const pack = (q) => `${q.r.map((v) => AB[v]).join("")}.${q.a.join("")}`;
export const open = (s) => { const [r, a] = s.split("."); return { n: a.length, r: [...r].map(Number), a: [...a].map(Number) }; };
export const isHome = (q, i) => q.a[(i / q.n) | 0] === i % q.n;
// 토끼가 i 에 있으면 비는 칸들
export function shade(n, r, i) { const y = (i / n) | 0, x = i % n, o = []; for (let k = 0; k < n * n; k++) { const b = (k / n) | 0, a = k % n; if (k !== i && (a === x || b === y || r[k] === r[i] || (Math.abs(a - x) < 2 && Math.abs(b - y) < 2))) o.push(k); } return o; }
// 답이 몇 개인지 (2개면 그만)
export function count(n, r, max = 2) {
  let c = 0; const go = (y, cols, regs, last) => { if (y === n) { c++; return; } for (let x = 0; x < n && c < max; x++) { const v = r[y * n + x]; if (cols & (1 << x) || regs & (1 << v) || (y && Math.abs(x - last) < 2)) continue; go(y + 1, cols | (1 << x), regs | (1 << v), x); } }; go(0, 0, 0, -9); return c;
}
const KIND = ["꽃밭", "가로줄", "세로줄"];
export function groups(n, r) { const g = [[], [], []]; for (const k of g) for (let i = 0; i < n; i++) k.push([]); for (let i = 0; i < n * n; i++) { g[0][r[i]].push(i); g[1][(i / n) | 0].push(i); g[2][i % n].push(i); } return g; }
// 다음 한 걸음: st[i] = 0 모름, 1 없음, 2 토끼. 돌려주는 것 { lv, put?: 칸, off?: [칸], why, see: 눈여겨볼 칸 }
export function step(n, r, st, top = 4, g = groups(n, r)) {
  const live = (c) => c.filter((i) => !st[i]), full = (c) => c.some((i) => st[i] === 2);
  for (let i = 0; i < n * n; i++) if (st[i] === 2) { const off = shade(n, r, i).filter((k) => !st[k]); if (off.length) return { lv: 0, off, see: [i], why: "찾은 토끼와 같은 줄, 같은 꽃밭, 바로 옆에는 토끼가 없어요" }; }
  for (let k = 0; k < 3; k++) for (const c of g[k]) if (!full(c)) { const l = live(c); if (l.length === 1) return { lv: 1, put: l[0], see: c, why: `이 ${KIND[k]}에 남은 칸이 하나뿐이에요` }; }
  if (top < 2) return null;
  // 어떤 줄이나 꽃밭의 남은 칸 모두와 부딪히는 칸에는 없다
  for (let k = 0; k < 3; k++) for (const c of g[k]) if (!full(c)) { const l = live(c); if (l.length > 6) continue; let both = null; for (const i of l) { const s = new Set(shade(n, r, i)); both = both ? both.filter((q) => s.has(q)) : [...s]; } const off = both.filter((q) => !st[q] && !l.includes(q)); if (off.length) return { lv: 2, off, see: l, why: `반짝이는 칸 중 하나는 꼭 토끼예요. 그러면 표시한 칸에는 숨을 수 없어요` }; }
  if (top < 3) return null;
  // 꽃밭 m 개가 줄 m 개 안에만 있으면 그 줄의 다른 칸에는 없다 (거꾸로도)
  for (let m = 2; m <= (top > 3 ? 4 : 2); m++) for (const d of [1, 2]) for (const [a, b] of [[0, d], [d, 0]]) {
    const at = (i) => (b === 0 ? r[i] : b === 1 ? (i / n) | 0 : i % n), L = g[a].filter((c) => !full(c)).map((c) => { const l = live(c); return { l, s: new Set(l.map(at)) }; }).filter((q) => q.s.size <= m);
    const pick = (from, have, set) => { if (have.length === m) { const mine = new Set(have.flatMap((q) => q.l)), off = [...set].flatMap((v) => live(g[b][v])).filter((i) => !mine.has(i)); return off.length ? { lv: m === 2 ? 3 : 4, off, see: [...mine], why: b === 0 ? `이 ${KIND[a]} ${m}개의 토끼는 반짝이는 꽃밭 ${m}곳에서 나와요. 그 꽃밭의 다른 칸에는 없어요` : `반짝이는 꽃밭 ${m}곳이 ${KIND[b]} ${m}개 안에 모여 있어요. 그 줄의 다른 칸에는 없어요` } : null; } for (let i = from; i < L.length; i++) { const u = new Set([...set, ...L[i].s]); if (u.size > m) continue; const z = pick(i + 1, [...have, L[i]], u); if (z) return z; } return null; };
    const z = pick(0, [], new Set()); if (z) return z;
  }
  return null;
}
// 찍지 않고 푸는 데 필요한 걸음. 못 풀면 null. lv = 가장 어려운 걸음, hard = 어려운 걸음 수의 합
export function solve(n, r) { const st = new Array(n * n).fill(0), g = groups(n, r), use = [0, 0, 0, 0, 0]; let left = n; for (let k = 0; k < 400 && left; k++) { const s = step(n, r, st, 4, g); if (!s) return null; use[s.lv]++; if (s.put != null) { st[s.put] = 2; left--; } else for (const i of s.off) st[i] = 1; } return left ? null : { lv: use[4] ? 4 : use[3] ? 3 : use[2] ? 2 : 1, hard: use[2] + use[3] * 3 + use[4] * 6, use }; }
// 별: 하트가 그대로면 셋, 하나 잃으면 둘, 그 밖에는 하나. 도움말을 쓰면 하나 줄어든다 (적어도 하나)
export const stars = (lost, hint) => Math.max(1, 3 - lost - (hint ? 1 : 0));
