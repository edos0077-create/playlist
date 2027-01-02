// 바니 블록: 당근밭 블록 퍼즐. 규칙은 arcade/block/rules.js, 그림은 arcade/block/ (모두 GPT 로 받은 우리 그림)
// 놀이 셋: stage 단계(목표를 채우면 끝) · time 타임어택(90초) · free 끝없이
// 기기에 남기는 것: "block-stage" { 단계: 별, f: 끝없이 최고, t: 타임어택 최고 } (로그인하면 play.js 가 서버와 합친다), "block-now" 끝없이 하던 판, "block-opt" 소리·진동·노래 순서, "block-heard" 요즘 나온 노래
import { N, GOLD, fits, full, put, play, score, deal, turn, anyTurn, rise, gap, tall, stage, done, cleared, stars, suit, field, moles, tileOf, MOLE, LAST, TIMED, dice, jot } from "./arcade/block/rules.js?v=6";
const $ = (i) => document.getElementById(i), el = (t, x, c) => { const e = document.createElement(t); if (x != null) e.textContent = x; if (c) e.className = c; return e; }, get = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (_) { return d; } }, set = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch (_) { /* 저장을 못 해도 게임은 된다 */ } };
const P = window.Play, B = document.body, cv = $("cv"), cx = cv.getContext("2d"), calm = matchMedia("(prefers-reduced-motion: reduce)").matches, won = (n) => n.toLocaleString("ko");
const VEG = ["", "당근", "토마토", "옥수수", "양배추", "가지", "블루베리", "무", "황금 당근", "호박 폭탄", "바위", "금 간 바위", "얼음", "두더지"], WORD = ["w0", "w1", "w2", "w3", "w4", "w5", "w6", "w7", "w8", "w9"], TIME = TIMED, opt = { sfx: 1, song: 1, buzz: 1, ...get("block-opt", {}) };
let g = null, L = null, held = null, hint = null, fx = [], bits = [], shake = 0, raf = 0, last = 0, shown = 0, dpr = 1, sel = null, lock = false;

// ── 그림 ── 칸 크기에 맞춰 한 번 줄여 둔 것을 쓴다 (매번 줄이면 느리고 거칠다)
const pic = (n) => { const i = new Image(); i.src = `arcade/block/${n}.webp?v=1`; return i; }, TILE = pic("tiles"), MORE = pic("tiles2"), CELL = pic("cell"), FRAME = pic("frame"); let tile = [], cell = null, frame = null, mini = [];
const fit = (im, sx, sy, sw, sh, w, h = w) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w * dpr)); c.height = Math.max(1, Math.round(h * dpr)); const x = c.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(im, sx, sy, sw, sh, 0, 0, c.width, c.height); return c; };
function bake() { if (!L || ![TILE, MORE, CELL, FRAME].every((i) => i.complete && i.naturalWidth)) return; const q = TILE.naturalHeight; const set = (u) => [null, ...Array.from({ length: 14 }, (_, i) => fit(i < 8 ? TILE : MORE, (i < 8 ? i : i - 8) * q, 0, q, q, u))]; tile = set(L.u); mini = set(L.m); cell = fit(CELL, 0, 0, CELL.naturalWidth, CELL.naturalHeight, L.u); frame = fit(FRAME, 0, 0, FRAME.naturalWidth, FRAME.naturalHeight, L.f); wake(); }
for (const i of [TILE, MORE, CELL, FRAME]) i.onload = bake;
const art = Promise.all([TILE, MORE, CELL, FRAME].map((i) => i.decode().catch(() => {})));

// ── 자리 ── 세로: 점수 · 판 · 조각 · 노래. 가로: 왼쪽에 점수와 토끼, 가운데 판, 오른쪽에 조각
const RIM = 0.064; // 테두리 그림에서 안쪽까지의 비율
function lay() {
  const W = innerWidth, H = innerHeight, sa = probe(), wide = W > H * 1.05, low = H < 520, pad = W < 400 ? 4 : 10; dpr = Math.min(3, devicePixelRatio || 1); let f, x, y, T, top, song;
  if (wide) {
    f = Math.min(H - sa.t - sa.b - (low ? 8 : 32), W * 0.56); const side = Math.min(low ? 210 : 300, (W - sa.l - sa.r - f) / 2 - 24); x = (W - f) / 2; y = sa.t + (H - sa.t - sa.b - f) / 2;
    top = [x - side - 24, y, side, f - 58]; song = [x - side - 24, y + f - 48, side]; T = [0, 1, 2].map((i) => ({ x: x + f + 20, y: y + (i * f) / 3, w: side, h: f / 3 }));
  } else {
    const th = H < 640 ? 104 : H < 760 ? 118 : H < 1000 ? 130 : 176, tray = (q) => Math.min(190, q * 0.35), room = H - sa.t - sa.b - th - 46 - 26; f = Math.min(W - pad * 2, 720, room / 1.35); if (tray(f) === 190) f = Math.min(W - pad * 2, 720, room - 190);
    const h = tray(f), free = Math.max(0, room - f - h); x = (W - f) / 2; y = sa.t + 6 + th + free * 0.3; top = [x + 6, y - th - 2, f - 12, th]; const ty = y + f + 6 + free * 0.2; T = [0, 1, 2].map((i) => ({ x: x + (i * f) / 3, y: ty, w: f / 3, h })); song = [x + 6, H - sa.b - 46 - 8, f - 12];
  }
  const rim = f * RIM, u = (f - rim * 2) / N; L = { W, H, f, x, y, bx: x + rim, by: y + rim, u, m: u * 0.66, T, wide };
  B.classList.toggle("wide", wide); B.classList.toggle("low", low); const v = { tx: top[0], ty: top[1], tw: top[2], th: top[3], sx: song[0], sy: song[1], sw: song[2], bx: L.bx, by: L.by, bs: u * N }; for (const k in v) B.style.setProperty("--" + k, v[k] + "px");
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); bake(); wake();
}
const box = el("div"); box.style.cssText = "position:fixed;visibility:hidden;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)"; B.append(box); const probe = () => { const s = getComputedStyle(box); return { t: parseFloat(s.paddingTop) || 0, r: parseFloat(s.paddingRight) || 0, b: parseFloat(s.paddingBottom) || 0, l: parseFloat(s.paddingLeft) || 0 }; };

// ── 소리 ── 나무 건반 소리를 그때그때 만든다. 콤보가 이어질수록 높은 음으로 올라간다
let ac = null; const KEYS = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28];
function wakeAudio() { if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ac = new A(); } if (ac.state === "suspended") ac.resume().catch(() => {}); }
function note(k, at = 0, vol = 0.16, len = 0.35) { if (!ac || !opt.sfx) return; const t = ac.currentTime + at, f = 392 * 2 ** (k / 12); for (const [r, v, d] of [[1, 1, len], [3.93, 0.28, len * 0.25]]) { const o = ac.createOscillator(), q = ac.createGain(); o.frequency.value = f * r; q.gain.setValueAtTime(0, t); q.gain.linearRampToValueAtTime(vol * v, t + 0.004); q.gain.exponentialRampToValueAtTime(0.0005, t + d); o.connect(q).connect(ac.destination); o.start(t); o.stop(t + d + 0.02); } }
const buzz = (p) => { if (opt.buzz) try { navigator.vibrate?.(p); } catch (_) { /* 진동이 없는 기기 */ } };
const ring = (n, combo) => { const s = Math.min(combo - 1, 6); for (let i = 0; i < 3 + n; i++) note(KEYS[Math.min(KEYS.length - 1, s + i)], i * 0.055, 0.17); if (n > 1) for (const k of [0, 4, 7]) note(KEYS[Math.min(4, s)] + k - 12, 0.02, 0.1, 0.7); };

// ── 노래 ── 바니 플레이어의 노래를 섞어서 튼다. 박자에 맞춰 토끼가 까딱인다
const au = $("au"), songs = [], bar = $("song"); let si = -1, beat = null;
const sid = (s) => { let h = 0x811c9dc5; for (const c of new TextEncoder().encode(s)) { h ^= c; h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16); }, url = (p, v) => p.split("/").map(encodeURIComponent).join("/") + (v ? `?v=${v}` : ""), away = (() => { try { return !window.top.location.href; } catch (_) { return true; } })();
// 단계가 바뀔 때마다 새 노래가 하이라이트(highlights.json)부터 나온다. 랜덤이면 요즘 나온 노래를 뒤로 미루고, 단계별이면 단계마다 정해진 노래다
let spots = {}, list = [], tuned = 0, want = 0, vol = 0.6; const json = (u) => fetch(u, { cache: "no-cache" }).then((r) => r.json());
const loaded = Promise.all([json("playlist.json"), json("highlights.json").catch(() => ({}))]).then(([p, h]) => { spots = h; list = p.tracks.filter((t) => !t.locked && !(away && t.metaHidden)); const l = [...list], old = get("block-heard", []); for (let i = l.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [l[i], l[j]] = [l[j], l[i]]; } l.sort((a, b) => old.indexOf(sid(a.src)) - old.indexOf(sid(b.src))); const q = new URLSearchParams(location.search).get("song"), k = l.findIndex((t) => sid(t.src) === q); if (k > 0) l.unshift(...l.splice(k, 1)); songs.push(...l); }).catch(() => { bar.hidden = true; });
// 서버가 노래를 중간부터 보내 주지 못해서, 한 곡을 통째로 받은 다음 하이라이트로 건너뛴다. 다음 곡은 미리 받아 둔다
const box2 = new Map(); let late = false; const take = (s) => { const id = sid(s.src), u = url(s.src, s.v); if (!box2.has(id)) box2.set(id, fetch(u).then((r) => { if (!r.ok) throw r.status; return r.blob(); }).then((b) => URL.createObjectURL(b)).catch(() => (box2.delete(id), u))); return box2.get(id); };
const ahead = () => { const n = opt.order && g?.st ? list[g.n % list.length] : songs[(si + 1) % songs.length], keep = [songs[si], n].filter(Boolean).map((s) => sid(s.src)); for (const [id, q] of box2) if (!keep.includes(id)) { box2.delete(id); q.then((u) => u.startsWith("blob:") && u !== au.src && URL.revokeObjectURL(u)); } if (n && opt.song && !navigator.connection?.saveData) take(n); };
function tune(step = 1) {
  if (!songs.length) return; si = (si + step + songs.length) % songs.length; const s = songs[si], id = sid(s.src), k = si; bar.querySelector("b").textContent = s.title.replace(/_/g, " "); bar.querySelector("small").textContent = s.producer || ""; beat = null; set("block-heard", [...get("block-heard", []).filter((x) => x !== id), id].slice(-(songs.length >> 1)));
  if (!opt.song) { late = true; return; } late = false; const swap = (src) => { if (k !== si) return; vol = au.volume = 0; want = Math.max(0, (spots[id]?.[0] ?? -1) - 0.8); au.src = src; sing(); }; take(s).then((src) => { if (k !== si) return; if (au.paused) swap(src); else { want = -1; setTimeout(swap, 260, src); } }); // 앞 노래는 새 노래가 준비될 때까지 이어지다가 살짝 줄고 넘어간다
  fetch(`rhythm/${id}.json`).then((r) => (r.ok ? r.json() : 0)).then((j) => { if (j && k === si) beat = { bpm: j.bpm, fix: (j.fix || 0) / 1000 }; }).catch(() => {});
}
au.onloadedmetadata = () => { if (want > 0 && want < au.duration - 8) au.currentTime = want; want = 0; };
setInterval(() => { const to = want ? 0 : 0.6; if (au.paused || au.seeking || vol === to) return; vol = Math.max(0, Math.min(0.6, vol + (to ? 0.03 : -0.13))); au.volume = vol; }, 50);
const songOf = (n) => loaded.then(() => { if (g?.n !== n || tuned === n) return; tuned = n; if (opt.order && list.length) si = songs.indexOf(list[(n - 1) % list.length]) - 1; tune(); });
function sing() { bar.classList.toggle("off", !opt.song); $("songB").setAttribute("aria-pressed", !!opt.song); if (opt.song && g && !document.hidden) { if (si < 0) return loaded.then(() => si < 0 && tune()); if (late) return tune(0); if (au.src) au.play().catch(() => {}); } else au.pause(); }
let bad = 0; au.onended = () => { bad = 0; tune(); }; au.onplaying = () => { bad = 0; ahead(); }; au.onerror = () => { if (au.src && ++bad < 4) tune(); }; $("songB").onclick = () => { opt.song = opt.song ? 0 : 1; set("block-opt", opt); sing(); }; $("nextB").onclick = () => { opt.song = 1; set("block-opt", opt); tune(); };

// ── 토끼 ──
const bun = $("bun"); let moodT = 0; const mood = (f, ms) => { bun.dataset.f = f; clearTimeout(moodT); if (ms) moodT = setTimeout(rest, ms); }, rest = () => { if (g) bun.dataset.f = g.b.reduce((a, v) => a + !!v, 0) > 42 ? 3 : 0; };

// ── 판 ──
const save = () => { if (g?.mode === "free") set("block-now", !g.over && !g.dead ? { mode: "free", b: g.b, h: g.h, fall: g.fall, left: g.left, ups: g.ups, link: g.link, pts: g.pts, combo: g.combo, miss: g.miss, crop: g.crop, top: g.top, mv: g.mv, key: g.key, log: g.log, rose: g.rose } : null); };
const okSave = (s) => s && Array.isArray(s.b) && s.b.length === 64 && s.b.every((v) => Number.isInteger(v) && v >= 0 && v <= 8) && Array.isArray(s.h) && s.h.length === 3 && s.h.every((p) => !p || (Array.isArray(p.c) && p.w && p.h)) && Number.isFinite(s.pts) && Array.isArray(s.crop) && s.fall;
const KEY = { free: "f", time: "t" }, won3 = () => get("block-stage", {}), mark = (k, v) => { set("block-stage", { ...won3(), [k]: v }); P?.touch(); }, open = () => Math.min(LAST, 1 + Math.max(0, ...Object.keys(won3()).map(Number).filter(Number.isInteger))), sum3 = () => Object.entries(won3()).reduce((a, [n, s]) => a + (+n <= LAST ? s : 0), 0), wait = () => (g.st ? g.st.up : gap(g.ups)), hand = () => suit(deal(g.b, g.st ? g.st.hard : g.pts, Math.random, !!g.fall), g.st);
// 그림을 다 받은 뒤에 바꿔서 깜깜해지지 않는다
let sky2 = ""; const place2 = (s) => { sky2 = s; const i = new Image(), f = () => { if (sky2 === s) B.dataset.sky = s; }; i.onload = i.onerror = f; i.src = `arcade/block/${s}-${innerWidth >= innerHeight ? "wide" : "tall"}.webp?v=1`; };
const SKY = ["day", "dusk", "night", "snow", "fest"], PLACE = ["당근밭", "노을 농장", "달밤 밭", "겨울 밭", "수확 축제"];
function sky() { if (g.st) { delete B.dataset.soon; return place2(SKY[g.st.c]); } sky2 = ""; const n = g.pts, s = n < 1500 ? "day" : n < 4000 ? "dusk" : "night"; if (n > 1000) B.dataset.soon = n > 3300 ? "night" : "dusk"; B.dataset.sky = s; }
// q = { mode, n } 새 판, 또는 저장해 둔 판
function begin(q) {
  g = { mode: "free", fall: 1, b: new Array(64).fill(0), h: null, pts: 0, combo: 0, miss: 0, crop: new Array(15).fill(0), top: 0, mv: 0, lines: 0, links: 0, ups: 0, rose: 0, log: "", key: "", ...q }; ticket(q); g.st = g.mode === "stage" ? stage(g.n) : null; g.best0 = g.st ? 0 : won3()[KEY[g.mode]] || 0; g.over = g.dead = g.win = false; g.see = null; g.max = g.mode === "time" ? TIME : g.st?.t || 0; g.t = g.max; g.run = false;
  if (g.st && !q.b) g.b = field(g.st); if (!(g.left > 0)) g.left = wait(); if (!g.h || g.h.every((p) => !p)) g.h = hand(); lock = false; held = hint = sel = null; fx = []; bits = []; shown = g.pts; clock.at = 0;
  shut(); go("game"); B.dataset.mode = g.mode; sky(); hud(); rest(); save(); wakeAudio(); g.st ? (songOf(g.n), sing2()) : sing(); g.h.forEach((p, i) => p && fx.push({ k: "in", i, t: 0, d: 0.3, w: i * 0.06 })); wake(); if (!g.h.some((p) => p && anyTurn(g.b, p))) end();
}
// 순위: 판을 시작할 때 서버의 표를 받고, 끝나면 놓은 차례를 보낸다. 표가 없으면(인터넷이 끊겼거나 예전에 하던 판) 그냥 놀기만 한다
const ask = async (b) => (await fetch("rank", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ g: "block", ...b }) })).json();
function ticket(q) { const was = g; if (g.mode === "stage" || q.b || !P?.t) return; ask({ a: "start", m: g.mode }).then((r) => { if (r.k && !was.rose) { was.key = r.k; save(); } }).catch(() => {}); }
const luck = () => (g.key ? dice(g.key, g.rose) : Math.random);
const sing2 = () => { if (si >= 0 && tuned === g.n) sing(); }, again = () => begin({ mode: g.mode, n: g.n }), mmss = (t) => `${(t / 60) | 0}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
// 목표 이름, 세는 말, 그림, 한마디
const GOAL = { crop: ["채소", "개 수확하기", 0, ""], veg: ["", "개 수확하기", 0, ""], line: ["가로줄", "개 지우기", 0, ""], link: ["연쇄", "번 터뜨리기", 0, "내려온 채소로 줄이 또 차면 연쇄예요"], combo: ["콤보", " 만들기", 0, "세 번 놓기 전에 또 지우면 이어져요"], gold: ["황금 당근", "개 수확하기", GOLD, ""], bomb: ["호박 폭탄", "개 터뜨리기", 9, "줄에 넣고 지우면 둘레까지 펑!"], rock: ["바위", "개 깨기", 10, "두 번 지워야 깨져요"], mole: ["두더지", "마리 잡기", 13, "두더지가 있는 줄을 지우면 잡아요"], ice: ["얼음", "개 녹이기", 12, "그 줄이나 바로 옆을 지우면 녹아요"] };
const NEWS = { 6: [9, "줄에 넣고 지우면 둘레까지 펑!"], 21: [10, "두 번 지워야 깨져요. 폭탄도 통해요"], 41: [13, "세 번 놓을 때마다 도망가요"], 61: [12, "내려오지 않아요. 옆을 지우면 녹아요"] }, gname = (q) => GOAL[q.k][0] || VEG[q.v], gpic = (q) => GOAL[q.k][2] || q.v;
const veg = (v) => { const i = el("i", null, v > 8 ? "vg v2" : "vg"); i.style.backgroundPosition = `${v > 8 ? ((v - 9) / 5) * 100 : ((v - 1) / 7) * 100}% 0`; return i; };
function hud() {
  const c = $("cmb"), b = $("bst"), s = g.st; c.classList.toggle("on", g.combo > 1); if (g.combo > 1) c.textContent = `콤보 ${g.combo}`; $("goal").hidden = !s; $("pts").hidden = !!s;
  if (s) { const u = el("span", "", "lf"), top = el("div"); top.dataset.n = s.goals.length; for (const q of s.goals) { const e = el("span"), n = done(q, g); e.append(gpic(q) ? veg(gpic(q)) : el("em", q.k === "line" ? "줄" : gname(q)), el("b", `${n}/${q.size}`)); e.classList.toggle("ok", n >= q.size); e.setAttribute("aria-label", `${gname(q)} ${n}/${q.size}`); top.append(e); } $("goal").replaceChildren(top, u); b.textContent = `${s.n}단계`; if (s.t) clock(); else { const left = Math.max(0, s.m - g.mv); u.textContent = `남은 조각 ${left}번`; u.classList.toggle("hot", left <= 5); } } else if (g.mode === "free") b.textContent = won(Math.max(g.best0, g.pts)); else clock();
}
// 타임어택 시계: 첫 조각을 집을 때부터 간다. 멈춤 창이 떠 있거나 다른 앱을 보는 동안에는 멈춘다
function clock() { if (!g?.max) return; const now = performance.now(), dt = clock.at ? Math.min(0.5, (now - clock.at) / 1000) : 0; clock.at = now; if (g.run && !g.over && $("pop").hidden && !document.hidden) { const was = Math.ceil(g.t); g.t = Math.max(0, g.t - dt); if (Math.ceil(g.t) < was && g.t < 5) note(12, 0, 0.08, 0.1); if (!g.t && !lock) end(); wake(); } const b = g.st ? $("goal").querySelector(".lf") : $("bst"); if (!b) return; b.textContent = (g.st ? "남은 시간 " : "") + mmss(Math.ceil(g.t)); b.classList.toggle("hot", g.t <= 10); }
setInterval(clock, 100);
function go(at) { B.dataset.at = at; $("home").hidden = at !== "home"; $("game").hidden = at !== "game"; if (at === "home") { g = null; au.pause(); const n = open(), all = !!won3()[LAST], f = won3().f || 0, t = won3().t || 0; delete B.dataset.soon; place2(SKY[((n - 1) / 20) | 0]); $("stageB").textContent = all ? "100단계 모두 성공!" : `${n}단계 시작`; $("timeB").querySelector("small").textContent = t ? `최고 ${won(t)}` : "90초 승부"; $("freeB").querySelector("small").textContent = okSave(get("block-now")) ? "하던 판 이어서" : f ? `최고 ${won(f)}` : "막힐 때까지"; } wake(); }
// 타임어택에서 막히거나 넘치면 끝나지 않고 10초를 쓰고 밭을 새로 간다
function plow() { g.log += "~~~"; for (let i = 0; i < 64; i++) if (g.b[i]) fx.push({ k: "pop", at: i, v: g.b[i], t: 0, w: (i % N) * 0.03, d: 0.5, vx: 0, vy: -2, r: 1 }); g.b = new Array(64).fill(0); g.h = hand(); g.dead = false; g.ups = Math.max(0, g.ups - 4); g.left = wait(); g.combo = 0; g.t = Math.max(0, g.t - 10); fx.push({ k: "num", n: "밭 갈기 -10초", x: N / 2, y: N / 2, t: 0, d: 1.3, c: "#ff9a8a" }); note(-20, 0, 0.2, 0.4); mood(4, 1000); hud(); wake(); }

// 기록과 판은 놓는 순간 끝까지 셈해 두고, 화면만 g.see 로 한 단계씩 보여 준다 (보여 주는 동안에는 조각을 집지 못한다)
function place(i, x, y) {
  g.run = true;  const p = g.h[i], was = g, { steps, out } = play(g.b, p, x, y, g.fall), ox = x + p.w / 2, oy = y + p.h / 2; g.mv++; if (!g.st) g.log += jot(p, x, y); g.b = out; g.h[i] = null; sel = null; g.see = steps[0].lines ? steps[0].out : null;
  p.c.forEach(([a, c]) => fx.push({ k: "set", at: (y + c) * N + x + a, t: 0, d: 0.16 })); note(KEYS[0] - 12, 0, 0.2, 0.16); buzz(12);
  const all = [], tally = (l, q) => l.forEach((d, k) => { const r = score(g, d, k ? { c: [] } : q); g.combo = r.combo; g.miss = r.miss; g.pts += r.add; if (d.lines) { for (const q of d.gone) g.crop[d.on[q]]++; g.top = Math.max(g.top, g.combo); g.lines += d.lines; if (k) g.links++; g.link = Math.max(g.link || 0, k + 1); if (g.mode === "time") g.t = Math.min(TIME, g.t + 2); } all.push({ d, r, k, combo: g.combo, pts: g.pts }); });
  tally(steps, p); g.win = !!g.st && cleared(g.st, g); if (!g.win && g.st && g.mv % 3 === 0) { const z = moles(g.b, g.st, g); if (z) { g.b = z.out; all.push({ hop: z }); tally(z.steps, { c: [] }); g.win = cleared(g.st, g); } } if (!g.win && wait() && --g.left <= 0) { const q = rise(g.b, luck()); g.b = q.out; g.ups++; g.rose++; g.left = wait(); g.dead = !!q.dead; all.push({ rise: q }); tally(q.steps, { c: [] }); g.win = !!g.st && cleared(g.st, g); }
  const next = () => {
    if (g !== was) return; g.see = null; lock = false; if (g.win) return hud(), win(); if (g.max && !g.t) return end(); if (g.dead) return g.mode === "time" ? plow() : (hud(), end()); if (g.st?.m && g.mv >= g.st.m) return hud(), end(); if (g.h.every((q) => !q)) { g.h = hand(); g.h.forEach((_, j) => fx.push({ k: "in", i: j, t: 0, d: 0.28, w: 0.08 + j * 0.07 })); note(7, 0.1, 0.05); }
    hud(); sky(); rest2(); if (!g.h.some((q) => q && anyTurn(g.b, q))) g.mode === "time" ? plow() : end(); else save(); wake();
  }, rest2 = () => { if (!all.some((s) => s.d?.lines)) rest(); }, later = (f, s) => setTimeout(() => g === was && f(), s * 1000), down = (m, then) => { let far = 0; for (const [a, b] of m) { const n = (b - a) / N, t = 0.13 + n * 0.035; far = Math.max(far, t); fx.push({ k: "fall", at: b, n, t: 0, d: t }); } wake(); later(() => { if (m.length) { note(-17, 0, 0.16, 0.12); buzz(10); } then(); }, far); };
  const show = (i) => {
    if (g !== was) return; if (i >= all.length) return next(); const { d, r, k, combo, pts, rise: q, hop: z } = all[i]; if (z) { lock = true; g.see = z.up; for (const q of z.to) { fx.push({ k: "set", at: q, t: 0, d: 0.26 }); dust(q, 10); } note(12, 0, 0.1, 0.1); note(16, 0.07, 0.1, 0.1); wake(); return later(() => show(i + 1), 0.3); }
    if (q) { lock = true; g.see = q.packed.out; return later(() => down(q.packed.moves, () => { if (q.dead) return next(); g.see = q.up; fx.push({ k: "up", t: 0, d: 0.34 }); note(-20, 0, 0.2, 0.3); note(-13, 0.1, 0.14, 0.25); buzz(30); wake(); later(() => show(i + 1), 0.42); }), 0.12); }
    if (!d.lines) return show(i + 1); g.see = d.out; const cxy = k || i ? [N / 2, d.r[0]] : [ox, oy];
    for (const q of d.gone) { const a = q % N, c = (q / N) | 0; fx.push({ k: "pop", at: q, v: d.on[q] === MOLE ? 14 : d.on[q], t: 0, w: Math.hypot(a + 0.5 - cxy[0], c + 0.5 - cxy[1]) * 0.032, d: 0.62, vx: (Math.random() - 0.5) * 3.4, vy: -3.6 - Math.random() * 2.4, r: (Math.random() - 0.5) * 5 }); }
    for (const q of d.r) fx.push({ k: "bar", r: q, t: 0, d: 0.34 }); for (const q of d.c) fx.push({ k: "bar", c: q, t: 0, d: 0.34 }); fx.push({ k: "num", n: (k ? "연쇄 " : "") + "+" + r.add, x: cxy[0], y: cxy[1], t: 0, d: 0.95, w: 0.1 }); if (g.mode === "time") fx.push({ k: "num", n: "+2초", x: N / 2, y: 1.4, t: 0, d: 0.9, c: "#8be9ff" });
    for (const q of d.hit) { fx.push({ k: "set", at: q, t: 0, d: 0.25 }); dust(q, 10); note(-16, 0.04, 0.16, 0.12); } const caught = d.gone.some((q) => d.on[q] === MOLE); for (const q of d.boom) { fx.push({ k: "boom", x: (q % N) + 0.5, y: ((q / N) | 0) + 0.5, t: 0, d: 0.42 }); note(-24, 0, 0.3, 0.5); note(-19, 0.03, 0.2, 0.35); if (!calm) shake = 11; }
    ring(d.lines, combo); buzz(d.lines > 1 ? [20, 30, 40] : 25); if ((d.lines > 1 || k) && !calm) shake = Math.min(10, (d.lines + k) * 2.6);
    const w = r.clean ? 4 : Math.min(3, Math.max(d.lines - 2, k ? 2 : -1, combo >= 8 ? 3 : combo >= 5 ? 2 : combo >= 3 ? 1 : d.lines > 1 ? 0 : -1)); if (caught || d.boom.length || w >= 0) cheer(caught ? 9 : d.boom.length && w < 3 ? 8 : Math.max(0, w)); mood(d.lines > 1 || combo > 2 ? 2 : 1, 1300);
    $("read").textContent = `${k ? "연쇄! " : ""}${d.lines}줄 수확, ${won(pts)}점`; const e = $("pts"); e.classList.remove("up"); void e.offsetWidth; e.classList.add("up"); hud(); wake();
    if (!d.fell) return show(i + 1); lock = true; later(() => { g.see = d.fell.out; down(d.fell.moves, () => (i + 1 < all.length ? later(() => show(i + 1), 0.12) : next())); }, calm ? 0.06 : 0.21);
  };
  save(); show(0);
}
const dust = (q, v) => { if (!calm) for (let i = 0; i < 5; i++) bits.push({ x: L.bx + ((q % N) + 0.5) * L.u, y: L.by + (((q / N) | 0) + 0.7) * L.u, v, a: (Math.random() - 0.5) * L.u * 7, b: -L.u * (2 + Math.random() * 4), t: 0.15, r: Math.random() * 6, s: L.u * 0.2 }); };
// 톡 누르면 조각이 오른쪽으로 돈다
function spin(i) { const p = g.h[i]; if (!p) return; const q = turn(p); note(9, 0, 0.09, 0.12); buzz(8); if (JSON.stringify(q.c) === JSON.stringify(p.c) && p.g < 0) return wake(); g.h[i] = q; fx = fx.filter((f) => !((f.k === "spin" || f.k === "back") && f.i === i)); fx.push({ k: "spin", i, t: 0, d: 0.15 }); save(); wake(); }
function cheer(i) { const w = $("word"); w.style.backgroundImage = `url(arcade/block/${WORD[i]}.webp?v=1)`; w.classList.remove("go"); void w.offsetWidth; w.classList.add("go"); }

// 끝: 아래에서부터 밭이 잠들고 결과가 나온다
function end() {
  if (g.over) return; if (held) drag(null); g.over = lock = true; sel = hint = null; mood(4); let pt = 0; if (!g.st) { if (g.mode === "free") set("block-now", null); if (g.pts > g.best0) mark(KEY[g.mode], g.pts); pt = Math.min(g.mode === "time" ? 60 : 100, Math.round(g.pts / 40)); } give(pt); cheer(g.max && !g.t ? 6 : 7);
  for (let i = 0; i < 64; i++) if (g.b[i]) fx.push({ k: "dim", at: i, t: 0, w: 0.5 + (N - 1 - ((i / N) | 0)) * 0.07, d: 0.25 }); [7, 4, 2, 0].forEach((k, i) => note(k - 5, 0.45 + i * 0.16, 0.14, 0.5)); wake();
  const was = g; setTimeout(() => { if (g === was) { mood(5); result(pt); } }, calm ? 900 : 1700);
}
const give = (pt) => { if (pt) { P?.earn(pt); P?.touch(); } }, coin = (pt) => { const p = el("p", null, "pt"), i = new Image(); i.src = "arcade/shop/coin.webp?v=1"; i.alt = "바니 포인트"; p.append(i, `+${pt}P`); return p; }, star = (n) => { const d = el("div", null, "stars"); d.setAttribute("role", "img"); d.setAttribute("aria-label", `별 ${n}개`); for (let i = 0; i < 3; i++) d.append(el("i", null, i < n ? "on" : "")); return d; }, row = (...k) => { const d = el("div", null, "two"); d.append(...k); return d; }, home = () => icon(3, "처음 화면", () => { save(); shut(); go("home"); });
// 단계 성공: 새로 받은 별 하나에 10P, 큰 고비를 처음 깨면 50P 더, 마지막 단계는 300P 더
function win() {
  g.over = lock = true; const s = g.st, left = s.t ? g.t : s.m - g.mv, n = stars(s, left), all = won3(), old = all[s.n] || 0, more = Math.max(0, n - old) * 10 + (old || !s.big ? 0 : s.n === LAST ? 300 : 50); if (n > old) mark(s.n, n); give(more); cheer(5); mood(2); buzz([30, 40, 60]); [0, 4, 7, 12, 16].forEach((k, i) => note(k, 0.1 + i * 0.1, 0.17, 0.5)); wake();
  const was = g; setTimeout(() => { if (g !== was) return; if (s.n === LAST) return finale(more); pop(2, `${s.n}단계 성공!`, [star(n), el("p", s.t ? `${Math.floor(left)}초 남기고 성공했어요` : `조각 ${left}번 남기고 성공했어요`), ...(more ? [coin(more)] : []), ...(s.n % 20 ? [] : [el("p", `이제 ${PLACE[s.c + 1]}으로 가요!`.replace("제으로", "제로"), "new")]), btn("다음 단계", () => intro(s.n + 1)), row(home(), icon(4, "이 단계 다시 하기", again), icon(8, "단계 고르기", () => map()))]); }, 1300);
}
function finale(pt) { const f = $("fin"), q = sum3(); shut(); f.querySelector("p").textContent = q >= LAST * 3 ? "별 300개를 모두 모았어요!" : `모은 별 ${q}/${LAST * 3}`; f.querySelector("div").replaceChildren(...(pt ? [coin(pt)] : []), btn("별 더 모으기", () => { f.hidden = true; go("home"); map(0); }), home()); f.querySelector(".i3").addEventListener("click", () => { f.hidden = true; }); f.hidden = false; $("game").inert = true; f.querySelector(".btn").focus({ preventScroll: true }); [0, 4, 7, 12, 16, 19, 24].forEach((k, i) => note(k, i * 0.12, 0.17, 0.7)); }
function intro(n) {
  const s = stage(n), new1 = NEWS[n], one = s.goals.length === 1, k = [el("p", s.big ? `${PLACE[s.c]} · 큰 고비!` : PLACE[s.c], "sm")]; for (const q of s.goals) { const p = el("p", null, "aim"); if (gpic(q)) p.append(veg(gpic(q))); p.append(`${gname(q)} ${q.size}${GOAL[q.k][1]}`); k.push(p); }
  if (new1) { const d = el("div", null, "news"); d.append(veg(new1[0]), el("b", `새로 나왔어요: ${VEG[new1[0]]}`), el("small", new1[1])); k.push(d); } else if (one && GOAL[s.goals[0].k][3]) k.push(el("p", GOAL[s.goals[0].k][3]));
  k.push(el("p", s.t ? `${s.t}초 안에` : `조각 ${s.m}번 안에`, s.t ? "new" : ""), btn("시작!", () => begin({ mode: "stage", n })), row(icon(8, "단계 고르기", () => map(((n - 1) / 20) | 0)), home())); pop(s.big || s.t ? 4 : 0, `${n}단계`, k, new1 || !one);
}
function map(page = ((open() - 1) / 20) | 0) { const all = won3(), top = open(), w = el("div", null, "map"); for (let n = page * 20 + 1; n <= page * 20 + 20; n++) { const b = btn(null, () => intro(n), n % 10 ? "st" : "st big"); if (n > top) { b.disabled = true; b.append(el("i", null, "lk")); b.setAttribute("aria-label", `${n}단계, 아직 잠겨 있어요`); } else { b.append(el("b", n), star(all[n] || 0)); b.setAttribute("aria-label", `${n}단계, 별 ${all[n] || 0}개`); if (n === top) b.classList.add("now"); } w.append(b); } const l = btn("이전", () => map(page - 1), "tog"), r = btn("다음", () => map(page + 1), "tog"); l.disabled = !page; r.disabled = page === LAST / 20 - 1; pop(0, PLACE[page], [el("p", `${page * 20 + 1}~${page * 20 + 20}단계 · 모은 별 ${sum3()}/${LAST * 3}`, "sm"), w, row(l, home(), r)], true); }
function pop(face, title, kids, slim) { $("pop").classList.toggle("slim", !!slim); $("popT").textContent = title; document.querySelector("#pop .face").dataset.f = face; $("popB").replaceChildren(...kids); $("pop").hidden = false; for (const q of ["game", "home"]) $(q).inert = true; $("popB").querySelector(".btn")?.focus({ preventScroll: true }); }
const shut = () => { $("pop").hidden = true; for (const q of ["game", "home"]) $(q).inert = false; }, btn = (x, f, c = "btn") => { const b = el("button", x, c); b.onclick = f; return b; }, icon = (n, t, f) => { const b = btn("", f, `ic i${n}`); b.setAttribute("aria-label", t); return b; };
function result(pt) {
  if (g.st) { const s = g.st, why = g.dead ? "밭이 넘쳤어요" : s.t && !g.t ? "시간이 다 됐어요" : s.m && g.mv >= s.m ? "조각을 다 썼어요" : "놓을 곳이 없어요", rest = s.goals.filter((q) => done(q, g) < q.size).map((q) => (q.k === "combo" ? `콤보 ${q.size}` : `${gname(q)} ${q.size - done(q, g)}${q.k === "link" ? "번" : q.k === "mole" ? "마리" : "개"}`)); return pop(5, `${s.n}단계 아쉬워요`, [el("p", why), el("p", `남은 목표: ${rest.join(", ")}`, "new"), btn("다시 하기", again), row(home(), icon(8, "단계 고르기", () => map(s.c)))]); }
  const up = g.pts > g.best0, crop = el("div", null, "crop"), k = [el("div", won(g.pts), "sum"), el("p", up ? (g.best0 ? "새 최고 기록!" : "첫 기록!") : `최고 기록까지 ${won(g.best0 - g.pts)}점`, up ? "new" : "")];
  g.crop.forEach((n, v) => { if (v && n) { const s = el("span"); s.append(veg(v), `${n}`); s.setAttribute("aria-label", `${VEG[v]} ${n}개`); crop.append(s); } }); if (crop.children.length) k.push(crop); if (g.top > 1) k.push(el("p", `가장 긴 콤보 ${g.top}`));
  const was = g; if (pt) k.push(coin(pt)); k.push(send(g), btn("한 판 더!", again), row(home(), icon(5, "순위표", () => board(was.mode)))); pop(up ? 2 : 5, up ? "대풍년이에요!" : g.mode === "time" ? "시간이 다 됐어요" : g.dead ? "밭이 넘쳤어요" : "밭이 꽉 찼어요", k);
}
// 기록 올리기 (회원증의 닉네임으로 저절로)
function send(s) {
  const p = el("p", "", "rk"), go = async () => { p.textContent = "순위를 확인하는 중이에요"; try { const r = await ask({ a: "end", k: s.key, log: s.log, t: P.t }); if (r.error || r.off) throw r; p.textContent = r.kept ? `내 순위 ${r.me}위` : r.me ? `${r.me}위에 올랐어요!` : "아쉽게 100위 안에 못 들었어요"; p.classList.toggle("up", !r.kept && !!r.me); } catch (e) { const b = btn("다시 올리기", go, "txt"); p.replaceChildren(e?.error || "순위표에 연결하지 못했어요", " ", b); } };
  if (s.key && P?.t && s.pts) go(); else p.textContent = P?.t && s.pts ? "인터넷 없이 시작한 판이라 순위에는 안 올라가요" : ""; return p;
}
async function board(m = "time") {
  const L = el("ol", null, "list"), say = (x) => L.replaceChildren(el("p", x)), tabs = el("div", null, "pair"); for (const [k, n] of [["time", "타임어택"], ["free", "끝없이"]]) { const b = btn(n, () => board(k), "tog"); b.setAttribute("aria-pressed", k === m); tabs.append(b); } say("불러오는 중이에요"); const back = !!g; pop(2, "순위표", [tabs, L, row(...(back ? [icon(4, "한 판 더", again)] : []), home())], true);
  try { const r = await (await fetch(`rank?g=block&m=${m}&u=${get("rb-me", "")}`)).json(); if (!L.isConnected) return; if (r.off || r.error) throw 0; if (!r.top.length) return say("아직 기록이 없어요. 첫 1위가 되어 보세요!"); L.replaceChildren(...r.top.map(([n, p], i) => { const e = el("li", null, i + 1 === r.me ? "me" : ""), no = el("i", i + 1); if (i < 3) { const q = new Image(); q.src = `arcade/grade/m${i + 1}.webp?v=1`; q.alt = `${i + 1}위`; no.replaceChildren(q); } e.append(no, el("b", n), el("span", won(p))); return e; })); if (r.me > 50) L.append(el("p", `나는 ${r.me}위예요`)); } catch (_) { if (L.isConnected) say("순위표를 불러오지 못했어요. 잠시 뒤 다시 열어 주세요"); }
}
function pause() {
  if (!g || g.over || !$("pop").hidden) return; drag(null); const t = (k, x) => { const b = btn(x, () => { opt[k] = opt[k] ? 0 : 1; b.setAttribute("aria-pressed", !!opt[k]); set("block-opt", opt); if (k === "song") sing(); }, "tog"); b.setAttribute("aria-pressed", !!opt[k]); return b; }, pr = el("div", null, "pair"), two = el("div", null, "two");
  pr.append(t("sfx", "효과음"), ...(navigator.vibrate ? [t("buzz", "진동")] : [])); if (g.st) { const say = () => (opt.order ? "노래: 단계별" : "노래: 랜덤"), b = btn(say(), () => { opt.order = opt.order ? 0 : 1; set("block-opt", opt); b.textContent = say(); }, "tog"); pr.append(b); } const redo = icon(4, "새로 하기", () => { if (!redo.sure) { redo.sure = 1; note2.textContent = "한 번 더 누르면 처음부터 시작해요"; return; } again(); }), note2 = el("p", g.mode === "free" ? "하던 판은 저절로 저장돼요" : g.st ? g.st.goals.map((q) => `${gname(q)} ${q.size}${GOAL[q.k][1]}`).join(", ") : "시계도 멈췄어요"); two.append(home(), redo); pop(0, "잠깐 쉬는 중", [pr, btn("계속하기", shut), two, note2]);
}
$("pauseB").onclick = pause; $("stageB").onclick = () => intro(open()); $("mapB").onclick = () => map(); $("rankB").onclick = () => board(); $("freeB").onclick = () => { const s = get("block-now"); begin(okSave(s) ? { ...s, mode: "free" } : { mode: "free" }); };
$("timeB").onclick = () => { const f = () => begin({ mode: "time" }); if (won3().t) return f(); pop(1, "타임어택", [el("p", "90초 동안 최고 점수!", "aim"), el("p", "한 번 수확할 때마다 2초가 늘어요"), el("p", "막히면 10초를 쓰고 밭을 새로 갈아요"), el("p", "첫 조각을 집으면 시계가 가요"), btn("시작!", f), row(home())]); };

// ── 손가락 ── 조각은 손가락보다 위에 떠서 가려지지 않는다. 놓을 자리는 가까운 칸으로 맞춰 준다
const trayAt = (x, y) => L.T.findIndex((t, i) => g.h[i] && x >= t.x - 4 && x < t.x + t.w + 4 && y >= t.y - 14 && y < t.y + t.h + 20);
function aim() {
  hint = null; if (!held?.go) return; const p = g.h[held.i], fx0 = (held.x - (p.w * L.u) / 2 - L.bx) / L.u, fy = (held.y - held.up - (p.h * L.u) / 2 - L.by) / L.u; let m = 0.95; // 이 안에 놓을 수 있는 칸이 있으면 그리로
  for (let y = Math.floor(fy); y <= Math.floor(fy) + 1; y++) for (let x = Math.floor(fx0); x <= Math.floor(fx0) + 1; x++) { const d = Math.hypot(x - fx0, y - fy); if (d < m && fits(g.b, p, x, y)) { m = d; hint = { i: held.i, x, y }; } } lines();
}
const lines = () => { if (hint) hint.f = full(put(g.b, g.h[hint.i], hint.x, hint.y), !!g.fall); };
function drag(h) { if (!h && held?.go && g?.h[held.i]) fx.push({ k: "back", i: held.i, x: held.x, y: held.y - held.up, t: 0, d: 0.16 }); held = h; hint = null; wake(); }
cv.addEventListener("pointerdown", (e) => { wakeAudio(); if (!g || lock || held || B.dataset.at !== "game" || e.button) return; const i = trayAt(e.clientX, e.clientY); if (i < 0) return; sel = null; const up = e.pointerType === "mouse" ? 0 : Math.max(64, (g.h[i].h * L.u) / 2 + 42); held = { i, id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, up: 0, to: up, t: 0, go: false }; g.run = true; try { cv.setPointerCapture(e.pointerId); } catch (_) { /* 이미 뗀 손가락 */ } wake(); });
cv.addEventListener("pointermove", (e) => { if (held?.id !== e.pointerId) return; held.x = e.clientX; held.y = e.clientY; if (!held.go && Math.hypot(held.x - held.x0, held.y - held.y0) < 9) return; held.go = true; aim(); wake(); });
cv.addEventListener("pointerup", (e) => { if (held?.id !== e.pointerId) return; if (!held.go) { const i = held.i; held = hint = null; return spin(i); } held.up = held.to; held.x = e.clientX; held.y = e.clientY; aim(); if (hint) { const h = hint; held = hint = null; place(h.i, h.x, h.y); } else drag(null); }); cv.addEventListener("pointercancel", (e) => { if (held?.id === e.pointerId) drag(null); });
// 글쇠: 1·2·3 으로 고르고 화살표로 옮겨 Enter 나 Space 로 놓는다. R 은 돌리기. Esc 는 멈추기
addEventListener("keydown", (e) => {
  if (!$("pop").hidden) { if (e.key === "Escape" && g && !g.over) shut(); return; } if (!g || lock || held) return; if (e.key === "Escape") return sel ? ((sel = hint = null), wake()) : pause();
  if (/^[123]$/.test(e.key)) { const i = e.key - 1, p = g.h[i]; if (p) { sel = { i, x: (N - p.w) >> 1, y: (N - p.h) >> 1 }; hint = { ...sel, no: !fits(g.b, p, sel.x, sel.y) }; if (!hint.no) lines(); wake(); } return; }
  if (sel && /^[rRㄱ]$/.test(e.key)) { spin(sel.i); const p = g.h[sel.i]; sel.x = Math.min(sel.x, N - p.w); sel.y = Math.min(sel.y, N - p.h); hint = { ...sel, no: !fits(g.b, p, sel.x, sel.y) }; if (!hint.no) lines(); return wake(); }
  const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!sel) return; const p = g.h[sel.i];
  if (d) { e.preventDefault(); sel.x = Math.max(0, Math.min(N - p.w, sel.x + d[0])); sel.y = Math.max(0, Math.min(N - p.h, sel.y + d[1])); hint = { ...sel, no: !fits(g.b, p, sel.x, sel.y) }; if (!hint.no) lines(); wake(); }
  else if ((e.key === "Enter" || e.key === " ") && document.activeElement?.tagName !== "BUTTON") { e.preventDefault(); if (!hint?.no) { const q = sel; hint = null; place(q.i, q.x, q.y); } else note(-12, 0, 0.12, 0.12); }
});

// ── 그리기 ── 움직이는 것이 있을 때만 그린다
const wake = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(draw); } }, ease = (t) => 1 - (1 - t) ** 3;
const at = (im, x, y, s, sc = 1, r = 0, a = 1) => { if (!im) return; cx.globalAlpha = a; if (r || sc !== 1) { cx.save(); cx.translate(x + s / 2, y + s / 2); cx.rotate(r); cx.scale(sc, sc); cx.drawImage(im, -s / 2, -s / 2, s, s); cx.restore(); } else cx.drawImage(im, x, y, s, s); cx.globalAlpha = 1; };
const piece = (p, x, y, u, im, a = 1) => p.c.forEach(([c, d], i) => at(im[tileOf(p, i)], x + c * u, y + d * u, u, 1, 0, a));
function draw(now) {
  raf = 0; const dt = Math.min(0.05, (now - last) / 1000); last = now; cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, L.W, L.H); if (!g || !tile.length) return; let busy = !!held?.go && held.up !== held.to; const V = g.see || g.b; const u = L.u, xy = (i) => [L.bx + (i % N) * u, L.by + ((i / N) | 0) * u];
  if (shake > 0.2) { cx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake); shake *= 0.86; busy = true; } else shake = 0;
  for (const f of fx) { if (f.w > 0) f.w -= dt; else f.t += dt; } fx = fx.filter((f) => f.t < f.d || (f.k === "dim" && g.over)); if (fx.some((f) => f.t < f.d)) busy = true;
  cx.fillStyle = "#2a1410"; cx.fillRect(L.bx - 3, L.by - 3, u * N + 6, u * N + 6); for (let i = 0; i < 64; i++) { const [x, y] = xy(i); cx.drawImage(cell, x, y, u, u); }
  const press = new Map(fx.filter((f) => f.k === "set").map((f) => [f.at, f.t / f.d])), dim = new Map(fx.filter((f) => f.k === "dim").map((f) => [f.at, Math.min(1, f.t / f.d)])), glow = hint?.f && !hint.no ? new Set([...hint.f.r.flatMap((r) => Array.from({ length: N }, (_, j) => r * N + j)), ...hint.f.c.flatMap((c) => Array.from({ length: N }, (_, j) => j * N + c))]) : null, hp = hint && g.h[hint.i];
  const down = new Map(fx.filter((f) => f.k === "fall").map((f) => [f.at, f.n * (1 - (f.t / f.d) ** 2)]));
  const lift = fx.find((f) => f.k === "up"), low = lift ? (1 - ease(lift.t / lift.d)) * u : 0; cx.save(); cx.beginPath(); cx.rect(L.bx - 2, L.by - 2, u * N + 4, u * N + 4); cx.clip(); // 올라오는 줄은 테두리 밑에서 나온다
  for (let i = 63; i >= 0; i--) if (V[i]) { const [x, y0] = xy(i), y = y0 - (down.get(i) || 0) * u + low, t = press.get(i), d = dim.get(i); at(glow?.has(i) && V[i] < GOLD ? tile[hp.v] : tile[V[i]], x, y, u, t != null ? 1 + 0.16 * Math.sin(t * Math.PI) : 1); if (d) { cx.globalAlpha = d * 0.62; cx.fillStyle = "#171433"; cx.fillRect(x + 1, y + 1, u - 2, u - 2); cx.globalAlpha = 1; } }
  cx.restore(); if (hp) { piece(hp, L.bx + hint.x * u, L.by + hint.y * u, u, tile, hint.no ? 0.25 : sel ? 0.8 : 0.5); if (hint.no) { cx.strokeStyle = "#ff5a4a"; cx.lineWidth = 3; for (const [a, c] of hp.c) cx.strokeRect(L.bx + (hint.x + a) * u + 2, L.by + (hint.y + c) * u + 2, u - 4, u - 4); } }
  if (glow?.size) { cx.strokeStyle = "#fff8c8"; cx.lineWidth = Math.max(3, u * 0.08); cx.lineJoin = "round"; for (const r of hint.f.r) cx.strokeRect(L.bx + 1, L.by + r * u + 1, u * N - 2, u - 2); for (const c of hint.f.c) cx.strokeRect(L.bx + c * u + 1, L.by + 1, u - 2, u * N - 2); }
  cx.drawImage(frame, L.x, L.y, L.f, L.f);
  if (g.max) { const r = L.f * RIM, w = L.f * 0.62, x = L.x + (L.f - w) / 2, y = L.y + r * 0.24, h = r * 0.52; for (const [c, q] of [["#0b0b3b", 1], [g.t <= 10 ? "#ff5a4a" : "#8be95a", g.t / g.max]]) { cx.fillStyle = c; cx.fillRect(x - (q === 1 && c === "#0b0b3b" ? 3 : 0), y - (c === "#0b0b3b" ? 3 : 0), c === "#0b0b3b" ? w + 6 : w * q, c === "#0b0b3b" ? h + 6 : h); } }
  if (wait() && !g.over) { const r = L.f * RIM, n = g.left, bad = n <= 3 && tall(V).length, s = bad ? "꽉 찬 세로줄을 비워요!" : `새 줄까지 ${n}`; cx.font = `400 ${Math.round(Math.max(13, Math.min(24, r * 0.66)))}px Big, sans-serif`; cx.textAlign = "center"; cx.textBaseline = "middle"; cx.lineJoin = "round"; cx.lineWidth = 5; cx.strokeStyle = "#0b0b3b"; cx.strokeText(s, L.x + L.f / 2, L.y + L.f - r * 0.5); cx.fillStyle = bad ? "#ff8a7a" : n <= 2 ? "#ffe14a" : "#fff"; cx.fillText(s, L.x + L.f / 2, L.y + L.f - r * 0.5); }
  for (const f of fx) if (f.k === "bar" && f.w === undefined) { const t = f.t / f.d, a = (1 - t) * 0.9; cx.globalAlpha = a; cx.fillStyle = "#fffbe0"; const s = u * N * ease(Math.min(1, t * 2)), o = (u * N - s) / 2, h = u * (1 - t * 0.7), q = (u - h) / 2; if (f.r !== undefined) cx.fillRect(L.bx + o, L.by + f.r * u + q, s, h); else cx.fillRect(L.bx + f.c * u + q, L.by + o, h, s); cx.globalAlpha = 1; }
  for (const f of fx) if (f.k === "boom") { const t = f.t / f.d; for (const [c, k] of [["#ffe14a", 2.1], ["#fffbe0", 1.5]]) { cx.globalAlpha = (1 - t) * 0.85; cx.strokeStyle = c; cx.lineWidth = u * 0.5 * (1 - t); cx.beginPath(); cx.arc(L.bx + f.x * u, L.by + f.y * u, Math.max(1, u * k * ease(t)), 0, 7); cx.stroke(); } cx.globalAlpha = 1; }
  for (const f of fx) if (f.k === "pop") { const [x, y] = xy(f.at); if (f.w > 0) { at(tile[f.v], x, y, u); continue; } const t = f.t / f.d; if (!f.b && !calm) { f.b = 1; for (let i = 0; i < 3; i++) bits.push({ x: x + u / 2, y: y + u / 2, v: f.v, a: (Math.random() - 0.5) * u * 9, b: -u * (2 + Math.random() * 6), t: 0, r: Math.random() * 6, s: u * (0.16 + Math.random() * 0.14) }); } at(tile[f.v], x + (calm ? 0 : f.vx * t * u * 0.5), y + (calm ? 0 : (f.vy * t + 6.4 * t * t) * u * 0.5), u, t < 0.2 ? 1 + t * 1.3 : 1.26 * (1 - (t - 0.2) * 0.95), calm ? 0 : f.r * t, Math.min(1, (1 - t) * 2)); }
  bits = bits.filter((q) => (q.t += dt) < 0.75); for (const q of bits) { q.b += u * 26 * dt; q.x += q.a * dt; q.y += q.b * dt; at(mini[q.v], q.x - q.s / 2, q.y - q.s / 2, q.s, 1, q.r + q.t * 8, 1 - q.t / 0.75); } if (bits.length) busy = true;
  cx.fillStyle = "#2a1410cc"; for (const t of L.T) { cx.beginPath(); cx.roundRect ? cx.roundRect(t.x + 3, t.y + 3, t.w - 6, t.h - 6, 16) : cx.rect(t.x + 3, t.y + 3, t.w - 6, t.h - 6); cx.fill(); } // 조각 칸
  g.h.forEach((p, i) => { if (!p || (held?.go && held.i === i)) return; const t = L.T[i], m = Math.min(L.m, (t.w - 16) / p.w, (t.h - 16) / p.h), k = fx.find((f) => f.k === "in" && f.i === i), b = fx.find((f) => f.k === "back" && f.i === i), s = k ? (k.w > 0 ? 0 : ease(k.t / k.d)) : 1, q = b ? ease(b.t / b.d) : 1, mm = (b ? u + (m - u) * q : m) * s; let x = t.x + t.w / 2, y = t.y + t.h / 2; if (b) { x = b.x + (x - b.x) * q; y = b.y + (y - b.y) * q; } const sp = fx.find((f) => f.k === "spin" && f.i === i); if (sp) { cx.save(); cx.translate(x, y); cx.rotate(-(1 - ease(sp.t / sp.d)) * Math.PI / 2); cx.translate(-x, -y); } if (s) piece(p, x - (p.w * mm) / 2, y - (p.h * mm) / 2, mm, b ? tile : mini, g.over || lock || anyTurn(g.b, p) ? (sel && sel.i !== i ? 0.5 : 1) : 0.38); if (sp) cx.restore(); });
  if (held?.go) { held.t += dt; held.up += (held.to - held.up) * Math.min(1, dt * 22); if (Math.abs(held.to - held.up) < 0.6) held.up = held.to; else aim(); const p = g.h[held.i]; cx.shadowColor = "#0008"; cx.shadowBlur = 0; piece(p, held.x - (p.w * u) / 2, held.y - held.up - (p.h * u) / 2, u, tile, 0.96); cx.shadowColor = "transparent"; }
  cx.textAlign = "center"; cx.textBaseline = "middle"; cx.lineJoin = "round"; for (const f of fx) if (f.k === "num" && !(f.w > 0)) { const t = f.t / f.d, s = Math.min(1, t * 6); cx.globalAlpha = Math.min(1, (1 - t) * 3); cx.font = `400 ${Math.round(u * 0.95 * (0.6 + 0.4 * s))}px Big, sans-serif`; const x = Math.max(L.bx + u * 1.3, Math.min(L.bx + u * 6.7, L.bx + f.x * u)), y = L.by + f.y * u - t * u * 1.3; cx.lineWidth = u * 0.24; cx.strokeStyle = "#0b0b3b"; cx.strokeText(f.n, x, y); cx.fillStyle = f.c || "#ffe14a"; cx.fillText(f.n, x, y); cx.globalAlpha = 1; }
  if (shown !== g.pts) { shown += Math.sign(g.pts - shown) * Math.max(1, Math.ceil(Math.abs(g.pts - shown) * 0.14)); busy = true; } $("pts").textContent = won(shown);
  if (busy) wake();
}
// 박자에 맞춰 까딱 (그리기와 따로, 토끼 그림만)
if (!calm) { const nod = () => { if (g && beat && !au.paused && !document.hidden) { const p = (((au.currentTime - beat.fix) * beat.bpm) / 60) % 1, q = Math.max(0, 1 - ((p + 1) % 1) * 2.4); bun.style.transform = `scale(${1 + q * 0.035}, ${1 - q * 0.055})`; } requestAnimationFrame(nod); }; nod(); }
addEventListener("resize", () => { if (held) drag(null); lay(); }); document.addEventListener("visibilitychange", () => { if (document.hidden) { if (held) drag(null); au.pause(); } else if (g) sing(); });
lay(); go("home"); P?.on(() => { if (!g && $("pop").hidden) go("home"); }); document.fonts?.load("40px Big"); art.then(bake); window.__block = { get g() { return g; }, get L() { return L; }, place, begin, end, intro, map, finale, redraw: wake, get song() { return songs[si] && { id: sid(songs[si].src), at: spots[sid(songs[si].src)]?.[0] }; }, get songs() { return list.map((t) => [sid(t.src), spots[sid(t.src)]?.[0]]); } }; // 검사가 쓴다
