// 바니 큐브의 노트: 바니 비트와 같은 노래 파일(rhythm/<id>.json)의 박자를 16칸에 놓는다. 같은 곡은 늘 같은 노트다. 노트가 달라지게 고치면 RULE 을 올린다
export const RULE = 1, SRC = [0, 1, 3];
const col = (c) => c & 3, row = (c) => c >> 2, far = (a, b) => Math.max(Math.abs(col(a) - col(b)), Math.abs(row(a) - row(b)));
const RING = [0, 1, 2, 3, 7, 11, 15, 14, 13, 12, 8, 4], IN = [5, 6, 10, 9];
// 한 마디(16칸 박자)의 길: 계단, 뱀, 바깥 돌기, 좌우 번갈아, 세로 줄, 안쪽 돌기
const WAY = [(q) => (q >> 2) * 4 + (q & 3), (q) => { const r = q >> 2; return r * 4 + (r & 1 ? 3 - (q & 3) : q & 3); }, (q) => RING[(q * 3) >> 2], (q) => (q & 2 ? 3 - ((q >> 3) & 1) : (q >> 3) & 1) + 4 * ((q >> 2) & 3), (q) => (q & 3) * 4 + (q >> 2), (q) => IN[(q >> 1) & 3], (q) => ((q >> 1) & 3) * 5, (q) => 3 + ((q >> 1) & 3) * 3];
const flip = (c, m) => (m & 1 ? (row(c) << 2) + 3 - col(c) : c) ^ (m & 2 ? 12 : 0);
export function make(c, lv) {
  const o = c.n[SRC[lv]], beat = 60 / c.bpm, bar = beat * 4, m = [], GAP = [0.36, 0.2, 0.105][lv];
  let s = (Math.round(c.bpm * 100 + c.at * 10 + lv * 977) % 2147483646) + 1; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647; rnd(); rnd();
  const raw = [...o.b.map(([t, , h]) => [t / 1000, 1, (h || 0) / 1000]), ...o.f.map(([t, , h]) => [t / 1000, 1, (h || 0) / 1000])], had = raw.map((q) => q[0]);
  o.l.forEach(([, , k]) => k.forEach((t) => { if (!had.some((q) => Math.abs(q - t / 1000) < beat * 0.4)) { raw.push([t / 1000, 1, 0]); had.push(t / 1000); } })); // 레이저만 있던 자리가 비지 않게
  for (const [t, w, h] of raw.sort((a, b) => a[0] - b[0])) { const p = m[m.length - 1]; if (p && t - p.t < 0.02) { p.w += w; p.h = Math.max(p.h, h); } else m.push({ t, w, h }); }
  const ev = []; for (const e of m) { const p = ev[ev.length - 1]; if (p && e.t - p.t < GAP - 0.004) { if (e.w > p.w && (ev.length < 2 || e.t - ev[ev.length - 2].t >= GAP)) ev[ev.length - 1] = e; continue; } ev.push(e); }
  const out = [], used = Array(16).fill(0), seen = Array(16).fill(-9), busy = Array(16).fill(-9), hand = [{ c: 9, t: -9 }, { c: 10, t: -9 }], ways = [0, 1, 2].map(() => [Math.floor(rnd() * WAY.length), Math.floor(rnd() * 4), Math.floor(rnd() * WAY.length)]); let longAt = -9, last = 0, tail = Math.floor(rnd() * 7);
  ev.forEach((e, i) => {
    const z = (e.t - c.at) / bar, B = Math.max(0, Math.floor(z + 0.01)), q = Math.min(15, Math.max(0, Math.round((z - B) * 16))), W = ways[[0, 1, 0, 2][(B >> 1) & 3]], want = flip(WAY[B & 1 ? W[2] : W[0]](q), W[1] ^ ((B >> 3) & 3));
    const a = i ? e.t - ev[i - 1].t : 9, b = i < ev.length - 1 ? ev[i + 1].t - e.t : 9, near = Math.min(a, b), held = busy.map((v, k) => [v, k]).filter(([v]) => v > e.t).map((v) => v[1]);
    let n = Math.min(e.w, lv + 1); if (lv === 2 && q === 0 && !(B & 3) && near > 0.3) n = Math.max(n, 4); else if (!lv && !(q & 7) && near > 0.5 && !(B & 1)) n = 2; else if (lv && !(q & 3) && near > 0.24 && rnd() < 0.3) n++;
    n = Math.min(n, near < 0.17 ? 1 : near < 0.3 ? 2 : [2, 3, 6][lv], held.length ? [1, 1, 2][lv] : 9);
    const cost = (k, half) => { if (busy[k] > e.t - 0.25) return 1e4; const d = e.t - seen[k], h = col(k) >> 1, H = hand[h], dt = Math.max(0.05, e.t - H.t); let v = far(k, want) + Math.max(0, 0.62 - d) * 9 + (d < 0.24 ? 400 : 0) + Math.max(0, far(k, H.c) - 1) * Math.min(2, 0.2 / dt); v += Math.max(-1.5, used[k] - out.length / 16) * 0.35; if (a < 0.26 && h === last) v += 3.5; if (held.some((x) => col(x) >> 1 === h)) v += 4; if (half != null && h !== half) v += 6; return v; };
    const best = (list, half) => list.reduce((x, k) => { const v = cost(k, half); return v < x[0] ? [v, k] : x; }, [1e3, -1])[1], all = [...Array(16).keys()], pick = []; const f = best(all); if (f < 0) return; pick.push(f);
    if (n > 1) { const g = flip(f, 1), k = cost(g) < 20 ? g : best(all.filter((k) => k !== f), 1 - (col(f) >> 1)); if (k >= 0) pick.push(k); }
    while (pick.length > 1 && pick.length < n) { const src = pick[pick.length & 1], side = col(src) >> 1, k = best(all.filter((k) => !pick.includes(k) && pick.some((p) => col(p) >> 1 === side && col(k) >> 1 === side && far(p, k) === 1)), side); if (k < 0) break; pick.push(k); } // 셋째부터는 한 손으로 같이 누를 수 있게 바로 옆 칸
    let hold = 0; if (e.h >= beat * 0.9 && e.t - longAt > [7, 5, 3.4][lv] && held.length < 1) { hold = Math.min(e.h, beat * [2, 3, 4][lv]); longAt = e.t + hold; }
    pick.forEach((k, j) => { const L = j ? 0 : hold, N = { t: e.t, e: L ? e.t + L : 0, c: k, k: pick.length, g: out.length && j ? out[out.length - 1].g : (out.length ? out[out.length - 1].g + 1 : 0), d: 0, w: 0 };
      if (L) { const dirs = [[-1, col(k)], [1, 3 - col(k)], [-4, row(k)], [4, 3 - row(k)]].filter((x) => x[1]), D = dirs[tail++ % dirs.length]; N.d = D[0]; N.w = Math.min(D[1], 1 + (tail % 3)); busy[k] = N.e; }
      out.push(N); used[k]++; seen[k] = L ? N.e : e.t; hand[col(k) >> 1] = { c: k, t: e.t }; last = col(k) >> 1; });
  });
  return out;
}
// 난이도 숫자(1~10): 바니 비트 목록의 초당 노트 수로 셈한다. BASIC 2~4 · ADVANCED 5~7 · EXTREME 8~10
export const level = (info, lv) => { const d = info[3][SRC[lv]][1] / info[2], [a, b] = [[1.25, 1.62], [2.5, 3.5], [5.2, 7.2]][lv]; return [2, 5, 8][lv] + Math.min(2, Math.max(0, Math.floor(((d - a) / (b - a)) * 3))); };
// 9 부터는 원작처럼 소수점까지(9.4). 화면에 보이는 글자
export const levelText = (info, lv) => { const n = level(info, lv); if (n < 9) return String(n); const v = ((info[3][SRC[lv]][1] / info[2] - 5.2) / 2) * 3 + 8; return `${n}.${Math.min(9, Math.max(0, Math.floor((v - n) * 10 + 1e-6)))}`; };
// NOTES RADAR: 노트 수 · 가장 바쁜 2초 · 옆 칸으로 미끄러지기 · 멀리 뛰기 · 롱 · 동시. 100 은 우리 곡 가운데 가장 센 EXTREME 쯤
export const RADAR = ["NOTES", "PEAK", "SLIDE", "HANDTRIP", "HOLD", "CHORD"];
export function radar(n, D) { const g = []; for (const q of n) { const p = g[g.length - 1]; if (p && p[0].g === q.g) p.push(q); else g.push([q]); } let peak = 0, slide = 0, trip = 0; n.forEach((q, i) => { let k = i; while (k && q.t - n[k - 1].t <= 2) k--; peak = Math.max(peak, (i - k + 1) / 2); }); g.forEach((a, i) => { const p = g[i - 1]; if (!p) return; const dt = a[0].t - p[0].t, d = far(a[0].c, p[0].c); if (dt < 0.28 && d === 1) slide++; if (dt < 0.35 && d > 1) trip++; }); return [n.length / D / MAX[0], peak / MAX[1], slide / D / MAX[2], trip / D / MAX[3], n.reduce((s, q) => s + (q.e ? q.e - q.t : 0), 0) / D / MAX[4], g.filter((a) => a.length > 1).length / D / MAX[5]].map((v) => Math.round(Math.min(1, v) * 100)); }
const MAX = [4.7, 9, 1.2, 1.6, 0.3, 1.4];
export const total = (n) => n.reduce((a, q) => a + (q.e ? 2 : 1), 0); // 롱은 누를 때와 뗄 때 두 번 센다
