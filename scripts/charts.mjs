// 리듬게임(rhythm.html)의 노트를 곡마다 만든다 → rhythm/<곡 id>.json, 목록은 rhythm/list.json (배포할 때마다, 없는 곡·바뀐 곡만)
// 마디 지도(beats.json)의 16분 칸마다 북·반주가 얼마나 세게 울리는지와 노래 가락(mr/<id>.json)을 재어, 센 칸부터 노트로 고른다. 무작위가 없어 언제나 같은 노트가 나온다
// { v: 음원 판, r: 규칙 판, bpm, at: 시작(초), end: 끝(초), n: [쉬움, 보통, 어려움] } — 노트는 [ms, 줄 0~3, 길게 누르는 길이 ms(0 = 짧게)]
import fs from "fs"; import { execFileSync } from "child_process";
const RULE = 1, SR = 22050, HOP = 128, WIN = 1024, FPS = SR / HOP, LONG = 105; // LONG: 한 판 길이(초)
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
  const LV = [{ d: 1.25, ok: (i) => i % 4 === 0 || (i % 8 === 6), gap: 0.36, w: [0.5, 0.25] }, { d: 2.5, ok: (i) => i % 2 === 0, gap: 0.17, w: [0.35, 0.22] }, { d: 4.3, ok: () => true, gap: 0.095, w: [0.22, 0.14] }];
  const n = LV.map((L, lv) => {
    const pick = []; for (let b = 0; b < len; b++) {
      const q = slots.slice(b * 16, b * 16 + 16).filter((c) => L.ok(c.i)).map((c) => ({ c, s: 0.5 * c.k + 0.45 * c.m + 0.25 * c.h + (c.v ? 0.55 : 0) + (c.i % 4 === 0 ? L.w[0] : c.i % 2 === 0 ? L.w[1] : 0) })).sort((x, y) => y.s - x.s || x.c.i - y.c.i);
      const want = Math.round(L.d * sec * (0.35 + 0.72 * dip[b])), got = []; for (const { c, s } of q) { if (got.length >= want || s < 0.42) break; if (got.every((g) => Math.abs(g.t - c.t) >= L.gap)) got.push(c); } pick.push(...got.sort((x, y) => x.t - y.t));
    }
    // 줄 정하기: 노래면 음이 높을수록 오른쪽, 북이면 왼쪽·오른쪽 번갈아. 빠르게 이어질 때는 같은 줄을 피하고 손을 번갈아 쓴다
    const res = []; let last = -1, lt = -9, prev = -1, turn = 0; const busy = [0, 0, 0, 0];
    pick.forEach((c, j) => {
      const g = c.t - lt; let w = c.v ? Math.min(3, Math.floor(rank(c.p) * 4)) : c.k >= c.h ? [0, 3, 1, 2][turn++ % 4] : [2, 1, 3, 0][turn++ % 4];
      const okay = (l) => busy[l] <= c.t + 0.02 && !(l === last && g < (lv === 2 ? 0.26 : 0.33)) && !(lv < 2 && busy.some((e) => e > c.t + 0.02)); if (lv < 2 && busy.some((e) => e > c.t + 0.02)) return;
      const hand = (l) => (last >= 0 && g < 0.24 && (l < 2) === (last < 2) ? 1 : 0) + (l === prev ? 0.4 : 0), held = busy.findIndex((e) => e > c.t + 0.02), cand = [0, 1, 2, 3].filter(okay).filter((l) => held < 0 || (l < 2) !== (held < 2)).sort((x, y) => Math.abs(x - w) + hand(x) * 1.6 - Math.abs(y - w) - hand(y) * 1.6 || x - y); if (!cand.length) return; w = cand[0];
      let hold = 0; if (c.v && c.l > 60 / bpm * 0.95) { let e = slots.indexOf(c); const end = c.t + Math.min(c.l, 240 / bpm); while (e + 1 < slots.length && slots[e + 1].t <= end + 0.04) e++; while (slots[e].i % 2) e--; hold = slots[e].t - c.t; if (hold < 60 / bpm * 0.9) hold = 0; }
      const ms = Math.round(c.t * 1000); res.push([ms, w, Math.round(hold * 1000)]); if (hold) busy[w] = c.t + hold + 0.08; prev = last; last = w; lt = c.t;
      // 어려움: 마디 첫 박의 센 소리는 두 개를 한꺼번에
      if (lv && !hold && held < 0 && c.i % (lv === 2 ? 8 : 16) === 0 && c.k > 0.75 && c.m > 0.55 && dip[c.b] > (lv === 2 ? 0.7 : 0.85) && g > 0.15) { const o = 3 - w; if (busy[o] <= c.t) { res.push([ms, o, 0]); } }
    });
    return res;
  });
  return { bpm: Math.round(bpm * 10) / 10, at: +(bars[from] - 0.02).toFixed(3), end: +bars[to].toFixed(3), fix: +(fix * 1000).toFixed(1), n };
}
// 난이도 숫자(1~15): 가장 바쁜 10초의 노트 수로
const level = (n) => { let m = 0; for (let i = 0, j = 0; i < n.length; i++) { while (n[i][0] - n[j][0] > 10000) j++; m = Math.max(m, i - j + 1); } return Math.max(1, Math.min(15, Math.round((m / 10) ** 1.1 * 2.1))); };

if (process.argv[1]?.endsWith("charts.mjs")) {
  const list = read("playlist.json", { tracks: [] }).tracks, beats = read("beats.json", {}), sheet = read("genres.json", {}), all = {}, only = process.argv[2]; fs.mkdirSync("rhythm", { recursive: true });
  let part = null; if (only?.includes("/")) part = only.split("/").map(Number); // 2/4: 넷으로 나눈 것 가운데 둘째만
  for (const [no, t] of list.entries()) {
    const k = id(t.src), f = `rhythm/${k}.json`, bpm = sheet[k]?.[1]; if (t.locked || !fs.existsSync(t.src) || !bpm || (part && no % part[1] !== part[0] % part[1])) continue; let o = read(f, null);
    if (!o || o.v !== t.v || o.r !== RULE) try {
      const r = execFileSync("ffmpeg", ["-v", "error", "-i", t.src, "-ac", "1", "-ar", String(SR), "-f", "f32le", "-"], { maxBuffer: 1 << 30 }), x = new Float32Array(r.buffer.slice(r.byteOffset, r.byteOffset + r.length)), m = read(`mr/${k}.json`, {}); let bars = [];
      if (beats[k] && sheet[k][4] === t.v) { let s = 0; for (const d of beats[k]) bars.push((s += d) / 1000); } else if (m.g) { let s = 0; m.g.slice(1).forEach((d, i) => { s += d; if (i % 4 === m.g[0] % 4) bars.push(s / 1000); }); } else continue; // 박자를 모르는 곡은 반주가 만들어진 다음 배포 때 만든다
      bars = bars.filter((s) => s < x.length / SR - 0.5); o = { v: t.v, r: RULE, ...make(x, bars, bpm, m.n || []) }; fs.writeFileSync(f, JSON.stringify(o)); console.log(t.title, "맞춤", o.fix, "ms", o.at, "~", o.end, o.n.map((n) => `${n.length}(${level(n)})`).join(" "));
    } catch (e) { console.warn(t.title, String(e).slice(0, 300)); continue; }
    all[k] = [`${o.v}-${o.r}`, o.bpm, Math.round(o.end - o.at), o.n.map((n) => [level(n), n.reduce((s, c) => s + (c[2] ? 2 : 1), 0)])];
  }
  if (!part) fs.writeFileSync("rhythm/list.json", "{\n" + Object.entries(all).map(([k, v]) => ` ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(",\n") + "\n}\n");
}
