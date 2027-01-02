// 바니 게임 룸 계정 (play.js 가 쓴다): 아이디 · 닉네임 · 비밀번호 숫자 4자리
// KV "play:<아이디>" = { nick, salt, pin(해시), u(순위표에서 쓰는 사람 표), tok: [로그인한 기기 표의 해시, ...], at }, "pnick:<닉네임>" = 아이디, "psave:<아이디>" = { best, tale, beat, cube, block, shop }
// 비밀번호가 네 자리뿐이라 틀린 횟수를 세어 막는다. 이름·전화·메일은 받지 않고, 아이디는 다른 사람에게 보여 주지 않는다
const enc = new TextEncoder(), hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join(""), sha = async (s) => hex(await crypto.subtle.digest("SHA-256", enc.encode(s))), rnd = (n) => hex(crypto.getRandomValues(new Uint8Array(n)));
const json = (d, status = 200) => new Response(JSON.stringify(d), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff" } });
const BAD = /시발|씨발|씨빨|ㅅㅂ|ㅆㅂ|병신|ㅂㅅ|개새|새끼|좆|존나|보지|자지|섹스|니미|느금|fuck|shit|bitch|sex|운영자|관리자|admin/i, ID = /^[a-z0-9]{4,12}$/, PIN = /^\d{4}$/, EASY = /^(\d)\1{3}$|^(0123|1234|2345|3456|4567|5678|6789|9876|4321)$/;
class No extends Error { constructor(m, s = 400, x) { super(m); this.s = s; this.x = x; } }
export const nickOf = (v) => { const n = String(v || "").normalize("NFC").replace(/[^\p{L}\p{N} _\-.!?♡♥★☆]/gu, "").replace(/\s+/g, " ").trim(); if (n.length < 1 || [...n].length > 10) throw new No("닉네임은 1~10자로 적어 주세요"); if (BAD.test(n.replace(/[\s_\-.!?]/g, ""))) throw new No("다른 닉네임을 적어 주세요"); return n; };
const flat = (n) => n.toLowerCase().replace(/[\s_\-.!?]/g, "") || n, pinOf = (salt, pin) => sha(`play:${salt}:${pin}`);
// 순위표(rank.js)도 쓴다: 로그인 표가 맞으면 그 계정
export async function member(kv, t) { const m = /^([a-z0-9]{4,12})\.([0-9a-f]{40})$/.exec(t || ""); if (!m) return null; const a = await kv.get("play:" + m[1], "json"); return a && a.tok.includes((await sha(m[2])).slice(0, 32)) ? { ...a, id: m[1] } : null; }
// 바니 비트의 그림(api/rhythm)을 받는 표. 회원증은 서버 저장소에 퍼지는 데 1분쯤 걸려서, 막 들어온 사람도 바로 받도록 10분짜리 쿠키를 함께 준다
const beatKey = (env, use) => crypto.subtle.importKey("raw", enc.encode(`beat|${env.ADMIN_PASSWORD}|${env.GITHUB_TOKEN}`), { name: "HMAC", hash: "SHA-256" }, false, [use]), canPass = (env) => !!(env.ADMIN_PASSWORD && env.GITHUB_TOKEN);
async function beatPass(env) { const e = Date.now() + 6e5; return `beat=${e}.${hex(await crypto.subtle.sign("HMAC", await beatKey(env, "sign"), enc.encode("beat:" + e)))}; Path=/api/rhythm; HttpOnly; Secure; SameSite=Strict; Max-Age=600`; }
export async function beatOk(req, env) { const m = /(?:^|;\s*)beat=(\d{13})\.([0-9a-f]{64})/.exec(req.headers.get("cookie") || ""); if (m && +m[1] > Date.now() && canPass(env) && (await crypto.subtle.verify("HMAC", await beatKey(env, "verify"), Uint8Array.from(m[2].match(/../g), (x) => parseInt(x, 16)), enc.encode("beat:" + m[1])))) return true; return !!(await member(env.BUNNY_KV, req.headers.get("x-card"))); }
export const ownerOf = (kv, nick) => kv.get("pnick:" + flat(nick));
// 기록은 늘 좋은 쪽만 남긴다: 기기 두 대에서 따로 해도 합쳐진다
const KEY = /^(tap|drum|run|dance|copy):[0-9a-f]{1,8}:[0-3]$/, num = (x, m) => Number.isInteger(x) && x >= 0 && x <= m;
export function merge(a, b) {
  const o = { best: { ...a?.best }, tale: { ...a?.tale }, beat: { ...a?.beat }, cube: { ...a?.cube }, block: { ...a?.block }, shop: { pt: { ...a?.shop?.pt }, own: [...(a?.shop?.own || [])], wear: a?.shop?.wear || [0, 0] } };
  for (const [k, v] of Object.entries(b?.best || {}).slice(0, 4000)) if (KEY.test(k) && num(v, 2e6) && v > (o.best[k] || 0)) o.best[k] = v;
  for (const k of ["tap", "drum", "run", "dance", "copy"]) { const v = b?.tale?.[k]; if (num(v, 50) && v > (o.tale[k] || 0)) o.tale[k] = v; }
  for (const [k, v] of Object.entries(b?.beat || {}).slice(0, 1000)) if (/^[0-9a-f]{1,8}:[0-3]$/.test(k) && Array.isArray(v) && v.length === 3 && /^[\w-]{1,20}$/.test(String(v[0])) && num(v[1], 1e7) && num(v[2], 9)) { const w = o.beat[k]; o.beat[k] = w && w[0] === v[0] ? [v[0], Math.max(v[1], w[1]), Math.max(v[2], w[2])] : v; }
  // 바니 큐브: [음원 표, 점수, 뮤직 바 60칸, 1 해 봄 · 2 풀 콤보 · 3 만점]
  for (const [k, v] of Object.entries(b?.cube || {}).slice(0, 1000)) if (/^[0-9a-f]{1,8}:[0-2]$/.test(k) && Array.isArray(v) && v.length === 4 && /^[\w-]{1,20}$/.test(String(v[0])) && num(v[1], 1e6) && /^[xyz-]{0,60}$/.test(String(v[2])) && num(v[3], 3)) { const w = o.cube[k]; o.cube[k] = w && w[0] === v[0] ? [v[0], Math.max(v[1], w[1]), v[1] > w[1] ? v[2] : w[2], Math.max(v[3], w[3])] : v; }
  // 바니 블록: { 단계(1~100): 별, f: 끝없이 최고, t: 타임어택 최고 }
  for (const [k, v] of Object.entries(b?.block || {}).slice(0, 110)) if ((/^([1-9]\d?|100)$/.test(k) ? num(v, 3) && v : /^[ft]$/.test(k) && num(v, 1e7)) && v > (o.block[k] || 0)) o.block[k] = v;
  // 상점: 번 포인트는 기기마다 따로 세어 더하고(두 기기에서 벌어도 겹치거나 사라지지 않는다), 산 것은 모두 합친다. 남은 포인트 = 번 것 − 산 것
  const s = b?.shop, P = o.shop; for (const [k, v] of Object.entries(s?.pt || {}).slice(0, 80)) if (/^[0-9a-f]{8}$/.test(k) && num(v, 1e7) && v > (P.pt[k] || 0) && (k in P.pt || Object.keys(P.pt).length < 80)) P.pt[k] = v;
  if (Array.isArray(s?.own)) for (const k of s.own.slice(0, 500)) if (/^(s:[0-9a-f]{1,8}|w:[1-4])$/.test(k) && !P.own.includes(k) && P.own.length < 500) P.own.push(k); P.own.sort();
  if (Array.isArray(s?.wear) && num(s.wear[0], 4) && num(s.wear[1], Date.now() + 864e5) && s.wear[1] > P.wear[1]) P.wear = [s.wear[0], s.wear[1]];
  return o;
}
const slips = new Map(); // 한꺼번에 몰아서 맞혀 보는 것은 저장소의 횟수보다 먼저 여기서 막는다
async function tries(kv, k) { // 15분에 5번, 하루에 30번까지
  const t = Date.now(), h = await kv.get(k, "json"), m = slips.get(k), n = Math.max(h && t - h.t < 9e5 ? h.n : 0, m && t - m.t < 9e5 ? m.n : 0), d = h && t - h.t0 < 864e5 ? h.d : 0; if (d >= 30) throw new No("오늘은 너무 많이 틀렸어요. 내일 다시 해 주세요", 429); if (n >= 5) throw new No("여러 번 틀려서 잠시 막혔어요. 15분 뒤에 다시 해 주세요", 429);
  if (slips.size > 5000) slips.clear(); slips.set(k, { n: n + 1, t }); return () => kv.put(k, JSON.stringify({ n: n + 1, t, d: d + 1, t0: d ? h.t0 : t }), { expirationTtl: 86400 });
}
async function check(kv, id, a, pin) { const miss = await tries(kv, "pfail:" + id); if (!a || !PIN.test(pin || "") || (await pinOf(a.salt, pin)) !== a.pin) { await miss(); throw new No("아이디나 비밀번호가 맞지 않아요", 401); } slips.delete("pfail:" + id); if (await kv.get("pfail:" + id)) await kv.delete("pfail:" + id); }
const secret = async (a) => { const s = rnd(20); a.tok = [(await sha(s)).slice(0, 32), ...(a.tok || [])].slice(0, 10); return s; };

async function run(b, kv, ip) {
  const put = (id, a) => kv.put("play:" + id, JSON.stringify(a)), id = String(b.id || "").toLowerCase(), pin = String(b.pin || "");
  if (b.a === "free") { if (!ID.test(id)) throw new No("아이디는 영어와 숫자 4~12자예요"); return { free: !(await kv.get("play:" + id)) }; }
  if (b.a === "join") {
    if (!ID.test(id)) throw new No("아이디는 영어와 숫자 4~12자예요", 400, { at: "id" }); let nick; try { nick = nickOf(b.nick); } catch (e) { e.x = { at: "nick" }; throw e; }
    if (!PIN.test(pin)) throw new No("비밀번호는 숫자 4자리예요", 400, { at: "pin" }); if (EASY.test(pin)) throw new No("너무 쉬운 번호예요. 다른 번호로 정해 주세요", 400, { at: "pin" });
    if (await kv.get("play:" + id)) throw new No("이미 있는 아이디예요. 다른 아이디로 해 주세요", 409, { at: "id" }); if (await ownerOf(kv, nick)) throw new No("이미 있는 닉네임이에요. 다른 닉네임으로 해 주세요", 409, { at: "nick" });
    const c = "pjoin:" + ip, n = +(await kv.get(c)) || 0; if (n >= 20) throw new No("오늘은 더 만들 수 없어요. 내일 다시 해 주세요", 429);
    const salt = rnd(8), a = { nick, salt, pin: await pinOf(salt, pin), u: /^[0-9a-f]{32}$/.test(b.u || "") ? b.u : rnd(16), tok: [], at: Date.now() }, s = await secret(a), save = merge(null, b.save);
    await Promise.all([put(id, a), kv.put("pnick:" + flat(nick), id), kv.put("psave:" + id, JSON.stringify(save)), kv.put(c, String(n + 1), { expirationTtl: 86400 })]); return { t: `${id}.${s}`, id, nick, u: a.u, save };
  }
  if (b.a === "in") {
    if (!ID.test(id)) throw new No("아이디나 비밀번호가 맞지 않아요", 401); const [a, ipn] = await Promise.all([kv.get("play:" + id, "json"), kv.get("pfip:" + ip)]); if (+ipn >= 30) throw new No("여러 번 틀려서 잠시 막혔어요. 15분 뒤에 다시 해 주세요", 429);
    try { await check(kv, id, a, pin); } catch (e) { if (e.s === 401) await kv.put("pfip:" + ip, String((+ipn || 0) + 1), { expirationTtl: 900 }); throw e; }
    const s = await secret(a), had = await kv.get("psave:" + id, "json"), save = merge(had, b.save); await put(id, a); if (JSON.stringify(save) !== JSON.stringify(merge(had))) await kv.put("psave:" + id, JSON.stringify(save)); return { t: `${id}.${s}`, id, nick: a.nick, u: a.u, save };
  }
  const me = await member(kv, b.t); if (!me) throw new No("다시 로그인해 주세요", 401, { gone: 1 }); const { id: my, ...a } = me;
  if (b.a === "me" || b.a === "save") { const had = await kv.get("psave:" + my, "json"), save = merge(had, b.save); if (JSON.stringify(save) !== JSON.stringify(merge(had))) await kv.put("psave:" + my, JSON.stringify(save)); return { nick: a.nick, u: a.u, save }; }
  if (b.a === "nick") { const nick = nickOf(b.nick), k = flat(nick), was = flat(a.nick), o = await kv.get("pnick:" + k); if (o && o !== my) throw new No("이미 있는 닉네임이에요. 다른 닉네임으로 해 주세요", 409); a.nick = nick; await Promise.all([put(my, a), kv.put("pnick:" + k, my)]); if (k !== was) await kv.delete("pnick:" + was); return { nick }; }
  if (b.a === "pin") { const p = String(b.to || ""); if (!PIN.test(p)) throw new No("비밀번호는 숫자 4자리예요"); if (EASY.test(p)) throw new No("너무 쉬운 번호예요. 다른 번호로 정해 주세요"); await check(kv, my, a, pin); a.salt = rnd(8); a.pin = await pinOf(a.salt, p); a.tok = [(await sha(b.t.split(".")[1])).slice(0, 32)]; await put(my, a); return { ok: 1 }; } // 바꾸면 다른 기기는 모두 로그아웃된다
  if (b.a === "out") { const h = (await sha(b.t.split(".")[1])).slice(0, 32); a.tok = a.tok.filter((x) => x !== h); await put(my, a); return { ok: 1 }; }
  if (b.a === "bye") { await check(kv, my, a, pin); await Promise.all(["play:" + my, "psave:" + my, "pnick:" + flat(a.nick)].map((k) => kv.delete(k))); return { ok: 1 }; }
  throw new No("잘못된 요청");
}
export async function onRequestPost({ request, env }) {
  if (!env.BUNNY_KV) return json({ off: 1 }); if (new URL(request.headers.get("origin") || "http://x").host !== new URL(request.url).host) return json({ error: "잘못된 요청" }, 403);
  let b; try { const t = await request.text(); if (t.length > 150000) throw 0; b = JSON.parse(t); if (!b || typeof b !== "object") throw 0; } catch (_) { return json({ error: "잘못된 요청" }, 400); }
  try { const d = await run(b, env.BUNNY_KV, request.headers.get("cf-connecting-ip") || "?"), r = json(d); if (d.t && canPass(env)) r.headers.append("set-cookie", await beatPass(env)); return r; } catch (e) { return e instanceof No ? json({ error: e.message, ...e.x }, e.s) : json({ error: "잠시 뒤에 다시 해 주세요" }, 500); }
}
