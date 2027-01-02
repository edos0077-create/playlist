// TJ 노래방 공식 유튜브 채널의 곡 — karaoke.html 이 쓴다. 답은 { items: [{ id, title, out?: 유튜브에서만 재생 }] }
//   /tj?q=검색어     곡 찾기 (일주일 저장)
//   /tj?list=hot    요즘 인기: TJ가 매주 고치는 "인기곡 20" 재생목록 (3시간 저장)
//   /tj?list=best   애창곡: 채널에서 조회수가 가장 많은 곡 (일주일 저장)
//   /tj?list=new    최신곡: 채널에 가장 최근에 올라온 곡 (1시간 저장)
//   /tj?list=xmas·medley·ost·ball   크리스마스·메들리·드라마 OST·야구 응원가: TJ의 재생목록 (하루 저장). OST 는 조회수가 많은 OST 곡을 앞에 더한다
//   /tj?list=all&p=쪽   채널에 올라온 곡 전체를 최근 것부터 50개씩, 답에 다음 쪽 번호 next 가 붙는다 (하루 저장, 한도 1만 쓴다)
// Cloudflare 설정의 YOUTUBE_KEY(YouTube Data API v3 키)가 있어야 한다. 없거나 하루 한도(찾기 약 100번)를 넘으면 { off: true } 를 주고,
// 화면은 유튜브의 TJ 채널로 바로 보낸다.
const CHANNEL = "UCZUhx8ClCv6paFW7qi3qljg", HOT = "PL5rkMpxC5Ex-Pcr8KxI-CsPDbDMttQ8ZW", NEW = "UU" + CHANNEL.slice(2);
const PL = {
  hot: [HOT], new: [NEW], all: [NEW], xmas: ["PL5rkMpxC5Ex9oNiYHH9lrCJkEdqRksZ84"], medley: ["PL5rkMpxC5Ex8_-ZJRE2Eb_ZJPG1eFjqNh"], ball: ["PL5rkMpxC5Ex8SlZBaRjjxEZwneZjAR2lg"],
  ost: ["PL5rkMpxC5Ex8MW6EW7E7namVOU0e4dZPD", "PL5rkMpxC5Ex_nFO_GfV1zYYcIAW3ATC0P"], best: [], // ost: 폭싹 속았수다, 언젠가는 슬기로울 전공의생활
};
const AGE = { all: 86400, hot: 10800, new: 3600, best: 604800, ost: 604800, xmas: 86400, medley: 86400, ball: 86400 };
const json = (data, age) => new Response(JSON.stringify(data), { headers: { "content-type": "application/json; charset=utf-8", "cache-control": age ? `public, max-age=${age}` : "no-store", "x-content-type-options": "nosniff" } });
const text = (s) => s.replace(/&(#39|quot|amp|lt|gt);/g, (_, e) => ({ "#39": "'", quot: '"', amp: "&", lt: "<", gt: ">" })[e]);
const song = (t) => t.replace(/^\s*\[[^\]]*\]\s*/, "").replace(/\s*\/\s*TJ Karaoke.*$/i, "").replace(/\s/g, "").toLowerCase();

export async function onRequestGet({ request, env, waitUntil }) {
  const url = new URL(request.url).searchParams, list = Object.hasOwn(PL, url.get("list") || "") ? url.get("list") : "";
  const at = list === "all" && /^[\w-]{1,300}$/.test(url.get("p") || "") ? url.get("p") : ""; let next;
  const q = list ? "" : (url.get("q") || "").trim().toLowerCase().replace(/\s+/g, " ").slice(0, 60);
  if (!q && !list) return json({ items: [] });
  if (!env.YOUTUBE_KEY) return json({ off: true });
  if ((request.headers.get("sec-fetch-site") || "same-origin") !== "same-origin") return json({ off: true }); // 다른 사이트가 하루 한도를 쓰지 못하게
  const key = new Request(new URL(list ? "/tj?list=" + list + (at && "&p=" + at) : "/tj?q=" + encodeURIComponent(q), request.url)), hit = await caches.default.match(key);
  if (hit) return hit;
  const api = async (what, p) => { const r = await fetch(`https://www.googleapis.com/youtube/v3/${what}?` + new URLSearchParams({ ...p, key: env.YOUTUBE_KEY })); if (!r.ok) throw 0; return r.json(); };
  try {
    let found = [];
    if (!list || list === "best" || list === "ost") for (let page = 0, token; page < (list ? 2 : 1); page++) {
      const d = await api("search", { part: "snippet", type: "video", channelId: CHANNEL, ...(list ? { order: "viewCount", maxResults: "50", ...(list === "ost" && { q: "OST" }) } : { q, maxResults: "20" }), ...(token && { pageToken: token }) });
      found.push(...(d.items || []).filter((v) => v.id && v.id.videoId).map((v) => ({ id: v.id.videoId, title: text(v.snippet.title) })));
      if (!(token = d.nextPageToken)) break;
    }
    if (list === "ost") found = found.filter((v) => /OST/i.test(v.title));
    for (const playlistId of PL[list] || []) for (let page = 0, token = at; page < (list === "new" || list === "all" ? 1 : 3); page++) { // 한 번에 50곡, 한도 1만 쓴다
      const d = await api("playlistItems", { part: "snippet", playlistId, maxResults: "50", ...(token && { pageToken: token }) });
      found.push(...(d.items || []).map((v) => ({ id: v.snippet.resourceId.videoId, title: text(v.snippet.title) })));
      if (!(token = next = d.nextPageToken)) break;
    }
    if (list === "all") found = found.filter((v) => /^\s*\[TJ노래방/.test(v.title)); // 다른 버전도 모두
    else if (list) { // 노래만, 같은 곡의 다른 버전(남자키·멜로디제거 등)은 하나만
      const seen = new Set();
      found = found.filter((v) => /^\s*\[TJ노래방/.test(v.title) && (list === "medley" || !/^\s*\[[^\]]*메들리/.test(v.title)) && !seen.has(song(v.title)) && seen.add(song(v.title)));
    }
    if (list !== "all") for (let i = 0; i < found.length; i += 50) try { // 다른 사이트에서 틀 수 없다고 표시된 영상 (한도 1만 쓴다)
      const s = await api("videos", { part: "status", id: found.slice(i, i + 50).map((v) => v.id).join(",") });
      for (const v of s.items || []) if (v.status && v.status.embeddable === false) found.find((f) => f.id === v.id).out = true;
    } catch (_) {}
    if (list && list !== "all" && !found.length) return json({ off: true });
    const res = json({ items: found, ...(list === "all" && next && { next }) }, AGE[list] || 604800);
    waitUntil(caches.default.put(key, res.clone()));
    return res;
  } catch (_) { return json({ off: true }); }
}
