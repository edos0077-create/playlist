// 바니 오락실의 박자 규칙. 게임(arcade.js)과 순위표 서버(functions/rank.js)가 함께 쓴다. 노트가 달라지게 고치면 RULE 을 올린다 (순위표가 새로 시작한다)
export const RULE = 1, TALE = ["bdfb35b1", "a44789ed", "5b7ca31d", "28c92050", "4942db97", "b2ace43d", "35e923b6", "71520fd8", "7aafded2", "6bf97902", "1f841961", "6e9cdc3c", "19c67191", "ec9d7049", "9e214c82", "5e7e4c8a", "f1beb9b5", "2585b7f2", "8bbda4f3", "de838207", "624bf64d", "93312e64"]; // TALE: 이야기가 있는 곡 (arcade.js 의 STORY 와 같게)
// 단추·FX·레이저를 시간 하나로 모은 뒤, 난이도에 맞게 솎는다
export function make(c, lv, g, story) {
  const o = c.n[lv], beat = 60 / c.bpm, tap = g === "tap", m = new Map(), put = (t, l) => { const e = m.get(t) || { t: t / 1000, n: 0, l }; e.n++; m.set(t, e); }; o.b.forEach(([t, l]) => put(t, l)); o.f.forEach(([t, s]) => put(t, s ? 3 : 1));
  const seg = [...o.l.map(([, p]) => [p[0][0] / 1000, p[p.length - 1][0] / 1000]), ...o.f.filter((f) => f[2]).map((f) => [f[0] / 1000, (f[0] + f[2]) / 1000])].filter(([a, b]) => b - a >= beat * 0.9).sort((a, b) => a[0] - b[0]), long = []; let free = -9;
  for (const [a, b] of seg) { if (a < free) continue; const e = Math.min(b, a + beat * (tap ? (lv > 1 ? 1.5 : 2) : 4)); long.push({ t: a, e }); free = e + (tap ? [4, 3.2, 2.6, 2.2][lv] : 7); }
  const ks = [...m.keys()]; o.l.forEach(([, , k], i) => k.forEach((t, j) => { if (!ks.some((q) => Math.abs(q - t) < beat * 400)) { put(t, (i + j) % 2 ? 0 : 2); ks.push(t); } })); // 레이저만 있던 마디가 비지 않게
  // 응원단: 세 막으로 나누고, 막이 끝날 때마다 원판을 돌린다. 이야기가 있으면 막 사이 두 마디는 결과 장면을 보는 쉬는 시간
  const bar = beat * 4, N = Math.round((c.end - c.at) / bar), acts = tap ? [0, 1, 2].map((i) => { const b = c.at + bar * Math.round((N * (i + 1)) / 3), to = b - (story && i < 2 ? bar * 2 : 0); return { from: c.at + bar * Math.round((N * i) / 3), to, next: b, s: to - beat * 4, e: to - beat * 0.15, done: 0, good: 0 }; }) : [], busy = (a, b) => acts.some((q) => b > q.s - beat * 1.1 && a < Math.max(q.e + beat * 0.8, story && q.next > q.to ? q.next - 0.01 : 0));
  for (let i = long.length; i--; ) if (busy(long[i].t, long[i].e)) long.splice(i, 1);
  const gap = (tap ? [0.62, 0.42, 0.3, 0.21] : [0.42, 0.27, 0.19, 0.12])[lv], rest = tap ? Math.max(gap, beat * 0.9) : beat * 0.45, out = [];
  for (const e of [...m.values()].sort((a, b) => a.t - b.t)) { if (busy(e.t, e.t)) continue; if (long.some((s) => e.t > s.t - (tap ? gap : 0.1) && e.t < s.e + rest)) continue; const p = out[out.length - 1]; if (p && e.t - p.t < gap - 0.004) { if (e.n > p.n && (out.length < 2 || e.t - out[out.length - 2].t >= gap)) out[out.length - 1] = e; continue; } out.push(e); }
  const all = [...acts.map((q) => ({ t: q.s, e: q.e, spin: 1, k: 0, a: 0, need: [0.8, 1.1, 1.5, 2][lv] * (q.e - q.s) })), ...out.map((e) => ({ t: e.t, e: 0, k: e.l === 0 || e.l === 3 ? 1 : 0, big: !tap && e.n > 1 })), ...long.map((s) => ({ t: s.t, e: s.e, k: 0, hits: 0, ok: 0, all: 0 }))].sort((a, b) => a.t - b.t).map((n, i) => ({ ...n, i, j: -1, j2: -1 })); all.acts = acts; return all;
}
// 판정 수, 치는 시간(초), 보너스로 받을 수 있는 가장 큰 점수
export function tally(n, g) { const last = Math.max(...n.map((q) => q.e || q.t)); return { n: n.reduce((a, q) => a + (q.spin ? 1 : q.e ? (g === "tap" ? 2 : 0) : 1), 0), sec: last - n[0].t, cap: Math.ceil(n.reduce((a, q) => a + (q.spin ? Math.max(0, (8 * (q.e - q.t)) / q.need - 1) * 1000 : q.e && g !== "tap" ? (q.e - q.t) * 2500 : 0), 0) / 100) * 100 }; }
