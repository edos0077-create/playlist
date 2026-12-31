// 홈 화면의 노래 듣기. 소리·순서·좋아요는 index.html 의 플레이어 것(homeKit)을 그대로 쓴다
(() => {
  const K = window.homeKit, A = K.audio, $ = (id) => document.getElementById(id), sheet = $("skinSheet"), panel = sheet.querySelector(".skin-panel"), hero = $("hmHero"), stage = $("hmStage");
  const calm = matchMedia("(prefers-reduced-motion: reduce)"), say = (el, t) => { if (el.textContent !== t) el.textContent = t; };
  let mode = "new", ids = [], at = 0, drag = 0, sliding = false, was = -1, n0 = 0; // ids: 지금 고르는 노래들, at: 가운데 노래
  const T = (i) => K.tracks()[i], sel = () => ids[at], live = () => sel() != null && sel() === K.cur();
  const open = () => K.tracks().map((_, i) => i).filter((i) => !K.locked(T(i)));
  const make = { new: () => open().sort((a, b) => (T(b).added || 0) - (T(a).added || 0) || b - a).slice(0, 10), hot: () => open().sort((a, b) => K.plays(T(b)) - K.plays(T(a)) || K.likes(T(b)) - K.likes(T(a)) || a - b).slice(0, 10), all: open };
  const listOf = (m) => (m.startsWith("p:") ? open().filter((i) => T(i).producer === m.slice(2)).reverse() : make[m]()), label = (m) => (m.startsWith("p:") ? m.slice(2) : { new: "새 노래", hot: "인기" }[m]);

  // 앨범 그림에서 바탕색을 뽑는다. 흰 글씨가 잘 보이게 어둡게 맞춘다
  const inks = new Map(), ink = (i) => { const src = K.cover(T(i)); if (!inks.has(src)) inks.set(src, new Promise((ok) => { const im = new Image(); im.onerror = () => ok("#3a3570"); im.onload = () => { try {
    const c = document.createElement("canvas"); c.width = c.height = 24; const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(im, 0, 0, 24, 24); const d = g.getImageData(0, 0, 24, 24).data; let r = 0, v = 0, b = 0, w = 0;
    for (let k = 0; k < d.length; k += 4) { const hi = Math.max(d[k], d[k + 1], d[k + 2]), lo = Math.min(d[k], d[k + 1], d[k + 2]), q = 6 + (hi - lo) * (hi / 255); r += d[k] * q; v += d[k + 1] * q; b += d[k + 2] * q; w += q; }
    let C = [r / w, v / w, b / w]; const m = (C[0] + C[1] + C[2]) / 3; C = C.map((x) => Math.max(0, m + (x - m) * 1.5)); const lum = (0.299 * C[0] + 0.587 * C[1] + 0.114 * C[2]) || 1, k = Math.min(2.4, 66 / lum); C = C.map((x) => Math.round(Math.min(150, x * k))); ok(`rgb(${C})`);
  } catch (_) { ok("#3a3570"); } }; im.src = src; })); return inks.get(src); };
  // 물결: 곡마다 모양이 다르다 (소리를 잰 것은 아니다)
  const wave = (t) => { let h = 7; for (const c of t.title) h = (h * 31 + c.charCodeAt(0)) >>> 0; const f = (h % 97) / 97, g = ((h >> 7) % 89) / 89; let d = ""; for (let i = 0; i < 64; i++) { const y = Math.min(40, 6 + 30 * Math.abs(Math.sin(i * (0.4 + f * 0.3)) * 0.55 + Math.sin(i * (1.3 + g) + 1) * 0.3 + Math.sin(i * 0.17 + f * 6) * 0.35) * (0.55 + 0.45 * Math.sin(Math.PI * (i + 3) / 69))); d += `M${i * 5 + 2.5} ${(22 - y / 2).toFixed(1)}v${y.toFixed(1)}`; } return d; };

  const cards = new Map();
  function place() { // 가운데와 양옆 한 장씩 보이고, 그 바깥은 미리 준비만 해 둔다
    const n = ids.length, seen = new Set();
    for (let d = -2; d <= 2; d++) {
      if (n < 1 || (n < 5 && (d > n / 2 || d <= -n / 2))) continue; const i = ids[(at + d + n) % n]; if (seen.has(i)) continue; seen.add(i);
      let c = cards.get(i); if (!c) { c = document.createElement("button"); c.className = "hm-card"; c.innerHTML = '<img alt="" draggable="false" decoding="async">'; c.firstChild.src = K.cover(T(i)); c.dataset.i = i; c.style.setProperty("--d", d + Math.sign(d)); stage.append(c); cards.set(i, c); void c.offsetWidth; }
      c.style.setProperty("--d", d); c.style.setProperty("--a", Math.abs(d)); c.dataset.d = d; c.tabIndex = Math.abs(d) > 1 ? -1 : 0; c.setAttribute("aria-label", d ? `${T(i).title} 고르기` : `${T(i).title} 크게 보기`); c.setAttribute("aria-hidden", String(Math.abs(d) > 1));
    }
    for (const [i, c] of cards) if (!seen.has(i)) { c.remove(); cards.delete(i); }
  }
  let tint = 0;
  function paint() {
    const i = sel(); if (i == null) return; const t = T(i), on = live(), s = K.state(), going = on && !A.paused;
    say($("hmTitle"), t.title.replaceAll("_", " ")); $("hmTitle").classList.toggle("long", t.title.length > 14); say($("hmWho"), t.producer || "");
    hero.classList.toggle("playing", going); $("hmPlay").setAttribute("aria-label", going ? "멈추기" : "재생"); $("hmPlay").querySelector("path").setAttribute("d", going ? "M6 4.5h4.5v15H6zM13.5 4.5H18v15h-4.5z" : "M7 4.5v15L20 12z");
    $("hmLike").setAttribute("aria-pressed", String(K.liked(t))); $("hmLike").setAttribute("aria-label", `${t.title} 좋아요`);
    $("hmMix").setAttribute("aria-pressed", String(s.shuffle)); $("hmRep").setAttribute("aria-pressed", String(s.repeat !== "cont")); const badge = $("hmRep").querySelector("i"); badge.hidden = s.repeat === "cont"; say(badge, s.repeat === "inf" ? "∞" : s.repeat); $("hmRep").setAttribute("aria-label", $("repeat").getAttribute("aria-label"));
    $("hmChips").querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.m === mode))); $("hmProds").querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String("p:" + b.dataset.p === mode)));
    const c = K.cur(), other = !on && c >= 0 && c != null && !A.paused; $("hmLive").hidden = !other; if (other) say($("hmLive"), `지금 나오는 노래: ${T(c).title.replaceAll("_", " ")}`);
    if (hero.dataset.i !== String(i)) { hero.dataset.i = i; const d = wave(t); hero.querySelectorAll(".hm-wave path").forEach((p) => p.setAttribute("d", d)); const k = ++tint; ink(i).then((c) => { if (k === tint) hero.style.setProperty("--bg", c); }); }
    time();
  }
  function time() {
    const i = sel(); if (i == null) return; const on = live(), len = (on && isFinite(A.duration) && A.duration) || T(i).duration || 0, now = sliding ? $("hmSeek").value / 1000 * len : on ? A.currentTime : 0, f = len ? now / len : 0;
    hero.style.setProperty("--p", (f * 100).toFixed(2) + "%"); say($("hmNow"), K.fmt(now)); say($("hmLen"), len ? K.fmt(len) : "–:––"); if (!sliding) $("hmSeek").value = f * 1000; $("hmSeek").setAttribute("aria-valuetext", K.fmt(now));
  }
  const show = () => { place(); paint(); };
  function follow() { // 플레이어의 노래가 바뀌면(다음 곡, 플레이어에서 고른 곡) 따라간다
    const c = K.cur(); if (c < 0 || c == null) return paint();
    if (c === was) return paint(); const synced = was < 0 || sel() === was || !ids.includes(c); was = c; if (!synced) return paint();
    const s = K.state(); if (s.hl) { mode = "best"; ids = K.order(); } else if (!ids.includes(c) || mode === "best") { ids = K.order(); mode = s.pool || s.single ? "now" : "all"; }
    at = Math.max(0, ids.indexOf(c)); show();
  }
  const start = (go = true) => { const i = sel(); if (i == null) return; // go: 틀기 · false 올려만 두기 · null 순서만 바꾸기
    K.load(mode === "all" ? null : ids, i, go, label(mode)); if (K.state().shuffle || mode === "all") ids = K.order().filter((x) => !K.locked(T(x))); at = Math.max(0, ids.indexOf(i)); was = i; show(); };
  const step = (d) => { const n = ids.length; if (!n) return; const go = live() && !A.paused; if (mode === "best") return K.step(d); at = (at + d + n) % n; go ? start() : show(); };
  const pick = (m) => { if (m === "best") { K.setHl(true, true); mode = "best"; ids = K.order(); at = Math.max(0, ids.indexOf(K.cur())); was = K.cur(); return show(); }
    if (K.state().hl) K.setHl(false, true); mode = m; ids = listOf(m); const k = A.paused ? -1 : ids.indexOf(K.cur()); at = Math.max(0, k); was = K.cur(); if (k >= 0) start(null); else show(); };

  $("hmChips").addEventListener("click", (e) => { const m = e.target.closest("button")?.dataset.m; if (m) pick(m); });
  $("hmPlay").addEventListener("click", () => { if (live()) K.toggle(); else start(); paint(); });
  $("hmPrev").addEventListener("click", () => step(-1)); $("hmNext").addEventListener("click", () => step(1));
  $("hmMix").addEventListener("click", () => { $("shuffle").click(); if (live() && mode !== "best") { ids = K.order().filter((x) => !K.locked(T(x))); at = Math.max(0, ids.indexOf(K.cur())); } show(); });
  $("hmRep").addEventListener("click", () => { $("repeat").click(); paint(); });
  $("hmLike").addEventListener("click", () => { if (sel() != null) { K.like(sel()); paint(); } });
  $("hmLive").addEventListener("click", () => { const c = K.cur(); if (!ids.includes(c)) { ids = K.order(); mode = "now"; } at = Math.max(0, ids.indexOf(c)); was = c; show(); });
  const cue = () => { if (!live() && A.paused && sel() != null) start(false); }; // 플레이어를 열 때 보고 있던 노래를 올려 둔다. 듣는 중이면 그 노래를 끊지 않는다
  $("skinClose").addEventListener("click", cue, true); $("hmAll").addEventListener("click", () => K.open(true));
  const sk = $("hmSeek"); sk.addEventListener("input", () => { sliding = true; time(); }); sk.addEventListener("change", () => { const f = sk.value / 1000; sliding = false; if (!live()) start(); const go = () => { if (isFinite(A.duration)) A.currentTime = f * A.duration; }; A.readyState ? go() : A.addEventListener("loadedmetadata", go, { once: true }); });
  for (const e of ["play", "pause", "loadstart", "loadedmetadata", "ended"]) A.addEventListener(e, () => setTimeout(follow)); A.addEventListener("timeupdate", () => { if (!sheet.hidden) time(); });

  setInterval(() => { if (!sheet.hidden && !document.hidden) time(); }, 1500); // 곡 길이는 조금 늦게 알게 된다
  // 앨범을 옆으로 밀어 넘기기
  let px = 0, py = 0, pid = null, moved = false;
  stage.addEventListener("pointerdown", (e) => { if (!e.isPrimary || e.button) return; pid = e.pointerId; px = e.clientX; py = e.clientY; moved = false; });
  addEventListener("pointermove", (e) => { if (e.pointerId !== pid) return; const x = e.clientX - px; if (!moved && Math.abs(x) < 8) return; moved = true; stage.classList.add("drag"); stage.style.setProperty("--x", x + "px"); });
  const drop = (e) => { if (e.pointerId !== pid) return; pid = null; stage.classList.remove("drag"); stage.style.setProperty("--x", "0px"); const x = e.clientX - px; if (e.type === "pointerup" && moved && Math.abs(x) > 44) step(x < 0 ? 1 : -1); };
  addEventListener("pointerup", drop); addEventListener("pointercancel", drop);
  stage.addEventListener("click", (e) => { if (moved) { moved = false; e.preventDefault(); return; } const c = e.target.closest(".hm-card"); if (!c) return; const d = +c.dataset.d; d ? step(d) : $("skinClose").click(); });

  function prods() {
    const by = new Map(); open().forEach((i) => { const p = T(i).producer; if (p) (by.get(p) || by.set(p, []).get(p)).push(i); }); const row = $("hmProds"); row.textContent = "";
    [...by].sort((a, b) => b[1].length - a[1].length).forEach(([p, l]) => { const b = document.createElement("button"); b.dataset.p = p; b.innerHTML = '<img alt="" loading="lazy" decoding="async"><b></b><small></small>'; b.querySelector("img").src = K.cover(T(l.at(-1))); b.querySelector("b").textContent = p; b.querySelector("small").textContent = `${l.length}곡`; b.addEventListener("click", () => { pick("p:" + p); if (!live() || A.paused) start(); go("top"); }); row.append(b); });
    say($("hmAll"), `${K.tracks().length}곡 모두 보기`); say($("hmChips").querySelector('[data-m="all"]'), `전체 ${open().length}곡`);
  }
  // 바로 가기
  const secs = [...sheet.querySelectorAll("[data-sec]")], navs = [...sheet.querySelectorAll("[data-go]")]; let hold = 0;
  const mark = (k) => navs.forEach((b) => (b.dataset.go === k ? b.setAttribute("aria-current", "true") : b.removeAttribute("aria-current")));
  const go = (k) => { hold = Date.now() + 700; mark(k); const el = secs.find((s) => s.dataset.sec === k), y = k === "top" ? 0 : panel.scrollTop + el.getBoundingClientRect().top - panel.getBoundingClientRect().top - 16; panel.scrollTo({ top: y, behavior: calm.matches ? "auto" : "smooth" }); };
  navs.forEach((b) => b.addEventListener("click", () => go(b.dataset.go)));
  const cols = () => matchMedia("(min-width: 900px)").matches;
  panel.addEventListener("scroll", () => { if (Date.now() < hold || cols()) return; const y = panel.getBoundingClientRect().top + panel.clientHeight * 0.35; let k = "top"; for (const s of secs) if (s.dataset.sec !== "looks" && s.getBoundingClientRect().top < y) k = s.dataset.sec; mark(k); }, { passive: true });
  addEventListener("keydown", (e) => { // 홈에서 스페이스는 홈의 재생 단추
    if (sheet.hidden || sheet.classList.contains("pods") || e.target.closest?.("button, input, a") || e.code !== "Space") return; e.preventDefault(); e.stopPropagation(); $("hmPlay").click();
  }, true);
  const boot = () => { const n = K.tracks().length; if (!n) return false; if (n === n0) return true; n0 = n; prods(); if (K.cur() >= 0) { ids = []; was = -1; follow(); } else { ids = listOf(mode); at = 0; show(); } return true; };
  if (!boot()) { const w = setInterval(() => { if (boot()) clearInterval(w); }, 150); }
  new MutationObserver(() => { if (!sheet.hidden) { boot(); follow(); } }).observe(sheet, { attributes: true, attributeFilter: ["hidden"] });
})();
