// 리듬게임(rhythm.html)의 노트를 곡마다 만든다 → rhythm/<곡 id>.json, 목록은 rhythm/list.json (배포할 때마다, 없는 곡·바뀐 곡만)
// 마디 지도(beats.json)의 16분 칸마다 북·반주가 얼마나 세게 울리는지와 노래 가락(mr/<id>.json)을 재어, 센 칸부터 노트로 고른다. 무작위가 없어 언제나 같은 노트가 나온다
// { v: 음원 판, r: 규칙 판, bpm, at: 시작(초), end: 끝(초), n: [NOV, ADV, EXH, MXM] } — 하나는 { b: 흰 단추 [ms, 줄 0~3, 길이 ms(0 = 짧게), 판정 수], f: FX [ms, 왼쪽 0·오른쪽 1, 길이, 판정 수], l: 레이저 [왼쪽 0·오른쪽 1, 꺾이는 점 [ms, 자리 0~1](같은 ms 가 두 번이면 직각), 판정하는 때], c: 전체 판정 수 }
import fs from "fs"; import { execFileSync } from "child_process";
const RULE = 2, SR = 22050, HOP = 128, WIN = 1024, FPS = SR / HOP, LONG = 105; // LONG: 한 판 길이(초)
const read = (f, d) => { try { return JSON.parse(fs.readFileSync(f, "utf8")); } catch (_) { return d; } };
const id = (s) => { let h = 0x811c9dc5; for (const c of new TextEncoder().encode(s)) { h ^= c; h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16); };
const cos = Float64Array.from({ length: WIN / 2 }, (_, i) => Math.cos(2 * Math.PI * i / WIN)), sin = Float64Array.from({ length: WIN / 2 }, (_, i) => Math.sin(2 * Math.PI * i / WIN)), hann = Float64Array.from({ length: WIN }, (_, i) => 0.5 - 0.5 * Math.cos(2 * Math.PI * i / WIN));
function fft(re, im) {
  for (let i = 1, j = 0; i < WIN; i++) { let b = WIN >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
  for (let n = 2; n <= WIN; n <<= 1) for (let i = 0, s = WIN / n; i < WIN; i += n) for (let k = 0; k < n / 2; k++) { const a = i + k, b = a + n / 2, c = cos[k * s], d = -sin[k * s], x = re[b] * c - im[b] * d, y = re[b] * d + im[b] * c; re[b] = re[a] - x; im[b] = im[a] - y; re[a] += x; im[a] += y; }
}
// 소리가 새로 울리는 정도를 낮은·가운데·높은 소리로 나누어 잰다 (그리고 전체 크기)
export function flux(x) {
  const N = Math.floor((x.length - WIN) / HOP), out = [0, 1, 2].map(() => new Float32Array(N)), loud = new Float32Array(N), prev = new Float32Array(WIN / 2), re = new Float64Array(WIN), im = new Float64Array(WIN), hz = SR / WIN;
  for (let t = 0; t < N; t++) {
    for (let i = 0; i < WIN; i++) { re[i] = x[t * HOP + i] * hann[i]; im[i] = 0; } fft(re, im); let e = 0; const f = [0, 0, 0];
    for (let k = 1; k < WIN / 2; k++) { const p = re[k] * re[k] + im[k] * im[k], l = Math.log1p(20 * Math.sqrt(p)), d = l - prev[k]; prev[k] = l; e += p; if (d > 0) f[k * hz < 160 ? 0 : k * hz < 3000 ? 1 : 2] += d; }
    out[0][t] = f[0] / 7; out[1][t] = f[1] / 132; out[2][t] = f[2] / 372; loud[t] = Math.sqrt(e);
  }
  return { out, loud };
}
const LAG = 0.0135; // 창이 넓어 새 소리를 이만큼 일찍 알아챈다 (딱 소리로 잰 값)
const at = (a, s, w = 0.03) => { const c = (s - WIN / 2 / SR - LAG) * FPS, r = w * FPS; let m = 0; for (let i = Math.max(0, Math.round(c - r)); i <= Math.min(a.length - 1, Math.round(c + r)); i++) m = Math.max(m, a[i]); return m; };
const peak = (a, s, w) => { const c = (s - WIN / 2 / SR - LAG) * FPS, r = w * FPS; let m = 0, p = 0; for (let i = Math.max(1, Math.round(c - r)); i <= Math.min(a.length - 2, Math.round(c + r)); i++) if (a[i] > m) { m = a[i]; p = i; } return [(p - c) / FPS, m]; };
const pct = (a, p) => { const s = Float32Array.from(a).sort(); return s[Math.min(s.length - 1, Math.floor(s.length * p))] || 1e-6; };

export function make(x, bars, bpm, tune) { // bars: 마디가 시작하는 때(초) 차례
  const { out, loud } = flux(x), top = out.map((a) => pct(a, 0.97)), f = out.map((a, j) => a.map((v) => Math.min(1.3, v / top[j])));
  // 마디 지도와 실제 북소리의 어긋남을 재어 통째로 맞춘다
  const off = []; for (let b = 0; b + 1 < bars.length; b++) for (let q = 0; q < 4; q++) { const [d, m] = peak(f[0], bars[b] + (bars[b + 1] - bars[b]) * q / 4, 0.05); if (m > 0.6) off.push(d); }
  off.sort((a, b) => a - b); const fix = off.length > 20 ? off[off.length >> 1] : 0; bars = bars.map((t) => t + fix);
  // 가장 신나는 대목이 들어가게 한 판을 자른다: 네 마디 단위
  const nb = bars.length - 1, le = Array.from({ length: nb }, (_, b) => { let s = 0, n = 0; for (let i = Math.round(bars[b] * FPS); i < bars[b + 1] * FPS && i < loud.length; i++, n++) s += loud[i]; return s / Math.max(1, n); }), hi = pct(le, 0.9), len = Math.min(nb, Math.round(LONG / (240 / bpm) / 4) * 4);
  let best = -1, from = 0; for (let b = 0; b + len <= nb; b += 4) { let s = 0; for (let i = b; i < b + len; i++) s += Math.min(1, le[i] / hi); s /= len; if (bars[b] < 1.2) s -= 0.02; if (s > best + 0.004) { best = s; from = b; } }
  const to = from + len, sung = tune.map(([s, l, p]) => [s, l, p]);
  // 칸마다 세기: 0 = 북, 1 = 반주, 2 = 높은 소리, v = 노래 (노래는 가장 가까운 칸으로)
  const slots = []; for (let b = from; b < to; b++) for (let i = 0; i < 16; i++) { const t = bars[b] + (bars[b + 1] - bars[b]) * i / 16; slots.push({ t, b: b - from, i, k: at(f[0], t), m: at(f[1], t), h: at(f[2], t), v: 0, p: 0, l: 0 }); }
  for (const [s, l, p] of sung) { let j = 0, d = 9; slots.forEach((c, n) => { const e = Math.abs(c.t - s); if (e < d) { d = e; j = n; } }); if (d < 0.07 && l > slots[j].l) Object.assign(slots[j], { v: 1, p, l }); }
  const dip = Array.from({ length: len }, (_, b) => Math.min(1.15, le[from + b] / hi)), sec = 240 / bpm, ps = sung.map((n) => n[2]).sort((a, b) => a - b), rank = (p) => { let i = 0; while (i < ps.length && ps[i] < p) i++; return i / Math.max(1, ps.length); };
  const LV = [ // d: 초마다 단추 수, las: 여덟 마디 가운데 레이저가 나오는 마디, both: 두 레이저를 함께, slam: 직각으로 꺾기, hold: FX 길게 누르는 마디
    { d: 1.1, ok: (i) => i % 4 === 0, gap: 0.4, w: [0.5, 0], las: [7], both: [], slam: 0, hold: [], fx: 1 }, { d: 2.1, ok: (i) => i % 2 === 0, gap: 0.2, w: [0.4, 0.22], las: [3, 7], both: [], slam: 1, hold: [5], fx: 1 },
    { d: 3.6, ok: (i) => i % 2 === 0 || i % 4 === 3, gap: 0.12, w: [0.28, 0.2], las: [2, 3, 6, 7], both: [7], slam: 2, hold: [1, 5], fx: 2 }, { d: 5.2, ok: () => true, gap: 0.09, w: [0.2, 0.14], las: [1, 3, 5, 6, 7], both: [3, 7], slam: 3, hold: [0, 4], fx: 3 }];
  const beat = 60 / bpm, step = beat / 2, ms = (t) => Math.round(t * 1000), ticks = (l) => Math.max(1, Math.floor((l - step * 0.25) / step)); // 길게 누르기·레이저는 8분음표마다 한 번씩 판정한다
  const n = LV.map((L, lv) => {
    const bt = [], fx = [], las = [], busy = [0, 0, 0, 0, 0, 0]; let last = -1, lt = -9, turn = 0, side = 0, fs = 0, held = [-9, -9]; // busy: 줄마다 언제까지 눌려 있나, held: 레이저를 돌리는 손이 언제까지 바쁜가
    for (let b = 0; b < len; b++) {
      const B = slots.slice(b * 16, b * 16 + 16), r = b % 8, end = b === len - 1, t0 = B[0].t, t1 = bars[from + b + 1], laser = L.las.includes(r) && !end && dip[b] > 0.35, both = laser && L.both.includes(r) && dip[b] > 0.75, on = [false, false];
      if (laser) {
        const go = [side]; if (both) go.push(1 - side); for (const s of go) {
          // 노래가 있으면 음이 오르내리는 대로, 없으면 두 박마다 좌우로. 왼쪽 노브는 왼쪽 끝에서, 오른쪽 노브는 오른쪽 끝에서 시작한다
          const home = s, a = both ? 8 : 0, z = 14, P = [[a, home]], v = B.filter((c) => c.v && c.i > a + 1 && c.i < z && c.i % 2 === 0); let x = home;
          if (v.length > 1 && !both && lv > 0) { const lo = Math.min(...v.map((c) => c.p)), hi = Math.max(...v.map((c) => c.p)); let li = a; for (const c of v) { if (c.i - li < (lv > 2 ? 2 : 4)) continue; let q = hi > lo ? Math.round((c.p - lo) / (hi - lo) * 4) / 4 : 1 - x; if (Math.abs(q - x) < 0.25) q = x > 0.5 ? x - 0.5 : x + 0.5; P.push([c.i, q]); x = q; li = c.i; } if (z - li >= 4) P.push([z, x > 0.5 ? 0 : 1]); }
          else for (let i = a + (lv > 2 && !both ? 4 : lv ? 6 : 14) - (both ? 2 : 0); i <= z; i += lv > 2 ? 4 : lv ? 4 : 99) { x = x > 0.5 ? 0 : 1; P.push([i, x]); }
          if (P.length < 2) P.push([z, 1 - home]); const T = (i) => (i >= 16 ? t1 : B[i].t), p = [[ms(T(P[0][0])), P[0][1]]]; let sl = 0;
          for (let q = 1; q < P.length; q++) { const c = B[P[q][0]], d = Math.abs(P[q][1] - P[q - 1][1]); if (sl < L.slam && d >= 0.5 && (c.i % 8 === 4 || (lv > 1 && c.i % 4 === 0)) && c.k + c.h > 0.9) { p.push([ms(c.t), P[q - 1][1]]); sl++; } p.push([ms(T(P[q][0])), P[q][1]]); }
          const cut = p.filter((e, q) => q && e[0] === p[q - 1][0]).map((e) => e[0]), k = []; for (let t = p[0][0] + step * 1000; t < p[p.length - 1][0] + 1; t += step * 1000) if (cut.every((c) => Math.abs(c - t) > 70)) k.push(Math.round(t)); las.push([s, p, k]); on[s] = true; held[s] = T(P[P.length - 1][0]) + 0.12;
        } side = 1 - side;
      }
      const free = (s, t) => t > held[s] && !(on[s] && t > (both ? B[8].t - 0.3 : t0 - 0.3)), next = L.las.includes((b + 1) % 8) && !end ? t1 - beat * 0.9 : 1e9;
      // FX: 길게 누르면 노래에 효과가 걸린다. 짧은 FX 는 마디 첫 박의 큰 북
      if (L.hold.includes(r) && !laser && dip[b] > 0.6) { const l = (B[lv > 2 ? 12 : 8].t - t0), s = fs; fs = 1 - fs; fx.push([ms(t0), s, ms(l), ticks(l)]); busy[4 + s] = t0 + l + 0.12; }
      else for (const i of lv > 2 ? [0, 8, 14] : lv > 1 ? [0, 8] : [0]) { const c = B[i], s = fs; if (c.k > 0.62 && dip[b] > 0.45 && (b + i / 8) % (4 - L.fx) < 1 && free(s, c.t) && fx.filter((f) => f[0] > ms(t0) - 1).length < L.fx) { fx.push([ms(c.t), s, 0, 0]); busy[4 + s] = c.t + 0.1; fs = 1 - fs; } }
      const q = B.filter((c) => L.ok(c.i)).map((c) => ({ c, s: 0.5 * c.k + 0.45 * c.m + 0.25 * c.h + (c.v ? 0.5 : 0) + (c.i % 4 === 0 ? L.w[0] : c.i % 2 === 0 ? L.w[1] : 0) })).sort((x, y) => y.s - x.s || x.c.i - y.c.i);
      const want = Math.round(L.d * sec * (0.35 + 0.72 * dip[b]) * (both ? 0.4 : laser ? 0.45 : 1)), pick = []; for (const { c, s } of q) { if (pick.length >= want || s < 0.42) break; if (pick.every((g) => Math.abs(g.t - c.t) >= L.gap * (laser ? 1.8 : 1))) pick.push(c); }
      for (const c of pick.sort((x, y) => x.t - y.t)) {
        const g = c.t - lt, w = c.v ? Math.min(3, Math.floor(rank(c.p) * 4)) : c.k >= c.h ? [0, 3, 1, 2][turn++ % 4] : [2, 1, 3, 0][turn++ % 4], long = busy.slice(0, 4).some((e) => e > c.t + 0.02); if (lv < 2 && long) continue;
        const hand = (l) => (last >= 0 && g < 0.24 && (l < 2) === (last < 2) ? 1.6 : 0) + (busy[4 + (l > 1)] > c.t + 0.02 ? 3 : 0), cand = [0, 1, 2, 3].filter((l) => busy[l] <= c.t + 0.02 && free(+(l > 1), c.t) && !(l === last && g < (lv > 1 ? 0.22 : 0.33))).sort((x, y) => Math.abs(x - w) + hand(x) - Math.abs(y - w) - hand(y) || x - y); if (!cand.length) continue;
        const l = cand[0]; if (lv < 2 && fx.some((f) => f[2] === 0 && Math.abs(f[0] - ms(c.t)) < 5) && lv === 0) continue; let h = 0; if (c.v && c.l > beat * 0.95 && !laser) { let e = slots.indexOf(c); const z = Math.min(next, c.t + Math.min(c.l, 240 / bpm)); while (e + 1 < slots.length && slots[e + 1].t <= z + 0.04) e++; while (slots[e].i % 2) e--; h = slots[e].t - c.t; if (h < beat * 0.9) h = 0; }
        bt.push([ms(c.t), l, ms(h), h ? ticks(h) : 0]); busy[l] = c.t + (h ? h + 0.08 : 0); last = l; lt = c.t;
        if (lv && !h && !laser && !long && c.i % (lv > 2 ? 4 : lv > 1 ? 8 : 16) === 0 && c.k > 0.75 && c.m > 0.5 && dip[b] > 0.75) { const o = 3 - l; if (busy[o] <= c.t && free(+(o > 1), c.t)) bt.push([ms(c.t), o, 0, 0]); }
      }
    }
    const sum = (a) => a.reduce((s, c) => s + (c[2] ? c[3] : 1), 0), slams = las.reduce((s, [, p]) => s + p.filter((e, q) => q && e[0] === p[q - 1][0]).length, 0); return { b: bt, f: fx, l: las, c: sum(bt) + sum(fx) + las.reduce((s, c) => s + c[2].length, 0) + slams };
  });
  return { bpm: Math.round(bpm * 10) / 10, at: +(bars[from] - 0.02).toFixed(3), end: +bars[to].toFixed(3), fix: +(fix * 1000).toFixed(1), n };
}
// 난이도 숫자(1~20): 가장 바쁜 10초의 단추와 레이저로
const level = (n) => { const T = [...n.b, ...n.f].map((c) => [c[0], 1]).concat(n.l.flatMap(([, p]) => p.slice(1).map((c) => [c[0], 1.4]))).sort((a, b) => a[0] - b[0]); let m = 0, w = 0; for (let i = 0, j = 0; i < T.length; i++) { w += T[i][1]; while (T[i][0] - T[j][0] > 10000) w -= T[j++][1]; m = Math.max(m, w); } return Math.max(1, Math.min(20, Math.round((m / 10) ** 0.95 * 3))); };

if (process.argv[1]?.endsWith("charts.mjs")) {
  const list = read("playlist.json", { tracks: [] }).tracks, beats = read("beats.json", {}), sheet = read("genres.json", {}), all = {}, only = process.argv[2]; fs.mkdirSync("rhythm", { recursive: true });
  let part = null; if (only?.includes("/")) part = only.split("/").map(Number); // 2/4: 넷으로 나눈 것 가운데 둘째만
  for (const [no, t] of list.entries()) {
    const k = id(t.src), f = `rhythm/${k}.json`, bpm = sheet[k]?.[1]; if (t.locked || !fs.existsSync(t.src) || !bpm || (part && no % part[1] !== part[0] % part[1])) continue; let o = read(f, null);
    if (!o || o.v !== t.v || o.r !== RULE) try {
      const r = execFileSync("ffmpeg", ["-v", "error", "-i", t.src, "-ac", "1", "-ar", String(SR), "-f", "f32le", "-"], { maxBuffer: 1 << 30 }), x = new Float32Array(r.buffer.slice(r.byteOffset, r.byteOffset + r.length)), m = read(`mr/${k}.json`, {}); let bars = [];
      if (beats[k] && sheet[k][4] === t.v) { let s = 0; for (const d of beats[k]) bars.push((s += d) / 1000); } else if (m.g) { let s = 0; m.g.slice(1).forEach((d, i) => { s += d; if (i % 4 === m.g[0] % 4) bars.push(s / 1000); }); } else continue; // 박자를 모르는 곡은 반주가 만들어진 다음 배포 때 만든다
      bars = bars.filter((s) => s < x.length / SR - 0.5); o = { v: t.v, r: RULE, ...make(x, bars, bpm, m.n || []) }; fs.writeFileSync(f, JSON.stringify(o)); console.log(t.title, "맞춤", o.fix, "ms", o.at, "~", o.end, o.n.map((n) => `${level(n)}: ${n.b.length}+${n.f.length}+${n.l.length}=${n.c}`).join(" "));
    } catch (e) { console.warn(t.title, String(e).slice(0, 300)); continue; }
    all[k] = [`${o.v}-${o.r}`, o.bpm, Math.round(o.end - o.at), o.n.map((n) => [level(n), n.c])];
  }
  if (!part) fs.writeFileSync("rhythm/list.json", "{\n" + Object.entries(all).map(([k, v]) => ` ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(",\n") + "\n}\n");
}
