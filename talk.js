// 카카오톡 스킨: 친구(프로듀서) · 채팅 · 뮤직 · 더보기 와 대화창. 고를 때만 내려받는다. 모양은 talk.css, 그림은 scripts/talk.py
// 곡을 틀면 그 곡 프로듀서의 대화방과 단톡방에 가사가 말풍선으로 온다.
// 답장·가사 이야기·날씨와 뉴스 이야기는 서버(functions/talk.js)의 AI 가 만들고, AI 가 꺼져 있으면 아래 PERS 의 꾸민 말로 답한다. 대화는 이 기기(localStorage "talkLog")에만 저장한다.
window.talkSkin = (d) => {
  const box = d.box, root = document.documentElement, V = "?v=3", audio = d.audio;
  const S = (p, w = 1.8) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`, F = (p) => `<svg viewBox="0 0 24 24" fill="currentColor">${p}</svg>`;
  const I = {
    friend: F('<circle cx="12" cy="7.6" r="4.6"/><path d="M3 21c0-4.8 4-7.4 9-7.4s9 2.6 9 7.4z"/>'), chat: F('<path d="M12 3C6.5 3 2 6.6 2 11c0 2.8 1.9 5.3 4.7 6.7l-.9 3.6 4.2-2.5c.6.1 1.3.2 2 .2 5.5 0 10-3.6 10-8s-4.500-8-10-8z"/>'),
    music: F('<path d="M9 4.500 20 2v13.600a3.400 3.400 0 1 1-2-3.100V6.800L11 8.400v9.700a3.400 3.400 0 1 1-2-3.100z"/>'), more: F('<circle cx="5" cy="12" r="2.100"/><circle cx="12" cy="12" r="2.100"/><circle cx="19" cy="12" r="2.100"/>'),
    list: S('<path d="M4 6.500h11M4 12h11M4 17.500h6"/><circle cx="16" cy="17.500" r="2.500"/><path d="M18.500 17.500V10l3 1.500"/>'), find: S('<circle cx="10.500" cy="10.500" r="6.500"/><path d="m15.500 15.500 5 5"/>'), gear: S('<circle cx="12" cy="12" r="3.200"/><path d="M12 2.800v2.400M12 18.800v2.400M2.800 12h2.400M18.800 12h2.400M5.500 5.500l1.700 1.700M16.800 16.800l1.700 1.700M5.500 18.500l1.700-1.700M16.800 7.200l1.700-1.700"/>'),
    note: S('<path d="M9 18V5.500L19 3.500V16"/><circle cx="6.500" cy="18" r="2.500"/><circle cx="16.500" cy="16" r="2.500"/>'), back: S('<path d="m15 4-8 8 8 8"/>', 2), menu: S('<path d="M4 6.500h16M4 12h16M4 17.500h16"/>'), x: S('<path d="m5 5 14 14M19 5 5 19"/>'),
    plus: S('<path d="M12 4v16M4 12h16"/>', 2), smile: S('<circle cx="12" cy="12" r="9"/><path d="M8 14.200c1 1.600 2.400 2.400 4 2.400s3-.8 4-2.400M9 9.300v.8M15 9.300v.8"/>'), send: F('<path d="M12 4 4.500 11.500l1.600 1.600L10.900 8.400V20h2.200V8.400l4.800 4.700 1.600-1.600z"/>'), sharp: S('<path d="M9.500 4 7.500 20M16.500 4l-2 16M4.500 9h16M3.500 15h16"/>'),
    play: F('<path d="M7 4.500v15L20 12z"/>'), pause: F('<path d="M6 5h4v14H6zM14 5h4v14h-4z"/>'), next: F('<path d="M15.500 5H18v14h-2.500zM4 5.500v13L14.500 12z"/>'), prev: F('<path d="M6 5h2.500v14H6zM20 5.500v13L9.500 12z"/>'),
    heart: '<svg viewBox="0 0 24 24"><path d="M12 20.500S3.500 15.600 3.500 9.400A4.700 4.700 0 0 1 12 6.600a4.700 4.700 0 0 1 8.500 2.800c0 6.200-8.500 11.100-8.500 11.100z"/></svg>', share: S('<path d="M12 15V4M8 7.500 12 3.500l4 4M5 12v7.500h14V12"/>'), pin: F('<path d="M14.500 3 21 9.500l-1.500 1.200-1-.2-3.700 3.700.2 3.300-1.600 1.500-3.600-3.600L5 20.200 3.800 19l4.800-4.800L5 10.600 6.500 9l3.300.2 3.700-3.700-.2-1z"/>'),
    shuf: S('<path d="M3 7h3.500L16 17h4.500M3 17h3.500l2.700-2.900M13.300 9.800 16 7h4.500M18 4.500 20.500 7 18 9.500M18 14.500l2.500 2.500-2.500 2.500"/>'), rep: S('<path d="M4 11V9.500A2.500 2.500 0 0 1 6.500 7H20M17 4l3 3-3 3M20 13v1.500a2.500 2.500 0 0 1-2.500 2.500H4M7 20l-3-3 3-3"/>'), eq: S('<path d="M6 4v7M6 15v5M12 4v3M12 11v9M18 4v9M18 17v3M4 13h4M10 9h4M16 15h4"/>'),
    film: S('<rect x="3" y="5.500" width="12.500" height="13" rx="2"/><path d="m15.500 10.500 5.500-3v9l-5.500-3z"/>'), star: S('<path d="m12 3.500 2.600 5.400 5.900.8-4.300 4.100 1 5.900-5.200-2.800-5.200 2.800 1-5.900L3.500 9.700l5.900-.8z"/>'), moon: S('<path d="M20 14.500A8.500 8.500 0 1 1 9.500 4a7 7 0 0 0 10.500 10.500z"/>'), sun: S('<circle cx="12" cy="12" r="4"/><path d="M12 2.500v2M12 19.500v2M2.500 12h2M19.500 12h2M5.300 5.300l1.400 1.400M17.300 17.300l1.400 1.400M5.300 18.700l1.400-1.400M17.300 6.700l1.400-1.400"/>'),
    skin: S('<path d="M8 3.500 3 6.500l1.800 4L7 9.500V20h10V9.500l2.200 1L21 6.500l-5-3c-.6 1.700-2 2.700-4 2.700s-3.400-1-4-2.700z"/>'), bell: S('<path d="M6 16.500V11a6 6 0 0 1 12 0v5.500l1.500 2h-15zM10 21h4"/>'), wake: S('<rect x="7" y="2.500" width="10" height="19" rx="2.500"/><path d="M11 18.500h2"/>'), down: S('<path d="M12 4v11M8 11.500l4 4 4-4M5 19.500h14"/>'), mic: S('<rect x="9" y="2.500" width="6" height="11.500" rx="3"/><path d="M5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3.500"/>'),
    trash: S('<path d="M4.500 6.500h15M9 6V4h6v2M6.500 6.500 7.500 20h9l1-13.500M10 10.500v6M14 10.500v6"/>'), cam: S('<path d="M4 8.500V5.500A1.500 1.500 0 0 1 5.500 4h3M15.500 4h3A1.500 1.500 0 0 1 20 5.500v3M20 15.500v3a1.500 1.500 0 0 1-1.500 1.500h-3M8.500 20h-3A1.500 1.500 0 0 1 4 18.500v-3"/><circle cx="12" cy="12" r="3.200"/>'), copy: S('<rect x="8.500" y="8.500" width="11.500" height="11.500" rx="2"/><path d="M15.500 5.500A1.500 1.500 0 0 0 14 4H5.500A1.500 1.500 0 0 0 4 5.500V14a1.500 1.500 0 0 0 1.500 1.500"/>'),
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
  let mine = [], faces = {}; // mine: [{ key, url }], faces: 이 기기에서 바꾼 프로필 사진 { 이름: url } (같은 곳에 "av:이름" 으로 둔다)
  const setFace = async (name, file) => { try { if (file) { const m = await createImageBitmap(file), z = Math.min(m.width, m.height), c = document.createElement("canvas"); c.width = c.height = 400; c.getContext("2d").drawImage(m, (m.width - z) / 2, (m.height - z) / 2, z, z, 0, 0, 400, 400); const b = await new Promise((r) => c.toBlob(r, "image/webp", 0.9)); await db("readwrite", (s) => s.put(b, "av:" + name)); } else await db("readwrite", (s) => s.delete("av:" + name)); await loadMine(); d.toast(file ? "사진을 바꿨어요. 이 기기에서만 보여요" : "원래 사진으로 돌렸어요"); } catch (_) { d.toast("넣을 수 없는 그림이에요"); } };
  const loadMine = async () => { try { const [k, v] = [await db("readonly", (s) => s.getAllKeys()), await db("readonly", (s) => s.getAll())]; [...mine.map((m) => m.url), ...Object.values(faces)].forEach((u) => URL.revokeObjectURL(u)); const all = k.map((key, i) => ({ key, url: URL.createObjectURL(v[i]) })); mine = all.filter((m) => typeof m.key === "number"); faces = Object.fromEntries(all.filter((m) => typeof m.key === "string").map((m) => [m.key.slice(3), m.url])); box.querySelectorAll("img[data-who]").forEach((i) => { const s = face0(i.dataset.who); if (i.getAttribute("src") !== s) i.src = s; }); box.querySelectorAll("[data-my]").forEach((i) => { i.src = myUrl(+i.dataset.my); }); } catch (_) {} };
  const myUrl = (key) => mine.find((m) => m.key === key)?.url || bun(12); // 뺀 이모티콘은 쿨쿨 바니로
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
    "화남": "화 안 났습니다 (으쓱)", "꽃개": "오늘도 다들 수고하셨어요 ㅋㅋ", "졸라바쁜 어피치": "오늘도 바쁜 듯",
  };
  const BYE = { "납땜보이": "눌러서 들어 보세요. 납땜 냄새 납니다 (폭소)", "레드라인": "이어폰 준비됐죠? (으쓱)", "핑마": "천천히 듣고 가세요 (방긋)", "ZERO_KOLA": "Press play (음표)", "H": "퇴근길에 하나 골라 봐요 (음악)" };
  const CHAT = [ // 단톡방: [누가, 글 | { card: 제목 } | { emo: 바니 번호 }]
    ["H", "다들 작업 어디까지 왔어요?"], ["납땜보이", "저는 납땜하다가 한 곡 뽑았습니다 (신남)"], ["납땜보이", { card: "납땜질로_갈아엎어" }], ["레드라인", "제목부터 세다ㅋㅋㅋ (폭소)"], ["레드라인", { emo: 11 }],
    ["핑마", "저는 눈 오는 날 쓴 곡이요"], ["핑마", { card: "눈이 눈 위에 눕는 동안" }], ["ZERO_KOLA", "이건 이어폰 끼고 들어야 함 (하트)"], ["H", "인정 (최고)"],
    ["ZERO_KOLA", "샤워하고 쉬면서 듣는 곡도 있어요"], ["ZERO_KOLA", { card: "Take a shower, Take a Rest" }], ["납땜보이", { emo: 1 }], ["H", "저는 밤에 듣기 좋은 걸로"], ["H", { card: "빛나는 밤의 히어로 (Ver.CityPop)" }], ["핑마", "시티팝 버전 좋다 (반함)"],
    ["레드라인", "그럼 분위기 바꿔서"], ["레드라인", { card: "가볍게,조금 더 HIP하게" }], ["납땜보이", "고개가 저절로 끄덕여짐 (음악)"], ["핑마", { emo: 9 }],
  ];
  const REACT = [{ emo: 0 }, "와 여기 좋다 (하트)", { emo: 1 }, "이 부분 제일 좋아함", { emo: 3 }, "소름 (놀람)", { emo: 8 }, "가사 누가 썼어요 (엉엉)", { emo: 9 }, "떼창 각 (신남)", { emo: 10 }, "(박수)(박수)(박수)", { emo: 2 }, "볼륨 올렸습니다 (으쓱)"];
  // 성격(MBTI)과, AI 가 꺼져 있을 때 쓰는 말. s 힘들 때, g 좋을 때, h 인사, a 그 밖, q 가사 한 줄(L)을 두고, w 날씨(W)를 두고
  const PERS = {
    "납땜보이": { mbti: "INFJ", tag: "감탄이 진심인 다정한 장인", s: ["아이고 ~ 오늘 많이 힘들었겠네. 일단 따뜻한 거 먹어야 함", "헐 ~ 무슨 일이에요. 하나씩 말해 봐요"], g: ["와 진심… 듣는 내가 다 좋네 (최고)", "와 이건 진짜 재능이다 재능 (박수)"], h: ["오 왔다 ~ 안 그래도 궁금했는데"], a: ["오홍 그거 어케 하는 거예여", "쓰읍… 이건 뜯어봐야 함", "이야기가 치즈처럼 쭉쭉 늘어나네 (폭소)"], q: ["“$” 와… 이거 직접 쓴 거예요? 진심 개쩐다", "“$” 이 줄에 정성이 보임 (반함)"], w: ["지금 $도래요. 춥다고 두껍게 입었는데 으악"] },
    "레드라인": { mbti: "ENFP", tag: "상황극과 떼창 담당", s: ["헉 머야 누가그랫어", "오늘은 무조건 맛잇는 거 먹어야댐 ~ 내가 정햇어"], g: ["너무 조은데욤 ㅋㅋㅋㅋㅋㅋㅋ", "ㅋㅋㅋㅋㅋㅋㅋㅋㅋ 샤갈 이거지"], h: ["왓다 왓다 ~~ 자리 비워놧어효"], a: ["ㅋㅋㅋㅋㅋㅋㅋㅋㅋㅋㅋ 상상햇어", "근데 이거 나만 웃긴가효", "ㅋㅋㅋㅋㅋㅋㅋㅋ아놔", "흠냐 수상하군", "저런.. 그래서…?", "그걸로 노래 하나 뽑자ㅋㅋㅋ 제목 정햇다"], q: ["“$” ~~♪ 여기 따라 부르는 데임 (신남)", "“$” 아 나 이 장면 보여ㅋㅋㅋㅋ"], w: ["$도래 ~~ 나 오늘 못 나가아아아"] },
    "핑마": { mbti: "INTP", tag: "정중하게 장난치는 원리 탐구자", s: ["쓰흡 일단 눕는게 제일 효율적입니다만", "ㅠㅠ 원인부터 같이 찾아보시겠습니까"], g: ["ㅋㅋㅋㅋㅋㅋㅋㅋㅋ ㅇㅈㅇㅈ", "ㄷㄷㄷ 미쳤다", "ㄹㅇ 저도 방금 그 생각 했습니다"], h: ["오셨습니까 ㅋㅋㅋ (방긋)"], a: ["어? 그거 왜 그런지 설명 가능합니다. 길어질 뿐", "ㅋㅋㅋㅋㅋㅋㅋㅋㅋㅋㅋㅋ", "앜ㅋㅋㅋㅋㅋ 뭔가 맞는 말입니다", "ㄷㄷ 마자여 그 관점은 생각 못 했습니다"], q: ["“$” 이거 앞 줄이랑 짝이 맞습니다. 노린 겁니다", "“$” 여기서 구조가 바뀌는 거 들리십니까 ㄷㄷ"], w: ["$도면 이불 밖은 비효율입니다 ㅋㅋㅋ"] },
    "ZERO_KOLA": { mbti: "ENTP", tag: "일단 판부터 벌이는 사람", s: ["그런 날은 노래로 만들어 버리자. 제목은 정해 줄게", "아니 그 고민까지 할 필요가 있을까? 오늘은 쉬어"], g: ["오.. 이거 다음 곡 제목인데 (신남)", "좋다. 그럼 다음 것도 가자"], h: ["어서 오고. 마침 판 벌이려던 참 (으쓱)"], a: ["아니 근데 반대로 생각해 보자", "그거 재밌겠는데? 바로 하자", "그걸 왜 참아..? 지금 하면 되지"], q: ["“$” 이거 뒤집으면 완전 다른 노래 하나 더 나온다", "“$” 여기서 다음 곡 아이디어 나왔다 (윙크)"], w: ["$도에는 패딩 필수. 이건 토론 대상이 아님"] },
    "H": { mbti: "INTJ", tag: "무표정으로 받아치는 사람", s: ["고생했어용 일단 물부터", "그럼 자야지", "힘든 이유 3가지를 서술하시오"], g: ["오 모야", "ㅋㅋㅋㅋㅋㅋㅋ", "잘했넹", "력시 배운 사람", "좋군. 반영하겠음 (최고)"], h: ["왔군", "왔나영"], a: ["아니 그건 너무 갔는데", "??: 그게 그렇게 되네", "력시", "싱기하군", "구러게 그건 좀 궁금하네", "그럼 노래로 만들어야지", "그건 이미 계획에 있었음"], q: ["“$” 이거 쓴 사람 반성문 제출하시오", "“$” 이거 벨소리로 쓰겠음"], w: ["$도임. 나가지 마셈"] },
    "화남": { mbti: "ESTP", tag: "이름만 화난 넉살꾼", s: ["이런 날은 국밥이제 ~ 든든하게 먹고 하시죠", "누가 그랬어. 형한테 말해 봐"], g: ["하이고 좋구만 ~", "이 맛에 사는 거 아니겠어 (폭소)"], h: ["오셨구만 ~ 앉으시죠"], a: ["보자보자… 듣고 보니 수상한데?", "솔직히 난 반대. 넝담~ (윙크)", "얘기가 산으로 가네~ ㅋㅋㅋㅋ"], q: ["“$” 이거 완전 내 이야기구만", "“$” 이 줄은 반칙이구만 ~"], w: ["$도면 붕어빵 날씨구만 ~"] },
    "꽃개": { mbti: "ESFJ", tag: "모두를 챙기는 웃음 부자", s: ["아이구 많이 피곤하셨나봐요 ㅠㅠ 오늘은 푹 쉬세요", "저녁은 드셨나요? 먹고 힘내야죠 ㅋㅋ"], g: ["ㅋㅋㅋㅋ 와우 너무 좋은데요?", "례 축하드려요 ㅋㅋㅋ"], h: ["례 오셧네요 ㅋㅋ 반갑습니다"], a: ["어?! 그거 저만 몰랏던 곤가요ㅋㅋㅋ", "오 그거 AI 로 만들어 보면 재밌지 않을까요 ㅋㅋ", "례 ㅋㅋㅋ", "다들 어떻게 생각하세요? ㅋㅋ"], q: ["“$” 여기 다 같이 부르면 좋겠네요 ㅋㅋ", "“$” 이거 부른 사람 기분 좋았나봐요 ㅋㅋ"], w: ["$도라네요 ㅋㅋ 다들 따뜻하게 입으셨나요?"] },
    "졸라바쁜 어피치": { mbti: "ISTJ", tag: "한 줄로 정리하는 관찰자", s: ["그럴 땐 일찍 자는 게 이득일 듯", "낼은 좀 나을 수도"], g: ["오호 좋군 ㅎ", "이건 저장각 (최고)"], h: ["엇 왔네"], a: ["아까랑 말이 다른디 ㅋ", "그건 기록에 없는 말인데 ㅎ", "그런가 싶은"], q: ["“$” 여기 단어 하나 바꾼 게 큰 듯", "“$” 앞에서도 비슷한 말 나왔음"], w: ["지금 $도. 어제보다 추울 듯"] },
  };
  const TYPES = ["ENFP", "ISTJ", "INFJ", "ESTP", "INTP", "ESFJ", "ISFP", "ENTJ"], pers = (n) => PERS[n] || { ...PERS["꽃개"], mbti: TYPES[[...n].reduce((a, c) => a + c.codePointAt(0), 0) % TYPES.length], tag: "" };
  const T = () => d.tracks(), cover = (t) => d.cover(t), cur = () => { const i = d.cur(); return i >= 0 ? i : -1; };
  const PICS = ["H", "레드라인", "꽃개", "납땜보이", "ZERO_KOLA", "핑마", "화남", "졸라바쁜 어피치"], MATES = ["화남", "꽃개", "졸라바쁜 어피치"]; let mates = []; const folk = () => [...friends, ...mates]; // PICS: 프로필 그림 p1~8.webp 의 순서, MATES: 곡 없이 이야기만 하는 친구
  let friends = [], rooms = new Map(), seen = {}; // friends: [{ name, idx: 새 곡부터 }]
  try { seen = JSON.parse(localStorage.getItem("talkSeen") || "{}"); } catch (_) {}
  const pal = (n) => folk().find((f) => f.name === n), face0 = (n) => (n === ME ? faces[ME] || MEPIC : faces[n] ? faces[n] : PICS.includes(n) ? `skins/talk/p${PICS.indexOf(n) + 1}.webp${V}` : pal(n) ? cover(T()[pal(n).idx[0]]) : MEPIC);
  const avatar = (n, cls = "") => {
    const one = (x, c) => { const i = pic(face0(x), c); i.dataset.who = x; return i; }; if (n !== ALL) return one(n, "tk-av " + cls);
    const g = h("span", "tk-av tk-four " + cls); friends.slice(0, 4).forEach((f) => g.append(one(f.name, ""))); return g;
  };
  const M = (who, x, at) => ({ who, ...(typeof x === "string" ? { text: x } : x), at });
  // 저장: { 방: { cut: 이때까지의 말은 지웠다, gone: [지운 꾸민 말], msgs: [나눈 대화] } }. 가사와 안내는 저장하지 않는다
  let log = {}; try { log = JSON.parse(localStorage.getItem("talkLog") || "{}") || {}; } catch (_) {}
  const book = (n) => (log[n] ||= { cut: 0, gone: [], msgs: [] }), keep = () => { try { localStorage.setItem("talkLog", JSON.stringify(log)); } catch (_) {} };
  // AI 가 기억하는 것: 이 기기에만 저장한다. [{ t: 글, r: 들은 방 }]. 1:1 방에서 들은 것은 그 방에서만 쓴다
  let mem = []; try { const v = JSON.parse(localStorage.getItem("talkMem") || "[]"); if (Array.isArray(v)) mem = v.filter((x) => x && typeof x.t === "string"); } catch (_) {}
  const keepMem = () => { try { localStorage.setItem("talkMem", JSON.stringify(mem)); } catch (_) {} };
  const learn = (r, list) => { (Array.isArray(list) ? list : []).forEach((t) => { if (typeof t === "string" && t && !mem.some((x) => x.t === t && (x.r === r || x.r === ALL))) mem.push({ t: t.slice(0, 60), r, d: Date.now() }); }); if (mem.length > 200) mem.splice(0, mem.length - 200); keepMem(); };
  const known = (r, said = "") => { // 마지막 말과 닿는 기억을 먼저 고르고, 나머지는 새것부터 채워 40개까지
    const l = mem.filter((x) => x.r === ALL || x.r === r), g = new Set((said.match(/[가-힣]+/g) || []).flatMap((w) => [...w].slice(1).map((c, i) => w[i] + c))), hit = l.filter((x) => [...g].some((k) => x.t.includes(k))).slice(-15), rest = l.filter((x) => !hit.includes(x)).slice(hit.length - 40);
    return l.filter((x) => hit.includes(x) || rest.includes(x));
  };
  const heard = (x) => { const n = x.d ? Math.floor((Date.now() - x.d) / DAY) : 0; return n > 0 ? `${x.t} (${n}일 전에 들음)` : x.t; };
  // 이 사람의 말버릇: 글은 두지 않고 셈만 이 기기에 둔다. n 말 수, len 글자 수, kk 웃음, cry 눈물, yo 높임말, night 밤늦게
  let hab = {}; try { hab = JSON.parse(localStorage.getItem("talkHab") || "{}") || {}; } catch (_) {}
  const keepHab = () => { try { localStorage.setItem("talkHab", JSON.stringify(hab)); } catch (_) {} };
  const habit = (t) => { if (typeof t !== "string" || !/[가-힣ㄱ-ㅎ]/.test(t)) return; if (hab.n >= 200) Object.keys(hab).forEach((k) => { hab[k] /= 2; }); const add = (k, v) => { hab[k] = (hab[k] || 0) + +v; }, hr = new Date().getHours(); add("n", 1); add("len", Math.min(t.length, 200)); add("kk", /[ㅋㅎ]{2,}/.test(t)); add("cry", /[ㅠㅜ]/.test(t)); add("yo", /(요|죠|니다|니까|세용|여|용)[\s.!?~ㅋㅎㅠㅜ]*$/.test(t)); add("night", hr >= 23 || hr < 5); keepHab(); };
  const idOf = (m) => "g" + [m.who, m.card != null ? "c" + T()[m.card].title : m.emo != null ? "e" + m.emo : m.text, +m.at].join("|");
  function wipe(name, ids) { // ids 가 없으면 그 방 전체
    const r = rooms.get(name), b = book(name); if (!ids) { log[name] = { cut: Date.now(), gone: [], msgs: [] }; r.msgs = []; mem = mem.filter((x) => x.r !== name); keepMem(); if (!mem.length) { hab = {}; keepHab(); } }
    else { ids.forEach((id) => { if (id[0] === "g") b.gone.push(id); }); b.msgs = b.msgs.filter((m) => !ids.has(m.id)); r.msgs = r.msgs.filter((m) => !ids.has(m.id)); }
    keep();
  }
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
    mates = d.single() || friends.length < 2 ? [] : MATES.map((name) => ({ name, idx: [] })); mates.forEach((f) => { const at = new Date(2026, 11, 27, 21); rooms.set(f.name, { name: f.name, msgs: [M(f.name, pers(f.name).h[0], at)], at }); });
    rooms.forEach((r) => { // 지운 말은 빼고 나눈 대화는 이어 붙인다
      const b = log[r.name]; r.msgs.forEach((m) => { m.id = idOf(m); }); if (!b) return;
      const old = b.msgs.map(({ song, ...m }) => ({ ...m, at: new Date(m.at), ...(song != null ? { card: T().findIndex((t) => t.title === song) } : {}) })).filter((m) => m.card !== -1);
      r.msgs = r.msgs.filter((m) => +m.at > b.cut && !b.gone.includes(m.id)).concat(old).sort((x, y) => x.at - y.at); if (old.length) r.at = new Date(Math.max(r.at, old.at(-1).at));
    });
  }
  // 방마다 정한 것: { 방: { pin: 위에 고정, mute: 알림 끔, nick: 내가 붙인 이름, out: 나간 때 } }. 이 기기에만 저장한다
  let roomOpt = {}; try { roomOpt = JSON.parse(localStorage.getItem("talkRooms") || "{}") || {}; } catch (_) {}
  const optOf = (n) => roomOpt[n] || {}, optSet = (n, v) => { roomOpt[n] = { ...optOf(n), ...v }; try { localStorage.setItem("talkRooms", JSON.stringify(roomOpt)); } catch (_) {} };
  const pinned = (n) => optOf(n).pin ?? n === ALL, nameOf = (n) => optOf(n).nick || n, away = (r) => !!optOf(r.name).out && +r.at <= optOf(r.name).out; // 나간 방은 새 글이 오거나 다시 열면 돌아온다
  // 안 읽은 수: 마지막으로 방을 본 뒤에 나온 새 곡(fresh)과 친구들이 쓴 글(piled)
  const saw = (n) => { seen[n] = Date.now(); try { localStorage.setItem("talkSeen", JSON.stringify(seen)); } catch (_) {} };
  const air = (m) => m.at0 != null || !!m.tmp; // 노래를 듣는 동안 온 가사: 적어 두지 않고 켜 둔 동안만 방에 남는다
  const piled = (r) => [...(log[r.name]?.msgs || []), ...r.msgs.filter(air)].filter((m) => m.who !== ME && m.at > (seen[r.name] || 0)).length, badge = (n) => (n > 300 ? "300+" : n || "");
  const fresh = (r) => (r.name === ALL ? friends.flatMap((f) => f.idx) : pal(r.name).idx).filter((i) => +when(T()[i]) > (seen[r.name] || Date.now() - 7 * DAY)).length, unread = (r) => fresh(r) + piled(r);
  const last = (r) => { const live = liveOf(r) && lineNow; if (live) return "♪ " + live; const m = r.msgs.findLast((x) => !x.sys); return !m ? "" : m.card != null ? `음악: ${T()[m.card].title}` : m.emo != null || m.my ? "(이모티콘)" : m.text; };
  // 가사는 노래를 튼 방에만 온다. 방 밖에서 틀면 단톡방. 다음 곡으로 저절로 넘어가도 그 방 그대로
  let stage = ALL, spot = ALL; const stand = () => (rooms.has(stage) ? stage : rooms.has(ALL) ? ALL : rooms.keys().next().value);
  box.addEventListener("click", (e) => { spot = room && (roomEl.contains(e.target) || prof.contains(e.target)) ? room : ALL; }, true);
  const liveOf = (r) => cur() >= 0 && !audio.paused && r.name === stand();

  // ── 화면 뼈대 ──
  box.innerHTML = `<nav class="tk-tabs"></nav><section class="tk-main"><header class="tk-head"></header><div class="tk-body"></div><div class="tk-mini"></div></section><section class="tk-room"><header class="tk-head"></header><div class="tk-now"></div><div class="tk-msgs" role="log"></div><button class="tk-down" type="button" aria-label="맨 아래로" hidden></button><div class="tk-panel" hidden></div><form class="tk-write"></form></section><div class="tk-prof" hidden></div><div class="tk-sheet" hidden></div>`;
  const q = (s) => box.querySelector(s), tabs = q(".tk-tabs"), main = q(".tk-main"), head = q(".tk-main > .tk-head"), body = q(".tk-body"), mini = q(".tk-mini"), roomEl = q(".tk-room"), rhead = q(".tk-room > .tk-head"), now = q(".tk-now"), msgsEl = q(".tk-msgs"), downB = q(".tk-down"), panel = q(".tk-panel"), form = q(".tk-write"), prof = q(".tk-prof"), sheetEl = q(".tk-sheet");
  downB.innerHTML = S('<path d="m5 9 7 7 7-7"/>', 2); downB.addEventListener("click", () => bottom(true));
  const wide = () => innerWidth >= 900; let tab = "chat", room = null, sort = "new", genre = "", word = "", finding = false;
  const TABS = [["friend", "친구"], ["chat", "채팅"], ["music", "뮤직"], ["more", "더보기"]];
  TABS.forEach(([k, n]) => { const b = btn("tk-tab", n, () => go(k), ic(k), h("small", "", n), h("em", "")); b.dataset.k = k; tabs.append(b); });
  const tabN = () => { tabs.querySelector('[data-k="chat"]').lastChild.textContent = badge([...rooms.values()].filter((r) => !optOf(r.name).mute && !away(r)).reduce((s, r) => s + (r.name === ALL ? 0 : fresh(r)) + piled(r), 0)); };
  const rowSay = (r, n) => `${nameOf(r.name)} 대화방${optOf(r.name).mute ? ", 알림 꺼짐" : ""}${n ? `, 안 읽은 글 ${n}개` : ""}`;
  function tally() { tabN(); body.querySelectorAll(".tk-row[data-room]").forEach((e) => { const r = rooms.get(e.dataset.room), n = unread(r); e.querySelector(".tk-r em").textContent = badge(n); e.setAttribute("aria-label", rowSay(r, n)); }); } // 목록을 다시 그리지 않고 숫자만
  const go = (k) => { tab = k; word = ""; finding = false; paint(); body.scrollTop = 0; };

  const play = (i, idx, label) => { if (cur() !== i || audio.paused) stage = spot; d.play(i, idx, label); }, playAll = (x) => { stage = spot; d.playAll(x); }, toggle = () => { if (audio.paused) stage = spot; d.toggle(); }, step = (f) => { stage = spot; f(); };
  const pill = (i) => { const t = T()[i], b = btn("tk-pill", `${t.title} 재생`, () => play(i), ic("note"), h("span", "", t.title)); b.dataset.now = i; return b; };
  function paint() {
    [...tabs.children].forEach((b) => { b.setAttribute("aria-current", String(b.dataset.k === tab)); }); tabN();
    head.replaceChildren(h("h1", "", TABS.find(([k]) => k === tab)[1]), h("span", "tk-sp"));
    if (tab !== "more") head.append(btn("tk-hb", "찾기", () => { finding = !finding; word = ""; paint(); if (finding) body.querySelector("input")?.focus(); }, ic("find")));
    head.append(btn("tk-hb", "기본모드·다크모드 바꾸기", () => { d.mode(root.dataset.talk === "dark" ? "light" : "dark"); paint(); }, ic(root.dataset.talk === "dark" ? "sun" : "moon")), btn("tk-hb", "스킨 바꾸기", () => d.press("skinBtn"), ic("skin")));
    body.replaceChildren(); body.dataset.tab = tab;
    if (tab === "chat" && !d.single()) head.insertBefore(btn("tk-hb", "대화 지우기", listMenu, ic("trash")), head.children[2]);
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
      const L = folk().filter((f) => hit(f.name)); w.append(h("h2", "", `친구 ${L.length}`));
      L.forEach((f) => { const r = h("div", "tk-row", btn("tk-avb", `${f.name} 프로필`, () => openProf(f.name), avatar(f.name)), btn("tk-t", "", () => (wide() ? openRoom(f.name) : openProf(f.name)), h("b", "", f.name, h("i", "tk-mb", pers(f.name).mbti)), rich(h("small", ""), SAY[f.name] || `곡 ${f.idx.length}개를 올렸어요`))); if (f.idx.length) r.append(pill(f.idx[0])); w.append(r); });
    },
    chat(w) {
      [...rooms.values()].filter((r) => hit(r.name + " " + nameOf(r.name)) && !away(r)).sort((a, b) => pinned(b.name) - pinned(a.name) || (pinned(a.name) ? (b.name === ALL) - (a.name === ALL) : 0) || b.at - a.at).forEach((r) => {
        const n = unread(r), t = h("b", "", nameOf(r.name)); if (r.name === ALL) t.append(h("i", "", folk().length + 1)); if (pinned(r.name)) t.append(ic("pin", "s")); if (optOf(r.name).mute) t.append(ic("bell", "s tk-mute"));
        const b = btn("tk-row", rowSay(r, n), () => openRoom(r.name), avatar(r.name), h("div", "tk-t", t, rich(h("small", ""), last(r))), h("div", "tk-r", h("time", "", liveOf(r) ? clock() : ago(r.at)), h("em", "", badge(n)))); b.dataset.room = r.name; b.classList.toggle("on", r.name === room); b.classList.toggle("mute", !!optOf(r.name).mute); w.append(b);
      });
    },
    music(w) {
      const chips = h("div", "tk-chips"), chip = (n, on, f) => { const b = btn("tk-chip", "", () => { f(); fill(); }, n); b.setAttribute("aria-pressed", String(on)); chips.append(b); };
      if (!word) {
        chip("최신순", sort === "new", () => { sort = "new"; }); chip("인기순", sort === "hot", () => { sort = "hot"; }); chip("좋아요순", sort === "like", () => { sort = "like"; });
        d.genres().forEach((g) => chip(g, genre === g, () => { genre = genre === g ? "" : g; }));
        w.append(h("div", "tk-two", btn("", "", () => playAll(false), ic("play"), "전체 재생"), btn("", "", () => playAll(true), ic("shuf"), "셔플"), btn("tk-hlb", "", () => d.press("hlBtn"), ic("star"), "하이라이트")), chips);
      }
      const ids = genre ? d.genreIdx(genre) : T().map((_, i) => i), key = { new: (t) => +when(t), hot: (t) => t.plays || 0, like: (t) => t.likes || 0 }[sort];
      ids.filter((i) => hit(T()[i].title + " " + (T()[i].producer || ""))).sort((a, b) => key(T()[b]) - key(T()[a])).forEach((i, n) => {
        const t = T()[i], r = h("div", "tk-row tk-song", btn("tk-t", `${t.title} 재생`, () => play(i, genre ? ids : null, genre ? "#" + genre : null), h("span", "tk-n", n + 1), pic(cover(t), "tk-cv"), h("span", "tk-tt", h("b", "", t.title), h("small", "", t.producer || ""))), like(i), btn("tk-hb s", "공유", () => d.share(t), ic("share"))); r.dataset.now = i; w.append(r);
      });
    },
    more(w) {
      const i = cur(), t = i >= 0 ? T()[i] : null, dark = root.dataset.talk === "dark";
      const card = h("div", "tk-pay", h("div", "tk-paytop", pic(`skins/logo/kakaotalk.webp${V}`, "tk-logo"), h("b", "", "카카오톡"), h("span", "tk-sp"), h("small", "", `곡 ${T().length} · 친구 ${folk().length}`)), h("p", "", t ? t.title : "오늘은 어떤 곡을 들을까요?"), h("small", "", t ? t.producer || "" : "아래 단추로 아무 곡이나 틀어요"));
      card.append(h("div", "tk-two", btn("", "", () => (t ? toggle() : playAll(true)), ic(t && !audio.paused ? "pause" : "play"), t && !audio.paused ? "멈춤" : "재생"), btn("", "", () => playAll(true), ic("shuf"), "셔플"))); w.append(card);
      const G = [["skin", "스킨 바꾸기", () => d.press("skinBtn")], [dark ? "sun" : "moon", dark ? "기본모드" : "다크모드", () => { d.mode(dark ? "light" : "dark"); paint(); }], ["star", "하이라이트", () => d.press("hlBtn")], ["eq", "이퀄라이저", () => eqOpen(true)], ["film", "영상 만들기", d.video], ["shuf", "셔플", () => { d.press("shuffle"); fill(); }, d.on("shuffle")], ["rep", "반복", () => { d.press("repeat"); fill(); }, d.on("repeat")], ["bell", "새 곡 알림", () => d.press("bellBtn"), d.on("bellBtn"), "bellBtn"], ["wake", "화면 켜두기", () => { d.press("wakeBtn"); setTimeout(fill, 300); }, d.on("wakeBtn"), "wakeBtn"], ["down", "앱으로 설치", () => d.press("installTop"), false, "installTop"], ["mic", "노래방", () => d.press("krkDoor")], ["disc", "디제이", () => d.press("djDoor")], ["key", "바니 비트", () => d.press("rbDoor")], ["pad", "바니 오락실", () => d.press("arcDoor")]];
      const g = h("div", "tk-grid"); G.filter((x) => !x[4] || d.has(x[4])).forEach(([k, n, f, on]) => { const b = btn("", "", f, ic(k), h("small", "", n)); if (on) b.classList.add("on"); g.append(b); }); w.append(g);
    },
  };
  const like = (i) => { const b = btn("tk-like", "좋아요", () => { d.like(i); counts(); }); b.innerHTML = I.heart + "<span></span>"; b.dataset.like = i; return b; };
  let sig = "";
  function counts() { box.querySelectorAll("[data-like]").forEach((b) => { const t = T()[b.dataset.like]; b.setAttribute("aria-pressed", String(d.liked(t))); b.lastChild.textContent = t.likes || ""; }); box.querySelectorAll("[data-plays]").forEach((b) => { const n = T()[b.dataset.plays].plays; b.textContent = n ? `${d.count(n)}번 들음` : ""; }); }

  // ── 지금 듣는 곡 표시 (아래 작은 플레이어, 대화방 위 고정 줄) ──
  const bar = (el, cls) => {
    el.replaceChildren(btn("tk-bart", "이 곡 대화방 열기", () => { const i = cur(); if (i >= 0 && rooms.has(T()[i].producer) && el === mini) openRoom(T()[i].producer); else if (el === now && !d.single()) panelShow(open === "song" ? "" : "song"); else if (i >= 0) d.share(T()[i]); }, pic(MEPIC, "tk-cv"), h("span", "tk-tt", h("b", ""), h("small", ""))), btn("tk-hb pv", "이전 곡", () => step(d.prev), ic("prev")), btn("tk-hb pp", "재생", () => (cur() < 0 ? playAll(true) : toggle()), ic("play")), btn("tk-hb", "다음 곡", () => step(d.next), ic("next")), h("i", "tk-line", h("i", "")));
    const l = el.querySelector(".tk-line"); let hold = false; const at = (e) => { const b = l.getBoundingClientRect(); d.seek(Math.max(0, Math.min(1, (e.clientX - b.left) / b.width))); };
    l.addEventListener("pointerdown", (e) => { hold = true; l.setPointerCapture(e.pointerId); at(e); }); l.addEventListener("pointermove", (e) => hold && at(e)); l.addEventListener("pointerup", () => { hold = false; }); l.addEventListener("pointercancel", () => { hold = false; });
  };
  bar(mini); bar(now); if (!d.single()) { now.querySelector(".tk-bart").setAttribute("aria-label", "노래 고르기"); now.querySelector(".pv").replaceWith(btn("tk-hb tk-pk", "노래 목록", () => panelShow(open === "song" ? "" : "song"), ic("list"))); }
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
  // 말 속의 @이름 은 파랗게, #낱말 은 누르면 검색
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), names = () => folk().map((f) => f.name).sort((a, b) => b.length - a.length), tagged = (s) => { const o = []; (s || "").replace(new RegExp("@(" + names().map(esc).join("|") + ")", "g"), (_, n) => (o.includes(n) || o.push(n), "")); return o; };
  const talkText = (el, s) => { s.split(new RegExp("(@(?:" + names().map(esc).join("|") + ")|#[가-힣A-Za-z0-9_]+)", "g")).forEach((p) => { if (!p) return; if (p[0] === "@" && names().includes(p.slice(1))) el.append(h("i", "tk-at", p)); else if (/^#[가-힣A-Za-z0-9_]+$/.test(p)) { const b = h("span", "tk-at", p); b.setAttribute("role", "button"); b.tabIndex = 0; b.addEventListener("click", () => hash(p.slice(1))); el.append(b); } else rich(el, p); }); return el; };
  function put(m, pop) { // 말풍선 하나. 같은 사람이 이어 쓰면 얼굴과 이름은 한 번만, 시각은 마지막에만
    if (m.at && (!dayOf || !same(dayOf, m.at))) { msgsEl.append(h("div", "tk-day", h("span", "", day(m.at)))); prevM = null; dayOf = m.at; }
    if (m.sys) { msgsEl.append(h("div", "tk-sys", h("span", "", m.sys))); prevM = null; return; }
    if (m.del) { const e = h("div", "tk-m tk-sys tk-gone", h("span", "", GONE)); e.msg = m; msgsEl.append(e); prevM = null; return e; } // 누가 썼는지도 시각도 남지 않는다
    const tie = prevM && prevM.who === m.who, me = m.who === ME, el = h("div", "tk-m" + (me ? " me" : "") + (tie ? " tie" : "") + (pop ? " pop" : ""));
    if (!me) el.append(tie ? h("span", "tk-av0") : btn("tk-avb", `${m.who} 프로필`, () => openProf(m.who), avatar(m.who)));
    let b; if (m.card != null) b = card(m.card); else if (m.emo != null || m.my) { b = pic(m.my != null ? myUrl(m.my) : bun(m.emo), "tk-emo"); if (m.my != null) b.dataset.my = m.my; } else { b = h(m.at0 != null ? "button" : "div", "tk-b"); if (m.re) b.append(h("div", "tk-re", h("b", "", `${m.re.who}에게 댓글`), rich(h("small", ""), m.re.text))); m.at0 != null ? rich(b, m.text) : talkText(b, m.text); if (!m.re && /^(\([가-힣]+\)){1,3}$/.test(m.text) && b.querySelector("img")) b.classList.add("bare"); }
    if (m.at0 != null) { b.type = "button"; b.classList.add("tk-ly"); b.addEventListener("click", () => d.seekTo(m.of, m.at0)); }
    const line = h("div", "tk-l", b, h("time", "", me && m.wait ? h("i", "", "1") : null, m.at ? clock(m.at) : clock())), col = h("div", "tk-col"); if (!me && !tie) col.append(h("span", "tk-nm", m.who)); col.append(line); el.append(col); el.msg = m;
    if (m.link) line.before(h("span", "tk-src", (() => { const a = h("a", "", "기사 보기"); a.href = m.link; a.target = "_blank"; a.rel = "noopener noreferrer"; return a; })()));
    if (tie) [...msgsEl.querySelectorAll(".tk-m")].at(-1)?.classList.add("mid"); msgsEl.append(el); if (m.box) msgsEl.append(srcBox(m.box)); prevM = m; return el;
  }
  function say(name, m) { // 열린 방이면 화면에도 바로
    m.at ??= new Date(); m.id ??= "m" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); const r = rooms.get(name); if (!r) return;
    if (!m.sys && !air(m)) { const { wait, card, ...x } = m, b = book(name); b.msgs.push({ ...x, at: +m.at, ...(card != null ? { song: T()[card].title } : {}) }); if (b.msgs.length > 200) b.msgs.splice(0, b.msgs.length - 200); keep(); } if (!m.sys) r.at = m.at; if (room === name) msgsEl.querySelector(".tk-wait")?.remove();
    r.msgs.push(m); if (r.msgs.length > 360) r.msgs.splice(Math.max(0, r.msgs.findIndex((x) => x.sys || air(x))), 1); // 오래된 가사부터 비운다
    if (room !== name) { if (air(m)) tally(); else { tabN(); paintSoon(); } return; } saw(name); const stick = near() || m.who === ME; put(m, true); while (msgsEl.children.length > 320) msgsEl.firstChild.remove(); if (stick) bottom(true); counts(); light();
  }
  const waiting = (name, who) => { if (room !== name || msgsEl.querySelector(".tk-wait")) return; const e = h("div", "tk-m tk-wait", h("span", "tk-avb", avatar(who)), h("div", "tk-col", h("span", "tk-nm", who), h("div", "tk-l", h("div", "tk-b", h("i", ""), h("i", ""), h("i", ""))))), s = near(); msgsEl.append(e); if (s) bottom(true); };
  const NOTE = () => (ai ? "AI 캐릭터와 나누는 대화예요. 기록은 본인 기기에만 남고 언제든 지울 수 있어요" : "프로듀서들의 대화는 재미로 꾸민 글이에요. 내가 쓴 글은 어디로도 보내지 않고 이 기기에만 저장돼요");
  function draw(r) {
    const top = h("div", "tk-sys", h("span", "", NOTE())); msgsEl.replaceChildren(top); prevM = dayOf = null; r.msgs.forEach((m) => put(m)); if (!r.msgs.length) msgsEl.append(h("div", "tk-none", pic(bun(0), ""), h("p", "", "대화가 비었어요. 먼저 말을 걸어 보세요")));
    if (ai && !localStorage.getItem("talkAi")) { if (r.msgs.length > 4) msgsEl.append(h("div", "tk-sys", h("span", "", NOTE()))); try { localStorage.setItem("talkAi", "1"); } catch (_) {} }
    counts(); light();
  }
  const srcBox = (m) => { // 구글 검색으로 만든 답 아래: 출처와 구글이 준 검색어 줄 (약관에 따라 고치지 않고 그대로)
    const e = h("div", "tk-g", m.src?.length ? h("div", "tk-src", ...m.src.map((x) => { const a = h("a", "", x.title); a.href = x.url; a.target = "_blank"; a.rel = "noopener noreferrer"; return a; })) : null);
    (m.sug || []).forEach((t) => { const f = h("iframe", ""); f.title = "구글 검색어"; f.setAttribute("sandbox", "allow-popups allow-popups-to-escape-sandbox"); f.srcdoc = `<base target="_blank"><style>body{margin:0}</style>${t}`; e.append(f); }); return e;
  };
  const showMore = (name, j) => { if (!j.src?.length && !j.sug?.length) return; const own = (rooms.get(name)?.msgs || []).filter((m) => m.who !== ME && !m.sys && !air(m)), end = j.talk?.at(-1)?.text, m = own.findLast((x) => x.text === end) || own.at(-1); if (!m || m.box) return; m.box = { src: j.src, sug: j.sug }; // 답한 말풍선에 묶어 두어 그 자리에 한 번만 나온다
    const el = room === name && [...msgsEl.children].findLast((e) => e.msg === m); if (el) { const s = near(); el.after(srcBox(m.box)); if (s) bottom(true); } };
  const aiAsk = () => sheet("AI 친구들이 대화를 기억하고 나에게 맞춰 가요. 내가 쓴 글은 답을 만들 때만 구글 AI 로 전달돼요. 만 18세 이상만 할 수 있어요", [["friend", "만 18세 이상이에요, 그냥 입장하기", () => aiSet(true)], ["x", "아니요, 꾸민 말로만 대화하기", () => aiSet(false)]]);
  const aiSet = (v) => { try { localStorage.setItem("talkAge", v ? "1" : "0"); } catch (_) {} ai = v && aiCan; if (room) { draw(rooms.get(room)); bottom(); if (room === ALL && !d.single()) today(); } d.toast(v ? "AI 대화를 켰어요" : "꾸민 말로 대화해요. 방의 ☰ 에서 켤 수 있어요"); };
  function openRoom(name, quiet) {
    const r = rooms.get(name); if (!r) return; const was = room; room = name; saw(name); if (optOf(name).out) optSet(name, { out: 0 });
    box.classList.add("in"); closeProf(true); if (!was && !wide() && !quiet && !d.single()) history.pushState({ talk: 1 }, "");
    rhead.replaceChildren(btn("tk-hb tk-bk", "뒤로", leave, ic("back")), h("h1", "", nameOf(name), name === ALL ? h("i", "", folk().length + 1) : null), h("span", "tk-sp"), btn("tk-hb", "이 방의 곡 모두 듣기", () => { if (!pal(name)?.idx.length) playAll(true); else { const x = pal(name).idx; play(x[0], x, name); } }, ic("note")), btn("tk-hb", "대화 찾기", () => seekOn(seek.hidden), ic("find")), btn("tk-hb", "메뉴", () => roomMenu(name), ic("menu"))); seekOn(false); reSet(null); ats.hidden = true;
    pickEnd(); draw(r); panelShow(""); bottom(); if (aiCan && !d.single() && localStorage.getItem("talkAge") == null) setTimeout(() => { if (room === name && sheetEl.hidden) aiAsk(); }, 400); if (name === ALL && !d.single()) today(); requestAnimationFrame(() => bottom()); paintSoon();
  }
  function shut() { pickEnd(); if (room) saw(room); room = null; box.classList.remove("in"); panelShow(""); paint(); }
  const leave = () => { if (history.state?.talk) history.back(); else shut(); };
  addEventListener("popstate", () => { if (!d.isOn()) return; if (!sheetEl.hidden && !history.state?.talkS) { sheetEl.hidden = true; return; } if (!prof.hidden && !history.state?.talkP) closeProf(true); if (room && !wide() && !history.state?.talk && !history.state?.talkP && !d.single()) shut(); });
  let soon = 0; const paintSoon = () => { clearTimeout(soon); soon = setTimeout(() => { if (d.isOn() && (tab === "chat" || tab === "friend") && !word && (wide() || !room)) paint(); }, 60); };

  // 프로필
  function openProf(name) {
    const f = pal(name), own = f?.idx.length > 0, i = f ? f.idx[0] ?? -1 : cur(), src = i >= 0 ? cover(T()[i]) : f ? face0(name) : MEPIC; prof.hidden = false; if (!history.state?.talkP) history.pushState({ talkP: 1, ...(history.state?.talk ? { talk: 1 } : {}) }, "");
    const acts = h("div", "tk-pa"); if (f) acts.append(btn("", "", () => { const n = name; closeProf(); setTimeout(() => openRoom(n), 30); }, ic("chat"), "1:1 채팅"), ...(!own ? [] : [btn("", "", () => play(f.idx[0], f.idx, name), ic("play"), "앨범 듣기"), btn("", "", () => play(f.idx[Math.floor(Math.random() * f.idx.length)], f.idx, name), ic("shuf"), "아무 곡")]));
    else acts.append(btn("", "", () => playAll(true), ic("shuf"), "셔플 듣기"), btn("", "", () => { closeProf(); go("more"); if (!wide()) setTimeout(leave, 30); }, ic("gear"), "설정"));
    const strip = h("div", "tk-ps"); if (f) f.idx.forEach((k) => { const b = btn("", `${T()[k].title} 재생`, () => play(k), pic(cover(T()[k]), "")); b.dataset.now = k; strip.append(b); });
    const pf = h("input", ""); pf.type = "file"; pf.accept = "image/*"; pf.hidden = true; pf.addEventListener("change", () => { if (pf.files[0]) setFace(name, pf.files[0]).then(() => paint()); }); acts.append(pf, btn("", "", () => (faces[name] ? sheet("프로필 사진", [["img", "다른 사진으로 바꾸기", () => pf.click(), "", true], ["x", "원래 사진으로", () => setFace(name).then(() => paint())]]) : pf.click()), ic("img"), "사진 바꾸기"));
    prof.replaceChildren(pic(src, "tk-pbg"), btn("tk-hb tk-px", "닫기", () => closeProf(), ic("x")), strip, h("div", "tk-pc", avatar(name, "huge"), h("b", "", name), f ? h("span", "tk-mbti", h("b", "", pers(name).mbti), pers(name).tag) : null, rich(h("small", ""), f ? SAY[name] || "" : "탭 한 번으로 바로 듣는 플레이리스트"), i >= 0 ? pill(i) : null), acts); light();
  }
  function closeProf(quiet) { if (prof.hidden) return; prof.hidden = true; prof.replaceChildren(); if (!quiet && history.state?.talkP) history.back(); }

  // ── 쓰기 칸과 이모티콘·더하기 판 ──
  const field = h("input", ""); field.type = "text"; field.maxLength = 120; field.placeholder = "메시지 입력"; field.setAttribute("aria-label", "메시지 입력"); field.enterKeyHint = "send"; field.autocomplete = "off";
  const plusB = btn("tk-hb", "더하기", () => panelShow(open === "plus" ? "" : "plus"), ic("plus")), emoB = btn("tk-hb", "이모티콘", () => panelShow(open === "emo" ? "" : "emo"), ic("smile")), sendB = h("button", "tk-send", ic("send")); sendB.type = "submit"; sendB.setAttribute("aria-label", "보내기");
  const hashB = btn("tk-hb tk-hash", "샵 검색", () => (open === "hash" ? panelShow("") : hash("")), ic("sharp"));
  form.append(plusB, h("label", "tk-in", field, emoB), hashB, sendB); field.addEventListener("input", () => { form.classList.toggle("has", !!field.value.trim()); atPaint(); });
  // @ 를 치면 친구 목록이 뜬다
  const ats = h("div", "tk-ats"); ats.hidden = true; roomEl.append(ats); const atWord = () => { const m = /(?:^|\s)@([^@]{0,12})$/.exec(field.value.slice(0, field.selectionStart ?? field.value.length)); return m ? m[1] : null; };
  const atList = () => { const w = atWord(); return w == null ? [] : (room === ALL ? names() : names().filter((n) => n === room)).filter((n) => n.toLowerCase().includes(w.toLowerCase())).sort((a, b) => a.localeCompare(b, "ko")); };
  function atPaint() { const L = atList(); ats.hidden = !L.length; ats.replaceChildren(...L.map((n) => { const b = btn("tk-ab", `${n} 태그`, () => atPick(n), avatar(n), h("span", "", n)); b.addEventListener("pointerdown", (e) => e.preventDefault()); return b; })); }
  function atPick(n) { const k = field.selectionStart ?? field.value.length, a = field.value.slice(0, k).lastIndexOf("@"), s = field.value.slice(0, a) + "@" + n + " "; field.value = s + field.value.slice(k).trimStart(); field.setSelectionRange(s.length, s.length); field.focus(); form.classList.add("has"); ats.hidden = true; }
  field.addEventListener("keydown", (e) => { if (e.isComposing || ats.hidden) return; if (e.key === "Enter" && atWord()) { e.preventDefault(); atPick(atList()[0]); } else if (e.key === "Escape") { e.stopPropagation(); ats.hidden = true; } });
  // 댓글: 고른 말을 입력칸 위에 띄워 두고, 보내면 말풍선 위쪽에 붙는다
  let re = null; const reBar = h("div", "tk-rebar"); reBar.hidden = true; roomEl.append(reBar); const gist = (m) => (m.card != null ? `음악: ${T()[m.card].title}` : m.emo != null || m.my != null ? "(이모티콘)" : m.text.slice(0, 80));
  function reSet(m) { re = m ? { who: m.who, text: gist(m) } : null; reBar.hidden = !re; if (re) { reBar.replaceChildren(h("span", "tk-t", h("b", "", `${re.who}에게 댓글`), rich(h("small", ""), re.text)), btn("tk-hb s", "댓글 그만두기", () => reSet(null), ic("x"))); field.focus(); } }
  // 대화 안에서 찾기
  const seek = h("div", "tk-seek"); seek.hidden = true; let hits = [], hitN = 0; const seekF = h("input", ""), seekC = h("small", ""); seekF.type = "search"; seekF.placeholder = "대화 내용 검색"; seekF.setAttribute("aria-label", "대화 내용 검색"); seekF.autocomplete = "off"; seekF.enterKeyHint = "search";
  const seekGo = (k) => { msgsEl.querySelectorAll(".hit").forEach((e) => e.classList.remove("hit")); if (!hits.length) { seekC.textContent = seekF.value.trim() ? "없음" : ""; return; } hitN = (k + hits.length) % hits.length; const e = hits[hitN]; e.classList.add("hit"); e.scrollIntoView({ block: "center" }); seekC.textContent = `${hitN + 1}/${hits.length}`; };
  const seekRun = () => { const w = seekF.value.trim().toLowerCase(); hits = w ? els().filter((e) => !e.msg.del && [e.msg.text, e.msg.card != null ? T()[e.msg.card].title : ""].some((x) => x && x.toLowerCase().includes(w))).reverse() : []; seekGo(0); };
  const seekOn = (v) => { seek.hidden = !v; hits = []; seekF.value = ""; seekGo(0); if (v) { panelShow(""); seekF.focus(); } }; seekF.addEventListener("input", seekRun); seekF.addEventListener("keydown", (e) => { if (e.isComposing) return; if (e.key === "Enter") { e.preventDefault(); seekGo(hitN + 1); } else if (e.key === "Escape") { e.stopPropagation(); seekOn(false); } });
  seek.append(ic("find", "s"), seekF, seekC, btn("tk-hb s up", "이전 대화", () => seekGo(hitN + 1), ic("back")), btn("tk-hb s dn", "다음 대화", () => seekGo(hitN - 1), ic("back")), btn("tk-hb s", "찾기 닫기", () => seekOn(false), ic("x"))); rhead.after(seek);
  // 샵 검색: 곡과 프로듀서를 찾아 대화방에 보낸다
  let hashW = ""; const hash = (w) => { hashW = w; panelShow("hash"); };
  function hashPaint() {
    const f = h("input", "tk-find"), list = h("div", "tk-hl"); f.type = "search"; f.placeholder = "# 곡 제목이나 프로듀서 검색"; f.setAttribute("aria-label", "샵 검색"); f.value = hashW; f.autocomplete = "off"; f.enterKeyHint = "search";
    const flat = (s) => (s || "").toLowerCase().replace(/[\s_,.#]/g, ""), run = () => {
      hashW = f.value; const w = flat(hashW), L = T().map((t, i) => [t, i]).filter(([t]) => !w || flat(t.title).includes(w) || flat(t.producer).includes(w) || flat([].concat(t.genre || [], t.tags || []).join(" ")).includes(w)).sort((a, b) => when(b[0]) - when(a[0])).slice(0, 30), raw = hashW.trim();
      list.replaceChildren(h("small", "tk-hs", w ? (L.length ? `곡 ${L.length}개. 누르면 대화방에 보내요` : "찾는 곡이 없어요") : "새로 나온 곡. 누르면 대화방에 보내요"), ...L.map(([t, i]) => btn("tk-hi", `${t.title} 보내기`, () => { panelShow(""); mySay({ card: i }); }, pic(cover(t), "tk-cv"), h("span", "tk-tt", h("b", "", t.title), h("small", "", t.producer || "")))));
      if (raw) { const a = h("a", "tk-hi", ic("find"), h("span", "tk-tt", h("b", "", `구글에서 ‘${raw}’ 찾기`), h("small", "", "새 창에서 열려요"))); a.href = "https://www.google.com/search?q=" + encodeURIComponent(raw); a.target = "_blank"; a.rel = "noopener noreferrer"; list.append(a); }
    }; f.addEventListener("input", run); f.addEventListener("keydown", (e) => e.stopPropagation()); run(); panel.replaceChildren(f, list); if (!hashW) f.focus({ preventScroll: true });
  }
  // 노래 고르기: 대화방을 나가지 않고 곡을 튼다. 오른쪽 단추는 그 곡을 대화방에 보내기
  let songW = "", songS = "new", songAll = false;
  function songPaint() {
    const own = pal(room)?.idx || [], f = h("input", "tk-find"), chips = h("div", "tk-chips"), list = h("div", "tk-hl"), flat = (s) => (s || "").toLowerCase().replace(/[\s_,.#]/g, ""); f.type = "search"; f.placeholder = "노래 고르기 · 곡이나 프로듀서 찾기"; f.setAttribute("aria-label", "노래 찾기"); f.value = songW; f.autocomplete = "off"; f.enterKeyHint = "search";
    const run = () => {
      songW = f.value; const w = flat(songW), mine = own.length && !songAll && !w, key = { new: (t) => +when(t), hot: (t) => t.plays || 0, like: (t) => t.likes || 0 }[songS];
      chips.replaceChildren(...[...(own.length ? [[`${room}의 곡`, mine, () => { songAll = false; f.value = ""; }], ["모든 곡", !mine, () => { songAll = true; }]] : []), ...[["new", "최신순"], ["hot", "인기순"], ["like", "좋아요순"]].map(([k, n]) => [n, songS === k, () => { songS = k; }])].map(([n, on, go]) => { const b = btn("tk-chip", "", () => { go(); run(); panel.scrollTop = 0; }, n); b.setAttribute("aria-pressed", String(!!on)); return b; }));
      const L = (mine ? own : T().map((_, i) => i)).filter((i) => !w || flat(T()[i].title).includes(w) || flat(T()[i].producer).includes(w) || flat([].concat(T()[i].genre || [], T()[i].tags || []).join(" ")).includes(w)).sort((a, b) => key(T()[b]) - key(T()[a]));
      list.replaceChildren(...(L.length ? [] : [h("small", "tk-hs", "찾는 곡이 없어요")]), ...L.map((i) => {
        const t = T()[i], r = h("div", "tk-hr", btn("tk-hi", `${t.title} 듣기`, () => { if (cur() !== i || audio.paused) mine ? play(i, own, room) : play(i); panelShow(""); }, pic(cover(t), "tk-cv"), h("span", "tk-tt", h("b", "", t.title), h("small", "", t.producer || ""))), btn("tk-hb s", `${t.title} 대화방에 보내기`, () => { panelShow(""); mySay({ card: i }); }, ic("send"))); r.dataset.now = i; return r;
      })); light();
    }; f.addEventListener("input", run); f.addEventListener("keydown", (e) => e.stopPropagation()); run(); panel.replaceChildren(f, chips, list);
  }
  field.addEventListener("focus", () => panelShow(""));
  form.addEventListener("submit", (e) => { e.preventDefault(); const s = field.value.trim(); if (!s) return; field.value = ""; form.classList.remove("has"); ats.hidden = true; const q = re; reSet(null); mySay({ text: s, ...(q ? { re: q } : {}) }); });
  const pickR = (a) => a[Math.floor(Math.random() * a.length)];
  // 여러 말을 사람이 치는 것처럼 하나씩 내보낸다. 방마다 한 줄로 세워 뒤섞이지 않게
  const lines = {}, nap = (ms) => new Promise((r) => setTimeout(r, ms)), busy = (name) => !!lines[name]?.n; let ai = false, aiCan = false, sun = null; // aiCan: 서버에 AI 가 있다, ai: 이 기기에서 켰다(만 18세 이상만)
  const gen = {}; // gen: 대화를 비우면 올라가서 늦게 온 답을 버린다
  // 레드라인은 종종 쓴 글을 지운다. 한 번에 하나만
  // 레드라인이 지우는 때: 야한 농담(서버가 hot 으로 알린다), 민망한 일, 욕. 하루에 두 번까지, 보내고 3초 뒤에
  const OOPS = /민망|창피|쪽팔|부끄|망신|실수|들켰|머쓱|뻘쭘|시발|씨발|ㅅㅂ|ㅆㅂ|병신|ㅂㅅ|존나|ㅈㄴ|개새|새끼|꺼져|닥쳐|지랄|ㅈㄹ|미친 ?(놈|년)|젠장|썅/;
  const delLeft = (use) => { let v = {}; try { v = JSON.parse(localStorage.getItem("talkDelN") || "{}") || {}; } catch (_) {} const day = new Date().toDateString(), n = v.d === day ? v.n : 0; if (use) try { localStorage.setItem("talkDelN", JSON.stringify({ d: day, n: n + 1 })); } catch (_) {} return 2 - n; };
  const GONE = "메시지가 삭제되었습니다.", HUH = { "H": ["뭘 지움?", "왜 지웠음"], "납땜보이": ["뭐여 / 왜 지우심", "헐 못 봤네"], "핑마": ["쓰흡 못봤습니다만", "ㅋㅋㅋㅋㅋㅋㅋㅋ 지우셨네"], "ZERO_KOLA": ["..?", "난 봤지.."], "화남": ["아? 뭐엿는데", "솔직히 봣습니다~"], "꽃개": ["어?! 뭐 지우셧나요 ㅋㅋ", "못 봣는데 ㅋㅋㅋ"], "졸라바쁜 어피치": ["봤는디 ㅋ", "이미 읽음"] };
  const unsay = (name, m) => { const cut = (x) => { x.del = true; x.text = GONE; ["link", "re", "card", "song", "emo", "my", "wait"].forEach((k) => delete x[k]); }; cut(m); const x = book(name).msgs.find((y) => y.id === m.id); if (x) { cut(x); keep(); } if (room === name) { const s = near(), y = msgsEl.scrollTop; draw(rooms.get(name)); s ? bottom() : (msgsEl.scrollTop = y); } paintSoon(); };
  // 레드라인이 물었는데 답이 없으면 한 번 재촉한다: 대답 대답 대답!
  const RED = "레드라인", nags = {};
  function nag(name) {
    clearTimeout(nags[name]); const real = () => rooms.get(name)?.msgs.filter((m) => !m.sys && !air(m)) || [], a = real(), end = a.at(-1), g = gen[name]; let k = a.length; while (k > 0 && a.length - k < 3 && a[k - 1].who === RED) k--;
    if (!end || !a.slice(k).some((m) => !m.del && /[가-힣a-z0-9)][?？]/i.test(m.text || ""))) return;
    nags[name] = setTimeout(() => { if (g !== gen[name] || !ai || !d.isOn() || room !== name || document.hidden || optOf(name).mute || field.value.trim() || busy(name) || asking[name] || real().at(-1) !== end) return; flow(name, ["대답", "대답", "대답!"].map((text) => ({ who: RED, text, nag: 1 }))); }, window.talkNag ?? 25000);
  }
  function flow(name, list) {
    const l = (lines[name] ||= { n: 0, p: Promise.resolve() }), g = gen[name], spoke = (t) => rooms.get(name).msgs.some((x) => x.who === ME && x.at >= t); l.n++; // idle: 저희끼리 하는 이야기. 팬이 말을 걸면 멈추고 답부터 한다
    l.p = l.p.then(async () => { let last = "", cut1 = false; for (const m of list) { if (g !== gen[name] || !d.isOn()) break; if (m.idle && spoke(m.idle)) continue; waiting(name, m.who); await nap(Math.min(3200, (m.who === last ? 450 : 900) + Math.random() * 700 + (m.text || "").length * 45)); last = m.who; if (g !== gen[name] || (m.nag && rooms.get(name).msgs.at(-1)?.who === ME) || (m.idle && spoke(m.idle))) continue; const { nag: hush, deep, hot, nice, idle, ...x } = m; say(name, x);
      if (name === ALL && !cut1 && !hush && m.who === "레드라인" && m.text && m.at0 == null && !m.link && !m.deep && !m.nice && (m.hot || OOPS.test(m.text)) && delLeft() > 0 && Math.random() < (window.talkDel ?? 0.6)) { // 잠깐 보였다가 지운다. 단톡방에서만 하고 1:1 방에서는 지우지 않는다
        cut1 = true; delLeft(true); await nap(3000); if (g !== gen[name] || !rooms.get(name).msgs.includes(x)) continue; unsay(name, x);
        const w = Math.random() < 0.5 ? pickR(Object.keys(HUH).filter((n) => rooms.has(n))) : ""; let re = Math.random() < 0.6 ? { who: "(알 수 없음)", text: GONE } : null; if (w) for (const t of pickR(HUH[w]).split(" / ")) { waiting(name, w); await nap(900 + Math.random() * 600); if (g === gen[name]) say(name, { who: w, text: w === "핑마" ? kk(t) : t, ...(re ? { re } : {}) }); re = null; } } } }).finally(() => { l.n--; }); return l.p;
  }
  const post = async (b, ms = 95000) => { const r = await fetch("talk", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(b), signal: AbortSignal.timeout(ms) }), j = await r.json(); if (!r.ok) throw Object.assign(new Error(j.error || ""), { s: r.status }); return j; };
  const words = (m) => (m.re && !m.del ? `(${m.re.who}의 "${m.re.text.slice(0, 40)}" 에 댓글) ` : "") + (m.del ? "[지운 메시지]" : m.card != null ? `[노래를 보냄: ${T()[m.card].title}]` : m.emo != null ? `[이모티콘: ${BUN[m.emo]}]` : m.my != null ? "[이모티콘]" : m.text);
  const calls = (m) => (room === ALL || !room || m.re || m.text ? [...new Set([...tagged(m.text), ...(m.re && names().includes(m.re.who) ? [m.re.who] : [])])] : []); // 태그하거나 댓글을 단 사람이 먼저 답한다
  const cardOf = (s) => (s ? T().findIndex((t) => t.title === s) : -1), asking = {}; let told = false;
  async function reply(name) { // AI 의 답. 기다리는 사이에 또 쓰면 끝난 다음 한꺼번에 답한다
    if (asking[name]) { asking[name] = 2; return; } asking[name] = 1; const g = gen[name];
    try {
      await nap(900); for (let k = 0; k < 16 && room === name && field.value.trim(); k++) await nap(300); asking[name] = 1; // 이어서 쓰는 중이면 기다렸다가 한 번에 묻는다
      const r = rooms.get(name), list = r.msgs.filter((m) => !m.sys && !air(m)), end = list.findLastIndex((m) => m.who === ME && !quiet(m)); if (end < 0) return; const i = cur(), kn = known(name, words(list[end]));
      const j = await post({ a: "chat", room: name, song: i >= 0 ? T()[i].title : "", line: i >= 0 && !audio.paused ? lineNow : "", log: list.slice(0, end + 1).slice(-40).map((m, k, a) => ({ who: m.who, text: words(m), ...(k && m.at - a[k - 1].at > 108e5 ? { h: Math.floor((m.at - a[k - 1].at) / 36e5) } : {}) })), mem: kn.map(heard), way: hab.n >= 8 ? hab : undefined, to: calls(list[end]) }); if (g !== gen[name]) return; if (!j.talk?.length) throw new Error(""); if (Array.isArray(j.drop) && j.drop.length) mem = mem.filter((x) => !j.drop.some((n) => kn[n] === x)); learn(name, j.memo);
      await flow(name, j.talk.flatMap((m) => { const c = cardOf(m.song); return [{ who: m.who, text: m.text, ...(j.deep ? { deep: 1 } : {}), ...(j.nice ? { nice: 1 } : j.hot || OOPS.test(list[end].text || "") ? { hot: 1 } : {}) }, ...(c >= 0 && (!d.single() || c === cur()) ? [{ who: m.who, card: c }] : [])]; })); if (g === gen[name]) { showMore(name, j); if (!j.deep) nag(name); }
    } catch (e) { if (g === gen[name]) { if (e.s === 429 && !told) { told = true; d.toast(e.message || "오늘은 AI 대화를 다 썼어요"); } const m = rooms.get(name).msgs.findLast((x) => x.who === ME); note(name, e.s === 429 ? "오늘 쓸 수 있는 AI 대화를 다 써서 정해진 말로 답해요. 내일 다시 AI 로 이야기해요" : "AI 가 잠깐 답하지 못해서 정해진 말로 답했어요"); if (m) await flow(name, canned(name, m)); asking[name] = 1; } }
    finally { const more = asking[name] === 2; asking[name] = 0; if (more && g === gen[name]) reply(name); }
  }
  const mix = (a) => a.map((x) => [Math.random(), x]).sort((x, y) => x[0] - y[0]).map((x) => x[1]);
  // 말하는 양은 실제 단톡방의 비중대로 (functions/talk.js 의 PACE 와 같은 숫자): [비중, 이어 보낼 때(%), ㅋㅋ 를 쓸 때(%)]
  const PACE = { "레드라인": [34, 50, 26], "H": [22, 39, 17], "납땜보이": [12, 39, 4], "핑마": [10, 38, 18], "졸라바쁜 어피치": [9, 28, 8], "꽃개": [7, 28, 37], "ZERO_KOLA": [4, 26, 3], "화남": [3, 38, 12] }, pace = (n) => PACE[n] || [6, 33, 10];
  const crew = () => { const a = folk().map((f) => f.name), o = [], n = Math.min(a.length, Math.random() < 0.3 ? 2 : Math.random() < 0.7 ? 3 : 4); while (o.length < n) { let r = Math.random() * a.reduce((s, x) => s + pace(x)[0], 0); o.push(a.splice(Math.max(0, a.findIndex((x) => (r -= pace(x)[0]) < 0)), 1)[0]); } return o; };
  // 시간에 맞는 한마디 (AI 가 꺼져 있을 때 인사와 잡담에 섞는다): 새벽, 아침, 오전, 점심때, 오후, 저녁, 밤
  const NOW = { "레드라인": ["아직 안자효? ㅋㅋㅋㅋㅋㅋ", "굿모닝이에욤", "커피 두잔째에용", "점심 머먹엇어욤", "졸려 죽겟당", "저녁 머먹지 배고프당", "야식 참는중이에효", "흠냐 졸리당", "밥 은 먹 엇 어 ?"], "H": ["안 자고 뭐함", "일어났음?", "커피부터 마시겠음", "밥 먹고 오셈", "퇴근까지 얼마 안 남았음", "저녁은 먹었음?", "맥주 한잔 각", "잘 잤어용?", "퇴근합니댱"], "납땜보이": ["아이고 이 시간에 안 자고 뭐 하세여", "아우 일어나기 싫네", "오전엔 손이 안 움직이네", "점심 맛있는 거 드세여", "아우 졸리네", "오늘도 고생했네여", "라면 물 올리는 중"], "핑마": ["쓰흡 지금 새벽입니다만", "넴 굿모닝입니다", "카페인 넣는 중", "점심은 국밥이 효율적입니다", "지금이 제일 졸릴 시간입니다", "저녁 메뉴 고르는 중", "야식은 칼로리가 ㄷㄷ"], "ZERO_KOLA": ["새벽 감성으로 한 곡 써야겠구만", "출근.. 분노", "벌써 피곤..", "부럽다 점심..", "퇴근하고싶다..", "야근..", "맥주 마시면서 가사 쓸 예정"], "화남": ["안주무시고 뭐하시나~", "형님 출근하셧습니까", "커피나 한잔하시죠~", "밥은 드셧습니까", "졸리구만", "저녁은 든든하게 드시죠", "이시간엔 치킨이죠"], "꽃개": ["아직 안 주무셧나요?ㅋㅋ", "굿모닝이네요 ㅋㅋ", "오전부터 바쁘시군요 ㅋㅋ", "점심은 드셧나요?ㅋㅋ", "간식 드실 시간이군요 ㅋㅋㅋ", "저녁은 드셧나요?", "야식 드시는 건 아니죠?ㅋㅋ"], "졸라바쁜 어피치": ["안 자는 1인", "일찍 일어났는디", "커피 마시는 중", "점심 먹으러 가는 중", "이 시간이 제일 안 가는디", "낼도 추울 수도", "슬슬 자야 할 듯"] };
  const slot = () => { const n = new Date().getHours(); return [6, 9, 12, 14, 18, 22, 24].findIndex((x) => n < x); };
  const kk = (t) => t.replace(/ㅋ{5,}/g, (a) => { let o = "ㅋㅋㅋ", n = Math.max(9, Math.min(22, a.length + 3)); while (o.length < n) o += Math.random() < 0.55 ? "ㄱㅋ" : Math.random() < 0.5 ? "ㅋㅋ" : "ㄱ"; return o + (Math.random() < 0.4 ? "ㄱㄱㄱ" : ""); }); // 핑마의 웃음: 자판 옆의 ㄱ 이 섞인다
  let noted = ""; const note = (name, why) => { if (noted === name + why) return; noted = name + why; say(name, { sys: why }); }; // 꾸민 말로 답한 까닭을 한 번 알려 준다
  const queued = {}; function canned(name, x) { // 방금 한 말과 곧 할 말은 다시 쓰지 않는다
    const was = (rooms.get(name)?.msgs || []).filter((m) => m.who !== ME && !m.sys && !air(m)).slice(-40).map((m) => bare(m.text)).concat(queued[name] || []).filter(Boolean); let a = [];
    for (let k = 0; k < 8 && !a.length; k++) a = canned1(name, x).filter((m, i, l) => !bare(m.text) || (!was.includes(bare(m.text)) && l.findIndex((y) => bare(y.text) === bare(m.text)) === i)); queued[name] = [...(queued[name] || []), ...a.map((m) => bare(m.text))].slice(-20); return a;
  }
  function canned1(name, x) { // AI 가 없을 때: 단톡방은 두 사람에서 네 사람이 저마다 다르게
    const s = (x.text || "").toLowerCase(), who = name === ALL ? (calls(x).length ? calls(x) : crew()) : [name];
    if (/죽고 ?싶|자살|자해|살기 ?싫/.test(s)) return [{ who: who[0], text: "그 말 그냥 지나칠 수가 없네요. 지금 많이 힘들죠. 혼자 견디지 말고 109(자살예방상담전화)에 꼭 전화해 줘요. 24시간 받아요" }];
    if (/날씨|추워|추운|더워|더운|비 ?와|눈 ?와/.test(s) && sun) return who.map((n, k) => ({ who: n, text: k ? pickR(pers(n).w).replace("$", sun.now) : `서울은 지금 ${sun.sky}, ${sun.now}도예요. 낮에는 ${sun.hi}도까지, 비나 눈 올 확률은 ${sun.rain}%래요` }));
    if (/뉴스|날씨/.test(s)) return [{ who: who[0], text: "앗, 그 소식은 아직 못 들었어요. 대신 새 노래 소식은 있어요 (으쓱)" }];
    if (/소개|누구/.test(s)) return who.map((n) => ({ who: n, text: `저는 ${n}, ${pers(n).tag || "노래 만드는 사람"}이에요` }));
    if (/mbti|엠비티아이|성격/.test(s)) return who.map((n) => ({ who: n, text: `저는 ${pers(n).mbti}요. ${pers(n).tag || "맞는 것 같아요?"}` }));
    if (!ai && /[?？]|뭐|뭔|왜|무슨|어떻|어디|언제|알려|설명/.test(s)) return [{ who: who[0], text: pickR(["앗 그건 지금 제대로 답을 못 하겠어요", "어려운 질문이네요. 지금은 정해진 말만 할 수 있어요", "그건 AI 를 켜면 제대로 답할 수 있어요"]) }];
    const k = /힘들|슬프|슬퍼|우울|피곤|지쳤|지쳐|외로|속상|짜증|ㅠㅠ/.test(s) ? "s" : /^[ㅋㅎ\s]+$|좋|최고|대박|멋|짱|굿|사랑|신나|행복/.test(s) || x.emo != null || x.my != null || x.card != null ? "g" : /안녕|하이|^hi|hello/.test(s) ? "h" : "a"; return who.flatMap((n) => { const t = NOW[n] && (k === "h" || (k === "a" && Math.random() < 0.2)) ? NOW[n][slot()] : pickR(pers(n)[k]), o = [{ who: n, text: t }], r = Math.random() * 100; if (k !== "s" && r < pace(n)[1]) { const m = pers(n)[k].filter((y) => y !== t); if (r < pace(n)[2]) o.push({ who: n, text: n === "핑마" ? "ㅋㅋㅋㅋㅋㅋㅋㅋ" : "ㅋㅋㅋㅋ" }); else if (m.length) o.push({ who: n, text: pickR(m) }); } if (n === "핑마") o.forEach((y) => (y.text = kk(y.text))); return o; });
  }
  // 오늘 이야기: 단톡방을 그날 처음 열 때 한 번. 저절로 시작할 때는 날씨와 일상만, 단추로 부르면 뉴스도 찾는다(검색하면 구글 검색어 줄이 붙으므로)
  const dayName = () => new Date(Date.now() - 216e5).toDateString(), talked = () => localStorage.getItem("talkDay") === dayName(); let todayOn = false;
  async function today(asked) {
    if (!ai || todayOn || talked()) return; todayOn = true; const g = gen[ALL], t0 = Date.now();
    try { const j = await post({ a: "today", news: asked ? 1 : 0 }); if (g !== gen[ALL]) return; if (j.talk?.length) { try { localStorage.setItem("talkDay", dayName()); } catch (_) {} await flow(ALL, j.talk.map((m) => ({ ...(asked ? {} : { idle: t0 }), who: m.who, text: m.text, ...(m.link ? { link: m.link } : {}) }))); if (g === gen[ALL]) showMore(ALL, j); } else if (asked) reply(ALL); } catch (_) { if (asked && g === gen[ALL]) reply(ALL); } finally { todayOn = false; }
  }
  // 가사 이야기: 단톡방에서 곡을 들을 때 그 줄이 지나가면 프로듀서들이 한마디씩
  const bare = (x) => String(x || "").replace(/\([가-힣]+\)|[^가-힣a-z0-9]/gi, "").toLowerCase(), alike = (a, b) => { a = bare(a); b = bare(b); if (a === b) return !!a; if (Math.min(a.length, b.length) < 5) return false; const g = (s) => new Set([...s].slice(1).map((c, i) => s[i] + c)), A = g(a), B = g(b); return (2 * [...A].filter((x) => B.has(x)).length) / (A.size + B.size) >= 0.6; }; // 거의 같은 말인가 (두 글자씩 겹치는 정도)
  const saidIt = (x, n = 150) => (rooms.get(ALL)?.msgs || []).filter((m) => m.who !== ME && !m.sys && !air(m)).slice(-n).some((m) => (x.emo != null ? m.emo === x.emo : alike(m.text, x.text))); // 단톡방에서 이미 한 말인가
  const newOne = (list, n) => { const a = list.map((x) => (typeof x === "string" ? { text: x } : x)).filter((x) => !saidIt(x, 60)); return a.length ? a[n % a.length] : null; }; // 최근에 안 한 말 하나
  const talks = new Map(); let tk = 0, tkAt = 0, tkSong = -1, atWas = 0, ended = false; const ends = new Map(); // ends: 노래가 끝난 뒤의 감상평
  async function lyricTalk(i) { const k = T()[i].title; if (talks.has(k)) return; talks.set(k, null); try { let sets = {}; try { sets = JSON.parse(localStorage.getItem("talkSets")) || {}; } catch (_) {} const j = await post({ a: "lyric", song: k, had: sets[k] || [] }); ends.set(k, (j.talk || []).filter((x) => x.end)); talks.set(k, (j.talk || []).filter((x) => !x.end)); if (j.no >= 0) { sets[k] = [...(sets[k] || []).filter((n) => n !== j.no), j.no].slice(-5); try { localStorage.setItem("talkSets", JSON.stringify(sets)); } catch (_) {} } } catch (_) { talks.set(k, []); } }
  const quiet = (x) => x.emo != null || x.my != null || (!!x.text && /^[\p{Extended_Pictographic}\p{Emoji_Modifier}\u200d\ufe0f\s]+$/u.test(x.text)); // 이모티콘뿐이면 아무도 반응하지 않는다 (사용자 요청)
  const tiny = (x) => !x.re && (/^[ㅋㅎㅠㅜㅇㄷㄱ!?.~^\s]+$/.test(x.text || "")); // 웃음뿐이면 AI 를 부르지 않고 꾸민 말로 받는다
  function mySay(x, topic) {
    const name = room, who = name === ALL ? pickR(folk()).name : name, my = { who: ME, wait: 1, ...x }; if (!name) return; say(name, my); habit(my.text);
    const s = (x.text || "").toLowerCase().replace(/[\s_,.]/g, ""), can = d.single() ? [cur()] : !pal(name)?.idx.length ? T().map((_, i) => i) : pal(name).idx, tt = (i) => T()[i].title.toLowerCase().replace(/\(.*?\)|[\s_,.]/g, "");
    const song = s.length > 1 ? can.find((i) => tt(i).length > 1 && (s.includes(tt(i)) || (s.length > 2 && tt(i).includes(s)))) : null, ask = /추천|노래|틀어|음악|들려|신곡|골라/.test(s);
    setTimeout(() => { my.wait = 0; if (room === name) { msgsEl.querySelectorAll(".me time i").forEach((i) => i.remove()); if (!quiet(x)) waiting(name, who); } }, 700); if (quiet(x)) return;
    if (aiCan && !ai) note(name, "AI 대화가 꺼져 있어서 정해진 말로 답해요. 위의 ☰ 에서 켤 수 있어요");
    if (ai) { if (topic && name === ALL && !talked()) today(true); else if (tiny(x) && !asking[name]) flow(name, canned(name, x).slice(0, 2)); else reply(name); } else if (song != null || ask) { const c = song ?? pickR(can), by = (name === ALL && T()[c].producer) || who; flow(name, [{ who: by, card: c }, { who: by, text: song != null ? "바로 틀었어요 (음악)" : "이 곡 어때요? (윙크)" }]); } else flow(name, canned(name, x));
    if (song != null && (cur() !== song || audio.paused)) play(song); // 누른 바로 그때 틀어야 휴대폰이 소리를 막지 않는다
  }
  let open = "", etab = "bun";
  function panelShow(k) { const s = near(); if (k === "song" && open !== k) { songW = ""; songAll = false; } open = k; panel.hidden = !k; panel.classList.toggle("tall", k === "song"); now.classList.toggle("pick", k === "song"); plusB.classList.toggle("on", k === "plus"); emoB.classList.toggle("on", k === "emo"); hashB.classList.toggle("on", k === "hash"); if (k) { if (k === "emo") field.blur(); paintPanel(); } requestAnimationFrame(() => s && bottom()); }
  function paintPanel() {
    if (open === "plus") {
      const g = h("div", "tk-grid"), i = cur(), need = (f) => () => (cur() < 0 ? d.toast("곡을 먼저 골라 주세요") : f());
      [["sun", "오늘 이야기", "#5aa9e6", () => { panelShow(""); mySay({ text: "오늘 날씨랑 뉴스 이야기해요" }, true); }], ["cam", "대화 캡처", "#6c7a89", () => { panelShow(""); pickOn("shot"); }], d.single() ? ["note", "곡 보내기", "#7e86f5", () => { panelShow(""); mySay({ card: cur() }); }] : ["note", "노래 고르기", "#7e86f5", () => panelShow("song")], ["heart", "좋아요", "#ff6f7d", need(() => { d.like(cur()); counts(); mySay({ text: d.liked(T()[cur()]) ? "이 곡 좋아요 (하트)" : "좋아요를 취소했어요" }); })], ["share", "공유하기", "#4fb0f7", need(() => d.share(T()[cur()]))], ["film", "영상 만들기", "#9ad04e", d.video], ["eq", "이퀄라이저", "#f7a74f", () => { panelShow(""); eqOpen(true); }], ["shuf", "셔플", "#49c8a8", () => { d.press("shuffle"); d.toast(d.on("shuffle") ? "셔플을 켰어요" : "셔플을 껐어요"); }], ["rep", "반복", "#b07be8", () => d.press("repeat")], ["star", "하이라이트", "#f5c22b", () => d.press("hlBtn")]].forEach(([k, n, c, f]) => { const b = btn("", "", f, ic(k), h("small", "", n)); b.style.setProperty("--c", c); g.append(b); });
      panel.replaceChildren(g); return;
    }
    if (open === "song") return songPaint(); if (open === "hash") return hashPaint(); if (open !== "emo") return; const bar = h("div", "tk-etabs"), grid = h("div", "tk-egrid " + etab);
    [["face", face(0), "작은 얼굴"], ["bun", bun(0), "바니"], ["mine", "", "내 이모티콘"]].forEach(([k, s, n]) => { const b = btn("", n, () => { etab = k; paintPanel(); }, s ? pic(s, "") : ic("img")); b.setAttribute("aria-pressed", String(etab === k)); bar.append(b); });
    if (etab === "face") FACE.forEach((n, k) => grid.append(btn("", n, () => { field.value += `(${n})`; form.classList.add("has"); }, pic(face(k), ""))));
    if (etab === "bun") BUN.forEach((n, k) => grid.append(btn("", n, () => mySay({ emo: k }), pic(bun(k), ""))));
    if (etab === "mine") {
      const f = h("input", ""); f.type = "file"; f.accept = "image/*"; f.multiple = true; f.hidden = true; f.addEventListener("change", () => { if (f.files.length) addMine([...f.files]); });
      grid.append(btn("tk-add", "그림 넣기", () => f.click(), ic("plus"), h("small", "", "그림 넣기")), f);
      mine.forEach((m) => { const b = btn("", "내 이모티콘", () => mySay({ my: m.key }), pic(m.url, "")), x = btn("tk-del", "빼기", async () => { await db("readwrite", (s) => s.delete(m.key)); await loadMine(); paintPanel(); }, ic("x")); grid.append(h("span", "tk-my", b, x)); });
      if (!mine.length) grid.append(h("p", "", "갖고 있는 그림을 넣으면 이모티콘으로 쓸 수 있어요. 그림은 이 기기에만 저장돼요"));
    }
    panel.replaceChildren(bar, grid);
  }

  // 이퀄라이저는 원래 창을 아래에서 올라오는 판으로 쓴다
  const shade = h("div", "tk-shade"); shade.hidden = true; box.append(shade); const eqOpen = (on) => { root.classList.toggle("talk-eq", on); shade.hidden = !on; }; shade.addEventListener("click", () => eqOpen(false));

  // ── 가사가 말풍선으로 온다 ──
  let lineNow = "", lineOf = "", songOf = -1, reacted = 0;
  function tick() {
    if (!d.isOn()) return; const off = document.hidden; // 화면이 꺼져 있어도 가사는 쌓인다
    const i = cur(), t = i >= 0 ? T()[i] : null, L = d.lyr(), at = audio.currentTime + 0.15; if (shownOf !== i + "," + !audio.paused) { light(); if (tab === "more") fill(); paintSoon(); }
    const p = audio.duration ? (audio.currentTime / audio.duration) * 100 : 0; box.style.setProperty("--p", p.toFixed(2) + "%");
    const s = T().reduce((n, x) => n + (x.likes || 0) + (x.plays || 0), 0) + "," + T().length; if (s !== sig) { sig = s; counts(); }
    if (!t || audio.paused) return;
    let k = -1; while (k + 1 < L.length && L[k + 1].t <= at) k++; const text = k >= 0 ? L[k].text : ""; if (text !== lineNow) { lineNow = text; box.querySelectorAll(".tk-row[data-room]").forEach((r) => { const x = rooms.get(r.dataset.room); if (liveOf(x)) r.querySelector("small").replaceChildren(...rich(h("i"), last(x)).childNodes); }); }
    // 단톡방 밖에 있어도 노래를 듣는 동안에는 가사 이야기가 이어지고, 안 읽은 수로 쌓인다
    if (!off && ai && stand() === ALL && friends.length > 1 && t.lrc) {
      if (tkSong !== i || (at < 4 && atWas > at + 20)) { tkSong = i; tk = 0; tkAt = 0; if (talks.get(t.title)) talks.delete(t.title); } atWas = at; // 다시 들으면 다른 대화를 받는다. 되감아도 한 말은 다시 하지 않는다
      lyricTalk(i); const tl = talks.get(t.title); if (tl?.length) { while (tk < tl.length && saidIt(tl[tk])) tk++; while (tk < tl.length && at - tl[tk].t > 25) tk++; if (tk < tl.length && tl[tk].t + 1 <= at && !busy(ALL) && !asking[ALL] && Date.now() - tkAt > 1800) { tkAt = Date.now(); const m = tl[tk++]; say(ALL, { who: m.who, text: m.text }); } }
    }
    const rest = audio.duration - audio.currentTime; if (rest > 5) ended = false; else if (rest < 1.6 && !ended) { ended = true; if (ai && !d.on("hlBtn") && stand() === ALL && audio.duration > 30) (ends.get(t.title) || []).filter((m) => !saidIt(m)).forEach((m, n) => setTimeout(() => say(ALL, { who: m.who, text: m.text }), 1800 + n * 2600)); } // 끝까지 들으면 한두 명이 감상평을 남긴다. 하이라이트만 들을 때는 없다
    const seeing = !off && room && liveOf({ name: room }), at1 = stand(), who = at1 === ALL ? t.producer : at1; if (seeing && asking[room] && !busy(room)) waiting(room, room === ALL ? folk()[(at / 4 | 0) % folk().length].name : room);
    if (songOf !== i + "@" + at1) { songOf = i + "@" + at1; reacted = 0; lineOf = ""; say(at1, { sys: `♪ ${t.title}` }); if (!t.lrc) say(at1, { who, text: "가사 없이 듣는 곡이에요. 소리를 조금 올려 보세요 (음악)", tmp: 1 }); paintSoon(); }
    const key = i + ":" + k; if (key === lineOf || k < 0) { if (seeing && k + 1 < L.length && L[k + 1].t - at > 2.5 && L[k + 1].t - at < 60) waiting(room, who); return; } lineOf = key;
    if (!text) return; say(at1, { who, text, at0: L[k].t, of: i });
    if (room === ALL && friends.length > 1 && (!ai || talks.get(t.title)?.length === 0) && !busy(ALL) && ++reacted % 8 === 0 && reacted <= 16) { const o = folk().filter((f) => f.name !== t.producer), n = (k * 7 + i * 3) >>> 0; setTimeout(() => { if (room === ALL && cur() === i && !audio.paused) { const w = o[n % o.length].name; const x = newOne(REACT, n); if (x) say(ALL, M(w, x)); } }, 1100); }
  }
  setInterval(tick, 160); ["play", "pause", "emptied"].forEach((n) => audio.addEventListener(n, () => d.isOn() && light()));

  // ── 아래에서 올라오는 판 ──
  function sheet(title, rows, extra) {
    if (sheetEl.hidden) history.pushState({ ...(history.state || {}), talkS: 1 }, ""); sheetEl.hidden = false; const p = h("div", "tk-sh", title ? h("p", "", title) : null, extra); p.setAttribute("role", "dialog"); p.setAttribute("aria-label", title || "메뉴");
    rows.forEach(([k, n, f, cls, now]) => p.append(btn("tk-si " + (cls || ""), "", () => { if (now) f(); const off = sheetOff(); if (f && !now) off.then(f); }, k ? ic(k) : null, h("span", "", n)))); sheetEl.replaceChildren(p); p.querySelector("button")?.focus({ preventScroll: true });
  }
  const sheetOff = () => new Promise((r) => { // 뒤로 가기가 끝난 다음에 다음 일을 한다
    if (sheetEl.hidden) return r(); sheetEl.hidden = true; if (!history.state?.talkS) return r(); const t = setTimeout(r, 400); addEventListener("popstate", () => { clearTimeout(t); r(); }, { once: true }); history.back();
  });
  sheetEl.addEventListener("click", (e) => { if (e.target === sheetEl) sheetOff(); }); addEventListener("keydown", (e) => { if (e.key === "Escape" && d.isOn() && !sheetEl.hidden) { e.stopPropagation(); sheetOff(); } }, true);
  const drop = (name) => { gen[name] = (gen[name] || 0) + 1; }, after = (msg) => { if (room) { const y = msgsEl.scrollTop; draw(rooms.get(room)); msgsEl.scrollTop = y; } paint(); d.toast(msg); };
  const wipeRoom = (name) => sheet(`‘${name}’ 의 대화를 모두 지울까요? 되돌릴 수 없어요`, [["trash", "대화 전체 삭제", () => { drop(name); wipe(name); after("대화를 모두 지웠어요"); }, "red"], ["x", "그만두기"]]);
  // 채팅 목록에서 길게 누르거나 오른쪽 단추를 누르면 나오는 메뉴 (카톡과 같은 것)
  const rename = (name) => {
    const f = h("input", "tk-find"); f.type = "text"; f.maxLength = 20; f.value = nameOf(name); f.placeholder = name; f.setAttribute("aria-label", "채팅방 이름");
    const done = (v) => { optSet(name, { nick: v && v !== name ? v : "" }); if (room === name) rhead.querySelector("h1").firstChild.textContent = nameOf(name); paint(); d.toast(v && v !== name ? "채팅방 이름을 바꿨어요" : "원래 이름으로 돌렸어요"); };
    sheet("채팅방 이름은 나에게만 보여요", [["chat", "이 이름으로 바꾸기", () => done(f.value.trim())], ...(optOf(name).nick ? [["rep", "원래 이름으로", () => done("")]] : []), ["x", "그만두기"]], f); f.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); sheetOff().then(() => done(f.value.trim())); } }); f.focus({ preventScroll: true }); f.select();
  };
  const leaveRoom = (name) => sheet(`‘${nameOf(name)}’ 방에서 나갈까요? 대화가 모두 지워지고 목록에서 사라져요. 친구 목록에서 다시 열 수 있어요`, [["trash", "채팅방 나가기", () => { drop(name); wipe(name); saw(name); optSet(name, { out: Date.now(), pin: false, mute: false, nick: "" }); if (room === name) { if (wide() && rooms.has(ALL)) openRoom(ALL, true); else shut(); } paint(); d.toast("채팅방에서 나왔어요"); }, "red"], ["x", "그만두기"]]);
  const rowMenu = (name) => {
    const r = rooms.get(name); if (!r) return; const p = pinned(name), q = !!optOf(name).mute;
    sheet(nameOf(name), [["chat", "채팅방 열기", () => openRoom(name)], ...(name === ALL ? [] : [["friend", "프로필 보기", () => openProf(name)]]), ["note", "채팅방 이름 바꾸기", () => rename(name)],
      ["pin", p ? "상단 고정 해제" : "채팅방 상단 고정", () => { optSet(name, { pin: !p }); paint(); d.toast(p ? "상단 고정을 풀었어요" : "위에 고정했어요"); }],
      ["bell", q ? "알림 켜기" : "알림 끄기", () => { optSet(name, { mute: !q }); paint(); d.toast(q ? "알림을 켰어요" : "알림을 껐어요. 새 글 수를 아래 채팅 단추에 세지 않아요"); }],
      ...(unread(r) ? [["copy", "읽음으로 표시", () => { saw(name); paint(); }]] : []),
      name === ALL || d.single() ? ["trash", "대화 전체 삭제", () => wipeRoom(name), "red"] : ["trash", "채팅방 나가기", () => leaveRoom(name), "red"]]);
  };
  let rowHeld = false, rowHold = 0, rx = 0, ry = 0; const rowOf = (e) => e.target.closest?.(".tk-row[data-room]")?.dataset.room;
  body.addEventListener("pointerdown", (e) => { rowHeld = false; clearTimeout(rowHold); const n = rowOf(e); if (!n || e.button || e.pointerType === "mouse") return; rx = e.clientX; ry = e.clientY; rowHold = setTimeout(() => { rowHeld = true; navigator.vibrate?.(12); rowMenu(n); }, 480); });
  body.addEventListener("pointermove", (e) => { if (Math.hypot(e.clientX - rx, e.clientY - ry) > 10) clearTimeout(rowHold); }); ["pointerup", "pointercancel"].forEach((n) => body.addEventListener(n, () => clearTimeout(rowHold))); body.addEventListener("scroll", () => clearTimeout(rowHold), { passive: true });
  body.addEventListener("contextmenu", (e) => { const n = rowOf(e); if (!n) return; e.preventDefault(); clearTimeout(rowHold); if (!rowHeld && sheetEl.hidden) rowMenu(n); });
  body.addEventListener("click", (e) => { if (rowHeld) { rowHeld = false; e.preventDefault(); e.stopPropagation(); } }, true); // 길게 누른 다음 손을 떼도 방이 열리지 않게
  const memMenu = (name) => { const l = mem.filter((x) => x.r === ALL || x.r === name); sheet(l.length ? "AI 가 기억하는 것이에요. 누르면 잊어요. 말버릇(짧게 쓰는지, 자주 웃는지)도 익혀요. 이 기기에만 저장돼요" : "아직 기억하는 것이 없어요. 대화하다 보면 하나씩 기억해요", [...l.slice().reverse().map((x) => ["x", x.t, () => { mem = mem.filter((y) => y !== x); keepMem(); d.toast("잊었어요"); }]), ...(l.length ? [["trash", "모두 잊기", () => { mem = mem.filter((y) => !l.includes(y)); keepMem(); hab = {}; keepHab(); d.toast("모두 잊었어요"); }, "red"]] : [["x", "닫기"]])]); };
  const roomMenu = (name) => sheet(name, [["friend", name === ALL ? "내 프로필" : "프로필", () => openProf(name === ALL ? ME : name)], ["cam", "대화 캡처해서 카톡으로 공유", () => pickOn("shot")], ["x", "메시지 골라서 삭제", () => pickOn("del")], ...(aiCan ? [["friend", ai ? "AI 대화 끄기" : "AI 대화 켜기", () => (ai ? aiSet(false) : aiAsk())], ...(ai ? [["chat", "AI 가 기억하는 것", () => memMenu(name)], ["trash", "모든 대화와 기억 지우기", () => listMenu()]] : [])] : []), ...(ai ? [["chat", "이야깃거리 출처: 위키백과 (CC BY-SA)", () => window.open("https://ko.wikipedia.org/", "_blank", "noopener")]] : []), ["trash", "이 방 대화 전체 삭제", () => wipeRoom(name), "red"]]);
  const listMenu = () => sheet("대화 지우기", [["trash", "모든 대화와 기억 지우기", () => sheet("모든 방의 대화와 AI 가 기억하는 것을 지울까요? 되돌릴 수 없어요", [["trash", "전부 삭제", () => { rooms.forEach((_, n) => { drop(n); wipe(n); }); mem = []; keepMem(); hab = {}; keepHab(); after("모든 대화와 기억을 지웠어요"); }, "red"], ["x", "그만두기"]]), "red"], ...[...rooms.keys()].map((n) => ["chat", `${n} 비우기`, () => wipeRoom(n)])]);

  // ── 메시지 고르기: 지우기("del")는 하나씩, 캡처("shot")는 처음과 끝 사이를 통째로 ──
  let pick = "", from = null; const picks = new Set(), pickBar = h("div", "tk-pick"); pickBar.hidden = true; roomEl.append(pickBar);
  const els = () => [...msgsEl.querySelectorAll(".tk-m:not(.tk-wait)")].filter((e) => e.msg);
  function pickOn(mode, one) {
    if (!els().length) { d.toast("고를 대화가 없어요"); return; } pick = mode; picks.clear(); from = null; roomEl.classList.add("picking"); if (one) { picks.add(one); from = one; }
    else if (mode === "shot") { const L = els(), v = msgsEl.getBoundingClientRect(); L.filter((e) => { const r = e.getBoundingClientRect(); return r.top >= v.top - 4 && r.bottom <= v.bottom + 4; }).forEach((e) => picks.add(e.msg)); } pickPaint();
  }
  function pickEnd() { if (!pick) return; pick = ""; picks.clear(); roomEl.classList.remove("picking"); pickBar.hidden = true; els().forEach((e) => e.classList.remove("sel")); }
  function pickPaint() {
    els().forEach((e) => e.classList.toggle("sel", picks.has(e.msg))); pickBar.hidden = false; const n = picks.size, shot = pick === "shot", go = btn("tk-go", "", () => { if (!picks.size) return; if (shot) capture(els().map((e) => e.msg).filter((m) => picks.has(m))); else { const ids = new Set([...picks].map((m) => m.id)), name = room; sheet(`고른 메시지 ${ids.size}개를 지울까요?`, [["trash", "삭제", () => { wipe(name, ids); pickEnd(); after("지웠어요"); }, "red"], ["x", "그만두기"]]); } }, shot ? `캡처 ${n}` : `삭제 ${n}`); go.disabled = !n;
    pickBar.replaceChildren(btn("", "", pickEnd, "취소"), h("span", "", shot ? "첫 말과 끝 말을 눌러 고르세요" : "지울 말을 눌러 고르세요"), go);
  }
  msgsEl.addEventListener("click", (e) => { // 고르는 중이거나 길게 누른 다음이면 원래 누르기를 막는다
    if (held) { held = false; e.preventDefault(); e.stopPropagation(); return; } if (!pick) return; e.preventDefault(); e.stopPropagation(); const el = e.target.closest(".tk-m"), m = el?.msg; if (!m) return;
    if (pick === "del") picks.has(m) ? picks.delete(m) : picks.add(m);
    else if (!from || !els().some((x) => x.msg === from)) { picks.clear(); picks.add(m); from = m; } else { const L = els().map((x) => x.msg), a = L.indexOf(from), b = L.indexOf(m); picks.clear(); L.slice(Math.min(a, b), Math.max(a, b) + 1).forEach((x) => picks.add(x)); from = null; } pickPaint();
  }, true);
  let held = false, hold = 0, hx = 0, hy = 0; const msgMenu = (m) => { const name = room; if (m.del) return sheet("", [["trash", "내 화면에서 지우기", () => { wipe(name, new Set([m.id])); after("지웠어요"); }, "red"], ["x", "닫기"]]); sheet("", [["chat", "댓글", () => reSet(m)], ...(m.text ? [["copy", "복사", () => navigator.clipboard?.writeText(m.text).then(() => d.toast("복사했어요"), () => d.toast("복사하지 못했어요"))]] : []), ["cam", "여기부터 캡처", () => pickOn("shot", m)], ["x", "여러 개 골라 삭제", () => pickOn("del", m)], ...(m.who === ME ? [["trash", "모두에게서 삭제", () => { unsay(name, m); }, "red"]] : []), ["trash", m.who === ME ? "내 화면에서만 삭제" : "이 메시지 삭제", () => { wipe(name, new Set([m.id])); after("지웠어요"); }, "red"]]); };
  msgsEl.addEventListener("pointerdown", (e) => { held = false; clearTimeout(hold); const el = e.target.closest(".tk-m"); if (pick || !el?.msg || e.button || e.pointerType === "mouse") return; hx = e.clientX; hy = e.clientY; hold = setTimeout(() => { held = true; navigator.vibrate?.(12); msgMenu(el.msg); }, 480); });
  msgsEl.addEventListener("pointermove", (e) => { if (Math.hypot(e.clientX - hx, e.clientY - hy) > 10) clearTimeout(hold); }); ["pointerup", "pointercancel"].forEach((n) => msgsEl.addEventListener(n, () => clearTimeout(hold))); msgsEl.addEventListener("scroll", () => clearTimeout(hold), { passive: true });
  msgsEl.addEventListener("contextmenu", (e) => { const el = e.target.closest(".tk-m"); if (!el?.msg || e.target.closest("a")) return; e.preventDefault(); if (!pick && !held && sheetEl.hidden) msgMenu(el.msg); });

  // ── 캡처: 고른 말을 대화방 모습 그대로 그림 한 장으로 ──
  const SHOT = 60;
  async function capture(list) {
    if (list.length > SHOT) { list = list.slice(-SHOT); d.toast(`한 장에 ${SHOT}개까지라 뒤쪽 ${SHOT}개만 담았어요`); }
    let blob; try { blob = await paper(list); } catch (_) {} if (!blob) { d.toast("그림을 만들지 못했어요"); return; }
    const file = new File([blob], "talk.png", { type: "image/png" }), url = URL.createObjectURL(blob), im = pic(url, "tk-shot"), can = !!navigator.canShare?.({ files: [file] }), copy = !!(navigator.clipboard?.write && window.ClipboardItem); im.alt = "캡처한 대화";
    const save = () => { const a = h("a", ""); a.href = url; a.download = `카톡대화_${new Date().toLocaleDateString("sv")}.png`; a.click(); d.toast("그림을 저장했어요"); }, toClip = () => navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]).then(() => d.toast("복사했어요. 카카오톡 대화창에 Ctrl+V 로 붙여 넣으세요"), () => d.toast("복사하지 못했어요. 저장해서 보내 주세요")); setTimeout(() => URL.revokeObjectURL(url), 6e5);
    const pc = !navigator.maxTouchPoints || matchMedia("(pointer: fine)").matches, rows = [];
    const send = ["share", pc ? "다른 앱으로 공유" : "카카오톡으로 공유", () => navigator.share({ files: [file] }).catch((e) => { if (e.name !== "AbortError") { save(); } }), pc ? "" : "kk"], clip = ["copy", pc ? "복사해서 카카오톡에 붙여넣기" : "그림 복사", toClip, pc ? "kk" : ""];
    if (pc) { if (copy) rows.push(clip); if (can) rows.push(send); } else { if (can) rows.push(send); if (copy) rows.push(clip); } rows.push(["down", "그림 저장", save], ["x", "닫기"]); const name = !pc && can ? "공유 목록에서 카카오톡을 고르면 친구나 단톡방으로 보낼 수 있어요" : "이 그림을 카카오톡으로 보내 보세요";
    sheet(name, rows.map(([k, n, f, c]) => [k, n, f && (() => { f(); pickEnd(); }), c, !!f]), h("div", "tk-shotw", im)); // 공유와 복사는 누른 바로 그때 불러야 브라우저가 허락한다
  }
  const got = new Map(), pull = (src) => { if (!got.has(src)) got.set(src, new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; })); return got.get(src); };
  async function paper(list) {
    const W = 400, cs = getComputedStyle(box), col = (n) => cs.getPropertyValue("--" + n).trim(), F = (s, w = 400) => `${w} ${s}px Pretendard, system-ui, sans-serif`, cv = document.createElement("canvas"), g = cv.getContext("2d"), ops = [], srcs = new Set([MEPIC]); await document.fonts?.ready; got.clear();
    const fc = (m) => (m.who === ME ? [] : m.who === ALL ? [] : [face0(m.who)]); list.forEach((m) => { fc(m).forEach((s) => srcs.add(s)); if (m.card != null) srcs.add(cover(T()[m.card])); else if (m.emo != null) srcs.add(bun(m.emo)); else if (m.my != null) srcs.add(myUrl(m.my)); else (m.text.match(/\([가-힣]+\)/g) || []).forEach((p) => { const k = FACE.indexOf(p.slice(1, -1)); if (k >= 0) srcs.add(face(k)); }); });
    const P = new Map(await Promise.all([...srcs].map(async (s) => [s, await pull(s)])));
    const wrap = (s, max, font, size) => { // 글과 작은 얼굴을 폭에 맞춰 줄로 나눈다
      g.font = font; const rows = [{ w: 0, it: [] }], add = (o) => { let r = rows.at(-1); if (r.w + o.w > max && r.it.length) { if (o.s?.trim() === "") return; rows.push((r = { w: 0, it: [] })); } r.it.push(o); r.w += o.w; };
      s.split(/(\([가-힣]+\))/).forEach((p) => { const k = p[0] === "(" ? FACE.indexOf(p.slice(1, -1)) : -1; if (k >= 0) { add({ f: face(k), w: size + 8 }); return; } p.split(/(\s+)/).forEach((w) => { if (!w) return; const n = g.measureText(w).width; if (n <= max) add({ s: w, w: n }); else [...w].forEach((c) => add({ s: c, w: g.measureText(c).width })); }); }); return rows;
    };
    const rr = (x, y, w, hh, r) => { g.beginPath(); g.roundRect(x, y, w, hh, r); }, img = (s, x, y, w, hh, r) => { const i = P.get(s); g.save(); rr(x, y, w, hh, r); g.clip(); if (i) { const k = Math.max(w / i.width, hh / i.height); g.drawImage(i, x + (w - i.width * k) / 2, y + (hh - i.height * k) / 2, i.width * k, i.height * k); } else { g.fillStyle = "#dfe7ec"; g.fillRect(x, y, w, hh); } g.restore(); };
    const text = (rows, x, y, font, size, c, lh) => { g.font = font; g.fillStyle = c; g.textBaseline = "middle"; rows.forEach((r, i) => { let q = x; r.it.forEach((o) => { if (o.f) { const p = P.get(o.f); if (p) g.drawImage(p, q + 1, y + i * lh + lh / 2 - (size + 6) / 2, size + 6, size + 6); } else g.fillText(o.s, q, y + i * lh + lh / 2); q += o.w; }); }); };
    const you = col("you"), meC = col("me"), ink = col("ink"), tc = col("time"); let y = 58, last = null, lastD = null;
    list.forEach((m, k) => {
      if (!lastD || !same(lastD, m.at)) { const s = day(m.at), yy = y + 6; ops.push(() => { g.font = F(12); const w = g.measureText(s).width + 26; g.fillStyle = root.dataset.talk === "dark" ? "rgba(255,255,255,.12)" : "rgba(60,88,108,.42)"; rr((W - w) / 2, yy, w, 24, 12); g.fill(); g.fillStyle = "#fff"; g.textBaseline = "middle"; g.fillText(s, (W - w) / 2 + 13, yy + 12.500); }); y += 42; lastD = m.at; last = null; }
      if (m.del) { const yy = y + 8; ops.push(() => { g.font = F(12); const w = g.measureText(GONE).width + 26; g.fillStyle = root.dataset.talk === "dark" ? "#252525" : "#b1c3d5"; rr((W - w) / 2, yy, w, 26, 13); g.fill(); g.fillStyle = root.dataset.talk === "dark" ? "#b5b5b5" : "#111315"; g.textBaseline = "middle"; g.fillText(GONE, (W - w) / 2 + 13, yy + 13.5); }); y += 42; last = null; return; }
      const me = m.who === ME, tie = last === m.who, nx = list[k + 1], tail = !nx || nx.del || nx.who !== m.who, x0 = me ? 0 : 60; y += tie ? 4 : 10; if (!me && !tie) { const yy = y, w = m.who; ops.push(() => { img(face0(w), 12, yy, 40, 40, 16); g.font = F(12.500); g.fillStyle = tc; g.textBaseline = "middle"; g.fillText(w, 60, yy + 8); }); y += 20; }
      let w, hh, paint; if (m.card != null) { const t = T()[m.card]; w = 190; hh = 190 + 52; const tt = wrap(t.title, 166, F(14, 600), 14)[0], full = wrap(t.title, 166, F(14, 600), 14).length > 1; paint = (x, yy) => { g.fillStyle = you; rr(x, yy, w, hh, 16); g.fill(); img(cover(t), x, yy, w, 190, [16, 16, 0, 0]); text([tt], x + 12, yy + 196, F(14, 600), 14, ink, 22); if (full) { g.fillText("…", x + 12 + tt.w, yy + 207); } text(wrap(t.producer || "", 160, F(12), 12).slice(0, 1), x + 12, yy + 217, F(12), 12, col("sub"), 20); }; }
      else if (m.emo != null || m.my != null) { w = hh = 118; const s = m.my != null ? myUrl(m.my) : bun(m.emo); paint = (x, yy) => { const i = P.get(s); if (i) { const z = Math.min(w / i.width, hh / i.height); g.drawImage(i, x + (w - i.width * z) / 2, yy + (hh - i.height * z) / 2, i.width * z, i.height * z); } }; }
      else { const ly = m.at0 != null, rows = wrap((ly ? "♪ " : "") + m.text, me ? 256 : 232, F(15), 15), lh = 21, qf = [F(13, 600), F(13)], q = m.re ? [wrap(`${m.re.who}에게 댓글`, 220, qf[0], 13)[0], wrap(m.re.text.replace(/\([가-힣]+\)/g, ""), 220, qf[1], 13)[0]] : [], qh = q.length ? 50 : 0; w = Math.max(...rows.map((r) => r.w), ...q.map((r) => r.w)) + 24; hh = rows.length * lh + 16 + qh; paint = (x, yy) => { g.fillStyle = me ? meC : you; rr(x, yy, w, hh, tie ? 16 : me ? [16, 5, 16, 16] : [5, 16, 16, 16]); g.fill(); q.forEach((r, i) => text([r], x + 12, yy + 8 + i * 19, qf[i], 13, me ? "#191919" : ink, 19)); if (qh) { g.fillStyle = "rgba(128,128,128,.35)"; g.fillRect(x + 12, yy + 51, w - 24, 1); } text(rows, x + 12, yy + 8 + qh, F(15), 15, me ? "#191919" : ink, lh); }; }
      const x = me ? W - 12 - w : x0, yy = y; ops.push(() => { paint(x, yy); if (tail) { const s = clock(m.at); g.font = F(11); g.fillStyle = tc; g.textBaseline = "middle"; g.fillText(s, me ? x - 5 - g.measureText(s).width : x + w + 5, yy + hh - 8); } }); y += hh; last = m.who;
    });
    const H = Math.ceil(y + 46), z = Math.min(2, 15000 / H), name = room || ALL; cv.width = Math.round(W * z); cv.height = Math.round(H * z); g.scale(z, z); g.fillStyle = col("room"); g.fillRect(0, 0, W, H); g.font = F(16, 600); g.fillStyle = ink; g.textBaseline = "middle"; g.textAlign = "center"; g.fillText(name, W / 2, 30); g.textAlign = "left"; ops.forEach((f) => f());
    g.font = F(11); g.fillStyle = tc; g.textAlign = "center"; g.fillText(`${ai ? "AI가" : "재미로"} 꾸민 대화 · 바니 플레이리스트 ${location.host}`, W / 2, H - 18); return new Promise((r) => cv.toBlob(r, "image/png"));
  }

  // ── AI 가 켜져 있는지 묻는다 ──
  fetch("talk").then((r) => (r.ok ? r.json() : null)).then((j) => { if (!j) return; aiCan = !!j.on; ai = aiCan && localStorage.getItem("talkAge") === "1"; if (aiCan && room && !d.single() && localStorage.getItem("talkAge") == null && sheetEl.hidden) aiAsk(); sun = j.weather || null; if (ai && room) { const s = near(); draw(rooms.get(room)); if (s) bottom(); if (room === ALL && !d.single()) today(); } }).catch(() => {});

  // ── 켜고 끄기 ──
  box.classList.add("talk"); if (history.state?.talk || history.state?.talkP || history.state?.talkS) history.replaceState(null, ""); // 새로 고친 뒤 남은 표시는 지운다
  let built = null, big = wide();
  addEventListener("resize", () => { if (!d.isOn() || wide() === big) return; big = wide(); if (big && !room) openRoom(rooms.has(ALL) ? ALL : friends[0]?.name, true); else paint(); });
  function enter() {
    if (!d.isOn()) { eqOpen(false); if (history.state?.talk || history.state?.talkP || history.state?.talkS) history.back(); sheetEl.hidden = true; pickEnd(); closeProf(true); room = null; box.classList.remove("in"); return; }
    if (!T().length) return; if (built !== T()) { built = T(); make(); }
    box.classList.toggle("single", d.single()); paint(); loadMine();
    if (d.single()) openRoom(T()[cur()]?.producer || friends[0]?.name, true); else if (wide() && !room) openRoom(ALL, true);
  }
  enter(); return { enter, paint };
};
