// TJ 노래방 공식 유튜브 채널에서 곡을 찾는다 — karaoke.html 이 쓴다:  /tj?q=검색어  →  { items: [{ id, title }] }
// Cloudflare 설정의 YOUTUBE_KEY(YouTube Data API v3 키)가 있어야 한다. 없거나 하루 한도(약 100번)를 넘으면 { off: true } 를 주고,
// 화면은 유튜브의 TJ 채널 검색으로 바로 보낸다. 같은 검색은 일주일 동안 저장본을 쓴다.
const CHANNEL = "UCZUhx8ClCv6paFW7qi3qljg";
const json = (data, age) => new Response(JSON.stringify(data), { headers: { "content-type": "application/json; charset=utf-8", "cache-control": age ? `public, max-age=${age}` : "no-store", "x-content-type-options": "nosniff" } });

export async function onRequestGet({ request, env, waitUntil }) {
  const q = (new URL(request.url).searchParams.get("q") || "").trim().toLowerCase().replace(/\s+/g, " ").slice(0, 60);
  if (!q) return json({ items: [] });
  if (!env.YOUTUBE_KEY) return json({ off: true });
  if ((request.headers.get("sec-fetch-site") || "same-origin") !== "same-origin") return json({ off: true }); // 다른 사이트가 하루 한도를 쓰지 못하게
  const key = new Request(new URL("/tj?q=" + encodeURIComponent(q), request.url)), hit = await caches.default.match(key);
  if (hit) return hit;
  const p = new URLSearchParams({ part: "snippet", type: "video", channelId: CHANNEL, maxResults: "20", q, key: env.YOUTUBE_KEY });
  try {
    const r = await fetch("https://www.googleapis.com/youtube/v3/search?" + p);
    if (!r.ok) return json({ off: true });
    const text = (s) => s.replace(/&(#39|quot|amp|lt|gt);/g, (_, e) => ({ "#39": "'", quot: '"', amp: "&", lt: "<", gt: ">" })[e]);
    const res = json({ items: ((await r.json()).items || []).map((v) => ({ id: v.id.videoId, title: text(v.snippet.title) })) }, 604800);
    waitUntil(caches.default.put(key, res.clone()));
    return res;
  } catch (_) { return json({ off: true }); }
}
