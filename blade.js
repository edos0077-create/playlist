// 무한성 스킨의 "칼로 베기": 칼을 고르고 화면을 그으면 그은 자리로 화면이 찢어지고 다음 곡의 방이 나온다.
// 칼 그림(sw0 물 · sw1 불꽃 · sw2 번개 · 있으면 sw3 잔잔한 물 · sw4 검은 번개)은 비밀번호 뒤의 그림 묶음에 있고, 물결·불길·번개와 소리는 여기서 그리고 만든다. castle.js 가 부른다.
(() => {
  const KINDS = [
    { key: "sw0", like: 0, name: "탄지로 · 물의 호흡", breath: "물의 호흡", forms: [[1, "수면 베기"], [2, "물방아", "ring"], [3, "유유춤", "multi"], [4, "들이친 파도", "big"], [5, "가뭄의 단비", "calm"], [6, "비틀린 소용돌이", "ring"], [7, "물방울 파문 찌르기", "calm"], [8, "용소", "big"], [9, "수류 물보라·란", "multi"], [10, "생생유전", "dragon"]], ink: "#2f7fd6", glow: "rgba(110,190,255,.95)", lay: [[1, "#0d3578"], [0.76, "#2673cf"], [0.46, "#7cc6ff"], [0.15, "#ffffff"]] },
    { key: "sw1", like: 1, name: "렌고쿠 · 화염의 호흡", breath: "화염의 호흡", forms: [[1, "부지화"], [2, "상승염천", "ring"], [3, "기염만상", "big"], [4, "성염의 파도", "ring"], [5, "염호", "multi"], [9, "연옥", "dragon"]], ink: "#d8261c", glow: "rgba(255,120,40,.95)", lay: [[1, "#a50f14"], [0.76, "#f2541b"], [0.48, "#ffb52e"], [0.18, "#fff6c8"]] },
    { key: "sw2", like: 2, name: "젠이츠 · 번개의 호흡", breath: "번개의 호흡", forms: [[1, "벽력일섬"], [1, "벽력일섬 6연", "multi", 6], [1, "벽력일섬 신속", "big"], [1, "벽력일섬 8연", "multi", 8], [7, "화뢰신", "dragon"]], ink: "#e0a400", glow: "rgba(255,225,90,.95)", lay: [[0.3, "#ffcf1f"], [0.12, "#ffffff"]] },
    { key: "sw3", like: 0, fine: true, mid: 0.335, name: "기유 · 물의 호흡", breath: "물의 호흡", forms: [[11, "잔잔한 물결", "still"], [2, "물방아", "ring"], [3, "유유춤", "multi"], [4, "들이친 파도", "big"], [7, "물방울 파문 찌르기", "calm"]], ink: "#2b6f9e", glow: "rgba(170,225,245,.95)", lay: [[1, "#12405f"], [0.76, "#3f8fb8"], [0.46, "#a9dcec"], [0.15, "#ffffff"]], tint: ["#3f8fb8", "#d5f0f7", "#2a6a90"] },
    { key: "sw4", like: 2, mid: 0.335, name: "카이가쿠 · 번개의 호흡", breath: "번개의 호흡", forms: [[2, "도혼", "multi", 5], [3, "취문성뢰", "ring"], [4, "원뢰"], [5, "열계뢰", "big"], [6, "전굉뇌굉", "multi", 9]], ink: "#8a35e0", glow: "rgba(180,95,255,.95)", lay: [[0.3, "#7a22d8"], [0.12, "#efd9ff"]], dark: "#0b0414", bolt: ["rgba(130,40,240,.34)", "#b05cff", "#fbf2ff"] },
  ];
  // fine: 같은 물의 호흡이라도 물마루 없이 가늘고 빠른 물줄기로 (기유)
  // like: 물결(0) · 불길(1) · 번개(2) 가운데 무엇으로 그리고 소리 낼지. mid: 칼 그림에서 칼날 높이(장식이 늘어진 칼은 위쪽)
  // 칼 주인이 원작에서 쓴 기술만 넣는다. 벨 때마다 차례로 나온다
  // 기술마다 모양: 없음 = 한 줄 · multi 여러 번 베기 · ring 회오리 · big 크게 한 칼 · calm 가는 칼자국과 잔물결 · still 물보라 없이 고요해지고 파문만 퍼진다 · dragon 용처럼 굽이치는 큰 줄기
  const hash = (n) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
  const noise = (x) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return hash(i) * (1 - u) + hash(i + 1) * u; };

  // ── 소리 ──
  const hiss = new WeakMap();
  function noiseOf(c) { if (!hiss.has(c)) { const b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; hiss.set(c, b); } return hiss.get(c); }
  function blow(c, t, len, type, f, q, amp, a = 0.01) { // f: [[초, Hz]…] 로 움직이는 거름을 지난 바람 소리
    const s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = noiseOf(c); s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f[0][1], t); for (const [x, hz] of f.slice(1)) b.frequency.exponentialRampToValueAtTime(hz, t + x);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(amp, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + len); s.connect(b).connect(g).connect(c.destination); s.start(t, Math.random()); s.stop(t + len + 0.02);
  }
  function tone(c, t, len, f0, f1, amp, type = "sine") { const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(amp, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(g).connect(c.destination); o.start(t); o.stop(t + len + 0.02); }
  function sound(c, vol, what, k) {
    if (!c || c.state === "closed" || vol <= 0) return; const t = c.currentTime + 0.01, v = vol * (what === "draw" ? 1.7 : [1.35, 1.25, 0.5][k]) * (what === "still" ? 0.55 : what === "fine" ? 0.75 : 1);
    if (what === "draw") { blow(c, t, 0.34, "bandpass", [[0, 2600], [0.26, 7800]], 3, v * 0.5, 0.05); [2917, 4386, 6121, 8230].forEach((f, i) => tone(c, t + 0.2, 0.9 - i * 0.16, f, f * 0.996, v * 0.075)); return; }
    blow(c, t, 0.26, "bandpass", [[0, 700], [0.09, 5200], [0.26, 900]], 1.1, v * 0.9, 0.03); [3380, 5240, 7710].forEach((f, i) => tone(c, t + 0.05, 0.42 - i * 0.09, f, f * 0.985, v * 0.06));
    if (k === 0) { blow(c, t + 0.04, 1.1, "lowpass", [[0, 500], [0.22, 2600], [1.1, 320]], 0.8, v * 0.8, 0.16); for (let i = 0; i < 9; i++) { const f = 500 + Math.random() * 1100; tone(c, t + 0.25 + Math.random() * 0.6, 0.07, f, f * 1.9, v * 0.05); } }
    if (k === 1) { blow(c, t + 0.03, 1.15, "lowpass", [[0, 240], [0.16, 1300], [1.15, 160]], 0.7, v * 1.3, 0.1); for (let i = 0; i < 16; i++) blow(c, t + 0.12 + Math.random() * 0.8, 0.03, "bandpass", [[0, 1800 + Math.random() * 3000]], 2, v * 0.35, 0.003); }
    if (k === 2) { for (const [d, a] of [[0.02, 1.5], [0.075, 0.9], [0.15, 1.1]]) blow(c, t + d, 0.16, "highpass", [[0, 900], [0.16, 260]], 0.6, v * a, 0.002); blow(c, t + 0.05, 1.4, "lowpass", [[0, 900], [0.3, 190], [1.4, 60]], 0.7, v * 1.8, 0.01); }
  }

  // ── 붓으로 그은 듯한 물결 · 불길 · 번개. P: 길을 따라 놓은 점 [x, y, 법선x, 법선y, 처음 0…끝 1, 굵기] ──
  function aura(g, k, P, W, t) {
    if (P.length < 3) return; const K = KINDS[k], [T1, T2, T3] = K.tint || ["#2673cf", "#bfe4ff", "#1b56a8"]; k = K.like;
    const band = (up, dn) => { g.beginPath(); P.forEach((p, i) => { const w = up(p, i); g[i ? "lineTo" : "moveTo"](p[0] + p[2] * w, p[1] + p[3] * w); }); for (let i = P.length - 1; i >= 0; i--) { const p = P[i], w = dn(p, i); g.lineTo(p[0] - p[2] * w, p[1] - p[3] * w); } g.closePath(); g.fill(); };
    if (k === 0 && K.fine) { // 고요한 물: 끝이 뾰족한 가는 칼빛 하나와 곁을 따라 흐르는 실 같은 물줄기
      g.lineCap = "round"; g.fillStyle = "rgba(120,200,228,.2)"; band((p) => W * 1.5 * p[5], (p) => W * 1.5 * p[5]);
      [[-1.25, 0.1, "#a9dcec"], [-0.72, 0.07, "#fff"], [0.8, 0.08, "#d5f0f7"], [1.4, 0.06, "#7fc3dc"]].forEach(([o, lw, col], n) => { g.strokeStyle = col; g.lineWidth = Math.max(1, W * lw); g.beginPath(); P.forEach((p, i) => { const w = W * p[5] * (o + 0.16 * Math.sin(p[4] * 9 - t * 9 + n * 2)); g[i ? "lineTo" : "moveTo"](p[0] + p[2] * w, p[1] + p[3] * w); }); g.stroke(); });
      K.lay.forEach(([a, col]) => { g.fillStyle = col; band((p) => W * a * 0.5 * p[5], (p) => W * a * 0.5 * p[5]); });
    } else if (k === 0) {
      const mid = (p) => Math.sin(p[4] * 10 - t * 8) * W * 0.34 * p[5], sw = (p, n) => 0.82 + 0.3 * Math.sin(p[4] * 24 - t * 13 + n);
      const wave = (o, a, lw, col) => { g.strokeStyle = col; g.lineWidth = lw; g.lineCap = "round"; g.beginPath(); P.forEach((p, i) => { const w = mid(p) + W * p[5] * (o + a * Math.sin(p[4] * 19 - t * 12 + o * 9)); g[i ? "lineTo" : "moveTo"](p[0] + p[2] * w, p[1] + p[3] * w); }); g.stroke(); };
      const curls = (n, side, size) => { let key = -1; for (let i = 1; i < P.length - 1; i++) { const p = P[i], q = Math.floor(p[4] * n + (side > 0 ? 0.5 : 0)); if (q === key) continue; key = q; if (i < 2) continue; const h = hash(q + side * 7), R = W * p[5] * size * (0.75 + 0.6 * h), w = mid(p) + side * W * p[5] * 0.8, x = p[0] + p[2] * w, y = p[1] + p[3] * w, a = Math.atan2(p[3] * side, p[2] * side) - side * 0.5 + 0.35 * Math.sin(t * 7 + q); if (R < 3) continue; // 말려 오르는 물마루
        for (const [k2, lw, col] of [[1, 0.95, K.lay[0][1]], [1, 0.66, T1], [1.06, 0.34, "#fff"], [0.55, 0.2, T2]]) { g.strokeStyle = col; g.lineWidth = R * lw; g.beginPath(); g.arc(x, y, R * k2, a - 2.1, a + 1.5, false); g.stroke(); }
        g.fillStyle = "#fff"; for (let d = 0; d < 3; d++) { const b = a + 1.4 + d * 0.5, e = R * (1.55 + 0.3 * d); g.beginPath(); g.arc(x + Math.cos(b) * e, y + Math.sin(b) * e, R * (0.2 - d * 0.045), 0, 7); g.fill(); } } };
      g.lineCap = "round"; curls(9, 1, 0.44); curls(8, -1, 0.38);
      K.lay.slice(0, 3).forEach(([a, col], n) => { g.fillStyle = col; band((p) => mid(p) + W * a * p[5] * sw(p, n), (p) => -mid(p) + W * a * p[5] * sw(p, n + 2)); });
      wave(-0.58, 0.12, W * 0.07, "#fff"); wave(-0.22, 0.2, W * 0.05, T1); wave(0.12, 0.22, W * 0.09, "#fff"); wave(0.42, 0.16, W * 0.05, T3); wave(0.66, 0.1, W * 0.06, "#e6f6ff");
    } else if (k === 1) {
      const lick = (p, n) => { const x = p[4] * 17 + t * 5 + n, f = x - Math.floor(x), h = hash(Math.floor(x) % 997); return 0.5 + 0.35 * noise(p[4] * 9 - t * 6) + (0.6 + 2 * h) * Math.pow(f < 0.78 ? f / 0.78 : (1 - f) / 0.22, 2.4); }; // 뒤로 눕는 뾰족한 불길
      K.lay.forEach(([a, col], n) => { g.fillStyle = col; const up = (p) => W * a * p[5] * lick(p, n * 0.12), dn = (p) => W * a * p[5] * (0.4 + 0.3 * lick(p, 3.4 + n * 0.12)); const mix = (p, m) => dn(p) + (up(p) - dn(p)) * m; band((p) => mix(p, Math.max(0, Math.min(1, 0.5 - p[3] * 1.1))), (p) => mix(p, Math.max(0, Math.min(1, 0.5 + p[3] * 1.1)))); }); // 불길은 늘 위로 솟는다
    } else {
      if (K.dark) { g.fillStyle = K.dark; band((p, i) => W * p[5] * (0.5 + 0.5 * hash(i >> 2)), (p, i) => W * p[5] * (0.5 + 0.5 * hash((i >> 2) + 50))); } // 검은 번개: 어두운 줄기 위에 빛이 갈라진다
      const [B1, B2, B3] = K.bolt || ["rgba(255,190,20,.28)", "#ffdf3d", "#fff"]; g.globalCompositeOperation = "lighter"; K.lay.forEach(([a, col]) => { g.fillStyle = col; band((p) => W * a * p[5], (p) => W * a * p[5]); });
      const step = Math.floor(t * 22); g.lineJoin = "round";
      for (let b = 0; b < 4; b++) { const pts = []; for (let i = 0, gap = Math.max(1, Math.round(17 / (Math.hypot(P[1][0] - P[0][0], P[1][1] - P[0][1]) || 9))); i < P.length; i += gap) { const p = P[i], w = (hash(i * 3.1 + b * 17 + step * 7.7) - 0.5) * W * 2.5 * p[5]; pts.push([p[0] + p[2] * w, p[1] + p[3] * w, i, p]); }
        for (const [lw, col] of [[W * 0.24, B1], [W * 0.1, B2], [W * 0.04, B3]]) { g.strokeStyle = col; g.lineWidth = lw * (b ? 0.6 : 1); g.beginPath(); pts.forEach((q, i) => g[i ? "lineTo" : "moveTo"](q[0], q[1])); for (const q of pts) if (hash(q[2] + b * 5 + step) > 0.86) { const d = hash(q[2] + step * 3) - 0.5, L = W * 3.4 * q[3][5]; g.moveTo(q[0], q[1]); g.lineTo(q[0] + q[3][2] * d * L + (hash(q[2]) - 0.5) * L * 0.6, q[1] + q[3][3] * d * L * 1.2); g.lineTo(q[0] + q[3][2] * d * L * 2, q[1] + q[3][3] * d * L * 2); } g.stroke(); } }
      g.globalCompositeOperation = "source-over";
    }
  }

  window.BladeFx = { aura }; // 바니 큐브의 귀칼 노트도 같은 물결·불길·번개를 쓴다
  window.castleBlade = ({ el, host, pics, draw, calm, busy, again }) => {
    const $ = (s) => el.querySelector(s), now = () => performance.now() / 1000;
    const nth = KINDS.map(() => 0); let kind = -1, id = null, path = [], start = null, cut = null, demo = null, exit = null, frame = 0, block = 0, slid = false, parts = [], halves = [];
    const btn = document.createElement("button"); btn.className = "cst-sword"; btn.setAttribute("aria-label", "칼로 베기"); btn.title = "칼로 베기"; btn.setAttribute("aria-expanded", "false");
    btn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 2.800C19.500 8 14.500 13.500 9 17.200L6.900 15.100C11 10.500 16 5.500 21 2.800ZM4.900 13.200l5.900 5.900M7 17l-3.600 3.700"/></svg>';
    const rack = document.createElement("div"); rack.className = "cst-rack"; rack.hidden = true; rack.setAttribute("role", "group"); rack.setAttribute("aria-label", "칼 고르기");
    KINDS.forEach((k, i) => { if (!pics[k.key]) return; const b = document.createElement("button"), im = new Image(), s = document.createElement("span"); im.src = pics[k.key].src; im.alt = ""; im.draggable = false; s.textContent = k.name; b.append(im, s); b.dataset.k = i; rack.append(b); });
    const off = document.createElement("button"); off.className = "off"; off.textContent = "칼 넣기"; off.dataset.k = -1; rack.append(off);
    const cv = document.createElement("canvas"); cv.className = "cst-cut"; cv.setAttribute("aria-hidden", "true"); const g = cv.getContext("2d");
    el.append(cv, rack, btn);
    const open = (v) => { rack.hidden = !v; btn.setAttribute("aria-expanded", v); };
    function hold(k) {
      kind = k; open(false); btn.classList.toggle("on", k >= 0); btn.style.setProperty("--ink", k >= 0 ? KINDS[k].ink : ""); el.classList.toggle("armed", k >= 0); off.hidden = k < 0;
      rack.querySelectorAll("button").forEach((b) => b.classList.toggle("sel", +b.dataset.k === k && k >= 0));
      if (k < 0) { path = []; host.toast("칼을 넣었어요"); return; }
      host.wakeFx(); sound(host.fx(), host.vol(), "draw"); demo = calm.matches ? null : { t: now() }; run(); host.toast("화면을 쓱 그어 보세요. 찢어지면서 다음 곡으로 넘어가요 (반복 재생이면 같은 곡을 처음부터)");
    }
    off.hidden = true;
    btn.onclick = () => open(rack.hidden);
    rack.onclick = (e) => { const b = e.target.closest("button"); if (b) hold(+b.dataset.k); };

    // ── 손가락을 따라 휘두르기 ──
    const at = (e) => { const r = el.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top, now()]; };
    el.addEventListener("pointerdown", (e) => {
      slid = false; if (!rack.hidden && !e.target.closest(".cst-rack,.cst-sword")) { open(false); }
      if (kind < 0 || id !== null || busy() || now() < block || e.target.closest(".cst-rack,.cst-sword,.cst-duet") || (e.button && e.pointerType === "mouse")) return;
      id = e.pointerId; start = at(e); path = [start]; demo = null; exit = null;
    });
    addEventListener("pointermove", (e) => { if (e.pointerId !== id) return; for (const q of e.getCoalescedEvents?.() || []) if (q.clientX || q.clientY) path.push(at(q)); path.push(at(e)); if (path.length > 160) path.splice(0, 60); if (Math.hypot(e.movementX || 0, e.movementY || 0) || path.length > 2) { const p = path[path.length - 1]; if (Math.hypot(p[0] - start[0], p[1] - start[1]) > 10) slid = true; } run(); }, { passive: true });
    addEventListener("pointerup", (e) => {
      if (e.pointerId !== id) return; id = null; const p = at(e), d = Math.hypot(p[0] - start[0], p[1] - start[1]); path.push(p);
      if (d > Math.min(el.clientWidth, el.clientHeight) * 0.24) slash(start, p); else path = [];
    });
    addEventListener("pointercancel", (e) => { if (e.pointerId === id) { id = null; path = []; } });
    el.addEventListener("click", (e) => { if (slid) { slid = false; e.stopPropagation(); e.preventDefault(); } }, true);

    // ── 지금 화면을 그대로 떠서 두 조각으로 ──
    const copy = (src) => { const c = document.createElement("canvas"); c.className = src.className; c.width = src.width; c.height = src.height; c.getContext("2d").drawImage(src, 0, 0); return c; };
    // 그래픽 기능이 없는 기기: 조각을 그림으로 구워 칼 그림판 한 장에 함께 그린다 (화면만 한 층을 여러 장 겹치면 느리다)
    function shot() {
      const w = el.clientWidth, h = el.clientHeight, k = Math.min(1, Math.sqrt(4.5e5 / (w * h))), c = document.createElement("canvas"), g = c.getContext("2d"), o = el.getBoundingClientRect(), z = w / o.width, at = (n) => { const r = n.getBoundingClientRect(); return [(r.left - o.left) * z, (r.top - o.top) * z, r.width * z, r.height * z]; }; c.width = Math.round(w * k); c.height = Math.round(h * k); g.scale(k, k);
      g.fillStyle = "#0a0504"; g.fillRect(0, 0, w, h); g.drawImage($(".cst-room"), 0, 0, w, h);
      const d = at($(".cst-door")), [x, y, W, H] = at($(".cst-in")), im = $(".cst-in img"); g.fillStyle = "#4a260f"; g.fillRect(...d); g.save(); g.beginPath(); g.rect(x, y, W, H); g.clip(); g.fillStyle = "#0a0504"; g.fillRect(x, y, W, H);
      if (im.naturalWidth) { const q = Math.max(W / im.naturalWidth, H / im.naturalHeight); g.drawImage(im, x + (W - im.naturalWidth * q) / 2, y + (H - im.naturalHeight * q) / 2, im.naturalWidth * q, im.naturalHeight * q); }
      for (const [s, p] of [[".cst-in .l", pics.doorL], [".cst-in .r", pics.doorR]]) if (p) g.drawImage(p, ...at($(s))); g.restore();
      const a = at($(".cst-aura")); g.save(); g.translate(a[0] + a[2] / 2, a[1] + a[3] * 0.58); g.scale(a[2] / 2, a[3] / 2); const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, "rgba(8,4,3,.82)"); q.addColorStop(0.55, "rgba(8,4,3,.5)"); q.addColorStop(1, "rgba(8,4,3,0)"); g.fillStyle = q; g.fillRect(-1, -1.16, 2, 2); g.restore();
      g.drawImage($(".cst-fig"), ...at($(".cst-fig"))); c.k = k; return c;
    }
    function piece(full, line, side, glow) {
      const w = el.clientWidth, h = el.clientHeight, R = (w + h) * 2, a = line[0], b = line[line.length - 1], nx = line.n[0] * side, ny = line.n[1] * side, c = document.createElement("canvas"), g = c.getContext("2d"); c.width = full.width; c.height = full.height; g.scale(full.k, full.k);
      g.beginPath(); line.forEach((p) => g.lineTo(p[0], p[1])); g.lineTo(b[0] + nx * R, b[1] + ny * R); g.lineTo(a[0] + nx * R, a[1] + ny * R); g.closePath(); g.save(); g.clip(); g.drawImage(full, 0, 0, w, h); g.restore();
      g.beginPath(); line.forEach((p) => g.lineTo(p[0], p[1])); g.lineJoin = "round"; for (const [q, t, s] of [[14, 0.28, glow], [6, 0.6, glow], [1.8, 1, "#fff"]]) { g.lineWidth = q; g.globalAlpha = t; g.strokeStyle = s; g.stroke(); }
      return c;
    }
    function half(line, side, glow) {
      const w = el.clientWidth, h = el.clientHeight, R = (w + h) * 2, a = line[0], b = line[line.length - 1], nx = line.n[0] * side, ny = line.n[1] * side;
      const pts = line.map((p) => p[0].toFixed(1) + "," + p[1].toFixed(1)).join(" "), poly = [...line, [b[0] + nx * R, b[1] + ny * R], [a[0] + nx * R, a[1] + ny * R]].map((p) => `${p[0].toFixed(1)}px ${p[1].toFixed(1)}px`).join(",");
      const box = document.createElement("div"), inn = document.createElement("div"); box.className = "cst-half"; inn.style.clipPath = `polygon(${poly})`; box.append(inn);
      box.insertAdjacentHTML("beforeend", `<svg aria-hidden="true"><g fill="none" stroke-linejoin="round"><polyline points="${pts}" stroke="${glow}" stroke-width="14" opacity=".28"/><polyline points="${pts}" stroke="${glow}" stroke-width="6" opacity=".6"/><polyline points="${pts}" stroke="#fff" stroke-width="1.8"/></g></svg>`); // 찢어진 가장자리의 빛
      const door = $(".cst-door").cloneNode(true), im = $(".cst-in img"), from = el.querySelectorAll(".cst-in i"), to = door.querySelectorAll("i"); to.forEach((x, i) => { x.style.transition = "none"; x.style.transform = getComputedStyle(from[i]).transform; });
      if (im.naturalWidth) { const c = document.createElement("canvas"), s = Math.min(im.naturalWidth, im.naturalHeight, 640), r = im.clientWidth / Math.max(1, im.clientHeight); c.width = Math.round(s * r); c.height = s; const z = Math.max(c.width / im.naturalWidth, c.height / im.naturalHeight); c.getContext("2d").drawImage(im, (c.width - im.naturalWidth * z) / 2, (c.height - im.naturalHeight * z) / 2, im.naturalWidth * z, im.naturalHeight * z); door.querySelector("img").replaceWith(c); }
      const txt = [$(".cst-name"), $(".cst-line")].map((n) => { const t = n.cloneNode(true); t.style.cssText += ";animation:none;opacity:" + getComputedStyle(n).opacity; return t; });
      inn.append(copy($(".cst-room")), door, $(".cst-aura").cloneNode(), copy($(".cst-fig")), ...txt); return box;
    }
    function slash(p, q) {
      const w = el.clientWidth, h = el.clientHeight, K = KINDS[kind], k = K.like, own = kind, L = Math.hypot(q[0] - p[0], q[1] - p[1]), dx = (q[0] - p[0]) / L, dy = (q[1] - p[1]) / L, n = [-dy, dx], R = Math.hypot(w, h), mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2, seed = Math.random() * 99;
      const line = []; line.n = n; for (let s = -R; s <= R; s += 11) { const i = s / 11, o = k === 0 ? Math.sin(s * 0.05 + seed) * 5 + Math.sin(s * 0.13) * 2 : k === 1 ? (noise(s * 0.05 + seed) - 0.5) * 20 : (Math.round(i) % 2 ? 1 : -1) * (3 + 8 * hash(Math.round(i) + seed)); line.push([mx + dx * s + n[0] * o, my + dy * s + n[1] * o]); }
      block = now() + 0.55; exit = { t: now(), x: q[0], y: q[1], dx, dy }; navigator.vibrate?.(k === 2 ? [18, 30, 40] : 28); host.wakeFx(); 
      // 길이 화면에 들어오는 구간만 물결·불길로 덮는다
      let a = -R, b = R; const inx = (s) => { const x = mx + dx * s, y = my + dy * s; return x > -30 && x < w + 30 && y > -30 && y < h + 30; }; while (a < 0 && !inx(a)) a += 8; while (b > 0 && !inx(b)) b -= 8;
      const [no, form, look, many = 4] = K.forms[nth[own]++ % K.forms.length], m = Math.min(w, h), W = m * 0.075, cx = mx + dx * (a + b) / 2, cy = my + dy * (a + b) / 2;
      sound(host.fx(), host.vol(), look === "still" ? "still" : K.fine ? "fine" : "cut", k);
      const lineOf = (t, size, wait = 0, amp = 0) => { const c = Math.cos(t), z = Math.sin(t), ex = dx * c - dy * z, ey = dx * z + dy * c, ox = t ? cx : mx, oy = t ? cy : my, half = t ? (b - a) * 0.36 : 0, a1 = t ? -half : a, b1 = t ? half : b; return { size: size * W, wait, len: b1 - a1, at: (u) => { const s = a1 + (b1 - a1) * u, o = amp * Math.sin(u * 7.5) * m, sl = Math.cos(u * 7.5) * amp * m * 7.5 / (b1 - a1), l = Math.hypot(1, sl); return [ox + ex * s - ey * o, oy + ey * s + ex * o, (-ey - ex * sl) / l, (ex - ey * sl) / l]; } }; };
      const ringOf = (R, size, wait, from, turns) => ({ size: size * W, wait, len: R * 6.28 * turns, at: (u) => { const q = from + u * 6.28 * turns, e = R * (1 - 0.35 * (turns > 1 ? u : 0)); return [cx + Math.cos(q) * e, cy + Math.sin(q) * e, Math.cos(q), Math.sin(q)]; } });
      const wavy = (o, size, wait, amp, turn = 0) => { const y = lineOf(turn, size, wait, amp), at = y.at; return { ...y, at: (u) => { const p = at(u); return [p[0] + n[0] * o * m, p[1] + n[1] * o * m, p[2], p[3]]; } }; };
      const fine = !K.fine ? null : { ring: () => [lineOf(0, 0.5), ringOf(m * 0.4, 0.5, 0.02, Math.atan2(dy, dx) + 3.14, 1.1), ringOf(m * 0.27, 0.34, 0.07, Math.atan2(dy, dx), 1.1)], // 물방아: 겹으로 도는 가는 고리
        multi: () => [-0.24, -0.08, 0.08, 0.24].map((o, i) => wavy(o, 0.42, i * 0.05, i % 2 ? 0.09 : -0.09)), // 유유춤: 나란히 굽이쳐 흐르는 네 줄기
        big: () => [0, -0.13, 0.13, -0.27, 0.27].map((o, i) => wavy(o, i ? 0.36 : 0.8, i * 0.03, 0)) }[look]; // 들이친 파도: 한꺼번에 밀려오는 다섯 줄
      const ways = fine ? fine() : look === "multi" ? Array.from({ length: many }, (_, i) => lineOf(i ? (i % 2 ? 1 : -1) * Math.ceil(i / 2) * (3.1 / many) * 0.93 : 0, i ? 0.6 : 0.85, i * (0.2 / many))) : look === "ring" ? [lineOf(0, 0.55), ringOf(m * 0.36, 0.95, 0.02, Math.atan2(dy, dx) + 3.14, 1.35)] : look === "big" ? [lineOf(0, 1.75)] : look === "still" ? [lineOf(0, 0.16)] : look === "calm" ? [lineOf(0, 0.4)] : look === "dragon" ? [lineOf(0, 0.8), lineOf(0, 1.35, 0.03, 0.17)] : [lineOf(0, 1)];
      cut = { t: now(), k: own, look, ways, cx, cy, m };
      parts = calm.matches || look === "still" ? [] : Array.from({ length: K.fine ? 16 : k === 2 ? 26 : 54 }, () => { const s = a + (b - a) * Math.random(), v = (Math.random() - 0.5) * 2; return { x: mx + dx * s, y: my + dy * s, vx: n[0] * v * 230 + dx * 130 * Math.random(), vy: n[1] * v * 230 + dy * 130 * Math.random(), r: 1.5 + Math.random() * 4, l: 0.5 + Math.random() * 0.7, at: ((s - a) / (b - a)) * 0.16 }; });
      halves.forEach((x) => x.remove()); el.querySelectorAll(".cst-peek").forEach((x) => x.remove()); draw(); const full = el.classList.contains("plain") ? shot() : null; halves = full ? [] : [1, -1].map((s) => half(line, s, K.glow)); const mine = halves; cv.before(...mine);
      const far = Math.max(w, h) * 0.8, dur = calm.matches ? 420 : 1080; bits = full && { t: now(), dur: dur / 1000, n, dx, dy, far, c: [1, -1].map((s) => piece(full, line, s, K.glow)) };
      mine.forEach((x, i) => { const s = i ? -1 : 1, t = (u, r, slip, drop) => `translate(${(n[0] * s * u + dx * s * slip).toFixed(1)}px,${(n[1] * s * u + dy * s * slip + drop).toFixed(1)}px) rotate(${r * s}deg)`;
        x.animate(calm.matches ? [{ opacity: 1 }, { opacity: 0 }] : [{ transform: t(0, 0, 0, 0), easing: "steps(1,end)" }, { transform: t(2.5, 0, 5, 0), offset: 0.13, easing: "cubic-bezier(.2,.7,.3,1)" }, { transform: t(13, 0.7, 15, 0), offset: 0.36, easing: "cubic-bezier(.6,0,.9,.55)" }, { transform: t(far * 0.62, 7, 40, h * 0.12), opacity: 1, offset: 0.88 }, { transform: t(far, 11, 52, h * 0.2), opacity: 0 }], { duration: dur, fill: "forwards" }).onfinish = () => { x.remove(); halves = halves.filter((y) => y !== x); }; });
      const tech = document.createElement("p"); tech.className = "cst-tech"; tech.setAttribute("aria-hidden", "true"); tech.style.setProperty("--ink", K.ink); tech.style.setProperty("--n", form.length); const sm = document.createElement("small"); sm.innerHTML = K.breath + ` 제<b>${no}</b>형`; tech.append(sm, form); el.append(tech); setTimeout(() => tech.remove(), 1500);
      setTimeout(() => { if (host.cut()) again(); }, 130); // 반복 재생 중이면 같은 곡을 처음부터
      run();
    }

    // ── 그리기 ──
    function sword(x, y, ang, len, flip, alpha, glint = -1) { // (x, y) 는 칼끝
      const im = pics[KINDS[kind < 0 ? cut?.k ?? 0 : kind].key], mid = KINDS[kind < 0 ? cut?.k ?? 0 : kind].mid || 0.42, hh = (len * im.naturalHeight) / im.naturalWidth; g.save(); g.globalAlpha = alpha; g.translate(x, y); g.rotate(ang); if (flip) g.scale(1, -1); g.shadowColor = "rgba(0,0,0,.6)"; g.shadowBlur = el.classList.contains("plain") ? 0 : 10; g.drawImage(im, -len, -hh * mid, len, hh);
      if (glint >= 0) { g.shadowBlur = 0; g.globalCompositeOperation = "lighter"; const gx = -len + len * (0.3 + 0.7 * glint), r = hh * 0.5; const q = g.createRadialGradient(gx, 0, 0, gx, 0, r); q.addColorStop(0, "rgba(255,255,255,.95)"); q.addColorStop(0.25, "rgba(255,255,255,.35)"); q.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = q; g.fillRect(gx - r, -r, r * 2, r * 2); g.fillRect(gx - r * 2.4, -1, r * 4.8, 2); }
      g.restore();
    }
    let last = 0, bits = null;
    function fall(w, h) { // 두 조각이 미끄러지다 떨어진다 (slash 의 움직임과 같은 자리·같은 때)
      const u = (now() - bits.t) / bits.dur; if (u >= 1) { bits = null; return; }
      const F = bits.far, K = [[0.13, 2.5, 0, 5, 0], [0.36, 13, 0.7, 15, 0], [0.88, F * 0.62, 7, 40, h * 0.12], [1, F, 11, 52, h * 0.2]]; let v = [0, 0, 0, 0], a = 1;
      if (calm.matches) a = 1 - u; else if (u >= 0.13) { let i = 1; while (u > K[i][0]) i++; const p = K[i - 1], q = K[i], x = (u - p[0]) / (q[0] - p[0]), e = i === 1 ? 1 - (1 - x) ** 3 : i === 2 ? x ** 1.7 : x; v = [1, 2, 3, 4].map((j) => p[j] + (q[j] - p[j]) * e); if (i === 3) a = 1 - x; }
      bits.c.forEach((c, i) => { const s = i ? -1 : 1; g.save(); g.globalAlpha = a; g.translate(w / 2 + bits.n[0] * s * v[0] + bits.dx * s * v[2], h / 2 + bits.n[1] * s * v[0] + bits.dy * s * v[2] + v[3]); g.rotate((v[1] * s * Math.PI) / 180); g.drawImage(c, -w / 2, -h / 2, w, h); g.restore(); });
    }
    function tick() {
      frame = 0; const t = now(), dt = Math.min(0.05, t - last || 0.016), w = el.clientWidth, h = el.clientHeight, plain = el.classList.contains("plain"), D = Math.min(devicePixelRatio || 1, 2, Math.sqrt((plain ? 4.5e5 : 1.6e6) / Math.max(1, w * h))), cw = Math.round(w * D), ch = Math.round(h * D); last = t;
      if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; } g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, w, h); let live = !!bits; if (bits) fall(w, h);
      if (cut) {
        const s = t - cut.t, lim = 0.95; if (s > lim) cut = null; else {
          live = true; const fade = Math.min(1, (lim - s) / 0.25);
          if (s < 0.09) { g.fillStyle = KINDS[cut.k].glow; g.globalAlpha = 0.3 * (1 - s / 0.09); g.fillRect(0, 0, w, h); }
          if (cut.look === "still") { g.globalAlpha = 0.34 * Math.min(1, s / 0.12) * fade; g.fillStyle = "#0b2a3c"; g.fillRect(0, 0, w, h); g.strokeStyle = "#e4f6fb"; for (let i = 0; i < 8; i++) { const u = (s - i * 0.06) / 0.85; if (u <= 0 || u >= 1) continue; const e = 1 - (1 - u) ** 2; g.globalAlpha = (1 - u) * 0.85; g.lineWidth = 0.8 + 2.4 * (1 - u); g.beginPath(); g.ellipse(cut.cx, cut.cy, cut.m * 1.15 * e, cut.m * 0.42 * e, 0, 0, 7); g.stroke(); } }
          if (cut.look === "calm") { g.strokeStyle = "#dff3ff"; for (let i = 0; i < 5; i++) { const u = (s - i * 0.07) / 0.75; if (u <= 0 || u >= 1) continue; g.globalAlpha = (1 - u) * 0.9; g.lineWidth = 1 + 3 * (1 - u); g.beginPath(); g.ellipse(cut.cx, cut.cy, cut.m * 0.62 * u, cut.m * 0.24 * u, 0, 0, 7); g.stroke(); } } // 고요한 물 위의 파문
          g.globalAlpha = fade;
          for (const y of cut.ways) { const z = s - y.wait; if (z <= 0) continue; const head = Math.min(1, z / (KINDS[cut.k].fine ? 0.1 : 0.16)), tail = Math.max(0, (z - 0.32) / 0.6) ** 1.4, N = Math.max(24, Math.min(320, Math.round(y.len / 4))), P = [];
            for (let i = 0; i <= N; i++) { const u = i / N; if (u > head || u < tail) continue; const v = (u - tail) / Math.max(0.01, head - tail); P.push([...y.at(u), u, Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, v))), 0.55) * (0.75 + 0.5 * Math.min(1, z / 0.25))]); }
            aura(g, cut.k, P, y.size, t % 100); }
          const like = KINDS[cut.k].like;
          for (const p of parts) { const a = s - p.at; if (a < 0 || a > p.l) continue; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.97; p.vy = p.vy * 0.97 + (like === 1 ? -170 : like === 0 ? 420 : 0) * dt; g.globalAlpha = (1 - a / p.l) * 0.95; const r = p.r * (1 - (a / p.l) * 0.5);
            if (like === 2) { g.strokeStyle = KINDS[cut.k].bolt?.[1] || "#ffe14d"; g.lineWidth = 1.6; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * 0.05, p.y - p.vy * 0.05); g.stroke(); } else { g.fillStyle = like ? (p.r > 3.4 ? "#ff8a1f" : "#ffd65a") : p.r > 3.4 ? "#eaf7ff" : "#7cc6ff"; g.beginPath(); g.arc(p.x, p.y, r, 0, 7); g.fill(); } }
          g.globalAlpha = 1;
        }
      }
      if (kind >= 0 && !cut && path.length > 1) { // 휘두르는 동안의 칼자국
        const old = t - 0.24; while (path.length > 2 && path[0][2] < old) path.shift(); const Q = []; let px = null; for (const p of path) if (!px || Math.hypot(p[0] - px[0], p[1] - px[1]) > 5) { Q.push(p); px = p; }
        const R = []; for (let i = 0; i < Q.length - 1; i++) { const m = Math.max(1, Math.round(Math.hypot(Q[i + 1][0] - Q[i][0], Q[i + 1][1] - Q[i][1]) / 8)); for (let j = 0; j < m; j++) R.push([Q[i][0] + ((Q[i + 1][0] - Q[i][0]) * j) / m, Q[i][1] + ((Q[i + 1][1] - Q[i][1]) * j) / m]); }
        const P = R.map((p, i) => { const a = R[Math.max(0, i - 2)], b = R[Math.min(R.length - 1, i + 2)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = i / Math.max(1, R.length - 1); return [p[0], p[1], -(b[1] - a[1]) / l, (b[0] - a[0]) / l, (u * R.length) / 40, Math.min(1, u * 1.25) * Math.min(1, (1 - u) * 7 + 0.15)]; });
        aura(g, kind, P, Math.min(w, h) * 0.05, t % 100);
      }
      const hx = w * 0.5, hy = h * 1.12, big = Math.min(w, h) * 1.05;
      if (kind >= 0 && id !== null && slid && path.length) { const p = path[path.length - 1], o = path[Math.max(0, path.length - 5)], ang = Math.atan2(p[1] - hy, p[0] - hx), vx = p[0] - o[0], vy = p[1] - o[1], c = Math.cos(ang) * vy - Math.sin(ang) * vx; if (Math.abs(c) > 2) sword.f = c < 0; live = true; sword(p[0] + Math.cos(ang) * big * 0.06, p[1] + Math.sin(ang) * big * 0.06, ang, big, sword.f, 1); }
      if (exit) { const s = (t - exit.t) / 0.2; if (s > 1) { exit = null; path = []; } else { live = true; const x = exit.x + exit.dx * big * 0.5 * s, y = exit.y + exit.dy * big * 0.5 * s, ang = Math.atan2(y - hy, x - hx); sword(x, y, ang, big, sword.f, 1 - s); } }
      if (demo) { const s = (t - demo.t) / 1.05; if (s > 1) demo = null; else { live = true; const e = 1 - Math.pow(1 - Math.min(1, s / 0.35), 3), len = Math.min(w * 0.92, h * 1.3), x = w / 2 + len / 2 + (1 - e) * w * 0.7; sword(x, h * 0.46, 0, len, false, Math.min(1, s * 6, (1 - s) * 5), Math.max(0, Math.min(1, (s - 0.3) / 0.45))); } }
      if (id !== null) live = true;
      if (live && !document.hidden) run(); else g.clearRect(0, 0, w, h);
    }
    function run() { if (!frame) frame = requestAnimationFrame(tick); }
    return { get cutting() { return !!bits; }, get held() { return kind >= 0; }, drop: () => { if (kind >= 0) hold(-1); open(false); } };
  };
})();
