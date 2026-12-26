// 리듬게임(rhythm.html) 순위표. KV "rank:<곡 id>:<난이도>" = { v: 노트 판, r: [[사람, 별명, 점수, 최고 콤보, 때], ...] } 점수 높은 순 100명, 한 사람은 가장 좋은 기록 하나
// 점수는 서버가 판정 수로 다시 셈하고, 시작할 때 받은 서명한 표로 정말 한 판 길이만큼 지났는지 본다. 음원이나 노트가 바뀐 곡은 처음부터
const enc = new TextEncoder(), hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
const json = (d, status = 200) => new Response(JSON.stringify(d), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff" } });
const key = (env, use) => crypto.subtle.importKey("raw", enc.encode(`rhythm|${env.ADMIN_PASSWORD}|${env.GITHUB_TOKEN}`), { name: "HMAC", hash: "SHA-256" }, false, [use]);
const BAD = /시발|씨발|씨빨|ㅅㅂ|ㅆㅂ|병신|ㅂㅅ|개새|새끼|좆|존나|보지|자지|섹스|니미|느금|fuck|shit|bitch|sex|운영자|관리자|admin/i;
export const total = ([p, g, o, m], c) => { const n = p + g + o + m; return Math.round((900000 * (p + 0.7 * g + 0.4 * o) + 100000 * c) / n); };
const song = async (request, env, s) => { const u = new URL("/rhythm/list.json", request.url), r = await (env.ASSETS ? env.ASSETS.fetch(u) : fetch(u)); return (await r.json())[s]; };
const ready = (env) => env.BUNNY_KV && env.ADMIN_PASSWORD && env.GITHUB_TOKEN;
const show = (r, u) => { const i = u ? r.findIndex((x) => x[0] === u) : -1; return { top: r.slice(0, 50).map((x) => x.slice(1, 4)), me: i < 0 ? 0 : i + 1, n: r.length }; };
const who = async (u) => (/^[0-9a-f-]{16,40}$/.test(u || "") ? hex(await crypto.subtle.digest("SHA-256", enc.encode("rhythm:" + u))).slice(0, 16) : "");

export async function onRequestGet({ request, env }) {
  const q = new URL(request.url).searchParams, s = q.get("s") || "", d = +q.get("d"); if (!ready(env)) return json({ off: 1, top: [] });
  if (!/^[0-9a-f]{1,8}$/.test(s) || ![0, 1, 2].includes(d)) return json({ error: "잘못된 요청" }, 400);
  const [t, b] = await Promise.all([song(request, env, s), env.BUNNY_KV.get(`rank:${s}:${d}`, "json")]); return json(show(t && b && b.v === t[0] ? b.r : [], await who(q.get("u"))));
}

export async function onRequestPost({ request, env }) {
  if (!ready(env)) return json({ off: 1 }); if (new URL(request.headers.get("origin") || "http://x").host !== new URL(request.url).host) return json({ error: "잘못된 요청" }, 403);
  let b; try { const t = await request.text(); if (t.length > 2000) throw 0; b = JSON.parse(t); } catch (_) { return json({ error: "잘못된 요청" }, 400); }
  if (b.a === "start") {
    const t = /^[0-9a-f]{1,8}$/.test(b.s || "") && (await song(request, env, b.s)); if (!t || ![0, 1, 2].includes(b.d)) return json({ error: "없는 곡이에요" }, 400);
    const body = `${b.s}.${b.d}.${t[0]}.${Date.now()}`; return json({ k: `${body}.${hex(await crypto.subtle.sign("HMAC", await key(env, "sign"), enc.encode(body)))}` });
  }
  const m = /^(([0-9a-f]{1,8})\.([012])\.([\w-]+)\.(\d+))\.([0-9a-f]{64})$/.exec(b.k || ""); if (!m || !(await crypto.subtle.verify("HMAC", await key(env, "verify"), Uint8Array.from(m[6].match(/../g), (x) => parseInt(x, 16)), enc.encode(m[1])))) return json({ error: "기록을 확인하지 못했어요" }, 400);
  const [, , s, d, v, at] = m, t = await song(request, env, s), age = (Date.now() - at) / 1000, j = b.j, u = await who(b.u); if (!t || t[0] !== v) return json({ error: "그사이 곡이 바뀌어서 기록을 올릴 수 없어요" }, 409);
  const n = t[3][d][1], int = (x) => Number.isInteger(x) && x >= 0; if (!u || !Array.isArray(j) || j.length !== 4 || !j.every(int) || j[0] + j[1] + j[2] + j[3] !== n || !int(b.c) || b.c > n - j[3] || (j[3] && b.c < Math.floor((n - j[3]) / (j[3] + 1))) || (!j[3] && b.c !== n) || age < t[2] - 3 || age > 86400) return json({ error: "기록을 확인하지 못했어요" }, 400);
  const name = String(b.name || "").normalize("NFC").replace(/[^\p{L}\p{N} _\-.!?♡♥★☆]/gu, "").replace(/\s+/g, " ").trim(); if ([...name].length < 1 || [...name].length > 10) return json({ error: "별명은 1~10자로 적어 주세요" }, 400); if (BAD.test(name.replace(/[\s_\-.!?]/g, ""))) return json({ error: "다른 별명을 적어 주세요" }, 400);
  const lock = new Request(new URL(`/rank?lock=${u}`, request.url)); if (globalThis.caches?.default) { if (await caches.default.match(lock)) return json({ error: "조금 뒤에 다시 눌러 주세요" }, 429); await caches.default.put(lock, new Response("1", { headers: { "cache-control": "max-age=4" } })); }
  const k = `rank:${s}:${d}`, old = await env.BUNNY_KV.get(k, "json"), r = old && old.v === v ? old.r : [], score = total(j, b.c), i = r.findIndex((x) => x[0] === u);
  if (i >= 0 && r[i][2] >= score && r[i][1] === name) return json({ ...show(r, u), score, kept: r[i][2] });
  const row = i >= 0 && r[i][2] >= score ? [u, name, ...r[i].slice(2)] : [u, name, score, b.c, Date.now()]; if (i >= 0) r.splice(i, 1); r.push(row); r.sort((a, c) => c[2] - a[2] || a[4] - c[4]); r.length = Math.min(100, r.length);
  if (r.includes(row)) await env.BUNNY_KV.put(k, JSON.stringify({ v, r })); return json({ ...show(r, u), score, ...(row[2] > score ? { kept: row[2] } : {}) });
}
