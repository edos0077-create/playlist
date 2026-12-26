// 플레이리스트 서비스 워커
// - 페이지·playlist.json·가사(.lrc): 네트워크 먼저, 안 되면 저장본 (새 곡이 바로 보이도록)
// - 커버·아이콘·글꼴: 저장본 먼저 (파일 주소에 ?v= 가 붙어 바뀌면 새로 받음)
// - 음악(mp3)·좋아요 카운터: 건드리지 않음 (구간 이동·실시간 숫자 유지)
const VERSION = "v170";
const SHELL = `shell-${VERSION}`;
const ASSETS = `assets-${VERSION}`;
const PRECACHE = ["./", "index.html", "playlist.json", "cover.jpg", "bunny.jpg", "manifest.webmanifest", "skins.css", "icons/icon-192.png?v=2", "icons/icon-512.png?v=2"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(SHELL).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== SHELL && k !== ASSETS).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

const isAudio = (url, req) => req.destination === "audio" || /\.(mp3|m4a|ogg|wav)$/i.test(url.pathname);

async function networkFirst(req) {
  const cache = await caches.open(SHELL);
  try {
    const res = await fetch(req);
    if (res.ok) cache.put(req, res.clone());
    return res;
  } catch (err) {
    const hit = await cache.match(req, { ignoreSearch: req.mode === "navigate" });
    if (hit) return hit;
    if (req.mode === "navigate") return (await cache.match("./")) || (await cache.match("index.html"));
    throw err;
  }
}

async function cacheFirst(req) {
  const cache = await caches.open(ASSETS);
  const hit = await cache.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  // 없는 파일에는 서버가 첫 화면(HTML)을 대신 보내므로, 그림 자리에 그것이 저장되지 않게 한다
  if ((res.ok && !/text\/html/.test(res.headers.get("content-type") || "")) || res.type === "opaque") cache.put(req, res.clone());
  return res;
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || req.headers.has("range")) return;
  const url = new URL(req.url);
  if (isAudio(url, req)) return;

  const sameOrigin = url.origin === self.location.origin;
  if (sameOrigin && (req.mode === "navigate" || /\/playlist\.json$|\.lrc$|\.webmanifest$|\.css$/i.test(url.pathname))) {
    e.respondWith(networkFirst(req));
  } else if (sameOrigin && /\.(jpe?g|png|webp|gif|svg)$/i.test(url.pathname)) {
    e.respondWith(cacheFirst(req));
  } else if (url.hostname === "cdn.jsdelivr.net") {
    e.respondWith(cacheFirst(req));
  }
});

// ── 새 곡 알림 (웹 푸시): 서버가 보낸 소식을 알림으로 띄우고, 누르면 그 곡이 있는 플레이어를 연다 ──
self.addEventListener("push", (e) => {
  let m = {};
  try { m = e.data ? e.data.json() : {}; } catch (_) { m = { title: "바니플레이어", body: e.data ? e.data.text() : "" }; }
  const url = new URL(m.id ? `./?at=${encodeURIComponent(m.id)}` : "./", self.registration.scope).href;
  e.waitUntil(self.registration.showNotification(m.title || "🎵 새 곡이 올라왔어요", {
    body: m.body || "", icon: m.cover || "icons/icon-192.png", badge: "icons/icon-192.png", image: m.cover || undefined,
    tag: m.tag || "news", renotify: true, data: { url },
  }));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || self.registration.scope;
  e.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const w of wins) if (new URL(w.url).origin === self.location.origin && "navigate" in w) { await w.focus(); return w.navigate(url); }
    return self.clients.openWindow(url);
  })());
});
