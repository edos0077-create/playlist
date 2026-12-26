// 레트로 카세트 스킨의 테이프 9종을 그린다 (모양을 바꿀 때만 손으로 실행): node scripts/tapes.js  → skins/tape/{0..8}{a,b}.webp
// a = 케이스와 라벨(커버 그림 밑), b = 인쇄·나사·창틀·빛 반사(감긴 테이프 위). 좌표는 테이프 너비를 100 으로 본 값, 릴 가운데는 (29,33) (71,33)
const { chromium } = require("playwright"), fs = require("fs"), path = require("path");
const D = path.join(__dirname, "../skins/tape/"), A = "Arial, Liberation Sans, sans-serif";
const T = (x, y, s, z, c, o = "") => `<text x="${x}" y="${y}" font-size="${z}" fill="${c}" font-family="${A}" font-weight="700" ${o}>${s}</text>`;
const R = (x, y, w, h, f, r = 0, o = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" ${o}/>`;
const lines = (y, n, c, x0 = 18, x1 = 92) => Array.from({ length: n }, (_, i) => `<path d="M${x0} ${y + i * 3}H${x1}" stroke="${c}" stroke-width=".25"/>`).join("");
const badge = (x, y, c, f = "none", s = "A") => R(x, y, 6, 6, f, 0.4, `stroke="${c}" stroke-width=".5"`) + T(x + 3, y + 4.8, s, 5, c, 'text-anchor="middle"');
const defs = `<defs>
<linearGradient id="gold" x2="0" y2="1"><stop stop-color="#fbeec0"/><stop offset=".35" stop-color="#d9b566"/><stop offset=".7" stop-color="#c99a45"/><stop offset="1" stop-color="#e9cf8d"/></linearGradient>
<linearGradient id="blk" x2="0" y2="1"><stop stop-color="#3b3c40"/><stop offset=".08" stop-color="#212226"/><stop offset=".9" stop-color="#17181a"/><stop offset="1" stop-color="#0a0a0b"/></linearGradient>
<linearGradient id="foot" x2="0" y2="1"><stop stop-color="#fff" stop-opacity=".34"/><stop offset=".1" stop-color="#fff" stop-opacity=".1"/><stop offset="1" stop-color="#000" stop-opacity=".22"/></linearGradient>
<linearGradient id="sheen" x2="1" y2=".7"><stop stop-color="#fff" stop-opacity=".34"/><stop offset=".22" stop-color="#fff" stop-opacity=".06"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset=".6" stop-color="#fff" stop-opacity=".13"/><stop offset=".72" stop-color="#fff" stop-opacity="0"/></linearGradient>
<radialGradient id="scr" cx=".35" cy=".3"><stop stop-color="#fff"/><stop offset=".6" stop-color="#a5a8ad"/><stop offset="1" stop-color="#55575c"/></radialGradient>
<filter id="grain" x="0" y="0" width="1" height="1"><feTurbulence baseFrequency="2.2" numOctaves="2" seed="4"/><feColorMatrix values="0 0 0 0 .5  0 0 0 0 .5  0 0 0 0 .5  .9 0 0 0 -.32"/></filter>
<filter id="paper" x="0" y="0" width="1" height="1"><feTurbulence baseFrequency=".5 .9" numOctaves="3" seed="9"/><feColorMatrix values="0 0 0 0 .25  0 0 0 0 .18  0 0 0 0 .1  .8 0 0 0 -.34"/></filter>
<filter id="soft"><feGaussianBlur stdDeviation=".7"/></filter></defs>`;
const shell = (f, clear) => R(0.2, 0.2, 99.6, 63.6, f, 3) + (clear ? "" : `<g opacity=".5">${R(0.2, 0.2, 99.6, 63.6, "#000", 3, 'filter="url(#grain)"')}</g>`);
const label = (f, h = 43) => R(5, 4.6, 90, h, "#000", 2.4, 'opacity=".5" filter="url(#soft)"') + R(5, 4, 90, h, f, 2.2) + `<g opacity=".45">${R(5, 4, 90, h, "#000", 2.2, 'filter="url(#paper)"')}</g>`;
const paper = (y = 5, h = 9.6, c = "#faf7ee") => R(6, y, 88, h, c, 1.4);
// 라벨 케이스의 창: 바깥 테두리와 안쪽 그림자
const win = (x, y, w, h, r, c = "#0b0b0d") => R(x - 0.5, y - 0.5, w + 1, h + 1, "none", r + 0.5, `stroke="${c}" stroke-width="1.6"`) + R(x + 0.5, y + 0.5, w - 1, h - 1, "none", r, 'stroke="#fff" stroke-opacity=".3" stroke-width=".35"') + R(x, y, w, 3, "#000", 1.5, 'opacity=".45" filter="url(#soft)"') + R(x, y, w, h, "url(#sheen)", r);
const common = (clear) => {
  const s = [[3.3, 3.3], [96.7, 3.3], [3.3, 60.7], [96.7, 60.7], [50, clear ? 51 : 50.6]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.45" fill="#0007"/><circle cx="${x}" cy="${y}" r="1.15" fill="url(#scr)"/><path d="M${x - 0.7} ${y - 0.3}L${x + 0.7} ${y + 0.3}M${x + 0.3} ${y - 0.7}L${x - 0.3} ${y + 0.7}" stroke="#333" stroke-width=".32"/>`).join("");
  const holes = [[30, 59], [70, 59], [40, 60.6], [60, 60.6]].map(([x, y], i) => (i < 2 ? `<circle cx="${x}" cy="${y}" r="1.7" fill="#050506"/><circle cx="${x}" cy="${y}" r="1.7" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width=".3"/>` : R(x - 1.2, y - 1.1, 2.4, 2.2, "#050506", 0.4, 'stroke="#fff" stroke-opacity=".2" stroke-width=".25"'))).join("");
  return `<path d="M22.6 53H77.4L80.6 63.8H19.4Z" fill="#000" opacity=".4" filter="url(#soft)"/><path d="M22.6 53H77.4L80.6 63.8H19.4Z" fill="url(#foot)" stroke="#fff" stroke-opacity=".22" stroke-width=".3"/>${holes}${s}` +
    `<path d="M3 .55H97" stroke="#fff" stroke-opacity="${clear ? 0.9 : 0.35}" stroke-width=".5"/>` + R(0.4, 0.4, 99.2, 63.2, "none", 2.8, `stroke="#fff" stroke-opacity="${clear ? 0.55 : 0.14}" stroke-width=".6"`) + R(0.15, 0.15, 99.7, 63.7, "none", 3, 'stroke="#000" stroke-opacity=".55" stroke-width=".3"');
};
// 투명 케이스: 안쪽 살(리브)과 두께가 비친다
const clear = (tint) => shell(tint, true) + R(2.4, 2.4, 95.2, 59.2, "none", 2, 'stroke="#fff" stroke-opacity=".5" stroke-width=".5"') + `<path d="M4 50L22 52M96 50L78 52M8 62V56M92 62V56M14 62V57M86 62V57" stroke="#fff" stroke-opacity=".45" stroke-width=".5"/>`;
const gloss = R(2, 2, 96, 60, "url(#sheen)", 2.4);
const strip = R(4, 46.2, 92, 5.9, "#f4f4f6", 0.6, 'opacity=".86"');
const rainbow = (x, y) => [..."BUNNY"].map((c, i) => T(x + i * 5.4, y, c, 6.6, ["#ff5a4a", "#ffb02e", "#f7e04a", "#45c98a", "#4aa8ff"][i], 'stroke="#fff" stroke-width=".25"')).join("");
const TAPES = [
  // 0 연회색 투명 + 파랑·주황 인쇄
  [clear("rgba(196,200,210,.86)") + paper(), badge(8, 6.7, "#333", "none", "B") + lines(13.2, 1, "#8fa0b5") + strip + T(8, 50.6, "BUNNY", 5.4, "#2447a8", 'font-style="italic" letter-spacing=".3"') + T(58, 50.6, "DBX II S 60", 5.4, "#e8791c", 'font-style="italic"') + gloss, 1],
  // 1 투명 + 파랑·자홍 도형 + 노란 허브
  [clear("rgba(226,228,232,.88)") + `<path d="M4 15H46L38 22H4Z" fill="#1f49b4"/><path d="M4 51L18 36V51Z" fill="#1f49b4"/><path d="M58 40H96V52H58Z" fill="#b81e78"/>` + paper(), badge(8, 6.7, "#1f49b4") + T(94, 51, "60", 4.6, "#fff", 'text-anchor="end"') + T(60, 51, "BUNNY dBS", 4.6, "#fff", 'font-style="italic"') + `<path d="M4 47H18" stroke="#1f49b4" stroke-width="1.2"/>` + gloss, 1],
  // 2 검정 케이스 + 금박·빨강 라벨
  [shell("url(#blk)") + label("url(#gold)") + R(5, 41, 90, 6, "#cf2a24", 0) + paper(5, 9.6, "#f3e3b4"), win(17, 23, 66, 20, 3) + badge(8, 6.7, "#a5201b") + T(8, 46, "A", 5, "#fff") + T(50, 46, "BUNNY", 4.6, "#ffe9a8", 'text-anchor="middle" letter-spacing=".6"') + T(92, 46, "XL II 60", 4.2, "#fff", 'text-anchor="end"')],
  // 3 검정 케이스 + 크림색 라벨, 보라·금 줄
  [shell("url(#blk)") + label("#efe6d6") + R(5, 41, 90, 2.4, "#6a4a9a") + R(5, 43.4, 90, 1.2, "url(#gold)") + paper(5, 9.6, "#f7f0e2"), win(17, 23, 66, 18, 9) + badge(8, 6.7, "#4a4038") + T(8, 47, "bunny", 2.6, "#4a4038") + T(94, 13, "60", 5, "#4a4038", 'text-anchor="end"') + T(92, 46.8, "POSITION · METAL", 1.9, "#6a4a9a", 'text-anchor="end"')],
  // 4 검정 케이스 + 빨강 라벨, 흰 테두리
  [shell("url(#blk)") + label("#d8301f") + R(6.4, 5.4, 87.2, 40.2, "none", 1.4, 'stroke="#fff" stroke-width=".5"') + paper(6.4, 8.8), win(17, 23, 66, 18, 9) + T(50, 45, "Chromium II S 60", 4.2, "#fff", 'text-anchor="middle" style="font-family:Liberation Serif,Georgia,serif" font-style="italic"') + badge(8.4, 7.6, "#c22315") + T(8.4, 45, "BUNNY", 2.8, "#fff") + T(91.6, 45, "120µs", 2.8, "#fff", 'text-anchor="end"')],
  // 5 뿌연 투명 + 아래쪽 흰 띠
  [clear("rgba(170,176,176,.84)"), R(4, 42, 92, 9.4, "#f6f4ec", 0.8) + `<path d="M4 42.4H96" stroke="#c8392c" stroke-width=".7"/><path d="M4 51H96" stroke="#8a8a86" stroke-width=".4"/>` + T(84.5, 49.4, "D", 5.4, "#1c1a19") + T(94, 49.4, "60", 3.8, "#1c1a19", 'text-anchor="end"') + badge(6, 43.7, "#333") + gloss, 1],
  // 6 초록 라벨
  [shell("url(#blk)") + label("#0f7a43") + R(5, 41.5, 90, 1, "#7fe3a8") + paper(5, 9.6, "#e9f6ea"), win(19, 23, 64, 18, 9) + T(12.4, 41, "60 MIN", 6.2, "#a8f0c4", 'transform="rotate(-90 12.4 41)"') + T(92, 46.2, "BUNNY LASER", 4, "#fff", 'text-anchor="end" font-style="italic"') + T(8, 46.2, "Low Noise", 2.8, "#c9f5d8") + badge(8, 6.7, "#0f5a33", "none", "B")],
  // 7 먹색 라벨 + 무지개 글자, 노란 빗금
  [shell("url(#blk)") + label("#2a2330") + paper(), `<path d="M60 5H64L61 14.6H57ZM66 5H67.6L64.6 14.6H63Z" fill="#f3c91d" opacity=".85"/>` + win(17, 22.5, 66, 18, 3) + T(8, 46.4, "C60", 5, "#ff4aa0") + rainbow(36.5, 46.6) + T(92, 44, "NORMAL", 2.2, "#e8dff0", 'text-anchor="end"') + T(92, 46.6, "POSITION", 2.2, "#e8dff0", 'text-anchor="end"') + badge(8, 6.7, "#2a2330")],
  // 8 연보라 투명 + 하늘색 빗금
  [clear("rgba(200,190,208,.86)") + paper(), strip + T(7, 51, "BUNNY", 5, "#17171a") + `<path d="M48 51L51 46.8H54.6L51.6 51ZM54 51L57 46.8H60.6L57.6 51Z" fill="#2a9fd8"/>` + T(93, 51, "AF II 60", 4.8, "#17171a", 'text-anchor="end"') + badge(8, 6.7, "#4a3f58") + T(50, 17.6, "HIGH POSITION", 1.9, "#17171a", 'text-anchor="middle"') + gloss, 1],
];
(async () => {
  fs.mkdirSync(D, { recursive: true });
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 600, height: 384 } });
  for (const [i, [a, o, c]] of TAPES.entries()) for (const [n, body] of [["a", a], ["b", o + common(c)]]) {
    await p.setContent(`<body style="margin:0"><svg xmlns="http://www.w3.org/2000/svg" width="600" height="384" viewBox="0 0 100 64" style="display:block">${defs}${body}</svg>`);
    fs.writeFileSync(D + i + n + ".png", await p.screenshot({ omitBackground: true }));
  }
  await b.close();
})();
