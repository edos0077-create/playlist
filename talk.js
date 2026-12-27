// 카카오톡 스킨: 친구(프로듀서) · 채팅 · 뮤직 · 더보기 와 대화창. 고를 때만 내려받는다. 모양은 talk.css, 그림은 scripts/talk.py
// 곡을 틀면 그 곡 프로듀서의 대화방과 단톡방에 가사가 말풍선으로 온다. 내가 쓴 글은 이 화면에만 있고 어디로도 보내지 않는다.
window.talkSkin = (d) => {
  const box = d.box, root = document.documentElement, V = "?v=1", audio = d.audio;
  const S = (p, w = 1.8) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`, F = (p) => `<svg viewBox="0 0 24 24" fill="currentColor">${p}</svg>`;
  const I = {
    friend: F('<circle cx="12" cy="7.6" r="4.6"/><path d="M3 21c0-4.8 4-7.4 9-7.4s9 2.6 9 7.4z"/>'), chat: F('<path d="M12 3C6.5 3 2 6.6 2 11c0 2.8 1.9 5.3 4.7 6.7l-.9 3.6 4.2-2.5c.6.1 1.3.2 2 .2 5.5 0 10-3.6 10-8s-4.500-8-10-8z"/>'),
    music: F('<path d="M9 4.500 20 2v13.600a3.400 3.400 0 1 1-2-3.100V6.800L11 8.400v9.700a3.400 3.400 0 1 1-2-3.100z"/>'), more: F('<circle cx="5" cy="12" r="2.100"/><circle cx="12" cy="12" r="2.100"/><circle cx="19" cy="12" r="2.100"/>'),
    find: S('<circle cx="10.500" cy="10.500" r="6.500"/><path d="m15.500 15.500 5 5"/>'), gear: S('<circle cx="12" cy="12" r="3.200"/><path d="M12 2.800v2.400M12 18.800v2.400M2.800 12h2.400M18.800 12h2.400M5.500 5.500l1.700 1.700M16.800 16.800l1.700 1.700M5.500 18.500l1.700-1.700M16.800 7.200l1.700-1.700"/>'),
    note: S('<path d="M9 18V5.500L19 3.500V16"/><circle cx="6.500" cy="18" r="2.500"/><circle cx="16.500" cy="16" r="2.500"/>'), back: S('<path d="m15 4-8 8 8 8"/>', 2), menu: S('<path d="M4 6.500h16M4 12h16M4 17.500h16"/>'), x: S('<path d="m5 5 14 14M19 5 5 19"/>'),
    plus: S('<path d="M12 4v16M4 12h16"/>', 2), smile: S('<circle cx="12" cy="12" r="9"/><path d="M8 14.200c1 1.600 2.400 2.400 4 2.400s3-.8 4-2.400M9 9.300v.8M15 9.300v.8"/>'), send: F('<path d="M12 4 4.500 11.500l1.600 1.600L10.900 8.400V20h2.200V8.400l4.800 4.700 1.600-1.600z"/>'), sharp: S('<path d="M9.500 4 7.500 20M16.500 4l-2 16M4.500 9h16M3.500 15h16"/>'),
    play: F('<path d="M7 4.500v15L20 12z"/>'), pause: F('<path d="M6 5h4v14H6zM14 5h4v14h-4z"/>'), next: F('<path d="M15.500 5H18v14h-2.500zM4 5.500v13L14.500 12z"/>'), prev: F('<path d="M6 5h2.500v14H6zM20 5.500v13L9.500 12z"/>'),
    heart: '<svg viewBox="0 0 24 24"><path d="M12 20.500S3.500 15.600 3.500 9.400A4.700 4.700 0 0 1 12 6.600a4.700 4.700 0 0 1 8.500 2.800c0 6.200-8.500 11.100-8.500 11.100z"/></svg>', share: S('<path d="M12 15V4M8 7.500 12 3.500l4 4M5 12v7.500h14V12"/>'), pin: F('<path d="M14.500 3 21 9.500l-1.500 1.200-1-.2-3.700 3.700.2 3.300-1.600 1.500-3.600-3.600L5 20.200 3.800 19l4.800-4.800L5 10.600 6.500 9l3.300.2 3.700-3.700-.2-1z"/>'),
    shuf: S('<path d="M3 7h3.500L16 17h4.500M3 17h3.500l2.700-2.900M13.300 9.800 16 7h4.500M18 4.500 20.500 7 18 9.500M18 14.500l2.500 2.500-2.500 2.500"/>'), rep: S('<path d="M4 11V9.500A2.500 2.500 0 0 1 6.500 7H20M17 4l3 3-3 3M20 13v1.500a2.500 2.500 0 0 1-2.500 2.500H4M7 20l-3-3 3-3"/>'), eq: S('<path d="M6 4v7M6 15v5M12 4v3M12 11v9M18 4v9M18 17v3M4 13h4M10 9h4M16 15h4"/>'),
    film: S('<rect x="3" y="5.500" width="12.500" height="13" rx="2"/><path d="m15.500 10.500 5.500-3v9l-5.500-3z"/>'), star: S('<path d="m12 3.500 2.600 5.400 5.900.8-4.300 4.100 1 5.900-5.200-2.800-5.200 2.800 1-5.900L3.500 9.700l5.900-.8z"/>'), moon: S('<path d="M20 14.500A8.500 8.500 0 1 1 9.500 4a7 7 0 0 0 10.500 10.500z"/>'), sun: S('<circle cx="12" cy="12" r="4"/><path d="M12 2.500v2M12 19.500v2M2.500 12h2M19.500 12h2M5.300 5.300l1.400 1.400M17.300 17.300l1.400 1.400M5.300 18.700l1.400-1.400M17.300 6.700l1.400-1.400"/>'),
    skin: S('<path d="M8 3.500 3 6.500l1.800 4L7 9.500V20h10V9.500l2.200 1L21 6.500l-5-3c-.6 1.700-2 2.700-4 2.700s-3.400-1-4-2.700z"/>'), bell: S('<path d="M6 16.500V11a6 6 0 0 1 12 0v5.500l1.500 2h-15zM10 21h4"/>'), wake: S('<rect x="7" y="2.500" width="10" height="19" rx="2.500"/><path d="M11 18.500h2"/>'), down: S('<path d="M12 4v11M8 11.500l4 4 4-4M5 19.500h14"/>'), mic: S('<rect x="9" y="2.500" width="6" height="11.500" rx="3"/><path d="M5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3.500"/>'),
    disc: S('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.500"/>'), pad: S('<path d="M7 7.500h10a5 5 0 0 1 4.700 6.600c-.8 2.600-3 3.700-4.700 1.900l-1.500-1.500h-7L7 16c-1.700 1.800-3.900.7-4.700-1.900A5 5 0 0 1 7 7.500zM8 10v3M6.500 11.500h3M15.500 10.500v.1M17.500 12.500v.1"/>'), key: S('<rect x="3" y="5" width="18" height="14" rx="1.500"/><path d="M8.500 5v8M15.500 5v8M12 13v6"/>'), img: S('<rect x="3" y="4.500" width="18" height="15" rx="2.500"/><circle cx="8.500" cy="9.500" r="1.600"/><path d="m4 17 5-4.500 3.500 3 3-2.500 4.500 4"/>'),
  };
  const h = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; kids.forEach((k) => k != null && e.append(k)); return e; };
  const ic = (k, cls = "") => { const e = h("span", "tk-i " + cls); e.innerHTML = I[k]; return e; };
  const btn = (cls, label, act, ...kids) => { const b = h("button", cls, ...kids); b.type = "button"; if (label) b.setAttribute("aria-label", label); b.addEventListener("click", (e) => { e.stopPropagation(); act(e); }); return b; };
  const pic = (src, cls) => { const i = new Image(); i.alt = ""; i.decoding = "async"; i.loading = "lazy"; i.className = cls; i.src = src; return i; };
  const clock = (t = new Date()) => `${t.getHours() < 12 ? "오전" : "오후"} ${t.getHours() % 12 || 12}:${String(t.getMinutes()).padStart(2, "0")}`;
  const when = (t) => new Date((+t.updated || +t.added || 0) * 1000), DAY = 864e5, same = (a, b) => a.toDateString() === b.toDateString();
  const day = (t) => `${t.getFullYear()}년 ${t.getMonth() + 1}월 ${t.getDate()}일 ${"일월화수목금토"[t.getDay()]}요일`;
  const ago = (t) => { const n = new Date(); return same(t, n) ? clock(t) : same(t, new Date(n - DAY)) ? "어제" : t.getFullYear() === n.getFullYear() ? `${t.getMonth() + 1}월 ${t.getDate()}일` : `${t.getFullYear()}. ${t.getMonth() + 1}. ${t.getDate()}.`; };

  // ── 이모티콘: 글자 사이에 넣는 작은 얼굴 "(하트)" 과 큰 바니, 그리고 이 기기에만 두는 내 이모티콘 ──
  const FACE = "방긋 폭소 반함 윙크 뽀뽀 엉엉 화남 놀람 부끄 졸림 으쓱 당황 고민 음악 신남 하트 최고 박수 음표 별".split(" "), BUN = "안녕 리듬 최고 감동 사랑 열정 박수 깜짝 응원 댄스 열창 폭소 쿨쿨 작업중 좋아요 축하".split(" ");
  const face = (k) => `skins/talk/f${k + 1}.webp${V}`, bun = (k) => `skins/talk/e${k + 1}.webp${V}`;
  const rich = (el, s) => { s.split(/(\([가-힣]+\))/).forEach((p) => { const k = FACE.indexOf(p.slice(1, -1)); if (p[0] === "(" && k >= 0) { const i = pic(face(k), "tk-face"); i.alt = p; i.loading = "eager"; el.append(i); } else if (p) el.append(p); }); return el; };
  const db = (mode, f) => new Promise((ok, no) => { const r = indexedDB.open("talk", 1); r.onupgradeneeded = () => r.result.createObjectStore("emo", { autoIncrement: true }); r.onerror = () => no(r.error); r.onsuccess = () => { const t = r.result.transaction("emo", mode), q = f(t.objectStore("emo")); t.oncomplete = () => { ok(q?.result); r.result.close(); }; t.onerror = () => no(t.error); }; });
  let mine = []; // [{ key, url }]
  const loadMine = async () => { try { const [k, v] = [await db("readonly", (s) => s.getAllKeys()), await db("readonly", (s) => s.getAll())]; mine.forEach((m) => URL.revokeObjectURL(m.url)); mine = k.map((key, i) => ({ key, url: URL.createObjectURL(v[i]) })); } catch (_) {} };
  const addMine = async (files) => {
    let n = 0; for (const f of files) try {
      let b = f; if (!(f.type === "image/gif" && f.size < 2e6)) { const m = await createImageBitmap(f), k = Math.min(1, 280 / Math.max(m.width, m.height)), c = document.createElement("canvas"); c.width = m.width * k; c.height = m.height * k; c.getContext("2d").drawImage(m, 0, 0, c.width, c.height); b = await new Promise((r) => c.toBlob(r, "image/webp", 0.9)); }
      await db("readwrite", (s) => s.add(b)); n++;
    } catch (_) {}
    await loadMine(); paintPanel(); d.toast(n ? `이모티콘 ${n}개를 넣었어요. 이 기기에만 저장돼요` : "넣을 수 없는 그림이에요");
  };

  // ── 친구와 대화방 ── 프로듀서의 말은 재미로 꾸민 글이다
  const ALL = "바니 프로듀서 단톡방", ME = "나", MEPIC = `skins/talk/e2.webp${V}`;
  const SAY = {
    "납땜보이": "오늘도 납땜하고 한 곡 (음악)", "레드라인": "가볍게, 조금 더 HIP하게", "핑마": "계절마다 한 줄씩 씁니다", "ZERO_KOLA": "Take a shower, Take a rest", "H": "AI는 병들고 내 일감만 늘어 (엉엉)",
  };
  const BYE = { "납땜보이": "눌러서 들어 보세요. 납땜 냄새 납니다 (폭소)", "레드라인": "이어폰 준비됐죠? (으쓱)", "핑마": "천천히 듣고 가세요 (방긋)", "ZERO_KOLA": "Press play (음표)", "H": "퇴근길에 하나 골라 봐요 (음악)" };
  const CHAT = [ // 단톡방: [누가, 글 | { card: 제목 } | { emo: 바니 번호 }]
    ["H", "다들 작업 어디까지 왔어요?"], ["납땜보이", "저는 납땜하다가 한 곡 뽑았습니다 (신남)"], ["납땜보이", { card: "납땜질로_갈아엎어" }], ["레드라인", "제목부터 세다ㅋㅋㅋ (폭소)"], ["레드라인", { emo: 11 }],
    ["핑마", "저는 눈 오는 날 쓴 곡이요"], ["핑마", { card: "눈이 눈 위에 눕는 동안" }], ["ZERO_KOLA", "이건 이어폰 끼고 들어야 함 (하트)"], ["H", "인정 (최고)"],
    ["ZERO_KOLA", "샤워하고 쉬면서 듣는 곡도 있어요"], ["ZERO_KOLA", { card: "Take a shower, Take a Rest" }], ["납땜보이", { emo: 1 }], ["H", "저는 밤에 듣기 좋은 걸로"], ["H", { card: "빛나는 밤의 히어로 (Ver.CityPop)" }], ["핑마", "시티팝 버전 좋다 (반함)"],
    ["레드라인", "그럼 분위기 바꿔서"], ["레드라인", { card: "가볍게,조금 더 HIP하게" }], ["납땜보이", "고개가 저절로 끄덕여짐 (음악)"], ["핑마", { emo: 9 }],
  ];
  const REACT = [{ emo: 0 }, "와 여기 좋다 (하트)", { emo: 1 }, "이 부분 제일 좋아함", { emo: 3 }, "소름 (놀람)", { emo: 8 }, "가사 누가 썼어요 (엉엉)", { emo: 9 }, "떼창 각 (신남)", { emo: 10 }, "(박수)(박수)(박수)", { emo: 2 }, "볼륨 올렸습니다 (으쓱)"];
  const HELLO = ["들어 줘서 고마워요 (하트)", "편하게 듣다 가세요 (방긋)", "다음 곡도 준비하고 있어요 (으쓱)", "오늘 기분은 어때요? 어울리는 곡 골라 드릴게요", "그 말 들으니 힘이 나네요 (신남)", { emo: 2 }, { emo: 4 }, { emo: 13 }];
  const T = () => d.tracks(), cover = (t) => d.cover(t), cur = () => { const i = d.cur(); return i >= 0 ? i : -1; };
  let friends = [], rooms = new Map(), seen = {}; // friends: [{ name, idx: 새 곡부터 }]
  try { seen = JSON.parse(localStorage.getItem("talkSeen") || "{}"); } catch (_) {}
  const pal = (n) => friends.find((f) => f.name === n), face0 = (n) => (n === ME ? MEPIC : pal(n) ? cover(T()[pal(n).idx[0]]) : MEPIC);
  const avatar = (n, cls = "") => {
    if (n !== ALL) return pic(face0(n), "tk-av " + cls);
    const g = h("span", "tk-av tk-four " + cls); friends.slice(0, 4).forEach((f) => g.append(pic(face0(f.name), ""))); return g;
  };
  const M = (who, x, at) => ({ who, ...(typeof x === "string" ? { text: x } : x), at });
  function make() { // 곡 목록에서 친구와 대화방을 만든다
    const g = new Map(); T().forEach((t, i) => { if (t.producer && (!d.single() || i === cur())) g.set(t.producer, [...(g.get(t.producer) || []), i]); });
    friends = [...g].map(([name, idx]) => ({ name, idx: idx.sort((a, b) => when(T()[b]) - when(T()[a])) })).sort((a, b) => a.name.localeCompare(b.name, "ko")); rooms = new Map();
    const news = T().map((t, i) => i).filter((i) => T()[i].producer).sort((a, b) => when(T()[b]) - when(T()[a]));
    if (friends.length > 1) {
      const at = when(T()[news[0]]), ago1 = new Date(at - DAY), ok = (c) => !c.card || T().some((t) => t.title === c.card);
      const msgs = CHAT.filter(([who, x]) => pal(who) && ok(x)).map(([who, x]) => M(who, x.card ? { card: T().findIndex((t) => t.title === x.card) } : x, ago1));
      news.slice(0, 2).reverse().forEach((i) => { const t = T()[i], o = friends.filter((f) => f.name !== t.producer); msgs.push(M(t.producer, t.updated ? "수정해서 다시 올렸어요 (방긋)" : "신곡 올렸어요! (신남)", when(t)), M(t.producer, { card: i }, when(t)), M(o[i % o.length].name, "바로 들으러 갑니다 (최고)", when(t)), M(o[(i + 1) % o.length].name, { emo: 15 }, when(t))); });
      rooms.set(ALL, { name: ALL, msgs, at });
    }
    friends.forEach((f) => {
      const msgs = [M(f.name, `안녕하세요, ${f.name}입니다 (방긋)`, when(T()[f.idx.at(-1)]))];
      f.idx.slice().reverse().forEach((i) => { const t = T()[i]; if (t.updated) msgs.push(M(f.name, "조금 고쳐서 다시 보내요", when(t))); msgs.push(M(f.name, { card: i }, when(t))); });
      msgs.push(M(f.name, d.single() ? "이 곡 한번 들어 보세요 (음표)" : BYE[f.name] || "듣고 싶은 곡을 눌러 주세요 (음표)", when(T()[f.idx[0]]))); rooms.set(f.name, { name: f.name, msgs, at: when(T()[f.idx[0]]) });
    });
  }
  const unread = (r) => (r.name === ALL ? friends.flatMap((f) => f.idx) : pal(r.name).idx).filter((i) => +when(T()[i]) > (seen[r.name] || Date.now() - 7 * DAY)).length;
  const last = (r) => { const live = liveOf(r) && lineNow; if (live) return "♪ " + live; const m = r.msgs.findLast((x) => !x.sys); return m.card != null ? `음악: ${T()[m.card].title}` : m.emo != null || m.my ? "(이모티콘)" : m.text; };
  const liveOf = (r) => { const i = cur(); return i >= 0 && !audio.paused && (r.name === ALL || r.name === T()[i].producer); };

  // ── 화면 뼈대 ──
  box.innerHTML = `<nav class="tk-tabs"></nav><section class="tk-main"><header class="tk-head"></header><div class="tk-body"></div><div class="tk-mini"></div></section><section class="tk-room"><header class="tk-head"></header><div class="tk-now"></div><div class="tk-msgs" role="log"></div><button class="tk-down" type="button" aria-label="맨 아래로" hidden></button><div class="tk-panel" hidden></div><form class="tk-write"></form></section><div class="tk-prof" hidden></div>`;
  const q = (s) => box.querySelector(s), tabs = q(".tk-tabs"), main = q(".tk-main"), head = q(".tk-main > .tk-head"), body = q(".tk-body"), mini = q(".tk-mini"), roomEl = q(".tk-room"), rhead = q(".tk-room > .tk-head"), now = q(".tk-now"), msgsEl = q(".tk-msgs"), downB = q(".tk-down"), panel = q(".tk-panel"), form = q(".tk-write"), prof = q(".tk-prof");
  downB.innerHTML = S('<path d="m5 9 7 7 7-7"/>', 2); downB.addEventListener("click", () => bottom(true));
  const wide = () => innerWidth >= 900; let tab = "chat", room = null, sort = "new", genre = "", word = "", finding = false;
  const TABS = [["friend", "친구"], ["chat", "채팅"], ["music", "뮤직"], ["more", "더보기"]];
  TABS.forEach(([k, n]) => { const b = btn("tk-tab", n, () => go(k), ic(k), h("small", "", n), h("em", "")); b.dataset.k = k; tabs.append(b); });
  const go = (k) => { tab = k; word = ""; finding = false; paint(); body.scrollTop = 0; };

  const play = (i, idx, label) => d.play(i, idx, label);
  const pill = (i) => { const t = T()[i], b = btn("tk-pill", `${t.title} 재생`, () => play(i), ic("note"), h("span", "", t.title)); b.dataset.now = i; return b; };
  function paint() {
    [...tabs.children].forEach((b) => { b.setAttribute("aria-current", String(b.dataset.k === tab)); if (b.dataset.k === "chat") { const n = [...rooms.values()].reduce((s, r) => s + (r.name === ALL ? 0 : unread(r)), 0); b.lastChild.textContent = n || ""; } });
    head.replaceChildren(h("h1", "", TABS.find(([k]) => k === tab)[1]), h("span", "tk-sp"));
    if (tab !== "more") head.append(btn("tk-hb", "찾기", () => { finding = !finding; word = ""; paint(); if (finding) body.querySelector("input")?.focus(); }, ic("find")));
    head.append(btn("tk-hb", "기본모드·다크모드 바꾸기", () => { d.mode(root.dataset.talk === "dark" ? "light" : "dark"); paint(); }, ic(root.dataset.talk === "dark" ? "sun" : "moon")), btn("tk-hb", "스킨 바꾸기", () => d.press("skinBtn"), ic("skin")));
    body.replaceChildren(); body.dataset.tab = tab;
    if (finding && tab !== "more") { const f = h("input", "tk-find"); f.type = "search"; f.placeholder = tab === "music" ? "곡·프로듀서 찾기" : "이름 찾기"; f.addEventListener("input", () => { word = f.value.trim().toLowerCase(); fill(); }); body.append(f); }
    body.append(h("div", "tk-fill")); fill(); light();
  }
  const hit = (s) => !word || s.toLowerCase().includes(word);
  function fill() { const w = body.querySelector(".tk-fill"); w.replaceChildren(); VIEW[tab](w); light(); }
  const VIEW = {
    friend(w) {
      if (!word) {
        const i = cur(), me = h("div", "tk-row tk-me", avatar(ME, "big"), h("div", "tk-t", h("b", "", ME), h("small", "", "탭 한 번으로 바로 듣는 플레이리스트"))); if (i >= 0) me.append(pill(i)); w.append(me);
        const up = friends.filter((f) => Date.now() - when(T()[f.idx[0]]) < 14 * DAY).sort((a, b) => when(T()[b.idx[0]]) - when(T()[a.idx[0]]));
        if (up.length) { const r = h("div", "tk-ups"); up.forEach((f) => { const b = btn("", `${f.name} 프로필`, () => openProf(f.name), avatar(f.name, "mid"), h("small", "", f.name)); if (Date.now() - when(T()[f.idx[0]]) < 7 * DAY) b.classList.add("dot"); r.append(b); }); w.append(h("h2", "", `업데이트한 친구 ${up.length}`), r); }
      }
      const L = friends.filter((f) => hit(f.name)); w.append(h("h2", "", `친구 ${L.length}`));
      L.forEach((f) => { const r = h("div", "tk-row", btn("tk-avb", `${f.name} 프로필`, () => openProf(f.name), avatar(f.name)), btn("tk-t", "", () => (wide() ? openRoom(f.name) : openProf(f.name)), h("b", "", f.name), rich(h("small", ""), SAY[f.name] || `곡 ${f.idx.length}개를 올렸어요`))); r.append(pill(f.idx[0])); w.append(r); });
    },
    chat(w) {
      [...rooms.values()].filter((r) => hit(r.name)).sort((a, b) => (b.name === ALL) - (a.name === ALL) || b.at - a.at).forEach((r) => {
        const n = unread(r), t = h("b", "", r.name); if (r.name === ALL) t.append(h("i", "", friends.length + 1), ic("pin", "s"));
        const b = btn("tk-row", `${r.name} 대화방`, () => openRoom(r.name), avatar(r.name), h("div", "tk-t", t, rich(h("small", ""), last(r))), h("div", "tk-r", h("time", "", liveOf(r) ? clock() : ago(r.at)), h("em", "", n || ""))); b.dataset.room = r.name; b.classList.toggle("on", r.name === room); w.append(b);
      });
    },
    music(w) {
      const chips = h("div", "tk-chips"), chip = (n, on, f) => { const b = btn("tk-chip", "", () => { f(); fill(); }, n); b.setAttribute("aria-pressed", String(on)); chips.append(b); };
      if (!word) {
        chip("최신순", sort === "new", () => { sort = "new"; }); chip("인기순", sort === "hot", () => { sort = "hot"; }); chip("좋아요순", sort === "like", () => { sort = "like"; });
        d.genres().forEach((g) => chip(g, genre === g, () => { genre = genre === g ? "" : g; }));
        w.append(h("div", "tk-two", btn("", "", () => d.playAll(false), ic("play"), "전체 재생"), btn("", "", () => d.playAll(true), ic("shuf"), "셔플"), btn("tk-hlb", "", () => d.press("hlBtn"), ic("star"), "하이라이트")), chips);
      }
      const ids = genre ? d.genreIdx(genre) : T().map((_, i) => i), key = { new: (t) => +when(t), hot: (t) => t.plays || 0, like: (t) => t.likes || 0 }[sort];
      ids.filter((i) => hit(T()[i].title + " " + (T()[i].producer || ""))).sort((a, b) => key(T()[b]) - key(T()[a])).forEach((i, n) => {
        const t = T()[i], r = h("div", "tk-row tk-song", btn("tk-t", `${t.title} 재생`, () => play(i, genre ? ids : null, genre ? "#" + genre : null), h("span", "tk-n", n + 1), pic(cover(t), "tk-cv"), h("span", "tk-tt", h("b", "", t.title), h("small", "", t.producer || ""))), like(i), btn("tk-hb s", "공유", () => d.share(t), ic("share"))); r.dataset.now = i; w.append(r);
      });
    },
    more(w) {
      const i = cur(), t = i >= 0 ? T()[i] : null, dark = root.dataset.talk === "dark";
      const card = h("div", "tk-pay", h("div", "tk-paytop", pic(`skins/logo/kakaotalk.webp${V}`, "tk-logo"), h("b", "", "카카오톡"), h("span", "tk-sp"), h("small", "", `곡 ${T().length} · 친구 ${friends.length}`)), h("p", "", t ? t.title : "오늘은 어떤 곡을 들을까요?"), h("small", "", t ? t.producer || "" : "아래 단추로 아무 곡이나 틀어요"));
      card.append(h("div", "tk-two", btn("", "", () => (t ? d.toggle() : d.playAll(true)), ic(t && !audio.paused ? "pause" : "play"), t && !audio.paused ? "멈춤" : "재생"), btn("", "", () => d.playAll(true), ic("shuf"), "셔플"))); w.append(card);
      const G = [["skin", "스킨 바꾸기", () => d.press("skinBtn")], [dark ? "sun" : "moon", dark ? "기본모드" : "다크모드", () => { d.mode(dark ? "light" : "dark"); paint(); }], ["star", "하이라이트", () => d.press("hlBtn")], ["eq", "이퀄라이저", () => eqOpen(true)], ["film", "영상 만들기", d.video], ["shuf", "셔플", () => { d.press("shuffle"); fill(); }, d.on("shuffle")], ["rep", "반복", () => { d.press("repeat"); fill(); }, d.on("repeat")], ["bell", "새 곡 알림", () => d.press("bellBtn"), d.on("bellBtn"), "bellBtn"], ["wake", "화면 켜두기", () => { d.press("wakeBtn"); setTimeout(fill, 300); }, d.on("wakeBtn"), "wakeBtn"], ["down", "앱으로 설치", () => d.press("installTop"), false, "installTop"], ["mic", "노래방", () => d.press("krkDoor")], ["disc", "디제이", () => d.press("djDoor")], ["key", "바니 비트", () => d.press("rbDoor")], ["pad", "바니 오락실", () => d.press("arcDoor")]];
      const g = h("div", "tk-grid"); G.filter((x) => !x[4] || d.has(x[4])).forEach(([k, n, f, on]) => { const b = btn("", "", f, ic(k), h("small", "", n)); if (on) b.classList.add("on"); g.append(b); }); w.append(g);
    },
  };
  const like = (i) => { const b = btn("tk-like", "좋아요", () => { d.like(i); counts(); }); b.innerHTML = I.heart + "<span></span>"; b.dataset.like = i; return b; };
  let sig = "";
  function counts() { box.querySelectorAll("[data-like]").forEach((b) => { const t = T()[b.dataset.like]; b.setAttribute("aria-pressed", String(d.liked(t))); b.lastChild.textContent = t.likes || ""; }); box.querySelectorAll("[data-plays]").forEach((b) => { const n = T()[b.dataset.plays].plays; b.textContent = n ? `${d.count(n)}번 들음` : ""; }); }

  // ── 지금 듣는 곡 표시 (아래 작은 플레이어, 대화방 위 고정 줄) ──
  const bar = (el, cls) => {
    el.replaceChildren(btn("tk-bart", "이 곡 대화방 열기", () => { const i = cur(); if (i >= 0 && rooms.has(T()[i].producer) && el === mini) openRoom(T()[i].producer); else if (i >= 0) d.share(T()[i]); }, pic(MEPIC, "tk-cv"), h("span", "tk-tt", h("b", ""), h("small", ""))), btn("tk-hb pv", "이전 곡", d.prev, ic("prev")), btn("tk-hb pp", "재생", () => (cur() < 0 ? d.playAll(true) : d.toggle()), ic("play")), btn("tk-hb", "다음 곡", d.next, ic("next")), h("i", "tk-line", h("i", "")));
    const l = el.querySelector(".tk-line"); let hold = false; const at = (e) => { const b = l.getBoundingClientRect(); d.seek(Math.max(0, Math.min(1, (e.clientX - b.left) / b.width))); };
    l.addEventListener("pointerdown", (e) => { hold = true; l.setPointerCapture(e.pointerId); at(e); }); l.addEventListener("pointermove", (e) => hold && at(e)); l.addEventListener("pointerup", () => { hold = false; }); l.addEventListener("pointercancel", () => { hold = false; });
  };
  bar(mini); bar(now);
  let shownOf = "";
  function light() { // 지금 곡과 재생 상태를 화면에 맞춘다
    const i = cur(), t = i >= 0 ? T()[i] : null, on = !audio.paused; box.classList.toggle("on", on); box.classList.toggle("idle", !t);
    box.querySelectorAll("[data-now]").forEach((e) => e.classList.toggle("now", +e.dataset.now === i)); box.querySelectorAll("[data-pp]").forEach((e) => { const k = +e.dataset.pp === i && on ? "pause" : "play"; if (e.dataset.k !== k) { e.dataset.k = k; e.innerHTML = I[k]; } });
    [mini, now].forEach((el) => { el.querySelector("b").textContent = t ? t.title : "아무 곡이나 틀어 볼까요?"; el.querySelector("small").textContent = t ? t.producer || "" : "▶ 를 누르면 시작해요"; el.querySelector(".pp .tk-i").innerHTML = I[on ? "pause" : "play"]; el.querySelector(".pp").setAttribute("aria-label", on ? "일시정지" : "재생"); const im = el.querySelector("img"), s = t ? cover(t) : MEPIC; if (im.getAttribute("src") !== s) im.src = s; });
    shownOf = i + "," + on;
  }

  // ── 대화방 ──
  const near = () => msgsEl.scrollHeight - msgsEl.scrollTop - msgsEl.clientHeight < 120; // 맨 아래를 보고 있는가
  const bottom = (soft) => msgsEl.scrollTo({ top: msgsEl.scrollHeight, behavior: soft ? "smooth" : "auto" });
  msgsEl.addEventListener("scroll", () => { downB.hidden = near(); }, { passive: true });
  function card(i) {
    const t = T()[i], pp = btn("tk-pp", `${t.title} 재생`, () => play(i, null, null)), c = h("div", "tk-card", h("div", "tk-cw", pic(cover(t), ""), pp), h("div", "tk-ct", h("b", "", t.title), h("small", "", t.producer || "")), h("div", "tk-cb", like(i), h("small", "tk-pl"), btn("tk-hb s", "공유", () => d.share(t), ic("share"))));
    pp.dataset.pp = i; c.dataset.now = i; c.querySelector(".tk-pl").dataset.plays = i; c.querySelector(".tk-cw").addEventListener("click", () => play(i)); return c;
  }
  let prevM = null, dayOf = null;
  function put(m, pop) { // 말풍선 하나. 같은 사람이 이어 쓰면 얼굴과 이름은 한 번만, 시각은 마지막에만
    if (m.at && (!dayOf || !same(dayOf, m.at))) { msgsEl.append(h("div", "tk-day", h("span", "", day(m.at)))); prevM = null; dayOf = m.at; }
    if (m.sys) { msgsEl.append(h("div", "tk-sys", h("span", "", m.sys))); prevM = null; return; }
    const tie = prevM && prevM.who === m.who, me = m.who === ME, el = h("div", "tk-m" + (me ? " me" : "") + (tie ? " tie" : "") + (pop ? " pop" : ""));
    if (!me) el.append(tie ? h("span", "tk-av0") : btn("tk-avb", `${m.who} 프로필`, () => openProf(m.who), avatar(m.who)));
    let b; if (m.card != null) b = card(m.card); else if (m.emo != null || m.my) b = pic(m.my || bun(m.emo), "tk-emo"); else { b = rich(h(m.at0 != null ? "button" : "div", "tk-b"), m.text); if (/^(\([가-힣]+\)){1,3}$/.test(m.text) && b.querySelector("img")) b.classList.add("bare"); }
    if (m.at0 != null) { b.type = "button"; b.classList.add("tk-ly"); b.addEventListener("click", () => d.seekTo(m.of, m.at0)); }
    const line = h("div", "tk-l", b, h("time", "", me && m.wait ? h("i", "", "1") : null, m.at ? clock(m.at) : clock())), col = h("div", "tk-col"); if (!me && !tie) col.append(h("span", "tk-nm", m.who)); col.append(line); el.append(col);
    if (tie) [...msgsEl.querySelectorAll(".tk-m")].at(-1)?.classList.add("mid"); msgsEl.append(el); prevM = m; return el;
  }
  function say(name, m) { // 열린 방이면 화면에도 바로
    m.at ??= new Date(); const r = rooms.get(name); if (!r) return; const w = msgsEl.querySelector(".tk-wait"); w?.remove();
    r.msgs.push(m); if (r.msgs.length > 260) r.msgs.splice(0, r.msgs.length - 260);
    if (room !== name) return; const stick = near() || m.who === ME; put(m, true); while (msgsEl.children.length > 320) msgsEl.firstChild.remove(); if (stick) bottom(true); counts(); light();
  }
  const waiting = (name, who) => { if (room !== name || msgsEl.querySelector(".tk-wait")) return; const e = h("div", "tk-m tk-wait", h("span", "tk-avb", avatar(who)), h("div", "tk-col", h("span", "tk-nm", who), h("div", "tk-l", h("div", "tk-b", h("i", ""), h("i", ""), h("i", ""))))), s = near(); msgsEl.append(e); if (s) bottom(true); };
  function openRoom(name, quiet) {
    const r = rooms.get(name); if (!r) return; const was = room; room = name; seen[name] = Date.now(); try { localStorage.setItem("talkSeen", JSON.stringify(seen)); } catch (_) {}
    box.classList.add("in"); closeProf(true); if (!was && !wide() && !quiet && !d.single()) history.pushState({ talk: 1 }, "");
    rhead.replaceChildren(btn("tk-hb tk-bk", "뒤로", leave, ic("back")), h("h1", "", name, name === ALL ? h("i", "", friends.length + 1) : null), h("span", "tk-sp"), btn("tk-hb", "이 방의 곡 모두 듣기", () => { if (name === ALL) d.playAll(true); else { const x = pal(name).idx; play(x[0], x, name); } }, ic("note")), btn("tk-hb", "메뉴", () => openProf(name === ALL ? ME : name), ic("menu")));
    msgsEl.replaceChildren(h("div", "tk-sys", h("span", "", "프로듀서들의 대화는 재미로 꾸민 글이에요. 내가 쓴 글은 이 화면에만 남아요"))); prevM = dayOf = null; r.msgs.forEach((m) => put(m)); panelShow(""); lineOf = ""; counts(); light(); bottom(); requestAnimationFrame(() => bottom()); paintSoon();
  }
  function shut() { room = null; box.classList.remove("in"); panelShow(""); paint(); }
  const leave = () => { if (history.state?.talk) history.back(); else shut(); };
  addEventListener("popstate", () => { if (!d.isOn()) return; if (!prof.hidden && !history.state?.talkP) closeProf(true); if (room && !wide() && !history.state?.talk && !history.state?.talkP && !d.single()) shut(); });
  let soon = 0; const paintSoon = () => { clearTimeout(soon); soon = setTimeout(() => { if (d.isOn() && (tab === "chat" || tab === "friend") && !word && (wide() || !room)) paint(); }, 60); };

  // 프로필
  function openProf(name) {
    const f = pal(name), i = f ? f.idx[0] : cur(), src = i >= 0 ? cover(T()[i]) : MEPIC; prof.hidden = false; if (!history.state?.talkP) history.pushState({ talkP: 1, ...(history.state?.talk ? { talk: 1 } : {}) }, "");
    const acts = h("div", "tk-pa"); if (f) acts.append(btn("", "", () => { const n = name; closeProf(); setTimeout(() => openRoom(n), 30); }, ic("chat"), "1:1 채팅"), btn("", "", () => play(f.idx[0], f.idx, name), ic("play"), "앨범 듣기"), btn("", "", () => play(f.idx[Math.floor(Math.random() * f.idx.length)], f.idx, name), ic("shuf"), "아무 곡"));
    else acts.append(btn("", "", () => d.playAll(true), ic("shuf"), "셔플 듣기"), btn("", "", () => { closeProf(); go("more"); if (!wide()) setTimeout(leave, 30); }, ic("gear"), "설정"));
    const strip = h("div", "tk-ps"); if (f) f.idx.forEach((k) => { const b = btn("", `${T()[k].title} 재생`, () => play(k), pic(cover(T()[k]), "")); b.dataset.now = k; strip.append(b); });
    prof.replaceChildren(pic(src, "tk-pbg"), btn("tk-hb tk-px", "닫기", () => closeProf(), ic("x")), strip, h("div", "tk-pc", avatar(name, "huge"), h("b", "", name), rich(h("small", ""), f ? SAY[name] || "" : "탭 한 번으로 바로 듣는 플레이리스트"), i >= 0 ? pill(i) : null), acts); light();
  }
  function closeProf(quiet) { if (prof.hidden) return; prof.hidden = true; prof.replaceChildren(); if (!quiet && history.state?.talkP) history.back(); }

  // ── 쓰기 칸과 이모티콘·더하기 판 ──
  const field = h("input", ""); field.type = "text"; field.maxLength = 120; field.placeholder = "메시지 입력"; field.setAttribute("aria-label", "메시지 입력"); field.enterKeyHint = "send"; field.autocomplete = "off";
  const plusB = btn("tk-hb", "더하기", () => panelShow(open === "plus" ? "" : "plus"), ic("plus")), emoB = btn("tk-hb", "이모티콘", () => panelShow(open === "emo" ? "" : "emo"), ic("smile")), sendB = h("button", "tk-send", ic("send")); sendB.type = "submit"; sendB.setAttribute("aria-label", "보내기");
  form.append(plusB, h("label", "tk-in", field, emoB), sendB); field.addEventListener("input", () => form.classList.toggle("has", !!field.value.trim())); field.addEventListener("focus", () => panelShow(""));
  form.addEventListener("submit", (e) => { e.preventDefault(); const s = field.value.trim(); if (!s) return; field.value = ""; form.classList.remove("has"); mySay({ text: s }); });
  const pickR = (a) => a[Math.floor(Math.random() * a.length)]; let turn = 0;
  function mySay(x) {
    const name = room, who = name === ALL ? pickR(friends).name : name, my = { who: ME, wait: 1, ...x }; if (!name) return; say(name, my);
    const s = (x.text || "").toLowerCase().replace(/[\s_,.]/g, ""), can = d.single() ? [cur()] : name === ALL ? T().map((_, i) => i) : pal(name).idx, tt = (i) => T()[i].title.toLowerCase().replace(/\(.*?\)|[\s_,.]/g, "");
    const song = s.length > 1 ? can.find((i) => tt(i).length > 1 && (s.includes(tt(i)) || (s.length > 2 && tt(i).includes(s)))) : null, ask = /추천|노래|틀어|음악|들려|신곡|골라/.test(s);
    const out = song != null ? [{ card: song }, "바로 틀었어요 (음악)"] : ask ? [{ card: pickR(can) }, "이 곡 어때요? (윙크)"] : /안녕|하이|hi|hello/.test(s) ? [{ emo: 0 }, "반가워요 (방긋)"] : [HELLO[turn++ % HELLO.length]];
    setTimeout(() => { my.wait = 0; if (room === name) { msgsEl.querySelectorAll(".me time i").forEach((i) => i.remove()); waiting(name, who); } }, 700);
    out.forEach((o, k) => setTimeout(() => say(name, M(song != null || o.card != null ? T()[(song ?? out[0].card)].producer || who : who, o)), 1700 + k * 900)); if (song != null && (cur() !== song || audio.paused)) play(song); // 누른 바로 그때 틀어야 휴대폰이 소리를 막지 않는다
  }
  let open = "", etab = "bun";
  function panelShow(k) { open = k; panel.hidden = !k; plusB.classList.toggle("on", k === "plus"); emoB.classList.toggle("on", k === "emo"); if (k) { if (k === "emo") field.blur(); paintPanel(); } requestAnimationFrame(() => near() && bottom()); }
  function paintPanel() {
    if (open === "plus") {
      const g = h("div", "tk-grid"), i = cur(), need = (f) => () => (cur() < 0 ? d.toast("곡을 먼저 골라 주세요") : f());
      [["note", "곡 보내기", "#7e86f5", () => { const n = room, can = n === ALL || !pal(n) ? T().map((_, k) => k) : pal(n).idx; panelShow(""); say(n, { who: ME, card: d.single() ? cur() : pickR(can) }); }], ["heart", "좋아요", "#ff6f7d", need(() => { d.like(cur()); counts(); mySay({ text: d.liked(T()[cur()]) ? "이 곡 좋아요 (하트)" : "좋아요를 취소했어요" }); })], ["share", "공유하기", "#4fb0f7", need(() => d.share(T()[cur()]))], ["film", "영상 만들기", "#9ad04e", d.video], ["eq", "이퀄라이저", "#f7a74f", () => { panelShow(""); eqOpen(true); }], ["shuf", "셔플", "#49c8a8", () => { d.press("shuffle"); d.toast(d.on("shuffle") ? "셔플을 켰어요" : "셔플을 껐어요"); }], ["rep", "반복", "#b07be8", () => d.press("repeat")], ["star", "하이라이트", "#f5c22b", () => d.press("hlBtn")]].forEach(([k, n, c, f]) => { const b = btn("", "", f, ic(k), h("small", "", n)); b.style.setProperty("--c", c); g.append(b); });
      panel.replaceChildren(g); return;
    }
    if (open !== "emo") return; const bar = h("div", "tk-etabs"), grid = h("div", "tk-egrid " + etab);
    [["face", face(0), "작은 얼굴"], ["bun", bun(0), "바니"], ["mine", "", "내 이모티콘"]].forEach(([k, s, n]) => { const b = btn("", n, () => { etab = k; paintPanel(); }, s ? pic(s, "") : ic("img")); b.setAttribute("aria-pressed", String(etab === k)); bar.append(b); });
    if (etab === "face") FACE.forEach((n, k) => grid.append(btn("", n, () => { field.value += `(${n})`; form.classList.add("has"); }, pic(face(k), ""))));
    if (etab === "bun") BUN.forEach((n, k) => grid.append(btn("", n, () => mySay({ emo: k }), pic(bun(k), ""))));
    if (etab === "mine") {
      const f = h("input", ""); f.type = "file"; f.accept = "image/*"; f.multiple = true; f.hidden = true; f.addEventListener("change", () => { if (f.files.length) addMine([...f.files]); });
      grid.append(btn("tk-add", "그림 넣기", () => f.click(), ic("plus"), h("small", "", "그림 넣기")), f);
      mine.forEach((m) => { const b = btn("", "내 이모티콘", () => mySay({ my: m.url }), pic(m.url, "")), x = btn("tk-del", "빼기", async () => { await db("readwrite", (s) => s.delete(m.key)); await loadMine(); paintPanel(); }, ic("x")); grid.append(h("span", "tk-my", b, x)); });
      if (!mine.length) grid.append(h("p", "", "갖고 있는 그림을 넣으면 이모티콘으로 쓸 수 있어요. 그림은 이 기기에만 저장돼요"));
    }
    panel.replaceChildren(bar, grid);
  }

  // 이퀄라이저는 원래 창을 아래에서 올라오는 판으로 쓴다
  const shade = h("div", "tk-shade"); shade.hidden = true; box.append(shade); const eqOpen = (on) => { root.classList.toggle("talk-eq", on); shade.hidden = !on; }; shade.addEventListener("click", () => eqOpen(false));

  // ── 가사가 말풍선으로 온다 ──
  let lineNow = "", lineOf = "", songOf = -1, reacted = 0;
  function tick() {
    if (!d.isOn() || document.hidden) return;
    const i = cur(), t = i >= 0 ? T()[i] : null, L = d.lyr(), at = audio.currentTime + 0.15; if (shownOf !== i + "," + !audio.paused) { light(); if (tab === "more") fill(); paintSoon(); }
    const p = audio.duration ? (audio.currentTime / audio.duration) * 100 : 0; box.style.setProperty("--p", p.toFixed(2) + "%");
    const s = T().reduce((n, x) => n + (x.likes || 0) + (x.plays || 0), 0) + "," + T().length; if (s !== sig) { sig = s; counts(); }
    if (!t || audio.paused) return;
    let k = -1; while (k + 1 < L.length && L[k + 1].t <= at) k++; const text = k >= 0 ? L[k].text : ""; if (text !== lineNow) { lineNow = text; box.querySelectorAll(".tk-row[data-room]").forEach((r) => { const x = rooms.get(r.dataset.room); if (liveOf(x)) r.querySelector("small").replaceChildren(...rich(h("i"), last(x)).childNodes); }); }
    if (!room || !liveOf({ name: room })) return;
    if (songOf !== i || lineOf === "") { if (songOf !== i || !lineOf) { say(room, { sys: `♪ ${t.title}` }); if (!t.lrc) say(room, M(t.producer, "가사 없이 듣는 곡이에요. 소리를 조금 올려 보세요 (음악)")); } songOf = i; reacted = 0; lineOf = i + ":-1"; }
    const key = i + ":" + k; if (key === lineOf || k < 0) { if (k + 1 < L.length && L[k + 1].t - at > 2.5 && L[k + 1].t - at < 60) waiting(room, t.producer); return; } lineOf = key;
    if (text) say(room, { who: t.producer, text, at0: L[k].t, of: i }); else return;
    if (room === ALL && friends.length > 1 && ++reacted % 6 === 0) { const o = friends.filter((f) => f.name !== t.producer), n = (k * 7 + i * 3) >>> 0; setTimeout(() => { if (room === ALL && cur() === i && !audio.paused) say(ALL, M(o[n % o.length].name, REACT[n % REACT.length])); }, 1100); }
  }
  setInterval(tick, 160); ["play", "pause", "emptied"].forEach((n) => audio.addEventListener(n, () => d.isOn() && light()));

  // ── 켜고 끄기 ──
  box.classList.add("talk");
  let built = null, big = wide();
  addEventListener("resize", () => { if (!d.isOn() || wide() === big) return; big = wide(); if (big && !room) openRoom(rooms.has(ALL) ? ALL : friends[0]?.name, true); else paint(); });
  function enter() {
    if (!d.isOn()) { eqOpen(false); if (history.state?.talk || history.state?.talkP) history.back(); closeProf(true); room = null; box.classList.remove("in"); return; }
    if (!T().length) return; if (built !== T()) { built = T(); make(); }
    box.classList.toggle("single", d.single()); paint(); loadMine();
    if (d.single()) openRoom(T()[cur()]?.producer || friends[0]?.name, true); else if (wide() && !room) openRoom(ALL, true);
  }
  enter(); return { enter, paint };
};
