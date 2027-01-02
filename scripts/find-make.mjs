// 바니 숨바꼭질 문제 만들기 → arcade/find/puzzles.json { s: 단계 100개, d: 오늘의 문제 366개 }. node scripts/find-make.mjs (같은 씨앗이라 늘 같은 문제가 나온다)
import fs from "fs"; import os from "os"; import { Worker, isMainThread, parentPort, workerData } from "worker_threads"; import { count, solve, pack } from "../arcade/find/rules.js";
// 크기와 어려움(solve 의 hard) 바라는 값. 열 번째마다 한 단계 더 어렵게
const PLAN = (i) => { const n = i <= 5 ? 5 : i <= 20 ? 6 : i <= 40 ? 7 : i <= 65 ? 8 : i <= 88 ? 9 : 10, from = [0, 1, 6, 21, 41, 66, 89], k = n - 4, t = (i - from[k]) / ((from[k + 1] || 101) - from[k]), lo = [0, 0, 1, 2, 4, 6, 8][k], hi = [0, 2, 6, 11, 16, 22, 28][k]; return { n, want: Math.round(lo + (hi - lo) * t + (i % 10 ? 0 : 3)) }; };
const rng = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
function make(n, rnd) {
  const mix = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = (rnd() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  let a; do { a = mix([...Array(n).keys()]); } while (a.some((x, y) => y && Math.abs(x - a[y - 1]) < 2)); const r = new Array(n * n).fill(-1), near = (i) => [i % n && i - 1, i % n < n - 1 && i + 1, i >= n && i - n, i < n * n - n && i + n].filter((v) => v !== false && v !== 0 || (v === 0 && (i === 1 || i === n)));
  a.forEach((x, y) => { r[y * n + x] = y; }); const w = a.map(() => 0.25 + rnd() * rnd() * 2.5); let left = n * n - n; while (left) { const e = []; for (let i = 0; i < n * n; i++) if (r[i] < 0) for (const k of near(i)) if (r[k] >= 0) e.push([i, r[k], w[r[k]]]); let t = rnd() * e.reduce((s, q) => s + q[2], 0); const q = e.find((q) => (t -= q[2]) <= 0) || e[0]; r[q[0]] = q[1]; left--; }
  // 답이 하나가 될 때까지 경계를 조금씩 옮긴다
  const whole = (v) => { const c = []; for (let i = 0; i < n * n; i++) if (r[i] === v) c.push(i); const s = new Set([c[0]]), l = [c[0]]; while (l.length) for (const k of near(l.pop())) if (r[k] === v && !s.has(k)) { s.add(k); l.push(k); } return s.size === c.length; };
  let c = count(n, r, 60); for (let k = 0; k < 260 && c > 1; k++) { const i = (rnd() * n * n) | 0, y = (i / n) | 0; if (a[y] === i % n) continue; const o = near(i).filter((q) => r[q] !== r[i]); if (!o.length) continue; const was = r[i]; r[i] = r[o[(rnd() * o.length) | 0]]; if (!whole(was)) { r[i] = was; continue; } const z = count(n, r, 60); if (z > c) r[i] = was; else c = z; }
  return c === 1 ? { n, r, a } : null;
}
function find({ n, want, seed }) { const rnd = rng(seed), t = Date.now(); let best = null; for (let k = 0; k < 4000; k++) { const q = make(n, rnd); if (!q) continue; const s = solve(n, q.r); if (!s) continue; const far = Math.abs(s.hard - want); if (!best || far < best.far) best = { far, s, q }; if (!best.far || k > (n > 8 ? 220 : 500)) break; } return { p: pack(best.q), lv: best.s.lv, hard: best.s.hard }; }
if (!isMainThread) { for (const j of workerData) parentPort.postMessage({ k: j.k, ...find(j) }); } else {
  const jobs = []; for (let i = 1; i <= 100; i++) jobs.push({ k: "s" + (i - 1), ...PLAN(i), seed: 1000 + i }); for (let i = 0; i < 366; i++) jobs.push({ k: "d" + i, n: 8, want: 6 + (i % 7), seed: 50000 + i }); jobs.sort((a, b) => b.n - a.n);
  const W = Math.max(1, Math.min(6, os.cpus().length - 2)), out = { s: [], d: [] }, hard = []; await Promise.all(Array.from({ length: W }, (_, w) => new Promise((ok, no) => { const t = new Worker(new URL(import.meta.url), { workerData: jobs.filter((_, i) => i % W === w) }); t.on("message", (m) => { out[m.k[0]][+m.k.slice(1)] = m.p; if (m.k[0] === "s") hard[+m.k.slice(1)] = m.hard; }); t.on("error", no); t.on("exit", ok); })));
  fs.writeFileSync(new URL("../arcade/find/puzzles.json", import.meta.url), JSON.stringify(out)); console.log("단계 어려움", hard.join(" ")); console.log("서로 다른 문제", new Set([...out.s, ...out.d]).size, "/ 466");
}
