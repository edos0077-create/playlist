// 리듬게임(rhythm.html) 순위표. KV "rank:<곡 id>:<난이도>" = { v: 노트 판, r: [[사람, 별명, 점수, 최고 콤보, 때, 자동], ...] } 점수 높은 순 100명, 한 사람은 가장 좋은 기록 하나(바니 비트에서 자동을 켠 기록은 따로 하나 더. 자동 = 휠 1 + FX 2. 4버튼 자동을 켠 판은 받지 않는다)
// 점수는 서버가 판정 수로 다시 셈하고, 시작할 때 받은 서명한 표로 정말 한 판 길이만큼 지났는지 본다. 음원이나 노트가 바뀐 곡은 처음부터
// 바니 오락실(arcade.html)의 게임도 함께 맡는다: g = "tap"(리듬 히어로)·"drum"(둥둥)·"run"(달리기)·"dance"(댄스)·"copy"(따라 하기), KV "rank:<게임>:<곡 id>:<난이도>". 판정 수는 게임과 같은 규칙(arcade/notes.js)으로 서버가 다시 세어 맞춰 본다
import { make, tally, RULE, TALE } from "../arcade/notes.js";
import { replay, RANK } from "../arcade/block/rules.js"; // 바니 블록: g = "block", 놀이 "time"·"free". KV "rank:block:<놀이>" = { v, r }. 놓은 차례를 서버가 그대로 다시 두어 점수를 셈한다
import { member, ownerOf } from "./play.js"; // 게임 룸 계정: 로그인한 사람은 계정의 닉네임으로, 남의 닉네임은 쓸 수 없다
const GAME = ["tap", "drum", "run", "dance", "copy"], ver = (t) => `${t[0]}-${RULE}`, chart = async (request, env, s) => { const u = new URL(`/rhythm/${s}.json`, request.url), r = await (env.ASSETS ? env.ASSETS.fetch(u) : fetch(u)); return r.json(); };
const enc = new TextEncoder(), hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
const json = (d, status = 200) => new Response(JSON.stringify(d), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff" } });
const key = (env, use) => crypto.subtle.importKey("raw", enc.encode(`rhythm|${env.ADMIN_PASSWORD}|${env.GITHUB_TOKEN}`), { name: "HMAC", hash: "SHA-256" }, false, [use]);
const BAD = /시발|씨발|씨빨|ㅅㅂ|ㅆㅂ|병신|ㅂㅅ|개새|새끼|좆|존나|보지|자지|섹스|니미|느금|fuck|shit|bitch|sex|운영자|관리자|admin/i;
export const total = ([s, c, n, e]) => Math.round((10000000 * (s + c + n / 2)) / (s + c + n + e)); // S-CRITICAL · CRITICAL · NEAR · ERROR
const song = async (request, env, s) => { const u = new URL("/rhythm/list.json", request.url), r = await (env.ASSETS ? env.ASSETS.fetch(u) : fetch(u)); return (await r.json())[s]; };
const ready = (env) => env.BUNNY_KV && env.ADMIN_PASSWORD && env.GITHUB_TOKEN;
const show = (r, u, row) => { const i = row ? r.indexOf(row) : u ? r.findIndex((x) => x[0] === u) : -1; return { top: r.slice(0, 50).map((x) => (x[5] ? [...x.slice(1, 4), x[5]] : x.slice(1, 4))), me: i < 0 ? 0 : i + 1, n: r.length }; };
const who = async (u) => (/^[0-9a-f-]{16,40}$/.test(u || "") ? hex(await crypto.subtle.digest("SHA-256", enc.encode("rhythm:" + u))).slice(0, 16) : "");

const MODE = /^(time|free)$/;
// 이름과 잠깐의 간격: 모든 게임이 함께 쓴다. 안 되면 { no: 답 }
async function named(b, acc, env) { const name = String((acc ? acc.nick : b.name) || "").normalize("NFC").replace(/[^\p{L}\p{N} _\-.!?♡♥★☆]/gu, "").replace(/\s+/g, " ").trim(); if ([...name].length < 1 || [...name].length > 10) return { no: json({ error: "별명은 1~10자로 적어 주세요" }, 400) }; if (BAD.test(name.replace(/[\s_\-.!?]/g, ""))) return { no: json({ error: "다른 별명을 적어 주세요" }, 400) }; if (!acc && (await ownerOf(env.BUNNY_KV, name))) return { no: json({ error: "주인이 있는 닉네임이에요. 로그인하거나 다른 별명을 적어 주세요" }, 409) }; return { name }; }
async function hurry(u, request) { const lock = new Request(new URL(`/rank?lock=${u}`, request.url)); if (!globalThis.caches?.default) return null; if (await caches.default.match(lock)) return json({ error: "조금 뒤에 다시 눌러 주세요" }, 429); await caches.default.put(lock, new Response("1", { headers: { "cache-control": "max-age=4" } })); return null; }
async function block(b, request, env) {
  if (b.a === "start") { if (!MODE.test(b.m || "")) return json({ error: "잘못된 요청" }, 400); const body = `block.${b.m}.${RANK}.${hex(crypto.getRandomValues(new Uint8Array(6)))}.${Date.now()}`; return json({ k: `${body}.${hex(await crypto.subtle.sign("HMAC", await key(env, "sign"), enc.encode(body)))}` }); }
  const no = () => json({ error: "기록을 확인하지 못했어요" }, 400), m = /^(block\.(time|free)\.(\d+)\.[0-9a-f]{12}\.(\d+))\.([0-9a-f]{64})$/.exec(b.k || ""); if (!m || !(await crypto.subtle.verify("HMAC", await key(env, "verify"), Uint8Array.from(m[5].match(/../g), (x) => parseInt(x, 16)), enc.encode(m[1])))) return no();
  const acc = b.t ? await member(env.BUNNY_KV, b.t) : null, u = await who(acc ? acc.u : ""); if (!acc || !u) return json({ error: "로그인을 확인하지 못했어요. 잠시 뒤 다시 하거나 새로 로그인해 주세요" }, 401); if (+m[3] !== RANK) return json({ error: "그사이 게임이 바뀌어서 기록을 올릴 수 없어요" }, 409);
  const R = typeof b.log === "string" ? replay(m[2], b.k, b.log) : null, age = (Date.now() - m[4]) / 1000; if (!R || !R.pts || age < R.mv * 0.3 || age > 60 * 86400) return no(); const q = await named(b, acc, env); if (q.no) return q.no; const w = await hurry(u, request); if (w) return w;
  const k = `rank:block:${m[2]}`, old = await env.BUNNY_KV.get(k, "json"), r = old?.r || [], i = r.findIndex((x) => x[0] === u), score = R.pts; if (i >= 0 && r[i][2] >= score && r[i][1] === q.name) return json({ ...show(r, u, r[i]), score, kept: r[i][2] });
  const row = i >= 0 && r[i][2] >= score ? [u, q.name, ...r[i].slice(2)] : [u, q.name, score, R.lines, Date.now()]; if (i >= 0) r.splice(i, 1); r.push(row); r.sort((a, c) => c[2] - a[2] || a[4] - c[4]); r.length = Math.min(100, r.length); if (r.includes(row)) await env.BUNNY_KV.put(k, JSON.stringify({ v: RANK, r })); return json({ ...show(r, u, row), score, ...(row[2] > score ? { kept: row[2] } : {}) });
}

export async function onRequestGet({ request, env }) {
  const q = new URL(request.url).searchParams, s = q.get("s") || "", d = +q.get("d"); if (!ready(env)) return json({ off: 1, top: [] });
  if (q.get("g") === "block") { const m = q.get("m") || ""; if (!MODE.test(m)) return json({ error: "잘못된 요청" }, 400); return json(show((await env.BUNNY_KV.get(`rank:block:${m}`, "json"))?.r || [], await who(q.get("u")))); }
  if (!/^[0-9a-f]{1,8}$/.test(s) || ![0, 1, 2, 3].includes(d)) return json({ error: "잘못된 요청" }, 400);
  const g = q.get("g"); if (g) { if (!GAME.includes(g)) return json({ error: "잘못된 요청" }, 400); const [t, b] = await Promise.all([song(request, env, s), env.BUNNY_KV.get(`rank:${g}:${s}:${d}`, "json")]); return json(show(t && b && b.v === ver(t) ? b.r : [], await who(q.get("u")))); }
  const [t, b] = await Promise.all([song(request, env, s), env.BUNNY_KV.get(`rank:${s}:${d}`, "json")]); return json(show(t && b && b.v === t[0] ? b.r : [], await who(q.get("u"))));
}

export async function onRequestPost({ request, env }) {
  if (!ready(env)) return json({ off: 1 }); if (new URL(request.headers.get("origin") || "http://x").host !== new URL(request.url).host) return json({ error: "잘못된 요청" }, 403);
  let b; try { const t = await request.text(); if (t.length > 50000) throw 0; b = JSON.parse(t); if (t.length > 2000 && b.g !== "block") throw 0; } catch (_) { return json({ error: "잘못된 요청" }, 400); }
  if (b.g === "block") return block(b, request, env);
  if (b.a === "start") {
    const t = /^[0-9a-f]{1,8}$/.test(b.s || "") && (await song(request, env, b.s)); if (!t || ![0, 1, 2, 3].includes(b.d)) return json({ error: "없는 곡이에요" }, 400); if (b.g && !GAME.includes(b.g)) return json({ error: "잘못된 요청" }, 400);
    const body = b.g ? `${b.g}.${b.s}.${b.d}.${ver(t)}.${Date.now()}` : `${b.s}.${b.d}.${t[0]}.${Date.now()}`; return json({ k: `${body}.${hex(await crypto.subtle.sign("HMAC", await key(env, "sign"), enc.encode(body)))}` });
  }
  const m = /^((?:(tap|drum|run|dance|copy)\.)?([0-9a-f]{1,8})\.([0-3])\.([\w-]+)\.(\d+))\.([0-9a-f]{64})$/.exec(b.k || ""); if (!m || !(await crypto.subtle.verify("HMAC", await key(env, "verify"), Uint8Array.from(m[7].match(/../g), (x) => parseInt(x, 16)), enc.encode(m[1])))) return json({ error: "기록을 확인하지 못했어요" }, 400);
  const [, , g, s, d, v, at] = m, t = await song(request, env, s), age = (Date.now() - at) / 1000, j = b.j, acc = b.t ? await member(env.BUNNY_KV, b.t) : null, u = await who(acc ? acc.u : b.u); if (b.t && !acc) return json({ error: "로그인을 확인하지 못했어요. 잠시 뒤 다시 하거나 새로 로그인해 주세요" }, 401); if (!t || (g ? ver(t) : t[0]) !== v) return json({ error: "그사이 곡이 바뀌어서 기록을 올릴 수 없어요" }, 409);
  const T = g && t ? tally(make(await chart(request, env, s), +d, g, g === "tap" && TALE.includes(s)), g) : null, n = T ? T.n : t[3][d][1], z = g ? 2 : 3, int = (x) => Number.isInteger(x) && x >= 0; // z: 놓친 수의 자리 (둥둥은 그 뒤에 배드 수)
  if (!u || !Array.isArray(j) || !(j.length === z + 1 || (g === "drum" && j.length === 4)) || !j.every(int) || j.reduce((a, x) => a + x, 0) !== n || !int(b.c) || b.c > n - j[z] || (j[z] && b.c < Math.floor((n - j[z]) / (j[z] + 1))) || (!j[z] && b.c !== n) || age < (T ? T.sec : t[2]) - 3 || age > 86400 || (g ? b.m : b.m != null && !(int(b.m) && b.m < 4)) || (g && (b.g !== g || !int(b.b) || b.b % 100 || b.b > T.cap))) return json({ error: "기록을 확인하지 못했어요" }, 400);
  const nm = await named(b, acc, env); if (nm.no) return nm.no; const name = nm.name, wt = await hurry(u, request); if (wt) return wt;
  const k = g ? `rank:${g}:${s}:${d}` : `rank:${s}:${d}`, old = await env.BUNNY_KV.get(k, "json"), r = old && old.v === v ? old.r : [], score = g ? Math.round((1e6 * (j[0] + j[1] * 0.6 + (j[3] || 0) * 0.3)) / n) + b.b : total(j), a = b.m || 0, i = r.findIndex((x) => x[0] === u && !x[5] === !a);
  if (i >= 0 && r[i][2] >= score && r[i][1] === name) return json({ ...show(r, u, r[i]), score, kept: r[i][2] });
  const row = i >= 0 && r[i][2] >= score ? [u, name, ...r[i].slice(2)] : [u, name, score, b.c, Date.now(), ...(a ? [a] : [])]; if (i >= 0) r.splice(i, 1); r.push(row); r.sort((a, c) => c[2] - a[2] || a[4] - c[4]); r.length = Math.min(100, r.length);
  if (r.includes(row)) await env.BUNNY_KV.put(k, JSON.stringify({ v, r })); return json({ ...show(r, u, row), score, ...(row[2] > score ? { kept: row[2] } : {}) });
}
