// 노래방: 우리 플레이리스트 곡을 반주(MR)·가사·채점으로 부르고, TJ 노래방 곡은 찾아서 유튜브로 연다.
// 반주와 멜로디(mr/<곡 id>.m4a·.json)는 scripts/make_mr.py 가 만든다. 없는 곡은 원곡에서 목소리를 줄여 튼다.
(() => {
  "use strict";
  const $ = (id) => document.getElementById(id), tv = $("tv"), audio = $("audio");
  const AUDIO_BASE = /\.pages\.dev$/i.test(location.hostname) ? "https://edos0077-create.github.io/playlist/" : ""; // index.html 과 같은 까닭(구간 이동)
  const TJ = "https://www.youtube.com/@TJ%EB%85%B8%EB%9E%98%EB%B0%A9TJKaraoke";
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a);
  const store = { get(k, d) { try { return JSON.parse(localStorage.getItem("krk-" + k)) ?? d; } catch (_) { return d; } }, set(k, v) { try { localStorage.setItem("krk-" + k, JSON.stringify(v)); } catch (_) {} } };
  const url = (p, v) => encodeURI(p).replace(/#/g, "%23").replace(/\?/g, "%3F") + (v ? "?v=" + v : "");

  // ── 곡 목록 ──
  // 공유 링크로 받은 사람(karaoke.html?song=곡키)은 그 곡만 부를 수 있다: 다른 우리 노래와 TJ 노래방은 보이지 않는다
  const ONLY = (new URLSearchParams(location.search).get("song") || "").toLowerCase().replace(/[^0-9a-f]/g, "") || null;
  if (ONLY) {
    document.documentElement.classList.add("krk-only");
    document.querySelectorAll('a[href="./"]').forEach((a) => { a.href = "./?song=" + ONLY; });
    document.querySelectorAll('a[href="./#home"]').forEach((a) => { a.href = "./?song=" + ONLY + "#home"; }); // 홈 화면으로 가도 플레이어는 이 곡만
  }
  let songs = [];
  function songId(src) { let h = 0x811c9dc5; for (const c of new TextEncoder().encode(src)) { h ^= c; h = Math.imul(h, 0x01000193) >>> 0; } return h; }
  const away = (() => { try { return !window.top.location.href; } catch (_) { return true; } })(); // 다른 사이트(메타버스) 안에서 열리면 metaverse_hidden.json 의 곡을 뺀다
  const loaded = fetch("playlist.json", { cache: "no-store" }).then((r) => r.json()).then((d) => {
    const used = new Set();
    songs = d.tracks.filter((t) => !t.locked && !(away && t.metaHidden)).map((t) => { // 곡 번호: 파일 경로로 정해서 곡이 늘거나 줄어도 바뀌지 않는다
      const h = songId(t.src); let no = 10000 + (h % 90000);
      while (used.has(no)) no = no === 99999 ? 10000 : no + 1;
      used.add(no);
      return { ...t, id: h.toString(16), no, name: t.title.replace(/_/g, " "), by: t.producer || "" };
    });
    if (ONLY) {
      songs = songs.filter((s) => s.id === ONLY);
      if (!songs.length) $("doorMsg").textContent = "공유받은 곡을 찾지 못했어요. 링크를 다시 확인해 주세요.";
    }
  }).catch(() => { $("doorMsg").textContent = "곡 목록을 불러오지 못했어요. 새로고침해 주세요."; });
  function parseLRC(text) {
    const out = [];
    for (const line of text.split(/\r?\n/)) {
      const words = line.replace(/\[[^\]]*\]/g, "").trim();
      for (const m of line.matchAll(/\[(\d+):(\d+(?:\.\d+)?)\]/g)) out.push({ t: +m[1] * 60 + +m[2], text: words });
    }
    return out.sort((a, b) => a.t - b.t);
  }
  const lyricsOf = (s) => (s.lrcP ||= s.lrc ? fetch(url(s.lrc, s.v)).then((r) => (r.ok && !/text\/html/.test(r.headers.get("content-type") || "") ? r.text() : "")).then(parseLRC).catch(() => { s.lrcP = null; return []; }) : Promise.resolve([]));
  const melodyOf = (s) => (s.mrP ||= fetch(`mr/${s.id}.json?v=${s.v}`).then((r) => (r.ok && !/text\/html/.test(r.headers.get("content-type") || "") ? r.json() : null)).catch(() => { s.mrP = null; return null; }));

  // ── 소리 ──
  let ac, bus, room0, tapV, tapM, tapD, musicIn, shifter, musicG, ana, freq, noise, synth, cutOn, cutOff, mic = null;
  const SHIFT = `registerProcessor("shift", class extends AudioWorkletProcessor {
    static get parameterDescriptors() { return [{ name: "r", defaultValue: 1, automationRate: "k-rate" }]; }
    constructor() { super(); this.N = 16384; this.b = [new Float32Array(this.N), new Float32Array(this.N)]; this.w = 0; this.p = -2000; this.q = 0; this.f = 0; }
    at(c, x) { const M = this.N - 1, i = Math.floor(x), f = x - i, b = this.b[c], a = b[(i - 1) & M], d = b[i & M], e = b[(i + 1) & M], g = b[(i + 2) & M]; return d + 0.5 * f * (e - a + f * (2 * a - 5 * d + 4 * e - g + f * (3 * (d - e) + g - a))); }
    best(sign) { let B = 0, S = 1e9; for (let j = 700; j < 2300; j += 3) { let s = 0; const o = this.p - sign * j; for (let k = 0; k < 512; k += 8) s += Math.abs(this.b[0][(this.p + k) & (this.N - 1)] - this.b[0][(o + k) & (this.N - 1)]); if (s < S) { S = s; B = j; } } return Math.floor(this.p - sign * B); }
    process(I, O, P) {
      const x = I[0], y = O[0], r = P.r[0], n = y[0].length, F = 420;
      for (let i = 0; i < n; i++) {
        for (let c = 0; c < 2; c++) this.b[c][(this.w + i) & (this.N - 1)] = x.length ? (x[c] || x[0])[i] : 0;
      }
      if (Math.abs(r - 1) < 0.001) { for (let c = 0; c < y.length; c++) for (let i = 0; i < n; i++) y[c][i] = this.b[c][(this.w + i) & (this.N - 1)]; this.w += n; this.p = this.w - 2600; this.f = 0; return true; }
      for (let i = 0; i < n; i++) {
        const lag = this.w + i - this.p;
        if (!this.f && (lag < 1100 && r > 1 || lag > 5200 && r < 1)) { this.p = Math.floor(this.p); this.q = this.p; this.p = this.best(r > 1 ? 1 : -1); this.f = F; }
        const k = this.f / F, g = k * k * (3 - 2 * k);
        for (let c = 0; c < y.length; c++) y[c][i] = this.at(c, this.p) * (1 - g) + (this.f ? this.at(c, this.q) * g : 0);
        this.p += r; this.q += r; if (this.f) this.f--;
      }
      this.w += n; return true;
    } });`;
  const gain = (v) => { const g = ac.createGain(); g.gain.value = v; return g; };
  const filt = (type, f, q = 0.7) => { const n = ac.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; return n; };
  const session = (t) => { try { if (navigator.audioSession) navigator.audioSession.type = t; } catch (_) {} }; // 아이폰: 화면을 벗어나도 반주가 이어지게
  async function sound() {
    if (ac) return ac.resume(); session("playback");
    ac = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: "interactive" });
    const woke = ac.resume(); // 손가락이 닿은 순간에 깨워야 iPhone 에서 소리가 난다
    const lim = ac.createDynamicsCompressor(); lim.threshold.value = -5; lim.ratio.value = 14; lim.attack.value = 0.003; lim.release.value = 0.18;
    bus = gain(0.9); room0 = gain(0.9); bus.connect(lim).connect(ac.destination); room0.connect(lim);
    // 녹음 길: 목소리는 크기를 고르게, 반주는 목소리가 늦게 들어오는 만큼 미뤄서 섞는다. 스피커로는 나가지 않는다
    tapV = ac.createDynamicsCompressor(); tapV.threshold.value = -30; tapV.ratio.value = 4; tapV.attack.value = 0.006; tapV.release.value = 0.2; tapM = ac.createDelay(1); tapD = ac.createDynamicsCompressor(); tapD.threshold.value = -4; tapD.ratio.value = 14; tapD.attack.value = 0.003; bus.connect(tapM).connect(gain(0.8)).connect(tapD); tapV.connect(tapD);
    noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); { const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    musicG = gain(1); ana = ac.createAnalyser(); ana.fftSize = 1024; ana.smoothingTimeConstant = 0.72; freq = new Uint8Array(ana.frequencyBinCount);
    synth = gain(0); synth.connect(bus); musicG.connect(ana); musicG.connect(bus);
    // 목소리 줄이기(반주 파일이 없는 곡): 가운데 소리를 빼고 저음은 남긴다
    musicIn = ac.createMediaElementSource(audio); const mix = gain(1); cutOff = gain(1); cutOn = gain(0);
    const sp = ac.createChannelSplitter(2), side = gain(1), l = gain(1), r = gain(-1), low = filt("lowpass", 150), lg = gain(0.6), sg = gain(1.7);
    musicIn.connect(cutOff).connect(mix); musicIn.connect(sp); sp.connect(l, 0); sp.connect(r, 1); l.connect(side); r.connect(side); side.connect(sg).connect(cutOn); musicIn.connect(low).connect(lg).connect(cutOn); cutOn.connect(mix);
    try {
      const u = URL.createObjectURL(new Blob([SHIFT], { type: "text/javascript" }));
      await ac.audioWorklet.addModule(u); URL.revokeObjectURL(u);
      shifter = new AudioWorkletNode(ac, "shift", { outputChannelCount: [2] }); mix.connect(shifter).connect(musicG);
    } catch (_) { mix.connect(musicG); }
    apply(); return woke;
  }
  const puff = (type, f, q, t, len, vol, out = bus) => { const n = ac.createBufferSource(), a = filt(type, f, q), g = gain(0); n.buffer = noise; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + len); n.connect(a).connect(g).connect(out); n.start(t, Math.random() * 1.5, len + 0.02); };
  const tone = (type, f, t, len, vol, out = bus, f2) => { const o = ac.createOscillator(), g = gain(0); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0008, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len + 0.03); return o; };
  const beep = (f = 1320) => ac && tone("square", f, ac.currentTime, 0.06, 0.05);
  const SVG = (d) => `<svg viewBox="0 0 48 48" aria-hidden="true">${d}</svg>`;
  const ICON = {
    tamb: SVG('<circle cx="24" cy="24" r="17" fill="#f6e7c8" stroke="#a5531c" stroke-width="6"/><g fill="#ffd23b" stroke="#8a6200" stroke-width="1.2">' + [0, 60, 120, 180, 240, 300].map((a) => `<ellipse cx="24" cy="7" rx="4.6" ry="2.6" transform="rotate(${a} 24 24)"/>`).join("") + "</g>"),
    mara: SVG('<g transform="rotate(-24 16 30)"><rect x="14" y="24" width="4" height="21" rx="2" fill="#8a5a2b"/><ellipse cx="16" cy="15" rx="9" ry="11.5" fill="#e8392f"/><path d="M7.5 13h17M7.5 18h17" stroke="#ffd23b" stroke-width="2.4"/></g><g transform="rotate(24 32 30)"><rect x="30" y="24" width="4" height="21" rx="2" fill="#8a5a2b"/><ellipse cx="32" cy="15" rx="9" ry="11.5" fill="#1e9e5a"/><path d="M23.5 13h17M23.5 18h17" stroke="#ffd23b" stroke-width="2.4"/></g>'),
    cast: SVG('<circle cx="17" cy="27" r="14" fill="#7c2f16"/><circle cx="17" cy="27" r="8" fill="#5a1f0d"/><circle cx="31" cy="24" r="14" fill="#a8451f"/><circle cx="31" cy="24" r="8" fill="#8a3516"/><path d="M14 13q10-10 21-3" fill="none" stroke="#e8392f" stroke-width="3" stroke-linecap="round"/>'),
    bell: SVG('<path d="M15 13h18l6 26H9z" fill="#c9ced6" stroke="#5e656f" stroke-width="2" stroke-linejoin="round"/><path d="M17 16h5l-2 20h-7z" fill="#fff" opacity=".7"/><path d="M18 13V8h12v5" fill="none" stroke="#5e656f" stroke-width="3"/>'),
    clap: "<span>👏</span>",
  };
  const PLAY = [
    { id: "tamb", name: "탬버린", hit(t, v) { [0, 0.018, 0.041].forEach((d, i) => puff("highpass", 7200 + i * 900, 0.8, t + d, 0.09 + i * 0.05, 0.42 * v / (i + 1))); [5230, 6710, 8120, 9440].forEach((f) => tone("sine", f * rnd(0.985, 1.015), t, 0.2, 0.035 * v)); puff("bandpass", 260, 1.4, t, 0.07, 0.8 * v); } },
    { id: "mara", name: "마라카스", hit(t, v) { puff("bandpass", 5200, 1.1, t, 0.045, 0.75 * v); puff("bandpass", 6900, 1.3, t + 0.055, 0.075, 1.1 * v); } },
    { id: "cast", name: "캐스터네츠", hit(t, v) { [[0, 1], [0.028, 0.55]].forEach(([d, k]) => { tone("triangle", 2150 * rnd(0.97, 1.03), t + d, 0.05, 0.5 * v * k, bus, 1500); tone("sine", 1180, t + d, 0.035, 0.4 * v * k); puff("bandpass", 3000, 2, t + d, 0.018, 0.9 * v * k); }); } },
    { id: "bell", name: "카우벨", hit(t, v) { const b = filt("bandpass", 1450, 0.9); b.connect(bus); tone("square", 562, t, 0.32, 0.3 * v, b); tone("square", 845, t, 0.24, 0.3 * v, b); } },
    { id: "clap", name: "박수", hit(t, v) { for (let i = 0; i < 5; i++) puff("bandpass", rnd(950, 1900), 1.3, t + rnd(0, 0.035), rnd(0.05, 0.11), 0.75 * v); } },
  ];
  const strike = (i, v = 1) => { if (!ac) return; ac.resume(); PLAY[i].hit(ac.currentTime + 0.002, v); hit = Math.min(1, hit + 0.5); };
  function applause(sec = 3.2) { const t = ac.currentTime; for (let i = 0; i < sec * 34; i++) { const d = Math.random() * sec; puff("bandpass", rnd(800, 2300), 1.2, t + d, rnd(0.03, 0.09), rnd(0.05, 0.22) * Math.min(1, (sec - d) * 0.9)); } }
  function fanfare() { const t = ac.currentTime + 0.05; [[0, 67], [0.14, 67], [0.28, 67], [0.42, 72], [0.8, 70], [1.02, 72], [1.02, 76], [1.02, 79], [1.02, 60]].forEach(([d, m]) => { const f = 440 * 2 ** ((m - 69) / 12), lp = filt("lowpass", 2600), len = d > 1 ? 1.3 : 0.22; lp.connect(bus); tone("sawtooth", f, t + d, len, 0.13, lp); tone("sawtooth", f * 1.004, t + d, len, 0.1, lp); }); }

  // ── 조절값 ──
  const LIM = { key: [-6, 6], tempo: [-5, 5], mel: [0, 8], music: [0, 10], mic: [0, 10], echo: [0, 10], rev: [0, 10] };
  const set = { key: 0, tempo: 0, mel: 3, music: 8, mic: 7, echo: 5, rev: 4 };
  const NAME = { key: "음정", tempo: "템포", mel: "멜로디", music: "뮤직", mic: "마이크", echo: "에코", rev: "리버브" };
  let guide = false, scoring = false, ear = false, showRoll = false;
  function apply() {
    audio.playbackRate = audio.defaultPlaybackRate = 1 + set.tempo * 0.04;
    audio.preservesPitch = audio.webkitPreservesPitch = true;
    if (!ac) return;
    const t = ac.currentTime, to = (p, v) => p.setTargetAtTime(v, t, 0.03);
    if (shifter) shifter.parameters.get("r").setValueAtTime(2 ** (set.key / 12), t);
    to(musicG.gain, (set.music / 8) ** 1.6); to(synth.gain, (set.mel / 8) ** 1.5 * 0.5);
    const cut = now && !now.mr && !guide; to(cutOn.gain, cut ? 1 : 0); to(cutOff.gain, cut ? 0 : 1);
    if (mic) { to(mic.in.gain, (set.mic / 7) ** 1.6); to(mic.out.gain, ear ? 1 : 0); to(mic.echo.gain, set.echo / 10 * 0.55); to(mic.fb.gain, 0.2 + set.echo / 10 * 0.35); to(mic.rev.gain, set.rev / 10 * 0.7); }
  }
  function adjust(k, d) {
    if (ytv && (k === "key" || k === "tempo" || k === "mel")) return osd("TJ 영상은 음정·템포를 바꿀 수 없어요", 2200);
    set[k] = clamp(set[k] + d, ...LIM[k]); apply(); if (ytv && k === "music") ytVol();
    osd(`${NAME[k]} ${k === "key" || k === "tempo" ? (set[k] > 0 ? "+" : "") + set[k] : "■".repeat(set[k]) + "□".repeat(LIM[k][1] - set[k])}`);
    if (k === "key" || k === "tempo") stopNotes();
  }

  // ── 마이크·채점 ──
  async function micOn() {
    if (mic) return true;
    session("play-and-record"); // 재생용으로 두면 아이폰이 마이크를 막는다
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: !ear, noiseSuppression: false, autoGainControl: false } });
      const src = ac.createMediaStreamSource(stream), an = ac.createAnalyser(); an.fftSize = 2048;
      const m = { stream, src, an, buf: new Float32Array(2048), in: gain(1), out: gain(0), echo: gain(0), fb: gain(0.3), rev: gain(0), hist: [] };
      const hp = filt("highpass", 90), dl = ac.createDelay(1), cv = ac.createConvolver(); dl.delayTime.value = 0.21;
      const ir = ac.createBuffer(2, ac.sampleRate * 1.6, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3.2; } cv.buffer = ir;
      src.connect(an); src.connect(hp).connect(m.in); m.sum = gain(1); m.in.connect(m.sum); m.in.connect(dl); dl.connect(m.fb).connect(dl); dl.connect(m.echo).connect(m.sum); m.in.connect(cv).connect(m.rev).connect(m.sum); m.sum.connect(m.out).connect(room0); m.sum.connect(tapV);
      mic = m; apply(); return true;
    } catch (e) { session("playback"); osd(e && e.name === "NotAllowedError" ? "마이크 사용을 허용해 주세요" : "마이크를 쓸 수 없어요", 3500); return false; }
  }
  function micOff() { if (!mic) return; mic.stream.getTracks().forEach((t) => t.stop()); mic.src.disconnect(); mic.out.disconnect(); mic.sum.disconnect(); mic = null; session("playback"); }

  // ── 녹음 ── 반주와 내 목소리를 한 파일로 담는다. 이 기기에만 있고 어디에도 올리지 않는다
  let rec = null, take = null, recArm = false; // rec: 담는 중, take: 다 담아 저장을 기다리는 녹음, recArm: 다음에 시작하는 곡을 녹음한다
  const recType = () => (window.MediaRecorder ? ["audio/mp4;codecs=mp4a.40.2", "audio/webm;codecs=opus", "audio/mp4", ""].find((t) => !t || MediaRecorder.isTypeSupported(t)) : null);
  async function recOn() {
    if (recType() == null) return osd("이 브라우저에서는 녹음할 수 없어요", 3000);
    if (ytv || (now && now.s.tj)) return osd("TJ 영상은 녹음할 수 없어요. 우리 노래만 돼요", 3000);
    if (!(await micOn())) return; if (!running()) { recArm = true; sync(); return osd("노래를 시작하면 녹음해요", 2500); }
    recGo(); osd(ear ? "녹음 시작" : "녹음 시작 · 이어폰을 끼면 더 깨끗해요", 2800);
  }
  function recGo() {
    recArm = false; if (rec || !now || !mic) return sync();
    const late = start.late != null ? start.late - 0.02 : (ac.outputLatency || 0.03) + (ac.baseLatency || 0.01) + 0.03; tapM.delayTime.value = clamp(late, 0, 0.45);
    const out = ac.createMediaStreamDestination(), t = recType(), r = rec = { s: now.s, parts: [], out, ms: 0, at: 0 }; tapD.connect(out);
    try { r.mr = new MediaRecorder(out.stream, { ...(t ? { mimeType: t } : {}), audioBitsPerSecond: 160000 }); r.mr.start(1000); } catch (_) { tapD.disconnect(); rec = null; sync(); return osd("녹음을 시작하지 못했어요", 3000); }
    r.mr.ondataavailable = (e) => { if (e.data.size) r.parts.push(e.data); }; r.done = new Promise((ok) => { r.mr.onstop = ok; r.mr.onerror = ok; });
    if (audio.paused) r.mr.pause(); else r.at = performance.now(); sync(); recTick();
  }
  const recMs = () => (rec ? rec.ms + (rec.at ? performance.now() - rec.at : 0) : 0), mmss = (ms) => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, "0")}`;
  function recTick() { clearTimeout(recTick.t); $("recOn").hidden = !rec; if (!rec) return; $("recOn").lastChild.textContent = `녹음 ${mmss(recMs())}`; recTick.t = setTimeout(recTick, 500); }
  function recHold(on) { if (!rec || rec.mr.state === "inactive") return; if (on && rec.at) { rec.ms = recMs(); rec.at = 0; rec.mr.pause(); } else if (!on && !rec.at) { rec.at = performance.now(); rec.mr.resume(); } }
  function recOff() { // 멈추고 저장 창에 넘길 준비를 한다
    const r = rec; if (!r) return; r.ms = recMs(); rec = null; recTick(); sync(); if (!ear && !scoring) micOff();
    if (r.ms < 1000) { try { r.mr.stop(); } catch (_) {} tapD.disconnect(); return; }
    const t = take = { s: r.s, ms: r.ms, saved: false }; if (r.mr.state !== "inactive") r.mr.stop();
    t.ready = r.done.then(() => { tapD.disconnect(); const type = (r.mr.mimeType || recType()).split(";")[0] || "audio/mp4", d = new Date(), z = (n) => String(n).padStart(2, "0"); t.file = new File(r.parts, `${r.s.name.replace(/[\\/:*?"<>|]/g, " ").trim()} - 내 노래 ${z(d.getMonth() + 1)}${z(d.getDate())}-${z(d.getHours())}${z(d.getMinutes())}.${/webm/.test(type) ? "webm" : "m4a"}`, { type }); t.url = URL.createObjectURL(t.file); });
  }
  const IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1), canSend = (f) => { try { return !!(navigator.canShare && navigator.canShare({ files: [f] })); } catch (_) { return false; } };
  let recWas = 0; // 창을 닫으면 다음 곡으로 넘어갈지
  async function openTake(go) {
    const t = take; if (!t) return; recWas = go ? 1 : 0; if (go) { clearTimeout(over); over = -1; } await t.ready; if (take !== t) return;
    $("takeT").innerHTML = `<b>${esc(t.s.name)}</b>${mmss(t.ms)}`; $("takeA").src = t.url; $("takeS").textContent = t.saved ? "다시 저장" : "저장하기"; $("takeH").hidden = IOS || !canSend(t.file); $("takeM").textContent = IOS ? "저장하기를 누르고 ‘파일에 저장’을 고르세요." : "저장하면 다운로드 폴더에 들어가요."; $("takeX").textContent = "닫기"; delete $("takeX").dataset.sure; $("take").hidden = false; $("takeS").focus({ preventScroll: true });
  }
  function closeTake() {
    const t = take, x = $("takeX"); if (t && !t.saved && !x.dataset.sure) { x.dataset.sure = 1; x.textContent = "저장 안 하고 지우기"; $("takeM").textContent = "아직 저장하지 않았어요. 한 번 더 누르면 녹음이 지워져요."; return; }
    $("take").hidden = true; $("takeA").pause(); $("takeA").removeAttribute("src"); $("takeA").load(); if (t && t.url) setTimeout(() => URL.revokeObjectURL(t.url), 60000); take = null; if (recWas && over === -1) goOn(); recWas = 0;
  }
  async function sendTake(share) {
    const t = take; if (!t || !t.file) return; const kept = () => { t.saved = true; $("takeS").textContent = "다시 저장"; $("takeX").textContent = "닫기"; delete $("takeX").dataset.sure; };
    if (share || (IOS && canSend(t.file))) { try { await navigator.share({ files: [t.file] }); kept(); $("takeM").textContent = "보냈어요."; return; } catch (e) { if (e && e.name === "AbortError") return; } }
    const a = document.createElement("a"); a.href = t.url; a.download = t.file.name; document.body.append(a); a.click(); a.remove(); kept(); $("takeM").textContent = "저장했어요. 다운로드 폴더에서 찾을 수 있어요.";
  }
  $("takeS").addEventListener("click", () => sendTake(false)); $("takeH").addEventListener("click", () => sendTake(true)); $("takeX").addEventListener("click", closeTake); $("takeA").addEventListener("play", () => { if (now && !audio.paused) pause(); });
  addEventListener("beforeunload", (e) => { if (rec || (take && !take.saved)) e.preventDefault(); });
  function voicePitch() { // 마이크 소리의 음 높이(MIDI). 없으면 0
    const b = mic.buf; mic.an.getFloatTimeDomainData(b);
    const n = 1024, x = voicePitch.x ||= new Float32Array(n), sr = ac.sampleRate / 2; let e = 0;
    for (let i = 0; i < n; i++) { x[i] = (b[i * 2] + b[i * 2 + 1]) / 2; e += x[i] * x[i]; }
    const loud = Math.sqrt(e / n), low = mic.low ?? 0.004; mic.low = loud < low ? low + (loud - low) * 0.4 : Math.min(0.012, low * 1.004); // 방의 잡음 크기: 조용해지면 바로, 커질 때는 천천히 따라간다
    if (loud < Math.max(0.006, mic.low * 2.4)) return 0; // 작은 목소리도 놓치지 않으면서 잡음은 거른다
    const lo = Math.floor(sr / 900), hi = Math.min(n >> 1, Math.floor(sr / 75)), c = voicePitch.c ||= new Float32Array(n); let mx = 0;
    for (let L = lo - 1; L <= hi + 1; L++) { let s = 0, p = 0, q = 0; for (let i = 0; i < n - L; i++) { s += x[i] * x[i + L]; p += x[i] * x[i]; q += x[i + L] * x[i + L]; } c[L] = s / Math.sqrt(p * q + 1e-9); if (L >= lo && L <= hi && c[L] > mx) mx = c[L]; }
    if (mx < 0.8) return 0;
    for (let L = lo; L <= hi; L++) if (c[L] >= 0.9 * mx && c[L] >= c[L - 1] && c[L] >= c[L + 1]) { const d = c[L - 1] - 2 * c[L] + c[L + 1]; return 69 + 12 * Math.log2(sr / (L + (d ? 0.5 * (c[L - 1] - c[L + 1]) / d : 0)) / 440); }
    return 0;
  }
  // 부른 음 하나가 악보와 얼마나 가까운지. 0.5반음 안쪽은 만점, 2.5반음부터 0점 (옥타브가 달라도 맞은 것으로 친다)
  const credit = (d) => clamp((2.5 - d) / 2, 0, 1), apart = (p, m) => Math.abs((((p - m) % 12) + 18) % 12 - 6);
  function near(p, at, N, from = 0) { // 그 순간의 음표와의 거리. 음이 바뀌는 순간에는 앞뒤 음표를 다 인정한다. need: 지금 불러야 하는 때인지
    let d = 9, need = false;
    for (let i = from; i < N.length && N[i][0] < at + 0.1; i++) { const end = N[i][0] + N[i][1]; if (N[i][0] <= at && end > at) need = true; if (end > at - 0.14) d = Math.min(d, apart(p, N[i][2])); }
    return [d, need];
  }
  const startAt = (N, t) => { let a = 0, b = N.length; while (a < b) { const m = (a + b) >> 1; N[m][0] + N[m][1] < t ? a = m + 1 : b = m; } return Math.max(0, a - 3); };
  function delayOf(sung, N, was = 0.09) { // 소리가 마이크를 거쳐 들어오기까지 늦는 시간(초). 기기마다 다르므로 가장 잘 맞는 값을 찾는다
    const v = sung.filter((q) => q[1]).slice(-1200); if (v.length < 60) return was; let best = -1, at = was;
    for (let g = 0; g < 0.42; g += 0.03) { let e = 0; for (const [t, p, rate] of v) { const T = t - g * rate, [d, need] = near(p, T, N, startAt(N, T)); if (need) e += credit(d); } e *= 1 - Math.abs(g - 0.09) * 0.12; if (e > best) { best = e; at = g; } }
    return at;
  }
  function judge(ct) { // 0.05초마다: 부른 음을 적어 두고, 지금 불러야 할 음과 비교해 화면에 보여 준다
    let p = voicePitch(); const l = mic.last ||= []; l.push(p); if (l.length > 3) l.shift();
    if (p) { const v = l.filter(Boolean); if (v.length === 3) { const m = [...v].sort((a, b) => a - b)[1]; if (Math.abs(p - m) > 5) p = m; } } // 한순간 튄 값은 앞뒤에 맞춘다
    const rate = audio.playbackRate, k = p && p - set.key; now.sung.push([ct, k, rate]);
    if (now.sung.length % 160 === 0) now.late = delayOf(now.sung, now.notes, now.late);
    if (p) { const T = ct - now.late * rate; mic.hist.push([T, p, near(k, T, now.notes, startAt(now.notes, T))[0] < 1.2]); if (mic.hist.length > 400) mic.hist.shift(); }
  }
  // 노래가 끝난 뒤 처음부터 다시 견주어 매긴다. 음정(음 높이), 박자(소절을 제때 시작했는지), 완창(빠뜨리지 않았는지)
  function grade(sung, N, late) {
    late = delayOf(sung, N, late); let need = 0, sang = 0, fit = 0; const S = sung.map(([t, p, rate]) => [t - late * rate, p]);
    for (const [t, p] of S) { const [d, on] = near(p, t, N, startAt(N, t)); if (!on) continue; need++; if (p) { sang++; fit += credit(d); } }
    if (!need || sang < 40) return null;
    const pitch = clamp((fit / sang - 0.34) / 0.6, 0, 1), full = clamp(sang / need / 0.86, 0, 1); // 아무 음이나 내도 0.34 쯤은 맞는다. 녹음에서 뽑은 악보라 0.94 면 만점
    let hits = 0, all = 0;
    for (let i = 0; i < N.length; i++) { // 앞에 쉼이 있는 음 = 소절의 시작
      const a = N[i][0]; if (i && a - N[i - 1][0] - N[i - 1][1] < 0.3) continue;
      const w = S.filter(([t]) => t > a - 0.75 && t < a + 0.75); if (w.length < 18) continue; all++; let best = 9;
      for (let j = 3; j < w.length; j++) if (w[j][1] && !w[j - 1][1] && !w[j - 2][1] && !w[j - 3][1]) best = Math.min(best, Math.abs(w[j][0] - a));
      hits += clamp((0.42 - best) / 0.34, 0, 1);
    }
    const beat = all < 4 ? Math.min(pitch, full) : clamp(hits / all / 0.88, 0, 1), sum = pitch * 0.6 + beat * 0.15 + full * 0.25;
    const pct = (v) => Math.round(v * 100); return { score: Math.round(clamp(35 + 65 * sum * (0.3 + 0.7 * full), 0, 100)), parts: [["음정", pct(pitch)], ["박자", pct(beat)], ["완창", pct(full)]] };
  }

  // ── 멜로디 안내음 ──
  let live = [];
  function stopNotes() { live.forEach((o) => { try { o.stop(); } catch (_) {} }); live = []; if (now) now.si = -1; }
  function melody(ct) {
    const N = now.notes, rate = audio.playbackRate;
    if (now.si < 0) { now.si = N.findIndex((n) => n[0] >= ct); if (now.si < 0) now.si = N.length; }
    while (now.si < N.length && N[now.si][0] < ct + 0.28) {
      const [s, len, m] = N[now.si++]; if (!set.mel || s < ct - 0.05) continue;
      const t = ac.currentTime + Math.max(0, (s - ct) / rate), f = 440 * 2 ** ((m + set.key - 69 + (now.up ? 12 : 0)) / 12), L = Math.max(0.09, len / rate);
      const g = gain(0); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.34, t + 0.018); g.gain.setTargetAtTime(0.2, t + 0.05, 0.12); g.gain.setTargetAtTime(0, t + L - 0.03, 0.03); g.connect(synth);
      [["triangle", 1, 1], ["sine", 2, 0.32], ["sine", 3, 0.1]].forEach(([type, k, v]) => { const o = ac.createOscillator(), a = gain(v); o.type = type; o.frequency.value = f * k; o.connect(a).connect(g); o.start(t); o.stop(t + L + 0.15); live.push(o); o.onended = () => { live = live.filter((q) => q !== o); }; });
    }
  }

  // ── 재생 ──
  let now = null, queue = [], pend = null, token = 0, over = 0;
  const card = (html) => { $("card").innerHTML = html; };
  let osdT; function osd(text, ms = 1500) { const o = $("osd"); o.textContent = text; o.classList.add("on"); clearTimeout(osdT); osdT = setTimeout(() => o.classList.remove("on"), ms); }
  const label = (s) => (s.tj ? `<u>TJ</u>${esc(s.name)}<s> - ${esc(s.by)}</s>` : `<u>${s.no}</u>${esc(s.name)}${s.by ? `<s> - ${esc(s.by)}</s>` : ""}`);
  function bar() { $("bar").hidden = !now; if (now) $("barT").innerHTML = label(now.s); $("barQ").textContent = queue.length ? `예약 ${queue.length}곡` : ""; }
  function idle() { if (overtime()) return closing(); ytStop(); clearLyr(); now = null; bar(); back(); card(ONLY && songs[0] ? `<h2>${esc(songs[0].name)}</h2><p>시작을 누르면 이 곡을 불러요</p><small>공유받은 곡 · ${esc(songs[0].by ? "Producer. " + songs[0].by : "Bunny 노래방")} · 번호 ${songs[0].no}</small>` : `<h2>노래를 선택해 주세요</h2><p>번호를 누르고 시작, 또는 노래책</p><small>${rankRows("month")[0] ? `${monthName()} 1위 ${esc(rankRows("month")[0].n)} · ${+rankRows("month")[0].p}점` : `우리 노래 ${songs.length}곡 · TJ 노래방 검색`}</small>`); }
  function back(s) { // 배경 영상: 별밤 → 한강 야경 → 곡 커버가 돌아가며 나온다
    const list = ["skins/karaoke/sky.webp", "skins/drive/far-l.webp"]; if (s && s.cover) list.splice(1, 0, url(s.cover, s.v)); let i = 0; const L = [...$("bg").children];
    const go = () => { const a = L[i % 2], b = L[(i + 1) % 2]; a.style.backgroundImage = `url("${list[i % list.length]}")`; a.classList.add("on"); b.classList.remove("on"); i++; };
    clearInterval(back.t); go(); back.t = setInterval(go, 24000);
  }
  let cur = null, hist = []; // 지금(또는 방금) 부른 곡과 그전에 부른 곡들
  function goNext() { if (!queue.length) return osd("예약한 다음 곡이 없어요", 2000); const s = queue[0]; next(); osd(`다음 곡 ▶ ${s.name}`, 2000); }
  function goPrev() {
    const on = now || ytv || pend, s = on ? hist.pop() : cur; if (!s) return osd("이전 곡이 없어요", 2000);
    if (on && cur) queue.unshift(cur); start(s, true); osd(`◀ 이전 곡 ${s.name}`, 2000); // 부르던 곡은 다음 곡 자리로 돌려놓는다
  }
  async function start(s, back2) {
    if (overtime()) { if (!queue.includes(s)) queue.unshift(s); hideFind(); num(""); bar(); if (now || ytv) return osd("시간이 다 됐어요. 연장하면 이어서 불러요", 3500); clearTimeout(over); over = 0; return closing(); }
    if (!back2 && cur && cur !== s) { hist.push(cur); if (hist.length > 50) hist.shift(); } cur = s;
    clearTimeout(over); over = 0; hideFind(); num("");
    if (rec) recOff(); if (s.tj) return openTJ(s);
    ytStop(); const me = ++token; pend = null; stopNotes(); audio.pause(); clearLyr();
    now = { s, lines: [], notes: [], ni: 0, si: -1, sung: [], cheat: guide, ticket: null, late: start.late ?? 0.09, mr: false, ready: false }; bar(); back(s); if (mic) mic.hist = [];
    card(`<small>${s.no}</small><h2>${esc(s.name)}</h2><p>${s.by ? "노래 " + esc(s.by) : ""}</p>`);
    const n = now, [lines, m] = await Promise.all([lyricsOf(s), melodyOf(s)]); if (me !== token) return;
    n.mr = !!m; n.g = beatsOf(m && m.g); n.h = m && m.h; n.notes = m ? m.n : []; n.lines = time(lines, n.notes, m && m.w);
    const mid = n.notes.map((q) => q[2]).sort((a, b) => a - b)[n.notes.length >> 1]; n.up = mid < 60;
    n.ready = true; load(0); if (scoring) ticket(); if (recArm) recGo();
    const c = store.get("fav", {}); c[s.id] = (c[s.id] || 0) + 1; store.set("fav", c);
    try { if (!start.lock || start.lock.released) start.lock = await navigator.wakeLock.request("screen"); } catch (_) {}
  }
  function load(at) {
    const s = now.s, me = token; stopNotes();
    audio.src = AUDIO_BASE + (now.mr && !guide ? `mr/${s.id}.m4a?v=${now.h}` : url(s.src, s.v));
    if (at) audio.addEventListener("loadedmetadata", () => { if (me === token) audio.currentTime = at; }, { once: true });
    apply(); audio.play().catch((e) => { if (me === token && e.name === "NotAllowedError") card(`<h2>시작을 한 번 더 눌러 주세요</h2>`); });
  }
  const running = () => now && now.ready;
  function finish(cut) { // 곡이 끝났을 때 (cut: 취소로 끝냄)
    const s = now, g = scoring && mic && !cut ? grade(s.sung, s.notes, s.late) : null, pt = g && g.score; if (g) start.late = s.late; token++; stopNotes(); audio.pause(); clearLyr(); now = null; bar(); if (rec) recOff();
    if (cut) return goOn();
    if (pt != null) {
      fanfare(); let k = 0; const say = pt >= 95 ? "가수가 따로 없네요!" : pt >= 85 ? "정말 잘 부르셨어요!" : pt >= 70 ? "멋진 무대였어요!" : "다음엔 더 잘할 수 있어요!";
      const roll = setInterval(() => { const end = ++k > 22; card(`<p>점수</p><div class="pt">${end ? pt : Math.floor(rnd(40, 100))}</div><p>${end ? say : "&nbsp;"}</p><div class="parts">${g.parts.map(([n, v]) => `<span>${n}<i><b style="width:${end ? v : 0}%"></b></i><em>${end ? v : "&nbsp;"}</em></span>`).join("")}</div>`); if (end) { clearInterval(roll); if (over) applause(); } }, 70);
    } else { card(`<h2>수고하셨습니다</h2><p>${scoring && mic ? "노래가 너무 짧아 점수를 내지 못했어요" : "정밀채점을 켜면 점수가 나오고 순위에 올릴 수 있어요"}</p>`); applause(); }
    const can = pt != null && s.ticket && !s.cheat; if (can) setTimeout(() => { if (over === hold) askRank(s, pt); }, 3600);
    const hold = over = setTimeout(goOn, pt != null ? 7500 : 4500);
  }
  function goOn() { over = 0; if (take && $("take").hidden) return openTake(true); queue.length ? next() : idle(); }
  function next() { const s = queue.shift(); bar(); if (!s) return idle(); start(s); }
  // TJ 곡: 유튜브 재생기를 TV 자리에 띄운다. 유튜브가 바깥 재생을 거절하면(오류 101·150) 그때는 유튜브로 여는 단추를 보여 준다
  let ytv = null, ytp = null, ytReady = null;
  const ytUrl = (s) => `https://www.youtube.com/watch?v=${encodeURIComponent(s.id)}`;
  // TV에서 열린 TJ 영상 (이 휴대폰에서 겪은 것만). 유튜브의 답은 나라와 때에 따라 달라서, 다시 거절되면 지운다
  const okTV = store.get("tv", {}), sameSong = (s) => (s.name + "|" + s.by).replace(/\s/g, "").toLowerCase();
  function mark(s, ok) { if (ok) okTV[s.id] = { name: s.name, by: s.by, tag: s.tag, t: Date.now() }; else if (okTV[s.id]) delete okTV[s.id]; else return; store.set("tv", okTV); if (ok) pin(); }
  let baked = []; // 모두에게 고정된 곡: 운영자 기기에서 찾는 대로 서버(api/tv)에 쌓인다. tj-tv.json 은 손으로 넣는 곡
  const bake = (l) => { const m = new Map(baked.map((v) => [v.id, v])); l.forEach(([id, name, by, tag]) => m.set(id, { tj: true, id, name, by: by || "", tag: tag || "" })); baked = [...m.values()]; };
  const getJson = (u, o) => fetch(u, o).then((r) => (/json/.test(r.headers.get("content-type") || "") ? r.json().then((d) => (r.ok ? d : { status: r.status })) : null)).catch(() => null);
  ["tj-tv.json", "api/tv"].forEach((u) => getJson(u).then((d) => { if (d && d.items) bake(d.items); }));
  let owner = null, pinT = 0, pinAt = 0; // owner: 이 기기가 운영자로 로그인했는지 (null 은 아직 모름)
  const askOwner = async () => { if (owner === null) { const d = await getJson("api/me"); owner = !!d && d.role === "owner"; } return owner; };
  // 찾은 곡을 모두에게 고정한다. 저장소가 느리게 퍼져도 빠지는 곡이 없게 늘 전부 보낸다. 1분에 한 번까지만
  async function pin(now) {
    clearTimeout(pinT); pinT = 0; const have = new Set(baked.map((v) => v.id)), l = Object.entries(okTV).map(([id, v]) => [id, v.name, v.by, v.tag]); if (!l.some((v) => !have.has(v[0])) || !(await askOwner())) return;
    const wait = pinAt + 60000 - Date.now(); if (!now && wait > 0) { pinT ||= setTimeout(pin, wait); return; } pinAt = Date.now();
    const d = await getJson("api/tv", { method: "POST", headers: { "x-bunny": "1", "content-type": "application/json" }, body: JSON.stringify({ items: l }) }); if (d && d.ok) { bake(l); const e = $("pinned"); if (e) e.textContent = PINNED(); } else if (d && (d.status === 401 || d.status === 403)) owner = false; else pinT ||= setTimeout(pin, 60000);
  }
  const PINNED = () => (Object.keys(okTV).some((id) => !baked.some((v) => v.id === id)) ? "찾은 곡을 모두에게 고정하는 중이에요." : `찾은 곡은 모든 사용자의 노래책에 자동으로 고정돼요 (지금 ${baked.length}곡).`);
  const tvSongs = () => [...Object.entries(okTV).map(([id, v]) => ({ tj: true, id, ...v })), ...baked.filter((v) => !okTV[v.id])].sort((a, b) => a.name.localeCompare(b.name, "ko"));
  // 같은 곡의 다른 버전: 열린 적 있는 것 → 보통 버전 → 남자키·여자키 → 멜로디제거. 마지막에 처음 것을 한 번 더 해 본다
  // 한국에서는 TJ 영상이 거의 다 거절된다(403곡 중 2곡만 됨). 되는 곡이 10곡도 없는 기기에서는 찾기 한도(하루 약 100번)를 쓰지 않는다
  async function versions(s) {
    const k = sameSong(s), r = Object.keys(okTV).length < 10 ? {} : await Promise.race([tjFind(`${s.name} ${s.by}`.trim().slice(0, 60)), new Promise((d) => setTimeout(d, 3500, {}))]), seen = new Set([s.id]), rank = (v) => (okTV[v.id] ? 0 : !v.tag ? 1 : /키/.test(v.tag) ? 2 : 3);
    return [...tvSongs(), ...(r.items || [])].filter((v) => sameSong(v) === k && !v.out && !seen.has(v.id) && seen.add(v.id)).sort((a, b) => rank(a) - rank(b)).slice(0, 6).concat(s.out ? [] : s);
  }
  const ytApi = () => (ytReady ||= new Promise((ok, no) => { if (window.YT && YT.Player) return ok(); window.onYouTubeIframeAPIReady = ok; const j = document.createElement("script"); j.src = "https://www.youtube.com/iframe_api"; j.onerror = () => { ytReady = null; no(); }; document.head.append(j); setTimeout(no, 12000); }));
  function ytStop() { ytv = null; $("ytOpen").hidden = true; $("yt").hidden = true; tv.classList.remove("ytv"); if (ytp) { try { ytp.destroy(); } catch (_) {} ytp = null; } $("yt").innerHTML = ""; }
  // 거절된 곡은 유튜브를 바로 연다. 방금 누른 것이 아니면(예약곡으로 넘어온 때) 브라우저가 새 창을 막으므로 단추를 보여 준다
  function ytShut(s, why) { ytStop(); back(); if ((!navigator.userActivation || navigator.userActivation.isActive) && ytOut(s, true)) return; pend = s; card(`<small>TJ 노래방</small><h2>${esc(s.name)}</h2><p>${why}</p><button data-go>유튜브에서 부르기</button>`); }
  function ytOut(s, auto) {
    let w = null; try { w = window.open(ytUrl(s), "_blank"); if (w) w.opener = null; } catch (_) {} if (!w && auto) return false;
    pend = null; card(`<small>TJ 노래방</small><h2>${esc(s.name)}</h2><p>유튜브에서 부르는 중이에요</p>${queue.length ? "<small>돌아와서 시작을 누르면 다음 곡</small>" : ""}`); return true;
  }
  const BLOCK = "이 곡은 TV에서 틀 수 없대요. 유튜브에서 불러요";
  async function openTJ(s) {
    if (now) { stopNotes(); audio.pause(); clearLyr(); now = null; } ytStop(); pend = null; const me = ++token; bar();
    card(`<small>TJ 노래방</small><h2>${esc(s.name)}</h2><p>불러오는 중…</p>`);
    try { await ytApi(); } catch (_) { if (me === token) ytShut(s, "TV에 불러오지 못했어요"); return; } if (me !== token) return;
    let rest = null, on = s; // on: 지금 트는 버전
    ytv = s; $("yt").innerHTML = "<div></div>"; $("yt").hidden = false; $("ytOpen").hidden = false; tv.classList.add("ytv"); if (land()) peek(); card("");
    ytp = new YT.Player($("yt").firstChild, { videoId: s.id, width: "100%", height: "100%", playerVars: { autoplay: 1, playsinline: 1, rel: 0, origin: location.origin }, events: {
      onReady: (e) => { if (me === token) { ytVol(); e.target.playVideo(); } },
      onError: async (e) => {
        if (me !== token) return; mark(on, false); if (!rest) { osd("다른 버전을 찾는 중…", 2500); rest = await versions(s); if (me !== token) return; }
        if (!rest.length) return ytShut(s, e.data === 101 || e.data === 150 ? BLOCK : "이 영상을 TV에서 틀 수 없어요"); on = rest.shift(); e.target.loadVideoById(on.id);
      },
      onStateChange: (e) => { if (me !== token) return; if (e.data === 1 && !on.seen) { on.seen = true; mark(on, true); if (on.id !== s.id) osd(on.tag ? `${on.tag} 버전으로 틀어요` : "TV에서 되는 버전으로 틀어요", 3000); } if (e.data !== 0) return; token++; ytStop(); applause(); card("<h2>수고하셨습니다</h2>"); over = setTimeout(() => { over = 0; queue.length ? next() : idle(); }, 4000); },
    } });
  }
  function ytVol() { try { ytp.setVolume(set.music * 10); } catch (_) {} }
  function reserve(s, first) { if (!now && !pend && !over && !ytv) return start(s); first ? queue.unshift(s) : queue.push(s); bar(); osd(`${first ? "우선예약" : "예약"}: ${s.name}`); num(""); }
  audio.addEventListener("ended", () => { if (running()) finish(); });
  audio.addEventListener("error", () => { if (running() && audio.src) { if (now.mr && !guide) { now.mr = false; load(audio.currentTime || 0); } else { token++; now = null; bar(); clearLyr(); card("<h2>곡을 불러오지 못했어요</h2><p>인터넷 연결을 확인해 주세요</p>"); } } });
  audio.addEventListener("seeked", stopNotes); audio.addEventListener("pause", stopNotes); audio.addEventListener("pause", () => recHold(true)); audio.addEventListener("playing", () => recHold(false));
  function pause() { if (!running()) return; if (audio.paused) { ac.resume(); audio.play(); osd("다시 시작"); } else { audio.pause(); osd("일시정지 · 화면을 누르면 다시 시작", 3000); } }
  function jump() { // 간주점프: 다음 가사 3초 앞으로
    if (!running()) return; const ct = audio.currentTime, L = now.lines.find((l) => l.text && l.a > ct + 3.4);
    const cur = now.lines.find((l) => l.text && l.a <= ct && l.b > ct); if (cur || !L) return osd(cur ? "간주 때 누르면 건너뛰어요" : "남은 가사가 없어요"); audio.currentTime = L.a - 3.2; osd("간주점프");
  }

  // ── 가사 ──
  const wide = (c) => (/[ㄱ-힣]/.test(c) ? 1 : c === " " ? 0.32 : /[A-Z0-9]/.test(c) ? 0.62 : 0.48);
  // 글자마다 부르는 데 드는 몫: 한글은 한 글자가 한 소리, 영어는 모음 묶음 하나가 한 소리, 띄어쓰기는 0
  const load1 = (text) => { const ch = [...text], w = ch.map((c) => (/[ㄱ-힣]/.test(c) ? 1 : 0)); let n = 0; for (const m of text.matchAll(/[A-Za-z'’]+|\d/g)) { const len = [...m[0]].length, k = Math.max(1, (m[0].toLowerCase().replace(/([^aeiouy])e$/, "$1").match(/[aeiouy]+/g) || []).length), at = [...text.slice(0, m.index)].length; for (n = 0; n < len; n++) w[at + n] = k / len; } return w; };
  // 줄마다 글자가 채워지는 시각 c = [[시작, 끝], ...] 을 정한다. w: 노래를 듣고 찾아 둔 글자 시각 (scripts/word_times.py). 없는 줄은 멜로디로 짐작한다
  function time(lines, notes, w) {
    const known = new Map((w || []).map((q) => [Math.round(q[0] * 100), q]));
    return lines.map((l, i) => {
      const ch = [...l.text], k = known.get(Math.round(l.t * 100));
      if (k && k[1].length === ch.length) {
        const T = k[1], c = T.map((a, n) => { // 다음 글자까지 천천히 채우되, 그 사이에 목소리가 끊기면 끊긴 데까지만
          const b = T[n + 1] ?? k[2]; let e = b; if (b - a > 0.45) { e = a + 0.3; for (const [s, d] of notes) if (s < e + 0.15 && s + d > e) e = Math.min(b, s + d); }
          return [a, Math.max(a + 0.02, Math.min(b, e))];
        });
        return { ...l, c, a: T[0], b: Math.max(k[2], T[T.length - 1] + 0.1) };
      }
      const nx = lines[i + 1] ? lines[i + 1].t : l.t + 8, est = Math.max(1.2, ch.reduce((s, c) => s + wide(c), 0) * 0.34), v = [];
      for (const [s, d] of notes) { const a = Math.max(s, l.t - 0.25), b = Math.min(s + d, nx - 0.05); if (b - a > 0.05) { const p = v[v.length - 1]; if (p && a - p[1] < 0.35) p[1] = b; else if (!p || a - p[1] < 2.5) v.push([a, b]); } }
      const len = () => v.reduce((s, q) => s + q[1] - q[0], 0); if (len() < Math.min(est, nx - l.t) * 0.35) v.splice(0, 9e9, [l.t, Math.min(nx - 0.05, l.t + est)]);
      const u = load1(l.text), all = u.reduce((s, q) => s + q, 0) || 1, sum = len(), at = (d, late) => { for (const [a, b] of v) { if (d < b - a || (!late && d <= b - a)) return a + d; d -= b - a; } return v[v.length - 1][1]; };
      let d = 0, last = -1; const c = u.map((q) => { let a = at(d / all * sum, true); if (q === 1) { const on = notes.find((n) => Math.abs(n[0] - a) < 0.1); if (on) a = on[0]; } a = Math.max(last, a); d += q; const b = Math.max(a + 0.02, at(d / all * sum)); last = a; return [a, b]; }); // 가까운 음이 있으면 그 음이 시작될 때로
      return { ...l, c, a: v[0][0], b: v[v.length - 1][1] };
    });
  }
  const slot = [...$("lyr").children]; let shown = [-1, -1], done = [-1, -1];
  function clearLyr() { slot.forEach((p, i) => { p.innerHTML = ""; shown[i] = done[i] = -1; }); $("dots").querySelectorAll("i").forEach((d) => d.classList.remove("on")); }
  function put(i, k) {
    if (shown[i] === k) return; shown[i] = k; done[i] = -1; const p = slot[i]; if (k < 0) { p.innerHTML = ""; return; }
    const t = esc(now.lines[k].text); p.style.transform = ""; p.innerHTML = `<span class="a"><i>${t}</i><i>${t}</i></span><span class="b" aria-hidden="true"><i>${t}</i><i>${t}</i></span>`;
    const L = now.lines[k]; if (!L.x || L.xw !== p.offsetWidth) { // 글자마다의 자리 (0~1)
      const node = p.querySelector(".a i").firstChild, R = document.createRange(), box = p.getBoundingClientRect(); let o = 0; L.xw = p.offsetWidth;
      L.x = [...L.text].map((ch) => { R.setStart(node, o); R.setEnd(node, o += ch.length); const q = R.getBoundingClientRect(); return [(q.left - box.left) / box.width, (q.right - box.left) / box.width]; });
    }
    const w = p.offsetWidth, max = tv.clientWidth * 0.88; if (w > max) p.style.transform = `scale(${max / w})`;
  }
  function paint(ct) {
    const L = now.lines, sing = L.filter((l) => l.text); if (!sing.length) { card(ct < 5 || !running() ? $("card").innerHTML : ""); return; }
    let k = sing.findIndex((l) => l.b + 0.35 > ct); if (k < 0) k = sing.length; // 지금 부르거나 곧 부를 줄
    const cur = sing[k], prev = sing[k - 1], wait = cur ? cur.a - ct : 0, gap = cur ? cur.a - (prev ? prev.b : 0) : 0;
    if (now.sing !== sing.length) { now.sing = sing.length; now.lines = sing; }
    const intro = !prev && ct < Math.min(5, cur ? cur.a - 3.4 : 5), rest = gap > 9 && wait > 3.4;
    if (!intro) card(rest && ct > 5 && prev ? "<p>♪ 간주중 ♪</p>" : "");
    const see = cur && !intro && !(rest && (prev ? ct > prev.b + 1.2 : true));
    if (!see) { if (!cur && prev && ct < prev.b + 1.5) return; put(0, -1); put(1, -1); }
    else { put(k % 2, k); const o = (k + 1) % 2; if (k + 1 < sing.length && sing[k + 1].a - cur.b < 9 && (!prev || ct > cur.a + 0.35 || shown[o] < 0 || prev.b + 1 < ct)) put(o, k + 1); else if (shown[o] > k + 1 || (shown[o] < k && prev && ct > prev.b + 1)) put(o, -1); }
    slot.forEach((p, i) => { const l = sing[shown[i]]; if (!l) return; let n = l.c.length - 1; while (n >= 0 && l.c[n][0] > ct) n--; const f = n < 0 ? 0 : l.x[n][0] + (l.x[n][1] - l.x[n][0]) * clamp((ct - l.c[n][0]) / (l.c[n][1] - l.c[n][0]), 0, 1), r = n === l.c.length - 1 && ct >= l.c[n][1] ? 100 : Math.round(f * 1000) / 10; if (r !== done[i]) { done[i] = r; p.children[1].style.clipPath = r >= 100 ? "inset(-20% -5% -20% -5%)" : r <= 0 ? "inset(-20% 110% -20% -5%)" : `inset(-20% ${100 - r}% -20% -5%)`; } });
    const cd = cur && gap > 5 && wait > 0 && wait < 3.1 ? Math.ceil(wait) : 0; $("dots").querySelectorAll("i").forEach((e, i) => e.classList.toggle("on", i < cd)); $("dots").style.cssText = k % 2 ? "left:auto;right:7.5%;top:66%" : "";
  }
  function drawRoll(ct) {
    const c = $("roll"), g = c.getContext("2d"), W = c.width, H = c.height, N = now.notes; g.clearRect(0, 0, W, H); if (!N.length) return;
    const px = W / 7, x0 = W * 0.32, X = (t) => x0 + (t - ct) * px, near = N.filter((n) => n[0] < ct + 6 && n[0] + n[1] > ct - 3); if (!near.length) return;
    const mid = near.map((n) => n[2]).sort((a, b) => a - b)[near.length >> 1]; drawRoll.m = (drawRoll.m ?? mid) + (mid - (drawRoll.m ?? mid)) * 0.05; const Y = (m) => H / 2 - (m - drawRoll.m) * H / 22;
    g.strokeStyle = "rgba(255,255,255,.12)"; for (let i = -9; i <= 9; i += 3) { g.beginPath(); g.moveTo(0, Y(Math.round(drawRoll.m) + i)); g.lineTo(W, Y(Math.round(drawRoll.m) + i)); g.stroke(); }
    near.forEach((n) => { g.fillStyle = n[0] + n[1] < ct ? "#5a6cc9" : n[0] <= ct ? "#fff" : "#8fd6ff"; g.beginPath(); g.roundRect(X(n[0]), Y(n[2]) - 8, Math.max(8, n[1] * px - 2), 16, 8); g.fill(); });
    g.fillStyle = "#ff3d6e"; g.fillRect(x0 - 1, 0, 3, H);
    if (mic) mic.hist.forEach(([t, p, ok]) => { if (t < ct - 3 || t > ct + 0.2) return; let m = p - set.key; while (m - drawRoll.m > 6.5) m -= 12; while (drawRoll.m - m > 6.5) m += 12; g.fillStyle = ok ? "#45ff8a" : "#ffb02e"; g.fillRect(X(t), Y(m) - 3, 9, 6); });
  }

  // ── 번호 입력·찾기 ──
  let digits = "", find = null;
  const byNo = (n) => songs.find((s) => String(s.no) === n);
  function num(v) { digits = v; const s = byNo(v); $("num").hidden = !v; $("num").innerHTML = v ? `<b>${v}</b><span>${s ? esc(s.name) : v.length === 5 ? "없는 번호예요" : "곡 번호"}</span>` : ""; }
  const CHO = "ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ", JUNG = "ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ", JONG = " ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ";
  const PAIR = { ㅗㅏ: "ㅘ", ㅗㅐ: "ㅙ", ㅗㅣ: "ㅚ", ㅜㅓ: "ㅝ", ㅜㅔ: "ㅞ", ㅜㅣ: "ㅟ", ㅡㅣ: "ㅢ", ㄱㅅ: "ㄳ", ㄴㅈ: "ㄵ", ㄴㅎ: "ㄶ", ㄹㄱ: "ㄺ", ㄹㅁ: "ㄻ", ㄹㅂ: "ㄼ", ㄹㅅ: "ㄽ", ㄹㅌ: "ㄾ", ㄹㅍ: "ㄿ", ㄹㅎ: "ㅀ", ㅂㅅ: "ㅄ" };
  function compose(keys) { // 누른 자모를 글자로 모은다
    let out = "", i = 0; const V = (c) => c && JUNG.includes(c), C = (c) => c && CHO.includes(c);
    while (i < keys.length) {
      if (!C(keys[i]) || !V(keys[i + 1])) { out += keys[i++]; continue; }
      const a = keys[i++]; let b = keys[i++], c = " "; if (PAIR[b + keys[i]] && V(keys[i])) b = PAIR[b + keys[i++]];
      if (C(keys[i]) && JONG.includes(keys[i]) && !V(keys[i + 1])) { c = keys[i++]; if (C(keys[i]) && PAIR[c + keys[i]] && !V(keys[i + 1])) c = PAIR[c + keys[i++]]; }
      out += String.fromCharCode(0xac00 + (CHO.indexOf(a) * 21 + JUNG.indexOf(b)) * 28 + JONG.indexOf(c));
    }
    return out;
  }
  const flat = (s) => s.toLowerCase().replace(/[\s_,.'()·-]/g, "");
  const first = (s) => { const c = s.charCodeAt(0) - 0xac00; return c >= 0 && c < 11172 ? CHO[(c / 588) | 0] : s[0] || ""; }, heads = (s) => [...flat(s)].map(first).join("");
  function look(q, mode) { const k = flat(q); if (!k) return songs; if (mode !== "ly" && [...k].every((c) => CHO.includes(c))) return songs.filter((s) => (mode !== "by" && heads(s.name).includes(k)) || (mode !== "ti" && heads(s.by).includes(k))); return songs.filter((s) => (mode !== "by" && mode !== "ly" && flat(s.name).includes(k)) || (mode !== "ti" && mode !== "ly" && flat(s.by).includes(k)) || ((mode === "ly" || mode === "all") && s.words && s.words.includes(k))); }
  const words = () => (words.p ||= loaded.then(() => Promise.all(songs.map((s) => lyricsOf(s).then((l) => { s.words = flat(l.map((x) => x.text).join("")); })))));
  async function tjFind(q, by = "q") {
    if (!q || ONLY) return { items: [] }; const c = tjFind.c ||= {}, k = by + q; if (c[k]) return c[k];
    try { const r = await fetch(`tj?${by}=${by === "list" ? q : encodeURIComponent(q)}`); if (!/json/.test(r.headers.get("content-type") || "")) return { off: true }; const d = await r.json(); if (d.items) { d.items = d.items.map((v) => { const m = v.title.replace(/^\s*\[TJ노래방[^\]]*\]\s*/, "").replace(/\s*\/\s*TJ Karaoke.*$/i, ""), i = m.lastIndexOf(" - "); return { tj: true, id: v.id, out: v.out, tag: (v.title.match(/^\s*\[TJ노래방\s*\/\s*([^\]]+)\]/) || [])[1]?.trim() || "", name: i > 0 ? m.slice(0, i) : m, by: i > 0 ? m.slice(i + 3) : "" }; }); c[k] = d; } return d; } catch (_) { return { off: true }; }
  }
  const tjLink = (q) => TJ + (q ? "/search?query=" + encodeURIComponent(q) : "/videos");
  const MODE = { all: "전체", ti: "제목", by: "가수", ly: "가사", tj: "TJ 노래방" };
  function hideFind() { find = null; $("find").hidden = true; document.querySelectorAll('#p4 .k').forEach((b) => b.removeAttribute("aria-pressed")); }
  async function openFind(mode, list) { find = { mode, keys: list ? [] : find ? find.keys : [], at: 0, list: list || [], fixed: list && mode }; document.querySelectorAll('#p4 .k').forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.k === "f-" + mode))); if (!list) search(); else drawFind(); }
  function search() { if (!find) return; if (find.fixed) find = { mode: "ti", keys: find.keys, at: 0, list: [] }; const f = find, q = compose(f.keys); f.at = 0; f.off = false; if (f.mode === "tj") { f.list = []; f.tip = q ? "찾기를 누르세요" : "글자판으로 곡이나 가수를 입력하세요"; } else { f.list = look(q, f.mode); f.tip = "찾는 노래가 없어요"; if (f.mode === "ly" && !songs.every((s) => s.words != null)) words().then(() => { if (find === f) { f.list = look(compose(f.keys), f.mode); drawFind(); } }); } drawFind(); }
  async function searchTJ() { const f = find, q = compose(f.keys); if (!q) return; f.tip = "찾는 중…"; drawFind(); const r = await tjFind(q); if (find !== f || compose(f.keys) !== q) return; f.list = r.items || []; f.off = !!r.off; f.tip = "찾는 노래가 없어요"; drawFind(); }
  function drawFind() {
    const f = find, q = compose(f.keys), same = drawFind.l === f.list, top = same && $("find").querySelector("div") ? $("find").querySelector("div").scrollTop : 0; drawFind.l = f.list; $("find").hidden = false;
    $("find").innerHTML = `<h3>${f.fixed || MODE[f.mode]} ${f.fixed ? "" : `<u>${esc(q)}</u>`} <span>${f.list.length ? `${f.at + 1}/${f.list.length}` : ""}</span></h3><div>${f.list.map((s, i) => `<button data-i="${i}" class="${i === f.at ? "on" : ""}"><b>${s.tj ? "TJ" : s.no}</b><span>${esc(s.name)}</span><i>${esc(s.by)}</i></button>`).join("") || (f.off ? `<p>아래를 누르면 유튜브 TJ 채널에서 찾아요</p><button class="on" data-yt>“${esc(q)}” 유튜브에서 찾기</button>` : `<p>${f.tip || ""}</p>`)}</div>`;
    const box = $("find").querySelector("div"), on = box.querySelector(".on"); box.scrollTop = top; // 고른 줄이 안 보일 때만 따라간다
    if (on && f.list.length) { const a = on.offsetTop - box.offsetTop, b = a + on.offsetHeight; if (a < box.scrollTop) box.scrollTop = a; else if (b > box.scrollTop + box.clientHeight) box.scrollTop = b - box.clientHeight; }
  }
  const chosen = () => (find && find.list[find.at]) || byNo(digits);

  // ── 버튼 ──
  const goTJ = (q) => window.open(tjLink(q), "_blank", "noopener");
  async function press(k) {
    if (!ac) await sound(); else if (ac.state !== "running") ac.resume();
    if (!/^i-/.test(k)) beep(/^\d$/.test(k) ? 1180 : 1560);
    if (/^\d$/.test(k)) { hideFind(); return num((digits.length >= 5 ? "" : digits) + k); }
    const m = k.match(/^(\w+)([+-])$/); if (m) return adjust(m[1], m[2] === "+" ? 1 : -1);
    if (ONLY && k === "f-tj") return osd("공유받은 곡만 부를 수 있어요", 2000);
    if (k.startsWith("f-")) return openFind(k.slice(2));
    if (k.startsWith("c-")) { if (!find) openFind("ti"); if (find.keys.length < 24) find.keys.push(k.slice(2)); return search(); }
    if (k.startsWith("i-")) return strike(+k.slice(2));
    if (k.startsWith("psy-")) return setPsy(+k.slice(4));
    switch (k) {
      case "start": { const s = chosen(); if (find && !s && find.off) return goTJ(compose(find.keys)); if (find && !s && find.mode === "tj") return searchTJ(); if (s) return start(s); if (digits) return osd("없는 번호예요"); if (pend) return ytOut(pend); if (over) { clearTimeout(over); over = 0; if (take) return goOn(); } if (running() && audio.paused) return pause(); if (ytv) { try { ytp.playVideo(); } catch (_) {} return; } if (!now && queue.length) return next(); if (!now) return openBook("our"); return; }
      case "cancel": if (digits) return num(""); if (find) return hideFind(); if (over) { clearTimeout(over); return goOn(); } if (pend) { pend = null; return queue.length ? next() : idle(); } if (ytv) { token++; ytStop(); return queue.length ? next() : idle(); } if (now) return finish(true); return idle();
      case "res": case "first": { const s = chosen(); if (!s) return osd(digits ? "없는 번호예요" : "곡을 먼저 골라 주세요"); return reserve(s, k === "first"); }
      case "list": return queue.length ? openFind("예약한 노래", queue.slice()) : osd("예약한 노래가 없어요");
      case "unres": { const s = queue.pop(); bar(); return osd(s ? `예약취소: ${s.name}` : "예약한 노래가 없어요"); }
      case "up": case "down": if (find && find.list.length) { find.at = (find.at + (k === "up" ? -1 : 1) + find.list.length) % find.list.length; drawFind(); } return;
      case "ok": if (!find && ytv) { try { ytp.getPlayerState() === 1 ? ytp.pauseVideo() : ytp.playVideo(); } catch (_) {} return; } return find ? press("start") : pause();
      case "rew": case "fwd": if (ytv) { try { ytp.seekTo(Math.max(0, ytp.getCurrentTime() + (k === "rew" ? -5 : 5)), true); } catch (_) {} return; } if (running()) { audio.currentTime = clamp(audio.currentTime + (k === "rew" ? -5 : 5), 0, (audio.duration || 1e9) - 1); osd(k === "rew" ? "◀◀ 5초" : "5초 ▶▶"); } return;
      case "jump": return jump();
      case "prev": return goPrev();
      case "nexts": return goNext();
      case "mf": { set.key = set.key === 0 ? 5 : set.key === 5 ? -5 : 0; stopNotes(); apply(); return osd(set.key ? `${set.key > 0 ? "여자 음정 +5" : "남자 음정 -5"}` : "원래 음정"); }
      case "reset": set.key = set.tempo = 0; stopNotes(); apply(); return osd("음정·템포 원래대로");
      case "medley": { const a = songs.slice().sort(() => Math.random() - 0.5); queue = a; bar(); if (!now && !ytv) next(); return osd(`메들리 ${a.length}곡`); }
      case "roll": showRoll = !showRoll; $("roll").hidden = !showRoll; sync(); return osd(showRoll ? "악보 켬" : "악보 끔");
      case "score": if (scoring) { scoring = false; if (!ear && !rec && !recArm) micOff(); } else { if (!(await micOn())) return; scoring = true; if (now) { now.sung = []; ticket(); } } sync(); return osd(scoring ? "정밀채점 켬 · 마이크에 대고 부르세요" : "정밀채점 끔", 2500);
      case "ear": { const on = !ear; if (on && !ear) { micOff(); ear = true; if (!(await micOn())) { ear = false; if (scoring) scoring = false; sync(); return; } } else { ear = false; micOff(); if (scoring || rec || recArm) await micOn(); } apply(); sync(); return osd(ear ? "이어폰 켬 · 내 목소리가 들려요" : "이어폰 끔", 2500); }
      case "guide": guide = !guide; if (guide && now) now.cheat = true; sync(); if (running()) load(audio.currentTime); return osd(guide ? "원곡(가수 목소리) 켬" : "반주만");
      case "fav": { const c = store.get("fav", {}), l = songs.filter((s) => c[s.id]).sort((a, b) => c[b.id] - c[a.id]); return l.length ? openFind("애창곡", l) : osd("아직 부른 노래가 없어요"); }
      case "new": return openFind("신곡안내", songs.slice().sort((a, b) => (b.added || 0) - (a.added || 0)).slice(0, 10));
      case "book": return openBook();
      case "full": if (!big.matches) return goWide(); return document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen ? document.documentElement.requestFullscreen().catch(() => {}) : osd("휴대폰을 옆으로 눕히면 크게 보여요", 3000);
      case "shake": case "shakep": return shake(k);
      case "svc": return service();
      case "rank": return openRank();
      case "rec": if (rec) { recOff(); if (running() && !audio.paused) audio.pause(); return openTake(false); } if (take) return openTake(!!over); if (recArm) { recArm = false; if (!ear && !scoring) micOff(); sync(); return osd("녹음 취소"); } return recOn();
      case "more": return room && addTime(30, "30분 연장했어요");
      case "del": if (find) { find.keys.pop(); search(); } else num(digits.slice(0, -1)); return;
      case "space": if (find && find.keys.length) { find.keys.push(" "); search(); } return;
      case "enter": return find && find.mode === "tj" && !find.list.length ? (find.off ? goTJ(compose(find.keys)) : searchTJ()) : press("start");
      case "lang": eng = !eng; return pad();
    }
  }
  function sync() { const s = { roll: showRoll, score: scoring, ear, guide, shake: shakeT, shakep: shakeP, svc: asking, rec: !!rec || recArm }; lit.forEach((i) => { s["psy-" + i] = true; }); document.querySelectorAll(".k[data-t]").forEach((b) => b.setAttribute("aria-pressed", String(!!s[b.dataset.k]))); }
  const B = (k, t, span, cls = "", tog) => `<button class="k ${cls}" data-k="${k}"${tog ? ' data-t aria-pressed="false"' : ""} style="grid-column:span ${span}">${t}</button>`;
  const sets = ["key", "tempo", "mel", "music", "mic", "echo", "rev"];
  const rk = (k) => `<span class="rk" role="group" aria-label="${NAME[k]}"><button class="k h" data-k="${k}-" aria-label="${NAME[k]} 내리기">▼</button><b>${NAME[k]}</b><button class="k h" data-k="${k}+" aria-label="${NAME[k]} 올리기">▲</button></span>`;
  const K = (k, t, cls = "", tog) => `<button class="k ${cls}" data-k="${k}"${tog ? ' data-t aria-pressed="false"' : ""}>${t}</button>`;
  $("p1").innerHTML = `<div class="top">${rk("music")}${rk("mic")}${rk("echo")}${K("score", "정밀채점", "g", 1)}${rk("key")}${rk("tempo")}${rk("mel")}${K("mf", "남/여 음정")}</div>
    <div class="two"><div class="lf">
      <div class="yl">${K("book", "노래책", "y")}${K("fav", "애창곡", "y")}${K("new", "신곡안내", "y")}${K("medley", "메들리", "y")}${K("roll", "악보", "y", 1)}${K("rank", "순위표", "y")}</div>
      <div class="mid">${K("jump", "간주\n점프", "tall")}${K("guide", "원곡\n듣기", "", 1)}${K("reset", "원래\n음정")}${K("ear", "이어폰", "ear", 1)}${K("i-4", "박\n수", "tall")}${K("prev", "이전\n곡")}${K("nexts", "다음\n곡")}${K("full", "전체\n화면")}</div>
      <div class="low"><div class="ring"><button class="k h" data-k="up" aria-label="위로"></button><button class="k h" data-k="rew" aria-label="5초 뒤로"></button><button class="k h" data-k="ok">선택<br>멈춤</button><button class="k h" data-k="fwd" aria-label="5초 앞으로"></button><button class="k h" data-k="down" aria-label="아래로"></button></div><div class="gr">${rk("rev")}${K("list", "예약확인", "g")}${K("rec", "● 녹음", "g", 1)}</div></div>
    </div><div class="rt">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => K(n, n, "n")).join("")}${K("cancel", "취소", "u big")}${K(0, 0, "n")}${K("start", "시작", "u big")}${K("first", "우선\n예약")}${K("res", "예약", "y res")}${K("unres", "예약\n취소")}</div></div>`;
  $("p4").innerHTML = K("f-ti", "제 목") + K("f-by", "가 수") + K("f-ly", "가 사") + K("f-tj", "TJ곡", "g") + `<em>초성 검색<br>가능</em>`;
  $("p2").innerHTML = `<h4>악기 · 누르고 있으면 계속 나요</h4>` + PLAY.map((p, i) => B("i-" + i, `${ICON[p.id]}${p.name}`, 1)).join("") + `<h4>싸이키 조명 · 여러 개를 함께 켤 수 있어요</h4>` + [[4, "회전\n조명"], [2, "미러볼"], [3, "레이저"], [5, "무대\n조명"], [1, "번쩍\n번쩍"], [6, "야광"]].map(([i, t]) => B("psy-" + i, t, 1, "y", 1)).join("") + B("psy-9", "모두\n켜기", 1) + B("psy-0", "모두\n끄기", 1, "dk") + B("shakep", "흔들어\n싸이키", 1, "pk", 1) + B("shake", "흔들어\n탬버린", 1, "pk", 1);
  let eng = false;
  function pad() {
    const rows = eng ? ["", "qwertyuiop", "asdfghjkl", "zxcvbnm"] : ["ㅃㅉㄸㄲㅆㅖㅒ", "ㅂㅈㄷㄱㅅㅛㅕㅑㅐㅔ", "ㅁㄴㅇㄹㅎㅗㅓㅏㅣ", "ㅋㅌㅊㅍㅠㅜㅡ"], r = (s) => [...s].map((c) => B("c-" + c, eng ? c.toUpperCase() : c, 4)).join("");
    $("p3").innerHTML = (eng ? '<span style="grid-column:span 28"></span>' : r(rows[0])) + B("space", "띄움", 5, "s") + B("del", "지움←", 7, "u s") + r(rows[1]) + r(rows[2]) + B("enter", "찾기", 4, "u s") + B("lang", "한/영", 8, "u s") + r(rows[3]) + B("cancel", "✕", 4);
  }
  pad();
  $("remote").addEventListener("click", (e) => { const b = e.target.closest(".k"); if (b && !b.dataset.k.startsWith("i-")) press(b.dataset.k); });
  // 악기는 손이 닿는 순간 소리 나고, 누르고 있으면 뗄 때까지 박자를 타며 계속 난다 (여러 손가락으로 여러 악기도 된다)
  const GAP = [150, 165, 125, 300, 230], held = new Map();
  $("remote").addEventListener("pointerdown", (e) => {
    const b = e.target.closest('.k[data-k^="i-"]'); if (!b || e.button) return; const i = +b.dataset.k.slice(2); let n = 0; press(b.dataset.k); b.classList.add("dn");
    const again = () => { n++; strike(i, (n % 4 ? (n % 2 ? 0.6 : 0.78) : 1) * rnd(0.92, 1.06)); h.t = setTimeout(again, GAP[i] * rnd(0.97, 1.03)); }, h = { b, t: setTimeout(again, 280) }; letGo(e.pointerId); held.set(e.pointerId, h);
  });
  function letGo(id) { const h = held.get(id); if (h) { clearTimeout(h.t); held.delete(id); if (![...held.values()].some((q) => q.b === h.b)) h.b.classList.remove("dn"); } }
  ["pointerup", "pointercancel"].forEach((t) => addEventListener(t, (e) => letGo(e.pointerId))); const letAll = () => [...held.keys()].forEach(letGo); addEventListener("blur", letAll); document.addEventListener("visibilitychange", letAll);
  $("remote").addEventListener("contextmenu", (e) => { if (e.target.closest(".k")) e.preventDefault(); });
  $("remote").addEventListener("keydown", (e) => { const b = e.target.closest('.k[data-k^="i-"]'); if (b && !e.repeat && (e.key === "Enter" || e.key === " ")) press(b.dataset.k); });
  $("quick").addEventListener("click", (e) => { const b = e.target.closest("[data-k]"); if (b) press(b.dataset.k); });
  // 마우스로도 목록을 잡아끌 수 있게 (손가락은 브라우저가 알아서 민다)
  let grab = null, dragged = false;
  tv.addEventListener("pointerdown", (e) => { dragged = false; const b = e.pointerType === "mouse" && e.target.closest("#find div"); if (b) grab = { b, y: e.clientY, top: b.scrollTop }; });
  addEventListener("pointermove", (e) => { if (!grab) return; const d = e.clientY - grab.y; if (Math.abs(d) > 5) dragged = true; if (dragged) grab.b.scrollTop = grab.top - d; }); addEventListener("pointerup", () => { grab = null; });
  tv.addEventListener("click", (e) => {
    if (dragged) { dragged = false; return; }
    if (e.target.closest("#yt")) return;
    const r = e.target.closest("#find button"); if (r) { if (r.dataset.yt != null) return goTJ(compose(find.keys)); const i = +r.dataset.i; if (i === find.at) press("start"); else { find.at = i; drawFind(); osd("한 번 더 누르면 시작", 1600); } return; }
    if (e.target.closest("[data-go]")) return press("start");
    const z = e.target.closest("[data-room]"); if (z) { if (!ac) sound(); return z.dataset.room === "svc" ? service() : addTime(+z.dataset.room, `${spoken(+z.dataset.room)} 연장했어요`); }
    if (land()) { peek(); return; } if (!find) pause();
  });
  // TV(와 그 아래 반주기)를 옆으로 밀면 왼쪽 = 다음 예약곡, 오른쪽 = 이전 곡
  let sw = null, swiped = false;
  const slide = (x) => ["lyr", "card"].forEach((i) => { $(i).classList.toggle("mv", !!x); $(i).style.transform = x ? `translateX(${x}px)` : ""; $(i).style.opacity = x ? 1 - Math.min(0.6, Math.abs(x) / 400) : ""; });
  const moved = (e) => { const a = e.clientX - sw.x, b = e.clientY - sw.y; return document.documentElement.classList.contains("turn") ? [b, -a] : [a, b]; }; // 눕혀 그린 화면에서는 가로·세로가 바뀐다
  $("stage").addEventListener("pointerdown", (e) => { swiped = false; sw = !e.isPrimary || find || e.target.closest("#quick, #find, #yt") ? null : { x: e.clientX, y: e.clientY, id: e.pointerId }; });
  addEventListener("pointermove", (e) => { if (!sw || e.pointerId !== sw.id) return; const [x, y] = moved(e); if (!sw.on && Math.abs(y) > 14 && Math.abs(y) > Math.abs(x)) { sw = null; return; } if (Math.abs(x) > 12) sw.on = swiped = true; if (sw.on) slide(x); });
  addEventListener("pointerup", (e) => { if (!sw || e.pointerId !== sw.id) return; const [x, y] = moved(e), go = sw.on && Math.abs(x) > Math.max(46, tv.clientWidth * 0.14) && Math.abs(x) > Math.abs(y) * 1.5; sw = null; slide(0); if (go) press(x < 0 ? "nexts" : "prev"); });
  addEventListener("pointercancel", () => { if (sw) { sw = null; slide(0); } });
  $("stage").addEventListener("click", (e) => { if (swiped) { swiped = false; e.stopPropagation(); e.preventDefault(); } }, true); // 민 것을 누른 것으로 치지 않는다
  addEventListener("keydown", (e) => {
    if (e.target.matches("input") || e.ctrlKey || e.metaKey || e.altKey || $("door")) return;
    if (!$("take").hidden) { if (e.key === "Escape") closeTake(); return; }
    if (!$("rank").hidden) { if (e.key === "Escape") closeRank(); return; }
    if (!$("book").hidden) { const d = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0; if (e.key === "Escape") closeBook(); else if (d && items.length) { e.preventDefault(); pickRow(clamp(at + d, 0, items.length - 1), true); } else if (e.key === "Enter" && e.target.closest(".it")) { e.preventDefault(); doPick("start"); } return; }
    if (/^\d$/.test(e.key)) press(e.key); else if (e.key === "Escape") press("cancel"); else if (e.key === "Enter" && !e.target.closest("button,a,summary")) press("start"); else if (e.key === "Backspace") press("del"); else if (e.key === " " && !e.target.closest("button,a,summary")) { e.preventDefault(); pause(); } else if (e.key === "ArrowUp" && find) { e.preventDefault(); press("up"); } else if (e.key === "ArrowDown" && find) { e.preventDefault(); press("down"); }
  });

  // ── 순위 ──
  // 정밀채점으로 끝까지 부른 우리 노래만 올린다. 노래를 시작할 때 서버에서 표를 받아 두고, 끝나면 그 표로 등록한다
  const RK = { data: null, tab: "month", me: null, job: null }, ask = (u, b) => fetch("api/rank" + u, b ? { method: "POST", headers: { "x-bunny": "1", "content-type": "application/json" }, body: JSON.stringify(b) } : { cache: "no-store" }).then(async (q) => { if (!/json/.test(q.headers.get("content-type") || "")) throw new Error("지금은 순위를 쓸 수 없어요."); const d = await q.json(); if (!q.ok) throw new Error(d.error || "지금은 순위를 쓸 수 없어요."); return d; });
  let device = store.get("dev", ""); if (!device) store.set("dev", device = [...crypto.getRandomValues(new Uint8Array(12))].map((x) => x.toString(16).padStart(2, "0")).join(""));
  function ticket() { const n = now; if (!n || n.s.tj) return; n.ticket = null; ask("/start", { song: n.s.id }).then((d) => { n.ticket = d.ticket; }).catch(() => {}); }
  const rankRows = (tab) => (RK.data ? RK.data[tab].filter((q) => songs.some((s) => s.id === q.s)) : []), medal = (i) => ["🥇", "🥈", "🥉"][i] || i + 1; // 내려간 곡의 기록은 보이지 않는다
  const loadRank = () => ask("").then((d) => { RK.data = d; }), monthName = () => `${+(RK.data ? RK.data.m : new Date().toISOString()).slice(5, 7)}월`;
  function drawRank(msg) {
    document.querySelectorAll("[data-rank]").forEach((b) => { const on = b.dataset.rank === RK.tab; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); });
    const l = rankRows(RK.tab), mine = RK.me ? l.findIndex((q) => q.i === RK.me) : -1; $("rankM").innerHTML = msg ? esc(msg) : mine >= 0 ? `축하해요! ${RK.tab === "month" ? monthName() : "역대"} 순위 <b>${mine + 1}위</b>예요` : RK.me ? "등록했어요. 같은 곡에 더 높은 기록이 있거나 100위 밖이면 표에는 나오지 않아요" : RK.tab === "month" ? `${monthName()}에 부른 기록이에요. 다음 달 1일에 새로 시작해요` : "지금까지의 가장 높은 기록이에요";
    $("rankL").innerHTML = l.length ? l.map((q, i) => { const s = songs.find((x) => x.id === q.s), d = new Date(q.t); return `<li class="${q.i === RK.me ? "me" : ""}"><i>${medal(i)}</i><div><b>${esc(q.n)}</b><small>${esc(s.name)} · ${RK.tab === "all" ? d.getFullYear() + "." : ""}${d.getMonth() + 1}.${d.getDate()}</small></div><em>${+q.p}<span>점</span></em>${owner ? `<button data-del="${esc(q.i)}">이 기록 지우기</button>` : ""}</li>`; }).join("") : RK.data ? `<li style="display:block"><p class="note">아직 기록이 없어요.<br>정밀채점을 켜고 첫 번째 주인공이 되어 보세요!</p></li>` : "";
    const me = $("rankL").querySelector(".me"); if (me) me.scrollIntoView({ block: "center" });
  }
  let rankFrom = null;
  async function openRank() {
    if ($("rank").hidden) rankFrom = document.activeElement; $("rank").hidden = false; $("rankF").hidden = !RK.job; $("rankL").hidden = $("rankM").hidden = !!RK.job; document.querySelector("#rank .tabs").style.visibility = RK.job ? "hidden" : ""; if (RK.job) return; $("rankX").focus({ preventScroll: true });
    drawRank(RK.data ? "" : "순위를 불러오는 중…"); try { await loadRank(); drawRank(); } catch (e) { drawRank(e.message); } if (owner === null && (await askOwner())) drawRank();
  }
  function askRank(n, pt) { // 점수가 나온 뒤: 등록할지 묻는다. 묻는 동안에는 다음 곡으로 넘어가지 않는다
    if (!$("book").hidden) return; clearTimeout(over); over = -1; RK.job = { ticket: n.ticket, score: pt }; RK.me = null; $("rankS").innerHTML = `<b>${pt}점</b>${esc(n.s.name)}`; $("rankN").value = store.get("name", ""); $("rankE").textContent = "모두에게 보이니 본명 말고 별명을 적어 주세요."; $("rankE").className = ""; openRank(); if (!$("rankN").value && matchMedia("(pointer: fine)").matches) $("rankN").focus();
  }
  function closeRank() { $("rank").hidden = true; RK.job = RK.me = null; if (over === -1) goOn(); if (rankFrom && rankFrom.isConnected) rankFrom.focus({ preventScroll: true }); }
  $("rankF").addEventListener("submit", async (e) => {
    e.preventDefault(); const j = RK.job, name = $("rankN").value.trim(), b = $("rankF").querySelector("div button"), say = (t) => { $("rankE").textContent = t; $("rankE").className = "bad"; }; if (!j || b.disabled) return; if (!name) { $("rankN").focus(); return say("이름을 적어 주세요."); }
    b.disabled = true; b.textContent = "등록 중"; try { const d = await ask("", { ticket: j.ticket, score: j.score, name, device }); if (RK.job !== j) return; store.set("name", name); RK.data = d; RK.me = d.id; RK.job = null; RK.tab = rankRows("month").some((q) => q.i === d.id) ? "month" : "all"; $("rankF").hidden = true; $("rankL").hidden = $("rankM").hidden = false; document.querySelector("#rank .tabs").style.visibility = ""; drawRank(); $("rankX").focus({ preventScroll: true }); if (ac) fanfare(); } catch (x) { say(x instanceof TypeError ? "인터넷 연결을 확인하고 다시 눌러 주세요." : x.message); } finally { b.disabled = false; b.textContent = "등록"; }
  });
  $("rankNo").addEventListener("click", closeRank); $("rankX").addEventListener("click", closeRank);
  $("rank").addEventListener("click", async (e) => {
    if (e.target === $("rank") && !RK.job) return closeRank(); const t = e.target.closest("[data-rank]"); if (t) { RK.tab = t.dataset.rank; return drawRank(); }
    const d = e.target.closest("[data-del]"); if (!d) return; if (!d.dataset.sure) { d.dataset.sure = 1; d.textContent = "정말 지울까요? 한 번 더 누르기"; return; } d.disabled = true; try { RK.data = await ask("/del", { id: d.dataset.del }); drawRank("지웠어요."); } catch (x) { drawRank(x.message); }
  });

  // ── 노래책 ──
  let tab = "our", items = [], from = null, at = 0, head = "";
  function openBook(t) { from = document.activeElement; $("book").hidden = false; setTab(t || tab); $("bookX").focus({ preventScroll: true }); }
  function closeBook() { scanStop(); $("book").hidden = true; if (from) from.focus({ preventScroll: true }); }
  function setTab(t) { scanStop(); if (ONLY) t = "our"; tab = t; document.querySelectorAll("[data-tab]").forEach((b) => { b.classList.toggle("on", b.dataset.tab === t); b.setAttribute("aria-pressed", String(b.dataset.tab === t)); }); $("bookQ").placeholder = t === "tj" ? "TJ 노래방에서 곡, 가수 찾기" : "제목, 가수, 가사, 초성(ㅅㄹ)"; $("charts").hidden = true; $("cho").hidden = t !== "our"; t === "tj" ? tjBook(false) : ourBook(); }
  // 노래방 기계처럼: 줄을 눌러 고르고 아래(가로에서는 오른쪽) 단추로 예약·시작한다
  const rows = (l) => { items = l; $("bookL").innerHTML = l.map((s, i) => `<button class="it" data-i="${i}"><u>${s.tj ? "TJ" : s.no}</u><b>${esc(s.name)}${s.tag ? ` <em>${esc(s.tag)}</em>` : ""}</b><i>${esc(s.by)}</i></button>`).join(""); $("bookL").scrollTop = 0; pickRow(0); };
  function pickRow(i, move) { at = i; const s = items[i]; $("bookL").querySelectorAll(".it").forEach((b) => { const on = +b.dataset.i === i; b.classList.toggle("on", on); b.setAttribute("aria-pressed", String(on)); if (on && move) b.scrollIntoView({ block: "nearest" }); }); $("pickT").innerHTML = s ? `<b>${esc(s.name)}</b><span>${esc(s.by)}</span>` : "곡을 골라 주세요"; $("pick").classList.toggle("no", !s); }
  function doPick(k) {
    const s = items[at]; if (!s) return; if (k === "start") { closeBook(); if (!ac) sound(); return start(s); }
    const go = !now && !pend && !over && !ytv; if (go) { closeBook(); if (!ac) sound(); } reserve(s, k === "first"); if (!go) $("pickT").innerHTML = `<b>${esc(s.name)}</b><span class="ok">${k === "first" ? "우선예약" : "예약"}했어요 · 예약 ${queue.length}곡</span>`;
  }
  $("pick").addEventListener("click", (e) => { const b = e.target.closest("[data-do]"); if (b) { beep(1560); doPick(b.dataset.do); } });
  const kind = (s) => { const c = first(flat(s.name).toUpperCase()), d = "ㄲㄸㅃㅆㅉ".indexOf(c); return d >= 0 ? "ㄱㄷㅂㅅㅈ"[d] : CHO.includes(c) ? c : "A·1"; };
  function choBar() { const have = new Set(songs.map(kind)); $("cho").innerHTML = ["", ..."ㄱㄴㄷㄹㅁㅂㅅㅇㅈㅊㅋㅌㅍㅎ", "A·1"].filter((c) => !c || have.has(c)).map((c) => `<button data-c="${c}" class="${c === head ? "on" : ""}" aria-pressed="${c === head}">${c || "전체"}</button>`).join(""); }
  $("cho").addEventListener("click", (e) => { const b = e.target.closest("[data-c]"); if (!b) return; head = b.dataset.c; const x = $("cho").scrollLeft; $("bookQ").value = ""; ourBook(); $("cho").scrollLeft = x; });
  function ourBook() { const q = $("bookQ").value; if (q) head = ""; choBar(); rows(look(q, "all").filter((s) => !head || kind(s) === head).sort((a, b) => a.name.localeCompare(b.name, "ko"))); if (!items.length) $("bookL").innerHTML = `<p class="note">찾는 노래가 없어요.</p>`; if (q && !words.p) words().then(() => tab === "our" && !$("book").hidden && ourBook()); }
  async function tjBook(go) {
    const q = $("bookQ").value.trim(), L = $("bookL"), link = `<br><a class="go" target="_blank" rel="noopener" href="${esc(tjLink(q))}">${q ? `“${esc(q)}” 유튜브에서 찾기` : "TJ 노래방 채널 열기"}</a>`;
    $("charts").hidden = !!q; if (!q) return tjChart(); scanStop(); rows([]);
    if (!go) { L.innerHTML = `<p class="note">찾기를 누르면 TJ 노래방에서 찾아요.</p>`; return; }
    L.innerHTML = `<p class="note">찾는 중…</p>`; const r = await tjFind(q); if (tab !== "tj" || $("bookQ").value.trim() !== q) return;
    if (r.items && r.items.length) rows(r.items); else L.innerHTML = `<p class="note">${r.off ? "TJ 노래방 채널에서 바로 찾아볼 수 있어요." : "찾는 노래가 없어요."}${link}</p>`;
  }
  // TJ 차트: 요즘 인기 · 애창곡 · 최신곡
  // 처음에는 되는 곡이 있으면 그 목록부터 보여 준다
  let chart = null; const CHART = { hot: "TJ가 고른 이번 주 인기곡이에요", best: "TJ 유튜브에서 가장 많이 본 곡이에요", new: "TJ에 새로 올라온 곡이에요", xmas: "크리스마스에 부르기 좋은 곡이에요", medley: "여러 곡을 이어 부르는 메들리예요", ost: "드라마·영화에 나온 노래예요", ball: "KBO 야구 응원가예요" };
  async function tjChart(c = chart || (tvSongs().length ? "tv" : "hot")) {
    chart = c; document.querySelectorAll("[data-chart]").forEach((b) => { b.classList.toggle("on", b.dataset.chart === c); b.setAttribute("aria-pressed", String(b.dataset.chart === c)); });
    scanStop(); if (c === "tv") return tvBook();
    const L = $("bookL"); rows([]); L.innerHTML = `<p class="note">불러오는 중…</p>`; const r = await tjFind(c, "list"); if (tab !== "tj" || chart !== c || $("bookQ").value.trim()) return;
    if (!r.items || !r.items.length) { L.innerHTML = `<p class="note">지금은 목록을 가져올 수 없어요.<br><a class="go" target="_blank" rel="noopener" href="${esc(tjLink(""))}">TJ 노래방 채널 열기</a></p>`; return; }
    rows(r.items); if (c === "hot" || c === "best") L.querySelectorAll(".it u").forEach((u, i) => { u.textContent = i + 1 + "위"; }); L.insertAdjacentHTML("afterbegin", `<p class="tip">${CHART[c]}</p>`);
  }
  // TV 되는 곡: 차트에 있는 곡을 재생하지 않고 "걸어만" 보면 유튜브가 되는지 바로 답한다 (곡마다 0.1초쯤)
  let scan = null;
  function scanStop() { if (!scan) return; const p = scan; scan = null; try { p.yt.destroy(); } catch (_) {} if (p.wake) p.wake.release().catch(() => {}); $("scan").hidden = true; $("scanTV").innerHTML = ""; }
  const TOTAL = 20000, num3 = (n) => n.toLocaleString("ko"); // 유튜브는 채널의 최근 2만 개까지만 목록을 준다
  function tvBook() {
    const l = tvSongs(), mine = Object.keys(okTV).length, at = store.get("tvn", 0), end = store.get("tvp", "") === "end"; rows(l);
    $("bookL").insertAdjacentHTML("afterbegin", `<p class="tip">${l.length ? `TV 안에서 열린 TJ 곡 ${num3(l.length)}곡이에요.` : "아직 찾은 곡이 없어요."} ${end ? "TJ 채널 전체를 다 확인했어요." : at ? `TJ 채널 ${num3(at)}곡까지 확인했어요. 이어서 할 수 있어요.` : "먼저 노래책 곡(1~2분)을 찾고, 채널 전체(1시간 남짓)는 화면을 켜 둔 채로 찾아요. 멈췄다가 이어서 해도 돼요."}</p><button class="go${at || mine ? " re" : ""}" data-scan="">노래책 곡 확인</button><button class="go" data-scan="more">${end ? "처음부터 다시" : at ? "채널 전체 이어서" : "채널 전체 찾기"}</button>${mine ? `<button class="go re" data-scan="copy">목록 복사 (${num3(mine)}곡)</button>` : ""}`);
    const p = document.createElement("p"); p.className = "tip"; $("bookL").prepend(p); p.hidden = true;
    askOwner().then((ok) => { if (!p.isConnected) return; if (ok) { p.id = "pinned"; p.hidden = false; p.textContent = PINNED(); pin(true); } else if (mine) { p.hidden = false; p.innerHTML = `운영자라면 <a href="admin.html">로그인</a>하세요. 찾은 곡이 모두의 노래책에 자동으로 고정돼요.`; } });
  }
  async function copyTV() {
    const t = "TJ TV 되는 곡\n" + Object.entries(okTV).map(([id, v]) => [id, v.name, v.by, v.tag].join("\t")).join("\n");
    try { await navigator.clipboard.writeText(t); osd("복사했어요"); const b = document.querySelector('[data-scan="copy"]'); if (b) b.textContent = "복사했어요"; }
    catch (_) { const a = document.createElement("textarea"); a.value = t; a.readOnly = true; a.className = "copy"; $("bookL").prepend(a); a.focus(); a.select(); }
  }
  const PROBE = "M7lc1UVf-VE"; // 유튜브가 재생기 시험용으로 열어 둔 영상. 이것마저 거절되면 곡이 아니라 접속이 잠시 막힌 것이다
  async function scanTV(more) { // more: 노래책 목록 말고 채널 전체를 최근 것부터. 50곡마다 자리를 기억해 이어서 한다
    if (scan) return; const me = (scan = {}), live = () => scan === me, say = (t) => { $("scanT").textContent = t; }, rest = (ms) => new Promise((d) => setTimeout(d, ms)); $("scan").hidden = false; say("준비하는 중…"); rows([]);
    if (ytv) { token++; ytStop(); idle(); }
    const over = (why) => { if (!live()) return; pin(true); scanStop(); if (chart === "tv" && tab === "tj" && !$("bookQ").value.trim()) { tvBook(); if (why) $("bookL").insertAdjacentHTML("afterbegin", `<p class="tip warn" role="alert">${why}</p>`); } };
    let page = store.get("tvp", ""), at = store.get("tvn", 0); if (more && page === "end") { page = ""; at = 0; }
    let tell = null; const tellIt = (v) => { if (tell) { const f = tell; tell = null; f(v); } };
    try { await ytApi(); if (!live()) return; $("scanTV").innerHTML = "<div></div>"; await new Promise((ok, no) => { me.yt = new YT.Player($("scanTV").firstChild, { width: "100%", height: "100%", playerVars: { playsinline: 1, rel: 0, origin: location.origin }, events: { onReady: ok, onError: () => tellIt(false), onStateChange: (e) => { if (e.data === 5) tellIt(true); } } }); setTimeout(no, 10000); }); } catch (_) { return over("유튜브에 연결하지 못했어요."); }
    const ask = (id) => new Promise((d) => { tell = d; setTimeout(() => { if (tell === d) { tell = null; d(null); } }, 3000); me.yt.cueVideoById(id); });
    const awake = async () => { try { if (more && live() && !document.hidden) me.wake = await navigator.wakeLock.request("screen"); } catch (_) {} }; awake(); // 화면이 꺼지지 않게
    const shown = async () => { while (live() && document.hidden) { await rest(500); if (!document.hidden) awake(); } };
    const seen = new Set(), t0 = Date.now(); let hit = 0, n = 0, slow = 0;
    // 목록 하나를 확인한다. 끝까지 했으면 true, 막혔으면 이유
    const go = async (list, line) => {
      for (const v of list) {
        if (v.out || seen.has(v.id)) continue; seen.add(v.id); await shown(); if (!live()) return false;
        if (n % 50 === 0) { let p = await ask(PROBE); if (!live()) return false; if (p !== true) { say("잠깐 쉬었다가 다시 해 볼게요…"); await rest(me.pause ?? 20000); if (!live()) return false; p = await ask(PROBE); if (!live()) return false; } if (p !== true) return p === null ? "인터넷이 느리거나 끊겨서 멈췄어요. 잠시 뒤에 이어서 해 주세요." : "유튜브가 이 기기의 접속을 잠시 막아서 멈췄어요. 곡 문제가 아니에요. 한두 시간 뒤에 이어서 해 주세요."; }
        n++; say(line(hit)); const ok = await ask(v.id); if (!live()) return false; if (ok) hit++; if (ok !== null) { mark(v, ok); slow = 0; } else if (++slow > 7) return "인터넷이 느리거나 끊겨서 멈췄어요. 잠시 뒤에 이어서 해 주세요."; await rest(80);
      }
      return true;
    };
    if (!more) { const all = await Promise.all(["best", "hot", "new", "ost", "xmas", "medley"].map((c) => tjFind(c, "list"))); if (!live()) return; const todo = [...tvSongs(), ...all.flatMap((r) => r.items || [])]; const total = new Set(todo.map((v) => v.id)).size; const r = await go(todo, (h) => `찾는 중 ${n} / ${total} · 되는 곡 ${h}곡`); return over(typeof r === "string" ? r : ""); }
    while (live()) {
      let r = await tjFind("all" + (page && "&p=") + page, "list"); if (!live()) return; if (!r.items) { await rest(me.pause ?? 5000); r = await tjFind("all" + (page && "&p=") + page, "list"); if (!live()) return; } if (!r.items) return over("지금은 곡 목록을 가져올 수 없어요. 오늘 유튜브 한도를 다 썼을 수 있으니 내일 이어서 해 주세요.");
      const w = await go(r.items, (h) => { const left = n > 40 ? Math.ceil(((Date.now() - t0) / n) * (TOTAL - at) / 60000) : 0; return `채널 ${num3(at)} / ${num3(TOTAL)} · 이번에 찾은 곡 ${h}곡${left ? ` · 약 ${left}분 남음` : ""}`; }); if (w !== true) return typeof w === "string" ? over(w) : undefined;
      delete tjFind.c["listall" + (page && "&p=") + page]; at += 50; page = r.next || "end"; store.set("tvp", page); store.set("tvn", Math.min(at, TOTAL)); if (page === "end") return over("");
    }
  }
  $("bookL").addEventListener("click", (e) => { const b = e.target.closest("[data-scan]"); if (!b) return; b.dataset.scan === "copy" ? copyTV() : scanTV(b.dataset.scan === "more"); }); $("scanX").addEventListener("click", () => { pin(true); scanStop(); tvBook(); });
  $("charts").addEventListener("click", (e) => { const b = e.target.closest("[data-chart]"); if (b) tjChart(b.dataset.chart); });
  $("bookX").addEventListener("click", closeBook); $("book").addEventListener("click", (e) => { if (e.target === $("book")) closeBook(); const t = e.target.closest("[data-tab]"); if (t) setTab(t.dataset.tab); });
  $("bookQ").addEventListener("input", () => (tab === "our" ? ourBook() : tjBook(false))); $("bookF").addEventListener("submit", (e) => { e.preventDefault(); $("bookQ").blur(); tab === "our" ? ourBook() : tjBook(true); });
  $("bookL").addEventListener("click", async (e) => { const b = e.target.closest("button"); if (b && b.dataset.i != null) pickRow(+b.dataset.i); });

  // ── 박자 ──
  // 우리 노래는 만들 때 재 둔 박(mr 의 g: [첫 마디 박 번호, 첫 박 ms, 다음 박까지 ms, ...])을 따른다. TJ 영상은 소리를 들을 수 없어 보통 빠르기로 돈다
  const beatsOf = (g) => { if (!g) return null; let t = g[1] / 1000; const l = [t]; for (let i = 2; i < g.length; i++) l.push(t += g[i] / 1000); l.push(t + g[g.length - 1] / 1000); return { l, b0: g[0] }; };
  const beatAt = (g, ct) => { let a = 0, b = g.l.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (g.l[m] <= ct) a = m; else b = m - 1; } return Math.min(a, g.l.length - 2); };
  function pulse() { const g = now && now.ready && now.g; if (!g) { const x = performance.now() / 520; return { n: Math.floor(x), p: x % 1, on: false }; } const ct = audio.currentTime, i = beatAt(g, ct), len = g.l[i + 1] - g.l[i]; return { n: i - g.b0 + 4000, p: clamp((ct - g.l[i]) / len, 0, 0.999), on: !audio.paused, len }; }

  // ── 조명 ──
  let hit = 0, energy = 0, avg = 0, flash = 0;
  const LIGHT = ["번쩍번쩍", "미러볼", "레이저", "회전 조명", "무대 조명", "야광"], lit = new Set(store.get("lights", []).filter((i) => i > 0 && i <= LIGHT.length)), SLOT = [3, 1, 2, 0]; // 단추 번호 1~6
  const light = krkLights($("laser")), calmEye = matchMedia("(prefers-reduced-motion: reduce)");
  function setPsy(i) { // 0: 모두 끄기, 9: 모두 켜기, 나머지는 하나씩 켜고 끈다
    if (!i) lit.clear(); else if (i === 9) LIGHT.forEach((_, k) => lit.add(k + 1)); else lit.has(i) ? lit.delete(i) : lit.add(i);
    store.set("lights", [...lit]); sync(); osd(!i ? "조명 모두 끔" : i === 9 ? "조명 모두 켬" : `${LIGHT[i - 1]} ${lit.has(i) ? "켬" : "끔"}${lit.size > 1 ? ` · ${lit.size}개 켜짐` : ""}`);
  }

  // ── 흔들기 ──
  // 흔드는 동안 탬버린이 노래 박자에 맞춰 난다. 흔들어 싸이키는 조명까지 함께 몰아친다
  let shakeT = false, shakeP = false, wild = 0, wildAt = 0, jolt = 0, shookAt = 0, shookV = 0, sensed = false, auto = false, tick = null;
  const shaking = () => (shakeT || shakeP) && (auto ? !!pulse().on : performance.now() - shookAt < 520);
  async function shake(k) {
    const was = shakeT || shakeP; if (k === "shake") shakeT = !shakeT; else shakeP = !shakeP; const on = k === "shake" ? shakeT : shakeP, name = k === "shake" ? "흔들어 탬버린" : "흔들어 싸이키";
    if (!shakeT && !shakeP) { removeEventListener("devicemotion", onShake); auto = false; sync(); return osd(name + " 끔"); }
    sync(); if (!on) return osd(name + " 끔"); if (was) return osd(name + " 켬");
    let ok = !!window.DeviceMotionEvent; if (ok && DeviceMotionEvent.requestPermission) try { ok = (await DeviceMotionEvent.requestPermission()) === "granted"; } catch (_) { ok = false; }
    if (!shakeT && !shakeP) return;
    sensed = auto = false; tick = null; if (ok) addEventListener("devicemotion", onShake); osd(k === "shake" ? "흔들면 박자에 맞춰 탬버린을 쳐요" : "흔들면 조명과 탬버린이 몰아쳐요", 2600);
    setTimeout(() => { if ((shakeT || shakeP) && !sensed) { auto = true; osd("흔들림을 알 수 없는 기기라 노래에 맞춰 저절로 쳐요", 3200); } }, ok ? 1500 : 0);
  }
  function onShake(e) {
    const a = e.acceleration && e.acceleration.x != null ? e.acceleration : null, b = e.accelerationIncludingGravity; if (!a && (!b || b.x == null)) return; sensed = true; if (auto) auto = false;
    const v = a ? Math.hypot(a.x, a.y, a.z) : Math.abs(Math.hypot(b.x, b.y, b.z) - 9.8), t = performance.now();
    if (v > 9 && shookV <= 9 && t - shookAt > 90) { shookAt = t; jolt = clamp(v / 20, 0.5, 1.15); if (!pulse().on) strike(0, jolt); } shookV = v; // 박자를 모르는 곡(TJ)이나 노래가 멈춰 있을 때는 흔드는 대로
  }
  function rattle() { // 한 박을 넷으로 나눠 "찰 찰찰 찰": 둘째·넷째 박을 세게
    const g = now && now.ready && now.g; if (!ac || ac.state !== "running" || !g || audio.paused || !shaking()) { tick = null; return; }
    const ct = audio.currentTime, rate = audio.playbackRate, i0 = beatAt(g, ct) * 4; if (tick == null || tick < i0 - 1 || tick > i0 + 9) { tick = i0; while (when(g, tick) < ct) tick++; }
    for (; when(g, tick) < ct + 0.15 * rate; tick++) {
      const T = when(g, tick), at = T - ct; if (at < -0.02) continue; const s = tick & 3, b = ((tick >> 2) - g.b0 + 4000) & 3, v = s === 0 ? (b % 2 ? 1 : 0.62) : s === 2 ? 0.5 : 0.28; if (s % 2 && !(jolt > 0.75 || auto && b === 3)) continue;
      PLAY[0].hit(ac.currentTime + Math.max(0, at / rate), v * (auto ? 0.8 : jolt)); rattle.log?.push([T, v]); if (s === 0) setTimeout(() => { hit = Math.min(1, hit + 0.5); }, Math.max(0, at / rate * 1000));
    }
  }
  const when = (g, k) => { const i = Math.min(k >> 2, g.l.length - 2), a = g.l[i]; return k >> 2 > i ? 1e9 : a + (g.l[i + 1] - a) * (k & 3) / 4; };
  function drawLights(t) {
    const b = pulse(), go = shakeP && shaking(); wild += ((go ? 1 : 0) - wild) * (1 - Math.exp(-Math.min(0.5, t - wildAt) * (go ? 9 : 2.4))); wildAt = t; if (wild < 0.01) wild = 0;
    const on = [0, 0, 0, 0, 0, 0]; lit.forEach((i) => { on[i === 1 ? 4 : i === 6 ? 5 : i === 5 ? 3 : i === 4 ? 0 : i - 1] = 1; }); if (wild) { on[0] = Math.max(on[0], wild); on[3] = Math.max(on[3], wild); }
    // 번쩍번쩍: 빛에 예민한 사람에게 위험하지 않게 1초에 세 번 이하로만 번쩍인다 (다른 조명과 함께 켜도 번쩍이는 것은 이것 하나)
    if ((on[4] || wild > 0.4) && t - flash > 0.36 && (b.on ? b.p < 0.16 && (b.len > 0.42 || b.n % 2 === 0) : t - flash > 0.62)) flash = t;
    const f = (on[4] || wild > 0.4) && !calmEye.matches ? Math.max(0, 1 - (t - flash) / 0.17) : 0; $("strobe").style.opacity = f * 0.36;
    on[4] = 0; light.draw(t, on, b, wild, hit, f, ytv ? 0 : land() ? 0.46 : 0.36, calmEye.matches); spill(t, on, b, f);
  }
  // 리모컨에도 조명이 스친다: 작은 그림을 늘려서 곱한다.
  const DOT = ["255,20,40", "20,235,60", "40,80,255", "255,30,210", "255,150,0", "0,200,255"];
  function dots(g, W, H, t, on, b, f) {
    const kick = Math.exp(-b.p * 4), bar4 = Math.floor(b.n / 4), blob = (x, y, r, q, a, hard) => { const z = g.createRadialGradient(x, y, 0, x, y, r); z.addColorStop(0, `rgba(${q},${a})`); z.addColorStop(hard, `rgba(${q},${a * 0.85})`); z.addColorStop(1, `rgba(${q},0)`); g.fillStyle = z; g.fillRect(x - r, y - r, r * 2, r * 2); };
    g.globalCompositeOperation = "lighter";
    if (on[0]) for (let k = 0; k < 3; k++) for (let i = 0; i < 5; i++) { const a = t * (0.5 + wild * 1.6) * (k % 2 ? -1 : 1) + i * 1.257 + k, x = W * (0.5 + (0.3 + k * 0.2) * Math.sin(a)), y = H * (0.18 + k * 0.32 + 0.09 * Math.cos(a)); if ((i + k + b.n) % 3) blob(x, y, W * 0.15 * (0.92 + 0.16 * kick), DOT[(i + k * 2) % 6], 0.95 * on[0], 0.62); } // 회전 조명: 또렷한 색 점
    if (on[3]) for (let i = 0; i < 4; i++) { const [x, y] = stageAt(i, t); blob(W * x, H * y, W * 0.3 * (1 + 0.15 * kick), DOT[(i * 2 + bar4) % 6], 0.95, 0.5); } // 무대 조명: 빛기둥이 떨어진 자리
    if (f > 0) { g.fillStyle = `rgba(255,255,255,${f * 0.4})`; g.fillRect(0, 0, W, H); }
  }
  const stageAt = (i, t) => { const s = t * (0.55 + wild * 1.8) * (i % 2 ? 1 : -0.85) + i * 1.7; return [0.5 + 0.46 * Math.sin(s), 0.24 + i * 0.19 + 0.12 * Math.cos(s * 0.7 + i)]; };
  // 어두운 판 위에도 보이는 빛: 미러볼 조각, 레이저 줄기, 무대 조명 빛기둥, 야광 점
  function rays(g, W, H, t, on, b) {
    const kick = Math.exp(-b.p * 4), bar4 = Math.floor(b.n / 4), go = 1 + wild * 2.4; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); g.globalCompositeOperation = "lighter";
    if (on[3]) for (let i = 0; i < 4; i++) { const [x, y] = stageAt(i, t), q = DOT[(i * 2 + bar4) % 6], ox = W * (i % 2 ? 1.04 : -0.04), oy = -H * 0.05, X = W * x, Y = H * y, l = Math.hypot(X - ox, Y - oy), nx = -(Y - oy) / l * W * 0.13, ny = (X - ox) / l * W * 0.13, z = g.createLinearGradient(ox, oy, X, Y); z.addColorStop(0, `rgba(${q},${0.42 + 0.2 * kick})`); z.addColorStop(1, `rgba(${q},.1)`); g.fillStyle = z; g.beginPath(); g.moveTo(ox, oy); g.lineTo(X + nx, Y + ny); g.lineTo(X - nx, Y - ny); g.fill(); }
    if (on[1] || on[2]) { const v = $("rays").getBoundingClientRect(), q = tvRoom.getBoundingClientRect(), k = W / v.width; light.spread(g, W, H, t, (x, y) => [(q.left + x * q.width - v.left) * k, (q.top + y * q.height - v.top) * k], v.left > 40); }
    if (on[5]) for (let i = 0; i < 34; i++) { g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = `rgba(${["255,90,230", "77,255,191", "140,191,255"][i % 3]},${0.35 + 0.35 * Math.sin(t * 1.7 + i * 9)})`; g.beginPath(); g.arc((i * 0.618 % 1) * W, (i * 0.7548 % 1) * H, 1.3 + i % 3 * 0.6, 0, 7); g.fill(); }
  }
  let uvWas = null; const tvRoom = $("room");
  function spill(t, on, b, f) {
    const uv = !!on[5], glow = lit.size || now || ytv ? (uv ? 2 : 1) : 0; if (glow !== uvWas) { uvWas = glow; $("remote").classList.toggle("uv", glow > 0); $("remote").classList.toggle("uvx", glow > 1); } // 노래가 나오거나 조명을 켜면 방이 어두워져 리모컨 단추가 야광으로 빛난다. 야광 단추는 더 세게
    const c = $("spill"), r = $("rays"), any = on[0] || on[3] || f > 0 || on[1] || on[2] || uv, show = !!any && !land(), ray = show && !!(on[1] || on[2] || on[3] || uv); if (c.hidden === show) c.hidden = !show; if (r.hidden === ray) r.hidden = !ray; if (t - spill.at < 0.03) return; spill.at = t;
    if (show) { const g = c.getContext("2d"); g.globalCompositeOperation = "source-over"; g.fillStyle = uv ? "#f6f4ff" : "#ddd8f2"; g.fillRect(0, 0, c.width, c.height); dots(g, c.width, c.height, t, on, b, f); }
    if (ray) { const k = r.clientHeight / Math.max(1, r.clientWidth), hh = Math.round(300 * Math.min(3, k || 2)); if (r.height !== hh) { r.width = 300; r.height = hh; } rays(r.getContext("2d"), r.width, r.height, t, on, b); }
  }
  spill.at = 0;

  // ── 방 시간 ──
  // 들어올 때 고른 시간만큼 실제 시계로 흐른다. 새로고침하거나 나갔다 와도 이어진다. 다 되면 부르던 곡까지만 부른다
  let room = ONLY ? null : store.get("room", null), warned = 99, asking = false; if (room && !(room.end > Date.now())) room = null;
  const left = () => (room ? room.end - Date.now() : Infinity), overtime = () => inRoom && left() <= 0, clockText = () => { const s = Math.max(0, Math.ceil(left() / 1000)), h = Math.floor(s / 3600), m = String(Math.floor(s / 60) % 60).padStart(2, "0"), q = String(s % 60).padStart(2, "0"); return h ? `${h}:${m}:${q}` : `${m}:${q}`; };
  let inRoom = false; const spoken = (m) => (m >= 60 ? `${Math.floor(m / 60)}시간${m % 60 ? ` ${m % 60}분` : ""}` : `${m}분`);
  function bell(up) { if (!ac) return; const t = ac.currentTime + 0.02; (up ? [784, 988, 1175] : [988, 784]).forEach((f, i) => { tone("sine", f, t + i * 0.2, 0.7, 0.24); tone("sine", f * 2, t + i * 0.2, 0.4, 0.07); }); }
  function addTime(min, text) { if (!room) return; const was = overtime() && !now && !ytv && !over; room.end = Math.max(Date.now(), room.end) + min * 60e3; store.set("room", room); warned = Math.min(99, Math.ceil(left() / 60e3)); clock(); if (was) { queue.length ? next() : idle(); } osd(text, 3600); bell(true); }
  function service() { // 카운터 호출: 실제 노래방처럼 시간이 얼마 안 남았을 때 넣어 준다
    if (!room) return osd("시간제한 없이 부르고 있어요"); if (asking) return osd("카운터에서 확인하고 있어요"); asking = true; sync(); bell(); osd("카운터에 서비스 시간을 부탁했어요…", 2600); const me = room;
    setTimeout(() => {
      asking = false; sync(); if (room !== me) return; const m = left() / 60e3; if (m > 30) { bell(); return osd(`아직 ${spoken(Math.floor(m))} 남았어요. 30분 아래로 남으면 불러 주세요`, 4200); }
      if (room.svc >= 3) { bell(); return osd("서비스는 다 드렸어요. 연장을 눌러 주세요", 4000); } const add = [20, 15, 10][room.svc] + (Math.random() < 0.3 ? 10 : 0); room.svc++; addTime(add, `서비스 ${add}분 넣어 드렸어요! 재밌게 노세요`);
    }, 2600 + Math.random() * 1600);
  }
  function closing() { ytStop(); clearLyr(); now = null; bar(); back(); card(`<h2>시간이 다 됐어요</h2><p>${queue.length ? `예약한 ${queue.length}곡이 남아 있어요` : "더 부르시겠어요?"}</p><p class="more">${room.svc < 3 ? '<button data-room="svc">서비스 요청</button>' : ""}<button data-room="30">30분 연장</button><button data-room="60">1시간 연장</button></p>`); }
  function clock() {
    const on = inRoom && !!room, m = left() / 60e3; $("clock").hidden = !on; $("deskT").hidden = !on; tv.classList.toggle("timed", on); $("remote").querySelectorAll('[data-k="svc"],[data-k="more"]').forEach((b) => { b.hidden = !on; }); $("deskN").hidden = on; if (!on) return;
    const s = clockText(); if (clock.s !== s) { clock.s = s; $("clock").lastChild.textContent = s; $("deskT").lastChild.textContent = s; } $("clock").classList.toggle("low", m <= 10); $("deskT").classList.toggle("low", m <= 10);
    for (const k of [1, 5, 10]) if (m <= k && m > 0 && warned > k) { warned = k; bell(); osd(`${k}분 남았어요${k === 10 ? " · 서비스 시간을 부탁해 보세요" : ""}`, 3600); break; }
    if (m <= 0 && warned > 0) { warned = 0; bell(); if (now || ytv || pend || over) osd("시간이 다 됐어요. 이 곡까지 부르세요", 4000); else closing(); }
  }
  setInterval(clock, 500);
  const DIGIT = { 0: "111101101101111", 1: "010110010010111", 2: "111001111100111", 3: "111001111001111", 4: "101101111001001", 5: "111100111001111", 6: "111100111101111", 7: "111001001001001", 8: "111101111101111", 9: "111101111001111" };
  function drawLed(t) {
    const c = $("led"), g = c.getContext("2d"); g.fillStyle = "#050507"; g.fillRect(0, 0, 380, 216);
    if (digits) { g.fillStyle = "#ff3030"; g.font = "bold 104px Jua, monospace"; g.textAlign = "center"; g.textBaseline = "middle"; g.shadowColor = "#f00"; g.shadowBlur = 22; g.fillText(digits.padStart(5, "-"), 190, 112); g.shadowBlur = 0; return; }
    if (inRoom && room && !now && !ytv) { // 남은 시간: 노래할 때 나오는 막대와 같은 네모 불빛으로. 뒤에는 막대가 은은하게 물결친다
      const s = clockText(), big = s.length < 6, k = big ? 1 : 2, X = 19 * k, Y = 10 * k, a = 380 / X, b = 216 / Y, w = [...s].reduce((n, c) => n + (c === ":" ? 2 : 4), -1), x0 = (X - w) >> 1, y0 = big ? 4 : 9, dots = new Set(); let x = x0;
      for (const c of s) { if (c === ":") { if (t % 1 < 0.6) dots.add(x + (y0 + 1) * 99).add(x + (y0 + 3) * 99); x += 2; } else { [...DIGIT[c]].forEach((v, i) => { if (v === "1") dots.add(x + (i % 3) + (y0 + (i / 3 | 0)) * 99); }); x += 4; } }
      const soon = left() < 6e5 && t % 1 > 0.6;
      for (let cx = 0; cx < X; cx++) { const d = Math.abs((cx + 0.5) / k - 9.5), v = 0.35 + 0.3 * Math.sin(t * 2 - d * 0.6), hue = d < 2 ? 0 : d < 6 ? 1 : 2; for (let cy = 0; cy < Y; cy++) { const on = dots.has(cx + cy * 99), o = Math.abs((cy + 0.5) / k - 5) + 0.5; g.fillStyle = on ? (soon ? "#7a1420" : ["#6f78ff", "#ff2b2b", "#e04bf5"][hue]) : o <= v * 5.4 ? ["#0e0e4a", "#3d0a0c", "#2a0a30"][hue] : "#160709"; g.fillRect(cx * a + 1.5 / k, cy * b + 1.5 / k, a - 3 / k, b - 3 / k); } }
      g.textAlign = "center"; g.textBaseline = "middle"; g.font = "36px Jua, sans-serif"; const z = g.createLinearGradient(110, 0, 270, 0); z.addColorStop(0, "#e04bf5"); z.addColorStop(0.3, "#ff5050"); z.addColorStop(0.5, "#8a92ff"); z.addColorStop(0.7, "#ff5050"); z.addColorStop(1, "#e04bf5"); g.fillStyle = "#050507"; g.fillRect(100, 20, 180, 45); g.fillStyle = z; g.fillText("남은 시간", 190, 44); return;
    }
    for (let x = 0; x < 19; x++) { const d = Math.abs(x - 9), v = ana && now ? freq[2 + d * d * 1.6 | 0] / 255 : 0.35 + 0.3 * Math.sin(t * 2 - d * 0.6); for (let y = 0; y < 10; y++) { const o = Math.abs(y - 4.5) + 0.5, lit = o <= v * 5.4; g.fillStyle = lit ? (d < 2 ? "#2a2aff" : d < 6 ? (o > 3.4 ? "#ff5a2a" : "#ff1212") : "#8a1296") : "#160709"; g.fillRect(x * 20 + 1.5, y * 21.6 + 1.5, 17, 18.6); } }
  }

  // ── 화면 배치 ──
  // 그림 속 자리 (세로 1024×1536 / 가로 1536×1024 기준 픽셀)
  const P = { w: 1024, h: 1536, tv: [46, 150, 930, 514], led: [358, 750, 309, 176], m: (x, y, w, h) => [x, y, w, h] };
  const Lx = (x) => 512 + (x - 116) * 500 / 794, Ly = (y) => 434 + (y - 724) * 158 / 253, Lm = (x, y, w, h) => [Lx(x), Ly(y), w * 500 / 794, h * 158 / 253];
  const L = { w: 1536, h: 1024, tv: [358, 22, 811, 380], led: Lm(358, 750, 309, 176), m: Lm };
  const KEYS = [["key+", "▲음정"], ["tempo+", "▲템포"], ["mel+", "▲멜로디"], ["key-", "▼음정"], ["tempo-", "▼템포"], ["mel-", "▼멜로디"], ["mf", "남여음정"], ["jump", "간주점프"], ["new", "신곡안내"]].map(([k, t], i) => [k, t, 180 + (i % 3) * 55, 757 + Math.floor(i / 3) * 35.5])
    .concat([[1], [2], [3], [4], [5], [6], [7], [8], [9], ["cancel", "취소"], [0], ["start", "시작"], ["unres", "예약취소"], ["first", "우선예약"], ["res", "예약"]].map(([k, t], i) => [k, t ?? k, 693 + (i % 3) * 56.5, [757, 793, 829, 867, 930][Math.floor(i / 3)]]));
  $("mach").innerHTML = KEYS.map(([k, t]) => `<button data-k="${k}" tabindex="-1" class="${/^\d$/.test(k) ? "d" : ""}">${t}</button>`).join("");
  $("mach").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) press(b.dataset.k); });
  let box = { x: 0, y: 0, w: 1, h: 1 };
  const big = matchMedia("(min-width:900px) and (min-height:520px)"), side = matchMedia("(orientation: landscape) and (max-height: 519px)"), lying = matchMedia("(orientation: landscape)");
  let lay = false; // "가로 화면" 단추를 누른 상태
  const turned = () => lay && !lying.matches && !big.matches, land = () => side.matches || turned(); // turned: 휴대폰이 화면을 못 돌리면(iPhone·세로로 고정된 앱) 화면을 통째로 눕혀 그린다
  async function goWide() {
    lay = !lay; const el = document.documentElement;
    if (lay) { if (el.requestFullscreen) await Promise.race([el.requestFullscreen({ navigationUI: "hide" }).then(() => screen.orientation.lock("landscape")).catch(() => {}), new Promise((d) => setTimeout(d, 900))]); if (!lay) return; if (turned()) osd("휴대폰을 왼쪽으로 눕혀 주세요", 3000); }
    else { try { screen.orientation.unlock(); } catch (_) {} if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); $("remote").classList.remove("open"); }
    layout(); if (land()) peek();
  }
  document.addEventListener("fullscreenchange", () => { if (!document.fullscreenElement && lay) { lay = false; layout(); } });
  function layout() {
    const G = big.matches || lying.matches || turned() ? L : P, st = $("stage"), rm = $("room"), H0 = document.documentElement, tn = turned(), VW = tn ? innerHeight : innerWidth, VH = tn ? innerWidth : innerHeight; let W, x, y;
    H0.classList.toggle("land", land()); H0.classList.toggle("turn", tn); H0.classList.toggle("hz", VW > VH); H0.style.setProperty("--W", VW + "px"); H0.style.setProperty("--H", VH + "px");
    const pic = `skins/karaoke/room-${G === L ? "l" : "p"}.webp`; if ($("roomImg").getAttribute("src") !== pic) $("roomImg").src = pic;
    $("goWide").textContent = land() ? "세로 화면" : "가로 화면"; $("goWide").hidden = big.matches || (side.matches && !lay);
    if (land()) { W = Math.min(VH * 0.955 * G.w / G.tv[3], VW * 0.97 * G.w / G.tv[2]); st.style.height = ""; x = VW / 2 - (G.tv[0] + G.tv[2] / 2) * W / G.w; y = Math.max(-(G.tv[1] - 9) * W / G.w, (VH - G.tv[3] * W / G.w) / 2 - G.tv[1] * W / G.w); y = Math.min(0, y); }
    else if (big.matches) { st.style.height = ""; const w = st.clientWidth, h = st.clientHeight; W = Math.max(w, h * G.w / G.h); if (G.tv[2] * W / G.w > w * 0.98) W = w * 0.98 * G.w / G.tv[2]; x = (w - W) / 2; y = 0; }
    else { const w = document.documentElement.clientWidth, top = G === P ? 26 : 0, bot = G === P ? 990 : 620; W = Math.min(w, (innerHeight * 0.6) * G.w / (bot - top)); W = Math.max(W, w); st.style.height = Math.min((bot - top) * W / G.w, innerHeight * 0.62) + "px"; x = (w - W) / 2; y = -top * W / G.w; }
    const k = W / G.w, H = G.h * k; rm.style.cssText = `width:${W}px;height:${H}px;left:${x}px;top:${y}px`;
    const pos = (e, [a, b, c, d]) => { e.style.left = a * k + "px"; e.style.top = b * k + "px"; e.style.width = c * k + "px"; e.style.height = d * k + "px"; };
    pos(tv, G.tv); pos($("led"), G.led); box = { x: G.tv[0] / G.w, y: G.tv[1] / G.h, w: G.tv[2] / G.w, h: G.tv[3] / G.h };
    [...$("mach").children].forEach((b, i) => { const r = G.m(KEYS[i][2], KEYS[i][3], 44, 26); pos(b, r); b.style.fontSize = r[3] * k * (/^\d$/.test(KEYS[i][0]) ? 0.52 : KEYS[i][1].length > 3 ? 0.36 : 0.44) + "px"; });
    st.classList.toggle("small", 44 * k * (G === L ? 0.63 : 1) < 30);
    light.layout(W, H, G === L, box, pic); shown = [-1, -1]; done = [-1, -1];
  }
  addEventListener("resize", layout); layout();
  let peekT; function peek() { $("quick").classList.add("on"); clearTimeout(peekT); peekT = setTimeout(() => $("quick").classList.remove("on"), 3500); }
  $("stage").addEventListener("click", (e) => { if (land() && !e.target.closest("#quick,#tv")) peek(); });
  $("ytOpen").addEventListener("click", () => { const s = ytv; if (!s) return; token++; ytStop(); back(); ytOut(s); });
  $("goWide").addEventListener("click", async () => { if (!ac) await sound(); goWide(); });
  $("openRc").addEventListener("click", () => { $("remote").classList.add("open"); $("closeRc").focus({ preventScroll: true }); }); $("closeRc").addEventListener("click", () => { $("remote").classList.remove("open"); peek(); $("openRc").focus({ preventScroll: true }); });

  // ── 매 프레임 ──
  let ledAt = 0, judgeAt = 0, melAt = 0;
  let hitWas = "";
  function frame(ms) {
    requestAnimationFrame(frame); if (document.hidden) return; const t = ms / 1000;
    if (ana) { ana.getByteFrequencyData(freq); let e = 0; for (let i = 1; i < 9; i++) e += freq[i]; energy = e / 2040; if (energy > avg * 1.14 && energy > 0.25) hit = Math.min(1, hit + 0.35); avg += (energy - avg) * 0.04; }
    hit *= 0.9; { const v = hit.toFixed(1); if (v !== hitWas) $("lights").style.setProperty("--hit", hitWas = v); } drawLights(t);
    if (t - ledAt > 0.066) { ledAt = t; drawLed(t); }
    if (showRoll) $("roll").hidden = !running();
    if (!running()) return; const ct = audio.currentTime;
    while (now.ni < now.notes.length && now.notes[now.ni][0] + now.notes[now.ni][1] < ct) now.ni++; while (now.ni > 0 && now.notes[now.ni - 1][0] > ct) now.ni--;
    paint(ct); if (audio.paused) return;
    if (scoring && mic && t - judgeAt > 0.05) { judgeAt = t; judge(ct); }
    if (showRoll) drawRoll(ct);
  }
  requestAnimationFrame(frame);
  setInterval(() => { if (running() && !audio.paused && !guide && ac && ac.state === "running") melody(audio.currentTime); rattle(); }, 60);

  // ── 들어가기 ──
  if (ONLY) $("hours").hidden = true;
  else { if (room) { const b = document.createElement("label"); b.className = "keep"; b.innerHTML = `<input type="radio" name="h" value="keep" checked><span>이어서 부르기 · ${spoken(Math.max(1, Math.ceil(left() / 60e3)))} 남음</span>`; $("hours").querySelector("div").prepend(b); } else { const h = $("hours").querySelector(`[value="${+store.get("hours", 60)}"]`); if (h) h.checked = true; } }
  $("enter").addEventListener("click", async () => {
    sound().catch(() => {}); const h = ONLY ? "0" : (document.querySelector('[name="h"]:checked') || {}).value || "60"; if (h !== "keep") { room = +h ? { end: Date.now() + h * 60e3, svc: 0 } : null; store.set("room", room); if (!ONLY) store.set("hours", +h); }
    warned = room ? Math.ceil(left() / 60e3) : 99; await loaded; loadRank().then(() => { if (!now && !ytv && !pend && !over && !overtime() && !find) idle(); }).catch(() => {}); inRoom = true; clock(); idle(); layout(); $("door").classList.add("gone"); setTimeout(() => $("door").remove(), 750); if (ac) { fanfare(); } if (land()) { peek(); osd("화면을 누르면 리모컨 버튼이 나와요", 3000); }
    const s = new URLSearchParams(location.search).get("no"); if (s && byNo(s)) { num(s); }
  });
  document.addEventListener("visibilitychange", () => { if (!document.hidden && ac) ac.resume(); });
  sync(); window.karaoke = { get scan() { return scan; }, get now() { return now; }, get queue() { return queue; }, get songs() { return songs; }, get ac() { return ac; }, set, compose, grade, press, start, light, pulse, finish, get lit() { return [...lit]; }, get room() { return room; }, set room(v) { room = v; }, get rattle() { return rattle; }, get power() { return wild; } };
})();
