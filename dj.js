// 바니 DJ: 플레이어 두 대와 믹서. 곡을 통째로 풀어 손끝을 따라 앞뒤로 읽는다 (스크래치·거꾸로·멈춤이 모두 같은 원리)
const DECK = `registerProcessor("deck", class extends AudioWorkletProcessor {
  constructor() { super(); this.s = null; this.m = null; this.p = 0; this.v = 0; this.on = false; this.rate = 1; this.rev = 1; this.goal = null; this.loop = null; this.slow = 0; this.voc = 1; this.vg = 1; this.n = 0; this.g = 0;
    this.port.onmessage = ({ data: d }) => {
      if (d.s) { this.s = d.s; this.m = null; this.len = d.s[0].length; this.p = 0; this.v = 0; this.on = false; this.loop = null; this.goal = null; this.rev = 1; }
      if (d.m) { this.m = d.m; this.off = d.off; }
      for (const k of ["rate", "rev", "goal", "loop", "slow", "voc"]) if (k in d) this[k] = d[k];
      if ("p" in d) { this.p = Math.max(0, Math.min(this.len || 0, d.p)); if (this.goal != null) this.goal = this.p; }
      if ("on" in d) { this.on = d.on; if (d.on && !this.slow) this.v = this.rate * this.rev; }
      this.tell();
    }; }
  tell() { this.port.postMessage({ p: this.p, v: this.v, t: currentTime, end: !!this.end }); }
  process(_, [o]) {
    const [L, R] = o, s = this.s, N = L.length; if (!s) return true;
    const max = this.len - 3, m = this.m, hand = this.goal != null, k = hand ? 0.012 : this.slow ? 1 / (this.slow * sampleRate) : 0.004;
    for (let i = 0; i < N; i++) {
      const want = hand ? (this.goal - this.p) / 900 : this.on ? this.rate * this.rev : 0;
      if (this.slow && !hand) this.v += Math.max(-k, Math.min(k, want - this.v)); else this.v += (Math.max(-9, Math.min(9, want)) - this.v) * k;
      const a = Math.abs(this.v), g = a < 0.02 ? 0 : Math.min(1, a * 3); this.g += (g - this.g) * 0.01; this.vg += (this.voc - this.vg) * 0.002;
      if (this.g > 0.0005) {
        const q = Math.floor(this.p), f = this.p - q;
        for (let c = 0; c < 2; c++) {
          const x = s[c], y0 = x[q - 1] || 0, y1 = x[q] || 0, y2 = x[q + 1] || 0, y3 = x[q + 2] || 0;
          let y = y1 + 0.5 * f * (y2 - y0 + f * (2 * y0 - 5 * y1 + 4 * y2 - y3 + f * (3 * (y1 - y2) + y3 - y0)));
          if (m && this.vg < 0.999) { const z = m[c], j = q + this.off, b = (z[j] || 0) * (1 - f) + (z[j + 1] || 0) * f; y = b + (y - b) * this.vg; }
          (c ? R : L)[i] = y / 32768 * this.g;
        }
      }
      this.p += this.v;
      if (this.loop && !hand && this.p >= this.loop[1] && this.v > 0) this.p -= this.loop[1] - this.loop[0];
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
  chain(bus, lim, master, ac.destination); master.connect(ana);
  const echoIn = gain(0), delay = ac.createDelay(2), fb = gain(0.55), wet = gain(0.6); delay.delayTime.value = 0.36; chain(echoIn, delay, filt("highpass", 260), fb, delay); delay.connect(wet).connect(bus);
  const pads = gain(0.8); pads.connect(bus); pads.connect(echoIn);
  const noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); { const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  let ready = null;
  const module = () => ready ??= (async () => { const u = URL.createObjectURL(new Blob([DECK], { type: "text/javascript" })); await ac.audioWorklet.addModule(u); URL.revokeObjectURL(u); })();
  function deck() {
    const n = new AudioWorkletNode(ac, "deck", { numberOfInputs: 0, outputChannelCount: [2] });
    const trim = gain(), lo = filt("lowshelf", 220), mid = filt("peaking", 1100, 0.6), hi = filt("highshelf", 3600), lp = filt("lowpass", 20000), hp = filt("highpass", 10), vol = gain(1), an = ac.createAnalyser(), xf = gain(1);
    an.fftSize = 512; chain(n, trim, lo, mid, hi, lp, hp, vol, an, xf, bus); xf.connect(echoIn);
    const D = { song: null, dur: 0, p: 0, v: 0, t: 0, on: false, rate: 1, bpm: 0, b0: 0, tok: 0, loop: null, mr: false, wave: null, ov: null, onend: null, held: false,
      send: (m, tr) => n.port.postMessage(m, tr || []),
      now: () => (ac.state === "running" ? Math.max(0, Math.min(D.dur, D.p + D.v * Math.min(0.1, Math.max(0, ac.currentTime - D.t)))) : D.p),
      play(on, slow = 0) { D.on = on; D.send({ on, slow }); },
      seek(s) { D.p = s; D.t = ac.currentTime; D.send({ p: s * ac.sampleRate }); },
      setRate(r) { D.rate = r; D.send({ rate: r }); },
      hold(s) { D.held = s != null; D.send({ goal: s == null ? null : s * ac.sampleRate, slow: 0 }); },
      setLoop(l) { D.loop = l; D.send({ loop: l && l.map((s) => s * ac.sampleRate) }); },
      knob(k, v) { // -1~1
        const db = v < 0 ? v * 28 : v * 7;
        if (k === "trim") to(trim.gain, v < 0 ? 1 + v * 0.95 : 1 + v * 0.7); if (k === "hi") to(hi.gain, db); if (k === "mid") to(mid.gain, db); if (k === "low") to(lo.gain, db);
        if (k === "filter") { to(lp.frequency, v < -0.04 ? 20000 * 0.012 ** -v : 20000); to(hp.frequency, v > 0.04 ? 10 * 420 ** v : 10); const q = Math.abs(v) > 0.04 ? 4 : 0.7; to(lp.Q, v < 0 ? q : 0.7); to(hp.Q, v > 0 ? q : 0.7); }
      },
      vol: (v) => to(vol.gain, v * v), xf: (v) => to(xf.gain, v, 0.01), voc: (v) => D.send({ voc: v }), an,
      async load(song, url, mrUrl) {
        const tok = ++D.tok; D.loading = true; D.onloading?.();
        try {
          const buf = await ac.decodeAudioData(await (await fetch(url)).arrayBuffer()); if (tok !== D.tok) return false;
          const L = buf.getChannelData(0), R = buf.numberOfChannels > 1 ? buf.getChannelData(1) : L, a = analyse(L, R, ac.sampleRate);
          Object.assign(D, { song, dur: buf.duration, p: 0, v: 0, t: ac.currentTime, on: false, rate: 1, loop: null, mr: false, ...a });
          const s = [i16(L), i16(R)], ref = mrUrl && L.slice(...refAt(ac.sampleRate, L.length)); D.send({ s, rate: 1 }, s.map((x) => x.buffer));
          if (mrUrl) (async () => { // 반주 파일: 원곡과 시작 자리를 맞춘 다음 목소리만 줄일 수 있게 한다
            const r = await fetch(mrUrl); if (!r.ok || /text\/html/.test(r.headers.get("content-type") || "")) return;
            const b = await ac.decodeAudioData(await r.arrayBuffer()); if (tok !== D.tok) return;
            const l = b.getChannelData(0), q = b.numberOfChannels > 1 ? b.getChannelData(1) : l, fit = align(ref, l, refAt(ac.sampleRate, L.length)[0]);
            D.fit = fit; if (!fit.ok) return; const m = [i16(l), i16(q)]; D.send({ m, off: fit.off }, m.map((x) => x.buffer)); D.mr = true;
          })().catch(() => {});
          return true;
        } finally { if (tok === D.tok) D.loading = false; }
      } };
    n.port.onmessage = ({ data: d }) => { D.p = d.p / ac.sampleRate; D.v = d.v; D.t = d.t; if (d.end) { D.on = false; D.onend?.(); } };
    return D;
  }
  const i16 = (x) => { const y = new Int16Array(x.length); for (let i = 0; i < x.length; i++) { const v = x[i] * 32767; y[i] = v > 32767 ? 32767 : v < -32768 ? -32768 : v; } return y; };
  const refAt = (sr, n) => { const a = Math.floor(n * 0.45); return [a, a + Math.floor(sr * 1.5)]; };
  function align(ref, mr, at) { // 두 파일의 앞머리 길이 차이 (±60ms)
    const S = Math.round(ac.sampleRate * 0.06), score = (o, step) => { let s = 0, e = 0, r = 0; for (let i = 0; i < ref.length; i += step) { const a = ref[i], b = mr[at + i + o] || 0; s += a * b; e += b * b; r += a * a; } return s / Math.sqrt(e * r + 1e-9); };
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
  // 효과음: 녹음 파일 없이 그 자리에서 만든다
  const env = (t, a, len, v) => { const g = gain(0); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.setValueAtTime(v, t + len * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t + len); g.connect(pads); return g; };
  const osc = (type, f, t, len, out) => { const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.connect(out); o.start(t); o.stop(t + len + 0.05); return o; };
  const puff = (f, q, t, len, v, type = "bandpass") => { const n = ac.createBufferSource(), b = filt(type, f, q), g = gain(0); n.buffer = noise; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0008, t + len); chain(n, b, g, pads); n.start(t, Math.random(), len + 0.05); };
  const hit = {
    horn(t = ac.currentTime + 0.005) { [[0, 0.13], [0.17, 0.1], [0.3, 0.75]].forEach(([d, l]) => { const g = env(t + d, 0.012, l, 0.2), b = filt("lowpass", 3400, 1.5); b.connect(g); [349, 440, 466, 587].forEach((f, i) => { const o = osc("sawtooth", f * 0.97, t + d, l, b); o.frequency.linearRampToValueAtTime(f, t + d + 0.05); if (l > 0.5) o.frequency.linearRampToValueAtTime(f * 0.93, t + d + l); o.detune.value = i * 5 - 7; }); }); },
    siren(t = ac.currentTime + 0.005) { const g = env(t, 0.03, 1.7, 0.2), o = osc("square", 620, t, 1.7, g); for (let i = 0; i < 4; i++) { o.frequency.linearRampToValueAtTime(1450, t + i * 0.42 + 0.21); o.frequency.linearRampToValueAtTime(620, t + i * 0.42 + 0.42); } },
    clap(t = ac.currentTime + 0.005) { [0, 0.011, 0.024].forEach((d) => puff(1300, 1.1, t + d, 0.03, 1.1)); puff(1500, 0.8, t + 0.034, 0.22, 0.9); },
    drum(t = ac.currentTime + 0.005) { const g = gain(1.1); g.gain.setValueAtTime(1.1, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.38); g.connect(pads); const o = osc("sine", 165, t, 0.38, g); o.frequency.exponentialRampToValueAtTime(44, t + 0.11); puff(3500, 0.7, t, 0.012, 0.5); },
  };
  return { ac, module, deck, hit, ana, to, pads: (v) => to(pads.gain, v * v), echo(on, sec) { if (sec) to(delay.delayTime, Math.min(1.8, sec), 0.05); to(echoIn.gain, on ? 0.75 : 0, 0.02); }, master: (v) => to(master.gain, v) };
}
