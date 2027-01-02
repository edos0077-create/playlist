// 소니 릴 데크 스킨 (chart-reel): 테이프가 왼쪽 릴에서 풀려 오른쪽 릴로 감기고, 앞면의 단추·손잡이·스위치가 모두 실제로 움직인다.
// 그림은 scripts/reel.py 가 GPT 그림에서 오린 것. 자리의 단위 1 은 몸체 그림(1177×1337)의 1px (skins.css 의 --u)
window.reelSkin = (d) => {
  const { audio, box } = d, R = 223, A0 = 111, A1 = 206, AREA = A1 * A1 - A0 * A0, V0 = 400; // 릴 반지름, 빈 심·다 감긴 테이프의 반지름, 재생할 때 테이프가 가는 빠르기(1초)
  const C = [[260, 258], [925, 259]], PIN = [[232, 621], [960, 621]], KEYS = [["rec", 645, "녹음 (음악 영상 만들기)"], ["rew", 723, "되감기"], ["stop", 794, "정지"], ["play", 864, "재생"], ["ff", 934, "빨리 감기"], ["pause", 1011, "일시정지"]];
  const keep = (k, v) => { try { if (v === undefined) return localStorage.getItem("reel-" + k); localStorage.setItem("reel-" + k, v); } catch (_) {} return null; };
  const at = (x, y, w, h = w) => `--x:${x};--y:${y};--w:${w};--h:${h}`;
  const key = (k, x, name) => `<button class="rl-key" data-k="${k}" style="${at(x, 880, 62)}" aria-label="${name}" title="${name}"><img src="skins/reel/off-${k}.webp" alt=""><img class="lit" src="skins/reel/on-${k}.webp" alt=""></button>`;
  const knob = (id, art, x, y, w, name) => `<div class="rl-knob" data-r="${id}" role="slider" tabindex="0" aria-label="${name}" title="${name}" style="${at(x, y, w)}"><img src="skins/reel/${art}.webp" alt=""></div>`;
  const sw = (id, x, name, y = 1198) => `<i class="rl-lamp" data-r="${id}-l" style="${at(x, y - 49, 17)}"></i><button class="rl-sw" data-r="${id}" aria-pressed="false" aria-label="${name}" title="${name}" style="${at(x, y, 32, 66)}"></button>`;
  const count4 = (xs, y) => `<div class="rl-count" aria-hidden="true">${xs.map((x) => `<span style="${at(x, y, 16, 21)}"><b>0<br>1<br>2<br>3<br>4<br>5<br>6<br>7<br>8<br>9<br>0</b></span>`).join("")}</div>`;
  const zeroB = (x, y) => `<button class="rl-hit" data-r="zero" aria-label="숫자판을 0 으로" title="숫자판을 0 으로" style="${at(x, y, 26)}"></button>`, monB = (x, y) => `<button class="rl-hit rl-mon" data-r="mon" aria-pressed="false" aria-label="모니터 (원음 · 테이프)" title="모니터 (원음 · 테이프)" style="${at(x, y, 24, 62)}"><i></i></button>`;
  // 휴대폰용 큰 조작판: 앞면의 조작부를 같은 배치로 크게. 눈금과 글씨는 그림이 아니라 선과 글자라 늘 또렷하다
  const word = (x, y, t, s = 10.5, a = "middle") => `<text x="${x}" y="${y}" font-size="${s}" text-anchor="${a}">${t}</text>`;
  const dialAt = (x, y, r, list, step) => list.map((t, i) => { const a = (i - (list.length - 1) / 2) * step * Math.PI / 180, s = Math.sin(a), c = -Math.cos(a); return `<path d="M${(x + s * r).toFixed(1)} ${(y + c * r).toFixed(1)}L${(x + s * (r + 6)).toFixed(1)} ${(y + c * (r + 6)).toFixed(1)}"/>` + (t === "" ? "" : word((x + s * (r + 14)).toFixed(1), (y + c * (r + 14) + 3.2).toFixed(1), t, r > 40 ? 10.5 : t === "−" || t === "+" ? 13 : 8.5)); }).join("");
  const ten = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10], db = ["−", "", "6", "3", "0", "3", "6", "", "+"], screws = `<i class="rl-scr"></i>`;
  const front = `<div class="rl-face rl-top">${screws}<svg viewBox="0 0 440 132" aria-hidden="true">${word(48, 30, "POWER")}${word(48, 43, "▂ON ▔OFF", 8)}${word(128, 30, "REEL SIZE")}${word(100, 50, "7")}${word(128, 45, "10½")}${word(212, 30, "TAPE SPEED")}${word(174, 50, "9.5")}${word(212, 45, "19cm")}${word(296, 30, "TIMER")}${word(262, 52, "track", 9)}${word(296, 45, "playlist", 9)}${word(384, 30, "COUNTER")}</svg>
      <i class="rl-win" style="${at(384, 82, 92, 34)}"></i>${count4([353, 368, 383, 398], 82)}${zeroB(416, 82)}
      <button class="rl-hit rl-pw" data-r="pow" aria-pressed="true" aria-label="전원" title="전원" style="${at(48, 82, 50, 46)}"></button>
      ${knob("size", "lever", 128, 84, 58, "릴 크기 (7인치 · 10½인치)")}${knob("speed", "lever", 212, 84, 58, "테이프 속도 (9.5cm 반속 · 19cm 보통)")}${knob("timer", "lever", 296, 84, 58, "숫자판 (이 곡 시간 · 목록 전체 시간)")}</div>`;
  const under = `<div class="rl-face rl-low">${screws}<svg viewBox="0 0 440 306" aria-hidden="true"><path d="M92 20V12H142M190 12H240V20"/>${word(166, 15.5, "LEVEL")}${dialAt(92, 98, 50, ten, 30)}${dialAt(240, 98, 50, ten, 30)}${word(388, 50, "MONITOR")}${word(364, 86, "SOURCE", 9, "end")}${word(364, 107, "TAPE", 9, "end")}<path d="M367 83H373M367 104H373"/>
      ${word(52, 184, "BASS")}${dialAt(52, 240, 33, db, 29.1)}${word(140, 184, "TREBLE")}${dialAt(140, 240, 33, db, 29.1)}${word(228, 184, "PREAMP")}${dialAt(228, 240, 33, db, 29.1)}${word(290, 184, "EQ")}${word(336, 184, "REPEAT")}${word(396, 184, "BALANCE")}${dialAt(396, 240, 31, ["L", "", "", "", "", "", "R"], 48)}</svg>
      ${knob("lvL", "level", 92, 98, 88, "소리 크기 왼쪽")}${knob("lvR", "level", 240, 98, 88, "소리 크기 오른쪽")}${monB(388, 98)}
      ${knob("bass", "lever", 52, 240, 56, "저음")}${knob("treble", "lever", 140, 240, 56, "고음")}${knob("pre", "lever", 228, 240, 56, "프리앰프")}${sw("eq", 290, "이퀄라이저 켜기", 246)}${sw("rep", 336, "한 곡 반복", 246)}${knob("bal", "small", 396, 240, 48, "좌우 균형")}</div>`;
  box.innerHTML = `<div class="rl-wrap"><div class="rl-deck rl-face">
    <svg class="rl-tape" viewBox="0 0 1177 1337" aria-hidden="true"><path class="s"/><path class="t"/></svg>
    ${C.map(([x, y], i) => `<div class="rl-reel" data-i="${i}" style="${at(x, y, R * 2)}" title="릴을 돌리면 그만큼 감겨요"><i class="rl-back"></i><i class="rl-pack"></i><i class="rl-core"></i><i class="rl-disc"></i></div>`).join("")}
    <div class="rl-vu" style="${at(267.5, 1039.5, 201, 95)}"><i></i></div><div class="rl-vu" style="${at(519.5, 1039.5, 201, 95)}"><i></i></div>
    ${count4([933.5, 952, 971, 989.5], 809)}${zeroB(1027, 808)}
    <button class="rl-hit rl-pow" data-r="pow" aria-pressed="true" aria-label="전원" title="전원" style="${at(174, 876, 52, 38)}"></button>
    ${knob("size", "lever", 268, 876, 63, "릴 크기 (7인치 · 10½인치)")}${knob("speed", "lever", 372, 876, 63, "테이프 속도 (9.5cm 반속 · 19cm 보통)")}${knob("timer", "lever", 475.5, 876, 63, "숫자판 (이 곡 시간 · 목록 전체 시간)")}
    ${KEYS.map((k) => key(...k)).join("")}
    ${knob("lvL", "level", 730, 1046, 94, "소리 크기 왼쪽")}${knob("lvR", "level", 889, 1046, 94, "소리 크기 오른쪽")}
    ${monB(1015.5, 1058)}
    ${knob("bass", "lever", 463, 1197, 63, "저음")}${knob("treble", "lever", 571, 1197, 63, "고음")}${knob("pre", "lever", 682, 1197, 63, "프리앰프")}
    ${sw("eq", 784.5, "이퀄라이저 켜기")}${sw("rep", 834.5, "한 곡 반복")}${knob("bal", "small", 1016, 1197, 54, "좌우 균형")}
  </div></div><div class="rl-keys" role="group" aria-label="큰 단추">${KEYS.map((k) => key(...k)).join("")}</div>${front}${under}`;
  const all = (id) => box.querySelectorAll(`[data-r="${id}"]`), deck = box.querySelector(".rl-deck"), reels = [...box.querySelectorAll(".rl-reel")], discs = reels.map((r) => r.querySelector(".rl-disc")), packs = reels.map((r) => r.querySelector(".rl-pack")), pins = [...box.querySelectorAll(".rl-vu i")], nums = [...box.querySelectorAll(".rl-count")].map((c) => [...c.querySelectorAll("b")]), [shade, tape] = box.querySelectorAll(".rl-tape path"), calm = matchMedia("(prefers-reduced-motion: reduce)");

  // ── 상태 ──
  let power = true, stopped = true, wind = null, cue = false, shown = 0, vel = 0, small = keep("size") === "7", slow = false, whole = keep("timer") === "list", mon = false, bal = +keep("bal") || 0, zero = 0, frame = 0, last = 0, rate = 1, grab = null, recT = 0;
  const th = [0.35, -0.5], need = [0, 0], nv = [0, 0];
  const dur = () => audio.duration || 0, live = () => !audio.paused && !audio.ended, where = () => (wind ? wind.p : grab ? grab.p : dur() ? Math.min(1, audio.currentTime / dur()) : 0);
  let lvOf = null, lv = null;
  const fetchLv = (t) => { lvOf = t; lv = null; const u = t && d.lvUrl(t); if (u) fetch(u).then((r) => (r.ok && !/text\/html/.test(r.headers.get("content-type") || "") ? r.arrayBuffer() : null)).then((b) => { if (b && lvOf === t) lv = new Uint8Array(b); }).catch(() => {}); };

  // ── 화면 ──
  const flag = (id, on) => all(id).forEach((el) => { el.classList.toggle("on", on); if (el.matches("button")) el.setAttribute("aria-pressed", String(on)); });
  const paint = () => {
    const on = live(), idle = !d.track(), lit = { play: on, pause: !on && !stopped && !wind && !idle, rew: wind?.dir < 0, ff: wind?.dir > 0 || cue, stop: stopped && !on && !wind, rec: !!recT };
    box.classList.toggle("off", !power); all("pow").forEach((b) => b.setAttribute("aria-pressed", String(power)));
    box.querySelectorAll(".rl-key").forEach((b) => b.classList.toggle("on", power && !!lit[b.dataset.k]));
    const e = d.eq(), avg = (a, b) => { let s = 0; for (let i = a; i < b; i++) s += e.bands[i]; return s / (b - a); };
    const turn = (id, deg, val, lo, hi, text) => all(id).forEach((k) => { k.firstChild.style.transform = `rotate(${deg.toFixed(1)}deg)`; k.setAttribute("aria-valuemin", lo); k.setAttribute("aria-valuemax", hi); k.setAttribute("aria-valuenow", Math.round(val * 10) / 10); k.setAttribute("aria-valuetext", text); });
    const v = d.vol() / 10; ["lvL", "lvR"].forEach((id) => turn(id, v * 30 - 150, v, 0, 10, v.toFixed(1)));
    [["bass", avg(0, 3)], ["treble", avg(6, 10)], ["pre", e.pre]].forEach(([id, x]) => turn(id, x * 9.7, x, -12, 12, `${x > 0 ? "+" : ""}${x.toFixed(1)}`));
    turn("bal", bal * 1.45, bal, -100, 100, bal ? (bal < 0 ? "왼쪽 " : "오른쪽 ") + Math.abs(bal) : "가운데");
    turn("size", small ? -34 : 0, small ? 0 : 1, 0, 1, small ? "7인치" : "10½인치"); turn("speed", slow ? -48 : 0, slow ? 0 : 1, 0, 1, slow ? "9.5cm" : "19cm"); turn("timer", whole ? 0 : -50, whole ? 1 : 0, 0, 1, whole ? "목록 전체" : "이 곡");
    flag("eq", e.on); flag("eq-l", e.on && power); const rep = d.repeat(); flag("rep", rep); flag("rep-l", rep && power); flag("mon", mon);
    box.classList.toggle("small", small); layout();
  };
  function layout() { // 감긴 양과 테이프 길: 두 릴의 바깥쪽에서 풀려 가이드 핀으로
    const s = small ? 0.72 : 1; let a = "";
    [1 - shown, shown].forEach((q, i) => {
      const r = Math.sqrt(A0 * A0 + q * AREA); packs[i].style.transform = `scale(${(r / A1).toFixed(4)})`;
      const [cx, cy] = C[i], [px, py] = PIN[i], R2 = r * s, dx = px - cx, dy = py - cy, D = Math.hypot(dx, dy), base = Math.atan2(dy, dx), off = Math.acos(Math.min(1, R2 / D)), t = i ? base - off : base + off;
      a += `M${(cx + Math.cos(t) * R2).toFixed(1)} ${(cy + Math.sin(t) * R2).toFixed(1)}L${px} ${py}`;
    });
    a += "M357 691L396 687M834 691L798 687"; tape.setAttribute("d", a); shade.setAttribute("d", a);
  }
  function count(exact) {
    const s = Math.max(0, where() * dur() + (whole ? d.before() : 0) - zero), m = Math.floor(s / 60) % 100, sec = s % 60, one = sec % 10, roll = exact ? Math.max(0, one % 1 - 0.8) * 5 : 0;
    const dg = [Math.floor(m / 10), m % 10, Math.floor(sec / 10), Math.floor(one) + roll]; nums.forEach((c) => c.forEach((n, i) => { n.style.transform = `translateY(${(-dg[i] * 100 / 11).toFixed(2)}%)`; }));
  }
  function tick(ms) {
    frame = 0; if (!d.isOn() || document.hidden) return;
    const dt = Math.min(0.05, (ms - last) / 1000 || 0.016), on = live() && power; last = ms;
    if (wind) { wind.p += (wind.dir * dt) / (wind.hold ? dur() / 2 : Math.min(7, Math.max(3, dur() / 40))); if (wind.p <= 0 || wind.p >= 1) { wind.p = Math.min(1, Math.max(0, wind.p)); if (!wind.hold) windEnd(); } d.seek(where() * dur(), dur()); }
    const to = where(), gap = to - shown, step = Math.sign(gap) * Math.min(Math.abs(gap), dt * Math.max(0.35, Math.abs(gap) * 3)); shown += step; // 위치를 옮기면 그만큼 빠르게 감긴다
    const fast = wind ? wind.dir * V0 * (wind.hold ? 2 : 9) : !grab && Math.abs(gap) > 0.012 ? Math.sign(gap) * V0 * 8 : 0, want = grab ? 0 : fast || (on ? V0 * rate : 0);
    vel += (want - vel) * Math.min(1, dt * (fast ? 9 : 6)); if (Math.abs(vel) < 2 && !want) vel = 0;
    [1 - shown, shown].forEach((q, i) => { if (!calm.matches && !grab) th[i] -= (vel * dt) / Math.sqrt(A0 * A0 + q * AREA) / (small ? 0.72 : 1); discs[i].style.transform = `rotate(${th[i].toFixed(4)}rad)`; });
    layout(); count(on);
    // 바늘: 실제 VU 미터처럼 0.3초쯤 걸려 따라간다
    if (lvOf !== d.track()) fetchLv(d.track());
    const T = (audio.currentTime || 0) * 30, k = Math.floor(T) * 14, g = (j) => (lv && k + j < lv.length ? lv[k + j] / 255 : 0.5 + 0.25 * Math.sin(T / 5 + j)); let busy = 0;
    [[2, 7], [7, 13]].forEach(([a, b], i) => {
      let x = 0; if (on) { let s = 0; for (let j = a; j < b; j++) s += g(j); x = Math.min(1.02, (g(1) * 0.72 + (s / (b - a)) * 0.26 + g(0) * 0.08) * (0.35 + 0.65 * Math.min(1, d.vol() / 70))) * (1 - Math.max(0, i ? -bal : bal) / 100); }
      nv[i] += ((x - need[i]) * 190 - nv[i] * 21) * dt; need[i] = Math.min(1.04, Math.max(-0.01, need[i] + nv[i] * dt)); busy += Math.abs(nv[i]) + Math.abs(x - need[i]); pins[i].style.transform = `rotate(${(-52 + need[i] * 97).toFixed(2)}deg)`;
    });
    if (on || wind || grab || vel || Math.abs(gap) > 1e-4 || busy > 0.01) go();
  }
  const go = () => { if (!frame && d.isOn() && !document.hidden) { frame = requestAnimationFrame(tick); } }, wake = () => { if (!frame) last = performance.now(); go(); };

  // ── 기능 ──
  const hiss = () => { // TAPE 로 두면 진짜 테이프처럼 옅은 잡음이 깔린다
    const c = d.fx(), want = mon && power && d.isOn() && live();
    if (want && c && !hiss.n) { const n = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); n.buffer = d.noise(); n.loop = true; f.type = "highpass"; f.frequency.value = 3200; g.gain.value = 0; n.connect(f).connect(g).connect(c.destination); n.start(); hiss.n = n; hiss.g = g; }
    if (hiss.g) hiss.g.gain.setTargetAtTime(want ? 0.007 * (d.vol() / 100) : 0, c.currentTime, 0.12);
    if (!want && hiss.n) { hiss.n.stop(c.currentTime + 0.8); hiss.n = hiss.g = null; }
  };
  const setRate = (r) => { rate = r; try { audio.preservesPitch = r === 1; } catch (_) {} d.applyRate(); };
  let ramp = 0; const speedTo = (to) => { clearInterval(ramp); ramp = setInterval(() => { const k = rate + Math.sign(to - rate) * 0.05; if (Math.abs(k - to) < 0.051) { clearInterval(ramp); setRate(to); } else setRate(Math.round(k * 100) / 100); }, 40); }; // 모터가 서서히 느려지고 빨라진다
  const land = (then) => { const p = where(); wind = null; if (dur()) audio.currentTime = p * dur(); if (then) audio.play().catch(() => {}); };
  function windEnd() { const w = wind; if (w.dir > 0) { wind = null; stopped = !w.play; d.next(); } else land(w.play); d.sfx("down"); paint(); }
  function roll(dir) {
    if (!d.track()) { d.toggle(); return; }
    if (!dur()) { dir > 0 ? d.next() : d.prev(); return; }
    if (wind?.dir === dir || (dir < 0 && !wind && audio.currentTime < 2)) { wind = null; if (dir < 0) audio.currentTime = 0; dir > 0 ? d.next() : d.prev(); return; } // 감는 중에 한 번 더 누르면 앞뒤 곡으로
    const play = wind ? wind.play : live(), p = where(); wind = { dir, p, play }; audio.pause();
  }
  function press(k) {
    if (!power) { d.toast("전원(POWER)을 먼저 켜 주세요"); return; }
    if (k === "rec") { if (!d.rec()) return; recT = setTimeout(() => { recT = 0; paint(); }, 2500); }
    else if (k === "rew") roll(-1); else if (k === "ff") roll(1);
    else if (k === "stop") { stopped = true; if (wind) land(false); audio.pause(); }
    else if (k === "play") { stopped = false; if (wind) land(true); else if (!live()) d.toggle(); }
    else if (k === "pause") { if (wind) { stopped = false; land(false); } else if (live()) { stopped = false; audio.pause(); } else if (!stopped) d.toggle(); }
    paint(); wake();
  }
  // 감기 단추를 꾹 누르고 있는 동안: 빨리 감기는 2배로 들으면서 앞으로, 되감기는 2배로 뒤로. 손을 떼면 누르기 전 상태로
  let hold = null;
  const holdOn = (k) => {
    if (!power || !d.track() || !dur()) return; if (wind) land(false);
    hold = { k, play: live() }; if (k === "rew") { wind = { dir: -1, p: where(), play: hold.play, hold: true }; audio.pause(); } else { clearInterval(ramp); cue = true; setRate(2); if (!hold.play) audio.play().catch(() => {}); }
    paint(); wake();
  };
  const holdOff = () => { if (!hold) return; const h = hold; hold = null; if (h.k === "rew") { if (wind?.hold) land(h.play); } else { cue = false; setRate(slow ? 0.5 : 1); if (!h.play) audio.pause(); } paint(); wake(); };
  box.querySelectorAll(".rl-key").forEach((b) => {
    if (/^(rew|ff)$/.test(b.dataset.k)) { let t = 0, held = false;
      b.addEventListener("pointerdown", (e) => { if (e.button) return; held = false; try { b.setPointerCapture(e.pointerId); } catch (_) {} clearTimeout(t); t = setTimeout(() => { held = true; holdOn(b.dataset.k); }, 320); });
      ["pointerup", "pointercancel", "lostpointercapture"].forEach((n) => b.addEventListener(n, () => { clearTimeout(t); holdOff(); }));
      b.addEventListener("click", (e) => { if (held) { held = false; e.stopImmediatePropagation(); } });
    }
    b.addEventListener("contextmenu", (e) => e.preventDefault());
    const up = () => { if (b.classList.contains("dn")) { b.classList.remove("dn"); d.sfx("up"); } };
    b.addEventListener("pointerdown", () => { d.fxWake(); b.classList.add("dn"); d.sfx("down"); }); ["pointerup", "pointercancel", "pointerleave"].forEach((n) => b.addEventListener(n, up));
    b.addEventListener("click", () => press(b.dataset.k));
  });
  const click = (id, f) => all(id).forEach((b) => b.addEventListener("click", () => { d.fxWake(); d.sfx("down", 0.7); f(); paint(); wake(); hiss(); }));
  click("pow", () => { power = !power; if (!power) { if (wind) land(false); stopped = true; audio.pause(); } });
  click("zero", () => { zero = where() * dur() + (whole ? d.before() : 0); count(); });
  click("eq", () => d.setEq({ on: !d.eq().on })); click("rep", () => d.setRepeat(!d.repeat()));
  click("mon", () => { mon = !mon; d.toast(mon ? "테이프 소리: 옅은 테이프 잡음이 깔려요" : "원음"); });
  // 손잡이: 위·오른쪽으로 끌면 올라간다. 두 자리짜리는 누를 때마다 바뀐다
  const flip = { size: () => { small = !small; keep("size", small ? "7" : "10"); }, speed: () => { slow = !slow; speedTo(slow ? 0.5 : 1); d.toast(slow ? "9.5cm: 절반 속도, 소리도 낮아져요" : "19cm: 보통 속도"); }, timer: () => { whole = !whole; zero = 0; keep("timer", whole ? "list" : "track"); d.toast(whole ? "숫자판: 목록 전체에서 지난 시간" : "숫자판: 이 곡에서 지난 시간"); } };
  for (const [id, f] of Object.entries(flip)) for (const k of all(id)) { const hit = () => { d.fxWake(); d.sfx("insert", 0.5); f(); paint(); wake(); }; k.addEventListener("click", hit); k.addEventListener("keydown", (e) => { if (/^(Enter| |Arrow)/.test(e.key)) { e.preventDefault(); hit(); } }); }
  const band = (a, b) => (v) => { const x = d.eq().bands.slice(); for (let i = a; i < b; i++) x[i] = v; d.setEq({ bands: x, on: true }); }, mean = (a, b) => () => d.eq().bands.slice(a, b).reduce((p, q) => p + q, 0) / (b - a);
  const dial = { lvL: [() => d.vol(), (v) => d.setVol(v), 0, 100, 2], bass: [mean(0, 3), band(0, 3), -12, 12, 0.5, 0], treble: [mean(6, 10), band(6, 10), -12, 12, 0.5, 0], pre: [() => d.eq().pre, (v) => d.setEq({ pre: v, on: true }), -12, 12, 0.5, 0], bal: [() => bal, (v) => { bal = Math.abs(v) < 6 ? 0 : v; keep("bal", bal); d.pan(bal / 100, true); }, -100, 100, 2, 0] };
  dial.lvR = dial.lvL;
  for (const [id, [get, set, lo, hi, st, mid]] of Object.entries(dial)) for (const k of all(id)) {
    let from = null, was = 0;
    const put = (v) => { v = Math.round(Math.min(hi, Math.max(lo, v)) / st) * st; if (v === get()) return; set(v); const n = Math.round((v - lo) / (hi - lo) * 24); if (n !== was) { was = n; d.sfx("tick", 0.5); } paint(); };
    k.addEventListener("pointerdown", (e) => { e.preventDefault(); k.focus({ preventScroll: true }); k.setPointerCapture(e.pointerId); d.fxWake(); from = { x: e.clientX, y: e.clientY, v: get() }; });
    k.addEventListener("pointermove", (e) => { if (from) put(from.v + ((e.clientX - from.x + from.y - e.clientY) / 150) * (hi - lo)); });
    ["pointerup", "pointercancel"].forEach((n) => k.addEventListener(n, () => { from = null; }));
    k.addEventListener("wheel", (e) => { e.preventDefault(); put(get() - Math.sign(e.deltaY) * (hi - lo) / 24); }, { passive: false });
    k.addEventListener("dblclick", () => { if (mid !== undefined) put(mid); });
    k.addEventListener("keydown", (e) => { const s = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key]; if (s) { e.preventDefault(); put(get() + (s * (hi - lo)) / 24); } });
  }
  // 릴을 손으로 돌리면 그만큼 앞뒤로 감긴다 (한 바퀴 = 12초)
  reels.forEach((r, i) => {
    const ang = (e) => { const b = r.getBoundingClientRect(); return Math.atan2(e.clientY - b.top - b.height / 2, e.clientX - b.left - b.width / 2); };
    r.addEventListener("pointerdown", (e) => { if (!power || !dur() || !d.track()) return; d.fxWake(); if (wind) land(false); r.setPointerCapture(e.pointerId); grab = { p: where(), a: ang(e), moved: 0 }; wake(); });
    r.addEventListener("pointermove", (e) => { if (!grab) return; const a = ang(e); let q = a - grab.a; if (q > Math.PI) q -= Math.PI * 2; if (q < -Math.PI) q += Math.PI * 2; grab.a = a; grab.moved += Math.abs(q); th[i] += q; th[1 - i] += q; grab.p = Math.min(0.999, Math.max(0, grab.p - ((q / (Math.PI * 2)) * 12) / dur())); d.seek(grab.p * dur(), dur()); });
    ["pointerup", "pointercancel"].forEach((n) => r.addEventListener(n, () => { if (!grab) return; const m = grab.moved > 0.06, p = grab.p; grab = null; spun = m; if (m) audio.currentTime = p * dur(); wake(); }));
  });

  // 전체 화면: 몸체나 릴을 누르면 데크만 화면 가득, 한 번 더 누르거나 뒤로 가면 원래대로
  const root = document.documentElement, full = () => root.classList.contains("reel-full"); let keepY = 0;
  const fullOff = (back) => {
    if (!full()) return; root.classList.remove("reel-full"); if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    if (back && history.state?.reelFull) history.back(); scrollTo(0, keepY); requestAnimationFrame(() => { scrollTo(0, keepY); wake(); });
  };
  const fullOn = () => { keepY = scrollY; root.classList.add("reel-full"); history.pushState({ reelFull: 1 }, ""); root.requestFullscreen?.({ navigationUI: "hide" })?.catch(() => {}); wake(); };
  let spun = false; deck.addEventListener("click", (e) => { if (e.target.closest("button, .rl-knob") || spun) { spun = false; return; } full() ? fullOff(true) : fullOn(); });
  addEventListener("popstate", () => fullOff(false)); document.addEventListener("fullscreenchange", () => { if (!document.fullscreenElement) fullOff(true); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") fullOff(true); });

  ["play", "pause", "seeked", "loadedmetadata", "ended", "emptied"].forEach((n) => audio.addEventListener(n, () => {
    if (!d.isOn()) return;
    if (n === "play") { power = true; stopped = false; wind = null; } if (n === "emptied") { wind = null; grab = null; if (!whole) zero = 0; }
    paint(); wake(); hiss(); if (audio.paused) count();
  }));
  document.addEventListener("visibilitychange", wake);
  const enter = () => { if (d.isOn()) { d.pan(bal / 100, false); shown = where(); stopped = audio.paused && !audio.currentTime; count(); wake(); } else { fullOff(true); hold = null; cue = false; clearInterval(ramp); slow = false; wind = null; setRate(1); d.pan(0, false); } hiss(); paint(); };
  enter();
  return { get rate() { return rate; }, paint, enter };
};
