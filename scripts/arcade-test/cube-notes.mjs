// 바니 큐브 노트 검사: 모든 곡 × 난이도 셋이 손으로 칠 수 있는 노트인지. node scripts/arcade-test/cube-notes.mjs
import fs from "fs"; import { make, level } from "../../arcade/cube/notes.js";
const list = JSON.parse(fs.readFileSync("rhythm/list.json", "utf8")); let bad = 0; const lvs = [{}, {}, {}];
for (let lv = 0; lv < 3; lv++) { const R = []; for (const id in list) { const c = JSON.parse(fs.readFileSync(`rhythm/${id}.json`, "utf8")), n = make(c, lv), seen = Array(16).fill(-9), end = Array(16).fill(-9), use = Array(16).fill(0), ch = {}; let same = 9, two = 0, big = 0, L = 0;
  if (JSON.stringify(n) !== JSON.stringify(make(c, lv))) bad++, console.log(id, "늘 같지 않음");
  for (const q of n) { if (q.t < end[q.c] - 1e-6) bad++, console.log(id, lv, "누르고 있는 칸에 노트"); same = Math.min(same, q.t - seen[q.c]); seen[q.c] = q.t; if (q.e) { end[q.c] = q.e; L++; } use[q.c]++; ch[q.g] = (ch[q.g] || 0) + 1; big = Math.max(big, q.k); }
  const g = [...new Set(n.map((q) => q.g))].map((g) => n.filter((q) => q.g === g)); for (let i = 1; i < g.length; i++) if (g[i][0].t - g[i - 1][0].t < 0.17 && g[i].length === 1 && g[i - 1].length === 1 && (g[i][0].c & 3) >> 1 === (g[i - 1][0].c & 3) >> 1) two++;
  if (same < 0.23) bad++, console.log(id, lv, "같은 칸이 너무 빨리", same); if (Object.values(ch).some((v, i) => v > 6)) bad++; lvs[lv][level(list[id], lv)] = (lvs[lv][level(list[id], lv)] || 0) + 1; R.push([n.length, n.length / (c.end - c.at), same, Math.min(...use) / Math.max(...use), two, big, L]); }
  const mid = (k) => R.map((r) => r[k]).sort((a, b) => a - b); const f = (k) => { const a = mid(k); return [a[0], a[a.length >> 1], a[a.length - 1]].map((v) => +v.toFixed(2)).join("/"); }; console.log(["BASIC", "ADVANCED", "EXTREME"][lv], "노트", f(0), "초당", f(1), "같은칸최소", f(2), "칸고르기", f(3), "빠른같은손", f(4), "가장큰동시", f(5), "롱", f(6), "레벨", JSON.stringify(lvs[lv])); }
console.log(bad ? `실패 ${bad}` : "노트 검사 모두 통과"); process.exit(bad ? 1 : 0);
