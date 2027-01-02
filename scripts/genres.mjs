// 새로 올라온 곡·바뀐 곡의 장르와 빠르기를 소리로 재어 genres.json 에 채운다 (배포할 때마다, 없는 곡만). 분석은 dj.js 의 것을 그대로 쓴다
// genres.json: { 곡 번호: [장르, 빠르기, 으뜸음, 크기 맞춤, 파일 판] } — 사람이 고친 장르는 그대로 두고, 음원이 바뀐 곡은 장르만 남기고 다시 잰다
import fs from "fs"; import { execFileSync } from "child_process";
const src = fs.readFileSync("dj.js", "utf8"), a = src.indexOf("  function analyse("), e = src.indexOf("\n  }", src.indexOf("return { key: got[0].k")) + 4;
const { analyse, thin, harmony } = new Function(src.slice(a, e) + "; return { analyse, thin, harmony }")();
const list = JSON.parse(fs.readFileSync("playlist.json", "utf8")).tracks, sheet = JSON.parse(fs.readFileSync("genres.json", "utf8"));
const id = (s) => { let h = 0x811c9dc5; for (const c of new TextEncoder().encode(s)) { h ^= c; h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16); };
for (const t of list) {
  const k = id(t.src), old = sheet[k]; if (t.locked || !fs.existsSync(t.src) || (old && old[4] === t.v)) continue;
  try {
    const r = execFileSync("ffmpeg", ["-v", "error", "-i", t.src, "-ac", "2", "-ar", "48000", "-f", "f32le", "-"], { maxBuffer: 1 << 30 }), q = new Float32Array(r.buffer.slice(r.byteOffset, r.byteOffset + r.length)), n = q.length >> 1, L = new Float32Array(n), R = new Float32Array(n); let sq = 0;
    for (let i = 0; i < n; i++) { L[i] = q[2 * i]; R[i] = q[2 * i + 1]; sq += L[i] * L[i]; }
    const o = analyse(L, R, 48000), th = thin(L, R, 48000), h = harmony(th.x, th.fs, o.bpm, o.b0), w = o.wave, T = o.fps * 60 / o.bpm, N = w.length / 3; let hi = 0, c = 0;
    for (let x = o.b0 * o.fps + T / 2 + Math.ceil(N * 0.3 / T) * T; x < N * 0.8; x += T, c++) { let m = 0; for (let j = -3; j <= 4; j++) { const p = Math.round(x) + j; if (p > 1 && p < N) m = Math.max(m, w[p * 3 + 2] - w[(p - 2) * 3 + 2]); } hi += m; }
    const ly = t.lrc && fs.existsSync(t.lrc) ? fs.readFileSync(t.lrc, "utf8").split("\n").map((l) => /\[(\d+):(\d+\.?\d*)\](.*)/.exec(l)).filter(Boolean).map((m) => [m[1] * 60 + +m[2], m[3].replace(/<[^>]*>|\[.*?\]|\(.*?\)|\s/g, "").replace(/[A-Za-z]{3}/g, "a").length]) : [];
    const sp = ly.map(([s, z], j) => [z, (ly[j + 1]?.[0] || 0) - s]).filter(([z, d]) => z > 3 && d > 0.6 && d < 9).map(([z, d]) => z / d).sort((x, y) => x - y), fast = sp[Math.floor(sp.length * 0.85)] || 0, off = hi / Math.max(1, c);
    sheet[k] = [old?.[0] || (fast >= 4.7 ? "힙합" : off >= 55 ? "댄스" : off < 28 ? "발라드" : "팝"), Math.round(o.bpm * 10) / 10, h.key, Math.round(Math.min(1.25, Math.max(0.78, (0.136 / Math.sqrt(sq / n)) ** 0.7)) * 100) / 100, t.v]; console.log(t.title, sheet[k].join(" "));
  } catch (err) { console.warn(t.title, String(err).slice(0, 200)); }
}
fs.writeFileSync("genres.json", "{\n" + Object.entries(sheet).map(([k, v]) => ` ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(",\n") + "\n}\n");
