// 바니 블록: 당근밭 블록 퍼즐. 규칙은 arcade/block/rules.js, 그림은 arcade/block/ (모두 GPT 로 받은 우리 그림)
// 기기에 남기는 것: "block-best" 최고 점수(와르르는 "block-best-f"), "block-now" 하던 판, "block-opt" 소리·진동
import { N, GOLD, fits, full, put, play, score, deal, turn, anyTurn, rise, gap, tall } from "./arcade/block/rules.js?v=3";
const $ = (i) => document.getElementById(i), el = (t, x, c) => { const e = document.createElement(t); if (x != null) e.textContent = x; if (c) e.className = c; return e; }, get = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (_) { return d; } }, set = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch (_) { /* 저장을 못 해도 게임은 된다 */ } };
const P = window.Play, B = document.body, cv = $("cv"), cx = cv.getContext("2d"), calm = matchMedia("(prefers-reduced-motion: reduce)").matches, won = (n) => n.toLocaleString("ko");
const VEG = ["", "당근", "토마토", "옥수수", "양배추", "가지", "블루베리", "무", "황금 당근"], WORD = ["w0", "w1", "w2", "w3", "w4"], opt = { sfx: 1, song: 1, buzz: 1, fall: 1, ...get("block-opt", {}) };
let g = null, L = null, held = null, hint = null, fx = [], bits = [], shake = 0, raf = 0, last = 0, shown = 0, dpr = 1, sel = null, lock = false;

// ── 그림 ── 칸 크기에 맞춰 한 번 줄여 둔 것을 쓴다 (매번 줄이면 느리고 거칠다)
const pic = (n) => { const i = new Image(); i.src = `arcade/block/${n}.webp?v=1`; return i; }, TILE = pic("tiles"), CELL = pic("cell"), FRAME = pic("frame"); let tile = [], cell = null, frame = null, mini = [];
const fit = (im, sx, sy, sw, sh, w, h = w) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w * dpr)); c.height = Math.max(1, Math.round(h * dpr)); const x = c.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(im, sx, sy, sw, sh, 0, 0, c.width, c.height); return c; };
function bake() { if (!L || ![TILE, CELL, FRAME].every((i) => i.complete && i.naturalWidth)) return; const q = TILE.naturalHeight; tile = [null, ...Array.from({ length: 8 }, (_, i) => fit(TILE, i * q, 0, q, q, L.u))]; mini = [null, ...Array.from({ length: 8 }, (_, i) => fit(TILE, i * q, 0, q, q, L.m))]; cell = fit(CELL, 0, 0, CELL.naturalWidth, CELL.naturalHeight, L.u); frame = fit(FRAME, 0, 0, FRAME.naturalWidth, FRAME.naturalHeight, L.f); wake(); }
for (const i of [TILE, CELL, FRAME]) i.onload = bake;
const art = Promise.all([TILE, CELL, FRAME].map((i) => i.decode().catch(() => {})));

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
const loaded = fetch("playlist.json", { cache: "no-store" }).then((r) => r.json()).then((p) => { const l = p.tracks.filter((t) => !t.locked && !(away && t.metaHidden)); for (let i = l.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [l[i], l[j]] = [l[j], l[i]]; } const q = new URLSearchParams(location.search).get("song"), k = l.findIndex((t) => sid(t.src) === q); if (k > 0) l.unshift(...l.splice(k, 1)); songs.push(...l); }).catch(() => { bar.hidden = true; });
function tune(step = 1) { if (!songs.length) return; si = (si + step + songs.length) % songs.length; const s = songs[si]; bar.querySelector("b").textContent = s.title.replace(/_/g, " "); bar.querySelector("small").textContent = s.producer || ""; beat = null; au.src = url(s.src, s.v); au.volume = 0.6; const k = si; fetch(`rhythm/${sid(s.src)}.json`).then((r) => (r.ok ? r.json() : 0)).then((j) => { if (j && k === si) beat = { bpm: j.bpm, fix: (j.fix || 0) / 1000 }; }).catch(() => {}); sing(); }
function sing() { bar.classList.toggle("off", !opt.song); $("songB").setAttribute("aria-pressed", !!opt.song); if (opt.song && g && !document.hidden) { if (si < 0) return loaded.then(() => si < 0 && tune()); au.play().catch(() => {}); } else au.pause(); }
let bad = 0; au.onended = () => { bad = 0; tune(); }; au.onplaying = () => { bad = 0; }; au.onerror = () => { if (au.src && ++bad < 4) tune(); }; $("songB").onclick = () => { opt.song = opt.song ? 0 : 1; set("block-opt", opt); sing(); }; $("nextB").onclick = () => { opt.song = 1; set("block-opt", opt); tune(); };

// ── 토끼 ──
const bun = $("bun"); let moodT = 0; const mood = (f, ms) => { bun.dataset.f = f; clearTimeout(moodT); if (ms) moodT = setTimeout(rest, ms); }, rest = () => { if (g) bun.dataset.f = g.b.reduce((a, v) => a + !!v, 0) > 42 ? 3 : 0; };

// ── 판 ──
const save = () => set("block-now", g && !g.over && !g.dead ? { b: g.b, h: g.h, fall: g.fall, left: g.left, ups: g.ups, link: g.link, pts: g.pts, combo: g.combo, miss: g.miss, crop: g.crop, top: g.top, mv: g.mv } : null);
const okSave = (s) => s && Array.isArray(s.b) && s.b.length === 64 && s.b.every((v) => Number.isInteger(v) && v >= 0 && v <= 8) && Array.isArray(s.h) && s.h.length === 3 && s.h.every((p) => !p || (Array.isArray(p.c) && p.w && p.h)) && Number.isFinite(s.pts) && Array.isArray(s.crop);
const bestKey = (f) => (f ? "block-best-f" : "block-best");
function sky() { const s = g.pts < 1500 ? "day" : g.pts < 4000 ? "dusk" : "night"; if (g.pts > 1000) B.dataset.soon = g.pts > 3300 ? "night" : "dusk"; B.dataset.sky = s; }
function begin(old) { g = old || { fall: opt.fall ? 1 : 0, b: new Array(64).fill(0), h: null, pts: 0, combo: 0, miss: 0, crop: new Array(9).fill(0), top: 0, mv: 0 }; g.fall = g.fall ? 1 : 0; g.ups = g.ups > 0 ? g.ups : 0; g.left = g.left > 0 ? g.left : gap(g.ups); g.dead = false; g.best0 = get(bestKey(g.fall), 0); g.over = false; g.see = null; if (g.h?.every((p) => !p)) g.h = null; if (!g.h) g.h = deal(g.b, g.pts, Math.random, !!g.fall); lock = false; held = hint = sel = null; fx = []; bits = []; shown = g.pts; shut(); go("game"); sky(); hud(); rest(); save(); wakeAudio(); sing(); g.h.forEach((p, i) => p && fx.push({ k: "in", i, t: 0, d: 0.3, w: i * 0.06 })); wake(); if (!g.h.some((p) => p && anyTurn(g.b, p))) end(); }
const hud = () => { $("bst").textContent = won(Math.max(g.best0, g.pts)); const c = $("cmb"); c.classList.toggle("on", g.combo > 1); if (g.combo > 1) c.textContent = `콤보 ${g.combo}`; };
function go(at) { B.dataset.at = at; $("home").hidden = at !== "home"; $("game").hidden = at !== "game"; if (at === "home") { g = null; au.pause(); B.dataset.sky = "day"; const s = get("block-now"); $("cont").hidden = !okSave(s); $("start").textContent = okSave(s) ? "새로 하기" : "시작하기"; kind(); } wake(); }
function kind() { const b = get(bestKey(opt.fall), 0); for (const [i, f] of [["mF", 1], ["mS", 0]]) $(i).setAttribute("aria-pressed", !!opt.fall === !!f); $("mT").textContent = opt.fall ? "채소가 끝까지 내려와요. 가끔 밑에서 새 줄이 올라와요" : "지워도 나머지는 제자리에 있어요"; $("say").textContent = opt.fall ? "가로줄을 채우면 수확!" : "가로줄이나 세로줄을 채우면 수확!"; $("rec").hidden = !b; $("rec").querySelector("b").textContent = won(b); }
for (const [i, f] of [["mF", 1], ["mS", 0]]) $(i).onclick = () => { opt.fall = f; set("block-opt", opt); kind(); };

// 기록과 판은 놓는 순간 끝까지 셈해 두고, 화면만 g.see 로 한 단계씩 보여 준다 (보여 주는 동안에는 조각을 집지 못한다)
function place(i, x, y) {
  const p = g.h[i], was = g, { steps, out } = play(g.b, p, x, y, g.fall), ox = x + p.w / 2, oy = y + p.h / 2; g.mv++; g.b = out; g.h[i] = null; sel = null; g.see = steps[0].lines ? steps[0].out : null;
  p.c.forEach(([a, c]) => fx.push({ k: "set", at: (y + c) * N + x + a, t: 0, d: 0.16 })); note(KEYS[0] - 12, 0, 0.2, 0.16); buzz(12);
  const all = [], tally = (l, q) => l.forEach((d, k) => { const r = score(g, d, k ? { c: [] } : q); g.combo = r.combo; g.miss = r.miss; g.pts += r.add; if (d.lines) { for (const q of d.gone) g.crop[d.on[q]]++; g.top = Math.max(g.top, g.combo); g.link = Math.max(g.link || 0, k + 1); } all.push({ d, r, k, combo: g.combo, pts: g.pts }); });
  tally(steps, p); if (g.fall && --g.left <= 0) { const q = rise(g.b); g.b = q.out; g.ups++; g.left = gap(g.ups); g.dead = !!q.dead; all.push({ rise: q }); tally(q.steps, { c: [] }); }
  const next = () => {
    if (g !== was) return; g.see = null; lock = false; if (g.dead) return hud(), end(); if (g.h.every((q) => !q)) { g.h = deal(g.b, g.pts, Math.random, !!g.fall); g.h.forEach((_, j) => fx.push({ k: "in", i: j, t: 0, d: 0.28, w: 0.08 + j * 0.07 })); note(7, 0.1, 0.05); }
    hud(); sky(); rest2(); if (!g.h.some((q) => q && anyTurn(g.b, q))) end(); else save(); wake();
  }, rest2 = () => { if (!all.some((s) => s.d?.lines)) rest(); }, later = (f, s) => setTimeout(() => g === was && f(), s * 1000), down = (m, then) => { let far = 0; for (const [a, b] of m) { const n = (b - a) / N, t = 0.13 + n * 0.035; far = Math.max(far, t); fx.push({ k: "fall", at: b, n, t: 0, d: t }); } wake(); later(() => { if (m.length) { note(-17, 0, 0.16, 0.12); buzz(10); } then(); }, far); };
  const show = (i) => {
    if (g !== was) return; if (i >= all.length) return next(); const { d, r, k, combo, pts, rise: q } = all[i];
    if (q) { lock = true; g.see = q.packed.out; return later(() => down(q.packed.moves, () => { if (q.dead) return next(); g.see = q.up; fx.push({ k: "up", t: 0, d: 0.34 }); note(-20, 0, 0.2, 0.3); note(-13, 0.1, 0.14, 0.25); buzz(30); wake(); later(() => show(i + 1), 0.42); }), 0.12); }
    if (!d.lines) return show(i + 1); g.see = d.out; const cxy = k || i ? [N / 2, d.r[0]] : [ox, oy];
    for (const q of d.gone) { const a = q % N, c = (q / N) | 0; fx.push({ k: "pop", at: q, v: d.on[q], t: 0, w: Math.hypot(a + 0.5 - cxy[0], c + 0.5 - cxy[1]) * 0.032, d: 0.62, vx: (Math.random() - 0.5) * 3.4, vy: -3.6 - Math.random() * 2.4, r: (Math.random() - 0.5) * 5 }); }
    for (const q of d.r) fx.push({ k: "bar", r: q, t: 0, d: 0.34 }); for (const q of d.c) fx.push({ k: "bar", c: q, t: 0, d: 0.34 }); fx.push({ k: "num", n: (k ? "연쇄 " : "") + "+" + r.add, x: cxy[0], y: cxy[1], t: 0, d: 0.95, w: 0.1 });
    ring(d.lines, combo); buzz(d.lines > 1 ? [20, 30, 40] : 25); if ((d.lines > 1 || k) && !calm) shake = Math.min(10, (d.lines + k) * 2.6);
    const w = r.clean ? 4 : Math.min(3, Math.max(d.lines - 2, k ? 2 : -1, combo >= 8 ? 3 : combo >= 5 ? 2 : combo >= 3 ? 1 : d.lines > 1 ? 0 : -1)); if (w >= 0) cheer(w); mood(d.lines > 1 || combo > 2 ? 2 : 1, 1300);
    $("read").textContent = `${k ? "연쇄! " : ""}${d.lines}줄 수확, ${won(pts)}점`; const e = $("pts"); e.classList.remove("up"); void e.offsetWidth; e.classList.add("up"); hud(); wake();
    if (!d.fell) return show(i + 1); lock = true; later(() => { g.see = d.fell.out; down(d.fell.moves, () => (i + 1 < all.length ? later(() => show(i + 1), 0.12) : next())); }, calm ? 0.06 : 0.21);
  };
  save(); show(0);
}
// 톡 누르면 조각이 오른쪽으로 돈다
function spin(i) { const p = g.h[i]; if (!p) return; const q = turn(p); note(9, 0, 0.09, 0.12); buzz(8); if (JSON.stringify(q.c) === JSON.stringify(p.c) && p.g < 0) return wake(); g.h[i] = q; fx = fx.filter((f) => !((f.k === "spin" || f.k === "back") && f.i === i)); fx.push({ k: "spin", i, t: 0, d: 0.15 }); save(); wake(); }
function cheer(i) { const w = $("word"); w.style.backgroundImage = `url(arcade/block/${WORD[i]}.webp?v=1)`; w.classList.remove("go"); void w.offsetWidth; w.classList.add("go"); }

// 더 놓을 곳이 없으면 아래에서부터 밭이 잠들고 결과가 나온다
function end() {
  g.over = lock = true; held = hint = null; mood(4); set("block-now", null); const best = Math.max(g.best0, g.pts); if (g.pts > g.best0) set(bestKey(g.fall), best); const pt = Math.min(100, Math.round(g.pts / 40)); if (pt) { P?.earn(pt); P?.touch(); }
  for (let i = 0; i < 64; i++) if (g.b[i]) fx.push({ k: "dim", at: i, t: 0, w: 0.5 + (N - 1 - ((i / N) | 0)) * 0.07, d: 0.25 }); [7, 4, 2, 0].forEach((k, i) => note(k - 5, 0.45 + i * 0.16, 0.14, 0.5)); wake();
  const was = g; setTimeout(() => { if (g === was) { mood(5); result(pt); } }, calm ? 900 : 1700);
}
function pop(face, title, kids) { $("popT").textContent = title; document.querySelector("#pop .face").dataset.f = face; $("popB").replaceChildren(...kids); $("pop").hidden = false; for (const q of ["game", "home"]) $(q).inert = true; $("popB").querySelector(".btn")?.focus({ preventScroll: true }); }
const shut = () => { $("pop").hidden = true; for (const q of ["game", "home"]) $(q).inert = false; }, btn = (x, f, c = "btn") => { const b = el("button", x, c); b.onclick = f; return b; }, icon = (n, t, f) => { const b = btn("", f, `ic i${n}`); b.setAttribute("aria-label", t); return b; };
function result(pt) {
  const up = g.pts > g.best0, crop = el("div", null, "crop"), k = [el("div", won(g.pts), "sum"), el("p", up ? (g.best0 ? "새 최고 기록!" : "첫 기록!") : `최고 기록까지 ${won(g.best0 - g.pts)}점`, up ? "new" : "")];
  g.crop.forEach((n, v) => { if (v && n) { const s = el("span"), i = el("i"); i.style.backgroundPosition = `${((v - 1) / 7) * 100}% 0`; s.append(i, `${n}`); s.setAttribute("aria-label", `${VEG[v]} ${n}개`); crop.append(s); } }); if (crop.children.length) k.push(crop); if (g.top > 1) k.push(el("p", `가장 긴 콤보 ${g.top}`));
  if (pt) { const p = el("p", null, "pt"), i = new Image(); i.src = "arcade/shop/coin.webp?v=1"; i.alt = "바니 포인트"; p.append(i, `+${pt}P`); k.push(p); } const two = el("div", null, "two"); two.append(icon(3, "처음 화면", () => { shut(); go("home"); })); k.push(btn("한 판 더!", () => begin()), two); pop(up ? 2 : 5, up ? "대풍년이에요!" : g.dead ? "밭이 넘쳤어요" : "밭이 꽉 찼어요", k);
}
function pause() {
  if (!g || g.over || !$("pop").hidden) return; drag(null); const t = (k, x) => { const b = btn(x, () => { opt[k] = opt[k] ? 0 : 1; b.setAttribute("aria-pressed", !!opt[k]); set("block-opt", opt); if (k === "song") sing(); }, "tog"); b.setAttribute("aria-pressed", !!opt[k]); return b; }, pr = el("div", null, "pair"), two = el("div", null, "two");
  pr.append(t("sfx", "효과음"), ...(navigator.vibrate ? [t("buzz", "진동")] : [])); const again = icon(4, "새로 하기", () => { if (!again.sure) { again.sure = 1; note2.textContent = "한 번 더 누르면 처음부터 시작해요"; return; } begin(); }), note2 = el("p", "하던 판은 저절로 저장돼요"); two.append(icon(3, "처음 화면", () => { save(); shut(); go("home"); }), again); pop(0, "잠깐 쉬는 중", [pr, btn("계속하기", shut), two, note2]);
}
$("pauseB").onclick = pause; $("start").onclick = () => begin(); $("cont").onclick = () => { const s = get("block-now"); begin(okSave(s) ? s : null); };

// ── 손가락 ── 조각은 손가락보다 위에 떠서 가려지지 않는다. 놓을 자리는 가까운 칸으로 맞춰 준다
const trayAt = (x, y) => L.T.findIndex((t, i) => g.h[i] && x >= t.x - 4 && x < t.x + t.w + 4 && y >= t.y - 14 && y < t.y + t.h + 20);
function aim() {
  hint = null; if (!held?.go) return; const p = g.h[held.i], fx0 = (held.x - (p.w * L.u) / 2 - L.bx) / L.u, fy = (held.y - held.up - (p.h * L.u) / 2 - L.by) / L.u; let m = 0.95; // 이 안에 놓을 수 있는 칸이 있으면 그리로
  for (let y = Math.floor(fy); y <= Math.floor(fy) + 1; y++) for (let x = Math.floor(fx0); x <= Math.floor(fx0) + 1; x++) { const d = Math.hypot(x - fx0, y - fy); if (d < m && fits(g.b, p, x, y)) { m = d; hint = { i: held.i, x, y }; } } lines();
}
const lines = () => { if (hint) hint.f = full(put(g.b, g.h[hint.i], hint.x, hint.y), !!g.fall); };
function drag(h) { if (!h && held?.go && g?.h[held.i]) fx.push({ k: "back", i: held.i, x: held.x, y: held.y - held.up, t: 0, d: 0.16 }); held = h; hint = null; wake(); }
cv.addEventListener("pointerdown", (e) => { wakeAudio(); if (!g || lock || held || B.dataset.at !== "game" || e.button) return; const i = trayAt(e.clientX, e.clientY); if (i < 0) return; sel = null; const up = e.pointerType === "mouse" ? 0 : Math.max(64, (g.h[i].h * L.u) / 2 + 42); held = { i, id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, up: 0, to: up, t: 0, go: false }; try { cv.setPointerCapture(e.pointerId); } catch (_) { /* 이미 뗀 손가락 */ } wake(); });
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
const piece = (p, x, y, u, im, a = 1) => p.c.forEach(([c, d], i) => at(im[i === p.g ? GOLD : p.v], x + c * u, y + d * u, u, 1, 0, a));
function draw(now) {
  raf = 0; const dt = Math.min(0.05, (now - last) / 1000); last = now; cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, L.W, L.H); if (!g || !tile.length) return; let busy = !!held?.go && held.up !== held.to; const V = g.see || g.b; const u = L.u, xy = (i) => [L.bx + (i % N) * u, L.by + ((i / N) | 0) * u];
  if (shake > 0.2) { cx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake); shake *= 0.86; busy = true; } else shake = 0;
  for (const f of fx) { if (f.w > 0) f.w -= dt; else f.t += dt; } fx = fx.filter((f) => f.t < f.d || (f.k === "dim" && g.over)); if (fx.some((f) => f.t < f.d)) busy = true;
  cx.fillStyle = "#2a1410"; cx.fillRect(L.bx - 3, L.by - 3, u * N + 6, u * N + 6); for (let i = 0; i < 64; i++) { const [x, y] = xy(i); cx.drawImage(cell, x, y, u, u); }
  const press = new Map(fx.filter((f) => f.k === "set").map((f) => [f.at, f.t / f.d])), dim = new Map(fx.filter((f) => f.k === "dim").map((f) => [f.at, Math.min(1, f.t / f.d)])), glow = hint?.f && !hint.no ? new Set([...hint.f.r.flatMap((r) => Array.from({ length: N }, (_, j) => r * N + j)), ...hint.f.c.flatMap((c) => Array.from({ length: N }, (_, j) => j * N + c))]) : null, hp = hint && g.h[hint.i];
  const down = new Map(fx.filter((f) => f.k === "fall").map((f) => [f.at, f.n * (1 - (f.t / f.d) ** 2)]));
  const lift = fx.find((f) => f.k === "up"), low = lift ? (1 - ease(lift.t / lift.d)) * u : 0; cx.save(); cx.beginPath(); cx.rect(L.bx - 2, L.by - 2, u * N + 4, u * N + 4); cx.clip(); // 올라오는 줄은 테두리 밑에서 나온다
  for (let i = 63; i >= 0; i--) if (V[i]) { const [x, y0] = xy(i), y = y0 - (down.get(i) || 0) * u + low, t = press.get(i), d = dim.get(i); at(glow?.has(i) ? tile[hp.v] : tile[V[i]], x, y, u, t != null ? 1 + 0.16 * Math.sin(t * Math.PI) : 1); if (d) { cx.globalAlpha = d * 0.62; cx.fillStyle = "#171433"; cx.fillRect(x + 1, y + 1, u - 2, u - 2); cx.globalAlpha = 1; } }
  cx.restore(); if (hp) { piece(hp, L.bx + hint.x * u, L.by + hint.y * u, u, tile, hint.no ? 0.25 : sel ? 0.8 : 0.5); if (hint.no) { cx.strokeStyle = "#ff5a4a"; cx.lineWidth = 3; for (const [a, c] of hp.c) cx.strokeRect(L.bx + (hint.x + a) * u + 2, L.by + (hint.y + c) * u + 2, u - 4, u - 4); } }
  if (glow?.size) { cx.strokeStyle = "#fff8c8"; cx.lineWidth = Math.max(3, u * 0.08); cx.lineJoin = "round"; for (const r of hint.f.r) cx.strokeRect(L.bx + 1, L.by + r * u + 1, u * N - 2, u - 2); for (const c of hint.f.c) cx.strokeRect(L.bx + c * u + 1, L.by + 1, u - 2, u * N - 2); }
  cx.drawImage(frame, L.x, L.y, L.f, L.f);
  if (g.fall && !g.over) { const r = L.f * RIM, n = g.left, bad = n <= 3 && tall(V).length, s = bad ? "꽉 찬 세로줄을 비워요!" : `새 줄까지 ${n}`; cx.font = `400 ${Math.round(Math.max(13, Math.min(24, r * 0.66)))}px Big, sans-serif`; cx.textAlign = "center"; cx.textBaseline = "middle"; cx.lineJoin = "round"; cx.lineWidth = 5; cx.strokeStyle = "#0b0b3b"; cx.strokeText(s, L.x + L.f / 2, L.y + L.f - r * 0.5); cx.fillStyle = bad ? "#ff8a7a" : n <= 2 ? "#ffe14a" : "#fff"; cx.fillText(s, L.x + L.f / 2, L.y + L.f - r * 0.5); }
  for (const f of fx) if (f.k === "bar" && f.w === undefined) { const t = f.t / f.d, a = (1 - t) * 0.9; cx.globalAlpha = a; cx.fillStyle = "#fffbe0"; const s = u * N * ease(Math.min(1, t * 2)), o = (u * N - s) / 2, h = u * (1 - t * 0.7), q = (u - h) / 2; if (f.r !== undefined) cx.fillRect(L.bx + o, L.by + f.r * u + q, s, h); else cx.fillRect(L.bx + f.c * u + q, L.by + o, h, s); cx.globalAlpha = 1; }
  for (const f of fx) if (f.k === "pop") { const [x, y] = xy(f.at); if (f.w > 0) { at(tile[f.v], x, y, u); continue; } const t = f.t / f.d; if (!f.b && !calm) { f.b = 1; for (let i = 0; i < 3; i++) bits.push({ x: x + u / 2, y: y + u / 2, v: f.v, a: (Math.random() - 0.5) * u * 9, b: -u * (2 + Math.random() * 6), t: 0, r: Math.random() * 6, s: u * (0.16 + Math.random() * 0.14) }); } at(tile[f.v], x + (calm ? 0 : f.vx * t * u * 0.5), y + (calm ? 0 : (f.vy * t + 6.4 * t * t) * u * 0.5), u, t < 0.2 ? 1 + t * 1.3 : 1.26 * (1 - (t - 0.2) * 0.95), calm ? 0 : f.r * t, Math.min(1, (1 - t) * 2)); }
  bits = bits.filter((q) => (q.t += dt) < 0.75); for (const q of bits) { q.b += u * 26 * dt; q.x += q.a * dt; q.y += q.b * dt; at(mini[q.v], q.x - q.s / 2, q.y - q.s / 2, q.s, 1, q.r + q.t * 8, 1 - q.t / 0.75); } if (bits.length) busy = true;
  cx.fillStyle = "#2a1410cc"; for (const t of L.T) { cx.beginPath(); cx.roundRect ? cx.roundRect(t.x + 3, t.y + 3, t.w - 6, t.h - 6, 16) : cx.rect(t.x + 3, t.y + 3, t.w - 6, t.h - 6); cx.fill(); } // 조각 칸
  g.h.forEach((p, i) => { if (!p || (held?.go && held.i === i)) return; const t = L.T[i], m = Math.min(L.m, (t.w - 16) / p.w, (t.h - 16) / p.h), k = fx.find((f) => f.k === "in" && f.i === i), b = fx.find((f) => f.k === "back" && f.i === i), s = k ? (k.w > 0 ? 0 : ease(k.t / k.d)) : 1, q = b ? ease(b.t / b.d) : 1, mm = (b ? u + (m - u) * q : m) * s; let x = t.x + t.w / 2, y = t.y + t.h / 2; if (b) { x = b.x + (x - b.x) * q; y = b.y + (y - b.y) * q; } const sp = fx.find((f) => f.k === "spin" && f.i === i); if (sp) { cx.save(); cx.translate(x, y); cx.rotate(-(1 - ease(sp.t / sp.d)) * Math.PI / 2); cx.translate(-x, -y); } if (s) piece(p, x - (p.w * mm) / 2, y - (p.h * mm) / 2, mm, b ? tile : mini, g.over || lock || anyTurn(g.b, p) ? (sel && sel.i !== i ? 0.5 : 1) : 0.38); if (sp) cx.restore(); });
  if (held?.go) { held.t += dt; held.up += (held.to - held.up) * Math.min(1, dt * 22); if (Math.abs(held.to - held.up) < 0.6) held.up = held.to; else aim(); const p = g.h[held.i]; cx.shadowColor = "#0008"; cx.shadowBlur = 0; piece(p, held.x - (p.w * u) / 2, held.y - held.up - (p.h * u) / 2, u, tile, 0.96); cx.shadowColor = "transparent"; }
  cx.textAlign = "center"; cx.textBaseline = "middle"; cx.lineJoin = "round"; for (const f of fx) if (f.k === "num" && !(f.w > 0)) { const t = f.t / f.d, s = Math.min(1, t * 6); cx.globalAlpha = Math.min(1, (1 - t) * 3); cx.font = `400 ${Math.round(u * 0.95 * (0.6 + 0.4 * s))}px Big, sans-serif`; const x = Math.max(L.bx + u * 1.3, Math.min(L.bx + u * 6.7, L.bx + f.x * u)), y = L.by + f.y * u - t * u * 1.3; cx.lineWidth = u * 0.24; cx.strokeStyle = "#0b0b3b"; cx.strokeText(f.n, x, y); cx.fillStyle = "#ffe14a"; cx.fillText(f.n, x, y); cx.globalAlpha = 1; }
  if (shown !== g.pts) { shown += Math.sign(g.pts - shown) * Math.max(1, Math.ceil(Math.abs(g.pts - shown) * 0.14)); busy = true; } $("pts").textContent = won(shown);
  if (busy) wake();
}
// 박자에 맞춰 까딱 (그리기와 따로, 토끼 그림만)
if (!calm) { const nod = () => { if (g && beat && !au.paused && !document.hidden) { const p = (((au.currentTime - beat.fix) * beat.bpm) / 60) % 1, q = Math.max(0, 1 - ((p + 1) % 1) * 2.4); bun.style.transform = `scale(${1 + q * 0.035}, ${1 - q * 0.055})`; } requestAnimationFrame(nod); }; nod(); }
addEventListener("resize", () => { if (held) drag(null); lay(); }); document.addEventListener("visibilitychange", () => { if (document.hidden) { if (held) drag(null); au.pause(); } else if (g) sing(); });
lay(); go("home"); document.fonts?.load("40px Big"); art.then(bake); window.__block = { get g() { return g; }, get L() { return L; }, place, begin, end, redraw: wake }; // 검사가 쓴다
