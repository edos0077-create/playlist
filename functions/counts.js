// 하트·재생 횟수 모음 — index.html 이 켜질 때 한 번에 받아 간다. 답은 { v: { 카운터 키: 숫자 } }
// 카운터 서비스(Abacus)는 한 곳에서 10초에 30번까지만 답해 줘서, 곡마다 따로 물으면(곡 수 × 3) 폰에서는 숫자가 늦거나 빠진다.
// 여기서 조금씩(오래된 것부터) 물어 KV 의 "counts" 에 모아 둔다. KV 는 하루 1,000번까지만 쓸 수 있어 6분에 한 번만 고친다.
const API = "https://abacus.jasoncameron.dev/get/naemain-playlist-k7q2/", EVERY = 6 * 60000, BATCH = 24, LIKE_EPOCH = "1222"; // index.html 의 LIKE_NS·LIKE_EPOCH 와 같아야 한다
const json = (data, age) => new Response(JSON.stringify(data), { headers: { "content-type": "application/json; charset=utf-8", "cache-control": age ? `public, max-age=${age}` : "no-store", "x-content-type-options": "nosniff" } });
const hash = (s) => { let h = 0x811c9dc5; for (const c of new TextEncoder().encode(s)) { h ^= c; h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16); };

async function keysOf(request, env) {
  const get = async (f) => { const u = new URL("/" + f, request.url), r = await (env.ASSETS ? env.ASSETS.fetch(u) : fetch(u)); if (!r.ok) throw new Error(f); return r.json(); };
  const [list, songs] = await Promise.all([get("playlist.json"), get("songs.json").catch(() => ({ songs: [] }))]);
  const played = new Map(songs.songs.map((s) => [s.id, String(s.played).split("/").pop()])); // 새 카운터로 옮긴 곡도 있다 (PLAY_MOVED)
  return (list.tracks || []).flatMap((t) => { const id = hash(t.src); return [played.get(id) || "p-" + id, `h${LIKE_EPOCH}-${id}`, `x${LIKE_EPOCH}-${id}`]; });
}

async function refresh(request, env, old) {
  const keys = await keysOf(request, env), c = {};
  for (const k of keys) if (old.c[k]) c[k] = old.c[k]; // 지운 곡은 뺀다
  const due = keys.map((k, i) => [k, c[k] ? c[k][1] : 0, i]).sort((a, b) => a[1] - b[1] || a[2] - b[2]).slice(0, BATCH), now = Date.now();
  await Promise.all(due.map(async ([k]) => {
    try {
      const r = await fetch(API + k, { signal: AbortSignal.timeout(8000) }), n = r.status === 404 ? 0 : r.ok ? (await r.json()).value : null;
      if (typeof n === "number") c[k] = [Math.max(n, c[k] ? c[k][0] : 0), now]; // 카운터는 늘기만 한다
    } catch (_) {}
  }));
  const full = keys.every((k) => c[k]), tries = (old.tries || 0) + 1;
  await env.BUNNY_KV.put("counts", JSON.stringify({ at: full || tries > 12 ? now : now - EVERY + 15000, tries: full ? 0 : tries, c })); // 처음 다 모을 때까지는 15초마다 (안 되면 12번까지만)
}

export async function onRequestGet({ request, env, waitUntil }) {
  if (!env.BUNNY_KV) return json({ v: {} });
  try {
    const old = (await env.BUNNY_KV.get("counts", "json")) || { at: 0, c: {} }, lock = new Request(new URL("/counts?lock", request.url));
    if (Date.now() - old.at > EVERY && !(await caches.default.match(lock))) {
      await caches.default.put(lock, json({}, 14)); // 여러 사람이 한꺼번에 열어도 한 번만
      waitUntil(refresh(request, env, old).catch(() => {}));
    }
    return json({ v: Object.fromEntries(Object.entries(old.c).map(([k, v]) => [k, v[0]])) }, 10);
  } catch (_) { return json({ v: {} }); }
}
