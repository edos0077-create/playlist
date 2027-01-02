// 바니 숨바꼭질: 꽃밭 · 가로줄 · 세로줄마다 토끼 한 마리를 추리로 찾는다. 규칙은 arcade/find/rules.js, 문제는 puzzles.json (scripts/find-make.mjs 가 만든다)
// 기기에 남기는 것: "find-stage" { 단계: 별, d: 마지막으로 푼 오늘의 문제 날짜(하루 번호), k: 이어서 푼 날 수 }, "find-now" 하던 판, "find-opt" 소리·노래
import { $, el, get, set, P, calm, kit } from "./arcade/kit.js?v=1"; import { LAST, HEART, open, isHome, shade, step, groups, stars } from "./arcade/find/rules.js?v=1";
const K = kit("find", ["game", "home"]), { opt, note, buzz, music, pop, shut, btn, icon, row, star, give, coin, tog, order } = K, B = document.body, bd = $("bd");
const PLACE = ["장미 정원", "달빛 정원", "나비 정원", "반딧불 정원", "임금님 정원"], FLOWER = ["빨간", "귤색", "노란", "연두", "초록", "하늘색", "파란", "보라", "갈색", "회색"]; let Q = null, g = null, cells = [];
const mine = () => get("find-stage", {}), mark = (k, v) => { set("find-stage", { ...mine(), [k]: v }); P?.touch(); }, top = () => { const a = mine(); let n = 1; while (n < LAST && a[n]) n++; return n; }, today = () => { const d = new Date(); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); }, mmss = (t) => `${(t / 60) | 0}:${String(Math.floor(t % 60)).padStart(2, "0")}`, big = (n) => n % 10 === 0;
const ready = fetch("arcade/find/puzzles.json?v=1").then((r) => r.json()).then((p) => { Q = p; });
const home = () => icon(3, "처음 화면", () => go("home"));

function go(at) { B.dataset.at = at; $("home").hidden = at !== "home"; $("game").hidden = at !== "game"; if (at !== "home") return; shut(); g = null; music.stop(); const n = top(), a = mine(); B.dataset.sky = (((n - 1) / 20) | 0) % 2 ? "night" : "day"; $("stageB").textContent = a[LAST] ? "100단계 모두 성공!" : get("find-now")?.n === n ? `${n}단계 이어서` : `${n}단계 시작`; const t = today(); $("dayB").querySelector("small").textContent = a.d === t ? `오늘은 찾았어요 · ${a.k || 1}일째` : a.d === t - 1 && a.k ? `${a.k}일째 이어 가는 중` : "날마다 새 꽃밭 하나"; }
// q: { n: 단계 } 또는 { day: 날짜 }, 하던 판이면 st 등이 함께 온다
async function begin(q) {
  await ready; const z = open(q.day ? Q.d[q.day % Q.d.length] : Q.s[q.n - 1]), max = q.day ? HEART : big(q.n) ? 2 : HEART, old = q.st?.length === z.n * z.n ? q : null;
  g = { ...q, lv: q.n, ...z, max, hp: old?.hp || max, st: old ? [...q.st] : new Array(z.n * z.n).fill(0), t: old?.t || 0, used: old?.used || 0, back: [], over: false, tip: null, g: groups(z.n, z.r), cur: 0 }; shut(); $("word").classList.remove("go"); B.dataset.sky = q.day ? "day" : (((q.n - 1) / 20) | 0) % 2 ? "night" : "day"; go("game"); build(); music.play(q.n || 0);
  say(0, old ? "이어서 찾아봐요" : q.n === 1 ? "칸을 두 번 누르면 토끼를 찾아요. 없을 것 같은 칸은 한 번 눌러 새싹을 심어요" : q.n === 2 ? "같은 줄과 바로 옆에는 토끼가 또 없어요" : q.n && big(q.n) ? "큰 고비! 하트가 두 개뿐이에요" : "꽃밭마다 한 마리씩 숨어 있어요"); save();
}
const save = () => g && !g.over && set("find-now", { n: g.day ? 0 : g.lv, day: g.day, st: g.st, hp: g.hp, t: Math.round(g.t), used: g.used });
function build() {
  const { n, r } = g; bd.style.setProperty("--n", n); cells = r.map((v, i) => { const b = el("button", null, "c"), x = i % n, y = (i / n) | 0; b.dataset.v = v; b.tabIndex = i ? -1 : 0; for (const [k, o] of [["t", y ? r[i - n] : -1], ["l", x ? r[i - 1] : -1], ["b", y < n - 1 ? r[i + n] : -1], ["r", x < n - 1 ? r[i + 1] : -1]]) if (o !== v) b.classList.add(k); b.append(el("i")); return b; }); bd.replaceChildren(...cells); lay(); draw(true);
}
function draw(first) {
  const NAME = ["모름", "새싹", "토끼", "두더지"]; g.st.forEach((s, i) => { const c = cells[i]; if (c.dataset.s !== String(s)) { c.dataset.s = s; c.classList.toggle("pop", !first && s > 0); } c.setAttribute("aria-label", `${((i / g.n) | 0) + 1}줄 ${(i % g.n) + 1}칸, ${FLOWER[g.r[i]]} 꽃밭, ${NAME[s]}`); c.classList.toggle("see", !!g.tip?.see.includes(i)); c.classList.toggle("off", !!g.tip?.off?.includes(i) || g.tip?.put === i); });
  $("hp").replaceChildren(...Array.from({ length: g.max }, (_, i) => { const e = el("i", null, "pc"); e.dataset.p = i < g.hp ? 4 : 5; return e; })); $("hp").setAttribute("aria-label", `하트 ${g.hp}개`); const f = g.st.filter((s) => s === 2).length; $("left").textContent = `토끼 ${f}/${g.n}`; $("lv").textContent = g.day ? "오늘" : `${g.lv}단계`; $("undoB").disabled = !g.back.length; $("hintB").classList.toggle("do", !!g.tip);
}
let faceT = 0; function say(f, m, ms) { $("who").dataset.f = f; $("msg").textContent = m; clearTimeout(faceT); if (ms) faceT = setTimeout(() => { $("who").dataset.f = 0; }, ms); }
function word(k) { const w = $("word"); w.style.backgroundImage = `url(arcade/find/w${k}.webp?v=1)`; w.classList.remove("go"); void w.offsetWidth; w.classList.add("go"); }
const keep = () => { g.back.push([...g.st]); if (g.back.length > 60) g.back.shift(); };

// 새싹 심기 · 뽑기 (v: 심을지 뽑을지)
function sprout(i, v) { if (!g || g.over || g.st[i] > 1 || g.st[i] === v) return false; g.st[i] = v; g.tip = null; note(v ? 7 : 2, 0, 0.07, 0.12); buzz(6); draw(); save(); return true; }
function find(i) {
  if (!g || g.over || g.st[i] > 1) return; g.tip = null; keep();
  if (!isHome(g, i)) { g.st[i] = 3; g.back = []; g.hp--; cells[i].classList.add("bad"); setTimeout(() => cells[i]?.classList.remove("bad"), 500); note(-12, 0, 0.2, 0.4); note(-13, 0.05, 0.2, 0.4); buzz([40, 40, 40]); word(2); say(3, "앗, 두더지였어요! 하트가 하나 줄었어요", 2500); draw(); if (!g.hp) return lose(); return save(); }
  g.back = []; g.st[i] = 2; const k = g.st.filter((s) => s === 2).length, off = shade(g.n, g.r, i).filter((q) => !g.st[q]); [0, 4, 7, 12].forEach((d, j) => note(d + k * 2 - 4, j * 0.06, 0.15)); buzz([15, 20, 25]); off.forEach((q, j) => { g.st[q] = 1; cells[q].style.setProperty("--d", `${Math.min(0.5, j * 0.025)}s`); }); setTimeout(() => cells.forEach((c) => c.style.removeProperty("--d")), 900);
  draw(); if (k === g.n) return win(); word(0); say(1, `찾았다! 이제 ${g.n - k}마리 남았어요`, 1800); save();
}
function hint() {
  if (!g || g.over) return; const t = g.tip; if (t) { g.tip = null; keep(); if (t.fix) { for (const i of t.fix) g.st[i] = 0; say(0, "새싹을 뽑았어요"); note(2, 0, 0.1); draw(); return save(); } if (t.put != null) return find(t.put); for (const i of t.off) g.st[i] = 1; note(7, 0, 0.1); say(0, "새싹을 심었어요. 다시 살펴봐요"); draw(); return save(); }
  const wrong = g.st.flatMap((s, i) => (s === 1 && isHome(g, i) ? [i] : [])); g.used++; if (wrong.length) { g.tip = { fix: wrong, see: [], off: wrong }; say(5, "이 새싹은 잘못 심었어요. 한 번 더 누르면 뽑아 줄게요"); } else { const s = step(g.n, g.r, g.st.map((v) => (v === 3 ? 1 : v)), 4, g.g); if (!s) return; g.tip = s; say(2, `${s.why}. 한 번 더 누르면 ${s.put != null ? "찾아" : "새싹을 심어"} 줄게요`); } note(12, 0, 0.1); note(16, 0.08, 0.1); draw(); save();
}
function win() {
  g.over = true; set("find-now", null); word(1); say(1, "모두 찾았어요!"); [0, 4, 7, 12, 16, 19].forEach((k, i) => note(k, 0.15 + i * 0.09, 0.16, 0.5)); buzz([30, 40, 60]); cells.forEach((c, i) => { if (g.st[i] === 2) { c.style.setProperty("--d", `${((i / g.n) | 0) * 0.08}s`); c.classList.add("joy"); } });
  const n = stars(g.max - g.hp, g.used), a = mine(), was = g; let pt = 0; if (g.day) { if (a.d !== g.day) { const k = a.d === g.day - 1 ? (a.k || 0) + 1 : 1; pt = 30 + Math.min(7, k) * 10; mark("k", k); mark("d", g.day); } } else { const old = a[g.lv] || 0; pt = Math.max(0, n - old) * 10 + (old || !big(g.lv) ? 0 : g.lv === LAST ? 300 : 50); if (n > old) mark(g.lv, n); } give(pt);
  setTimeout(() => { if (g !== was) return; const k = [star(n), el("p", `${mmss(g.t)} 만에 찾았어요${g.used ? ` · 도움말 ${g.used}번` : ""}`)]; if (pt) k.push(coin(pt)); if (g.day) k.push(el("p", `${mine().k}일째 이어 가고 있어요! 내일 또 만나요`, "new"), btn(`${top()}단계 하러 가기`, () => begin({ n: top() })), row(home())); else if (g.lv === LAST) k.push(el("p", "백 개의 꽃밭을 모두 찾았어요!", "new"), btn("단계 고르기", () => map()), row(home())); else { if (g.lv % 20 === 0) k.push(el("p", `이제 ${PLACE[g.lv / 20]}으로 가요!`, "new")); k.push(btn("다음 단계", () => begin({ n: g.lv + 1 })), row(home(), icon(4, "이 단계 다시 하기", again))); } pop(1, g.day ? "오늘의 토끼를 다 찾았어요!" : g.lv === LAST ? "숨바꼭질 대장!" : `${g.lv}단계 성공!`, k); }, calm ? 900 : 1700);
}
function lose() { g.over = true; set("find-now", null); say(4, "토끼들이 더 꼭꼭 숨었어요"); const was = g; setTimeout(() => { if (g !== was) return; const k = g.n - g.st.filter((s) => s === 2).length; pop(4, "하트가 없어요", [el("p", `${k}마리만 더 찾으면 됐어요`, "new"), el("p", "막힐 때는 도움말이 다음 차례를 알려 줘요"), btn("다시 찾기", again), row(home())]); }, 1100); }
const again = () => begin(g.day ? { day: g.day } : { n: g.lv });
const map = () => K.map(mine(), LAST, (n) => begin({ n }), home);
const how = () => { const ul = el("ul", null, "how"); for (const [p, x] of [[0, "꽃밭마다, 가로줄마다, 세로줄마다 토끼가 꼭 한 마리씩 있어요"], [1, "토끼끼리는 바로 옆과 대각선으로 붙지 않아요"], [3, "한 번 누르면 새싹을 심어요. 여기는 없다는 표시예요. 문지르면 여러 칸에 심어요"], [6, "두 번 누르면 토끼를 찾아요. 틀리면 하트가 줄어요"]]) { const l = el("li"), i = el("i", null, "pc"); i.dataset.p = p; l.append(i, el("span", x)); ul.append(l); } pop(0, "하는 법", [ul, btn("알겠어요", () => (g ? shut() : go("home")))], true); };
function pause() { if (!g || g.over || !$("pop").hidden) return; const pr = el("div", null, "pair"); pr.append(tog("sfx", "효과음"), ...(navigator.vibrate ? [tog("buzz", "진동")] : []), ...(g.day ? [] : [order()])); pop(5, "잠깐 쉬어요", [el("p", g.day ? "오늘의 숨바꼭질" : `${PLACE[((g.lv - 1) / 20) | 0]} · ${g.lv}단계`), pr, btn("계속 찾기", shut), row(home(), icon(4, "처음부터 다시", again)), btn("하는 법 보기", how, "txt")]); }

// ── 손가락 ── 한 번: 새싹, 같은 칸을 빠르게 두 번: 찾기, 문지르기: 새싹 여러 개
let hold = null, lastTap = { i: -1, t: 0 }; const at = (e) => { const r = bd.getBoundingClientRect(), x = Math.floor(((e.clientX - r.left) / r.width) * g.n), y = Math.floor(((e.clientY - r.top) / r.height) * g.n); return x < 0 || y < 0 || x >= g.n || y >= g.n ? -1 : y * g.n + x; };
bd.addEventListener("pointerdown", (e) => { K.wakeAudio(); if (!g || g.over || hold || e.button) return; e.preventDefault(); const i = at(e); if (i < 0) return; const now = performance.now(); if (lastTap.i === i && now - lastTap.t < 340) { lastTap.i = -1; return find(i); } lastTap = { i, t: now }; hold = { id: e.pointerId, i, v: g.st[i] === 1 ? 0 : 1 }; try { bd.setPointerCapture(e.pointerId); } catch (_) { /* 이미 뗀 손가락 */ } keep(); if (!sprout(i, hold.v)) { g.back.pop(); hold.v = 1; } });
bd.addEventListener("pointermove", (e) => { if (!hold || e.pointerId !== hold.id || !g || g.over) return; const i = at(e); if (i < 0 || i === hold.i) return; hold.i = i; lastTap.i = -1; sprout(i, hold.v); }); for (const t of ["pointerup", "pointercancel"]) addEventListener(t, (e) => { if (hold?.id === e.pointerId) hold = null; });
bd.addEventListener("keydown", (e) => { if (!g || g.over) return; const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -g.n, ArrowDown: g.n }[e.key], i = cells.indexOf(document.activeElement); if (i < 0) return; if (d) { const j = i + d; if (j >= 0 && j < cells.length && (Math.abs(d) > 1 || ((j / g.n) | 0) === ((i / g.n) | 0))) { cells[i].tabIndex = -1; cells[j].tabIndex = 0; cells[j].focus(); } } else if (e.key === " ") { keep(); if (!sprout(i, g.st[i] === 1 ? 0 : 1)) g.back.pop(); } else if (e.key === "Enter") find(i); else return; e.preventDefault(); });
addEventListener("keydown", (e) => { if (e.key !== "Escape" || !g) return; if ($("pop").hidden) pause(); else if (!g.over) shut(); });
$("undoB").onclick = () => { if (!g || g.over || !g.back.length) return; g.st = g.back.pop(); g.tip = null; note(0, 0, 0.1, 0.15); draw(); save(); }; $("hintB").onclick = hint; $("pauseB").onclick = pause; $("howB").onclick = how; $("mapB").onclick = map;
$("stageB").onclick = () => { const s = get("find-now"), n = top(); if (mine()[LAST]) return map(); begin(s?.n === n ? { ...s } : { n }); }; $("dayB").onclick = () => { const s = get("find-now"), t = today(); begin(s?.day === t ? { ...s, n: undefined } : { day: t }); };
setInterval(() => { if (!g || g.over || document.hidden || !$("pop").hidden) return; g.t += 0.25; const t = mmss(g.t); if ($("tm").textContent !== t) $("tm").textContent = t; }, 250); addEventListener("pagehide", () => save()); document.addEventListener("visibilitychange", () => document.hidden && save());

// ── 자리 ── 세로: 위 막대 · 판 · 말 · 단추 · 노래. 가로: 판이 왼쪽, 나머지는 오른쪽
function lay() { const W = innerWidth, H = innerHeight, wide = W > H * 1.05, low = H < 520; B.classList.toggle("wide", wide); B.classList.toggle("low", low); const f = wide ? Math.min(H - (low ? 20 : 60), W * 0.56, 820) : Math.min(W - 20, 680, H - (H < 660 ? 262 : 300)); B.style.setProperty("--f", Math.floor(f) + "px"); if (!g) return; bd.style.setProperty("--u", Math.floor(f / g.n) + "px"); B.style.setProperty("--wx", Math.max(0, bd.getBoundingClientRect().left) + "px"); }
addEventListener("resize", lay); lay(); go("home"); P?.on(() => { if (!g && $("pop").hidden) go("home"); }); window.__find = { get g() { return g; }, begin, find, sprout, hint, get song() { return music.now; } }; // 검사가 쓴다
