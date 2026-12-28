(() => {
  const $ = (id) => document.getElementById(id), cv = $("cv"), c = cv.getContext("2d", { alpha: false }), TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const COL = ["#ff9420", "#35a7ff"], PAD = ["#ff2f5e", "#ff8a1f", "#ffd21f", "#3dff6e", "#22e1ff", "#4d86ff", "#b061ff", "#ff4bd8"], PN = ["에어혼", "한국경찰", "미국경찰", "한국구급", "미국구급", "소방차", "음성1", "음성2"], XN = ["라이저", "드롭", "레이저", "공습경보", "신스1", "신스2", "신스3", "신스4"], DN = ["킥", "스네어", "하이햇", "오픈햇", "높은톰", "낮은톰", "심벌", "쾅"], IN = ["피아노1", "피아노2", "피아노3", "피아노4", "브라스", "긴브라스", "베이스1", "베이스2"], FN = ["되감기", "에코", "멈춤", "게이트", "플랜저", "리버스", "리버브", "먹먹"], MC = ["#ff2f5e", "#b061ff", "#ffd21f", "#22e1ff", "#4d86ff", "#ff8a1f", "#3dff6e", "#ff4bd8"];
  const MODE = ["효과음", "효과", "핫큐", "반복", "점프", "드럼", "악기", "EDM"], LEN = [0.5, 1, 2, 4, 8, 16, 32], JUMP = [-16, -8, -4, -1, 1, 4, 8, 16];
  const FONT = 'Pretendard, -apple-system, "Apple SD Gothic Neo", "Noto Sans KR", "Malgun Gothic", sans-serif';
  // ── 사진 속 자리 (사진 픽셀) ──
  const row = (xs, y, h) => xs.map(([a, b]) => [a, y, b - a, h]);
  const G = {
    p: { w: 940, h: 1672, box: [98, 2, 746, 1642], fs: 15,
      decks: [{ d: -1, scr: [254, 64, 682, 289, 0], jog: [470.7, 592.8, 187.5, 182.1, 470.7, 592.8, 90.8, 88.2, 470.7, 592.8, 235.2, 228.5, 5.2, 245.5, 238.5], play: [175, 802, 40], cue: [175, 703, 39], pads: row([[223, 262], [279, 328], [345, 394], [413, 463], [483, 532], [550, 600], [616, 665], [680, 720]], 314, 19), padT: 344,
        top: row([[254, 311], [330, 388], [407, 463], [482, 537], [556, 611], [628, 684]], 27, 16), side: row([[143, 206]], 440, 21).concat(row([[143, 206]], 495, 21), row([[142, 206]], 550, 21)), tempo: [773, 575, 795, 671, 744, 658, 58, 46, 1, 0.0138], bot: [723, 81.5, 57, 21], pow: [754.5, 161.4, 24.4, 22.8], drum: [178, 322, 17], inst: [178, 373.5, 17], edm: [251.3, 372.7, 17], rgb: [174, 619, 24], mode: row([[154, 202]], 87, 18).concat(row([[155, 201]], 135, 18), row([[155, 201]], 178, 18), row([[155, 201]], 223, 18), row([[155, 199]], 264, 18)), sync: [771, 407, 17], key: [772, 461, 16] }],
      rec: [131, 1273, 41, 18],
      kx: [299, 397, 494, 590], ky: [937, 1004, 1070, 1137, 1203], kr: 21, lab: 240, caps: [[297.5, 933.4, 14.1], [297.0, 1000.7, 13.8], [297.0, 1066.7, 13.8], [296.8, 1133.1, 14.4], [296.5, 1200.3, 14.2], [396.5, 935.4, 13.1], [396.0, 1000.7, 13.8], [396.0, 1066.8, 13.7], [396.0, 1133.7, 13.8], [396.0, 1200.8, 13.7], [177.0, 973.7, 13.8], [176.5, 1043.4, 13.1], [176.2, 1103.5, 13.0], [176.0, 1165.0, 12.5], [175.5, 1225.5, 13.0], [682.8, 928.0, 13.5]], all: [[177, 973], [176.6, 1043], [176.6, 1103], [175.7, 1164], [175.2, 1224]], ar: 19, al: [121, 179, 926], leds: row([[275, 322]], 1258, 20).concat(row([[374, 420]], 1258, 20), row([[472, 519]], 1258, 20), row([[569, 615]], 1258, 20)), btn: row([[275, 322]], 1323, 20).concat(row([[374, 420]], 1323, 20), row([[472, 519]], 1323, 20), row([[569, 615]], 1323, 20)),
      fx: [299, 397, 496, 594], fader: [1384, 1502, 1464, 27, 1446, 38, 1409.5], xf: [386, 510, 447, 1590, 432, 1560, 31, 62, 398], met: [657, 976, 45, 166], use: [737.5, 262, 40, 20], lcd: [738, 998, 86, 138], auto: [785, 1567, 22], mix: [758, 1323, 47, 20], mk: [680, 933] },
    l: { w: 1672, h: 941, box: [20, 90, 1640, 734], fs: 11,
      decks: [{ d: 0, scr: [143, 134, 453, 322, -8], jog: [291.8, 576, 141.2, 147.8, 291.8, 576, 68.4, 71.6, 291.8, 576, 177.2, 185.4, 3.3, 185, 193.5], play: [66, 758, 30], cue: [70, 671, 29], pads: row([[116, 141], [145, 183], [194, 237], [248, 292], [302, 344], [354, 397], [407, 446], [450, 475]], 343, 15), padT: 368,
        top: row([[142, 184], [199, 241], [255, 297], [309, 352], [363, 406], [418, 460]], 111, 9), side: row([[57, 98]], 450, 21).concat(row([[55, 96]], 492, 20), row([[53, 94]], 532, 22)), tempo: [512, 552, 765, 660, 491, 642, 40, 42, 62, -0.003], bot: [491.6, 166.6, 29.4, 12.6, 11], pow: [502.9, 222, 15, 15.3], drum: [80.2, 388, 12], inst: [130, 388, 12], edm: [439, 390.4, 12], rgb: [71.5, 596, 16], mode: row([[72, 104]], 188, 14).concat(row([[70, 101]], 225, 15), row([[68, 99]], 265, 17), row([[67, 98]], 305, 17), row([[66, 94]], 338, 16)), sync: [511, 364, 12], key: [512, 414, 12] },
      { d: 1, scr: [1223, 134, 1535, 322, 0], jog: [1390.8, 576, 140.1, 147.8, 1390.8, 576, 67.9, 71.6, 1390.8, 576, 175.8, 185.4, 3.3, 183.5, 193.5], play: [1183, 758, 30], cue: [1181, 671, 29], pads: row([[1206, 1231], [1234, 1273], [1281, 1324], [1335, 1377], [1387, 1429], [1439, 1483], [1491, 1529], [1533, 1560]], 343, 15), padT: 368,
        top: row([[1223, 1265], [1279, 1321], [1334, 1376], [1388, 1430], [1442, 1484], [1497, 1538]], 111, 9), side: row([[1154, 1196]], 450, 21).concat(row([[1155, 1197]], 492, 20), row([[1156, 1197]], 532, 22)), tempo: [1608, 552, 765, 660, 1594, 642, 44, 42, 105, 0.056], bot: [1568.5, 166.4, 27.6, 11.8, 11], pow: [1590.8, 221.1, 15.6, 15.6], drum: [1172.5, 388, 12], inst: [1221.8, 388, 12], edm: [1524, 390, 12], rgb: [1178.5, 595, 16], mode: row([[1151, 1183]], 190, 14).concat(row([[1152, 1184]], 226, 15), row([[1152, 1184]], 266, 17), row([[1155, 1186]], 305, 17), row([[1157, 1184]], 338, 16)), sync: [1597, 365, 12], key: [1599, 414, 12] }],
      rec: [580, 492, 30, 16],
      kx: [704, 779, 853, 927], ky: [177, 239, 300, 361, 423], kr: 17, lab: 656, caps: [[705.0, 174.7, 10.5], [704.0, 233.1, 10.5], [704.0, 295.1, 10.5], [703.8, 356.6, 10.5], [703.5, 419.7, 10.5], [779.0, 174.2, 10.5], [778.5, 232.7, 10.5], [778.5, 294.7, 10.5], [778.5, 356.7, 10.5], [778.5, 419.7, 10.5], [612.3, 205.2, 9.6], [611.8, 270.8, 9.6], [611.3, 329.8, 9.6], [610.8, 388.0, 9.6], [609.8, 442.5, 9.6], [998.4, 161.2, 8.8]], all: [[612.2, 206], [611.5, 272.5], [610.9, 332.5], [610.4, 390.5], [609.7, 445.5]], ar: 15, al: [578, 613, 176], leds: row([[687, 721]], 479, 17).concat(row([[762, 796]], 479, 17), row([[836, 870]], 479, 17), row([[911, 945]], 479, 17)), btn: row([[687, 721]], 534, 16).concat(row([[762, 796]], 534, 16), row([[836, 870]], 534, 16), row([[911, 945]], 534, 16)),
      fx: [704, 779, 854, 928], fader: [596, 672, 671, 21, 659, 27, 622], xf: [768, 866, 817, 776, 806, 750, 23, 52, 777], met: [982, 199, 31, 163], use: [1035, 159, 74, 22], lcd: [1037, 224, 72, 142], auto: [1079, 762, 17], mix: [1062, 541, 33, 14], mk: [996, 165] },
  };
  const img = {}; const getImg = (v) => img[v] ||= new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = `skins/dj/${v}.webp?v=2`; /* 그림을 바꾸면 숫자를 올린다: 저장된 예전 그림과 섞이면 손잡이가 두 개로 보인다 */ });
  // ── 상태 ──
  let E = null, D = [], songs = [], order = [], view = "", g = null, pic = null, k = 1, ox = 0, oy = 0, W = 0, H = 0, focus = 0, wheel = null, caps = null, ang = [0, 0], lastP = [0, 0], auto = true, mixing = null, wetHold = false;
  const S = { knob: [0, 1, 2, 3].map(() => [0, 0, 0, 0, 0]), fade: [1, 1, 1, 0.85], xf: 0, tempo: [0, 0], lit: new Float32Array(8), cue: [true, true, true, true], master: 0.8, mode: [0, 0], sync: [false, false], key: [true, true] };
  const KN = ["trim", "hi", "mid", "low", "filter"], KT = ["음량", "고음", "중음", "저음", "필터"];
  const covers = [null, null], lyr = [[], []], tiles = [null, null];
  let sayT = 0; const say = (s, ms = 900) => { $("say").textContent = s; $("say").classList.add("on"); clearTimeout(sayT); sayT = setTimeout(() => $("say").classList.remove("on"), ms); };
  const url = (p, v) => encodeURI(p).replace(/#/g, "%23").replace(/\?/g, "%3F") + (v ? "?v=" + v : ""), BASE = /\.pages\.dev$/i.test(location.hostname) ? "https://edos0077-create.github.io/playlist/" : "", SRC = /\.playlist-6r3\.pages\.dev$/i.test(location.hostname) ? BASE : ""; // 미리보기 주소에는 곡 목록·가사·그림이 없어 본 사이트 것을 가져온다
  const sid = (src) => { let h = 0x811c9dc5; for (const b of new TextEncoder().encode(src)) { h ^= b; h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16); };
  const html = (r) => /text\/html/.test(r.headers.get("content-type") || "");
  const away = (() => { try { return !window.top.location.href; } catch (_) { return true; } })(); // 다른 사이트(메타버스) 안에서 열리면 metaverse_hidden.json 의 곡을 뺀다
  const loaded = fetch(SRC + "playlist.json", { cache: "no-store" }).then((r) => r.json()).then((d) => { songs = d.tracks.filter((t) => !t.locked && !(away && t.metaHidden)).map((t) => ({ ...t, id: sid(t.src), name: t.title.replace(/_/g, " ") })); }).catch(() => { $("msg").textContent = "곡 목록을 불러오지 못했어요. 새로고침해 주세요."; });
  // 곡마다 장르와 빠르기: 미리 재어 둔 genres.json, 없는 새 곡은 한 번 틀 때 소리로 짐작해 이 기기에 기억한다
  const KINDS = ["댄스", "힙합", "발라드", "팝"], TINT = { 댄스: "#ff4bd8", 힙합: "#ffb02e", 발라드: "#4d9dff", 팝: "#3dff9e" }; let sheet = {}, heard = {}, grid = {}; try { heard = JSON.parse(localStorage.getItem("dj-genre")) || {}; } catch (_) {}
  const sheetOk = Promise.all([fetch("genres.json").then((r) => r.json()).then((j) => { sheet = j; }), fetch("beats.json").then((r) => r.json()).then((j) => { grid = j; })]).catch(() => {}), kindOf = (s) => sheet[s.id]?.[0] || heard[s.id] || "팝", bpmOf = (s) => bpms[s.id] || sheet[s.id]?.[1] || 0;
  function guess(d, i) { // 노랫말이 아주 빠르면 힙합, 박자 사이사이 높은 소리가 또렷하면 댄스
    const s = d.song; if (!s || sheet[s.id] || heard[s.id]) return; const w = d.wave, T = d.fps * 60 / d.bpm, N = w.length / 3; let hi = 0, n = 0; for (let t = d.b0 * d.fps + T / 2 + Math.ceil(N * 0.3 / T) * T; t < N * 0.8; t += T, n++) { let m = 0; for (let j = -3; j <= 4; j++) { const p = Math.round(t) + j; if (p > 1 && p < N) m = Math.max(m, w[p * 3 + 2] - w[(p - 2) * 3 + 2]); } hi += m; }
    const v = lyr[i].map((l, j, a) => [l.w.replace(/\(.*?\)|\s/g, "").replace(/[A-Za-z]{3}/g, "a").length, (a[j + 1]?.t || 0) - l.t]).filter(([c, t]) => c > 3 && t > 0.6 && t < 9).map(([c, t]) => c / t).sort((x, y) => x - y); heard[s.id] = v[Math.floor(v.length * 0.85)] >= 4.7 ? "힙합" : hi / Math.max(1, n) >= 55 ? "댄스" : hi / Math.max(1, n) < 28 ? "발라드" : "팝"; try { localStorage.setItem("dj-genre", JSON.stringify(heard)); } catch (_) {}
  }
  const parse = (x) => x.split(/\r?\n/).flatMap((l) => { const w = l.replace(/\[[^\]]*\]/g, "").trim(); return [...l.matchAll(/\[(\d+):(\d+(?:\.\d+)?)\]/g)].map((m) => ({ t: +m[1] * 60 + +m[2], w })); }).sort((a, b) => a.t - b.t);
  const lineAt = (i, t) => { let w = ""; for (const l of lyr[i]) { if (l.t > t) break; w = l.w; } return w; };

  let bpms = {}; try { bpms = JSON.parse(localStorage.getItem("dj-bpm")) || {}; } catch (_) {} // 한 번 튼 곡의 빠르기를 기억해 어울리는 다음 곡을 고른다
  async function put(i, s, play) {
    if (duel) duelEnd(false);
    const d = D[i]; d.play(false); kept[i] = false; covers[i] = null; lyr[i] = []; tiles[i] = null; d.want = s; S.tempo[i] = 0; loops[i] = 0; S.sync[i] = false;
    const im = new Image(); im.onload = () => { if (d.want === s) covers[i] = im; }; im.src = s.cover ? SRC + url(s.cover, s.v) : "cover.jpg";
    if (s.lrc) fetch(SRC + url(s.lrc, s.v)).then((r) => (r.ok && !html(r) ? r.text() : "")).then((x) => { if (d.want === s) lyr[i] = parse(x); }).catch(() => {});
    const h = await fetch(`${SRC}mr/${s.id}.json?v=${s.v}`).then((r) => (r.ok && !html(r) ? r.json() : null)).then((j) => j?.h).catch(() => null);
    let ok = false; try { ok = d.want === s && await d.load(s, BASE + url(s.src, s.v), h && `${BASE}mr/${s.id}.m4a?v=${h}`, sheet[s.id]?.[4] === s.v ? grid[s.id] : null, sheet[s.id]?.[3]); } catch (e) { console.warn(e); if (d.want === s) say("곡을 불러오지 못했어요. 다른 곡을 골라 주세요", 2200); }
    if (!ok) return false; bpms[s.id] = Math.round(d.bpm * 10) / 10; try { localStorage.setItem("dj-bpm", JSON.stringify(bpms)); } catch (_) {} tiles[i] = paintWave(d, i); setTimeout(() => { if (d.want === s && !d.loading) guess(d, i); }, 1500); d.seek(d.b0 > 6 ? 0 : d.b0); d.voc(S.fade[2]); if (play && power) d.play(true); return true;
  }
  const other = (i) => 1 - i, main = () => (S.xf > 0.5 ? 1 : 0);
  let qi = 0; const nextSong = () => { const on = D.map((d) => d.want); let s; do s = order[qi++ % order.length]; while (order.length > 2 && on.includes(s)); return s; };
  // 넘어가고 남은 쪽: 듣던 자리에 그대로 멈춰 두었다가 다시 넘어오면 이어서 나온다. 거의 끝난 곡만 새 곡으로 바꾼다
  const kept = [false, false]; function leave(i) { const d = D[i]; d.play(false); if (d.dur - d.now() < 30) put(i, nextSong()); else kept[i] = true; }
  // ── 자동 믹스: 박자를 맞춰 8초쯤 겹쳐서 넘긴다 ──
  function mix(quick) {
    if (bot) botEnd();
    if (med) { if (!duel && !med.now) { med.now = true; med.cur = null; } return; }
    rest = null;
    if (duel) duelEnd(false);
    const a = main(), b = other(a), A = D[a], B = D[b]; if (mixing || !B.song || B.loading) { if (!mixing) say("다음 곡을 준비하고 있어요"); return; }
    let r = A.bpm * A.rate / B.bpm; while (r > 1.42) r /= 2; while (r < 0.7) r *= 2; const sync = r > 0.86 && r < 1.17 && A.on; S.sync = [false, false];
    B.setRate(sync ? r : 1); if (!B.on && B.dur - B.now() < 20) B.seek(B.b0);
    if (sync && !B.on) { B.seek(barJoin(A, B)); }
    if (S.knob[b][3] < -0.5) setKnob(b, 3, 0); // 직접 섞느라 내려 둔 저음은 제자리로
    B.play(true); S.sync[b] = sync; mixing = { a, b, t: performance.now(), from: S.xf, dur: quick ? 5000 : 8000, low: [S.knob[0][3], S.knob[1][3]] }; say(sync ? "박자를 맞춰 섞는 중" : "다음 곡으로 넘어가는 중", 1600);
  }
  function mixStep(now) {
    if (!mixing) { const a = main(), A = D[a], left = (A.dur - A.now()) / (A.rate || 1); if (auto && !duel && !med && !bot && A.on && !A.held && left < 9.5 && left > 0.5 && !loops[a]) mix(); return; }
    const { a, b, t, from, dur, low } = mixing, x = clamp((now - t) / dur, 0, 1), to = b; setXf(from + (to - from) * (x * x * (3 - 2 * x)));
    if (x < 1) { D[b].knob("low", Math.min(low[b], x < 0.5 ? -0.8 : low[b])); D[a].knob("low", x < 0.5 ? low[a] : -0.8); return; } // 저음은 한쪽만 나오게
    D[a].knob("low", low[a]); D[b].knob("low", low[b]); mixing = null; S.sync[b] = false; focus = b; ease = b; leave(a);
  }
  let ease = -1; const loops = [0, 0];
  // ── SYNC: 다른 쪽 곡의 빠르기를 따라가고, 박자가 어긋난 만큼 살짝 당기거나 민다 ──
  function ratio(i) { const d = D[i], o = D[other(i)]; if (!d?.bpm || !o?.bpm) return 0; let r = o.bpm * o.rate / d.bpm; while (r > 1.42) r /= 2; while (r < 0.7) r *= 2; return r; }
  function gap(i) { // 두 곡의 박자가 어긋난 정도(초). 속도를 미는 동안에도 흔들리지 않게 '몇 번째 박인지'로 잰다
    const d = D[i], o = D[other(i)], beat = beatOf; let n = 1, r = o.bpm * o.rate / d.bpm; while (r > 1.42) { r /= 2; n *= 2; } while (r < 0.7) { r *= 2; n /= 2; }
    const x = beat(d) * Math.max(1, n) - beat(o) * Math.max(1, 1 / n); return (((x % 1) + 1.5) % 1 - 0.5) * 60 / (o.bpm * o.rate * Math.max(1, 1 / n)); }
  // ── A↔B 자동: 두 곡이 서서히 스며들듯 오간다. 다음 곡으로 갔다가, 한 번 되돌아왔다가, 다음 곡에 안착한다 ──
  // [시작 박, 끝 박, 갈 곳(0 지금 곡 · 1 다음 곡)] 사이사이 여덟 박은 한 곡만 온전히 들려준다
  const BLEND = [[0, 12, 1], [20, 32, 0], [40, 56, 1]], soft = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }; let duel = null, rest = null;
  const beatOf = (d) => d.beat(d.now()); function barJoin(A, B) { const m = ((beatOf(A) % 4) + 4) % 4; return Math.max(0, B.time(m + 4 * Math.round((beatOf(B) - m) / 4))); } // 마디의 첫 박끼리 겹치는 가장 가까운 자리
  function peak(d) { const w = d.wave, f = d.fps, last = d.dur * 0.7; let best = -1, at = d.b0; for (let x = Math.ceil(d.beat(d.dur * 0.15) / 4) * 4; d.time(x) < last; x += 4) { let m = 0; for (let j = Math.floor(d.time(x + 6) * f), e = d.time(x + 28) * f; j < e; j += 3) m += w[j * 3] || 0; if (m > best) { best = m; at = d.time(x); } } return at; } // 섞이면서 처음 들리게 될 스물두 박이 가장 풍성한 자리
  function duelEnd(done) {
    if (!duel) return; const { a, b } = duel; if (duel.f0 != null) { if (done) D[a].play(false); setKnob(a, 4, duel.f0); } duel = null; S.sync = [false, false]; [a, b].forEach((i) => { D[i].knob("low", S.knob[i][3]); D[i].voc(S.fade[2]); }); if (!done) return; setXf(b); focus = b; ease = b; if (bot) botNext(a, b); else if (med) { med.cur = null; med.tries = 0; put(a, fitSong(b)); } else leave(a);
  }
  function duelGo() {
    if (bot) return botGo();
    if (med) return medGo();
    if (duel) { duelEnd(false); rest = { from: S.xf, to: main(), t: performance.now() }; focus = main(); return say("A↔B 자동 멈춤"); } rest = null; if (mixing) endMix();
    const a = main(), b = other(a), A = D[a], B = D[b]; if (!A.song || !B.song || A.loading || B.loading) return say("다음 곡을 준비하고 있어요");
    const r = ratio(b); if (r < 0.78 || r > 1.28) return say("두 곡의 빠르기 차이가 너무 커요. 다른 곡을 골라 주세요", 2200);
    if (!A.on) A.play(true); if ((A.dur - A.now()) * A.bpm / 60 < 62) return mix(true); // 곡이 얼마 안 남았으면 보통 믹스로
    [a, b].forEach((i) => { if (S.knob[i][3] < -0.5) setKnob(i, 3, 0); if (loops[i]) { loops[i] = 0; D[i].setLoop(null); } }); setXf(a); ease = -1; S.sync = [b === 0, b === 1]; B.setRate(r); if (!B.on) { if (kept[b] ? B.dur - B.now() < 45 : B.now() < B.dur * 0.1 || B.now() > B.dur * 0.7) B.seek(peak(B)); B.play(true); } B.seek(barJoin(A, B));
    duel = { a, b, from: Math.ceil((beatOf(A) + 0.3) / 4) * 4, to: a }; say("A↔B 자동 시작", 1200);
  }
  function duelStep() {
    if (!duel) return; const { a, b } = duel, A = D[a], B = D[b]; if (!A.on || !B.on) { if (!med && !bot) return duelEnd(false); if (B.on) return duelEnd(true); duelEnd(false); return setXf(a); } if (A.held || B.held) return;
    const plan = duel.plan || BLEND, k = beatOf(A) - duel.from; if (k >= plan[plan.length - 1][1]) return duelEnd(true);
    if (duel.long) { // 길게 섞기: 새 곡이 저음 없이 스며들고, 한가운데 마디 첫 박에서 저음을 넘겨주고, 앞 곡은 얇아지며 빠진다. 새 곡의 목소리는 후렴과 함께 들어온다
      const u = clamp(k / duel.long, 0, 1), x = u < 0.25 ? 0.5 * soft(u / 0.25) : u < 0.6 ? 0.5 : 0.5 + 0.5 * soft((u - 0.6) / 0.4), lo = soft(k - duel.long / 2 + 0.5), v = [[a, lo, 1 - soft((u - 0.28) / 0.2)], [b, 1 - lo, soft((u - 0.6) / 0.2)]];
      setXf(b ? x : 1 - x); D[a].xf(1 - soft((u - 0.5) / 0.48)); D[b].xf(soft(u / 0.3)); focus = u > 0.5 ? b : a; duel.to = b; // 가운데서 소리가 꺼지지 않게 앞 곡은 끝까지 버티다 빠진다
      v.forEach(([i, cut, g]) => { const c = S.knob[i][3]; D[i].knob("low", c + (Math.min(c, -0.9) - c) * cut); D[i].voc(S.fade[2] * g); }); duel.f0 ??= S.knob[a][4]; setKnob(a, 4, duel.f0 + (0.5 - duel.f0) * soft((u - 0.5) / 0.5)); return;
    }
    let x = 0; for (const [p, q, to] of plan) if (k >= p) { const u = soft((k - p) / (q - p)); x = to ? u : 1 - u; duel.to = to ? b : a; }
    setXf(b ? x : 1 - x); focus = x > 0.5 ? b : a;
    // 저음과 목소리는 가운데에서 부드럽게 넘겨주어 둘이 부딪치지 않게 한다
    const lo = soft((x - 0.3) / 0.4), ga = 1 - soft((x - 0.3) / 0.35), gb = soft((x - 0.35) / 0.35);
    [[a, lo, ga], [b, 1 - lo, gb]].forEach(([i, cut, g]) => { const c = S.knob[i][3]; D[i].knob("low", c + (Math.min(c, -0.8) - c) * cut); D[i].voc(S.fade[2] * g); });
  }
  // ── 하이라이트 자동 믹스: 곡마다 가장 신나는 대목만 이어서 튼다. 빠르기와 마디를 맞춰 열여섯 박에 걸쳐 넘긴다 ──
  let med = null; const span = (d) => 16 * Math.max(2, Math.round(28 * d.bpm / 60 / 16)), bars = (x) => Math.ceil(x / 4) * 4, fits = (r) => r > 0.85 && r < 1.18;
  function fitSong(i) { const o = D[i]; for (let n = 0; n < order.length; n++) { const s = nextSong(), b = bpmOf(s); if (!b) return s; let r = o.bpm / b; while (r > 1.42) r /= 2; while (r < 0.7) r *= 2; if (fits(r)) return s; } return nextSong(); }
  const best = (i) => rank(i)[0].b * 4; function rank(i) { // 후렴 찾기: 소리가 꽉 차고, 막 커졌고, 되풀이되는 가사가 있는 대목의 첫 박
    const d = D[i], n = 60 / d.bpm, bar = 4 * n, w = d.wave, f = d.fps, N = Math.floor(d.beat(d.dur) / 4), e = [], len = span(d) / 4, cnt = {}, key = (l) => l.w.replace(/[^\p{L}\p{N}]/gu, "").toLowerCase(); lyr[i].forEach((l) => { const q = key(l); if (q.length > 3) cnt[q] = (cnt[q] || 0) + 1; });
    for (let b = 0; b < N; b++) { let m = 0, z = 0; for (let j = Math.floor(d.time(4 * b) * f), q = d.time(4 * b + 4) * f; j < q; j += 2, z++) m += (w[j * 3] || 0) + (w[j * 3 + 1] || 0) + (w[j * 3 + 2] || 0); e.push(m / Math.max(1, z)); }
    const top = Math.max(...e, 1e-6), avg = (a, b) => { let m = 0; for (let j = a; j < b; j++) m += e[j] || 0; return m / (b - a) / top; }; const o = [];
    for (let b = 4; b + len < N - Math.ceil(18 / bar) || b === 4; b++) { const t = d.time(4 * b), te = d.time(4 * (b + len)), ls = lyr[i].filter((l) => l.t >= t - n && l.t < te && l.w), rep = ls.length ? ls.filter((l) => cnt[key(l)] > 1).length / ls.length : 0, v = avg(b, b + len) + 0.5 * Math.max(0, avg(b, b + 2) - avg(b - 2, b)) + 0.3 * rep; o.push({ b, v }); }
    o.sort((x, y) => y.v - x.v); o.lead = (b, n) => avg(Math.max(0, b - n), b); return o;
  }
  function gate(i) { // 섞어 들어갈 후렴: 신나는 대목들 가운데, 그 앞 네 마디도 비어 있지 않아 이어받는 동안 소리가 꺼지지 않는 곳
    const R = rank(i); return R.filter((q) => q.v > R[0].v * 0.8 && q.b >= 8).map((q) => [q.v / R[0].v + 0.9 * R.lead(q.b, 4) + 0.3 * R.lead(q.b, 8), q.b * 4]).sort((x, y) => y[0] - x[0])[0]?.[1] ?? R[0].b * 4;
  }
  function medGo() {
    if (bot) botEnd();
    if (med) { med = null; if (duel) { duelEnd(false); rest = { from: S.xf, to: main(), t: performance.now() }; focus = main(); } return say("하이라이트 믹스 멈춤"); }
    const a = main(), A = D[a]; if (!A.song || A.loading) return say("곡을 준비하고 있어요"); if (duel) duelEnd(false); if (mixing) endMix(); rest = null; setXf(a);
    med = { cur: null, out: 0, tries: 0, now: A.on }; if (!A.on) { A.seek(A.time(best(a))); A.play(true); } say("하이라이트 자동 믹스 시작", 1400);
  }
  function medStep() {
    if (!med || duel || mixing) return; const a = main(), b = other(a), A = D[a], B = D[b]; if (!A.song || A.loading || A.held || !A.on) return; const at = beatOf(A);
    if (med.cur !== A.song) { med.cur = A.song; med.out = med.now ? bars(at + 1) : bars(at + span(A) - 2); med.now = false; }
    med.out = Math.min(med.out, Math.floor((A.beat(A.dur) - 18) / 4) * 4); const k = at - med.out; if (loops[a]) return;
    if (!B.song || B.loading) { if (k >= 0) med.out = bars(at + 1); return; }
    const r = ratio(b), ok = fits(r); if (!ok && med.tries < 4) { med.tries++; if (k > -8) med.out = bars(at + 8); put(b, fitSong(a)); return; } // 빠르기가 안 맞으면 미리 다른 곡으로 바꿔 둔다
    if (k < 0) return; const p = Math.max(0, best(b) - (ok ? 16 : 8)), v = ok ? r : 1, e = k * 60 / (A.bpm * A.rate);
    [a, b].forEach((i) => { if (S.knob[i][3] < -0.5) setKnob(i, 3, 0); }); if (loops[b]) { loops[b] = 0; B.setLoop(null); } ease = -1; S.sync = [false, false]; kept[b] = false; B.setRate(v); B.seek(B.time(p) + e * v); B.play(true); S.sync[b] = ok;
    duel = { a, b, from: med.out, to: a, plan: [[0, ok ? 16 : 8, 1]] }; say(`다음: ${B.song.name}`, 1800);
  }
  // ── 자동 MIX: 곡을 섞어 골라 알아서 디제잉한다 ──
  // 곡마다 가장 신나는 두 대목을 찾아 핫큐로 찍고, 화음이 이어지는 자리로 점프하거나 반복을 쌓았다가 돌아오고,
  // 다음 곡과 빠르기·음이 얼마나 어울리는지 따져 넘기는 방법을 고른다. 노랫말 한가운데서는 자르지 않는다
  const FLOWS = [["지금 곡에서 이어 가기", null, "어울리는 곡을 골고루"], ["댄스 섞어 듣기", "댄댄힙발", "댄스 · 댄스 · 힙합 · 발라드"], ["신나게 달리기", "댄댄댄힙", "댄스 · 댄스 · 댄스 · 힙합"], ["힙합 파티", "힙댄힙팝", "힙합 · 댄스 · 힙합 · 팝"], ["점점 신나게", "발팝힙댄댄", "발라드 · 팝 · 힙합 · 댄스"], ["잔잔하게", "발팝발발", "발라드 · 팝 · 발라드"]], MIXED = ["댄댄힙발", "댄힙댄팝", "팝댄댄힙", "힙팝댄발", "팝힙댄댄"]; let flow = 0; try { flow = clamp(+localStorage.getItem("dj-flow") || 0, 0, FLOWS.length - 1); } catch (_) {}
  const deal = () => [...(FLOWS[flow][1] || MIXED[Math.floor(Math.random() * MIXED.length)])].map((c) => KINDS.find((k) => k[0] === c));
  function pick(i) { // 흐름에 맞는 장르에서, 아직 안 나온 곡 가운데 빠르기가 맞는 곡을 먼저 고른다
    if (rig.next) { const s = rig.next; rig.next = null; return s; } if (!bot.line.length) bot.line = deal(); const want = bot.line.shift(), o = D[i], busy = D.map((d) => d.want), pool = order.filter((s) => !busy.includes(s) && !bot.past.has(s)); let list = pool.filter((s) => kindOf(s) === want); if (!list.length) { order.forEach((s) => { if (kindOf(s) === want) bot.past.delete(s); }); list = order.filter((s) => kindOf(s) === want && !busy.includes(s)); } if (!list.length) list = pool.length ? pool : order.filter((s) => !busy.includes(s));
    // 빠르기 차이 · 음의 어울림(반음까지는 옮겨 맞춘다)을 점수로 매겨 가장 잘 이어질 곡을 고른다
    const mine = o.har ? o.har.key + o.semi : (sheet[o.want?.id]?.[2] ?? 0) + o.semi, mark = (s) => { const b = bpmOf(s), k = sheet[s.id]?.[2]; let r = b && o.bpm ? o.bpm / b : 1.5; while (r > 1.42) r /= 2; while (r < 0.7) r *= 2; return Math.abs(Math.log(r)) * 14 + (Math.abs(Math.log(r)) > 0.09 ? 2 : 0) + (k == null ? 0.8 : tuneTo(mine, k).cost * 0.4) + Math.random() * 0.7; }, s = list.map((s) => [mark(s), s]).sort((x, y) => x[0] - y[0])[0][1]; bot.past.add(s); return s;
  }
  let bot = null; const total = (d) => d.beat(d.dur), beatAt = (d, x) => d.time(x);
  const TAG = { ready: "곡 듣는 중", play: "하이라이트", jump: "점프", loop: "반복 쌓기", cue: "핫큐", blend: "부드럽게 섞기", trade: "A↔B 주고받기", drop: "쌓았다가 터뜨리기", scratch: "스크래치", echo: "여운으로 넘기기" };
  const tag = (k) => { bot.tag = k; bot.log.push([+bot.clock.toFixed(2), k]); if (bot.log.length > 200) bot.log.shift(); };
  function botGo(n) {
    if (bot && n == null) return botEnd("자동 MIX 멈춤"); if (n != null) { flow = n; try { localStorage.setItem("dj-flow", n); } catch (_) {} if (bot) botEnd(); } if (med) med = null; if (duel) duelEnd(false); if (mixing) endMix(); rest = null;
    const a = main(), A = D[a]; if (!A?.song || A.loading) return say("곡을 준비하고 있어요");
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; } qi = 0;
    setXf(a); focus = a; bot = { cur: null, tag: "ready", clock: 0, log: [], mode: S.mode.slice(), first: true, songs: 0, line: deal(), past: new Set([A.song]) }; if (bot.line[0] === kindOf(A.song)) bot.line.shift(); else if (flow) bot.hurry = true; else { const j = bot.line.indexOf(kindOf(A.song)); if (j >= 0) bot.line = bot.line.slice(j + 1); } put(other(a), pick(a));
    if (!A.on) { A.seek(beatAt(A, Math.max(0, best(a) - 16))); A.play(true); } say(`자동 MIX 시작 · ${FLOWS[flow][0]}`, 2000);
  }
  function botEnd(msg) {
    if (!bot) return; const m = bot.mode; free(0); free(1); if (bot.rise) D[bot.rise.b].knob("low", S.knob[bot.rise.b][3]); bot = null; if (duel) { duelEnd(false); rest = { from: S.xf, to: main(), t: performance.now() }; } S.sync = [false, false]; S.mode = m; focus = main(); [0, 1].forEach((i) => { S.tempo[i] = 0; if (i !== focus) D[i].play(false); }); ease = focus; if (msg) say(msg);
  }
  function free(i) { if (bot?.scr) { D[bot.scr.i].hold(null); bot.scr = null; D.forEach((d) => d.voc(S.fade[2])); } if (loops[i]) { loops[i] = 0; D[i].setLoop(null); } if (bot?.sweep?.i === i) { setKnob(i, 4, bot.sweep.v0); bot.sweep = null; } if (bot?.wet === i) { E.echo(false); bot.wet = null; } }
  const press = (i, m, j) => { S.mode[i] = m; S.lit[j] = 1; who[j] = i; }, loop = (i, n) => { press(i, 3, LEN.indexOf(n)); if (loops[i] !== n) setLoop(i, n); };
  const rig = {}, jig = (list, last) => list.filter((q) => !rig.via || (rig.via + rig.mid).includes(q[0]) || !list.some((o) => (rig.via + rig.mid).includes(o[0]))).map(([k, v, x]) => [k, v + Math.random() * 0.3 - (k === last ? 0.5 : 0), x]).sort((x, y) => y[1] - x[1])[0]; // 가장 어울리는 것을 고르되 같은 기술만 되풀이하지 않는다
  const same = (d, x, y) => { const h = d.har?.chords; if (!h) return 0.4; let n = 0; for (let j = 0; j < 8; j++) n += h[x + j] === h[y + j] && h[x + j] != null; return n / 8; }; // 이어질 화음과 건너뛴 자리의 화음이 닮은 정도
  const sung = (i, x) => { const t = beatAt(D[i], x); return lyr[i].some((l) => l.w && l.t > t - 1.8 && l.t < t - 0.15); }, cut = (i, x, lo) => [x, x + 8, x - 8, x + 16].find((y) => y >= lo && !sung(i, y)) ?? x;
  const fifth = (x, y) => { const n = (((y - x) * 7) % 12 + 12) % 12; return Math.min(n, 12 - n); }; // 두 음이 다섯도 고리에서 떨어진 칸 수 (0·1이면 잘 어울린다)
  function tuneTo(x, y) { return [0, 1, -1].map((n) => ({ n, q: fifth(x, y + n), cost: Math.max(0, fifth(x, y + n) - 1) + (n ? 0.6 : 0) })).sort((p, q) => p.cost - q.cost)[0]; }
  const keyOf = (i) => D[i].har?.key ?? sheet[D[i].want?.id]?.[2] ?? null;
  function match(a, b) { const x = keyOf(a), y = keyOf(b); if (x == null || y == null) return 2; const m = tuneTo(x + D[a].semi, y); if (S.key[b] && !D[b].on) D[b].setKey(m.n); return m.q; } // 새 곡을 반음 안에서 옮겨 앞 곡의 음에 맞춘다
  function enter(a, b, p, ok) { // 다음 곡을 박자에 맞춰 들인다
    const A = D[a], B = D[b], r = ok ? ratio(b) : 1, x = beatOf(A), e = (x - Math.floor(x + 0.02)) / (A.bpm * A.rate / 60); free(b); if (S.knob[b][3] < -0.5) setKnob(b, 3, 0); ease = -1; S.sync = [false, false]; kept[b] = false; S.tempo[b] = 0; B.setRate(r); B.seek(Math.max(0, beatAt(B, p) + clamp(e, 0, 0.2) * r)); B.play(true); S.sync[b] = ok;
  }
  function land(a, b) { free(a); bot.rise = null; D[b].knob("low", S.knob[b][3]); D[a].play(false); S.sync = [false, false]; setXf(b); focus = b; ease = b; botNext(a, b); }
  function botNext(a, b) { bot.cur = null; bot.free = false; bot.ride = null; S.mode[b] = 2; put(a, pick(b)); }
  function* till(a, x) { while (bot.clock < x) { yield Math.min(bot.clock + 4, x); } }
  function* botPlay(a) {
    const A = D[a], b = other(a), B = D[b], seg = rig.seg || (A.bpm > 100 ? 64 : 32), N = total(A), R = rank(a), c1 = R[0].b * 4, c2 = (R.find((q) => Math.abs(q.b * 4 - c1) >= seg && q.b * 4 + seg + 40 < N) || {}).b * 4, pos = () => Math.round(beatOf(A)), room = N - 44; let from = pos();
    const hurry = bot.hurry; bot.hurry = false; bot.cues = []; [c1, c2].forEach((x, j) => { if (x >= 0) bot.cues[j] = beatAt(A, x); }); S.mode[a] = 2; if (++bot.songs > 1) say(`지금: ${A.song.name}`, 1600);
    if (!hurry && bot.first && Math.abs(from - c1) > 16 && A.on) { bot.first = false; yield* till(a, Math.ceil((from + 1) / 4) * 4 + 8); press(a, 2, 0); tag("cue"); goTo(a, bot.cues[0]); say("핫큐: 신나는 대목으로"); from = c1; } bot.first = false;
    if (from < c1 && c1 - from <= 32) from = c1; tag("play");
    const until = (x) => bot.clock + (x - pos()); let x = hurry ? Math.min(Math.ceil((from + 1) / 4) * 4 + 24, Math.floor(room / 4) * 4) : Math.min(cut(a, Math.ceil(from / 4) * 4 + seg, from + 24), Math.max(from + 16, Math.floor(room / 4) * 4)); if (!hurry) { yield* till(a, until(x));
    // 가운데: 다른 신나는 대목으로 점프 · 반복을 쌓았다가 핫큐로 돌아오기 · 그대로 이어 가기
    const v = (y) => (R.find((q) => q.b === Math.round(y / 4))?.v || 0) / R[0].v, list = [["loop", 0.62 + 0.35 * same(A, x, c1)], ["cue", 0.55 + 0.35 * same(A, x, c1)]]; if (c2 >= 0 && Math.abs(c2 - x) > 8) list.push(["jump", v(c2) * 0.7 + 0.4 * same(A, x, c2), c2]); if (x + seg < room) list.push(["play", v(x) * 1.05]);
    const [mid, , to] = jig(list, bot.mid); bot.mid = mid; tag(mid);
    if (mid === "loop") { for (const [n, w] of [[4, 8], [2, 4], [1, 2], [0.5, 2]]) { const t = Math.round(bot.clock); loop(a, n); yield t + w; } free(a); press(a, 2, 0); goTo(a, bot.cues[0]); say("핫큐로 돌아오기"); }
    if (mid === "cue") { for (let j = 0; j < 4; j++) { const t = Math.round(bot.clock); press(a, 2, 0); goTo(a, bot.cues[0]); if (j < 3) yield t + (j < 2 ? 2 : 1); } say("핫큐 두드리기"); }
    if (mid === "jump") { press(a, 4, to > x ? 7 : 0); goTo(a, beatAt(A, to)); say(`점프 ${to > x ? "▶" : "◀"} 다른 하이라이트로`); }
    const back = Math.round(bot.clock); yield back + 4; tag("play"); x = Math.min(cut(a, Math.round(pos() / 4) * 4 + seg - 4, pos() + 16), Math.floor(room / 4) * 4); if (x < pos() + 8) x = Math.ceil((pos() + 1) / 4) * 4; }
    { const end = until(x); yield* till(a, Math.max(bot.clock, end - 32)); const r = B.song && !B.loading ? ratio(b) / (A.rate || 1) : 1, far = Math.abs(Math.log(r)); if (far > 0.02 && far < 0.3) bot.ride = clamp((1 / Math.sqrt(r) - 1) / 0.08, -1.7, 1.7); yield* till(a, end); if (bot.ride != null) for (let n = 0; n < 6 && Math.abs(A.rate - 1 - bot.ride * 0.08) > 0.012; n++) yield bot.clock + 4; } // 넘기기 전에 두 곡의 빠르기를 가운데로 모은다. 많이 다르면 여러 마디에 걸쳐 천천히
    while (!B.song || B.loading) { if (N - beatOf(A) < 44) loop(a, 8); const t = Math.round(bot.clock) + 8; yield t; } if (loops[a]) free(a);
    // 넘기기: 보통은 길게 스며들듯 섞는다. 음까지 닮았으면 가끔 주고받고, 가끔은 반복을 쌓았다가 후렴으로 터뜨리고, 빠르기가 다르면 여운을 남기고 넘긴다
    bot.ride = null; const ok = fits(ratio(b)), q = match(a, b), left = N - beatOf(A), e = gate(b), len = e >= 32 && left > 36 ? 32 : 16;
    const [k] = jig(ok ? [["blend", 1.15 - (q > 2 ? 0.25 : 0) - (left < len + 4 || e < 16 ? 9 : 0)], ["trade", 0.8 - (q > 1 ? 0.6 : 0) - (left < 50 || e < 44 ? 9 : 0)], ["drop", 0.75 + (q > 2 ? 0.3 : 0) - (e < 16 ? 0.3 : 0)], ["scratch", 1 - (e < 16 || left < 24 ? 9 : 0)], ["echo", 0.1]] : [["echo", 1]], bot.via); bot.via = k; tag(k); say(`${TAG[k]} · ${kindOf(B.song)} · ${B.song.name}`, 2200);
    if (k === "blend" || k === "trade") { const plan = k === "blend" ? [[0, len, 1]] : [[0, 8, 1], [16, 24, 0], [32, 44, 1]], f = Math.round(beatOf(A)); enter(a, b, Math.max(0, e - plan[plan.length - 1][1]), true); duel = { a, b, from: f, to: a, plan, long: k === "blend" ? len : 0 }; return; }
    bot.free = true; const t0 = Math.round(bot.clock);
    if (k === "drop") { // 새 곡은 저음을 빼고 밑에서 서서히 올라오고, 앞 곡은 반복이 짧아지며 얇아지다가 새 곡의 후렴 첫 박에서 바뀐다
      if (ok) { enter(a, b, Math.max(0, e - 16), true); B.knob("low", -0.9); bot.rise = { b, t: t0, n: 16 }; } bot.sweep = { i: a, v0: S.knob[a][4], t: t0, n: 16 }; let t = t0; for (const [n, w] of [[4, 8], [2, 4], [1, 2], [0.5, 2]]) { if (n < 1) S.sync = [false, false]; loop(a, n); t += w; yield t; } if (!ok) enter(a, b, e, false); return land(a, b); }
    if (k === "scratch") { // 새 곡 후렴의 첫 박을 핫큐로 두드리다가, 박자에 맞춰 긁고, 후렴 첫 박에서 넘어간다. 앞 곡은 계속 흐르며 저음이 빠진다
      const at = beatAt(B, e), one = 60 / (A.bpm * A.rate); enter(a, b, e, true); S.sync[b] = false; B.play(false); B.seek(at); bot.rise = { b, t: t0, n: 4, to: 0.5 }; bot.sweep = { i: a, v0: S.knob[a][4], t: t0, n: 16, to: 0.5 };
      for (const n of [0, 2, 4, 6, 7]) { yield t0 + n; B.seek(at); B.play(true); press(b, 2, 0); yield t0 + n + 0.8; B.play(false, 0.04); } if (g.decks.length < 2) focus = b;
      yield t0 + 8; B.seek(at); bot.scr = { i: b, at, t: t0 + 8, one }; yield t0 + 12; S.fade[2] > 0.5 && D[a].voc(0); loop(a, 1); yield t0 + 16; bot.scr = null; B.hold(null); D[a].voc(S.fade[2]); enter(a, b, e, true); return land(a, b); }
    E.echo(true, 45 / (A.bpm * A.rate)); bot.wet = a; press(a, 1, 1); bot.sweep = { i: a, v0: S.knob[a][4], t: t0, n: 5 }; yield t0 + 4; A.play(false, 0.25); yield t0 + 5; E.echo(false); bot.wet = null; yield t0 + 6; enter(a, b, Math.max(0, e - 16), false); land(a, b); // 앞 곡의 메아리가 남아 있는 사이에 새 곡이 첫 박부터 시작한다
  }
  function botStep() {
    if (!bot) return; const now = performance.now(), dt = (now - (bot.at || now)) / 1000; bot.at = now; if (duel || mixing) return; const a = bot.free ? bot.a : main(), A = D[a]; if (!A.song || (A.loading && !bot.free) || A.held || (!A.on && !bot.free)) return;
    if (dt > 0.8 && bot.cur) { const f = bot.free; free(a); if (f) { if (!A.on || D[other(a)].on) return land(a, other(a)); bot.free = false; } bot.cur = null; } // 화면이 꺼졌다 돌아왔으면 지금 자리에서 다시 짠다
    if (!bot.free && bot.cur !== A.song) { bot.cur = A.song; bot.a = a; bot.clock = beatOf(A); bot.was = bot.clock; bot.next = -1e9; bot.run = botPlay(a); }
    else { const v = A.bpm * A.rate / 60, want = dt * v, x = beatOf(A); let d = x - bot.was; bot.was = x; if (!A.on) d = want; else d -= Math.round((d - want) * 2) / 2; bot.clock += d; } // 반복·점프로 자리가 튀어도 박자는 끊기지 않게 센다
    if (bot.ride != null && ease !== a) { const t = S.tempo[a], n = bot.ride - t; if (Math.abs(n) > 0.004) { S.tempo[a] = t + clamp(n, -dt * 0.12, dt * 0.12); A.setRate(1 + S.tempo[a] * 0.08); } }
    if (bot.rise) { const x = (bot.rise.to || 0.42) * soft((bot.clock - bot.rise.t) / bot.rise.n); setXf(bot.rise.b ? x : 1 - x); }
    if (bot.scr) { const { i, at, t, one } = bot.scr, x = bot.clock - t, n = x < 4 ? 1 : 2, u = (x * n) % 1; D[i].hold(at + one * (n === 1 ? 0.42 : 0.26) * Math.sin(Math.PI * u) ** 1.4); } // 앞으로 밀었다 당기기: 처음엔 한 박에 한 번, 나중엔 두 번
    if (bot.sweep) setKnob(bot.sweep.i, 4, bot.sweep.v0 + ((bot.sweep.to || 0.72) - bot.sweep.v0) * clamp((bot.clock - bot.sweep.t) / bot.sweep.n, 0, 1) ** 1.3);
    for (let n = 0; bot && !duel && bot.run && bot.clock >= bot.next && n < 8; n++) { const run = bot.run, q = run.next(); if (!bot || bot.run !== run) break; if (q.done) { bot.run = null; break; } bot.next = q.value; }
  }
  const pace = (d) => { const t = d.now(); return d.map && t > d.map[0] + 2 ? clamp((d.beat(t + 2) - d.beat(t - 2)) * 15 / d.bpm, 0.94, 1.06) : 1; }; // 곡 안에서 빠르기가 흔들리는 정도
  function follow() { duelStep(); medStep(); botStep(); if (rest) { const x = soft((performance.now() - rest.t) / 1500); setXf(rest.from + (rest.to - rest.from) * x); if (x === 1) rest = null; } for (const i of [0, 1]) { if (!S.sync[i]) continue; const d = D[i], o = D[other(i)], r = ratio(i); if (!r || d.held) continue; const e = d.on && o.on && !o.held && d.v > 0.5 && o.v > 0.5 ? gap(i) : 0; const v = r * pace(o) / pace(d) * (1 - clamp(e * 0.7, -0.025, 0.025)); if (Math.abs(v - d.rate) > 0.00005) d.setRate(v); } }
  function syncOn(i) {
    if (S.sync[i]) { S.sync[i] = false; S.tempo[i] = clamp((D[i].rate - 1) / 0.08, -1, 1); say("SYNC 꺼짐"); return; }
    const r = ratio(i); if (!r) return say("두 곡이 모두 준비되면 맞출 수 있어요"); if (r < 0.78 || r > 1.28) return say("두 곡의 빠르기 차이가 너무 커요", 1500);
    S.sync = [i === 0, i === 1]; ease = -1; const d = D[i]; d.setRate(r); if (d.on && D[other(i)].on) d.seek(Math.max(0, d.now() - gap(i) * r)); say(`${"AB"[other(i)]} 박자에 맞췄어요`);
  }
  // ── 핫큐: 곡마다 여덟 자리. 가까운 박자에 붙여 저장하고, 틀고 있을 때는 박자를 잃지 않게 건너뛴다 ──
  let cues = {}; try { cues = JSON.parse(localStorage.getItem("dj-cue")) || {}; } catch (_) {}
  const cueOf = (i) => { const q = (D[i]?.song && cues[D[i].song.id]) || []; return bot?.cues && bot.a === i && !q.some((x) => x != null) ? bot.cues : q; }, keep = () => { try { localStorage.setItem("dj-cue", JSON.stringify(cues)); } catch (_) {} };
  const near = (d, t) => clamp(d.time(Math.round(d.beat(t))), 0, d.dur - 1);
  function goTo(i, t) { const d = D[i], n = d.now(); d.setLoop(null); loops[i] = 0; d.seek(clamp(d.on ? t + n - near(d, n) : t, 0, d.dur - 0.5)); }
  function hotcue(i, j) { const d = D[i], id = d.song.id, a = cues[id] ||= []; if (a[j] == null) { a[j] = +near(d, d.now()).toFixed(3); keep(); say(`핫큐 ${j + 1} 저장 ${time(a[j])}`); return false; } goTo(i, a[j]); return true; }
  function setLoop(i, n) { const d = D[i]; if (!n || loops[i] === n) { loops[i] = 0; d.setLoop(null); return say("반복 끝"); } const x = loops[i] ? Math.round(d.beat(d.loop[0])) : Math.floor(beatOf(d) + 0.12), s = loops[i] ? d.loop[0] : Math.max(0, d.time(x)); loops[i] = n; d.setLoop([s, Math.min(d.dur - 0.05, d.time(x + n))]); say(`${n === 0.5 ? "반" : n} 박 반복`); }
  const padName = (i, j) => [PN[j], FN[j], cueOf(i)[j] != null ? time(cueOf(i)[j]) : "비었음", j < 7 ? (LEN[j] === 0.5 ? "반 박" : LEN[j] + "박") : "해제", (JUMP[j] < 0 ? "◀" : "") + Math.abs(JUMP[j]) + (JUMP[j] > 0 ? "▶" : ""), DN[j], IN[j], XN[j]][S.mode[i]];
  // ── 믹스 녹음 ──
  let rec = null;
  function record() {
    if (rec) return rec.r.stop(); const M = window.MediaRecorder; if (!M || !E.tape) return say("이 브라우저에서는 녹음할 수 없어요", 1800);
    const type = ["audio/mp4;codecs=mp4a.40.2", "audio/webm;codecs=opus", "audio/mp4"].find((t) => M.isTypeSupported(t)) || "", r = new M(E.tape.stream, { ...(type && { mimeType: type }), audioBitsPerSecond: 192000 }), parts = [];
    r.ondataavailable = (e) => { if (e.data.size) parts.push(e.data); }; r.onerror = () => say("녹음이 멈췄어요", 1800);
    r.onstop = () => { const sec = (performance.now() - rec.t) / 1000; rec = null; if (!parts.length) return say("녹음된 소리가 없어요", 1800); const b = new Blob(parts, { type: r.mimeType || type }), n = new Date(), p = (v) => String(v).padStart(2, "0"); take = new File([b], `바니DJ_${p(n.getMonth() + 1)}${p(n.getDate())}_${p(n.getHours())}${p(n.getMinutes())}.${/mp4/.test(b.type) ? "m4a" : "webm"}`, { type: b.type }); if (takeUrl) URL.revokeObjectURL(takeUrl); takeUrl = URL.createObjectURL(take); $("takeA").src = takeUrl; $("takeT").textContent = `${time(sec)} 동안 녹음했어요`; $("takeS").hidden = !(navigator.canShare && navigator.canShare({ files: [take] })); $("take").showModal(); };
    r.start(1000); rec = { r, t: performance.now() }; say("녹음 시작");
  }
  let take = null, takeUrl = "";
  $("takeD").addEventListener("click", () => { const a = document.createElement("a"); a.href = takeUrl; a.download = take.name; document.body.append(a); a.click(); a.remove(); });
  $("takeS").addEventListener("click", () => navigator.share({ files: [take] }).catch(() => {}));
  $("take").addEventListener("close", () => $("takeA").pause());
  addEventListener("beforeunload", (e) => { if (rec) { e.preventDefault(); e.returnValue = ""; } });
  function setXf(v) { S.xf = clamp(v, 0, 1); if (!E) return; D[0].xf(Math.cos(S.xf * Math.PI / 2)); D[1].xf(Math.sin(S.xf * Math.PI / 2)); }
  function toggle(i) { const d = D[i]; if (!d?.song) return say("곡을 불러오는 중이에요"); if (d.now() > d.dur - 0.3) d.seek(0); d.play(!d.on, d.on ? 0.25 : 0); if (d.on && S.sync[i] && D[other(i)].on) d.seek(Math.max(0, d.now() - gap(i) * d.rate)); if (d.on && D[other(i)].on === false && main() !== i) { setXf(i); } }
  // 되감기: 판을 뒤로 휙 돌린 뒤 핫큐 1 (없으면 여덟 마디 앞)부터 다시 튼다
  function rewind(i) { const d = D[i]; if (!d.song || d.loading || !d.on || d.spun) return; if (mixing) endMix(); const s = d.song, at = cueOf(i)[0] ?? Math.max(d.b0, near(d, d.now()) - 32 * 60 / d.bpm); loops[i] = 0; d.setLoop(null); d.send({ spin: true }); d.spun = setTimeout(() => { d.spun = 0; if (d.song !== s || !d.on || d.held) return; d.seek(at); d.play(true); }, 1700); }
  const who = [0, 0, 0, 0, 0, 0, 0, 0]; // 단추 불은 누른 쪽 플레이어에만 켠다
  function pad(i, j, on, m = S.mode[i]) {
    if (!E) return; const d = D[i]; if (on) { S.lit[j] = 1; who[j] = i; }
    if (m === 5) { if (on && E.hit.drum(j) === false) say("소리를 준비하고 있어요. 다시 눌러 주세요"); return; }
    if (m === 7) { // EDM: 앞 넷은 효과, 뒤 넷은 누르는 동안 울리는 신스 화음 (곡의 1·5·6·4도)
      if (!on) return j > 3 && E.hit.synthOff(j - 4); const k = d.on && d.song ? i : D[other(i)].on ? other(i) : i, s = D[k], h = s.har; if (j > 3 && s.on && !h) return say("곡의 음을 듣고 있어요. 잠깐만요");
      const key = h ? h.key : 0, shift = h ? h.cents / 100 + (S.key[k] ? s.semi : 12 * Math.log2(s.rate)) : 0, one = 60 / ((s.on && s.bpm * s.rate) || 128), at = s.on ? beatOf(s) : 0, left = s.on ? 4 - ((at % 4) + 4) % 4 : 4;
      if ([() => E.hit.rise(key, (left < 2.5 ? left + 4 : left) * one), () => E.hit.drop(key, shift), E.hit.laser, () => E.hit.siren("raid")][j]?.() === false || (j > 3 && E.hit.synth(j - 4, key, shift, s.on ? one : 0, (((at % 1) + 1) % 1) * one) === false)) say("소리를 준비하고 있어요. 다시 눌러 주세요"); return;
    }
    if (m === 6) { // 악기: 지금 나오는 곡의 음에 맞춘다
      if (!on) return; const k = d.on && d.song ? i : D[other(i)].on ? other(i) : i, s = D[k], h = s.har; if (s.on && !h) return say("곡의 음을 듣고 있어요. 잠깐만요");
      const b = h ? clamp(Math.floor(s.beat(s.now() + 0.07 * s.rate)), 0, h.chords.length - 1) : 0;
      if (E.hit.inst(j, h ? h.key : 0, h && s.on ? h.chords[b] : 0, h ? h.cents / 100 + (S.key[k] ? s.semi : 12 * Math.log2(s.rate)) : 0) === false) say("소리를 준비하고 있어요. 다시 눌러 주세요"); return;
    }
    if (m > 1) { if (!on || !d.song || d.loading) return; if (m === 2) return hotcue(i, j); if (m === 3) return setLoop(i, LEN[j] || 0); goTo(i, near(d, d.now()) + JUMP[j] * 60 / d.bpm); return; }
    const q = d.on && d.song ? d : D[other(i)].on ? D[other(i)] : null, beat = q ? 60 / (q.bpm * q.rate) : 60 / 129, phase = q ? ((beatOf(q) % 1 + 1) % 1) * beat : 0;
    if (!m) { if (!on) return; if (j > 5) return myPad(j - 6); if (!j) { const at = blow = performance.now(); setTimeout(() => { if (blow === at && held.has(0)) E.hit.hornLong(); }, 320); } if ((j ? E.hit.cry(["copKR", "copUS", "medKR", "medUS", "fire"][j - 1]) : E.hit.horn()) === false) say("소리를 준비하고 있어요. 다시 눌러 주세요"); return; }
    if (j === 0) { if (on) rewind(i); }
    else if (j === 1) { wetHold = on; E.echo(on, 45 / (d.bpm * d.rate || 120)); }
    else if (j === 2) { if (on) { d.back = d.on; if (d.on) d.play(false, 0.9); } else if (d.back) d.play(true, 0.25); }
    else if (j === 5) reverse(i, on);
    else E.fx[{ 3: "gate", 4: "flange", 6: "hall", 7: "deep" }[j]](on, beat, phase);
  }
  // 리버스: 누르는 동안 거꾸로 돌다가, 떼면 원래 나오고 있었을 자리로 돌아와 박자를 잃지 않는다
  function reverse(i, on) {
    const d = D[i]; if (on) { if (!d.on || !d.song || d.held || d.spun) return; d.rv = { s: d.song, p: d.now(), t: performance.now() }; d.send({ rev: -1 }); return; }
    const v = d.rv; if (!v) return; d.rv = null; d.send({ rev: 1 }); if (d.song !== v.s || !d.on) return;
    let t = v.p + (performance.now() - v.t) / 1000 * d.rate; if (d.loop) t = d.loop[0] + (t - d.loop[0]) % (d.loop[1] - d.loop[0]); d.seek(clamp(t, 0, d.dur - 0.5));
  }
  // ── 내 소리: 빈 단추를 누르면 마이크로 4초까지 녹음하고, 다시 누르면 나온다. 이 기기에만 저장한다 ──
  const mine = [null, null]; let mic = null;
  const mineKey = (n) => `dj-mine-${n}`;
  function loadMine() { [0, 1].forEach((n) => { let u = null; try { u = localStorage.getItem(mineKey(n)); } catch (_) {} if (u && !mine[n]) fetch(u).then((r) => r.arrayBuffer()).then((b) => E.clip(b)).then((q) => { mine[n] = q; }).catch(() => {}); }); }
  function myPad(n) { if (mic) { if (mic.r) mic.r.stop(); return; } if (mine[n]) { E.say(mine[n]); return true; } recMine(n); }
  async function recMine(n) {
    const M = window.MediaRecorder; if (!M || !navigator.mediaDevices?.getUserMedia) return say("이 브라우저에서는 녹음할 수 없어요", 1800);
    const kind = (t) => { try { if (navigator.audioSession) navigator.audioSession.type = t; } catch (_) {} }; mic = { n }; let st = null;
    const done = () => { st?.getTracks().forEach((t) => t.stop()); clearTimeout(mic?.stop); mic = null; kind("playback"); E.quiet(false); E.ac.resume(); };
    try {
      kind("play-and-record"); st = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: true, autoGainControl: true } }); E.quiet(true);
      const r = new M(st, { audioBitsPerSecond: 64000 }), parts = []; r.ondataavailable = (e) => { if (e.data.size) parts.push(e.data); };
      r.onstop = async () => { done(); try { const b = new Blob(parts, { type: r.mimeType }), q = await E.clip(await b.arrayBuffer()); if (!q) return say("소리가 들리지 않았어요. 다시 해 보세요", 1800); mine[n] = q; const f = new FileReader(); f.onload = () => { try { localStorage.setItem(mineKey(n), f.result); } catch (_) {} }; f.readAsDataURL(b); say(`음성 ${n + 1} 저장! 길게 누르면 지워요`, 2000); } catch (_) { say("녹음하지 못했어요. 다시 해 보세요", 1800); } };
      r.start(); mic.r = r; mic.stop = setTimeout(() => { if (r.state === "recording") r.stop(); }, 4000); say("지금 말하세요! 다시 누르면 끝나요", 3600);
    } catch (e) { done(); say(e?.name === "NotAllowedError" ? "마이크를 허용해야 녹음할 수 있어요" : "마이크를 쓸 수 없어요", 2200); }
  }
  // ── 파형 그림 ──
  function paintWave(d, i) {
    const n = d.wave.length / 3, T = 2000, out = [], C = ["#2a63ff", "#ff9d2e", "#ffffff"], A = [1, 0.62, 0.34];
    const strip = (w, at) => { const e = document.createElement("canvas"); e.width = w; e.height = 96; const x = e.getContext("2d"); for (let b = 0; b < 3; b++) { x.fillStyle = C[b]; for (let q = 0; q < w; q++) { const v = at(q, b) * A[b] * 0.36 / 2; if (v > 0.4) x.fillRect(q, 48 - v, 1, v * 2); } } return e; };
    for (let s = 0; s < n; s += T) out.push(strip(Math.min(T, n - s), (q, b) => d.wave[(s + q) * 3 + b]));
    const st = n / 800; return { z: out, T, o: strip(800, (q, b) => { let m = 0; const a = Math.floor(q * st), e = Math.floor((q + 1) * st); for (let j = a; j < e; j++) m += d.wave[j * 3 + b]; return m / (e - a || 1) * 1.5; }) };
  }
  // ── 그리기 ──
  const txt = (s, x, y, z, col, al = "center", w = 700) => { c.font = `${w} ${z}px ${FONT}`; c.textAlign = al; c.textBaseline = "middle"; c.fillStyle = col; c.fillText(s, x, y); };
  const fitTxt = (s, x, y, z, col, max, al, w) => { c.font = `${w || 700} ${z}px ${FONT}`; const m = c.measureText(s).width; txt(s, x, y, m > max ? Math.max(z * 0.55, z * max / m) : z, col, al, w); };
  const glows = {}; function glow(x, y, rx, ry, col, a) { const s = glows[col] ||= (() => { const e = document.createElement("canvas"); e.width = e.height = 64; const q = e.getContext("2d"), r = q.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, col); r.addColorStop(0.35, col + "88"); r.addColorStop(1, col + "00"); q.fillStyle = r; q.fillRect(0, 0, 64, 64); return e; })(); c.globalAlpha = a; c.globalCompositeOperation = "lighter"; c.drawImage(s, x - rx, y - ry, rx * 2, ry * 2); c.globalCompositeOperation = "source-over"; c.globalAlpha = 1; }
  // 불빛은 그림(pad·round·led.webp, 흰빛)에서 가져와 밝기에 따라 색을 입힌다: 어두운 곳은 짙은 색, 환한 곳은 흰빛에 가깝게
  const mix3 = (h, to, v) => "rgb(" + [1, 3, 5].map((n, q) => Math.round(parseInt(h.slice(n, n + 2), 16) * (1 - v) + to[q] * v)).join(",") + ")", BLACK = [0, 0, 0], lamps = {}; let lampPic = {};
  function lamp(name, col, hot) {
    return lamps[`${name}|${col}|${hot}`] ||= (() => {
      const m = lampPic[name], z = name === "led" ? 1 : 0.6, w = Math.round(m.width * z), h = Math.round(m.height * z), e = document.createElement("canvas"); e.width = w; e.height = h; const q = e.getContext("2d"); q.drawImage(m, 0, 0, w, h);
      const im = q.getImageData(0, 0, w, h), D4 = im.data, C = [1, 3, 5].map((n) => parseInt(col.slice(n, n + 2), 16)), pad = name === "pad", bx = w * 0.3 / 1.6, by = h * 0.6 / 2.2, rad = (h - by * 2) * 0.14;
      for (let y = 0, p = 0; y < h; y++) for (let x = 0; x < w; x++, p += 4) {
        const L = D4[p] / 255; let body = 0; if (pad) { const ax = Math.max(0, bx + rad - x, x - (w - bx - rad)), ay = Math.max(0, by + rad - y, y - (h - by - rad)); body = Math.min(1, Math.max(0, rad - Math.hypot(ax, ay) + 0.5)); }
        const wh = Math.max(0, (L - 0.62) / 0.38) ** 1.5 * hot, dk = body ? 0.3 + 0.7 * Math.min(1, Math.max(0, (L - 0.3) / 0.42)) : 1; for (let n = 0; n < 3; n++) D4[p + n] = (C[n] * (1 - wh) + 255 * wh) * dk; D4[p + 3] = 255 * (body * 0.95 + (1 - body) * Math.min(1, pad ? L * 1.7 : L ** 0.85));
      }
      q.putImageData(im, 0, 0); return e;
    })();
  }
  // ── 전원 ──
  let wiped = -1e9, power = true, pw = 1, boot = -1e9, fest = -1, from = [0, 0];
  // 전원을 켤 때의 불빛 잔치 (3.4초). 전원 단추에서 가까운 단추부터 차례로 켜지고 → 무지개가 흐르고 → 두 번 크게 반짝인 뒤 제 색으로 돌아온다
  // fest: 켠 뒤 지난 초, 잔치가 아니면 -1. 번쩍임은 눈이 편하도록 1초에 세 번을 넘기지 않는다
  const FEST = 3.4, calm = matchMedia("(prefers-reduced-motion: reduce)"), sure = (a, b, t) => { const v = clamp((t - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
  let bag = [], chime = 0; try { chime = +localStorage.getItem("dj-boot") || 0; } catch (_) {}
  const party = (p) => { // 소리 네 가지를 섞어서 하나씩. 다 나온 뒤에 다시 섞고, 방금 나온 소리는 이어서 나오지 않는다
    if (!bag.length) { bag = [1, 2, 3, 4].sort(() => Math.random() - 0.5); if (bag[3] === chime) bag.reverse(); } chime = bag.pop(); try { localStorage.setItem("dj-boot", chime); } catch (_) {}
    boot = performance.now(); from = p; E.hit.boot(chime); };
  const flash = () => (fest < 2.15 ? 0 : fest < 2.55 ? Math.exp(-(fest - 2.15) * 5) : Math.exp(-(fest - 2.55) * 3.2));
  const sweep = () => sure(0.95, 1.5, fest) - sure(1.65, 2.15, fest) + flash() * 0.95;
  function lampAt(x, y, col, a) { // 자리마다 다른 때에 다른 색으로 켠다
    const far = Math.hypot(x - from[0], y - from[1]) / Math.hypot(g.w, g.h), since = fest - 0.1 - far * 1.15, turn = (h) => hex((Math.round(h / 30) * 30 % 360 + 360) % 360); let q, b;
    if (fest < 1.35) { q = turn(far * 700 + 200); b = since < 0 ? 0 : Math.max(Math.exp(-since * 3), sure(1.05, 1.35, fest) * 0.5); }
    else if (fest < 2.15) { const w = (x + y * 0.8) / g.w * 1.3 - fest * 1.5; q = turn(w * 360); b = 0.3 + 0.7 * (0.5 + 0.5 * Math.sin(w * TAU * 2)) ** 2; }
    else { q = fest < 2.55 ? COL[0] : COL[1]; b = flash(); }
    const back = sure(2.75, FEST, fest); return back > 0.5 ? [col, Math.max(a * back, b * (1 - back))] : [q, Math.max(b, a * back)];
  }
  function powerGo(at) {
    power = !power; if (power) { party(at); return say("전원 켜짐 · 재생을 누르면 이어서 나와요", 2000); }
    E.hit.bootOff(); if (bot) botEnd(); if (rec) record(); if (med) med = null; if (duel) duelEnd(false); if (mixing) endMix(); rest = null; for (const j of held) pad(focus, j, false, S.mode[focus]); held.clear(); D.forEach((d) => d.on && d.play(false, 0.9)); E.echo(false); E.fx.gate(false); E.fx.flange(false, 0.5); E.fx.hall(false); E.fx.deep(false); say("전원 꺼짐", 1200);
  }
  // ── 원판 조명 ── 색과 움직임을 고른다. 고른 값은 이 기기에 남는다
  const HUES = [["기본", ""], ["빨강", "#ff2a3c"], ["주황", "#ff7a1a"], ["노랑", "#ffd21f"], ["초록", "#2bff6a"], ["민트", "#1fffd0"], ["파랑", "#2f7dff"], ["보라", "#9a4bff"], ["분홍", "#ff4bc8"], ["흰색", "#f4f4ff"]], MOVES = [["fix", "고정"], ["breath", "숨쉬기"], ["rainbow", "무지개"], ["cycle", "색 순환"], ["beat", "박자"]];
  let glowSet = { hue: 0, move: "fix", bright: 1 }; try { const o = JSON.parse(localStorage.getItem("dj-rgb")); if (o && HUES[o.hue] && MOVES.some((m) => m[0] === o.move)) glowSet = { hue: o.hue, move: o.move, bright: clamp(+o.bright || 0, 0.15, 1) }; } catch (_) {}
  const hex = (h, s = 1, l = 0.56) => "#" + [0, 8, 4].map((n) => { const q = (n + h / 30) % 12; return Math.round(255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(q - 3, 9 - q, 1)))).toString(16).padStart(2, "0"); }).join("");
  function tone(i, now) { // 지금 이 순간의 색과 밝기
    if (fest >= 0 && fest < 2.95) return fest < 2.15 ? { col: COL[i], a: 1, bow: true } : { col: COL[i], a: 0.12 + 0.88 * flash(), bow: false };
    const m = glowSet.move, d = D[i]; let col = HUES[glowSet.hue][1] || COL[i], a = 1; if (m === "cycle") col = hex(Math.floor(now / 1000 * 24 / 6) * 6 % 360);
    if (m === "breath") a = 0.12 + 0.88 * (0.5 - 0.5 * Math.cos(now / 4200 * TAU)) ** 1.4; if (m === "beat" && d?.on && d.bpm) { const x = (beatOf(d) % 1 + 1) % 1; a = 0.22 + 0.78 * Math.exp(-3.6 * x); }
    return { col, a: a * glowSet.bright * pw, bow: m === "rainbow" };
  }
  const pies = (q, n) => { for (let j = 0; j < 120; j++) { q.fillStyle = hex(j * 3); q.beginPath(); q.moveTo(n / 2, n / 2); q.arc(n / 2, n / 2, n, j / 120 * TAU, (j + 1.3) / 120 * TAU); q.fill(); } };
  let masks = null, halo = null; const tubes = [null, null];
  function tube(i, col, bow) { // 고리 그림에 색을 입힌다. 색이 바뀔 때만 다시 칠한다
    const N = 560; if (!masks) { const im = canvas(N), q = im.getContext("2d"); q.drawImage(lampPic.led, 0, 0, N, N); const s = q.getImageData(0, 0, N, N).data; masks = [(L) => L ** 0.85, (L) => Math.max(0, (L - 0.62) / 0.38) ** 1.5 * 0.85].map((f) => { const e = canvas(N), z = e.getContext("2d"), o = z.createImageData(N, N); for (let p = 0; p < s.length; p += 4) { o.data[p] = o.data[p + 1] = o.data[p + 2] = 255; o.data[p + 3] = 255 * f(s[p] / 255); } z.putImageData(o, 0, 0); return e; }); }
    const key = bow ? "bow" : col, t = tubes[i] ||= { e: canvas(N), key: "" }; if (t.key === key) return t.e; t.key = key; const q = t.e.getContext("2d"); q.globalCompositeOperation = "source-over"; q.clearRect(0, 0, N, N); if (bow) pies(q, N); else { q.fillStyle = col; q.fillRect(0, 0, N, N); } q.globalCompositeOperation = "destination-in"; q.drawImage(masks[0], 0, 0); q.globalCompositeOperation = "source-over"; q.drawImage(masks[1], 0, 0); return t.e;
  }
  const bowGlow = () => halo ||= (() => { const N = 360, e = canvas(N), q = e.getContext("2d"); pies(q, N); q.globalCompositeOperation = "destination-in"; const r = q.createRadialGradient(N / 2, N / 2, 0, N / 2, N / 2, N / 2); [[0, 0], [0.66, 0], [0.8, 0.26], [0.86, 0.24], [0.92, 0.08], [1, 0]].forEach(([p, a]) => r.addColorStop(p, `rgba(0,0,0,${a})`)); q.fillStyle = r; q.fillRect(0, 0, N, N); return e; })();
  function light([x, y, w, h], col, a, hot = 0.22) { // hot: 가운데가 흰빛으로 타오르는 정도. 글씨가 있는 단추는 낮게
    if (fest >= 0) [col, a] = lampAt(x + w / 2, y + h / 2, col, a); else a *= pw; if (a <= 0.01) return; const mx = w * 0.3, my = h * 0.6; c.globalAlpha = Math.min(1, a); c.drawImage(lamp("pad", col, hot), x - mx, y - my, w + mx * 2, h + my * 2);
    c.globalAlpha = 1; if (a > 0.6) glow(x + w / 2, y + h / 2, w * 1.15, h * 2.1, col, Math.min(1, (a - 0.6) * 0.8));
  }
  function ring(x, y, r, col, a) { if (fest >= 0) [col, a] = lampAt(x, y, col, a); const R = r / 0.572; c.globalAlpha = Math.min(1, 0.12 + a * 0.88) * pw; c.drawImage(lamp("round", col, 0.6), x - R, y - R, R * 2, R * 2); c.globalAlpha = 1; }
  // 전원 불: 단추 윗면의 가장자리를 따라 홈을 파고 그 안에 가는 불빛을 앉힌다 (사진 속 단추가 살짝 납작해서 가로·세로를 따로 받는다)
  function seat(x, y, r, ry, col, a) {
    c.save(); c.translate(x, y); c.scale(1, ry / r); const o = (rr, w, st) => { c.lineWidth = w * r; c.strokeStyle = st; c.beginPath(); c.arc(0, 0, rr * r, 0, TAU); c.stroke(); };
    const f = c.createRadialGradient(0, 0, r * 0.35, 0, 0, r * 1.5); [[0, "00"], [0.5, "2e"], [0.58, "4a"], [0.72, "22"], [1, "00"]].forEach(([p, v]) => f.addColorStop(p, col + v)); o(1, 0.25, "#050506"); c.globalAlpha = a; c.fillStyle = f; c.beginPath(); c.arc(0, 0, r * 1.5, 0, TAU); c.fill();
    o(1, 0.12, col); c.globalAlpha = a * 0.75; o(1, 0.04, "#fff"); c.restore();
  }
  const time = (s) => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, "0")}`;
  const off = (x, y, w, h) => { if (pw < 1) { c.fillStyle = `rgba(4,4,6,${1 - pw})`; c.fillRect(x, y, w, h); } };
  function screen(q, i, t) {
    const [x0, y0, x1, y1, sk] = q.scr, w = x1 - x0, h = y1 - y0, d = D[i], z = h / 100, col = COL[i], s = d?.want;
    c.save(); c.transform(1, 0, sk / h, 1, x0 - (sk / h) * y0, 0); c.translate(0, y0); c.beginPath(); c.rect(0, 0, w, h); c.clip(); c.fillStyle = "#05070b"; c.fillRect(0, 0, w, h);
    if (!s || last - boot < 1900) { const b = clamp((last - boot) / 700, 0, 1); c.globalAlpha = s ? b : 1; txt("BUNNY DJ", w / 2, h / 2, 17 * z, fest >= 0 ? hex(Math.floor(fest * 12) * 30 % 360, 1, 0.72) : s ? "#fff" : "#5d6272", "center", 800); if (s) { c.fillStyle = col; c.fillRect(w / 2 - 34 * z, h / 2 + 14 * z, 68 * z * clamp((last - boot) / 1750, 0, 1), 1.6 * z); } c.globalAlpha = 1; off(0, 0, w, h); c.restore(); return; }
    c.fillStyle = "#12151d"; c.fillRect(0, 0, w, 21 * z); if (covers[i]) c.drawImage(covers[i], 2 * z, 2 * z, 17 * z, 17 * z); c.fillStyle = col; c.fillRect(0, 21 * z, w, 0.9 * z);
    c.fillStyle = col; c.beginPath(); c.roundRect(22 * z, 5.4 * z, 9.6 * z, 10.4 * z, 2 * z); c.fill(); txt("AB"[i], 26.8 * z, 10.9 * z, 8 * z, "#08090c", "center", 800);
    fitTxt(s.name, 34.5 * z, 7.6 * z, 8 * z, "#fff", w - 70 * z, "left", 700); fitTxt(s.producer || "BUNNY PLAYER", 34.5 * z, 15.8 * z, 5 * z, "#98a1b3", w - 70 * z, "left", 500);
    txt(d.bpm && !d.loading ? (d.bpm * d.rate).toFixed(1) : "--", w - 3 * z, 8 * z, 9.5 * z, "#fff", "right", 800); txt("BPM", w - 3 * z, 16.3 * z, 4.6 * z, "#98a1b3", "right");
    const wy = 24 * z, wh = 38 * z, tl = tiles[i];
    if (tl && !d.loading) {
      const pw = w / 7.5 / d.fps, cx = w / 2, f = t * d.fps; c.globalAlpha = 1; for (let j = Math.max(0, Math.floor((f - cx / pw) / tl.T)); j < tl.z.length && j <= (f + cx / pw) / tl.T; j++) c.drawImage(tl.z[j], cx + (j * tl.T - f) * pw, wy, tl.z[j].width * pw + 0.5, wh);
      const px = pw * d.fps; for (let n = Math.ceil(d.beat(t - 3.75)); d.time(n) < t + 3.75; n++) { const xx = cx + (d.time(n) - t) * px, bar = ((n % 4) + 4) % 4 === 0; c.fillStyle = bar ? "#ff4040" : "rgba(255,255,255,.5)"; c.fillRect(xx - 0.4 * z, wy, 0.8 * z, bar ? 4 * z : 2.4 * z); c.fillRect(xx - 0.4 * z, wy + wh - (bar ? 4 : 2.4) * z, 0.8 * z, (bar ? 4 : 2.4) * z); }
      cueOf(i).forEach((q, j) => { if (q == null) return; const xx = cx + (q - t) * px; if (xx > -8 * z && xx < w + 8 * z) { c.fillStyle = PAD[j]; c.fillRect(xx - 0.5 * z, wy, z, wh); c.fillRect(xx, wy, 6 * z, 6.4 * z); txt(String(j + 1), xx + 3 * z, wy + 3.4 * z, 5.4 * z, "#08090c", "center", 800); } });
      if (d.loop) { c.fillStyle = "rgba(34,225,255,.22)"; c.fillRect(cx + (d.loop[0] - t) * px, wy, (d.loop[1] - d.loop[0]) * px, wh); }
      c.fillStyle = "#ff2d2d"; c.fillRect(cx - 0.5 * z, wy, z, wh);
      const oy = 79 * z, oh = 13 * z; c.drawImage(tl.o, 2 * z, oy, w - 4 * z, oh); const p = t / d.dur; c.fillStyle = "rgba(4,6,10,.66)"; c.fillRect(2 * z, oy, (w - 4 * z) * p, oh); c.fillStyle = "#fff"; c.fillRect(2 * z + (w - 4 * z) * p - 0.5 * z, oy - z, z, oh + 2 * z); cueOf(i).forEach((q, j) => { if (q != null) { c.fillStyle = PAD[j]; c.fillRect(2 * z + (w - 4 * z) * q / d.dur - z, oy - 1.4 * z, 2 * z, 3.6 * z); } });
      txt(time(t), 2.5 * z, 96 * z, 5.4 * z, "#dfe5f0", "left"); txt("-" + time((d.dur - t) / d.rate), w - 2.5 * z, 96 * z, 5.4 * z, "#98a1b3", "right");
      if (g.decks.length < 2) { const o = D[other(i)], ow = o?.want; if (ow) fitTxt(`${o.on ? "함께 나오는 곡" : "다음 곡"}  ${ow.name}`, w / 2, 96 * z, 5 * z, COL[other(i)], w - 50 * z, "center"); }
    } else txt("곡을 불러오는 중…", w / 2, wy + wh / 2, 8 * z, "#c9d0de");
    c.fillStyle = "#0f1219"; c.fillRect(0, 63.5 * z, w, 14 * z); const ln = d.loading ? "" : lineAt(i, t); if (ln) fitTxt(ln, w / 2, 70.7 * z, 8.6 * z, "#ffe27a", w - 6 * z, "center", 700);
    off(0, 0, w, h);
    c.restore();
  }
  // 원판 재료: 처음 한 번만 만들어 둔다
  const canvas = (w, h = w) => { const e = document.createElement("canvas"); e.width = w; e.height = h; return e; };
  // 돌아가는 것(결·눈금·글씨). 멈춰 있는 조명은 wheel.webp 그림에 들어 있다
  let turnT = null; function discOf() {
    return turnT ||= (() => {
      const Z = 560, R = Z / 2, turn = canvas(Z), t = turn.getContext("2d");
      let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, im = t.createImageData(Z, Z), N = 720, streak = new Float32Array(N), groove = new Float32Array(R + 2);
      for (let n = 0; n < N; n++) streak[n] = rnd(); for (let k = 0; k < 2; k++) for (let n = 0; n < N; n++) streak[n] = (streak[n] + streak[(n + 1) % N]) / 2;
      for (let n = 0; n < R + 2; n++) { const u = n / R, gap = [0.56, 0.665, 0.79].some((v) => Math.abs(u - v) < 0.007); groove[n] = gap ? 0.15 : 0.62 + 0.38 * rnd(); }
      for (let y = 0; y < Z; y++) for (let x = 0; x < Z; x++) {
        const dx = x - R + 0.5, dy = y - R + 0.5, r = Math.hypot(dx, dy), p = (y * Z + x) * 4; if (r > R || r < R * 0.4) continue; const th = Math.atan2(dy, dx), f = groove[Math.floor(r)], u = r / R;
        const st = streak[Math.floor((th + Math.PI) / TAU * N) % N], sec = 0.5 + 0.5 * Math.sin(th * 3 + u * 2.4), edge = u > 0.9 ? 0 : 1;
        im.data[p] = im.data[p + 1] = im.data[p + 2] = 225; im.data[p + 3] = edge * f * (26 * Math.max(0, st - 0.46) + 5 * sec);
      }
      t.putImageData(im, 0, 0); t.translate(R, R);
      for (let n = 0; n < 90; n++) { t.save(); t.rotate(n / 90 * TAU); t.fillStyle = n % 15 ? "rgba(214,214,226,.42)" : "rgba(255,255,255,.95)"; t.fillRect(-1.5, -R * 0.965, 3, n % 15 ? R * 0.028 : R * 0.05); t.restore(); }
      t.font = `800 ${R * 0.085}px ${FONT}`; t.textAlign = "center"; t.textBaseline = "middle"; const W3 = ["BUNNY DJ", "BUNNY DJ", "BUNNY DJ"]; W3.forEach((w, n) => [...w].forEach((ch, j) => { t.save(); t.rotate(n * TAU / 3 + (j - (w.length - 1) / 2) * 0.098); t.fillStyle = "rgba(226,226,238,.5)"; t.fillText(ch, 0, -R * 0.86); t.restore(); }));
      return turn;
    })();
  }
  function jog(q, i, t) {
    const J = q.jog, [cx, cy, rx, ry, , , dw, dh, ex, ey, ew, eh, half, ww, wh] = J, d = D[i], col = COL[i], a = ang[i], tn = tone(i, last), lc = tn.col, live = d?.on || d?.held || fest >= 0, spin = fest >= 0 ? fest * 5 : last / 5200 * TAU, el = (x, y, a1, b1, rev) => c.ellipse(x, y, a1, b1, 0, 0, TAU, rev);
    // 테두리: 홈이 스물두 개로 똑같으니 한 칸 안에서만 돌리고 이웃 칸과 겹쳐 바꾼다. 홈은 계속 돌아가도 그늘은 늘 제자리에 있다
    c.fillStyle = "#030304"; c.beginPath(); el(ex, ey, ww, wh); c.fill(); c.save(); c.translate(ex, ey); c.scale(1, eh / ew); const wd = (v, al) => { c.save(); c.rotate(v); c.globalAlpha = al; c.drawImage(wheel, -ew, -ew, ew * 2, ew * 2); c.restore(); }, st = TAU / 22, ph = ((a % st) + st) % st;
    c.save(); c.beginPath(); c.arc(0, 0, ew * 1.01, 0, TAU); c.arc(0, 0, ew * 0.85, 0, TAU, true); c.clip("evenodd"); wd(ph, 1); wd(ph - st, ph / st);
    if (live) { c.globalCompositeOperation = "lighter"; c.globalAlpha = tn.a; if (tn.bow) { c.rotate(spin); c.drawImage(bowGlow(), -ew, -ew, ew * 2, ew * 2); } const g0 = c.createRadialGradient(0, 0, ew * 0.85, 0, 0, ew); [[0, "38"], [0.2, "1f"], [0.5, "0d"], [1, "00"]].forEach(([p, v]) => g0.addColorStop(p, lc + v)); c.fillStyle = g0; if (!tn.bow) c.fillRect(-ew, -ew, ew * 2, ew * 2); } c.restore();
    // 표면: 홈에 맺힌 빛은 제자리에 두고 눈금·글씨·결만 돌린다
    c.beginPath(); c.arc(0, 0, ew * 0.853, 0, TAU); c.clip(); wd(0, 1); c.restore();
    const sx = rx - half * 0.55, sy = ry - half * 0.55; c.save(); c.beginPath(); el(cx, cy, sx, sy); c.clip(); c.translate(cx, cy); c.scale(1, sy / sx); c.save(); c.rotate(a); c.drawImage(discOf(), -sx, -sx, sx * 2, sx * 2); c.restore();
    if (live && !tn.bow) { c.globalAlpha = tn.a; const g1 = c.createRadialGradient(0, 0, sx * 0.86, 0, 0, sx); g1.addColorStop(0, lc + "00"); g1.addColorStop(0.5, lc + "10"); g1.addColorStop(1, lc + "4a"); c.fillStyle = g1; c.fillRect(-sx, -sx, sx * 2, sx * 2); c.globalAlpha = 1; }
    // 자리 표시: 진짜 장비처럼 하얀 막대 하나가 판과 함께 돈다
    c.save(); c.rotate(a); c.fillStyle = "#f4f4fa"; c.shadowColor = "rgba(255,255,255,.6)"; c.shadowBlur = 6; c.beginPath(); c.roundRect(-sx * 0.014, -sx * 0.79, sx * 0.028, sx * 0.24, sx * 0.012); c.fill(); c.restore();
    // 가운데 앨범
    c.fillStyle = "#050507"; c.beginPath(); c.arc(0, 0, dw * 1.03, 0, TAU); c.fill(); c.save(); c.rotate(a); c.beginPath(); c.arc(0, 0, dw * 0.86, 0, TAU); c.clip(); if (covers[i]) { const m = covers[i], n = Math.min(m.width, m.height), r = dw * 0.88; c.drawImage(m, (m.width - n) / 2, (m.height - n) / 2, n, n, -r, -r, r * 2, r * 2); } c.restore();
    c.lineWidth = dw * 0.07; c.strokeStyle = "rgba(255,255,255,.1)"; c.beginPath(); c.arc(0, 0, dw * 0.945, 0, TAU); c.stroke(); if (d?.dur) { c.strokeStyle = col; c.beginPath(); c.arc(0, 0, dw * 0.945, -TAU / 4, -TAU / 4 + TAU * t / d.dur); c.stroke(); } c.restore();
    // 불빛 고리: 은테를 고른 두께로 다듬고, 그 안쪽에 판 홈 한가운데에 고리를 앉힌다 (모두 한 중심, 바깥 테두리 반지름 기준)
    const hr = ew * 0.8145, lx = hr / 0.82, tb = tube(i, lc, tn.bow), say2 = (v) => { c.globalAlpha = v; c.drawImage(tb, -lx, -lx, lx * 2, lx * 2); };
    c.save(); c.translate(ex, ey); c.scale(1, eh / ew); const band = (r0, r1, st) => { c.beginPath(); c.arc(0, 0, ew * r1, 0, TAU); c.arc(0, 0, ew * r0, 0, TAU, true); c.fillStyle = st; c.fill("evenodd"); };
    band(0.79, 0.8345, "#08070b"); band(0.8055, 0.8235, tn.bow ? "#2c2a33" : mix3(lc, BLACK, 0.72)); if (!live || !power) band(0.8345, 0.8475, "rgba(0,0,0,.35)");
    if (fest >= 0 && fest < 1.25) { const s0 = -TAU / 4, s1 = s0 + TAU * sure(0.15, 1.2, fest); c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, ew * 1.2, s0, s1); c.closePath(); c.clip(); } // 빛이 한 바퀴 돌며 고리를 켠다
    if (tn.bow) c.rotate(spin); say2(tn.a * (live ? 1 : 0.6)); if (live) { c.globalCompositeOperation = "lighter"; say2(tn.a * 0.5); } c.restore();
    if (fest >= 0 && fest < 1.3) { const s1 = -TAU / 4 + TAU * sure(0.15, 1.2, fest), v = sure(0.15, 0.25, fest) * (1 - sure(1.1, 1.3, fest)); c.save(); c.translate(ex, ey); c.scale(1, eh / ew); c.lineCap = "round"; c.strokeStyle = "#fff"; for (let j = 0; j < 7; j++) { c.globalAlpha = v * (0.16 + j * 0.02); c.lineWidth = ew * (0.007 + j * 0.0012); c.beginPath(); c.arc(0, 0, hr, Math.max(-TAU / 4, s1 - 0.26 + j * 0.034), s1); c.stroke(); } c.restore(); } // 앞장서는 밝은 끝: 고리 안에서만 빛난다
    c.globalAlpha = 1;
  }
  // 다이얼: 눈금과 그늘은 사진 그대로 두고, 뚜껑 위의 흰 바늘만 돌린다
  function knob([x, y, r], v) { if (fest >= 0) { const a = sure(0.3, 0.7, fest), b = sure(0.7, 1.5, fest), e = sure(1.65, 2.3, fest); v = (v * (1 - a) + a * (b * 2 - 1)) * (1 - e) + v * e; } c.save(); c.translate(x, y); c.rotate(v * 2.36); c.fillStyle = "#f3f2f6"; c.shadowColor = "rgba(0,0,0,.7)"; c.shadowBlur = r * 0.12; c.beginPath(); c.roundRect(-r * 0.12, -r * 1.02, r * 0.24, r * 0.98, r * 0.1); c.fill(); c.restore(); }
  const buf = new Uint8Array(256), lv = [0, 0, 0]; function level(an, j) { an.getByteTimeDomainData(buf); let m = 0; for (const v of buf) m = Math.max(m, Math.abs(v - 128)); lv[j] = Math.max(m / 128, lv[j] * 0.88); return lv[j]; }
  // 소리 크기 표시: 검은 유리창 안에 네모난 불 두 줄. 귀에 들리는 크기(데시벨)로 차오르고, 가장 컸던 자리는 잠시 남는다
  const GAUGE = [["fast", "기본"], ["one", "점 하나와 꼬리"], ["mid", "가운데에서 퍼지기"], ["down", "위에서 내려오기"], ["vu", "아날로그 바늘"], ["dot", "동그란 불"], ["wave", "물결"]];
  let gauge = 0; const pin = [0, 0, 0], vel = [0, 0, 0], trace = new Uint8Array(512).fill(128); try { gauge = Math.max(0, GAUGE.findIndex((q) => q[0] === localStorage.getItem("dj-gauge"))); } catch (_) {}
  function gaugeGo() { gauge = (gauge + 1) % GAUGE.length; try { localStorage.setItem("dj-gauge", GAUGE[gauge][0]); } catch (_) {} say(`게이지 ${gauge + 1}/${GAUGE.length} · ${GAUGE[gauge][1]}`, 1400); }
  let blow = 0, rise = 0, crest = 0, crestT = 0;
  function meter([x, y, w, h], e, now, dt) {
    const v = clamp((20 * Math.log10(e + 1e-5) + 34) / 34, 0, 1); rise += (v - rise) * Math.min(1, dt * (v > rise ? 32 : 7)); if (rise >= crest) { crest = rise; crestT = now; } else if (now - crestT > 700) crest = Math.max(rise, crest - dt * 0.55);
    const p = w * 0.1, N = 24, cw = (w - p * 3) / 2, x2 = x + p * 2 + cw, top = y + p * 1.1, st = (h - p * 2.2) / N, sh = st * 0.66;
    c.fillStyle = "#050508"; c.beginPath(); c.roundRect(x, y, w, h, w * 0.09); c.fill(); c.lineWidth = Math.max(0.8, w * 0.025); c.strokeStyle = "rgba(150,150,170,.38)"; c.stroke();
    const hue = (j) => (j > 20 ? [255, 58, 52] : j > 15 ? [255, 190, 46] : [52, 240, 118]), rgb = (q, k) => `rgb(${q.map((n) => Math.round(n * k)).join(",")})`, rgba = (q, k) => `rgba(${q.join(",")},${k})`, inside = () => { c.save(); c.beginPath(); c.roundRect(x, y, w, h, w * 0.09); c.clip(); };
    const cell = (q, yy, n, k) => { // 네모난 불 한 칸
      if (k > 0.05) { c.fillStyle = rgba(n, 0.2 * k); c.beginPath(); c.roundRect(q - p * 0.55, yy - st * 0.22, cw + p * 1.1, sh + st * 0.44, sh * 0.6); c.fill(); }
      c.fillStyle = rgb(n, 0.13 + 0.87 * k); c.beginPath(); c.roundRect(q, yy, cw, sh, sh * 0.22); c.fill(); if (k > 0.3) { c.fillStyle = `rgba(255,255,255,${0.42 * k})`; c.fillRect(q + cw * 0.14, yy + sh * 0.26, cw * 0.72, sh * 0.26); } };
    const rowY = (j) => top + (N - 1 - j) * st + (st - sh) / 2, kind = GAUGE[gauge][0], y1 = y + h - p * 1.1, H = y1 - top;
    if (kind === "fast") for (let j = 0; j < N; j++) { const on = j / N < e * 1.05 ? pw : 0; for (const q of [x + p, x2]) cell(q, rowY(j), hue(j), on); } // 기본: 처음 방식대로 소리 크기에 곧바로 반응한다
    else if (kind === "one") for (let j = 0; j < N; j++) { const up = rise * N, a = up < 0.3 ? 0 : clamp(1 - Math.abs(up - 0.5 - j) * 0.8, 0, 1) + (j < up ? 0.4 * clamp(1 - (up - j) / 6, 0, 1) : 0), k = Math.min(1, Math.max(a, j === Math.min(N - 1, Math.floor(crest * N)) && crest > 0.03 ? 0.85 : 0)) * pw; for (const q of [x + p, x2]) cell(q, rowY(j), hue(j), k); } // 가장 높았던 자리도 잠깐 남는다
    else if (kind === "mid") for (let j = 0; j < N; j++) { const o = Math.abs(j - 11.5) - 0.5, k = clamp(rise * N / 2 - o, 0, 1) * pw, n = hue(o * 2); for (const q of [x + p, x2]) cell(q, rowY(j), n, k); }
    else if (kind === "down") for (let j = 0; j < N; j++) { const on = j / N < e * 1.05 ? pw : 0; for (const q of [x + p, x2]) cell(q, rowY(N - 1 - j), hue(j), on); } // 기본과 같은 빠르기로 위에서부터 켜진다
    else if (kind === "dot") { const M = 18, d = H / M; for (let j = 0; j < M; j++) { const n = hue(j / M * N), k = Math.max(clamp(rise * M - j, 0, 1), j === Math.floor(crest * M - 0.01) && crest > 0.03 ? 0.85 : 0) * pw; for (const q of [x + p + cw / 2, x2 + cw / 2]) { const yy = y1 - (j + 0.5) * d, R = Math.min(cw, d) * 0.4; if (k > 0.05) { c.fillStyle = rgba(n, 0.22 * k); c.beginPath(); c.arc(q, yy, R * 1.45, 0, TAU); c.fill(); } c.fillStyle = rgb(n, 0.14 + 0.86 * k); c.beginPath(); c.arc(q, yy, R, 0, TAU); c.fill(); c.fillStyle = `rgba(255,255,255,${0.08 + 0.55 * k})`; c.beginPath(); c.arc(q - R * 0.22, yy - R * 0.25, R * 0.34, 0, TAU); c.fill(); } } }
    else if (kind === "vu") { // 아날로그 바늘: 위부터 A, B, 전체
      const H2 = (h - p * 4) / 3; for (let i = 0; i < 3; i++) { const by = y + p + i * (H2 + p), bw = w - p * 2, cx = x + w / 2, cy = by + H2 * 0.79, R = Math.min(bw * 0.7, H2 * 0.62), sp = 0.62, an = i === 2 ? e : D[i]?.an && D[i].on ? level(D[i].an, i) : 0, goal = clamp((20 * Math.log10(an + 1e-5) + 30) / 30, 0, 1); let left = Math.min(dt, 0.05); while (left > 0) { const q = Math.min(left, 0.008); vel[i] += ((goal * pw - pin[i]) * 190 - vel[i] * 19) * q; pin[i] += vel[i] * q; left -= q; } pin[i] = clamp(pin[i], -0.02, 1.05);
        const F = c.createRadialGradient(cx, cy, 0, cx, cy - R * 0.4, H2 * 0.8), lit = 0.25 + 0.75 * pw; F.addColorStop(0, rgb([255, 236, 190], lit)); F.addColorStop(1, rgb([222, 176, 104], lit)); c.save(); c.beginPath(); c.roundRect(x + p, by, bw, H2, w * 0.05); c.clip(); c.fillStyle = F; c.fillRect(x + p, by, bw, H2);
        const ray = (v, r0, r1, wd, col) => { const t = (v * 2 - 1) * sp; c.strokeStyle = col; c.lineWidth = wd; c.beginPath(); c.moveTo(cx + Math.sin(t) * r0, cy - Math.cos(t) * r0); c.lineTo(cx + Math.sin(t) * r1, cy - Math.cos(t) * r1); c.stroke(); }; c.lineWidth = w * 0.02; c.strokeStyle = "#2b2118"; c.beginPath(); c.arc(cx, cy, R, -TAU / 4 - sp, -TAU / 4 + sp * 0.5); c.stroke(); c.lineWidth = w * 0.05; c.strokeStyle = "#c8281e"; c.beginPath(); c.arc(cx, cy, R, -TAU / 4 + sp * 0.5, -TAU / 4 + sp); c.stroke();
        for (let j = 0; j <= 10; j++) ray(j / 10, R, R * (j % 5 ? 1.09 : 1.17), w * 0.018, j > 7 ? "#b02018" : "#2b2118"); txt(["A", "B", "전체"][i], cx, cy - R * 0.45, w * (i === 2 ? 0.15 : 0.19), "rgba(60,42,24,.75)", "center", 800); c.lineCap = "round"; c.translate(w * 0.02, w * 0.03); ray(pin[i], 0, R * 1.06, w * 0.03, "rgba(0,0,0,.22)"); c.translate(-w * 0.02, -w * 0.03); ray(pin[i], 0, R * 1.08, w * 0.03, "#17110c"); c.lineCap = "butt"; c.fillStyle = "#1b1715"; c.beginPath(); c.arc(cx, cy, w * 0.085, 0, TAU); c.fill(); c.fillRect(x + p, cy + w * 0.06, bw, H2); c.restore(); } }
    else { // 물결: 지금 소리의 떨림을 세로로 흘려 보여 준다
      if (E) E.ana.getByteTimeDomainData(trace); inside(); c.strokeStyle = "rgba(70,255,150,.12)"; c.lineWidth = 0.7; for (let j = 1; j < 8; j++) { c.beginPath(); c.moveTo(x, y + h * j / 8); c.lineTo(x + w, y + h * j / 8); c.stroke(); } c.beginPath(); c.moveTo(x + w / 2, y); c.lineTo(x + w / 2, y + h); c.stroke(); let s0 = 0; for (let q = 1; q < 200; q++) if (trace[q - 1] < 128 && trace[q] >= 128) { s0 = q; break; } c.lineJoin = "round"; for (const [wd, al] of [[w * 0.12, 0.2], [w * 0.035, 1]]) { c.globalAlpha = al * Math.max(0.1, pw); c.lineWidth = wd; c.strokeStyle = "#5dffa6"; c.beginPath(); for (let q = 0; q <= 150; q++) { const xx = x + w / 2 + (E && pw > 0.05 ? clamp((trace[s0 + q * 2] - 128) / 128 * 1.15, -1, 1) : 0) * (w / 2 - p), yy = y + h * q / 150; q ? c.lineTo(xx, yy) : c.moveTo(xx, yy); } c.stroke(); } c.globalAlpha = 1; c.restore(); }
    const g = c.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, "rgba(255,255,255,.07)"); g.addColorStop(0.45, "rgba(255,255,255,.015)"); g.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = g; c.beginPath(); c.roundRect(x, y, w, h, w * 0.09); c.fill();
  }
  let frame = 0, last = 0;
  // 믹스 진행: 화면이 보이면 그릴 때마다, 화면이 꺼지거나 다른 앱에 있으면 소리 엔진이 보내는 신호에 맞춰
  let beatT = 0; const back = () => { const n = performance.now(); if (!document.hidden || n - beatT < 14) return; step(n, Math.min(0.1, (n - beatT) / 1000)); };
  function step(now, dt) {
    beatT = now; if (!E || !D.length) return; mixStep(now); follow(); if (ease >= 0 && !mixing) { const d = D[ease], to = 1 + S.tempo[ease] * 0.08, r = d.rate + clamp((to - d.rate) * Math.min(1, dt * 0.25), -dt * 0.008, dt * 0.008); d.setRate(Math.abs(r - to) < 0.0004 ? to : r); if (d.rate === to) ease = -1; }
    const d = D[main()], on = D.some((q) => q.on), s = d.song; if (navigator.mediaSession && (card.s !== s || card.on !== on)) { card.s = s; card.on = on; try { if (s) navigator.mediaSession.metadata = new MediaMetadata({ title: s.name, artist: s.producer || "", album: "바니 DJ", artwork: [{ src: new URL(s.cover ? SRC + url(s.cover, s.v) : "cover.jpg", location.href).href }] }); navigator.mediaSession.playbackState = on ? "playing" : "paused"; } catch (_) {} }
  }
  const card = { s: null, on: null, was: [] }; for (const [k, f] of [["pause", () => { card.was = [0, 1].filter((i) => D[i]?.on); D.forEach((d) => d.on && d.play(false, 0.2)); }], ["play", () => { E?.awake(); (card.was.length ? card.was : [main()]).forEach((i) => D[i]?.song && D[i].play(true)); card.was = []; }], ["nexttrack", () => { if (E && D.length && !bot && !med) mix(true); }]]) try { navigator.mediaSession?.setActionHandler(k, f); } catch (_) {}
  function draw(now) {
    frame = requestAnimationFrame(draw); if (!pic || !g || document.hidden) return; const dt = Math.min(0.1, (now - last) / 1000); if (dt < 0.012) return; last = now; fest = power && now - boot < FEST * 1000 && !calm.matches ? Math.max(0, (now - boot) / 1000) : -1;
    step(now, dt);
    c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = "#050407"; c.fillRect(0, 0, cv.width, cv.height); c.setTransform(k, 0, 0, k, ox, oy); c.drawImage(pic, 0, 0);
    const T = [0, 1].map((i) => D[i]?.song ? D[i].now() : 0); T.forEach((t, i) => { const d = D[i]; let p = t; if (d?.song && !d.held && Math.abs(t - lastP[i]) < 0.2) { p = lastP[i] + d.v * dt; p += (t - p) * Math.min(1, dt * 5); } ang[i] = (ang[i] + (p - lastP[i]) * TAU / 1.8) % TAU; lastP[i] = p; });
    for (const q of g.decks) {
      const i = q.d < 0 ? focus : q.d, d = D[i], col = COL[i]; screen(q, i, T[i]); jog(q, i, T[i]);
      ring(...q.play, "#35ff7a", d?.on ? 1 : 0.35 + 0.25 * Math.sin(now / 420)); ring(...q.cue, "#ff9d2e", 0.55); { const [x, y, r] = q.play, a = r * 0.3; c.fillStyle = "#d9ffe6"; if (d?.on) { c.fillRect(x - a, y - a, a * 0.7, a * 2); c.fillRect(x + a * 0.3, y - a, a * 0.7, a * 2); } else { c.beginPath(); c.moveTo(x - a * 0.7, y - a * 1.1); c.lineTo(x + a * 1.1, y); c.lineTo(x - a * 0.7, y + a * 1.1); c.fill(); } } txt("처음", q.cue[0], q.cue[1], q.cue[2] * 0.5, "#ffd7a3");
      const m = S.mode[i], pc = (j) => (m === 3 || m === 4 ? MC[m] : PAD[j]), blank = (j) => (m === 2 ? cueOf(i)[j] == null : !m && j > 5 && !mine[j - 6]);
      q.pads.forEach((p, j) => { const on = Math.max(who[j] === i ? S.lit[j] : 0, (loops[i] && m === 3 && LEN[j] === loops[i]) || (!m && mic?.n === j - 6) ? 0.75 + 0.25 * Math.sin(now / 120) : 0); light(p, pc(j), (blank(j) ? 0.08 : 0.42) + on * 0.55, 0.85); fitTxt(padName(i, j), p[0] + p[2] / 2, q.padT, g.fs, on > 0.3 ? "#fff" : "#c3c4cd", Math.min(p[2] + 14, ...[-1, 1].map((n) => q.pads[j + n]).filter(Boolean).map((o) => Math.abs(o[0] + o[2] / 2 - p[0] - p[2] / 2) - g.fs * 0.35)), "center", 700); });
      ["곡 목록", "A/B", "A↔B 자동", canTurn ? (rot ? "세로보기" : "가로보기") : "자동", "전체화면", "초기화"].forEach((s, j) => { const p = q.top[j]; if (j === 3 && canTurn) light(p, "#ff8a1f", 0.75); else if (j === 3 && auto) light(p, "#ff4bd8", 0.6); if (j === 2) light(p, "#35d7ff", duel ? 0.7 + 0.3 * Math.sin(now / 90) : 0.4); fitTxt(s, p[0] + p[2] / 2, p[1] + p[3] / 2 + 0.5, g.fs * 0.92, "#fff", p[2] - 2); });
      ["◀ 이전", "다음 ▶", "↺ 10초"].forEach((s, j) => { const p = q.side[j]; c.fillStyle = "#29272d"; c.fillRect(p[0] + 2, p[1] + 3, p[2] - 4, p[3] - 5); txt(s, p[0] + p[2] / 2, p[1] + p[3] / 2, g.fs * 0.95, "#e6e6ec"); });
      q.mode.forEach((p, j) => { if (m === j) light(p, MC[j], 1); else { c.fillStyle = "#29272d"; c.fillRect(p[0] + 2, p[1] + 2, p[2] - 4, p[3] - 3); } fitTxt(MODE[j], p[0] + p[2] / 2, p[1] + p[3] / 2 + 0.5, g.fs, m === j ? "#fff" : "#e6e6ec", p[2] - 3, "center", 800); });
      [[q.sync, S.sync[i], "SYNC", "#ff5a4a"], [q.key, S.key[i], "음정 유지", "#3dff6e"]].forEach(([p, on, s, cl]) => { ring(p[0], p[1], p[2] * 0.9, cl, on ? 0.95 : 0.25); const y = p[1] + p[2] + g.fs * 0.72, w = g.fs * (s.length > 4 ? 3.9 : 3); c.fillStyle = "#1e1c21"; c.fillRect(p[0] - w / 2, y - g.fs * 0.5, w, g.fs); txt(s, p[0], y, g.fs * 0.85, on ? "#fff" : "#c3c4cd"); });
      const [tx, ta, tb, ty, bx, by, bw, bh, cp, sl] = q.tempo, v = clamp(((d?.rate || 1) - 1) / 0.08, -1, 1), dy = v * (tb - ta) * 0.46; c.drawImage(caps, cp, 1, bw, bh, bx + dy * sl, by + dy, bw, bh); const pct = ((d?.rate || 1) - 1) * 100; if (Math.abs(pct) > 0.04) txt(`${pct > 0 ? "+" : ""}${pct.toFixed(1)}%`, tx, ta - (g.fs > 12 ? 41 : 20), g.fs * 0.9, col, "center", 700);
    }
    const names = ["A", "B", "목소리", "효과음"], cc = [COL[0], COL[1], "#ffe27a", "#ff4bd8"];
    g.kx.forEach((x, n) => { if (n < 2) g.ky.forEach((y, j) => { knob(g.caps[n * 5 + j], S.knob[n][j]); if (n === 0) txt(KT[j], g.lab, y, g.fs * 0.8, "#aeb0ba", "right"); }); });
    const fa = g.fader; g.fx.forEach((x, n) => { const v = S.fade[n], y = fa[1] - (fa[1] - fa[0]) * v, dy = y - fa[2]; c.drawImage(pic, x - fa[3], fa[6], fa[3] * 2, fa[5], x - fa[3], fa[4], fa[3] * 2, fa[5]); c.drawImage(pic, x - fa[3], fa[4], fa[3] * 2, fa[5], x - fa[3], fa[4] + dy, fa[3] * 2, fa[5]);
      const b = g.btn[n]; light(b, cc[n], n < 2 ? (S.cue[n] ? 0.9 : 0.12) : 0.45, n < 2 ? 0.8 : 0.22); fitTxt(names[n], b[0] + b[2] / 2, b[1] + b[3] / 2 + 0.5, g.fs, n < 2 && S.cue[n] ? "#08090c" : "#fff", b[2] - 4, "center", 800);
      if (n < 2) { const e = E && D[n] ? level(D[n].an, n) : 0; light(g.leds[n], cc[n], Math.min(1, e * 1.2), 0.85); } });
    { const X = g.xf, x = X[0] + (X[1] - X[0]) * S.xf, dx = x - X[2]; c.drawImage(pic, X[8], X[5], X[6], X[7], X[4], X[5], X[6], X[7]); c.drawImage(pic, X[4], X[5], X[6], X[7], X[4] + dx, X[5], X[6], X[7]); const f = g.fs > 12 ? 30 : 20; txt("A", X[0] - f * 1.6, X[3], f, COL[0], "center", 800); txt("B", X[1] + f * 1.6, X[3], f, COL[1], "center", 800); }
    meter(g.met, Math.max(E ? level(E.ana, 2) : 0, fest >= 0 ? sweep() : 0), now, dt);
    { const [x, y, w, h] = g.lcd, z = w / 72; c.fillStyle = "#04060a"; c.fillRect(x, y, w, h); txt("AUTO MIX", x + w / 2, y + 12 * z, 10 * z, "#8f98ab"); if (bot) fitTxt(TAG[bot.tag], x + w / 2, y + 32 * z, 15 * z, "#ffd21f", w - 8 * z, "center", 800); else txt(auto ? "켜짐" : "꺼짐", x + w / 2, y + 32 * z, 18 * z, auto ? "#ff7be2" : "#6b7080", "center", 800); const n = main(), l = D[n]?.song ? (D[n].dur - T[n]) / D[n].rate : 0; txt(med ? (duel ? "넘기는 중" : "하이라이트") : duel ? "A↔B 자동" : mixing ? "섞는 중" : "남은 시간", x + w / 2, y + h * 0.5, 9.5 * z, "#8f98ab"); txt(mixing ? `${Math.round((1 - Math.abs(mixing.b - S.xf)) * 100)}%` : time(l), x + w / 2, y + h * 0.64, 19 * z, COL[mixing ? mixing.b : n], "center", 800); const v = D[n]; { const p = [x + 4 * z, y + h * 0.775, w - 8 * z, h * 0.17]; c.beginPath(); c.roundRect(...p, 3 * z); c.globalAlpha = med ? 0.75 + 0.25 * Math.sin(now / 160) : 1; c.fillStyle = med ? "#ff4b6e" : "#2a1720"; c.fill(); c.globalAlpha = 1; c.lineWidth = 0.8 * z; c.strokeStyle = "#ff6d8a"; c.stroke(); fitTxt("하이라이트", x + w / 2, p[1] + p[3] / 2 + 0.5 * z, 11 * z, "#fff", w - 13 * z); } }
    { const p = g.use; light(p, "#ffd21f", $("how").open ? 1 : 0.45); fitTxt(p[2] > 50 ? "사용 방법" : "사용법", p[0] + p[2] / 2, p[1] + p[3] / 2 + 0.5, g.fs * (p[2] > 50 ? 1.15 : 1), "#fff", p[2] - 3, "center", 800); }
    { const p = g.rec; light(p, "#ff3030", rec ? 0.7 + 0.3 * Math.sin(now / 180) : 0.3); fitTxt(rec ? time((now - rec.t) / 1000) : "녹음", p[0] + p[2] / 2, p[1] + p[3] / 2 + 0.5, g.fs, "#fff", p[2] - 3, "center", 800); }
    ring(...g.auto, "#ff4bd8", auto ? 0.95 : 0.25); txt("자동", g.auto[0], g.auto[1], g.auto[2] * 0.62, "#fff"); light(g.mix, "#35d7ff", mixing ? 0.6 + 0.4 * Math.sin(now / 90) : 0.5); txt("MIX", g.mix[0] + g.mix[2] / 2, g.mix[1] + g.mix[3] / 2 + 0.5, g.fs, "#fff", "center", 800);
    knob(g.caps[15], S.master * 2 - 1); txt("전체 음량", g.mk[0], g.fs > 12 ? g.mk[1] - g.kr * 1.5 : g.mk[1] + 29, g.fs * 0.8, "#aeb0ba");
    // 전체 소리 다이얼 (맨 왼쪽 줄)
    g.all.forEach(([x, y], j) => { knob(g.caps[10 + j], S.knob[2][j]); txt(KT[j], g.al[0], y, g.fs * 0.8, "#aeb0ba"); }); { const w = KN.some((_, j) => S.knob[2][j]), n = clamp(1 - (now - wiped) / 350, 0, 1); txt("리셋", g.al[1], g.al[2], g.fs * 0.82, n ? "#ffb36b" : w ? "#fff" : "#a9a7b2", "center", 800); }
    for (const q of g.decks) { // 전원과 조명 단추
      const [x, y, r, ry] = q.pow, cl = power ? "#35ff7a" : "#ff3b30"; seat(x, y, r, ry, cl, power ? 0.9 : 0.5 + 0.25 * Math.sin(now / 500)); c.strokeStyle = power ? "#d9ffe6" : "#ff9b94"; c.lineWidth = r * 0.13; c.lineCap = "round"; c.beginPath(); c.arc(x, y + r * 0.04, r * 0.4, -TAU / 4 + 0.62, -TAU / 4 - 0.62 + TAU); c.stroke(); c.beginPath(); c.moveTo(x, y - r * 0.52); c.lineTo(x, y - r * 0.08); c.stroke(); c.lineCap = "butt";
      { const p = q.bot, on = bot ? 0.75 + 0.25 * Math.sin(now / 260) : 0.4, y = p[1] + p[3] / 2 + 0.5; light(p, bot ? hex(Math.floor(now / 400) % 12 * 30) : "#ff4bd8", on, 0.3); fitTxt("자동MIX", p[0] + p[2] / 2, p[4] ? p[1] + p[3] + 8 : y, g.fs * (p[4] ? 0.92 : 1), "#fff", p[4] ? 42 : p[2] - 5, "center", 800); }
      [q.drum, q.inst, q.edm].forEach((p, n) => { const m = S.mode[q.d < 0 ? focus : q.d] === 5 + n; ring(...p, MC[5 + n], m ? 1 : 0.22); txt(MODE[5 + n], p[0], p[1], p[2] * 0.72, m ? ["#ffe2c4", "#d2ffdd", "#ffd6f6"][n] : "#fff", "center", 800); });
      const tn = tone(q.d < 0 ? focus : q.d, now); ring(...q.rgb, tn.bow || glowSet.move === "cycle" ? hex(Math.floor(now / 250) % 12 * 30) : tn.col, 0.25 + 0.7 * tn.a); txt("조명", q.rgb[0], q.rgb[1], q.rgb[2] * 0.62, "#fff", "center", 700);
    }
    pw += clamp((power ? 1 : 0) - pw, -dt * 1.6, dt * (fest >= 0 ? 5 : 1.6)); off(...g.lcd);
    for (let j = 0; j < 8; j++) if (!(held.has(j))) S.lit[j] = Math.max(0, S.lit[j] - dt * 3.2);
  }
  // ── 크기 ──
  let turn = false, rot = false, canTurn = false; try { turn = localStorage.getItem("dj-turn") === "1"; } catch (_) {}
  const safe = document.createElement("i"); safe.style.cssText = "position:fixed;visibility:hidden;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)"; document.body.append(safe);
  async function fit() {
    const iw = innerWidth, ih = innerHeight, tall = iw < ih; rot = turn && tall; W = rot ? ih : iw; H = rot ? iw : ih; const v = W > H ? "l" : "p", dpr = Math.min(devicePixelRatio || 1, 2.5), R = document.documentElement;
    R.classList.toggle("rot", rot); R.style.setProperty("--w", W + "px"); R.style.setProperty("--h", H + "px"); cv.style.cssText = rot ? `inset:0 auto auto 0;width:${W}px;height:${H}px;transform-origin:0 0;transform:translateX(${H}px) rotate(90deg)` : "";
    canTurn = tall; $("turn2").hidden = !tall; $("turn2").textContent = rot ? "화면 세로로 돌리기" : "화면 가로로 돌리기";
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    // 카메라 구멍과 상태 표시줄을 피한다
    const cs = getComputedStyle(safe), px = (q) => (parseFloat(cs["padding" + q]) || 0) * dpr, [sl, st, sr] = rot ? [px("Top"), px("Right"), px("Bottom")] : [px("Left"), px("Top"), px("Right")];
    const n = G[v], [x, y, w, h] = n.box, aw = cv.width - sl - sr, ah = cv.height - st; k = Math.min(aw / w, ah / h); ox = sl + aw / 2 - (x + w / 2) * k; oy = st + ah / 2 - (y + h / 2) * k;
    if (view !== v) { view = v; pic = null; try { const [p, wh, pad, round, led, cap] = await Promise.all([v, "wheel", "pad", "round", "led", "cap"].map(getImg)); wheel = wh; caps = cap; lampPic = { pad, round, led }; if (view === v) { pic = p; g = n; } } catch (_) { for (const n in img) delete img[n]; } } 
  }
  const flip = () => { for (const id of [...ptr.keys()]) up({ pointerId: id }, false); turn = !turn; try { localStorage.setItem("dj-turn", turn ? "1" : "0"); } catch (_) {} fit(); };
  $("turn2").addEventListener("click", flip);
  { // 카카오톡 같은 앱 안에서 열었을 때 알려 준다
    const ua = navigator.userAgent, kko = /KAKAOTALK/i.test(ua), box = $("inapp"), b = box.querySelector("button");
    if (kko || /Instagram|FBAN|FBAV|NAVER\(inapp|Line\/|everytimeApp|DaumApps/i.test(ua)) { box.hidden = false; b.hidden = !kko; box.querySelector("p").textContent = kko ? "카카오톡 안에서는 화면을 끄거나 나가면 음악이 멈춰요. 브라우저로 열면 계속 들을 수 있어요." : "앱 안에서는 화면을 끄면 음악이 멈출 수 있어요. 메뉴(⋯)에서 ‘다른 브라우저로 열기’를 눌러 주세요."; b.addEventListener("click", () => { location.href = "kakaotalk://web/openExternal?url=" + encodeURIComponent(location.href); }); }
  }
  addEventListener("resize", fit); fit(); frame = requestAnimationFrame(draw);
  // ── 손 ──
  const held = new Set(), ptr = new Map(), at = (e) => { const d = cv.width / W, x = rot ? e.clientY : e.clientX, y = rot ? H - e.clientX : e.clientY; return [(x * d - ox) / k, (y * d - oy) / k]; };
  function hit(x, y) {
    let best = null, m = 1; const slop = 24 * (cv.width / W) / k, near = (d, o) => { if (d < m) { m = d; best = o; } }, box = ([a, b, w, h], o, px = slop * 0.5, py = slop * 0.8) => near(Math.max(Math.abs(x - a - w / 2) / (w / 2 + px), Math.abs(y - b - h / 2) / (h / 2 + py)), o);
    for (const q of g.decks) {
      const i = q.d < 0 ? focus : q.d, [cx, cy, rx, ry, , , , , ex, ey, ew, eh] = q.jog, [x0, y0, x1, y1] = q.scr;
      if (x > x0 && x < x1 && y > y0 && y < y1) return { k: "scr", i, q };
      const r = Math.hypot((x - ex) / ew, (y - ey) / eh); if (r < 1.02) return { k: Math.hypot((x - cx) / rx, (y - cy) / ry) < 1 ? "jog" : "rim", i, q };
      q.pads.forEach((p, j) => box(p, { k: "pad", i, j }, 7, slop)); q.top.forEach((p, j) => box(p, { k: "top", i, j }, 8, slop * 0.7)); q.side.forEach((p, j) => box(p, { k: "side", i, j }, slop * 0.6, 14));
      q.mode.forEach((p, j) => box(p, { k: "mode", i, j }, slop * 0.6, 12)); [q.drum, q.inst, q.edm].forEach((p, n) => near(Math.hypot(x - p[0], y - p[1]) / Math.max(p[2] * 1.3, slop * 0.7), { k: "mode", i, j: 5 + n })); [["sync", q.sync], ["key", q.key]].forEach(([n, p]) => near(Math.hypot(x - p[0], y - p[1]) / Math.max(p[2] * 1.5, slop * 0.9), { k: n, i }));
      near(Math.hypot(x - q.pow[0], y - q.pow[1]) / Math.max(q.pow[2] * 1.6, slop), { k: "power", at: q.pow }); box([q.bot[0], q.bot[1] - (q.bot[4] || 0), q.bot[2], q.bot[3] + (q.bot[4] || 0) * 1.6], { k: "bot" }, slop * 0.5, q.bot[4] ? 2 : slop * 0.35); near(Math.hypot(x - q.rgb[0], y - q.rgb[1]) / Math.max(q.rgb[2] * 1.3, slop * 0.9), { k: "rgb" }); near(Math.hypot(x - q.play[0], y - q.play[1]) / (q.play[2] * 1.25), { k: "play", i }); near(Math.hypot(x - q.cue[0], y - q.cue[1]) / (q.cue[2] * 1.25), { k: "cue", i }); const t = q.tempo; box([t[4], t[1], t[6], t[2] - t[1]], { k: "tempo", i, q }, slop * 0.5, 6);
    }
    const kx = (g.kx[1] - g.kx[0]) / 2, ky = (g.ky[1] - g.ky[0]) / 2; for (let n = 0; n < 2; n++) g.ky.forEach((yy, j) => near(Math.max(Math.abs(x - g.kx[n]) / kx, Math.abs(y - yy) / ky), { k: "knob", i: n, j }));
    near(Math.hypot(x - g.al[1], y - g.al[2]) / Math.max(g.ar * 1.05, slop * 0.6), { k: "wipe" }); g.all.forEach(([a, b], j) => near(Math.hypot(x - a, y - b) / (g.ar * 1.7), { k: "knob", i: 2, j })); near(Math.hypot(x - g.mk[0], y - g.mk[1]) / (g.kr * 1.9), { k: "master" }); box(g.met, { k: "meter" }, 2, 2); g.fx.forEach((xx, n) => box([xx - g.fader[3], g.fader[0] - 10, g.fader[3] * 2, g.fader[1] - g.fader[0] + 24], { k: "fade", i: n }, kx - g.fader[3], 6)); g.btn.forEach((b, n) => box(b, n < 2 ? { k: "ch", i: n } : { k: "tag", j: n }));
    const X = g.xf; box([X[0] - 20, X[5], X[1] - X[0] + 40, X[7]], { k: "xf" }, slop, 14); near(Math.hypot(x - g.auto[0], y - g.auto[1]) / Math.max(g.auto[2] * 1.5, slop), { k: "auto" }); box(g.mix, { k: "mix" }); box([g.lcd[0], g.lcd[1] + g.lcd[3] * 0.74, g.lcd[2], g.lcd[3] * 0.26], { k: "med" }); box(g.rec, { k: "rec" }); box(g.use, { k: "use" }, slop * 0.4);
    return best;
  }
  const jang = (h, x, y) => { const j = h.q.jog; return Math.atan2((y - j[1]) / j[3], (x - j[0]) / j[2]); };
  function setTempo(i, v) { S.sync[i] = false; S.tempo[i] = Math.abs(v) < 0.06 ? 0 : clamp(v, -1, 1); D[i]?.setRate(1 + S.tempo[i] * 0.08); if (ease === i) ease = -1; }
  function setKnob(i, j, v) { S.knob[i][j] = Math.abs(v) < 0.05 ? 0 : clamp(v, -1, 1); (i === 2 ? E : D[i])?.knob(KN[j], S.knob[i][j]); }
  function setFade(n, v) { S.fade[n] = clamp(v, 0, 1); if (!E) return; if (n < 2) D[n].vol(S.cue[n] ? S.fade[n] : 0); if (n === 2) D.forEach((d) => d.voc(S.fade[2])); if (n === 3) E.pads(S.fade[3]); }
  cv.addEventListener("pointerdown", (e) => {
    if (!g || !E || (e.button && e.pointerType === "mouse")) return; e.preventDefault(); E.awake(); const [x, y] = at(e), h = hit(x, y) || { k: "none", t0: performance.now() }; try { cv.setPointerCapture(e.pointerId); } catch (_) {}
    if (h.k === "use") return $("help").click(); if (h.k === "power") return powerGo(h.at); if (h.k === "bot" && power) return bot ? botGo() : autoOpen(); if (!power) return say("전원이 꺼져 있어요. 오른쪽 위 전원 단추를 눌러 주세요", 1800); if (h.k === "rgb") return rgbOpen(); if (h.k === "wipe") return wipe(); if (h.k === "meter") return gaugeGo();
    Object.assign(h, { x, y, sx: x, sy: y, mv: 0 }); ptr.set(e.pointerId, h); const d = D[h.i];
    if ("jog rim".includes(h.k) && d.song) { h.a = jang(h, x, y); h.g = d.now(); if (h.k === "jog") d.hold(h.g); }
    if (h.k === "pad") { held.add(h.j); h.m = S.mode[h.i]; h.t = performance.now(); h.had = pad(h.i, h.j, true); } if (h.k === "mode") { if (h.j === 6) E.tune(); if (h.j === 7) E.edm(); S.mode[h.i] = h.j; say(["효과음: 에어혼은 길게 누르면 길게 울려요", "효과: 누르고 있는 동안 노래가 바뀌어요", "핫큐: 빈 단추를 누르면 저장, 길게 누르면 지워요", "반복할 길이를 고르세요", "박자 단위로 건너뛰기", "드럼: 아래 단추를 북 치듯 두드려 보세요", "악기: 어느 단추나 지금 곡의 음에 맞게 나와요", "EDM: 라이저 다음 드롭! 신스는 누르는 동안 울려요"][h.j], h.j < 3 ? 1800 : 900); } if (h.k === "sync") syncOn(h.i); if (h.k === "key") { S.key[h.i] = !S.key[h.i]; d.send({ lock: S.key[h.i] }); say(S.key[h.i] ? "음정 유지 켜짐" : "음정 유지 꺼짐"); } if (h.k === "play") toggle(h.i); if (h.k === "cue") { d.seek(0); } if (h.k === "auto") { auto = !auto; say(auto ? "자동 믹스 켜짐" : "자동 믹스 꺼짐"); } if (h.k === "mix") mix(true); if (h.k === "med") medGo();
    if (h.k === "tag" && h.j === 2) { const on = S.fade[2] < 0.5; setFade(2, on ? 1 : 0); say(on ? "가수 목소리 켜짐" : "가수 목소리 꺼짐"); }
    if (h.k === "tag" && h.j === 3) { S.mode = [0, 0]; if (S.fade[3] < 0.2) setFade(3, 0.85); S.lit[0] = 1; E.hit.horn(); say("화면 아래 색깔 단추가 효과음이에요", 1800); }
    if (h.k === "ch") { S.cue[h.i] = !S.cue[h.i]; setFade(h.i, S.fade[h.i]); } if (h.k === "xf") { if (bot) botEnd("자동 MIX 멈춤"); if (med) { med = null; say("하이라이트 믹스 멈춤"); } duelEnd(false); rest = null; } if (h.k === "xf" && mixing) { mixing.stop = true; endMix(); }
    if (h.k === "side" && d.song) { if (h.j === 2) d.seek(Math.max(0, d.now() - 10)); }
    if (h.k === "knob" || h.k === "master") { const t = performance.now(), id = h.k + h.i + h.j; if (tap.id === id && t - tap.t < 330) { h.k === "knob" ? (setKnob(h.i, h.j, 0), say(`${KT[h.j]} 가운데`)) : 0; } tap = { id, t }; }
    if (h.k === "fade") h.v = S.fade[h.i]; if (h.k === "xf") h.v = S.xf; if (h.k === "tempo") h.v = clamp((d.rate - 1) / 0.08, -1, 1); if (h.k === "knob") h.v = S.knob[h.i][h.j]; if (h.k === "master") h.v = S.master;
  });
  let tap = {}; function endMix() { const { a, b, low } = mixing; mixing = null; S.sync[b] = false; ease = b; D[a].knob("low", low[a]); D[b].knob("low", low[b]); }
  cv.addEventListener("pointermove", (e) => {
    const h = ptr.get(e.pointerId); if (!h) return; const [x, y] = at(e), s = k / (cv.width / W); h.mv = Math.max(h.mv, Math.hypot(x - h.sx, y - h.sy) * s); const d = D[h.i];
    if (h.a != null) { const a = jang(h, x, y), da = ((a - h.a + Math.PI * 3) % TAU) - Math.PI; h.a = a; if (h.k === "jog") { h.g = clamp(h.g + da / TAU * 1.8, 0, d.dur - 0.05); d.hold(h.g); } else { h.g = clamp(d.now() + da / TAU * 14, 0, d.dur - 0.3); d.seek(h.g); } }
    if (h.k === "fade") setFade(h.i, h.v - (y - h.sy) / (g.fader[1] - g.fader[0])); if (h.k === "xf") { setXf(h.v + (x - h.sx) / (g.xf[1] - g.xf[0])); if (S.xf < 0.02 || S.xf > 0.98) focus = Math.round(S.xf); }
    if (h.k === "tempo") { setTempo(h.i, h.v + (y - h.sy) / ((h.q.tempo[2] - h.q.tempo[1]) * 0.46)); }
    if (h.k === "knob") { setKnob(h.i, h.j, h.v - ((y - h.sy) - (x - h.sx)) * s / 75); say(`${["A", "B", "전체"][h.i]} ${KT[h.j]} ${Math.round(S.knob[h.i][h.j] * 100)}`, 600); } if (h.k === "master") { S.master = clamp(h.v - ((y - h.sy) - (x - h.sx)) * s / 130, 0, 1); E.master(S.master ** 2 * 1.5625); say(`전체 음량 ${Math.round(S.master * 100)}`, 600); }
  });
  function up(e, ok) {
    const h = ptr.get(e.pointerId); if (!h) return; ptr.delete(e.pointerId); const d = D[h.i];
    if (h.k === "jog" && h.a != null) { d.hold(null); if (d.on) d.play(true); } if (h.k === "pad") { held.delete(h.j); if (ok && !h.m && h.had && performance.now() - h.t > 700) { mine[h.j - 6] = null; try { localStorage.removeItem(mineKey(h.j - 6)); } catch (_) {} say(`음성 ${h.j - 5} 지움`); } if (ok && h.m === 2 && h.had && performance.now() - h.t > 700) { cueOf(h.i)[h.j] = null; keep(); say(`핫큐 ${h.j + 1} 지움`); } pad(h.i, h.j, false, h.m); }
    if (h.k === "rec" && ok) record();
    if (!ok || h.mv > 12) return;
    if (h.k === "none" && performance.now() - h.t0 < 400) return full();
    if (h.k === "scr") { const [x0, y0, x1, y1] = h.q.scr; if (d.song && !d.loading && (h.sy - y0) / (y1 - y0) > 0.75) d.seek(clamp((h.sx - x0) / (x1 - x0), 0, 1) * d.dur); else open(h.i); }
    if (h.k === "top") { if (h.j === 0) open(h.i); if (h.j === 1) { if (g.decks.length < 2) { focus = other(focus); say(`${"AB"[focus]} 플레이어`); } else open(other(h.i)); } if (h.j === 2) duelGo(); if (h.j === 3 && canTurn) { flip(); return; } if (h.j === 3) { auto = !auto; say(auto ? "자동 믹스 켜짐" : "자동 믹스 꺼짐"); } if (h.j === 4) full(); if (h.j === 5) reset(); }
    if (h.k === "side" && h.j < 2) { const s = d.want, n = order.indexOf(s), play = d.on || main() === h.i; put(h.i, order[(n + (h.j ? 1 : -1) + order.length) % order.length], play); }
  }
  cv.addEventListener("pointerup", (e) => up(e, true)); cv.addEventListener("pointercancel", (e) => up(e, false)); cv.addEventListener("contextmenu", (e) => e.preventDefault());
  // 전체 화면: 떠 있는 단추를 숨기고, 되는 기기에서는 주소창까지 없앤다 (아이폰은 주소창을 없앨 수 없다)
  let clean = false; const setClean = (v) => { clean = v; document.documentElement.classList.toggle("clean", v); };
  function full() { const d = document, r = d.documentElement; if (clean) { setClean(false); if (d.fullscreenElement) d.exitFullscreen().catch(() => {}); return; } setClean(true); if (r.requestFullscreen) r.requestFullscreen({ navigationUI: "hide" }).catch(() => {}); say("빈 곳을 다시 누르면 돌아와요", 1300); }
  document.addEventListener("fullscreenchange", () => { if (!document.fullscreenElement) setClean(false); });
  function wipe() { KN.forEach((_, j) => setKnob(2, j, 0)); wiped = performance.now(); say("음량·고음·중음·저음·필터를 원위치로", 1200); }
  function reset() { if (bot) botEnd(); KN.forEach((_, j) => setKnob(2, j, 0)); for (let i = 0; i < 2; i++) { KN.forEach((_, j) => setKnob(i, j, 0)); setTempo(i, 0); D[i].setLoop(null); loops[i] = 0; S.key[i] = true; D[i].send({ lock: true }); D[i].send({ rev: 1 }); S.cue[i] = true; } [1, 1, 1, 0.85].forEach((v, n) => setFade(n, v)); E.echo(false); say("모두 처음 상태로"); }
  addEventListener("keydown", (e) => { if (!E || !power || e.repeat || document.querySelector("dialog[open]") || e.target.closest?.("a,button")) return; const n = +e.key; if (e.code === "Space") { e.preventDefault(); toggle(main()); } else if (n >= 1 && n <= 8) { held.add(n - 1); pad(main(), n - 1, true); } else if (e.key === "ArrowLeft" || e.key === "ArrowRight") { if (mixing) endMix(); setXf(S.xf + (e.key === "ArrowLeft" ? -0.1 : 0.1)); } else if (/^m$/i.test(e.key)) mix(true); else if (/^s$/i.test(e.key)) syncOn(other(main())); else if (/^r$/i.test(e.key)) record(); });
  addEventListener("keyup", (e) => { const n = +e.key; if (E && n >= 1 && n <= 8 && held.has(n - 1)) { held.delete(n - 1); pad(main(), n - 1, false); } });
  // ── 곡 고르기 ──
  let side = 0; let shelf = ""; const L = $("list"); function open(i) { side = i; paint(); L.showModal(); const now = $("rows").querySelector(".mine"); if (now) now.scrollIntoView({ block: "center" }); }
  function paint() { $("sides").querySelectorAll("button").forEach((b, i) => { b.style.setProperty("--c", COL[i]); b.setAttribute("aria-pressed", String(i === side)); });
    $("kinds").querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.k === shelf))); L.style.setProperty("--c", COL[side]);
    $("rows").querySelectorAll("button").forEach((b) => { const s = songs[+b.dataset.n], k = kindOf(s), u = b.querySelector(".info"), on = D.findIndex((d) => d.want === s), v = bpmOf(s); b.hidden = !!shelf && shelf !== k; b.classList.toggle("mine", on === side); b.classList.toggle("live", on >= 0); b.classList.toggle("spin", on >= 0 && D[on].on); b.querySelector(".on").textContent = on < 0 ? "" : "AB"[on]; b.style.setProperty("--on", COL[Math.max(0, on)]); u.style.setProperty("--k", TINT[k]); u.innerHTML = ""; const x = document.createElement("strong"), y = document.createElement("small"); x.textContent = v ? v.toFixed(1) : "--"; y.textContent = k; u.append(x, y); }); }
  ["", ...KINDS].forEach((k) => { const b = document.createElement("button"); b.dataset.k = k; b.textContent = k || "전체"; b.style.setProperty("--k", TINT[k] || "#e8e8f0"); b.addEventListener("click", () => { shelf = k; paint(); $("rows").scrollTop = 0; }); $("kinds").append(b); });
  FLOWS.forEach(([t, , m], n) => { const b = document.createElement("button"), x = document.createElement("b"), y = document.createElement("small"); x.textContent = t; y.textContent = m; b.append(x, y); b.addEventListener("click", () => { $("auto").close(); botGo(n); }); $(n ? "flows" : "nowMix").append(b); });
  function autoOpen() { const s = D[main()]?.song; if (!s || D[main()].loading) return say("곡을 준비하고 있어요"); $("nowSong").textContent = `${s.name} · ${kindOf(s)}`; document.querySelectorAll("#nowMix button, #flows button").forEach((b, n) => b.setAttribute("aria-pressed", String(n === flow))); $("auto").showModal(); }
  $("sides").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) { side = +b.dataset.d; paint(); } });
  $("rows").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; const s = songs[+b.dataset.n]; L.close(); if (mixing) endMix(); if (bot) botEnd(); const live = D[side].on; put(side, s, live || (main() === side && !D[other(side)].on)); if (g.decks.length < 2) focus = side; });
  document.querySelectorAll("dialog").forEach((d) => { d.querySelector(".x").addEventListener("click", () => d.close()); d.addEventListener("click", (e) => { if (e.target === d) d.close(); }); });
  let press0 = null; document.addEventListener("pointerdown", (e) => { press0 = e.target; }, true); document.addEventListener("click", (e) => { const d = document.querySelector("dialog[open]"); if (d && e.detail && press0 && !d.contains(press0)) { e.preventDefault(); e.stopPropagation(); } }, true); // 단추에서 뗀 손가락이 막 열린 창을 누른 것으로 쳐지지 않게
  // ── 사용 방법 영상: 보는 동안 곡은 잠시 멈추고, 닫으면 이어서 나온다. 영상은 누를 때만 받는다 ──
  let was = []; const film = $("film");
  function show() { const wide = g ? g.decks.length > 1 : innerWidth > innerHeight; $("how").classList.toggle("wide", wide); $("filmMsg").hidden = true; film.src = `skins/dj/how/use-${wide ? "l" : "p"}.mp4`; film.play().catch(() => {}); }
  $("help").addEventListener("click", () => { const busy = mixing || duel; if (mixing) endMix(); if (bot) botEnd(); if (duel) { duelEnd(false); setXf(main()); } rest = null; was = [0, 1].filter((i) => D[i]?.on && (!busy || i === main())); D.forEach((d) => d.on && d.play(false)); $("how").showModal(); show(); });
  $("watch").addEventListener("click", () => $("help").click());
  film.addEventListener("error", () => { if (film.getAttribute("src")) $("filmMsg").hidden = false; });
  $("how").addEventListener("close", () => { film.pause(); film.removeAttribute("src"); film.load(); was.forEach((i) => D[i].play(true)); was = []; });
  $("go").addEventListener("click", async () => {
    $("go").disabled = true; $("goT").textContent = "준비하는 중…"; $("msg").textContent = "";
    try {
      E = E || djEngine(); loadMine(); const woke = E.ac.resume(); E.awake(); await loaded; await sheetOk; if (!songs.length) throw 0; await E.module(); await woke; if (!D.length) D = [E.deck(), E.deck()];
      E.pads(S.fade[3]); E.master(1); setXf(0); const want = (new URLSearchParams(location.search).get("song") || "").toLowerCase(); order = songs.slice(); for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; } const f = order.findIndex((s) => s.id === want); if (f > 0) order.unshift(order.splice(f, 1)[0]);
      D.forEach((d) => (d.ontick = back)); D.forEach((d, i) => { d.onend = () => { if ((med || bot) && main() === i && !duel) { const o = other(i), n = D[o]; if (n.song && !n.loading) { n.setRate(1); n.seek(n.time(best(o))); n.play(true); setXf(o); focus = o; put(i, fitSong(o)); } return; } if (auto && !mixing && main() === i) mix(true); }; }); $("rows").innerHTML = ""; songs.forEach((s, n) => { const b = document.createElement("button"), m = new Image(), t = document.createElement("span"), a = document.createElement("b"), p = document.createElement("span"), q = document.createElement("i"), w = document.createElement("i"), u = document.createElement("em"); b.dataset.n = n; q.className = "on"; u.className = "info"; m.loading = "lazy"; m.alt = ""; m.src = s.cover ? SRC + url(s.cover, s.v) : "cover.jpg"; a.textContent = s.name; p.textContent = s.producer || ""; t.append(a, p); w.className = "disc"; w.append(m); b.append(q, w, t, u); $("rows").append(b); });
      await Promise.race([E.BOOT, new Promise((ok) => setTimeout(ok, 900))]); $("door").hidden = true; party(g.decks[0].pow); await put(0, nextSong(), true); put(1, nextSong());
    } catch (e) { console.warn(e); $("go").disabled = false; $("goT").textContent = "토끼를 눌러 시작하세요"; $("msg").textContent = "시작하지 못했어요. 새로고침한 뒤 다시 눌러 주세요."; $("door").hidden = false; }
  });
  document.addEventListener("visibilitychange", () => { if (!document.hidden && E) E.awake(); });
  // ── 조명 설정 창 ──
  function rgbOpen() { rgbPaint(); $("rgb").showModal(); }
  function rgbPaint() { const free = /rainbow|cycle/.test(glowSet.move); $("hues").querySelectorAll("button").forEach((b, n) => b.setAttribute("aria-pressed", String(!free && n === glowSet.hue))); $("moves").querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.m === glowSet.move))); $("bright").value = Math.round(glowSet.bright * 100); }
  const rgbSet = (o) => { Object.assign(glowSet, o); try { localStorage.setItem("dj-rgb", JSON.stringify(glowSet)); } catch (_) {} rgbPaint(); };
  HUES.forEach(([n, v], j) => { const b = document.createElement("button"); b.style.setProperty("--c", v || `conic-gradient(${COL[1]} 50%, ${COL[0]} 0)`); b.style.setProperty("--g", v || "#c9a2ff"); const t = document.createElement("span"); t.textContent = n; b.append(t); b.addEventListener("click", () => rgbSet({ hue: j, ...(/rainbow|cycle/.test(glowSet.move) ? { move: "fix" } : {}) })); $("hues").append(b); });
  MOVES.forEach(([m, n]) => { const b = document.createElement("button"); b.dataset.m = m; b.textContent = n; b.addEventListener("click", () => rgbSet({ move: m })); $("moves").append(b); });
  $("bright").addEventListener("input", (e) => rgbSet({ bright: clamp(e.target.value / 100, 0.15, 1) }));
  window.__dj = { syncOn, get songs() { return songs; }, put, get bot() { return bot; }, rig, // rig: 시험할 때 기술을 골라 돌린다
    botGo, beatOf, gap, get chime() { return chime; }, get fest() { return fest; }, set boot(v) { boot = v; }, get gauge() { return gauge; }, get power() { return power; }, get pw() { return pw; }, get rgb() { return glowSet; }, S, get D() { return D; }, get E() { return E; }, get mixing() { return mixing; }, get duel() { return duel; }, get med() { return med; }, best, medGo, mine, mix, gap, loops, get rec() { return rec; }, get take() { return take; }, G, map: (x, y) => { const d = cv.width / W, a = (x * k + ox) / d, b = (y * k + oy) / d; return rot ? [H - b, a] : [a, b]; } };
})();
