// 곡 관리 서버 (Cloudflare Pages Functions) — admin.html 이 쓴다.
// Cloudflare 설정에 넣는 값: ADMIN_PASSWORD(운영자 비밀번호) · GITHUB_TOKEN(이 저장소 Contents 쓰기 권한만) · BUNNY_KV(KV 연결)
// 프로듀서는 자기 곡만 신청할 수 있고, 운영자가 승인하면 그때 GitHub 에 커밋한다. 승인 전 파일은 KV 에만 있다(공개되지 않음).
import { beatOk } from "../play.js";
const REPO = "edos0077-create/playlist", BRANCH = "main";
const PERMS = ["add", "audio", "lyrics", "cover"];
const AUDIO_EXT = ["mp3", "m4a", "aac", "ogg", "oga", "wav", "flac", "opus", "webm"], IMG_EXT = ["jpg", "jpeg", "png", "webp"];
const MAX = { audio: 24_500_000, cover: 3_000_000 }; // base64 글자 수 (음악 약 18MB)
const tag = encodeURIComponent; // KV 메타데이터에는 영문만 안전하다
const DAY = 86400, MIN_PASSWORD = 10, MAX_PENDING = 10;

const enc = new TextEncoder();
const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
const sha = async (s) => hex(await crypto.subtle.digest("SHA-256", enc.encode(s)));
const rand = (n, abc) => [...crypto.getRandomValues(new Uint8Array(n))].map((x) => abc[x % abc.length]).join("");
const b64u = (s) => btoa(String.fromCharCode(...enc.encode(s))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb64u = (s) => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0)));
class Fail extends Error { constructor(status, msg) { super(msg); this.status = status; } }
const json = (data, status = 200, headers = {}) => new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff", ...headers } });
const same = async (a, b) => (await sha("eq:" + a)) === (await sha("eq:" + b)); // 길이·앞글자로 맞혀 가지 못하게 해시끼리 비교

const missing = (env) => [
  !env.ADMIN_PASSWORD ? "ADMIN_PASSWORD" : env.ADMIN_PASSWORD.length < MIN_PASSWORD ? `ADMIN_PASSWORD(${MIN_PASSWORD}자 이상이어야 해요)` : "",
  !env.GITHUB_TOKEN && "GITHUB_TOKEN", !env.BUNNY_KV && "BUNNY_KV",
].filter(Boolean);

// ── 로그인 상태: 서명한 쿠키 ──
const key = (env, use) => crypto.subtle.importKey("raw", enc.encode(`bunny|${env.ADMIN_PASSWORD}|${env.GITHUB_TOKEN}`), { name: "HMAC", hash: "SHA-256" }, false, [use]);
async function cookieFor(env, who) {
  const body = b64u(JSON.stringify({ ...who, e: Date.now() + 7 * DAY * 1000 }));
  return `bunny=${body}.${hex(await crypto.subtle.sign("HMAC", await key(env, "sign"), enc.encode(body)))}; Path=/api; HttpOnly; Secure; SameSite=Strict; Max-Age=${7 * DAY}`;
}
// 비밀번호가 걸린 스킨: 그림은 공개 저장소에 두지 않고 KV 에만 있다. 비밀번호가 맞으면 쿠키를 주고, 쿠키가 있어야 그림을 내려 준다
// 무한성(castle)은 2026-12-27 부터 비밀번호 없이 누구나 받는다. 리듬게임(rhythm)도 2026-12-29 부터 비밀번호 없이 게임 룸 회원증(functions/play.js 의 beatOk)으로 연다
// KV "castle" = { hash, salt, v(비밀번호를 바꾸면 새 값 → 예전 쿠키는 풀림), at(그림을 올린 때) }, "castle:pack" = 그림 꾸러미
const CASTLE_MAX = 6_000_000;
async function castleCookie(env, v, k = "castle") { // k: "castle"(무한성 스킨) · "rhythm"(리듬게임). 잠그는 방식은 같고 그림·비밀번호·쿠키만 따로다
  const body = "c" + v;
  return `${k}=${body}.${hex(await crypto.subtle.sign("HMAC", await key(env, "sign"), enc.encode(k + ":" + body)))}; Path=/api/${k}; HttpOnly; Secure; SameSite=Strict; Max-Age=${390 * DAY}`;
}
async function whoami(req, env) {
  const m = /(?:^|;\s*)bunny=([\w-]+)\.([0-9a-f]{64})/.exec(req.headers.get("cookie") || "");
  if (!m) return null;
  const sig = Uint8Array.from(m[2].match(/../g), (x) => parseInt(x, 16));
  if (!(await crypto.subtle.verify("HMAC", await key(env, "verify"), sig, enc.encode(m[1])))) return null;
  const s = JSON.parse(unb64u(m[1]));
  if (s.e < Date.now()) return null;
  if (s.r === "owner") return { role: "owner", name: "운영자", perms: Object.fromEntries(PERMS.map((p) => [p, true])) };
  const a = await env.BUNNY_KV.get("acct:" + s.n, "json"); // 권한을 끄거나 코드를 새로 만들면 바로 풀린다
  return a && a.on && a.v === s.v ? { role: "producer", name: s.n, perms: a.perms } : null;
}

// ── GitHub ──
async function gh(env, path, init = {}) {
  const r = await fetch(`${env.GITHUB_API || "https://api.github.com"}/repos/${env.GITHUB_REPO || REPO}/${path}`, {
    ...init, headers: { authorization: `Bearer ${env.GITHUB_TOKEN}`, accept: "application/vnd.github+json", "user-agent": "bunny-player-admin", "x-github-api-version": "2022-11-28", ...(init.body ? { "content-type": "application/json" } : {}) },
  });
  if (r.ok) return r.json();
  const why = (await r.text()).slice(0, 200);
  console.log("github", r.status, path, why);
  if (r.status === 401) throw new Fail(502, "GitHub 토큰이 맞지 않거나 기한이 지났어요. Cloudflare 의 GITHUB_TOKEN 을 새로 넣어 주세요.");
  if (r.status === 403 || r.status === 404) throw new Fail(502, "GitHub 토큰에 이 저장소의 Contents 쓰기 권한이 없어요.");
  const e = new Fail(502, `GitHub 오류 (${r.status})`); e.gh = r.status; throw e;
}
const post = (body, method = "POST") => ({ method, body: JSON.stringify(body) });
async function library(env) { // 지금 저장소에 있는 곡
  const head = (await gh(env, `git/ref/heads/${BRANCH}`)).object.sha;
  const root = await gh(env, `git/trees/${head}`), dir = root.tree.find((x) => x.path === "music");
  const files = (await gh(env, `git/trees/${dir.sha}`)).tree.filter((x) => x.type === "blob");
  const read = async (name) => {
    const f = files.find((x) => x.path === name);
    if (!f) return {};
    const b = await gh(env, `git/blobs/${f.sha}`);
    return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(b.content.replace(/\s/g, "")), (c) => c.charCodeAt(0))));
  };
  const [producers, locks] = await Promise.all([read("producers.json"), read("locks.json")]);
  const songs = new Map();
  const cut = (p) => { const i = p.lastIndexOf("."); return [p.slice(0, i), p.slice(i + 1).toLowerCase()]; };
  for (const f of files) { const [title, ext] = cut(f.path); if (AUDIO_EXT.includes(ext) || ext === "locked") songs.set(title, { title, ext, path: f.path, sha: f.sha, producer: producers[title] || "", locked: ext === "locked", covers: [] }); }
  for (const f of files) {
    const [title, ext] = cut(f.path), s = songs.get(title);
    if (s && ext === "lrc") s.lrc = { path: f.path, sha: f.sha };
    if (s && IMG_EXT.includes(ext)) s.covers.push({ path: f.path, sha: f.sha, n: IMG_EXT.indexOf(ext) });
  }
  for (const s of songs.values()) s.covers.sort((a, b) => a.n - b.n);
  return { head, tree: root.sha, songs, producers, locks };
}
async function sendFile(env, id) { // KV 의 base64 를 그대로 흘려보내 blob 을 만든다 (큰 파일을 메모리에 올리지 않음)
  const { value, metadata } = await env.BUNNY_KV.getWithMetadata("file:" + id, { type: "stream" });
  if (!value) throw new Fail(410, "올린 파일의 보관 기간이 지났어요. 다시 올려 달라고 해 주세요.");
  const a = enc.encode('{"encoding":"base64","content":"'), z = enc.encode('"}');
  const { readable, writable } = new FixedLengthStream(a.length + metadata.size + z.length);
  const pump = (async () => {
    let w = writable.getWriter(); await w.write(a); w.releaseLock();
    await value.pipeTo(writable, { preventClose: true });
    w = writable.getWriter(); await w.write(z); await w.close();
  })();
  const [blob] = await Promise.all([gh(env, "git/blobs", { method: "POST", body: readable }), pump]);
  return blob.sha;
}

// ── 신청 내용 검사 (신청할 때와 승인할 때 모두) ──
function check(who, s, lib) {
  const song = lib.songs.get(s.title);
  if (s.type === "new") {
    if (!who.perms.add) throw new Fail(403, "곡 추가 권한이 없어요.");
    if ([...lib.songs.keys(), ...Object.keys(lib.locks)].some((t) => t.normalize("NFC").toLowerCase() === s.title.toLowerCase())) throw new Fail(409, "같은 제목의 곡이 이미 있어요.");
    if (!s.audio) throw new Fail(400, "음악 파일을 골라 주세요.");
    return null;
  }
  if (!song || (who.role !== "owner" && song.producer !== who.name)) throw new Fail(403, "내 곡만 고칠 수 있어요."); // 있는 곡인지도 알려 주지 않는다
  if (song.locked) throw new Fail(400, "비밀번호로 잠근 곡은 여기서 바꿀 수 없어요.");
  if (s.type === "delete") { if (who.role !== "owner") throw new Fail(403, "삭제는 운영자만 할 수 있어요."); return song; }
  if (s.audio && !who.perms.audio) throw new Fail(403, "음원 교체 권한이 없어요.");
  if (s.lyrics != null && !who.perms.lyrics) throw new Fail(403, "가사 수정 권한이 없어요.");
  if (s.cover && !who.perms.cover) throw new Fail(403, "커버 수정 권한이 없어요.");
  if (s.audio && s.audio.ext !== song.ext) throw new Fail(400, `이 곡은 ${song.ext} 파일로만 바꿀 수 있어요.`);
  if (!s.audio && !s.cover && s.lyrics == null) throw new Fail(400, "바꿀 내용이 없어요.");
  return song;
}
// 파일 이름에 붙은 프로듀서 이름을 뗀다: "핑마-곡", "핑마 - 곡", "핑마_곡", "[핑마] 곡", "곡 - 핑마", "곡 (핑마)" → "곡"
function stripProducer(title, names) {
  let t = title;
  for (const n of [...new Set(names.map((x) => String(x || "").normalize("NFC").trim()).filter(Boolean))].sort((a, b) => b.length - a.length)) {
    const q = n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const u = t
      .replace(new RegExp(`^\\s*[\\[(（【]\\s*${q}\\s*[\\])）】]\\s*[-_–—·:~]?\\s*`, "i"), "")
      .replace(new RegExp(`^\\s*${q}\\s*[-_–—·:~]+\\s*`, "i"), "")
      .replace(new RegExp(`\\s*[-_–—·:~]+\\s*${q}\\s*$`, "i"), "")
      .replace(new RegExp(`\\s*[\\[(（【]\\s*${q}\\s*[\\])）】]\\s*$`, "i"), "")
      .trim();
    if (u) t = u;
  }
  return t;
}
function cleanTitle(x) {
  const t = String(x ?? "").normalize("NFC").trim();
  if (!t || [...t].length > 80 || enc.encode(t).length > 200) throw new Fail(400, "제목은 1~80자로 적어 주세요.");
  if (/[\\/:*?"<>|\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/.test(t) || /^\.|\.$/.test(t) || /^(producers|locks|metaverse_hidden)$/i.test(t)) throw new Fail(400, '제목에 \\ / : * ? " < > | 는 쓸 수 없고, 점(.)으로 시작하거나 끝날 수 없어요.');
  return t;
}
async function publish(env, s, by) {
  const author = s.role === "owner" ? null : await env.BUNNY_KV.get("acct:" + s.by, "json");
  const who = s.role === "owner" ? { role: "owner", name: s.by, perms: { add: true, audio: true, lyrics: true, cover: true } } : { role: "producer", name: s.by, perms: author?.perms || {} };
  const sent = {};
  for (let turn = 0; ; turn++) {
    const lib = await library(env), song = check(who, s, lib), tree = [], put = (path, sha) => tree.push({ path: "music/" + path, mode: "100644", type: "blob", sha });
    if (s.type === "delete") {
      for (const p of [song.path, song.lrc?.path, ...song.covers.map((c) => c.path)]) if (p) put(p, null);
    } else {
      if (s.audio) put(song ? song.path : `${s.title}.${s.audio.ext}`, (sent.audio ??= await sendFile(env, s.audio.id)));
      if (s.cover) { put(`${s.title}.jpg`, (sent.cover ??= await sendFile(env, s.cover.id))); for (const c of song?.covers || []) if (c.path !== `${s.title}.jpg`) put(c.path, null); }
      if (s.lyrics) put(song?.lrc?.path || `${s.title}.lrc`, (sent.lyrics ??= (await gh(env, "git/blobs", post({ encoding: "utf-8", content: s.lyrics }))).sha));
      else if (s.lyrics === "" && song?.lrc) put(song.lrc.path, null);
    }
    if (s.type !== "edit") {
      const p = { ...lib.producers };
      if (s.type === "delete") delete p[s.title]; else if (s.producer) p[s.title] = s.producer;
      if (JSON.stringify(p) !== JSON.stringify(lib.producers)) put("producers.json", (await gh(env, "git/blobs", post({ encoding: "utf-8", content: JSON.stringify(p, null, 2) + "\n" }))).sha);
    }
    if (!tree.length) return;
    const t = await gh(env, "git/trees", post({ base_tree: lib.tree, tree }));
    const what = { new: "곡 추가", edit: "곡 수정", delete: "곡 삭제" }[s.type], part = s.type === "edit" ? ` (${[s.audio && "음원", s.lyrics != null && "가사", s.cover && "커버"].filter(Boolean).join("·")})` : "";
    const c = await gh(env, "git/commits", post({ message: `${what}: ${s.title}${part}\n\n신청: ${s.by} · 승인: ${by}`, tree: t.sha, parents: [lib.head] }));
    try { await gh(env, `git/refs/heads/${BRANCH}`, post({ sha: c.sha, force: false }, "PATCH")); return; }
    catch (e) { if (![409, 422].includes(e.gh) || turn >= 2) throw e; } // 그새 다른 변경이 올라왔으면 새 상태에서 다시
  }
}
const drop = (env, s) => Promise.all([s.audio, s.cover].filter(Boolean).map((f) => env.BUNNY_KV.delete("file:" + f.id)));

// ── 새 곡 알림 (웹 푸시) ──
// 알림 받기를 누른 기기의 구독 정보는 KV "psub:" 에 둔다. 서명 키(VAPID)는 처음 쓸 때 서버가 만들어 KV 에 보관한다.
// 배포가 끝나면 GitHub Actions 가 POST /api/push/notify 를 부른다. 서버는 사이트의 playlist.json 을 직접 읽어
// 지난번 알림 뒤에 생긴 신곡·수정곡만 보낸다 (누가 몇 번 불러도 같은 소식을 두 번 보내지 않는다).
const PUSH_HOSTS = /^(fcm\.googleapis\.com|android\.googleapis\.com|updates\.push\.services\.mozilla\.com|push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com|[a-z0-9.-]+\.push\.apple\.com)$/i;
const PUSH_BATCH = 40; // 한 번 부를 때 보내는 기기 수 (무료 요금제의 바깥 요청 50개 한도 안)
const u8 = (b) => new Uint8Array(b);
const cat = (...a) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of a) { o.set(x, i); i += x.length; } return o; };
const b64uB = (b) => btoa(String.fromCharCode(...u8(b))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb64uB = (s) => Uint8Array.from(atob(String(s).replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
async function vapid(env) {
  let v = await env.BUNNY_KV.get("push:vapid", "json");
  if (!v) {
    const k = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
    v = { priv: await crypto.subtle.exportKey("jwk", k.privateKey), pub: b64uB(await crypto.subtle.exportKey("raw", k.publicKey)) };
    await env.BUNNY_KV.put("push:vapid", JSON.stringify(v));
  }
  return v;
}
async function hkdf(salt, ikm, info, len) {
  const k = await crypto.subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"]);
  return u8(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt, info }, k, len * 8));
}
async function encryptPush(sub, text) { // RFC 8291 (aes128gcm)
  const uaPub = unb64uB(sub.keys.p256dh), auth = unb64uB(sub.keys.auth);
  const eph = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
  const asPub = u8(await crypto.subtle.exportKey("raw", eph.publicKey));
  const uaKey = await crypto.subtle.importKey("raw", uaPub, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const shared = u8(await crypto.subtle.deriveBits({ name: "ECDH", public: uaKey }, eph.privateKey, 256));
  const ikm = await hkdf(auth, shared, cat(enc.encode("WebPush: info\0"), uaPub, asPub), 32);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(salt, ikm, enc.encode("Content-Encoding: aes128gcm\0"), 16);
  const nonce = await hkdf(salt, ikm, enc.encode("Content-Encoding: nonce\0"), 12);
  const key = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
  const ct = u8(await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce }, key, cat(enc.encode(text), new Uint8Array([2]))));
  return cat(salt, new Uint8Array([0, 0, 16, 0]), new Uint8Array([asPub.length]), asPub, ct);
}
async function sendPush(env, v, sub, text) {
  const ep = new URL(sub.endpoint), now = Math.floor(Date.now() / 1000);
  const head = b64u(JSON.stringify({ typ: "JWT", alg: "ES256" })), claims = b64u(JSON.stringify({ aud: ep.origin, exp: now + 12 * 3600, sub: "https://playlist-6r3.pages.dev/" }));
  const pk = await crypto.subtle.importKey("jwk", v.priv, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, pk, enc.encode(`${head}.${claims}`));
  const r = await fetch(sub.endpoint, { method: "POST", body: await encryptPush(sub, text), headers: {
    authorization: `vapid t=${head}.${claims}.${b64uB(sig)}, k=${v.pub}`, "content-encoding": "aes128gcm", "content-type": "application/octet-stream", ttl: String(3 * DAY), urgency: "normal",
  } });
  return r.status;
}
function cleanSub(x) {
  const s = x && typeof x === "object" ? x : {}, ep = String(s.endpoint || "");
  let u; try { u = new URL(ep); } catch (_) { throw new Fail(400, "알림 구독 정보가 이상해요."); }
  if (u.protocol !== "https:" || !PUSH_HOSTS.test(u.hostname) || ep.length > 1000) throw new Fail(400, "지원하지 않는 알림 서비스예요.");
  const p256dh = String(s.keys?.p256dh || ""), auth = String(s.keys?.auth || "");
  if (!/^[\w-]{80,100}$/.test(p256dh) || !/^[\w-]{16,32}$/.test(auth)) throw new Fail(400, "알림 구독 정보가 이상해요.");
  return { endpoint: ep, keys: { p256dh, auth } };
}
function pushMessage(ev) { // 소식 목록 → 알림 하나
  const one = (e) => `${e.title}${e.producer ? " · " + e.producer : ""}`;
  const top = ev[0], news = ev.filter((e) => e.kind === "new");
  const title = top.kind === "new" ? "🎵 신곡이 업데이트되었습니다" : "🎵 수정곡이 업데이트되었습니다";
  const body = ev.length === 1 ? one(top) : `${one(top)} 외 ${ev.length - 1}곡` + (news.length && news.length < ev.length ? ` (신곡 ${news.length} · 수정곡 ${ev.length - news.length})` : "");
  return { title, body, id: top.id, cover: top.cover, tag: "news-" + top.at };
}
async function pushNotify(req, env) {
  const kv = env.BUNNY_KV, v = await vapid(env);
  let job = await kv.get("push:job", "json");
  if (!job) {
    const site = new URL(req.url).origin, r = await fetch(`${site}/playlist.json?nc=${Date.now()}`);
    if (!r.ok) throw new Fail(502, "playlist.json 을 읽지 못했어요.");
    const tracks = (await r.json()).tracks || [], last = +(await kv.get("push:last")) || 0, now = Date.now() / 1000;
    const ev = [];
    for (const t of tracks) {
      if (t.locked) continue;
      let h = 0x811c9dc5; for (const c of enc.encode(t.src)) { h ^= c; h = Math.imul(h, 0x01000193) >>> 0; }
      const base = { title: t.title, producer: t.producer || "", id: h.toString(16), cover: t.cover ? `${site}/${t.cover.split("/").map(encodeURIComponent).join("/")}?v=${t.v || ""}` : "" };
      if (t.added && t.added < 2 ** 50 && t.added > last) ev.push({ ...base, kind: "new", at: t.added });
      else if (t.updated && t.updated > last) ev.push({ ...base, kind: "upd", at: t.updated });
    }
    const newest = Math.max(last, ...tracks.map((t) => Math.max(t.added < 2 ** 50 ? t.added || 0 : 0, t.updated || 0)));
    if (!last) { await kv.put("push:last", String(Math.floor(newest || now))); return json({ ok: true, sent: 0, first: true }); } // 처음엔 기준만 잡는다
    const fresh = ev.filter((e) => e.at > now - 2 * DAY).sort((a, b) => b.at - a.at); // 이틀 넘은 소식은 보내지 않는다
    await kv.put("push:last", String(Math.floor(newest)));
    if (!fresh.length) return json({ ok: true, sent: 0 });
    job = { msg: pushMessage(fresh), cursor: null, sent: 0, gone: 0 };
  }
  const list = await kv.list({ prefix: "psub:", limit: PUSH_BATCH, cursor: job.cursor || undefined });
  const text = JSON.stringify(job.msg);
  await Promise.all(list.keys.map(async (k) => {
    const sub = await kv.get(k.name, "json");
    if (!sub) return;
    try {
      const st = await sendPush(env, v, sub, text);
      if (st === 404 || st === 410) { await kv.delete(k.name); job.gone++; } else if (st < 300) job.sent++;
      else console.log("push", st, new URL(sub.endpoint).hostname);
    } catch (e) { console.log("push error", e && e.message); }
  }));
  if (list.list_complete) { await kv.delete("push:job"); return json({ ok: true, done: true, sent: job.sent, gone: job.gone, msg: job.msg }); }
  job.cursor = list.cursor; await kv.put("push:job", JSON.stringify(job), { expirationTtl: 3600 });
  return json({ ok: true, more: true, sent: job.sent });
}

// ── 노래방 순위 ──
// 등록 하나가 KV 열쇠 하나다: "rk:a:"(역대) 와 "rk:m:2026-12:"(그달). 점수가 높은 순, 같으면 먼저 부른 순으로 늘어서게 이름을 짓는다.
// 여럿이 한꺼번에 올려도 잃지 않도록 열쇠를 먼저 쓰고, 보여 줄 표 "rk:doc" 는 열쇠를 다시 훑어서 만든다.
// 점수는 부른 기기에서 내므로 완전히 믿을 수는 없다. 노래를 시작할 때 받은 표(ticket)가 있어야 하고, 너무 빨리 끝난 것과 한 표를 두 번 쓰는 것은 막는다.
const RANK_ROWS = 100, RANK_MIN = 45, BAD = /씨발|시발|씨빨|ㅅㅂ|병신|ㅂㅅ|개새|지랄|좆|존나|보지|자지|섹스|창녀|걸레|느금|니애미|니미|엠창|한남충|김치녀|장애인|fuck|shit|bitch|sex|porn|nigg|http|www\.|\.com|\.kr|카톡|텔레/i;
const rankMonth = (t = Date.now()) => new Date(t + 9 * 3600e3).toISOString().slice(0, 7); // 한국 시각의 달
const rankSign = async (env, s) => hex(await crypto.subtle.sign("HMAC", await key(env, "sign"), enc.encode("rank:" + s))).slice(0, 32);
function rankName(x) {
  const n = String(x ?? "").normalize("NFC").replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u2069\ufeff<>]/g, "").replace(/\s+/g, " ").trim();
  if (!n || [...n].length > 10 || n.length > 30 || !/[\p{L}\p{N}]/u.test(n)) throw new Fail(400, "이름은 1~10자로 적어 주세요.");
  if (BAD.test(n.replace(/[\s\d_.\-~!*]/g, "")) || BAD.test(n)) throw new Fail(400, "그 이름은 쓸 수 없어요. 다른 이름으로 적어 주세요.");
  return n;
}
async function rankBuild(kv, add, skip) {
  const m = rankMonth(), read = async (prefix, yes) => {
    const l = (await kv.list({ prefix, limit: 400 })).keys.filter((k) => k.metadata).map((k) => ({ ...k.metadata })); if (add && yes && !l.some((r) => r.i === add.i)) l.push(add);
    const seen = new Set(); return l.filter((r) => r.i !== skip).sort((a, b) => b.p - a.p || a.t - b.t).filter((r) => { const k = [r.n, r.s, r.d].join("|"); return !seen.has(k) && seen.add(k); }).slice(0, RANK_ROWS); // 한 사람의 같은 곡은 가장 높은 점수만
  };
  const [month, all] = await Promise.all([read(`rk:m:${m}:`, add && rankMonth(add.t) === m), read("rk:a:", true)]), doc = { m, month, all };
  await kv.put("rk:doc", JSON.stringify(doc)); return doc;
}
const rankView = (doc) => { const f = (l) => l.map(({ i, n, s, p, t }) => ({ i, n, s, p, t })), m = rankMonth(); return { m, month: doc && doc.m === m ? f(doc.month) : [], all: doc ? f(doc.all) : [] }; };
async function rank(req, env, path) {
  const kv = env.BUNNY_KV, w = `${req.method} ${path[1] || ""}`;
  if (w === "GET ") return json(rankView(await kv.get("rk:doc", "json")));
  const b = await req.json().catch(() => ({}));
  if (w === "POST start") { const s = String(b.song || ""); if (!/^[0-9a-f]{1,8}$/.test(s)) throw new Fail(400, "잘못된 요청이에요."); const t = `${s}.${Date.now().toString(36)}.${rand(8, "abcdefghjkmnpqrstuvwxyz23456789")}`; return json({ ticket: `${t}.${await rankSign(env, t)}` }); }
  if (w === "POST del") {
    if ((await whoami(req, env))?.role !== "owner") throw new Fail(403, "운영자만 할 수 있어요.");
    const id = String(b.id || ""), doc = (await kv.get("rk:doc", "json")) || { month: [], all: [] }, r = [...doc.month, ...doc.all].find((x) => x.i === id); if (!r) throw new Fail(404, "이미 지운 기록이에요.");
    const tail = `${999 - r.p}:${r.t.toString(36).padStart(9, "0")}:${r.i}`; await Promise.all([kv.delete("rk:a:" + tail), kv.delete(`rk:m:${rankMonth(r.t)}:${tail}`)]); return json({ ok: true, ...rankView(await rankBuild(kv, null, id)) });
  }
  if (w === "POST ") {
    const m = /^([0-9a-f]{1,8})\.([0-9a-z]{7,10})\.([a-z0-9]{8})\.([0-9a-f]{32})$/.exec(String(b.ticket || "")), p = b.score;
    if (!m || !(await same(m[4], await rankSign(env, `${m[1]}.${m[2]}.${m[3]}`)))) throw new Fail(400, "이 노래는 등록할 수 없어요. 다시 불러 주세요.");
    const at = parseInt(m[2], 36), age = (Date.now() - at) / 1000; if (!Number.isInteger(p) || p < 1 || p > 100 || age < RANK_MIN) throw new Fail(400, "노래를 끝까지 불러야 등록할 수 있어요."); if (age > 3 * 3600) throw new Fail(410, "부른 지 오래돼서 등록할 수 없어요.");
    const n = rankName(b.name), ip = "rkip:" + (await sha("rk" + (req.headers.get("cf-connecting-ip") || "?"))).slice(0, 24), c = +(await kv.get(ip)) || 0; if (c >= 15) throw new Fail(429, "잠깐 사이에 너무 많이 등록했어요. 한 시간 뒤에 다시 해 주세요.");
    const doc = await kv.get("rk:doc", "json"); if (doc && [...doc.month, ...doc.all].some((x) => x.i === m[3])) throw new Fail(409, "이미 등록했어요.");
    const r = { i: m[3], n, s: m[1], p, t: at, d: (await sha("rkd" + String(b.device || "").slice(0, 60))).slice(0, 8) }, tail = `${999 - p}:${m[2].padStart(9, "0")}:${r.i}`;
    await Promise.all([kv.put("rk:a:" + tail, "", { metadata: r }), kv.put(`rk:m:${rankMonth(at)}:${tail}`, "", { metadata: r, expirationTtl: 70 * DAY }), kv.put(ip, String(c + 1), { expirationTtl: 3600 })]);
    return json({ ok: true, id: r.i, ...rankView(await rankBuild(kv, r)) });
  }
  throw new Fail(404, "없는 주소예요.");
}

// ── 주소별 처리 ──
async function handle(req, env, path) {
  const kv = env.BUNNY_KV, way = `${req.method} ${path[0] || ""}`;
  if (way === "GET health") return json({ ready: !missing(env).length, missing: missing(env) });
  // 노래방 "TV 되는 곡": 누구나 보고, 운영자 기기에서 찾은 곡만 더해진다 (karaoke.js 가 찾는 대로 보낸다)
  if (way === "GET tv") return json({ items: (kv && (await kv.get("tv", "json"))) || [] }, 200, { "cache-control": "public, max-age=30" });
  if (missing(env).length) throw new Fail(503, "아직 설정이 끝나지 않았어요: " + missing(env).join(", "));
  // 다른 사이트에서 몰래 보내는 요청 막기 (쿠키도 SameSite=Strict)
  if (req.method !== "GET" && req.headers.get("x-bunny") !== "1") throw new Fail(403, "잘못된 요청이에요.");

  if (path[0] === "push") { // 새 곡 알림: 누구나 구독, 보내기는 서버가 고른 새 소식만
    const w = `${req.method} ${path[1] || ""}`;
    if (w === "GET key") return json({ key: (await vapid(env)).pub });
    if (w === "POST sub") {
      const sub = cleanSub((await req.json()).sub), id = "psub:" + (await sha(sub.endpoint)).slice(0, 40);
      await kv.put(id, JSON.stringify(sub), { expirationTtl: 400 * DAY });
      return json({ ok: true });
    }
    if (w === "POST unsub") { const ep = String((await req.json()).endpoint || ""); if (ep) await kv.delete("psub:" + (await sha(ep)).slice(0, 40)); return json({ ok: true }); }
    if (w === "POST notify") return pushNotify(req, env);
    throw new Fail(404, "없는 주소예요.");
  }

  if (path[0] === "rank") return rank(req, env, path);

  if (path[0] === "castle" || path[0] === "rhythm") {
    const K = path[0];
    const w = `${req.method} ${path[1] || ""}`, c = (await kv.get(K, "json")) || {}, open = K === "castle", ready = !open || !!c.at;
    const boss = async () => { if ((await whoami(req, env))?.role !== "owner") throw new Fail(403, "운영자만 할 수 있어요."); };
    if (w === "GET state") { await boss(); return json({ password: !!c.hash, at: c.at || 0, sound: c.snd || 0 }); }
    if (w === "POST password" && open) {
      await boss();
      const pw = String((await req.json()).password || "").trim();
      if (pw.length < 4 || pw.length > 64) throw new Fail(400, "비밀번호는 4~64자로 정해 주세요.");
      c.salt = rand(20, "abcdefghjkmnpqrstuvwxyz23456789"); c.hash = await sha(`${K}:${c.salt}:${pw}`); c.v = Date.now();
      await kv.put(K, JSON.stringify(c));
      return json({ ok: true });
    }
    if (w === "POST pack") {
      await boss();
      const b = new Uint8Array(await req.arrayBuffer());
      if (b.length < 1000 || b.length > CASTLE_MAX * (K === "rhythm" ? 3 : 1) || new TextDecoder().decode(b.slice(0, 4)) !== "BNY1") throw new Fail(400, "스킨 그림 파일(.bunny)이 아니에요.");
      // 큐브 그림 묶음을 이 칸에 잘못 넣으면 있던 그림이 사라진다 → 받지 않는다
      let keys = []; try { keys = Object.keys(JSON.parse(new TextDecoder().decode(b.slice(8, 8 + new DataView(b.buffer).getUint32(4, true))))); } catch (_) { throw new Fail(400, "그림 파일이 깨졌어요. 다시 받아서 넣어 주세요."); }
      if (keys.includes("p0")) throw new Fail(400, "이건 바니 큐브 그림이에요. 위의 '큐브 그림' 칸에 넣어 주세요. 있던 그림은 그대로 두었어요.");
      await kv.put(K + ":pack", b); c.at = Date.now();
      await kv.put(K, JSON.stringify(c));
      return json({ ok: true });
    }
    if (w === "POST sound") { // 비파 소리 파일. 빈 내용을 보내면 지우고 기본 소리로
      await boss();
      const b = new Uint8Array(await req.arrayBuffer()), type = req.headers.get("content-type") || "";
      if (b.length > 1_500_000) throw new Fail(413, "소리 파일은 1.5MB 까지 넣을 수 있어요. 짧게 잘라 주세요.");
      if (b.length && !/^audio\/[\w.+-]+$/.test(type)) throw new Fail(400, "소리 파일(mp3·m4a·wav)이 아니에요.");
      if (b.length) { await kv.put(K + ":sound", b, { metadata: { type } }); c.snd = Date.now(); } else { await kv.delete(K + ":sound"); delete c.snd; }
      await kv.put(K, JSON.stringify(c));
      return json({ ok: true });
    }
    if (!ready) throw new Fail(404, "아직 준비 중인 스킨이에요.");
    if (w === "POST open" && open) {
      const ip = "cfail:" + (req.headers.get("cf-connecting-ip") || "?"), n = +(await kv.get(ip)) || 0;
      if (n >= 10) throw new Fail(429, "여러 번 틀려서 잠시 막혔어요. 15분 뒤에 다시 해 주세요.");
      const pw = String((await req.json()).password || "").trim().slice(0, 64);
      if (!(await same(await sha(`${K}:${c.salt}:${pw}`), c.hash))) { await kv.put(ip, String(n + 1), { expirationTtl: 900 }); throw new Fail(401, "비밀번호가 맞지 않아요."); }
      return json({ ok: true }, 200, { "set-cookie": await castleCookie(env, c.v, K) });
    }
    if (w === "GET sound") {
      if (!open && !(await beatOk(req, env)) && (await whoami(req, env))?.role !== "owner") throw new Fail(401, "회원증이 필요해요.");
      if (!c.snd) return json({ none: true });
      const { value, metadata } = await kv.getWithMetadata(K + ":sound", { type: "stream" });
      if (!value) return json({ none: true });
      return new Response(value, { headers: { "content-type": metadata?.type || "audio/mpeg", "cache-control": "private, no-store", "x-content-type-options": "nosniff" } });
    }
    if (w === "GET ") {
      if (!open && !(await beatOk(req, env)) && (await whoami(req, env))?.role !== "owner") throw new Fail(401, "회원증이 필요해요.");
      if (!c.at) return json({ none: true }); // 리듬게임: 그림을 아직 안 넣었으면 임시 모양으로
      const h = { "content-type": "application/octet-stream", "cache-control": "private, no-cache", etag: `"${c.at}"`, "x-content-type-options": "nosniff" };
      if ((req.headers.get("if-none-match") || "").includes(String(c.at))) return new Response(null, { status: 304, headers: h });
      const pack = await kv.get(K + ":pack", { type: "stream" });
      if (!pack) throw new Fail(404, "아직 준비 중인 스킨이에요.");
      return new Response(pack, { headers: h });
    }
    throw new Fail(404, "없는 주소예요.");
  }

  // 바니 큐브의 캐릭터 그림 묶음. 운영자로 들어온 기기와 운영자가 승인한 회원증으로 들어온 기기에만 준다. 다른 사람은 원래 노트로 게임을 하고, 그림이 있는지도 모른다
  // KV "cubepics" = { at }, "cubepics:pack" = 묶음(BNY1), "cubepics:cards" = 승인한 회원증 ["아이디:사람 표", ...]
  if (path[0] === "cubepics") {
    const w = `${req.method} ${path[1] || ""}`, owner = (await whoami(req, env))?.role === "owner", c = (await kv.get("cubepics", "json")) || {};
    // 게임 룸 회원증: 가입은 누구나 하고, 관리자 화면에서 승인한 회원증에만 그림을 준다 (functions/play.js 의 member 와 같은 확인)
    const m = /^([a-z0-9]{4,12})\.([0-9a-f]{40})$/.exec(req.headers.get("x-card") || ""), a = m && (await kv.get("play:" + m[1], "json")), card = a && a.tok?.includes((await sha(m[2])).slice(0, 32)) ? m[1] + ":" + a.u : "" /* 지운 아이디를 남이 다시 만들어도 안 열리게 사람 표까지 본다 */, cards = (await kv.get("cubepics:cards", "json")) || [];
    if (!owner && w !== "GET ") throw new Fail(403, "운영자만 할 수 있어요.");
    if (!owner && !(card && cards.includes(card))) return json({ none: true });
    if (w === "GET state") return json({ at: c.at || 0, n: c.n || 0 });
    // 가입한 사람 목록 (새로 가입한 순서). 많으면 아이디 앞 글자로 찾는다
    if (w === "GET people") {
      const q = (new URL(req.url).searchParams.get("q") || "").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 12), l = await kv.list({ prefix: "play:" + q, limit: 500 });
      const all = await Promise.all(l.keys.map(async ({ name }) => { const p = await kv.get(name, "json"), id = name.slice(5); return p && { id, nick: p.nick, at: p.at || 0, on: cards.includes(id + ":" + p.u) }; }));
      return json({ people: all.filter(Boolean).sort((x, y) => y.at - x.at), more: !l.list_complete });
    }
    if (w === "POST allow") {
      const b = await req.json(), id = String(b.id || "").toLowerCase(), p = /^[a-z0-9]{4,12}$/.test(id) && (await kv.get("play:" + id, "json")); if (!p) throw new Fail(404, "없는 아이디예요.");
      const rest = cards.filter((x) => x.split(":")[0] !== id); await kv.put("cubepics:cards", JSON.stringify(b.on ? [id + ":" + p.u, ...rest] : rest)); return json({ ok: true, nick: p.nick, on: !!b.on });
    }
    if (w === "POST pack") {
      const b = new Uint8Array(await req.arrayBuffer()); let n = 0;
      if (b.length < 1000 || b.length > 20_000_000 || new TextDecoder().decode(b.slice(0, 4)) !== "BNY1") throw new Fail(400, "그림 묶음 파일(.bunny)이 아니에요.");
      try { n = Object.keys(JSON.parse(new TextDecoder().decode(b.slice(8, 8 + new DataView(b.buffer).getUint32(4, true))))).filter((k) => /^p\d+$/.test(k)).length; } catch (_) {}
      if (!n) throw new Fail(400, "큐브 그림 묶음이 아니에요. cube-pictures.bunny 를 골라 주세요.");
      await kv.put("cubepics:pack", b); await kv.put("cubepics", JSON.stringify({ ...c, at: Date.now(), n })); return json({ ok: true, n });
    }
    if (w === "POST clear") { delete c.at; delete c.n; await kv.delete("cubepics:pack"); await kv.put("cubepics", JSON.stringify(c)); return json({ ok: true }); }
    if (w === "GET ") {
      if (!c.at) return json({ gone: true });
      if (new URL(req.url).searchParams.get("at") === String(c.at)) return json({ same: true });
      const pack = await kv.get("cubepics:pack", { type: "stream" }); if (!pack) return json({ none: true });
      return new Response(pack, { headers: { "content-type": "application/octet-stream", "cache-control": "private, no-store", "x-at": String(c.at), "x-content-type-options": "nosniff" } });
    }
    throw new Fail(404, "없는 주소예요.");
  }

  if (way === "POST login") {
    const ip = "fail:" + (req.headers.get("cf-connecting-ip") || "?"), n = +(await kv.get(ip)) || 0;
    if (n >= 10) throw new Fail(429, "여러 번 틀려서 잠시 막혔어요. 15분 뒤에 다시 해 주세요.");
    const b = await req.json(), pw = String(b.password || "").slice(0, 200), name = String(b.name || "").slice(0, 60);
    let who = null;
    if (b.owner) { if (await same(pw, env.ADMIN_PASSWORD)) who = { r: "owner" }; }
    else {
      const a = await kv.get("acct:" + name, "json"), code = pw.toLowerCase().replace(/[^a-z0-9]/g, "");
      if (a && a.on && (await same(await sha(`code:${name}:${code}`), a.hash))) who = { r: "producer", n: name, v: a.v };
    }
    if (!who) { await kv.put(ip, String(n + 1), { expirationTtl: 900 }); throw new Fail(401, b.owner ? "비밀번호가 맞지 않아요." : "이름이나 코드가 맞지 않아요."); }
    return json({ ok: true }, 200, { "set-cookie": await cookieFor(env, who) });
  }
  if (way === "POST logout") return json({ ok: true }, 200, { "set-cookie": "bunny=; Path=/api; HttpOnly; Secure; SameSite=Strict; Max-Age=0" });

  const me = await whoami(req, env);
  if (way === "GET me") return json({ role: me ? me.role : null });
  if (!me) throw new Fail(401, "로그인이 필요해요.");
  const owner = me.role === "owner", onlyOwner = () => { if (!owner) throw new Fail(403, "운영자만 할 수 있어요."); };

  if (way === "POST play") { // 게임 룸 계정(functions/play.js): 비밀번호를 잊은 사람에게 새 번호를 정해 준다. 로그인된 기기는 모두 풀린다
    onlyOwner(); const b = await req.json(), id = String(b.id || "").trim().toLowerCase(), pin = String(b.pin || ""), a = /^[a-z0-9]{4,12}$/.test(id) && (await kv.get("play:" + id, "json")); if (!a) throw new Fail(404, "없는 아이디예요."); if (!/^\d{4}$/.test(pin)) throw new Fail(400, "비밀번호는 숫자 4자리예요.");
    a.salt = hex(crypto.getRandomValues(new Uint8Array(8))); a.pin = await sha(`play:${a.salt}:${pin}`); a.tok = []; await kv.put("play:" + id, JSON.stringify(a)); await kv.delete("pfail:" + id); return json({ ok: true, nick: a.nick });
  }
  if (way === "GET state") {
    const [lib, list, people] = await Promise.all([library(env), kv.list({ prefix: "sub:", limit: 1000 }), owner ? kv.list({ prefix: "acct:" }) : null]);
    const subs = (await Promise.all(list.keys.filter((k) => owner || k.metadata?.by === tag(me.name)).sort((x, y) => (y.metadata?.status === "pending") - (x.metadata?.status === "pending")).slice(0, 40).map(async (k) => { const s = await kv.get(k.name, "json"); return s && { id: k.name.slice(4), ...s }; }))).filter((s) => s && (owner || s.by === me.name));
    const accounts = people && (await Promise.all(people.keys.map(async (k) => { const a = await kv.get(k.name, "json"); return a && { name: k.name.slice(5), on: a.on, perms: a.perms }; }))).filter(Boolean);
    return json({
      me, subs, accounts, producers: owner ? [...new Set(Object.values(lib.producers))] : undefined,
      songs: [...lib.songs.values()].filter((s) => owner || s.producer === me.name).map((s) => ({
        title: s.title, producer: s.producer, ext: s.ext, locked: s.locked,
        src: s.locked ? null : `music/${encodeURIComponent(s.path)}?v=${s.sha.slice(0, 8)}`,
        lrc: s.lrc && !s.locked ? s.lrc.sha : null, cover: s.covers[0] ? `music/${encodeURIComponent(s.covers[0].path)}?v=${s.covers[0].sha.slice(0, 8)}` : null,
      })),
    });
  }
  if (way === "GET lyrics") { // 배포를 기다리지 않고 저장소의 지금 가사
    const song = (await library(env)).songs.get(new URL(req.url).searchParams.get("title"));
    if (!song || song.locked || (!owner && song.producer !== me.name)) throw new Fail(403, "내 곡만 볼 수 있어요.");
    if (!song.lrc) return json({ text: "" });
    const b = await gh(env, `git/blobs/${song.lrc.sha}`);
    return json({ text: new TextDecoder().decode(Uint8Array.from(atob(b.content.replace(/\s/g, "")), (c) => c.charCodeAt(0))) });
  }
  if (way === "POST files") {
    const q = new URL(req.url).searchParams, kind = q.get("kind"), ext = q.get("ext"), size = Number(req.headers.get("content-length"));
    if (!MAX[kind] || !(kind === "cover" ? ext === "jpg" : AUDIO_EXT.includes(ext))) throw new Fail(400, "올릴 수 없는 파일이에요.");
    if (!size || size > MAX[kind]) throw new Fail(413, kind === "audio" ? "음악 파일은 18MB 까지 올릴 수 있어요." : "이미지가 너무 커요.");
    if (!owner) {
      const c = `day:${me.name}:${Math.floor(Date.now() / DAY / 1000)}`, n = +(await kv.get(c)) || 0;
      if (n >= 40) throw new Fail(429, "오늘은 파일을 더 올릴 수 없어요.");
      await kv.put(c, String(n + 1), { expirationTtl: 2 * DAY });
    }
    const id = crypto.randomUUID();
    await kv.put("file:" + id, req.body, { expirationTtl: 30 * DAY, metadata: { by: tag(me.name), kind, ext, size } });
    return json({ id });
  }
  if (way === "GET files") {
    const { value, metadata } = await kv.getWithMetadata("file:" + path[1], { type: "stream" });
    if (!value || (!owner && metadata.by !== tag(me.name))) throw new Fail(404, "파일이 없어요.");
    return new Response(value, { headers: { "content-type": "text/plain", "cache-control": "no-store", "x-content-type-options": "nosniff" } });
  }
  if (way === "POST subs" && !path[1]) {
    const b = await req.json(), s = { type: b.type, title: b.type === "new" ? cleanTitle(b.title) : String(b.title || ""), by: me.name, role: me.role, at: Date.now(), status: "pending", note: String(b.note || "").slice(0, 300) };
    if (!["new", "edit", "delete"].includes(s.type)) throw new Fail(400, "잘못된 요청이에요.");
    if (s.type === "new") {
      s.producer = owner ? String(b.producer || "").normalize("NFC").trim().slice(0, 40) : me.name;
      s.title = cleanTitle(stripProducer(s.title, [s.producer, ...Object.values((await library(env)).producers)]));
    }
    if (b.lyrics != null && s.type !== "delete") {
      s.lyrics = String(b.lyrics).replace(/\r\n?/g, "\n").replace(/\u0000/g, "").trim();
      if (s.lyrics.length > 60000) throw new Fail(413, "가사가 너무 길어요.");
      if (s.lyrics) s.lyrics += "\n"; else if (s.type === "new") delete s.lyrics;
    }
    for (const kind of ["audio", "cover"]) if (b[kind] && s.type !== "delete") {
      const { metadata: m } = await kv.getWithMetadata("file:" + String(b[kind]), { type: "stream" }).then((r) => { r.value?.cancel(); return r; });
      if (!m || m.kind !== kind || m.by !== tag(me.name)) throw new Fail(400, "올린 파일을 찾지 못했어요. 다시 올려 주세요.");
      s[kind] = { id: String(b[kind]), ext: m.ext, size: Math.floor(m.size * 0.75) };
    }
    check(me, s, await library(env));
    const id = `${String(9e15 - s.at).padStart(16, "0")}-${rand(6, "abcdefghjkmnpqrstuvwxyz23456789")}`;
    if (owner) { await publish(env, s, me.name); await drop(env, s); return json({ ok: true, live: true }); } // 운영자가 한 것은 바로 반영
    const mine = (await kv.list({ prefix: "sub:", limit: 1000 })).keys.filter((k) => k.metadata?.by === tag(me.name) && k.metadata.status === "pending").length;
    if (mine >= MAX_PENDING) throw new Fail(429, `승인을 기다리는 신청이 ${MAX_PENDING}개예요. 처리된 뒤에 다시 올려 주세요.`);
    await kv.put("sub:" + id, JSON.stringify(s), { expirationTtl: 60 * DAY, metadata: { by: tag(me.name), status: "pending" } });
    return json({ ok: true, id });
  }
  if (way === "POST subs") {
    const id = path[1], act = path[2], s = /^[\w-]{10,40}$/.test(id) && (await kv.get("sub:" + id, "json"));
    if (!s || (!owner && s.by !== me.name)) throw new Fail(404, "신청을 찾지 못했어요.");
    if (s.status !== "pending") throw new Fail(409, "이미 처리된 신청이에요.");
    if (act === "cancel" && s.by === me.name) { await drop(env, s); await kv.delete("sub:" + id); return json({ ok: true }); }
    onlyOwner();
    if (act === "approve") { await publish(env, s, me.name); s.status = "approved"; }
    else if (act === "reject") { s.status = "rejected"; s.reason = String((await req.json()).reason || "").slice(0, 300); }
    else throw new Fail(400, "잘못된 요청이에요.");
    s.done = Date.now();
    await kv.put("sub:" + id, JSON.stringify({ ...s, lyrics: undefined }), { expirationTtl: 60 * DAY, metadata: { by: tag(s.by), status: s.status } });
    await drop(env, s);
    return json({ ok: true });
  }
  if (way === "POST tv") {
    onlyOwner();
    const b = await req.json(), all = new Map(((await kv.get("tv", "json")) || []).map((v) => [v[0], v])), had = all.size;
    for (const v of Array.isArray(b.items) ? b.items.slice(0, 5000) : []) {
      if (!Array.isArray(v) || !/^[\w-]{11}$/.test(v[0]) || !String(v[1] || "").trim() || all.size >= 5000) continue;
      if (!all.has(v[0])) all.set(v[0], [v[0], ...[1, 2, 3].map((i) => String(v[i] || "").slice(0, 120))]);
    }
    if (all.size !== had) await kv.put("tv", JSON.stringify([...all.values()]));
    return json({ ok: true, total: all.size, added: all.size - had });
  }
  if (way === "POST accounts") {
    onlyOwner();
    const b = await req.json(), name = String(b.name || "").normalize("NFC").trim();
    if (!name || name.length > 40 || name === "운영자") throw new Fail(400, "이름은 1~40자로 적어 주세요.");
    const a = (await kv.get("acct:" + name, "json")) || { on: true, v: 0, perms: Object.fromEntries(PERMS.map((p) => [p, true])) };
    let code;
    if (b.newCode || !a.hash) { // 코드는 만들 때 한 번만 보여 주고, 서버에는 해시만 남긴다
      code = rand(15, "abcdefghjkmnpqrstuvwxyz23456789");
      a.hash = await sha(`code:${name}:${code}`); a.v = Date.now(); code = code.match(/.{5}/g).join("-");
    }
    if (typeof b.on === "boolean") a.on = b.on;
    if (b.perms) for (const p of PERMS) if (typeof b.perms[p] === "boolean") a.perms[p] = b.perms[p];
    await kv.put("acct:" + name, JSON.stringify(a));
    return json({ ok: true, code, account: { name, on: a.on, perms: a.perms } });
  }
  throw new Fail(404, "없는 주소예요.");
}
export async function onRequest({ request, env, params }) {
  try { return await handle(request, env, [].concat(params.path || [])); }
  catch (e) {
    if (e instanceof Fail) return json({ error: e.message }, e.status);
    console.log("error", e && e.stack);
    return json({ error: "서버에서 문제가 생겼어요. 잠시 뒤 다시 해 주세요." }, 500);
  }
}
