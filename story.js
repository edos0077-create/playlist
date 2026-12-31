// 곡 공유용 인스타 스토리 이미지 (1080×1920). 스킨마다 그 스킨의 플레이어 모양으로 그린다.
// 위 250px · 아래 340px 은 인스타 화면의 글자·버튼에 가려지므로 비워 둔다.
(() => {
  const W = 1080, H = 1920;
  const PRE = '"Pretendard", "Noto Sans KR", system-ui, sans-serif', GM = '"GmarketSans", ' + PRE, HEL = '"Helvetica Neue", Arial, ' + PRE;
  const SITE = "playlist-6r3.pages.dev";

  const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
  const grad = (c, x0, y0, x1, y1, stops) => { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach(([p, v]) => g.addColorStop(p, v)); return g; };
  const box = (c, x, y, w, h, r, fill, stroke, lw = 2) => { rr(c, x, y, w, h, r); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); } };
  const shadow = (c, color, blur, y, fn) => { c.save(); c.shadowColor = color; c.shadowBlur = blur; c.shadowOffsetY = y; fn(); c.restore(); };
  function pic(c, img, x, y, s, r) { // 정사각형으로 가운데를 잘라 넣는다
    const m = Math.min(img.naturalWidth, img.naturalHeight);
    c.save(); rr(c, x, y, s, s, r); c.clip();
    c.drawImage(img, (img.naturalWidth - m) / 2, (img.naturalHeight - m) / 2, m, m, x, y, s, s);
    c.restore();
  }
  function cut(c, s, w) { if (c.measureText(s).width <= w) return s; let a = [...s]; while (a.length && c.measureText(a.join("") + "…").width > w) a.pop(); return a.join("").trimEnd() + "…"; }
  function wrap(c, s, w) { // 낱말 단위로 나누고, 한 낱말이 너무 길면 글자 단위로
    const out = []; let cur = "";
    for (const word of s.split(/(?<=[\s_,])/)) {
      if (c.measureText((cur + word).trimEnd()).width <= w) { cur += word; continue; }
      if (cur) out.push(cur.trimEnd()); cur = "";
      for (const ch of word) { if (cur && c.measureText(cur + ch).width > w) { out.push(cur); cur = ""; } cur += ch; }
    }
    if (cur.trim()) out.push(cur.trimEnd());
    return out;
  }
  // 최대 lines 줄에 들어갈 때까지 글자를 줄인다. y 는 첫 줄의 위, 돌려주는 값은 마지막 줄의 아래
  function text(c, s, x, y, w, { size, size2 = size, min = size * 0.62, weight = 700, font = PRE, color = "#000", lines = 1, align = "left", lh = 1.28 }) {
    let px = size, ls;
    for (; ; px -= 2) { c.font = `${weight} ${px}px ${font}`; ls = lines > 1 ? wrap(c, s, w) : [s]; if (ls.length > 1 && px > size2) continue; /* 여러 줄이면 size2 이하로 */ if ((ls.length <= lines && ls.every((l) => c.measureText(l).width <= w)) || px - 2 < min) break; }
    if (ls.length > lines) ls = [...ls.slice(0, lines - 1), ls.slice(lines - 1).join(" ")];
    c.fillStyle = color; c.textAlign = align; c.textBaseline = "middle";
    ls.forEach((l, i) => c.fillText(cut(c, l, w), align === "center" ? x + w / 2 : align === "right" ? x + w : x, y + px * lh * (i + 0.5)));
    c.textAlign = "left";
    return y + px * lh * ls.length;
  }
  const at = (c, s, x, y, font, color, align = "left") => { c.font = font; c.fillStyle = color; c.textAlign = align; c.textBaseline = "middle"; c.fillText(s, x, y); c.textAlign = "left"; };
  // 버튼 그림: 가운데 (x,y), 반지름 r
  function icon(c, k, x, y, r, color) {
    c.fillStyle = color; c.beginPath();
    const tri = (dx, d) => { c.moveTo(x + dx - d * r * 0.5, y - r * 0.6); c.lineTo(x + dx + d * r * 0.5, y); c.lineTo(x + dx - d * r * 0.5, y + r * 0.6); c.closePath(); };
    if (k === "play") { c.moveTo(x - r * 0.5, y - r * 0.7); c.lineTo(x + r * 0.75, y); c.lineTo(x - r * 0.5, y + r * 0.7); c.closePath(); }
    if (k === "pause") { c.rect(x - r * 0.55, y - r * 0.65, r * 0.38, r * 1.3); c.rect(x + r * 0.17, y - r * 0.65, r * 0.38, r * 1.3); }
    if (k === "stop") c.rect(x - r * 0.55, y - r * 0.55, r * 1.1, r * 1.1);
    if (k === "next") { tri(-r * 0.45, 1); tri(r * 0.35, 1); c.rect(x + r * 0.85, y - r * 0.6, r * 0.18, r * 1.2); }
    if (k === "prev") { tri(r * 0.45, -1); tri(-r * 0.35, -1); c.rect(x - r * 1.03, y - r * 0.6, r * 0.18, r * 1.2); }
    if (k === "eject") { c.moveTo(x, y - r * 0.8); c.lineTo(x + r * 0.9, y + r * 0.2); c.lineTo(x - r * 0.9, y + r * 0.2); c.closePath(); c.rect(x - r * 0.9, y + r * 0.45, r * 1.8, r * 0.32); }
    if (k === "pp") { c.moveTo(x - r, y - r * 0.6); c.lineTo(x, y); c.lineTo(x - r, y + r * 0.6); c.closePath(); c.rect(x + r * 0.2, y - r * 0.6, r * 0.25, r * 1.2); c.rect(x + r * 0.65, y - r * 0.6, r * 0.25, r * 1.2); }
    c.fill();
  }
  function heart(c, x, y, s, color) {
    c.save(); c.translate(x - s / 2, y - s / 2); c.scale(s / 24, s / 24); c.fillStyle = color;
    c.fill(new Path2D("M12 20.5S3.5 15.6 3.5 9.4A4.7 4.7 0 0 1 12 6.6a4.7 4.7 0 0 1 8.5 2.8c0 6.2-8.5 11.1-8.5 11.1z")); c.restore();
  }
  // 아이팟: 고른 세대의 몸체 그림과 액정 자리 (skins.css 의 [data-pod] 와 같은 값). 액정 안은 높이 474 인 칸에 그린다
  const HEL0 = HEL, PODG = { g1: [340, 568, 262, 24], g2: [340, 568, 262, 24], g3: [340, 578, 262, 26], mini: [340, 622, 256, 30], g4: [340, 572, 262, 26], g5: [340, 568, 296, 24], nano: [300, 620, 254, 22], g6: [340, 568, 296, 24] };
  function podBox({ pod: { g, mono } }) {
    const [pw, ph, lw, lt] = PODG[g] || PODG.g6, s = Math.min(1216 / ph, 720 / pw), x = W / 2 - (pw / 2 + 5) * s, y = 256 + (1216 - ph * s) / 2 - 5 * s;
    return { mono, ink: g === "mini" ? "#1c2a55" : mono ? "#23251f" : "#111", lcd: g === "mini" ? "#bcd3ea" : mono ? "#cdd0c3" : "#fff", x, y, w: (pw + 10) * s, h: (ph + 10) * s, lx: W / 2 - (lw / 2 - 6) * s, ly: y + (lt + 11) * s, lw: (lw - 12) * s, k: (194 * s) / 474, edge: 4 * s };
  }
  function podLcd(c, p, f) {
    c.save(); c.translate(p.lx, p.ly); c.scale(p.k, p.k); f(p.lw / p.k, 474); c.restore();
  }
  let P = 0.38, V = null; // 진행 정도, 영상일 때의 상태 { t, lv: [0~1 × 14], line }. 이미지는 늘 38% 재생한 모습
  const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
  function bar(c, d, x, y, w, h, back, on, color, font, r = h / 2) {
    box(c, x, y, w, h, r, back); box(c, x, y, w * P, h, r, on);
    if (d.dur) { at(c, clock(d.dur * P), x, y + h + 36, font, color); at(c, clock(d.dur), x + w, y + h + 36, font, color, "right"); }
  }
  // 아래 글: 이미지는 이름과 주소, 영상은 윗줄이 가사 (LIVE 에서 그린다)
  const foot = (c, d, color, sub, font = PRE) => {
    if (d.video) { at(c, "Bunny Player · " + SITE, W / 2, 1568, `600 28px ${font}`, sub, "center"); return; }
    at(c, "Bunny Player", W / 2, 1514, `700 36px ${font}`, color, "center"); at(c, SITE, W / 2, 1562, `500 28px ${font}`, sub, "center");
  };
  const lyric = (c, color, font = PRE) => { if (V && V.line) text(c, V.line, 80, 1482, 920, { size: 44, min: 26, font, color, align: "center" }); };
  const beat = (c, x, y, color) => { if (!V) return; c.fillStyle = color; for (let i = 0; i < 5; i++) { const h = 10 + V.lv[i * 2 + 1] * 50; c.fillRect(x + i * 17, y + 28 - h, 11, h); } }; // 소리에 맞춰 움직이는 막대

  const talkDark = () => document.documentElement.dataset.talk === "dark";
  const nine = (c, im, [t, r, b, l], k, x, y, w, h) => { // 테두리는 그대로, 가운데만 늘려 그리는 판
    const X = [0, l, im.width - r, im.width], Y = [0, t, im.height - b, im.height], U = [x, x + l * k, x + w - r * k, x + w], Q = [y, y + t * k, y + h - b * k, y + h];
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) c.drawImage(im, X[i], Y[j], X[i + 1] - X[i], Y[j + 1] - Y[j], U[i] - (i ? 0.5 : 0), Q[j] - (j ? 0.5 : 0), U[i + 1] - U[i] + (i ? 0.5 : 0), Q[j + 1] - Q[j] + (j ? 0.5 : 0));
  };

  const pen = (c, f) => { c.save(); c.lineJoin = "round"; const F = c.fillText; c.fillText = function (...a) { c.strokeStyle = "#0b0838"; c.lineWidth = 12; c.strokeText(...a); F.apply(c, a); }; const r = f(); delete c.fillText; c.restore(); return r; }; // 글씨에 남색 테두리
  const DRAW = {
    basic(c, d) { // 바니 오락실: 오락실 배경 위 전구 간판, 바니가 위에서 내다본다
      const m = d.room; c.fillStyle = "#1d0750"; c.fillRect(0, 0, W, H); if (m) { c.drawImage(m[0], 0, 6, 580, 1012, 0, 0, W, H); nine(c, m[1], [100, 102, 100, 102], 0.86, 110, 372, 860, 1096); c.drawImage(m[2], 380, 134, 320, 259); }
      else box(c, 110, 372, 860, 1096, 64, "#ff0000");
      box(c, 187, 434, 706, 706, 40, "#0b0838"); pic(c, d.img, 195, 442, 690, 34);
      const y = pen(c, () => text(c, d.title, 180, 1172, 720, { size: 56, size2: 46, font: GM, color: "#fff", lines: 2, lh: 1.2 }));
      if (d.producer) text(c, "Producer. " + d.producer, 180, y + 4, 720, { size: 32, weight: 700, color: "#ffe100" });
      pen(c, () => foot(c, d, "#ffe100", "#fff", GM));
    },
    "tube-dark"(c, d) {
      c.fillStyle = "#0f0f0f"; c.fillRect(0, 0, W, H);
      c.save(); c.filter = "blur(90px)"; c.globalAlpha = 0.45; c.drawImage(d.img, -100, 120, W + 200, 1100); c.restore();
      c.fillStyle = grad(c, 0, 200, 0, 1250, [[0, "rgba(15,15,15,.25)"], [1, "#0f0f0f"]]); c.fillRect(0, 0, W, 1260); c.fillStyle = "#0f0f0f"; c.fillRect(0, 1255, W, H);
      if (d.logo) c.drawImage(d.logo, 130, 262, 287, 64);
      shadow(c, "rgba(0,0,0,.6)", 60, 20, () => box(c, 130, 370, 820, 820, 28, "#181818")); pic(c, d.img, 130, 370, 820, 28);
      const y = text(c, d.title, 130, 1212, 820, { size: 56, font: '"Roboto", ' + PRE, color: "#f1f1f1", lines: 2, lh: 1.2 });
      if (d.producer) text(c, "Producer. " + d.producer, 130, y + 2, 820, { size: 34, weight: 500, color: "#aaa" });
      foot(c, d, "#f1f1f1", "#aaa");
    },
    "chart-talk"(c, d) { // 대화방: 위에 이름, 프로듀서가 보낸 음악 카드, 내 답장. 영상에서는 가사가 말풍선으로 온다
      const D = talkDark(), ink = D ? "#f2f2f2" : "#191919", sub = D ? "#9a9a9a" : "#5a6a74", you = D ? "#2d2d2f" : "#fff", nm = d.producer || "바니플레이어";
      c.fillStyle = D ? "#121212" : "#abc1d1"; c.fillRect(0, 0, W, H);
      if (d.logo) c.drawImage(d.logo, 80, 258, 72, 72); at(c, "카카오톡", 170, 295, `700 42px ${PRE}`, ink); at(c, "지금 듣는 곡", 1000, 295, `500 30px ${PRE}`, sub, "right");
      pic(c, d.img, 80, 372, 108, 44); at(c, cut(c, nm, 600), 212, 392, `500 32px ${PRE}`, ink);
      box(c, 212, 424, 640, 820, 36, you); c.save(); rr(c, 212, 424, 640, 820, 36); c.clip(); pic(c, d.img, 212, 424, 640, 0); c.restore();
      text(c, d.title, 246, 1082, 572, { size: 44, min: 28, color: ink, lines: 2, lh: 1.2 }); if (d.producer) at(c, "Producer. " + d.producer, 246, 1212, `500 28px ${PRE}`, D ? "#9a9a9a" : "#8b8b8b");
      c.fillStyle = "#fee500"; c.beginPath(); c.arc(778, 990, 54, 0, 7); c.fill(); icon(c, "pause", 778, 990, 26, "#191919");
      if (!d.video) { c.font = `500 34px ${PRE}`; const s = "이 노래 같이 들어요", w = c.measureText(s).width + 118; rr(c, 1000 - w, 1330, w, 92, 34); c.fillStyle = "#fee500"; c.fill(); at(c, s, 1000 - w + 32, 1377, `500 34px ${PRE}`, "#191919"); if (d.face) c.drawImage(d.face, 1000 - 76, 1352, 48, 48); }
      foot(c, d, ink, sub);
    },
    "chart-light"(c, d) {
      c.fillStyle = "#f4f5f7"; c.fillRect(0, 0, W, H);
      if (d.logo) { c.drawImage(d.logo, 100, 256, 210, 62); at(c, "차트", 326, 294, `800 50px ${PRE}`, "#1d1d1f"); } at(c, "지금 듣는 곡", 980, 298, `700 32px ${PRE}`, "#00b434", "right"); c.fillStyle = "#00cd3c"; c.fillRect(100, 336, 880, 7);
      shadow(c, "rgba(20,30,40,.12)", 50, 14, () => box(c, 100, 384, 880, 1070, 36, "#fff"));
      pic(c, d.img, 180, 424, 720, 18);
      const y = text(c, d.title, 150, 1162, 780, { size: 54, color: "#1d1d1f", lines: 2, align: "center", lh: 1.2 });
      if (d.producer) text(c, "Producer. " + d.producer, 150, y + 2, 780, { size: 32, weight: 500, color: "#8a8f98", align: "center" });
      heart(c, 176, 1404, 48, "#00cd3c"); icon(c, "prev", 400, 1404, 24, "#1d1d1f"); c.fillStyle = "#00cd3c"; c.beginPath(); c.arc(540, 1404, 38, 0, 7); c.fill(); icon(c, "pause", 540, 1404, 22, "#fff"); icon(c, "next", 680, 1404, 24, "#1d1d1f");
      if (d.dur) at(c, clock(d.dur), 930, 1404, `600 28px ${PRE}`, "#8a8f98", "right");
      foot(c, d, "#1d1d1f", "#8a8f98");
    },
    "amp-classic"(c, d) {
      const a = d.amp, AF = "Arial, " + PRE;
      if (a?.photo) { // 스타 포토: 기본 그림만 쓴다 (직접 넣은 사진은 그 기기 밖으로 나가지 않게)
        c.fillStyle = "#efedf2"; c.fillRect(0, 0, W, H); c.fillStyle = "#a59c86"; c.fillRect(98, 268, 884, 1204); pic(c, a.photo, 100, 270, 880, 0); c.fillStyle = "#fff"; c.fillRect(100, 1150, 880, 320); c.fillStyle = grad(c, 0, 860, 0, 1152, [[0, "rgba(255,255,255,0)"], [1, "#fff"]]); c.fillRect(100, 860, 880, 292);
        at(c, "STAR PHOTO", W / 2, 306, `500 24px ${AF}`, "#fff", "center");
        const y = text(c, d.title, 140, 1130, 800, { size: 66, size2: 52, font: GM, color: "#6a624e", lines: 2, lh: 1.15 }); if (d.producer) text(c, "Producer. " + d.producer, 140, y + 2, 800, { size: 30, weight: 500, font: AF, color: "#8a8069" });
        ["prev", "play", "pause", "stop", "next"].forEach((k, i) => { c.strokeStyle = "#a59c86"; c.lineWidth = 2; c.strokeRect(140 + i * 92, 1396, 78, 52); icon(c, k, 179 + i * 92, 1422, 16, "#6a624e"); });
        foot(c, d, "#6a624e", "#8a8069", AF); return;
      }
      if (a?.main) { // 클래식·아쿠아·미디어 플레이어: 실제 창 그림을 그대로 쓴다
        const wmp = a.n === "win", k = 900 / (wmp ? 398 : 275), X = 90, Y = wmp ? 330 : 1090, half = (im, x, y, w, h) => c.drawImage(im, 0, 0, im.width, im.height / a.rows, X + x * k, Y + y * k, w * k, h * k), F = wmp ? "Tahoma, " + PRE : "Arial, " + PRE;
        c.fillStyle = a.v.desk; c.fillRect(0, 0, W, H);
        if (!wmp) { nine(c, a.win, a.n === "aqua" ? [72, 100, 40, 60] : [72, 140, 40, 80], k / 4, 90, 262, 900, 812); at(c, "MY PLAYLIST", W / 2, 262 + 7.6 * k, `700 28px ${F}`, a.n === "aqua" ? "#68686e" : "#c8c8d8", "center"); box(c, 189, 326, 702, 702, 0, "#000"); pic(c, d.img, 192, 329, 696, 0); }
        c.drawImage(a.main, X, Y, 900, wmp ? 448 * k : 116 * k);
        if (wmp) { pic(c, d.img, X + 98 * k, Y + 68 * k, 202 * k, 0); [["play", 6], ["pause", 32], ["stop", 58], ["prev", 90], ["next", 116]].forEach(([n, x]) => half(a[n], x, 296, 26, 26)); ["쇼:", "클립:", "만든 이:"].forEach((t, n) => at(c, t, X + 14 * k, Y + [359, 381, 398][n] * k, `400 25px ${F}`, "#fff", "left")); at(c, "BUNNY PLAY LIST", X + 80 * k, Y + 359 * k, `400 25px ${F}`, "#fff", "left"); text(c, d.title, X + 80 * k, Y + 374 * k, 300 * k, { size: 27, min: 18, font: F, weight: 700, color: "#fff", lines: 1, lh: 1.1 }); if (d.producer) at(c, d.producer, X + 80 * k, Y + 398 * k, `400 25px ${F}`, "#fff", "left"); at(c, "재생 중", X + 14 * k, Y + 426 * k, `400 25px ${F}`, "#fff", "left"); foot(c, d, "#fff", "#fff", F); return; }
        const g = a.n === "aqua" ? "#1c1e24" : "#00e000", b = a.n === "aqua" ? [19, 88] : [18, 88]; [["prev", 16], ["play", 39], ["pause", 62], ["stop", 85], ["next", 108]].forEach(([n, x]) => half(a[n], x, b[1], 23, b[0]));
        text(c, d.title, X + 112 * k, Y + 24.5 * k, 150 * k, { size: 34, min: 20, font: F, weight: a.n === "aqua" ? 700 : 400, color: g, lines: 1, lh: 1.1 });
        foot(c, d, a.v.text, a.v.text, F); return;
      }
      if (a?.plate) {
        c.fillStyle = a.v.desk; c.fillRect(0, 0, W, H);
        const win = (x, y, w, h, name) => { shadow(c, "rgba(0,0,0,.4)", 26, 10, () => box(c, x + 10, y + 10, w - 20, h - 20, 24, a.v.desk)); nine(c, a.plate, a.sl, 1.2, x, y, w, h); at(c, name, W / 2, y + a.top * 1.2, `700 27px ${AF}`, a.v.gold, "center"); };
        win(90, 262, 900, 800, "MY PLAYLIST"); box(c, 193, 343, 694, 694, 10, "#000"); pic(c, d.img, 196, 346, 688, 8);
        win(90, 1072, 900, 404, "WINAMP"); nine(c, a.lcd, [a.ls, a.ls, a.ls, a.ls], 1.2, 130, 1156, 294, 176); nine(c, a.lcd, [a.ls, a.ls, a.ls, a.ls], 1.2, 434, 1156, 516, 176);
        icon(c, "play", 480, 1194, 17, a.v.lcd); const y = text(c, d.title, 462, 1218, 460, { size: 36, min: 24, font: AF, color: a.v.lcd, lines: 2, lh: 1.12 }); if (d.producer) text(c, "Producer. " + d.producer, 462, Math.max(y, 1284), 460, { size: 24, weight: 700, font: AF, color: a.v["lcd-dim"] });
        ["prev", "play", "pause", "stop", "next"].forEach((k, i) => { c.drawImage(a.btn, 134 + i * 92, 1384, 86, 58); icon(c, k, 177 + i * 92, 1413, 14, a.v.key); }); c.drawImage(a.btn, 716, 1384, 230, 58); at(c, "SHUFFLE", 831, 1414, `700 25px ${AF}`, a.v.key, "center");
        if (a.char) c.drawImage(a.char, 760, 830, 230, 230 * a.char.height / a.char.width);
        foot(c, d, a.v.text, a.v.text, AF); return;
      }
      c.fillStyle = "#1e1e2a"; c.fillRect(0, 0, W, H);
      const win = (x, y, w, h, name) => {
        c.fillStyle = "#000"; c.fillRect(x - 3, y - 3, w + 6, h + 6); c.fillStyle = "#2c2c3c"; c.fillRect(x, y, w, h); c.fillStyle = "#4a4a62"; c.fillRect(x, y, w, 4); c.fillRect(x, y, 4, h); c.fillStyle = "#15151e"; c.fillRect(x, y + h - 4, w, 4); c.fillRect(x + w - 4, y, 4, h);
        c.fillStyle = "#b8a04a"; for (let i = 0; i < 5; i++) c.fillRect(x + 18, y + 16 + i * 7, w - 36, 3);
        c.font = "700 28px Arial, sans-serif"; const tw = c.measureText(name).width + 48; c.fillStyle = "#2c2c3c"; c.fillRect(x + (w - tw) / 2, y + 10, tw, 44); at(c, name, x + w / 2, y + 32, "700 28px Arial, sans-serif", "#b8a04a", "center");
      };
      const lcd = (x, y, w, h) => { c.fillStyle = "#4a4a62"; c.fillRect(x - 3, y - 3, w + 6, h + 6); c.fillStyle = "#000"; c.fillRect(x, y, w, h); };
      win(100, 270, 880, 800, "BUNNY PLAYLIST"); lcd(190, 340, 700, 700); pic(c, d.img, 190, 340, 700, 0);
      win(100, 1084, 880, 384, "WINAMP");
      lcd(124, 1150, 300, 194); // 주파수 막대
      lcd(440, 1150, 516, 194);
      c.shadowColor = "rgba(0,224,0,.7)"; c.shadowBlur = 14; icon(c, "play", 474, 1186, 20, "#00e000"); c.shadowBlur = 0;
      const y = text(c, d.title, 456, 1218, 484, { size: 40, min: 26, font: "Arial, " + PRE, color: "#00e000", lines: 2, lh: 1.15 });
      if (d.producer) text(c, "Producer. " + d.producer, 456, Math.max(y, 1290), 484, { size: 26, weight: 400, font: "Arial, " + PRE, color: "#00b400" });
      c.fillStyle = "#000"; c.fillRect(124, 1360, 832, 20);
      ["prev", "play", "pause", "stop", "next"].forEach((k, i) => { btn(c, 124 + i * 88, 1398, 80, 52); icon(c, k, 164 + i * 88, 1424, 17, "#111"); });
      btn(c, 726, 1398, 230, 52); at(c, "SHUFFLE", 841, 1425, "700 28px Arial, sans-serif", "#111", "center");
      foot(c, d, "#00e000", "#c9c9d8", "Arial, " + PRE);
    },
    "wave-silver"(c, d) {
      c.fillStyle = grad(c, 0, 0, 0, H, [[0, "#f4f6f9"], [1, "#cfd5de"]]); c.fillRect(0, 0, W, H);
      const F = '"Pretendard", Gulim, sans-serif';
      if (d.wav) { // 실사 금속 몸체: 위·가운데·아래 세 조각
        const [top, mid, bot] = d.wav, X = 90, Y = 262, w = 900, h = 1206, a = w * top.height / top.width, b = w * bot.height / bot.width;
        shadow(c, "rgba(0,0,0,.35)", 40, 14, () => box(c, X + 4, Y + 4, w - 8, h - 8, 80, "#8d8f92")); c.drawImage(mid, 0, 40, mid.width, 300, X, Y + a - 1, w, h - a - b + 2); c.drawImage(top, X, Y, w, a); c.drawImage(bot, X, Y + h - b, w, b);
      }
      shadow(c, "rgba(0,0,0,.5)", 30, 8, () => box(c, 230, 414, 620, 620, 12, "#fff")); pic(c, d.img, 238, 422, 604, 8);
      ["prev", "stop", "pp", "next"].forEach((k, i) => { const x = 170 + i * 86; if (d.wav) c.drawImage(d.wav[3], x - 38, 1361, 76, 76); icon(c, k, x, 1399, 17, "#fff"); });
      foot(c, d, "#1c2a44", "#546576", F);
    },
    "chart-pod"(c, d) {
      c.fillStyle = grad(c, 0, 0, W, 0, [[0, "#d9dadd"], [0.5, "#fbfbfc"], [1, "#dcdde0"]]); c.fillRect(0, 0, W, H);
      const p = podBox(d), { x, y, w, h, mono, ink, lcd } = p;
      shadow(c, "rgba(0,0,0,.35)", 50, 24, () => c.drawImage(d.pod.img, x, y, w, h));
      podLcd(c, p, (iw, ih) => {
        const HEL = mono ? "Dot11" : HEL0, wt = mono ? 400 : 700; mono ? box(c, -9, -9, iw + 18, ih + 18, 10, lcd) : box(c, 0, 0, iw, ih, 4, lcd);
        if (!mono) { c.fillStyle = grad(c, 0, 0, 0, 54, [[0, "#fdfdfe"], [1, "#cfd3da"]]); c.fillRect(0, 0, iw, 54); } c.fillStyle = mono ? ink : "#9a9ea6"; c.fillRect(0, 54, iw, mono ? 4 : 2);
        icon(c, "play", 28, 28, 14, mono ? ink : "#1f6fd8"); at(c, "Now Playing", iw / 2, 29, `${wt} 28px ${HEL}`, ink, "center"); box(c, iw - 62, 17, 44, 22, 4, null, mono ? ink : "#333", 3); c.fillStyle = mono ? ink : grad(c, 0, 20, 0, 38, [[0, "#9be37a"], [1, "#3fae2a"]]); c.fillRect(iw - 58, 21, 28, 14); c.fillStyle = mono ? ink : "#333"; c.fillRect(iw - 17, 24, 4, 8);
        if (mono) { at(c, "MY PLAYLIST", iw / 2, 98, `400 24px ${HEL}`, ink, "center"); heart(c, iw - 44, 98, 36, ink); const ty = text(c, d.title, 24, 136, iw - 48, { size: 44, min: 28, weight: 400, font: HEL, color: ink, lines: 2, lh: 1.3, align: "center" }); if (d.producer) text(c, "Producer. " + d.producer, 24, ty + 14, iw - 48, { size: 28, min: 20, weight: 400, font: HEL, color: ink, align: "center" }); return; }
        const cs = 246, cx = 20, cy = 80; pic(c, d.img, cx, cy, cs, 0);
        c.save(); c.beginPath(); c.rect(cx, cy + cs, cs, 44); c.clip(); c.translate(0, 2 * (cy + cs) + 3); c.scale(1, -1); c.globalAlpha = 0.3; pic(c, d.img, cx, cy, cs, 0); c.restore(); c.fillStyle = grad(c, 0, cy + cs + 2, 0, cy + cs + 44, [[0, "rgba(255,255,255,.1)"], [1, "#fff"]]); c.fillRect(cx, cy + cs + 1, cs, 43);
        const tx = cx + cs + 26, tw = iw - tx - 18; at(c, "MY PLAYLIST", tx, cy + 18, `400 23px ${HEL}`, "#555"); heart(c, iw - 36, cy + 18, 40, "#e8344e");
        const ty = text(c, d.title, tx, cy + 48, tw, { size: 36, min: 25, font: HEL, color: "#111", lines: 3, lh: 1.22 });
        if (d.producer) text(c, "Producer. " + d.producer, tx, ty + 6, tw, { size: 25, min: 19, weight: 400, font: HEL, color: "#222" });
      });
      foot(c, d, "#1d1d1f", "#777a80", HEL);
    },
  };

  // 레트로 카세트: 본체 그림(360×292)을 가로 960 으로. U = 그 그림의 1
  const U = 960 / 360, BX = 60, BY = 262;
  const inTape = (c, f) => { const t = 1.24 * U; c.save(); c.translate(BX + 118 * U, BY + 145.5 * U); c.scale(t, t); f(); c.restore(); };
  function reels(c, d, dur) { // 데크에 꽂힌 테이프: 앨범 그림 → 감긴 테이프와 바퀴 → 케이스
    if (!d.box) return;
    const [w, a] = window.tapeShell[window.tapeKind(d.title)], q = window.tapeReel(P, dur), { tape, pack, hub } = d.box, y = w[1] + w[3] / 2;
    inTape(c, () => {
      const n = Math.min(d.img.naturalWidth, d.img.naturalHeight), h = (n * a[3]) / a[2]; c.drawImage(d.img, (d.img.naturalWidth - n) / 2, (d.img.naturalHeight - h) * 0.32, n, h, a[0] - 0.4, a[1] - 0.4, a[2] + 0.8, a[3] + 0.8);
      c.save(); rr(c, w[0] - 0.4, w[1] - 0.4, w[2] + 0.8, w[3] + 0.8, 3.6); c.clip(); c.fillStyle = "#171514"; c.fillRect(w[0] - 1, w[1] - 1, w[2] + 2, w[3] + 2);
      [[window.tapeHx[0], q.al, q.l], [window.tapeHx[1], q.ar, q.r]].forEach(([x, th, r]) => { c.save(); c.translate(x, y); c.rotate(th); c.drawImage(pack, -r, -r, r * 2, r * 2); c.fillStyle = "#0b0b0c"; c.beginPath(); c.arc(0, 0, 3.9, 0, 7); c.fill(); c.drawImage(hub, -7.8, -7.8, 15.6, 15.6); c.restore(); });
      c.restore(); c.drawImage(tape, 0, 0, 100, 64);
    });
  }
  function boombox(c, d) {
    c.fillStyle = grad(c, 0, 0, 0, H, [[0, "#f7f5f1"], [0.5, "#e6e1d8"], [1, "#d3ccbf"]]); c.fillRect(0, 0, W, H);
    if (d.box) shadow(c, "rgba(40,30,20,.45)", 46, 26, () => c.drawImage(d.box.body, BX, BY, 960, 292 * U));
    if (d.box) {
      ["prev", "pause", "stop", "next", "eject"].forEach((k, i) => { const im = d.box.keys, w = (im.naturalWidth * 30) / 62.5, x = BX + (100 + i * 32.5) * U; c.drawImage(im, k === "pause" ? im.naturalWidth - w : 0, 0, w, im.naturalHeight, x, BY + 40 * U, 30 * U, 15 * U); icon(c, k, x + 15 * U, BY + 48.2 * U, 11, "#f6f4ee"); });
      [[17, 12], [295, 4]].forEach(([x, k]) => { const im = d.box.knob, w = im.naturalWidth / 13; c.drawImage(im, w * k, 0, w, im.naturalHeight, BX + x * U, BY + 40 * U, 48 * U, 21 * U); });
    }
    // 케이스 속지
    shadow(c, "rgba(40,30,20,.3)", 30, 12, () => box(c, 90, 1082, 900, 356, 14, "#fdfbf5")); c.save(); rr(c, 90, 1082, 900, 356, 14); c.clip(); c.fillStyle = "#c01a23"; c.fillRect(90, 1082, 26, 356); c.fillStyle = "rgba(31,95,174,.16)"; for (let y = 1142; y < 1438; y += 58) c.fillRect(116, y, 874, 2); c.restore();
    pic(c, d.img, 146, 1112, 296, 8);
    const y = text(c, d.title, 474, 1128, 480, { size: 56, size2: 50, min: 30, color: "#1c1a19", lines: 3, lh: 1.2 });
    if (d.producer) text(c, "Producer. " + d.producer, 474, Math.min(y + 10, 1370), 480, { size: 32, weight: 600, color: "#c01a23" });
  }
  let dotLast = {};
  function boomboxLive(c, d) {
    const ux = (v) => BX + v * U, uy = (v) => BY + v * U, T = V ? V.t : 0, lv = V ? V.lv : null;
    if (d.box) [55, 305].forEach((x) => { const r = 43 * U * (lv ? 0.985 + Math.max(0, lv[1] - 0.35) * 0.17 : 1); c.drawImage(d.box.cone, ux(x) - r, uy(212) - r, r * 2, r * 2); c.drawImage(d.box.net, ux(x - 45), uy(167), 90 * U, 90 * U); });
    if (d.box) c.drawImage(d.box.dial, ux(66.5), uy(70.5), 227 * U, 49.6 * U);
    const vb = [0.75, 0.95, 0.85, 0.6, 0.8, 0.5, 0.65, 0.4, 0.55, 0.3, 0.42, 0.25]; // 아래 표시창의 음역 막대
    for (let b = 0; b < 12; b++) for (let k = 0; k < 9; k++) { c.fillStyle = k > 7 ? "#ff3b30" : k > 5 ? "#ffc02e" : "#38e07b"; c.globalAlpha = (lv ? lv[b + 1] : vb[b]) * 9 > k + 0.4 ? 1 : 0.1; c.fillRect(ux(113.5 + b * 11.1 + 0.8), uy(274.6 - k * 2.05), 9.4 * U, 1.45 * U); } c.globalAlpha = 1;
    { // 도트 전광판. 긴 줄은 시간에 맞춰 옆으로 흐른다
      const s = (V && V.line) || (d.producer ? `${d.title} · ${d.producer}` : d.title), p = (14.8 * U) / 14, cols = Math.floor((216 * U) / p);
      if (dotLast.s !== s) dotLast = { s, t: T, im: window.dotStrip(s, p) };
      const over = dotLast.im.cols - cols, k = over > 0 ? Math.min(over, Math.max(0, Math.floor((T - dotLast.t - 0.8) * 45))) : Math.floor(over / 2);
      c.save(); c.beginPath(); c.rect(ux(72), uy(105), 216 * U, 14.8 * U); c.clip(); c.drawImage(dotLast.im, ux(72) - k * p, uy(105) + 0.25 * p); c.restore();
    }
    reels(c, d, d.dur);
    // 연기색 유리
    c.save(); rr(c, ux(116), uy(144.5), 128 * U, 81 * U, 6); c.clip(); c.fillStyle = "rgba(9,9,12,.34)"; c.fillRect(ux(116), uy(144.5), 128 * U, 81 * U); c.fillStyle = grad(c, ux(116), uy(144.5), ux(230), uy(200), [[0, "rgba(255,255,255,.2)"], [0.34, "rgba(255,255,255,.07)"], [0.345, "rgba(255,255,255,0)"], [0.43, "rgba(255,255,255,0)"], [0.435, "rgba(255,255,255,.08)"], [0.54, "rgba(255,255,255,.03)"], [0.545, "rgba(255,255,255,0)"]]); c.fillRect(ux(116), uy(144.5), 128 * U, 81 * U); c.restore();
    if (d.dur) { const f = `700 ${5.2 * U}px Arial, sans-serif`; at(c, clock(d.dur * P), ux(115), uy(250.2), f, "#c9ced6"); at(c, clock(d.dur), ux(245), uy(250.2), f, "#c9ced6", "right"); }
    const nx = ux(66.5 + 223 * P); shadow(c, "rgba(0,0,0,.6)", 8, 2, () => { c.fillStyle = grad(c, nx, 0, nx + 4 * U, 0, [[0, "#6d7075"], [0.3, "#fff"], [0.48, "#d9dadd"], [0.62, "#fff"], [1, "#75787d"]]); c.fillRect(nx, uy(70.5), 4 * U, 34.1 * U); });
    // 주파수 창 유리
    c.save(); rr(c, ux(66.5), uy(70.5), 227 * U, 49.6 * U, 2 * U); c.clip(); c.fillStyle = grad(c, 0, uy(70.5), 0, uy(84), [[0, "rgba(255,255,255,.17)"], [1, "rgba(255,255,255,.03)"]]); c.fillRect(ux(66.5), uy(70.5), 227 * U, 13.5 * U);
    [[92, 34, 0.09], [142, 11, 0.05]].forEach(([x, w, a]) => { c.fillStyle = `rgba(255,255,255,${a})`; c.beginPath(); c.moveTo(ux(x), uy(70.5)); c.lineTo(ux(x + w), uy(70.5)); c.lineTo(ux(x + w - 20), uy(120.1)); c.lineTo(ux(x - 20), uy(120.1)); c.fill(); }); c.restore();
  }
  DRAW["chart-tape"] = (c, d) => { boombox(c, d); foot(c, d, "#1c1a19", "#655f57"); };

  // 심야 드라이브: 실내 그림(941×1672)이 세로 화면과 비율이 같아 그대로 꽉 채운다
  DRAW["chart-drive"] = (c) => { c.fillStyle = "#050406"; c.fillRect(0, 0, W, H); };

  DRAW["chart-castle"] = DRAW["chart-drive"];

  const btn = (c, x, yy, w, h) => { c.fillStyle = "#000"; c.fillRect(x - 2, yy - 2, w + 4, h + 4); c.fillStyle = "#bdbdc8"; c.fillRect(x, yy, w, h); c.fillStyle = "#e6e6ee"; c.fillRect(x, yy, w, 4); c.fillRect(x, yy, 4, h); c.fillStyle = "#6c6c7c"; c.fillRect(x, yy + h - 4, w, 4); c.fillRect(x + w - 4, yy, 4, h); };
  // 매 순간 바뀌는 부분: 재생바·시간·주파수·물결·가사
  const LIVE = {
    basic(c, d) {
      bar(c, d, 180, 1338, 720, 14, "#8f0010", "#ffe100", "#fff", `700 28px ${PRE}`); if (d.room) c.drawImage(d.room[3], 180 + 720 * P - 30, 1316, 60, 58);
      beat(c, 872, 296, "#ffe100"); pen(c, () => lyric(c, "#fff", GM));
    },
    "tube-dark"(c, d) {
      box(c, 130, 1410, 820, 8, 4, "rgba(255,255,255,.22)"); box(c, 130, 1410, 820 * P, 8, 4, "#ff0033"); c.fillStyle = "#ff0033"; c.beginPath(); c.arc(130 + 820 * P, 1414, 15, 0, 7); c.fill();
      if (d.dur) { at(c, clock(d.dur * P), 130, 1448, `500 26px ${PRE}`, "#aaa"); at(c, clock(d.dur), 950, 1448, `500 26px ${PRE}`, "#aaa", "right"); }
      beat(c, 868, 296, "#ff0033"); lyric(c, "#f1f1f1");
    },
    "chart-talk"(c, d) {
      const D = talkDark(), sub = D ? "#9a9a9a" : "#4c5c66"; box(c, 212, 1262, 640, 8, 4, D ? "#3a3a3a" : "rgba(255,255,255,.5)"); box(c, 212, 1262, Math.max(8, 640 * P), 8, 4, "#fee500");
      if (d.dur) { at(c, clock(d.dur * P), 212, 1294, `500 25px ${PRE}`, sub); at(c, clock(d.dur), 852, 1294, `500 25px ${PRE}`, sub, "right"); }
      if (V && V.line) { pic(c, d.img, 80, 1340, 108, 44); c.font = `500 40px ${PRE}`; const ls = wrap(c, V.line, 700).slice(0, 2), w = Math.max(...ls.map((l) => c.measureText(l).width)) + 72; box(c, 212, 1340, w, 40 + ls.length * 54, 36, D ? "#2d2d2f" : "#fff"); ls.forEach((l, i) => at(c, l, 248, 1388 + i * 54, `500 40px ${PRE}`, D ? "#f2f2f2" : "#191919")); }
    },
    "chart-light"(c, d) {
      box(c, 150, 1346, 780, 8, 4, "#e1e4e8"); box(c, 150, 1346, 780 * P, 8, 4, "#00cd3c");
      beat(c, 700, 296, "#00cd3c"); lyric(c, "#1d1d1f");
    },
    "amp-classic"(c, d) {
      const a = d.amp;
      if (a?.photo) {
        const F = "Arial, " + PRE; c.fillStyle = "#cfc8b8"; c.fillRect(140, 1356, 800, 3); c.fillStyle = "#b0243a"; c.fillRect(140, 1355, 800 * P, 5); c.fillStyle = "#fff"; c.strokeStyle = "#7d745c"; c.lineWidth = 2; c.fillRect(140 + 780 * P, 1342, 20, 30); c.strokeRect(140 + 780 * P, 1342, 20, 30);
        if (d.dur) at(c, `${clock(d.dur * P)} / ${clock(d.dur)}`, 940, 1422, `400 28px ${F}`, "#6a624e", "right"); beat(c, 130, 380, "#fff"); lyric(c, "#6a624e", F); return;
      }
      if (a?.main) {
        const wmp = a.n === "win", k = 900 / (wmp ? 398 : 275), X = 90, Y = wmp ? 330 : 1090, q = V ? V.lv : [0.6, 0.8, 0.7, 0.9, 0.7, 0.55, 0.8, 0.5, 0.65, 0.4, 0.55, 0.35, 0.4, 0.25], F = wmp ? "Tahoma, " + PRE : "Arial, " + PRE;
        if (wmp) { for (let i = 0; i < 14; i++) { const w = 387 / 14, h = q[i] * 150; c.fillStyle = grad(c, 0, Y + 270 * k, 0, Y + 110 * k, [[0, "rgba(10,138,42,.85)"], [0.6, "rgba(48,224,80,.85)"], [1, "rgba(240,224,32,.9)"]]); c.fillRect(X + (6 + i * w + 1.5) * k, Y + (270 - h) * k, (w - 3) * k, h * k); } c.drawImage(a.pos, X + (6 + 367 * P) * k, Y + 275 * k, 15 * k, 13 * k); if (d.dur) at(c, `${clock(d.dur * P)} / ${clock(d.dur)}`, X + 384 * k, Y + 426 * k, `400 25px ${F}`, "#fff", "right"); lyric(c, "#fff", F); return; }
        const aqua = a.n === "aqua"; q.forEach((v, i) => { for (let n = 0; n < Math.round(v * 14); n++) { c.fillStyle = aqua ? `hsl(214 92% ${66 - n * 2}%)` : n > 10 ? "#d83c0c" : n > 6 ? "#d8c828" : "#30ac14"; c.fillRect(X + (24.5 + i * 5.4) * k, Y + (58.5 - n) * k, 4.4 * k, k * 0.85); } });
        if (d.dur) at(c, clock(d.dur * P), X + 97 * k, Y + 33 * k, '700 40px "DSEG7", "Courier New", monospace', aqua ? "#1c1e24" : "#00e000", "right"); aqua ? c.drawImage(a.pos, X + (17 + 237 * P) * k, Y + 72 * k, 10 * k, 10 * k) : c.drawImage(a.pos, X + (17 + 218 * P) * k, Y + 72 * k, 29 * k, 10 * k);
        lyric(c, a.v.text, F); return;
      }
      if (a?.plate) {
        const q = V ? V.lv.map((v) => Math.round(v * 12)) : [8, 10, 9, 12, 9, 7, 10, 6, 8, 5, 7, 4, 5, 3]; q.forEach((n, i) => { for (let k = 0; k < Math.max(1, n); k++) { c.fillStyle = k >= n ? a.v.off : k > 9 ? a.v.hi : k > 6 ? a.v.md : a.v.lo; c.fillRect(151 + i * 18.2, 1308 - k * 10.5, 14, 8); } });
        if (d.dur) { c.shadowColor = a.v.glow; c.shadowBlur = 12; at(c, clock(d.dur * P), 924, 1194, '700 36px "DSEG7", "Courier New", monospace', a.v.lcd, "right"); c.shadowBlur = 0; }
        box(c, 134, 1348, 812, 20, 10, "rgba(0,0,0,.75)"); box(c, 136, 1350, 808, 16, 8, a.v.gr); const x = Math.max(16, 808 * P); c.save(); rr(c, 136, 1350, x, 16, 8); c.clip(); c.drawImage(a.lit, 136, 1350, 808, 16); c.restore(); c.drawImage(a.grip, 134 + 716 * P, 1339, 96, 38);
        lyric(c, a.v.text, "Arial, " + PRE); return;
      }
      const lv = V ? V.lv.map((v) => Math.round(v * 14)) : [9, 12, 10, 14, 11, 8, 12, 7, 9, 6, 8, 5, 6, 4]; lv.forEach((n, i) => { for (let k = 0; k < n; k++) { c.fillStyle = k > 11 ? "#e83a1a" : k > 7 ? "#e0c020" : "#00c000"; c.fillRect(134 + i * 20.4, 1330 - k * 12, 16, 9); } });
      c.shadowColor = "rgba(0,224,0,.7)"; c.shadowBlur = 14; if (d.dur) at(c, clock(d.dur * P), 936, 1186, '700 44px "DSEG7", "Courier New", monospace', "#00e000", "right"); c.shadowBlur = 0;
      c.fillStyle = "#3a6a1a"; c.fillRect(126, 1362, 828 * P, 16); btn(c, 124 + 772 * P, 1354, 60, 32);
      lyric(c, "#00e000", "Arial, " + PRE);
    },
    "wave-silver"(c, d) {
      const F = '"Pretendard", Gulim, sans-serif', T = V ? V.t : 0, amp = V ? 0.5 + (V.lv[1] + V.lv[3]) * 0.9 : 1;
      c.save(); rr(c, 134, 398, 812, 930, 8); c.clip();
      [["#1b2bd0", 1130, 34, 0], ["#1257ff", 1176, 28, 1.7], ["#1fd2ff", 1228, 22, 3.1]].forEach(([k, y0, a, ph]) => { c.fillStyle = k; c.globalAlpha = 0.75; c.beginPath(); c.moveTo(124, 1330); for (let x = 124; x <= 956; x += 8) c.lineTo(x, y0 + Math.sin(x / 118 + ph + T * 1.6) * a * amp); c.lineTo(956, 1330); c.fill(); c.globalAlpha = 0.8; c.strokeStyle = "#e6fbff"; c.lineWidth = 3; c.stroke(); }); c.globalAlpha = 1; c.restore();
      c.shadowColor = "rgba(0,10,30,.8)"; c.shadowBlur = 12;
      const y = text(c, d.title, 160, 1062, 760, { size: 50, font: F, color: "#fff", lines: 2, align: "center", lh: 1.2 });
      if (d.producer) text(c, "Producer. " + d.producer, 160, y + 4, 760, { size: 32, weight: 600, font: F, color: "#cfeaff", align: "center" }); c.shadowBlur = 0;
      box(c, 160, 1296, 760, 14, 7, "#0a2137"); box(c, 160, 1296, 760 * P, 14, 7, "#bff4ff"); if (d.wav) c.drawImage(d.wav[4], 160 + 760 * P - 21, 1282, 42, 42);
      if (d.dur) at(c, `${clock(d.dur * P)} / ${clock(d.dur)}`, 700, 1401, `700 32px ${F}`, "#1c2a44", "right");
      lyric(c, "#1c2a44", F);
    },
    "chart-pod"(c, d) {
      const p = podBox(d), { mono, ink } = p;
      podLcd(c, p, (iw, ih) => {
        const HEL = mono ? "Dot11" : HEL0, tf = `${mono ? 400 : 700} 25px ${HEL}`, by = ih - 74; box(c, 26, by, iw - 52, 20, 0, mono ? null : "#fff", mono ? ink : "#555", 2); c.fillStyle = mono ? ink : grad(c, 0, by, 0, by + 20, [[0, "#a9c9f0"], [0.5, "#3d7fd8"], [0.51, "#2a68c4"], [1, "#5b97e4"]]); c.fillRect(27, by + 1, (iw - 54) * P, 18);
        if (d.dur) { at(c, clock(d.dur * P), 26, by + 44, tf, ink); at(c, "-" + clock(d.dur - Math.floor(d.dur * P)), iw - 26, by + 44, tf, ink, "right"); }
        if (V && V.line) text(c, V.line, 24, 340, iw - 48, { size: 30, min: 19, weight: mono ? 400 : 500, font: HEL, color: mono ? ink : "#222", align: "center" });
      });
    },
  };

  LIVE["chart-tape"] = (c, d) => { boomboxLive(c, d); lyric(c, "#1c1a19"); };

  // 소니 릴 데크: 몸체는 한 번, 릴·바늘·숫자판은 매번
  const RX = 60, RY = 96, RK = 960 / 1177, rx = (v) => RX + v * RK, ry = (v) => RY + v * RK, reelPos = [[260, 258], [925, 259]];
  DRAW["chart-reel"] = (c, d) => {
    c.fillStyle = "#000"; c.fillRect(0, 0, W, H); const b = d.reel; if (!b) return;
    c.drawImage(b.body, RX, RY, 960, 1337 * RK); const put = (im, x, y, w, h = w, deg = 0) => { c.save(); c.translate(rx(x), ry(y)); c.rotate((deg * Math.PI) / 180); c.drawImage(im, (-w / 2) * RK, (-h / 2) * RK, w * RK, h * RK); c.restore(); };
    [268, 372].forEach((x) => put(b.lever, x, 876, 63)); put(b.lever, 475.5, 876, 63, 63, -50); [463, 571, 682].forEach((x) => put(b.lever, x, 1197, 63)); [730, 889].forEach((x) => put(b.level, x, 1046, 94, 94, 60)); put(b.small, 1016, 1197, 54); [784.5, 834.5].forEach((x) => put(b.sw, x, 1198, 32, 66)); put(b.slide, 1015.5, 1046.5, 21); put(b.play, 864, 880, 62);
    pic(c, d.img, 90, 1212, 208, 8); const y = text(c, d.title, 326, 1220, 660, { size: 54, size2: 46, min: 30, color: "#f2f2f4", lines: 2, lh: 1.2 }); if (d.producer) text(c, "Producer. " + d.producer, 326, Math.min(y + 8, 1376), 660, { size: 32, weight: 600, color: "#ff6a5e" });
    foot(c, d, "#ececee", "#9b9ca1");
  };
  LIVE["chart-reel"] = (c, d) => {
    const b = d.reel; if (!b) return; const T = V ? V.t : 0, A = 111 * 111, F = 206 * 206 - A, lv = V?.lv;
    [1 - P, P].forEach((q, i) => {
      const [x, y] = reelPos[i], r = Math.sqrt(A + q * F), X = rx(x), Y = ry(y), px = rx(i ? 960 : 232), py = ry(621), D = Math.hypot(px - X, py - Y), t = Math.atan2(py - Y, px - X) + (i ? -1 : 1) * Math.acos(Math.min(1, (r * RK) / D));
      const disc = (R, f) => { c.fillStyle = f; c.beginPath(); c.arc(X, Y, R * RK, 0, 7); c.fill(); };
      c.strokeStyle = "#2c211c"; c.lineWidth = 2.2; c.beginPath(); c.moveTo(X + Math.cos(t) * r * RK, Y + Math.sin(t) * r * RK); c.lineTo(px, py); c.stroke();
      shadow(c, "rgba(0,0,0,.7)", 24, 14, () => disc(221, "#8b8c8f")); c.save(); c.beginPath(); c.arc(X, Y, 221 * RK, 0, 7); c.clip(); c.drawImage(b.body, RX, RY, 960, 1337 * RK); c.restore(); disc(221, "rgba(0,0,0,.28)"); disc(r, "#1f1815"); disc(109, "#7d7e82");
      c.save(); c.translate(X, Y); c.rotate((i ? -0.5 : 0.35) - (T * 400) / r); c.drawImage(b.disc, -223 * RK, -223 * RK, 446 * RK, 446 * RK); c.restore();
    });
    [267.5, 519.5].forEach((x, i) => { const v = lv ? Math.min(1, lv[0] * 0.72 + lv[i ? 8 : 4] * 0.3) : 0.62, a = ((-52 + v * 97 - 90) * Math.PI) / 180; c.save(); c.beginPath(); c.rect(rx(x - 100), ry(992), 201 * RK, 95 * RK); c.clip(); c.strokeStyle = "#17120e"; c.lineWidth = 2.4; c.beginPath(); c.moveTo(rx(x), ry(1100)); c.lineTo(rx(x) + Math.cos(a) * 103 * RK, ry(1100) + Math.sin(a) * 103 * RK); c.stroke(); c.restore(); });
    const s = d.dur * P || 0, n = String(Math.floor(s / 60)).padStart(2, "0") + String(Math.floor(s % 60)).padStart(2, "0"); [933.5, 952, 971, 989.5].forEach((x, i) => at(c, n[i], rx(x), ry(800), `500 ${17 * RK}px Arial, sans-serif`, "#e9e9ea", "center"));
    lyric(c, "#ececee");
  };

  LIVE["chart-drive"] = (c, d) => {
    const s = d.drv; if (!s) return;
    const m = s.move, t = V ? V.t : d.dur * P, now = performance.now(), b = V?.lv, lv = b ? [b[0], Math.min(1, b.reduce((x, y) => x + y, 0) / 8), ...b.slice(1, 13)] : [0.62, 0.8, 0.9, 0.8, 0.7, 0.6, 0.85, 0.75, 0.55, 0.65, 0.7, 0.45, 0.5, 0.3];
    if (V) { m.step(Math.min(0.1, (now - (s.at || now)) / 1000), lv, { playing: true, wx: window.driveWx }); s.at = now; } else for (let i = 0; i < 90; i++) m.step(1 / 30, lv, { playing: true });
    s.scene.draw({ d: m.d, tm: m.tm, shut: m.shut, n: m.n, sp: m.sp, kmh: m.kmh, lv: m.lv, t, dur: d.dur, title: d.title, producer: d.producer, cover: d.img, playing: true, speed: 1, vol: 0.8, line: (V && V.line) || (V ? "" : d.title), likes: null, liked: true }, { x: 0, y: 0, w: 941 });
    c.drawImage(s.gl, 0, 0, W, H); c.drawImage(s.hud, 0, 0, W, H);
    shadow(c, "rgba(0,0,0,.9)", 14, 2, () => { at(c, "Bunny Player", 330, 1514, `700 36px ${PRE}`, "#fff", "center"); at(c, SITE, 330, 1562, `500 28px ${PRE}`, "rgba(255,255,255,.78)", "center"); }); // 기어 옆 왼쪽에
  };

  LIVE["chart-castle"] = (c, d) => { // 그림은 castle.js 가 그린다 (비밀번호로 연 기기에만 있다)
    if (!d.cas) return; d.cas.paint(c, V);
    const g = c.createLinearGradient(0, 1430, 0, 1650); [[0, "rgba(8,4,3,0)"], [0.45, "rgba(8,4,3,.62)"], [1, "rgba(8,4,3,0)"]].forEach(([p, v]) => g.addColorStop(p, v)); c.fillStyle = g; c.fillRect(0, 1430, W, 220);
    if (V) { box(c, 240, 1510, 600, 6, 3, "rgba(255,224,170,.25)"); box(c, 240, 1510, Math.max(6, 600 * P), 6, 3, "#ffce7a"); }
    shadow(c, "rgba(0,0,0,.9)", 14, 2, () => { at(c, "Bunny Player", W / 2, 1542, `700 34px ${PRE}`, "#ffe3b0", "center"); at(c, SITE, W / 2, 1582, `500 26px ${PRE}`, "rgba(255,227,176,.8)", "center"); });
  };

  const loadImg = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  async function prep(d, skin) {
    const sample = d.title + (d.producer || "") + "Producer. Bunny Player 소리바다 지금 듣는 곡 0123456789:" + (d.text || "");
    const fonts = Promise.all(['700 40px "GmarketSans"', '400 40px "Pretendard"', '500 40px "Pretendard"', '600 40px "Pretendard"', '700 40px "Pretendard"', '800 40px "Pretendard"', '700 40px "DSEG7"'].map((f) => document.fonts.load(f, sample).catch(() => {})));
    const [img] = await Promise.all([loadImg(d.cover).catch(() => loadImg("cover.jpg")), Promise.race([fonts, new Promise((r) => setTimeout(r, 4000))])]);
    let drv = null, cas = null;
    if (skin === "chart-castle" && d.castle?.ready) cas = await d.castle.stage({ ...d, img });
    if (skin === "chart-drive") {
      if (!window.driveScene) await new Promise((ok, no) => { const el = document.createElement("script"); el.src = "drive.js"; el.onload = ok; el.onerror = no; document.head.append(el); });
      const gl = document.createElement("canvas"), hud = document.createElement("canvas"); gl.keep = true; for (const k of [gl, hud]) { k.width = d.still ? 1080 : 720; k.height = (k.width * H) / W; }
      drv = { gl, hud, scene: await driveScene({ gl, hud, view: "p" }), move: driveMotion() };
    }
    const pod = skin === "chart-pod" ? { ...window.podArt() } : null; if (pod) [pod.img] = await Promise.all([loadImg(pod.src), pod.mono && window.dotReady()]); if (skin === "chart-tape") await window.dotReady();
    const wav = skin === "wave-silver" ? await Promise.all(["top", "mid", "bot", "b-black", "knob"].map((n) => loadImg(`skins/wave/${n}.webp?v=2`))).catch(() => null) : null;
    let amp = null; // 레트로 앰프: 고른 모습의 색과 부품
    if (skin === "amp-classic") {
      const st = getComputedStyle(document.documentElement), n = document.documentElement.dataset.amp, g = (k) => st.getPropertyValue(k).trim(), im = (f) => loadImg(`skins/amp/${n}/${f}.webp?v=2`);
      if (n === "star") amp = await im("photo").then((photo) => ({ photo })).catch(() => null);
      else if (/^(navy|aqua|win)$/.test(n)) amp = await Promise.all([im("main"), im("win"), im("b-prev"), im("b-play"), im("b-pause"), im("b-stop"), im("b-next"), im(n === "aqua" ? "knob" : "th-pos")]).then(([main, win, prev, play, pause, stop, next, pos]) => ({ n, main, win, prev, play, pause, stop, next, pos, rows: 2, v: { desk: g("--a-desk"), text: g("--a-text") } })).catch(() => null);
      else if (g("--f-sl")) amp = await Promise.all([im("plate"), im("lcd"), im("btn"), im("grip"), im("lit"), g("--i-char") ? im("char") : null]).then(([plate, lcd, btn, grip, lit, char]) => ({ plate, lcd, btn, grip, lit, char, sl: g("--f-sl").split(/\s+/).map(Number), ls: +g("--l-sl"), top: parseFloat(g("--f-t")), v: Object.fromEntries(["desk", "text", "gold", "lcd", "lcd-dim", "glow", "key", "gr"].map((k) => [k, g("--a-" + k) || "#0d0d14"]).concat(["lo", "md", "hi", "off"].map((k) => [k, g("--v-" + k)]))) })).catch(() => null);
    }
    const reel = skin === "chart-reel" ? await Promise.all(["body", "reel", "lever", "level", "small", "sw-0", "slide", "on-play"].map((n) => loadImg(`skins/reel/${n}.webp?v=1`))).then(([body, disc, lever, level, small, sw, slide, play]) => ({ body, disc, lever, level, small, sw, slide, play })).catch(() => null) : null;
    const mark = { "tube-dark": "youtube.webp", "chart-light": "melon.webp", "chart-talk": "kakaotalk.webp" }[skin], face = skin === "chart-talk" ? await loadImg("skins/talk/f16.webp?v=1").catch(() => null) : null, logo = mark ? await loadImg(`skins/logo/${mark}?v=1`).catch(() => null) : null;
    const room = DRAW[skin] && skin !== "basic" && !(skin === "chart-castle" && !cas) ? null : await Promise.all(["bg-m", "red", "bunny", "star"].map((n) => loadImg(`skins/room/${n}.webp?v=1`))).catch(() => null);
    return { ...d, img, room, drv, cas, pod, wav, amp, reel, logo, face, box: skin === "chart-tape" ? await Promise.all([...["body", "cone", "keys", "knob", "net", "dial"].map((n) => `boombox/${n}`), `tape/c${window.tapeKind(d.title)}`, "tape/pack", "tape/hub"].map((n) => loadImg(`skins/${n}.webp${n[0] === "b" ? "?v=3" : "?v=1"}`)).concat(window.dotReady())).then(([body, cone, keys, knob, net, dial, tape, pack, hub]) => ({ body, cone, keys, knob, net, dial, tape, pack, hub })).catch(() => null) : null };
  }
  function canvas(w) {
    const cv = document.createElement("canvas"); cv.width = w; cv.height = (w * H) / W;
    const c = cv.getContext("2d", { alpha: false }); c.imageSmoothingQuality = "high"; c.scale(w / W, w / W);
    return [cv, c];
  }
  // { title, producer, dur, cover } + 스킨 → JPEG Blob
  window.makeStory = async (skin, d) => {
    d = await prep({ ...d, still: true }, skin);
    const [cv, c] = canvas(W), k = DRAW[skin] && (d.cas || skin !== "chart-castle") ? skin : "basic";
    P = 0.38; V = null; DRAW[k](c, d); LIVE[k](c, d); d.drv?.scene.free(); d.cas?.free();
    return new Promise((ok, no) => cv.toBlob((b) => (b ? ok(b) : no(new Error("이미지를 만들지 못함"))), "image/jpeg", 0.93));
  };
  // 영상용: 안 바뀌는 그림은 한 번만 그려 두고, draw({ t, lv, line }) 마다 그 위에 바뀌는 부분만 그린다 (720×1280)
  window.makeStage = async (skin, d) => {
    d = { ...(await prep(d, skin)), video: true };
    const k = DRAW[skin] && (d.cas || skin !== "chart-castle") ? skin : "basic", [back, bc] = canvas(720), [cv, c] = canvas(720);
    P = 0; V = null; DRAW[k](bc, d);
    return { canvas: cv, free() { d.drv?.scene.free(); d.cas?.free(); }, draw(v) { c.drawImage(back, 0, 0, W, H); P = d.dur ? Math.min(1, v.t / d.dur) : 0; V = v; LIVE[k](c, d); V = null; } };
  };
})();

// 녹화 파일 다듬기: 브라우저가 만든 MP4 는 몇 초짜리 조각(moof)으로 나뉘어 있고 앞머리에는 첫 조각의 길이만 적혀 있어,
// 갤러리·인스타가 3초짜리로 본다. 화질은 그대로 두고(다시 압축하지 않음) 조각을 합쳐 전체 길이가 적힌 보통 MP4 로 바꾼다.
(() => {
  const str = (s) => Uint8Array.from(s, (c) => c.charCodeAt(0));
  const u32 = (...n) => { const b = new Uint8Array(n.length * 4), v = new DataView(b.buffer); n.forEach((x, i) => v.setUint32(i * 4, x)); return b; };
  const join = (list) => { const b = new Uint8Array(list.reduce((n, p) => n + p.length, 0)); let o = 0; for (const p of list) { b.set(p, o); o += p.length; } return b; };
  const box = (type, ...body) => { const b = join(body); return join([u32(b.length + 8), str(type), b]); };
  const words = (arr) => { const b = new Uint8Array(arr.length * 4), v = new DataView(b.buffer); for (let i = 0; i < arr.length; i++) v.setUint32(i * 4, arr[i]); return b; };
  // 잇달아 같은 값은 (개수, 값) 으로 묶는다
  const runs = (arr) => { const out = []; for (const x of arr) { if (out.length && out[out.length - 1] === x) out[out.length - 2]++; else out.push(1, x); } return out; };

  window.fixMp4 = async (blob) => {
    const buf = await blob.arrayBuffer(), all = new Uint8Array(buf), dv = new DataView(buf);
    const kids = (from, to) => {
      const out = [];
      for (let p = from; p + 8 <= to; ) {
        let n = dv.getUint32(p), h = 8;
        if (n === 1) { n = Number(dv.getBigUint64(p + 8)); h = 16; } else if (n === 0) n = to - p;
        if (n < h || p + n > to) break; // 끝이 잘린 조각은 버린다
        out.push({ type: String.fromCharCode(...all.subarray(p + 4, p + 8)), at: p, body: p + h, end: p + n });
        p += n;
      }
      return out;
    };
    const sub = (b, ...path) => path.reduce((x, t) => x && kids(x.body, x.end).find((k) => k.type === t), b);
    const raw = (b) => all.slice(b.at, b.end);
    const top = kids(0, all.length), moov = top.find((b) => b.type === "moov"), moofs = top.filter((b) => b.type === "moof");
    if (!moov || !moofs.length) return { blob, dur: null }; // 이미 보통 MP4

    const tracks = kids(moov.body, moov.end).filter((b) => b.type === "trak").map((trak) => {
      const tkhd = sub(trak, "tkhd"), mdhd = sub(trak, "mdia", "mdhd");
      return { trak, tkhd, mdhd, id: dv.getUint32(tkhd.body + (all[tkhd.body] ? 20 : 12)), scale: dv.getUint32(mdhd.body + (all[mdhd.body] ? 20 : 12)),
        kind: String.fromCharCode(...all.subarray(sub(trak, "mdia", "hdlr").body + 8, sub(trak, "mdia", "hdlr").body + 12)), size: [], dur: [], cto: [], sync: [], off: [], first: 0, next: 0, dd: 0, ds: 0, df: 0 };
    });
    const mvex = sub(moov, "mvex");
    for (const x of mvex ? kids(mvex.body, mvex.end) : []) {
      const t = x.type === "trex" && tracks.find((k) => k.id === dv.getUint32(x.body + 4));
      if (t) { t.dd = dv.getUint32(x.body + 12); t.ds = dv.getUint32(x.body + 16); t.df = dv.getUint32(x.body + 20); }
    }
    for (const moof of moofs) {
      let last = moof.at;
      for (const traf of kids(moof.body, moof.end).filter((b) => b.type === "traf")) {
        const parts = kids(traf.body, traf.end), h = parts.find((b) => b.type === "tfhd"), td = parts.find((b) => b.type === "tfdt");
        const f = dv.getUint32(h.body) & 0xffffff, t = tracks.find((k) => k.id === dv.getUint32(h.body + 4));
        if (!t) continue;
        let p = h.body + 8, base = f & 0x20000 ? moof.at : last, dd = t.dd, ds = t.ds, df = t.df;
        if (f & 1) { base = Number(dv.getBigUint64(p)); p += 8; }
        if (f & 2) p += 4;
        if (f & 8) { dd = dv.getUint32(p); p += 4; }
        if (f & 16) { ds = dv.getUint32(p); p += 4; }
        if (f & 32) { df = dv.getUint32(p); p += 4; }
        if (td) { // 이 조각이 시작하는 시각. 앞 조각과 틈이 있으면 앞의 마지막 장면을 그만큼 늘린다
          const at = all[td.body] ? Number(dv.getBigUint64(td.body + 4)) : dv.getUint32(td.body + 4);
          if (!t.size.length) t.first = t.next = at;
          else if (at !== t.next) { const d = Math.max(0, t.dur[t.dur.length - 1] + at - t.next); t.next += d - t.dur[t.dur.length - 1]; t.dur[t.dur.length - 1] = d; }
        }
        let pos = base;
        for (const run of parts.filter((b) => b.type === "trun")) {
          const v = all[run.body], rf = dv.getUint32(run.body) & 0xffffff, n = dv.getUint32(run.body + 4);
          let q = run.body + 8, ff = null;
          if (rf & 1) { pos = base + dv.getInt32(q); q += 4; }
          if (rf & 4) { ff = dv.getUint32(q); q += 4; }
          for (let i = 0; i < n; i++) {
            let d = dd, s = ds, fl = i === 0 && ff != null ? ff : df, c = 0;
            if (rf & 0x100) { d = dv.getUint32(q); q += 4; }
            if (rf & 0x200) { s = dv.getUint32(q); q += 4; }
            if (rf & 0x400) { fl = dv.getUint32(q); q += 4; }
            if (rf & 0x800) { c = v ? dv.getInt32(q) : dv.getUint32(q); q += 4; }
            if (pos + s > all.length) break; // 잘린 끝부분
            t.off.push(pos); t.size.push(s); t.dur.push(d); t.cto.push(c); t.sync.push(!(fl & 0x10000)); t.next += d;
            pos += s;
          }
        }
        last = pos;
      }
    }
    const used = tracks.filter((t) => t.size.length);
    if (!used.length) throw new Error("빈 영상");

    // 소리와 그림을 약 1초씩 번갈아 놓는다
    const chunks = [];
    for (const t of used) {
      let at = t.first, c = null;
      t.size.forEach((s, i) => { if (!c || at - c.at >= t.scale) chunks.push((c = { t, at, time: at / t.scale, from: i, n: 0, bytes: 0 })); c.n++; c.bytes += s; at += t.dur[i]; });
    }
    chunks.sort((a, b) => a.time - b.time);
    const mvhd = sub(moov, "mvhd"), MS = dv.getUint32(mvhd.body + (all[mvhd.body] ? 20 : 12)), zero = Math.min(...used.map((t) => t.first / t.scale));
    const setDur = (b, o0, o1, d) => { const x = raw(b), v = new DataView(x.buffer), h = b.body - b.at; if (x[h]) v.setBigUint64(h + o1, BigInt(d)); else v.setUint32(h + o0, d); return x; };
    const total = (t) => t.next - t.first, delay = (t) => Math.round((t.first / t.scale - zero) * MS), ms = (t) => Math.round((total(t) / t.scale) * MS);
    const head = (start) => { // start: 자료가 시작하는 위치
      let o = start; for (const c of chunks) { c.pos = o; o += c.bytes; }
      return box("moov", setDur(mvhd, 16, 24, Math.max(...used.map((t) => delay(t) + ms(t)))), ...used.map((t) => {
        const mine = chunks.filter((c) => c.t === t), stsc = [];
        mine.forEach((c, i) => { if (!i || c.n !== mine[i - 1].n) stsc.push(i + 1, c.n, 1); });
        const stts = runs(t.dur), tables = [raw(sub(t.trak, "mdia", "minf", "stbl", "stsd")), box("stts", u32(0, stts.length / 2), words(stts))];
        if (t.cto.some((x) => x)) { const c = runs(t.cto); tables.push(box("ctts", u32(0x01000000, c.length / 2), words(c))); }
        if (t.sync.some((x) => !x)) { const k = []; t.sync.forEach((x, i) => { if (x) k.push(i + 1); }); tables.push(box("stss", u32(0, k.length), words(k))); }
        tables.push(box("stsc", u32(0, stsc.length / 3), words(stsc)), box("stsz", u32(0, 0, t.size.length), words(t.size)), box("stco", u32(0, mine.length), words(mine.map((c) => c.pos))));
        const mdia = sub(t.trak, "mdia"), minf = sub(mdia, "minf");
        const edits = delay(t) ? [box("edts", box("elst", u32(0, 2, delay(t), 0xffffffff, 0x10000, ms(t), 0, 0x10000)))] : [];
        return box("trak", setDur(t.tkhd, 20, 28, delay(t) + ms(t)), ...edits, box("mdia", setDur(t.mdhd, 16, 24, total(t)), raw(sub(mdia, "hdlr")),
          box("minf", ...kids(minf.body, minf.end).filter((b) => b.type !== "stbl").map(raw), box("stbl", ...tables))));
      }));
    };
    const ftyp = box("ftyp", str("isom"), u32(0x200), str("isomiso2mp41")), size = head(0).length, start = ftyp.length + size + 8;
    const bytes = chunks.reduce((n, c) => n + c.bytes, 0), out = [ftyp, head(start), u32(bytes + 8), str("mdat")];
    for (const c of chunks) for (let i = c.from; i < c.from + c.n; ) { // 이어진 조각은 한 번에
      const a = c.t.off[i]; let e = a;
      while (i < c.from + c.n && c.t.off[i] === e) e += c.t.size[i++];
      out.push(all.subarray(a, e));
    }
    const sec = (k) => { const t = used.find((x) => x.kind === k); return t ? total(t) / t.scale : 0; };
    return { blob: new Blob(out, { type: "video/mp4" }), dur: { video: sec("vide"), audio: sec("soun") } };
  };
})();
