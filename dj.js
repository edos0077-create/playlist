// 바니 DJ: 플레이어 두 대와 믹서. 곡을 통째로 풀어 손끝을 따라 앞뒤로 읽는다 (스크래치·거꾸로·멈춤이 모두 같은 원리)
const DECK = `registerProcessor("deck", class extends AudioWorkletProcessor {
  constructor() { super(); this.s = null; this.m = null; this.p = 0; this.v = 0; this.on = false; this.rate = 1; this.rev = 1; this.goal = null; this.loop = null; this.slow = 0; this.voc = 1; this.vg = 1; this.n = 0; this.g = 0; this.lock = true; this.h = null; this.h2 = 0; this.fd = 0; this.sp = -1; this.gn = 0; this.gs = 0; this.gt = 0;
    this.port.onmessage = ({ data: d }) => {
      if ("on" in d || "p" in d || "goal" in d || d.s) this.sp = -1; if (d.spin) this.sp = 0;
      if (d.s) { this.s = d.s; this.m = null; this.len = d.s[0].length; this.p = 0; this.v = 0; this.on = false; this.loop = null; this.goal = null; this.rev = 1; }
      if (d.m) { this.m = d.m; this.off = d.off; }
      // 손: 띄엄띄엄 오는 손가락 자리를 곧은 선으로 이어 소리가 계단지지 않게 한다
      if ("goal" in d) { if (d.goal == null || this.goal == null) { this.goal = d.goal; this.gn = 0; } else { this.gn = Math.max(256, Math.min(2200, currentFrame - this.gt)); this.gs = (d.goal - this.goal) / this.gn; } this.gt = currentFrame; }
      for (const k of ["rate", "rev", "loop", "slow", "voc", "lock"]) if (k in d) this[k] = d[k];
      if ("p" in d) { this.p = Math.max(0, Math.min(this.len || 0, d.p)); if (this.goal != null) { this.goal = this.p; this.gn = 0; } this.h = null; this.fd = 0; }
      if ("on" in d) { this.on = d.on; if (d.on && !this.slow) this.v = this.rate * this.rev; }
      this.tell();
    }; }
  tell() { this.port.postMessage({ p: this.p, v: this.v, t: currentTime, end: !!this.end }); }
  // 한 자리의 소리값 (목소리 막대까지 반영)
  read(c, p) {
    const x = this.s[c], q = Math.floor(p), f = p - q, y0 = x[q - 1] || 0, y1 = x[q] || 0, y2 = x[q + 1] || 0, y3 = x[q + 2] || 0;
    const y = y1 + 0.5 * f * (y2 - y0 + f * (2 * y0 - 5 * y1 + 4 * y2 - y3 + f * (3 * (y1 - y2) + y3 - y0))), m = this.m;
    if (!m || this.vg > 0.999) return y;
    const z = m[c], j = q + this.off, b = (z[j] || 0) * (1 - f) + (z[j + 1] || 0) * f; return b + (y - b) * this.vg;
  }
  // 음정 유지: 제 속도로 읽는 바늘(h)이 실제 자리(p)에서 벌어지면, 모양이 가장 닮은 곳으로 살짝 건너뛴다
  hop(max) {
    const x = this.s[0], h = Math.round(this.h), to = Math.round(this.p) + (this.v > 1 ? 380 : -380); let best = -1e18, at = to;
    for (let d = -360; d <= 360; d += 4) { let a = 0, e = 1; for (let i = 0; i < 640; i += 8) { const u = x[to + d + i] || 0; a += u * (x[h + i] || 0); e += u * u; } a /= Math.sqrt(e); if (a > best) { best = a; at = to + d; } }
    const c = at; for (let q = c - 3; q <= c + 3; q++) { let a = 0, e = 1; for (let i = 0; i < 640; i += 4) { const u = x[q + i] || 0; a += u * (x[h + i] || 0); e += u * u; } a /= Math.sqrt(e); if (a > best) { best = a; at = q; } }
    this.h2 = this.h; this.h = Math.max(1, Math.min(max, at)); this.fd = 700;
  }
  process(_, [o]) {
    const [L, R] = o, s = this.s, N = L.length; if (!s) return true;
    const max = this.len - 3, hand = this.goal != null, k = hand ? 0.012 : this.slow ? 1 / (this.slow * sampleRate) : 0.004;
    for (let i = 0; i < N; i++) {
      if (hand && this.gn > 0) { this.goal += this.gs; this.gn--; }
      const want = hand ? (this.goal - this.p) / 600 : this.on ? this.rate * this.rev : 0;
      if (this.slow && !hand) this.v += Math.max(-k, Math.min(k, want - this.v)); else this.v += (Math.max(-9, Math.min(9, want)) - this.v) * k;
      if (this.sp >= 0) { const t = this.sp; this.v = t < 0.07 ? 1 - t * 114 : -7 * Math.exp((0.07 - t) * 2.3); this.sp += 1 / sampleRate; if (t > 1.45) { this.sp = -1; this.v = 0; this.on = false; } }
      const a = Math.abs(this.v), g = a < 0.02 ? 0 : Math.min(1, a * 3); this.g += (g - this.g) * 0.01; this.vg += (this.voc - this.vg) * 0.002;
      if (this.g > 0.0005) {
        if (this.lock && !hand && this.on && this.rev === 1 && Math.abs(this.v - this.rate) < 0.01 && Math.abs(this.rate - 1) > 0.0015) {
          if (this.h == null) { this.h = this.p; this.fd = 0; }
          if (!this.fd && Math.abs(this.h - this.p) > 620) this.hop(max);
          const w = this.fd / 700, k = w * w * (3 - 2 * w);
          for (let c = 0; c < 2; c++) (c ? R : L)[i] = (this.read(c, this.h) * (1 - k) + (this.fd ? this.read(c, this.h2) * k : 0)) / 32768 * this.g;
          this.h++; this.h2++; if (this.fd) this.fd--;
        } else {
          if (this.h != null) { this.h2 = this.h; this.h = null; this.fd = 300; } // 바늘이 하나로 돌아올 때 딱 소리가 나지 않게
          const k = Math.min(1, this.fd / 300);
          for (let c = 0; c < 2; c++) (c ? R : L)[i] = (this.read(c, this.p) * (1 - k) + (this.fd ? this.read(c, this.h2) * k : 0)) / 32768 * this.g;
          if (this.fd) { this.fd = Math.min(300, this.fd) - 1; this.h2++; }
        }
      }
      this.p += this.v;
      if (this.loop && !hand && this.p >= this.loop[1] && this.v > 0) { const l = this.loop[1] - this.loop[0]; this.p -= l; if (this.h != null) { this.h -= l; this.h2 -= l; if (this.h < 1) this.h = null; } }
      if (this.p < 0) { this.p = 0; this.v = 0; } if (this.p > max) { this.p = max; this.v = 0; if (this.on && !hand) { this.on = false; this.end = true; this.tell(); this.end = false; } }
    }
    if (++this.n % 6 === 0) this.tell();
    return true;
  }
});`;
function djEngine() {
  const AC = window.AudioContext || window.webkitAudioContext, ac = new AC({ latencyHint: "interactive" });
  try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch (_) {}
  const gain = (v = 1) => { const g = ac.createGain(); g.gain.value = v; return g; };
  const filt = (type, f, q = 0.7) => { const n = ac.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; return n; };
  const to = (p, v, s = 0.015) => p.setTargetAtTime(v, ac.currentTime, s);
  const chain = (...n) => n.reduce((a, b) => (a.connect(b), b));
  const bus = gain(0.92), lim = ac.createDynamicsCompressor(), master = gain(1), ana = ac.createAnalyser(); ana.fftSize = 512;
  lim.threshold.value = -4; lim.ratio.value = 16; lim.attack.value = 0.002; lim.release.value = 0.15;
  // 다이얼 다섯 개(음량·고음·중음·저음·필터). 플레이어마다 하나씩, 전체 소리에도 하나
  const dials = () => {
    const trim = gain(), lo = filt("lowshelf", 220), mid = filt("peaking", 1100, 0.6), hi = filt("highshelf", 3600), lp = filt("lowpass", 20000), hp = filt("highpass", 10);
    return { nodes: [trim, lo, mid, hi, lp, hp], knob(k, v) { // -1~1
      const db = v < 0 ? v * 28 : v * 7;
      if (k === "trim") to(trim.gain, v < 0 ? 1 + v * 0.95 : 1 + v * 0.7); if (k === "hi") to(hi.gain, db); if (k === "mid") to(mid.gain, db); if (k === "low") to(lo.gain, db);
      if (k === "filter") { to(lp.frequency, v < -0.04 ? 20000 * 0.012 ** -v : 20000); to(hp.frequency, v > 0.04 ? 10 * 420 ** v : 10); const q = Math.abs(v) > 0.04 ? 4 : 0.7; to(lp.Q, v < 0 ? q : 0.7); to(hp.Q, v > 0 ? q : 0.7); }
    } };
  };
  const all = dials(); chain(bus, ...all.nodes, lim, master, ac.destination); master.connect(ana);
  const echoIn = gain(0), delay = ac.createDelay(2), fb = gain(0.55), wet = gain(0.6); delay.delayTime.value = 0.36; chain(echoIn, delay, filt("highpass", 260), fb, delay); delay.connect(wet).connect(bus);
  const pads = gain(0.8); pads.connect(bus); pads.connect(echoIn);
  // 효과음이 울리는 동안 노래를 살짝 낮춘다
  const songs = gain(1), hush = gain(1), duck = (sec, to = 0.5) => { const t = ac.currentTime, g = songs.gain; g.cancelScheduledValues(t); g.setTargetAtTime(to, t, 0.015); g.setTargetAtTime(1, t + sec, 0.12); };
  // 노래가 지나가는 길: 먹먹하게(필터) → 게이트(잘게 끊기) → 플랜저 → 스피커, 리버브는 옆길로
  const deep = filt("lowpass", 20000), deep2 = filt("lowpass", 20000), chop = gain(1), dry = gain(1), swirl = ac.createDelay(0.03), swIn = gain(0), swBack = gain(0.55), hall = ac.createConvolver(), hallIn = gain(0), lfo = ac.createOscillator(), lfoAmt = gain(0.0032);
  chain(songs, hush, deep, deep2, chop, dry, bus); chain(chop, swIn, swirl, bus); chain(swirl, swBack, swirl); swirl.delayTime.value = 0.0042; lfo.frequency.value = 0.4; chain(lfo, lfoAmt).connect(swirl.delayTime); lfo.start(); chain(chop, hallIn, filt("highpass", 220), hall, gain(1.5), bus);
  { const n = Math.floor(3.4 * ac.sampleRate), b = ac.createBuffer(2, n, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let l = 0; for (let q = 0; q < n; q++) { const u = q / n; l += (Math.random() * 2 - 1 - l) * (0.75 - 0.6 * u); d[q] = q < 0.018 * ac.sampleRate ? 0 : l * Math.exp(-6.2 * u); } } hall.buffer = b; }
  // 누르고 있는 동안만 걸리는 효과. beat = 한 박(초), phase = 지난 박에서 흐른 시간(초)
  const fx = {
    gate(on, beat, phase) { const t = ac.currentTime, g = chop.gain; g.cancelScheduledValues(t); if (!on) return void g.setTargetAtTime(1, t, 0.008); const s = beat / 4; for (let n = Math.ceil(phase / s - 0.5), e = n + 128; n < e; n++) { const at = Math.max(t, t + n * s - phase); g.setTargetAtTime(1, at, 0.0025); g.setTargetAtTime(0.02, Math.max(t, t + (n + 0.52) * s - phase), 0.004); } },
    flange(on, beat) { to(lfo.frequency, 1 / (beat * 4), 0.01); to(swIn.gain, on ? 0.55 : 0, 0.02); to(dry.gain, on ? 0.62 : 1, 0.02); },
    hall(on) { to(hallIn.gain, on ? 0.8 : 0, 0.02); to(dry.gain, on ? 0.75 : 1, 0.02); },
    deep(on) { for (const n of [deep, deep2]) { to(n.frequency, on ? 420 : 20000, on ? 0.09 : 0.05); to(n.Q, on ? 2 : 0.7, 0.05); } },
  };
  // 사이렌 세 가지(경찰차·구급차·공습경보): 확성기의 거친 울림과 거리의 메아리까지 한 번 만들어 두고 꺼내 쓴다
  // steps: [시작 초, 음, 끝 초, 음], len: 소리 길이, two: 함께 우는 두 번째 음의 비율, dark: 먼 곳에서 울리는 낮은 음색
  const wails = {}; let crying = null;
  const bake = async (name, steps, len, { two = 0, dark = false, curve = (u, up) => (up ? 1 - (1 - u) ** 2.1 : u ** 0.75), fade = 0.55 } = {}) => {
    const o = new OfflineAudioContext(2, Math.round((len + 1.5) * ac.sampleRate), ac.sampleRate), g = (v) => { const n = o.createGain(); n.gain.value = v; return n; };
    const f = (type, hz, q = 0.7, db = 0) => { const n = o.createBiquadFilter(); n.type = type; n.frequency.value = hz; n.Q.value = q; n.gain.value = db; return n; };
    const pitch = []; steps.forEach(([a, x, b, y]) => { const m = Math.round((b - a) * 200); for (let q = 0; q < m; q++) { const u = q / m; pitch.push(x + (y - x) * curve(u, y > x)); } });
    const mix = g(0.5), e = g(0), hz = new Float32Array(pitch); [["sawtooth", -4, 0.5], ["sawtooth", 5, 0.4], ["square", 0, 0.28], ...(two ? [["sawtooth", 1200 * Math.log2(two), 0.5]] : [])].forEach(([type, cents, v]) => { const n = o.createOscillator(); n.type = type; n.detune.value = cents; n.frequency.setValueCurveAtTime(hz, 0.02, hz.length / 200); chain(n, g(v), mix); n.start(0.02); n.stop(len); });
    e.gain.setValueAtTime(0, 0.02); e.gain.linearRampToValueAtTime(1, 0.07); e.gain.setValueAtTime(1, len - 0.05 - fade); e.gain.linearRampToValueAtTime(0, len - 0.05);
    const wob = o.createOscillator(); wob.frequency.value = 7.3; chain(wob, g(0.05)).connect(e.gain); wob.start(0.02); wob.stop(len - 0.1);
    const rough = o.createWaveShaper(); rough.curve = Float32Array.from({ length: 1025 }, (_, q) => Math.tanh(2.6 * (q / 512 - 0.88)) - Math.tanh(0.312)); rough.oversample = "2x";
    const N = Math.floor(1.5 * o.sampleRate), street = o.createBuffer(2, N, o.sampleRate); for (let c = 0; c < 2; c++) { const d = street.getChannelData(c); let l = 0; for (let q = 0; q < N; q++) { const u = q / N; l += (Math.random() * 2 - 1 - l) * 0.55 * (1 - u * 0.7); d[q] = l * (1 - u) ** 3.2; } [[31 + c * 7, 0.5], [74 + c * 11, 0.38], [139 + c * 9, 0.26]].forEach(([ms, v]) => { const p = Math.floor(ms * o.sampleRate / 1000); for (let q = 0; q < 40; q++) d[p + q] += v * (1 - q / 40) * (Math.random() * 0.6 + 0.7); }); }
    const room = o.createConvolver(); room.buffer = street;
    const horn = chain(mix, f("highpass", dark ? 220 : 480, 0.8), rough, f("peaking", dark ? 620 : 1150, 1.6, dark ? 6 : 9), f("peaking", 2500, 2, dark ? 0 : 6), f("lowpass", dark ? 2300 : 4300), e); chain(horn, g(0.36), o.destination); chain(horn, room, f("highpass", 300), g(dark ? 0.42 : 0.2), o.destination);
    const b = await o.startRendering(); let m = 0; for (const v of b.getChannelData(0)) m = Math.max(m, Math.abs(v)); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let q = 0; q < d.length; q++) d[q] *= 0.8 / m; } wails[name] = b;
  };
  (async () => {
    await bake("police", [[0, 560, 0.85, 1420], [0.85, 1420, 0.95, 1420], [0.95, 1420, 1.75, 640], [1.75, 640, 2.45, 1420], [2.45, 1420, 3.3, 600]], 3.32);
    const hi = 960, lo = 770; await bake("rescue", [0, 1, 2, 3, 4, 5].map((n) => [n * 0.5, n % 2 ? lo : hi, n * 0.5 + 0.5, n % 2 ? lo : hi]), 3.02, { fade: 0.12 });
    await bake("raid", [[0, 150, 1.7, 470], [1.7, 470, 2.6, 470], [2.6, 470, 4.2, 170]], 4.22, { two: 1.2, dark: true, curve: (u, up) => (up ? 1 - (1 - u) ** 1.7 : u ** 1.2), fade: 0.9 });
  })().catch((e) => console.warn(e));
  // 녹음: 전체 음량 다이얼 앞에서 따로 받아 적는다
  const tape = ac.createMediaStreamDestination ? ac.createMediaStreamDestination() : null; if (tape) lim.connect(tape);
  let ready = null;
  const module = () => ready ??= (async () => { const u = URL.createObjectURL(new Blob([DECK], { type: "text/javascript" })); await ac.audioWorklet.addModule(u); URL.revokeObjectURL(u); })();
  function deck() {
    const n = new AudioWorkletNode(ac, "deck", { numberOfInputs: 0, outputChannelCount: [2] });
    const eq = dials(), vol = gain(1), an = ac.createAnalyser(), xf = gain(1);
    an.fftSize = 512; chain(n, ...eq.nodes, vol, an, xf, songs); xf.connect(echoIn);
    const D = { song: null, dur: 0, p: 0, v: 0, t: 0, on: false, rate: 1, bpm: 0, b0: 0, tok: 0, loop: null, mr: false, wave: null, ov: null, onend: null, held: false,
      send: (m, tr) => n.port.postMessage(m, tr || []),
      now: () => (ac.state === "running" ? Math.max(0, Math.min(D.dur, D.p + D.v * Math.min(0.1, Math.max(0, ac.currentTime - D.t)))) : D.p),
      play(on, slow = 0) { D.on = on; D.send({ on, slow }); },
      seek(s) { D.p = s; D.t = ac.currentTime; D.send({ p: s * ac.sampleRate }); },
      setRate(r) { D.rate = r; D.send({ rate: r }); },
      hold(s) { D.held = s != null; D.send({ goal: s == null ? null : s * ac.sampleRate, slow: 0 }); },
      setLoop(l) { D.loop = l; D.send({ loop: l && l.map((s) => s * ac.sampleRate) }); },
      knob: eq.knob,
      vol: (v) => to(vol.gain, v * v), xf: (v) => to(xf.gain, v, 0.01), voc: (v) => D.send({ voc: v }), an,
      async load(song, url, mrUrl) {
        const tok = ++D.tok; D.loading = true; D.onloading?.();
        try {
          const buf = await ac.decodeAudioData(await (await fetch(url)).arrayBuffer()); if (tok !== D.tok) return false;
          const L = await pull(buf, 0), R = buf.numberOfChannels > 1 ? await pull(buf, 1) : L.slice(), { s, a, ref } = await work("song", [L, R, ac.sampleRate], [L.buffer, R.buffer]); if (tok !== D.tok) return false;
          Object.assign(D, { song, dur: buf.duration, p: 0, v: 0, t: ac.currentTime, on: false, rate: 1, loop: null, mr: false, ...a });
          D.send({ s, rate: 1 }, s.map((x) => x.buffer));
          if (mrUrl) (async () => { // 반주 파일: 원곡과 시작 자리를 맞춘 다음 목소리만 줄일 수 있게 한다
            const r = await fetch(mrUrl); if (!r.ok || /text\/html/.test(r.headers.get("content-type") || "")) return;
            const b = await ac.decodeAudioData(await r.arrayBuffer()); if (tok !== D.tok) return;
            const l = await pull(b, 0), q = b.numberOfChannels > 1 ? await pull(b, 1) : l.slice(), { m, fit } = await work("mr", [l, q, ref.x, ref.at, ac.sampleRate], [l.buffer, q.buffer]); if (tok !== D.tok) return;
            D.fit = fit; if (!fit.ok) return; D.send({ m, off: fit.off }, m.map((x) => x.buffer)); D.mr = true;
          })().catch(() => {});
          return true;
        } finally { if (tok === D.tok) D.loading = false; }
      } };
    n.port.onmessage = ({ data: d }) => { D.p = d.p / ac.sampleRate; D.v = d.v; D.t = d.t; if (d.end) { D.on = false; D.onend?.(); } };
    return D;
  }
  const i16 = (x) => { const y = new Int16Array(x.length); for (let i = 0; i < x.length; i++) { const v = x[i] * 32767; y[i] = v > 32767 ? 32767 : v < -32768 ? -32768 : v; } return y; };
  const refAt = (sr, n) => { const a = Math.floor(n * 0.45); return [a, a + Math.floor(sr * 1.5)]; };
  function align(ref, mr, at, sr) { // 두 파일의 앞머리 길이 차이 (±60ms)
    const S = Math.round(sr * 0.06), score = (o, step) => { let s = 0, e = 0, r = 0; for (let i = 0; i < ref.length; i += step) { const a = ref[i], b = mr[at + i + o] || 0; s += a * b; e += b * b; r += a * a; } return s / Math.sqrt(e * r + 1e-9); };
    let best = -2, off = 0; for (let o = -S; o <= S; o += 2) { const v = score(o, 11); if (v > best) { best = v; off = o; } }
    let c = off; best = -2; for (let o = c - 6; o <= c + 6; o++) { const v = score(o, 1); if (v > best) { best = v; off = o; } }
    return { off, ok: best > 0.25, c: best };
  }
  function analyse(L, R, sr) { // 세 음역의 파형(1초에 150칸)과 박자
    const hop = Math.round(sr / 150), n = Math.floor(L.length / hop), w = new Uint8Array(n * 3), a1 = 1 - Math.exp(-2 * Math.PI * 160 / sr), a2 = 1 - Math.exp(-2 * Math.PI * 2200 / sr), raw = new Float32Array(n * 3);
    let l1 = 0, l2 = 0; const mx = [1e-6, 1e-6, 1e-6];
    for (let i = 0, k = 0; i < n; i++) { let a = 0, b = 0, c = 0; for (let j = 0; j < hop; j++, k++) { const x = (L[k] + R[k]) * 0.5; l1 += (x - l1) * a1; l2 += (x - l2) * a2; const m = l2 - l1, h = x - l2; if (l1 > a) a = l1; else if (-l1 > a) a = -l1; if (m > b) b = m; else if (-m > b) b = -m; if (h > c) c = h; else if (-h > c) c = -h; } raw[i * 3] = a; raw[i * 3 + 1] = b; raw[i * 3 + 2] = c; if (a > mx[0]) mx[0] = a; if (b > mx[1]) mx[1] = b; if (c > mx[2]) mx[2] = c; }
    for (let i = 0; i < raw.length; i++) w[i] = Math.min(255, raw[i] / mx[i % 3] * 270);
    const on = new Float32Array(n); for (let i = 1; i < n; i++) on[i] = Math.max(0, raw[i * 3] / mx[0] - raw[i * 3 - 3] / mx[0]) + 0.6 * Math.max(0, raw[i * 3 + 2] / mx[2] - raw[i * 3 - 1] / mx[2]);
    let m = 0; for (const v of on) m += v; m /= n; for (let i = 0; i < n; i++) on[i] = Math.min(on[i], m * 12) - m;
    const fps = sr / hop, A = Math.floor(n * 0.15), B = Math.floor(n * 0.85), corr = (lag) => { const q = Math.floor(lag), f = lag - q; let s = 0; for (let i = A; i < B - lag - 1; i++) s += on[i] * (on[i + q] * (1 - f) + on[i + q + 1] * f); return s / (B - A - lag); };
    let bpm = 120, top = -1; for (let b = 70; b < 170; b += 0.5) { const l = 60 / b * fps, v = (corr(l) + 0.6 * corr(l * 2) + 0.4 * corr(l * 4)) * Math.exp(-0.5 * (Math.log2(b / 112) / 0.55) ** 2); if (v > top) { top = v; bpm = b; } }
    let c = bpm; top = -1; for (let b = c - 0.6; b <= c + 0.6; b += 0.02) { const v = corr(60 / b * fps * 16); if (v > top) { top = v; bpm = b; } }
    const beat = 60 / bpm * fps; let ph = 0; top = -1e9; for (let o = 0; o < beat; o += 0.5) { let s = 0; for (let x = o; x < n; x += beat) s += on[Math.round(x)] || 0; if (s > top) { top = s; ph = o; } }
    let first = 0; while (first < n && raw[first * 3] + raw[first * 3 + 1] < 0.02) first++; const b0 = (ph + Math.ceil(Math.max(0, first - ph - 2) / beat) * beat) / fps;
    return { wave: w, bpm, b0, fps };
  }
  // 곡 분석은 화면과 다른 일꾼에게 맡긴다. 노래가 나오는 동안 다음 곡을 준비해도 원판이 멈칫하지 않는다
  const jobs = { song: (L, R, sr) => { const [f, t] = refAt(sr, L.length), a = analyse(L, R, sr), ref = { x: L.slice(f, t), at: f }, s = [i16(L), i16(R)]; return { s, a, ref }; }, mr: (l, q, ref, at, sr) => { const fit = align(ref, l, at, sr); return { fit, m: fit.ok ? [i16(l), i16(q)] : [] }; } };
  let man = null, jobN = 0; const wait = new Map();
  try {
    const src = `const i16 = ${i16}, refAt = ${refAt}; ${align} ${analyse} const jobs = { song: ${jobs.song}, mr: ${jobs.mr} }; onmessage = ({ data: { n, k, v } }) => { try { const o = jobs[k](...v); postMessage({ n, o }, (o.s || o.m).map((x) => x.buffer)); } catch (e) { postMessage({ n, e: String(e) }); } };`;
    man = new Worker(URL.createObjectURL(new Blob([src], { type: "text/javascript" }))); man.onmessage = ({ data: { n, o, e } }) => { const w = wait.get(n); wait.delete(n); if (w) o ? w.ok(o) : w.no(Error(e)); };
    man.onerror = (e) => { console.warn(e.message); man = null; for (const w of wait.values()) w.no(Error("worker")); wait.clear(); };
  } catch (_) { man = null; }
  const work = (k, v, tr) => (man ? new Promise((ok, no) => { const n = ++jobN; wait.set(n, { ok, no }); man.postMessage({ n, k, v }, tr); }) : Promise.resolve().then(() => jobs[k](...v)));
  const pull = async (b, ch) => { const x = b.getChannelData(ch), y = new Float32Array(x.length), N = 1 << 19; for (let p = 0; p < x.length; p += N) { y.set(x.subarray(p, p + N), p); await new Promise((ok) => setTimeout(ok)); } return y; }; // 큰 덩어리를 조금씩 나누어 옮긴다
  // 효과음: 진짜 악기 녹음으로 만든 소리들 (재료: Virtuosity Drums, VCSL, VSCO 2 CE — 모두 CC0 공개 녹음)
  const box = {}, voice = {};
  const get = (n) => box[n] ??= fetch(`skins/dj/fx/${n}.mp3`).then((q) => { if (!q.ok) throw Error(n); return q.arrayBuffer(); }).then((q) => ac.decodeAudioData(q)).then((b) => { const d = b.getChannelData(0); let m = 0, i = 0; for (const v of d) m = Math.max(m, Math.abs(v)); while (i < d.length && Math.abs(d[i]) < m * 0.08) i++; box[n].ok = { b, at: Math.max(0, i / b.sampleRate - 0.002) }; }).catch((e) => { delete box[n]; console.warn(e); });
  const DRUM = [["d_kick1", "d_kick2"], ["d_snare1", "d_snare2"], ["d_hat1", "d_hat2"], ["d_open"], ["d_tom1"], ["d_tom2"], ["d_crash"], ["boom"]], VOL = [1.5, 1.75, 2.1, 1.9, 1.4, 1.4, 1.3, 1.5], turn = DRUM.map(() => 0);
  ["horn", "horn_long", "gong", ...DRUM.flat()].forEach(get);
  // group: 같은 묶음의 앞 소리를 끊고 새로 낸다 (닫힌 하이햇을 치면 열린 하이햇이 멎는다)
  function shot(n, v, group = n) {
    const f = box[n]?.ok; if (!f) { get(n); return false; }
    const t = ac.currentTime + 0.002, old = voice[group]; if (old) { old.g.gain.setTargetAtTime(0, t, 0.01); old.n.stop(t + 0.08); }
    const q = ac.createBufferSource(), g = gain(0); q.buffer = f.b; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.001); chain(q, g, pads); q.start(t, f.at); voice[group] = { n: q, g }; q.onended = () => { if (voice[group]?.n === q) voice[group] = null; }; return true;
  }
  const hit = {
    horn() { if (!shot("horn", 1.45)) return false; duck(1.45, 0.45); return true; },
    boom() { if (!shot("boom", 1.5)) return false; duck(0.7); return true; },
    hornLong() { if (!shot("horn_long", 1.45, "horn")) return false; duck(2.1, 0.45); return true; },
    gong() { if (!shot("gong", 1.3)) return false; duck(1.6, 0.6); return true; },
    drum(j) { const k = DRUM[j]; if (j === 7) return hit.boom(); return shot(k[turn[j]++ % k.length], VOL[j], j === 2 || j === 3 ? "hat" : "drum" + j); }, // 같은 북을 이어 쳐도 두 녹음을 번갈아 써서 기계 같지 않다
    siren(k = "police") { const t = ac.currentTime + 0.005; if (!wails[k]) return false; duck(k === "raid" ? 3.8 : 2.9); if (crying) { crying.g.gain.setTargetAtTime(0, t, 0.02); crying.n.stop(t + 0.15); } const n = ac.createBufferSource(), g = gain(1.35); n.buffer = wails[k]; chain(n, g, pads); n.start(t); crying = { n, g }; n.onended = () => { if (crying?.n === n) crying = null; }; },
  };
  // 내 목소리: 앞의 빈 곳을 자르고 크기를 고르게 맞춘 뒤 단추에 넣는다
  let mineNow = null; async function clip(bytes) { const b = await ac.decodeAudioData(bytes), d = b.getChannelData(0); let m = 0; for (const v of d) m = Math.max(m, Math.abs(v)); if (m < 0.012) return null; let a = 0, e = d.length - 1; while (a < e && Math.abs(d[a]) < m * 0.09) a++; while (e > a && Math.abs(d[e]) < m * 0.05) e--; return { b, at: Math.max(0, a / b.sampleRate - 0.02), len: (e - a) / b.sampleRate + 0.15, v: 0.95 / m }; }
  function say(q) { const t = ac.currentTime + 0.005; if (mineNow) { mineNow.g.gain.setTargetAtTime(0, t, 0.01); mineNow.n.stop(t + 0.08); } const n = ac.createBufferSource(), g = gain(q.v); n.buffer = q.b; chain(n, g, pads); n.start(t, q.at, q.len); g.gain.setValueAtTime(q.v, t + Math.max(0, q.len - 0.06)); g.gain.linearRampToValueAtTime(0, t + q.len); mineNow = { n, g }; n.onended = () => { if (mineNow?.n === n) mineNow = null; }; duck(q.len, 0.45); }
  return { ac, knob: all.knob, tape, module, deck, hit, fx, clip, say, quiet: (v) => to(hush.gain, v ? 0 : 1, 0.03), ana, to, pads: (v) => to(pads.gain, v * v), echo(on, sec) { if (sec) to(delay.delayTime, Math.min(1.8, sec), 0.05); to(echoIn.gain, on ? 0.75 : 0, 0.02); }, master: (v) => to(master.gain, v) };
}
