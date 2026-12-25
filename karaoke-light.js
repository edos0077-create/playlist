// 노래방 싸이키 조명. 방(뒷벽·옆벽·천장·테이블)을 상자로 놓고, 천장에 달린 조명마다 빛이 어디에 맺히는지 픽셀마다 셈한다.
// 맺힌 빛에는 방 사진의 밝기를 곱해서 술잔·소파·벽 무늬가 그 색으로 드러난다. 공기 중의 빛줄기는 따로 더한다.
window.krkLights = (canvas) => {
  "use strict";
  const BEAMS = 16, VS = "attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}";
  const FS = `precision highp float; varying vec2 v; uniform sampler2D img; uniform vec4 geo, tv; uniform float asp, D, tvk, tick, spin, spin2, twinkle, flash; uniform vec3 flashC, mirC; uniform float L[6];
uniform vec4 seg[${BEAMS}]; uniform vec4 col[${BEAMS}]; uniform vec3 org[${BEAMS}], dir[${BEAMS}]; uniform float wide[${BEAMS}];
float down(float a,float b,float x){ return 1.-smoothstep(b,a,x); }
float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
vec3 pal(float k){ k=mod(k,6.); return k<1.?vec3(1.,.02,.05):k<2.?vec3(.02,1.,.12):k<3.?vec3(.04,.16,1.):k<4.?vec3(1.,.03,.8):k<5.?vec3(1.,.5,.0):vec3(.0,.8,1.); }
// 렌즈 공: 구멍마다 색이 다른 빛이 원뿔로 퍼져 나간다
vec3 ball(vec3 d){ float th=acos(clamp(-d.y,-1.,1.)), k=floor(th/.3), n=max(3.,floor(6.2832*sin((k+.5)*.3)/.36)), a=fract((atan(d.z,d.x)+spin*(mod(k,2.)<1.?1.:-.8))/6.2832)*n, c=floor(a);
  vec2 q=vec2((fract(a)-.5)*1.1,fract(th/.3)-.5); float r=length(q), bank=mod(c+k+tick,3.)<.5?.12:1.; return pal(c+k*2.)*bank*(down(.36,.24,r)*.8+down(.2,.0,r)*.7+down(.62,.2,r)*.12); }
// 거울 공: 작은 거울 조각마다 네모난 빛
float mirror(vec3 d){ float th=acos(clamp(d.y,-1.,1.)), k=floor(th/.082), n=max(3.,floor(6.2832*sin((k+.5)*.082)/.09)), a=fract((atan(d.z,d.x)+spin2)/6.2832)*n, c=floor(a), r=h1(vec2(c,k)*.137+.31);
  if(r<.42) return 0.; vec2 q=abs(vec2(fract(a)-.5,fract(th/.082)-.5)+(vec2(h1(vec2(c,k)+3.1),h1(vec2(k,c)+7.7))-.5)*.3); float e=max(q.x,q.y*1.15);
  return down(.34,.2,e)*(.35+1.1*r*r)*(.75+.25*sin(twinkle*3.+r*40.)); }
void main(){
  vec3 r=vec3((v.x-.5)*asp,geo.x-v.y,1.); float s=D, side=0.; float sx=geo.y/max(abs(r.x),1e-4), sy=(r.y>0.?geo.z:geo.w)/max(abs(r.y),1e-4);
  vec3 N=vec3(0,0,-1); if(sx<s){s=sx;N=vec3(-sign(r.x),0,0);} if(sy<s){s=sy;N=vec3(0,-sign(r.y),0);} vec3 P=r*s;
  vec3 im=texture2D(img,v).rgb; float m=max(im.r,max(im.g,im.b)), alb=.13+1.25*pow(m,.85); vec3 tint=mix(vec3(1.),im/(m+.05),.22);
  vec2 t0=(v-tv.xy)/tv.zw, te=smoothstep(vec2(0.),vec2(.012),t0)*(1.-smoothstep(vec2(.988),vec2(1.),t0)); float inTV=te.x*te.y, surf=mix(1.,tvk*.62,inTV), air=mix(1.,tvk,inTV);
  float fog=.55+.9*ns(v*vec2(asp,1.)*5.+vec2(twinkle*.11,-twinkle*.07))*ns(v*vec2(asp,1.)*11.-vec2(twinkle*.17,0.)); vec3 lit=vec3(0.), haze=vec3(0.), spot=vec3(0.);
  if(L[0]>.003){ vec3 o=vec3(0.,geo.z-.06,D*.5), q=P-o; float l=length(q); vec3 d=q/l; spot+=ball(d)*L[0]*13.*(.35+.65*max(0.,dot(-d,N)))/(.5+.42*l*l); haze+=ball(normalize(vec3(r.x*D*.8,-abs(P.y-o.y)-.3,.6)))*L[0]*.035*fog; }
  if(L[1]>.003){ vec3 o=vec3(0.,geo.z-.2,D*.56), q=P-o; float l=length(q); vec3 d=q/l; lit+=mirC*mirror(d)*L[1]*3.4*(.4+.6*max(0.,dot(-d,N)))/(.6+.3*l*l); }
  if(L[2]>.003){ vec3 q=P-vec3(0.,geo.z,D*.35), d=normalize(q); vec2 g=d.xy/(.35+abs(d.z))*13.+vec2(spin*.9,sin(spin*.7)*1.5), c=floor(g); float e=h1(c*.173+.7); vec2 f=fract(g)-.5-(vec2(h1(c+1.3),h1(c+5.1))-.5)*.6; float dt=down(.1,.02,length(f))*step(.45,e); lit+=(e>.72?vec3(1.,.05,.08):vec3(.08,1.,.15))*dt*L[2]*2.4*(.6+.4*sin(twinkle*4.+e*30.)); }
  for(int i=0;i<${BEAMS};i++){ vec4 c=col[i]; if(c.a<.003) continue; vec2 a=seg[i].xy*vec2(asp,1.), b=seg[i].zw*vec2(asp,1.), x=v*vec2(asp,1.)-a, ab=b-a; float h=clamp(dot(x,ab)/dot(ab,ab),0.,1.), dist=length(x-ab*h), w=wide[i];
    if(w>.0){ float ww=mix(.006,.012+w*.62,h); haze+=c.rgb*c.a*exp(-dist*dist/(ww*ww))*(1.-.6*h)*.95*fog; float g=dot(normalize(P-org[i]),dir[i]), ed=cos(w); lit+=c.rgb*c.a*(smoothstep(ed-.012,ed+.006,g)*2.1+smoothstep(ed-.16,ed,g)*.16); }
    else { haze+=c.rgb*c.a*(exp(-dist*dist/(.0000052))*1.15+exp(-dist*dist/(.00012))*.2)*(.5+.75*fog)*(1.-.3*h); }
    haze+=(c.rgb*.6+.4)*c.a*(w>0.?.0011:.0005)/(dot(x,x)+.0007)*.7; }
  if(L[5]>.003){ float w=pow(m,1.5); lit+=(vec3(.28,.04,1.)*.62+vec3(.3,.75,1.)*w*.8)*L[5]; vec2 g=(N.z<0.?P.xy:N.x!=0.?P.zy:P.xz)*7., c=floor(g), f=fract(g)-.5-(vec2(h1(c+2.),h1(c+9.))-.5)*.7; float e=h1(c*.31+4.); if(P.y>-geo.w*.55) haze+=(e>.8?vec3(1.,.35,.9):e>.6?vec3(.3,1.,.75):vec3(.55,.75,1.))*step(.5,e)*down(.13*e+.001,.0,length(f))*L[5]*surf*(.6+.4*sin(twinkle*1.7+e*50.)); }
  if(flash>.003){ vec3 q=P-vec3(0.,geo.z,D*.45); lit+=flashC*flash*3.4*(.4+.6*max(0.,dot(normalize(-q),N)))/(.6+.35*dot(q,q)); }
  vec3 o=(lit*surf+spot*mix(1.,min(1.,tvk*1.7),inTV))*alb*tint+haze*air; float mx=max(o.r,max(o.g,o.b)); o*=(1.-exp(-mx*1.25))/max(mx,1e-3); // 가장 센 색을 기준으로 눌러서, 빛이 세도 하얗게 뜨지 않고 제 색이 남는다
  gl_FragColor=vec4(o+(h1(v*917.+twinkle)-.5)*.012,1.);
}`;
  // 윈도우 PC 에서는 이 조명 때문에 브라우저의 그래픽 기능이 통째로 멈춰 화면이 하얗게 된 적이 있어서 늘 가벼운 그림(flatDraw)으로 그린다.
  // 다른 기기도 도중에 멈춘 적이 있으면 한 달 동안 처음부터 가벼운 그림(flatDraw)으로 그린다. 다시 켜면 또 멈추고, 멈춘 캔버스는 하얗게 떠서 방을 가린다
  const LOST = "krk-gl-lost", weak = /Windows/.test(navigator.userAgent) || (() => { try { return Date.now() - (+localStorage.getItem(LOST) || 0) < 30 * 864e5; } catch (_) { return false; } })();
  let view = canvas, g2 = null, room = null;
  const gl = weak ? null : canvas.getContext("webgl", { alpha: false, antialias: false, powerPreference: "low-power" }) || null; let U = null, tex = null, src = "", geo = null, box = null, dead = !gl, asp = 1, D = 3, W = 0, H = 0, scale = 1;
  let last = 0, spin = 0, spin2 = 0, clear = true, half = false, slow = 0, frames = 0; const now = [0, 0, 0, 0, 0, 0];
  function build() {
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(o)); return o; };
    const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const a = gl.getAttribLocation(pr, "p"); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    U = {}; for (const n of ["geo", "tv", "asp", "D", "tvk", "tick", "spin", "spin2", "twinkle", "flash", "flashC", "mirC", "L", "seg", "col", "org", "dir", "wide"]) U[n] = gl.getUniformLocation(pr, n);
    tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array([40, 30, 60]));
    for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    if (src) photo(src);
  }
  function photo(s) { const im = new Image(); im.onload = () => { if (src !== s || dead || gl.isContextLost()) return; const c = document.createElement("canvas"); c.height = 768; c.width = Math.round(768 * im.width / im.height); c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, c); }; im.src = s; }
  if (gl) { try { build(); } catch (e) { console.warn("조명:", e.message); dead = true; } canvas.addEventListener("webglcontextlost", () => { dead = true; U = null; try { localStorage.setItem(LOST, Date.now()); } catch (_) {} swap(); }); }
  if (dead) swap();
  // ── 그래픽 기능 없이 그리기: 같은 방, 같은 빛을 보통 그림판으로 그린다 ──
  function swap() { // 멈춘 캔버스는 다시 쓸 수 없으니 새것으로 바꿔 끼운다
    const c = canvas.cloneNode(false); c.style.display = "none"; (canvas.parentNode ? canvas : view).replaceWith(c); view = c; g2 = c.getContext("2d"); clear = true; if (geo) { size(); if (src) flatPhoto(src); }
  }
  function flatPhoto(s) { // 방 사진의 밝기: 빛에 곱해서 술잔·소파·벽 무늬가 드러나게 한다
    const im = new Image(); im.onload = () => {
      if (src !== s) return; const c = document.createElement("canvas"); c.width = 640; c.height = Math.round(640 * im.height / im.width); const g = c.getContext("2d"); g.drawImage(im, 0, 0, c.width, c.height); const q = g.getImageData(0, 0, c.width, c.height), d = q.data;
      for (let i = 0; i < d.length; i += 4) { const m = Math.max(d[i], d[i + 1], d[i + 2]) / 255, a = (0.13 + 1.25 * Math.pow(m, 0.85)) * 1.7; for (let k = 0; k < 3; k++) d[i + k] = 255 * a * (0.78 + 0.22 * d[i + k] / 255 / (m + 0.05)); } g.putImageData(q, 0, 0); room = c;
    }; im.src = s;
  }
  const sprites = new Map(), RGB = (c) => c.map((x) => Math.round(Math.min(1, x) * 255)).join(",");
  function sprite(c, soft) { const k = c + soft; let o = sprites.get(k); if (o) return o; o = document.createElement("canvas"); o.width = o.height = 64; const g = o.getContext("2d"), z = g.createRadialGradient(32, 32, 0, 32, 32, 32); (soft ? [[0, 1], [0.2, 0.5], [0.5, 0.14], [1, 0]] : [[0, 1], [0.5, 0.9], [0.72, 0.62], [0.82, 0.12], [1, 0]]).forEach(([a, b]) => z.addColorStop(a, `rgba(${c},${b})`)); g.fillStyle = z; g.fillRect(0, 0, 64, 64); sprites.set(k, o); return o; }
  const seen = (p) => [0.5 + p[0] / p[2] / asp, geo[0] - p[1] / p[2]];
  function mark(o, d, r, a, paint) { // 방향 d 로 나간 원뿔(반지름 r)이 벽에 맺힌 자리에 paint 를 -1~1 크기로 그린다
    const p = hit3(o, d); if (p[2] < 0.72 || a < 0.01) return; const n = Math.hypot(d[0], d[2]) || 1e-3, u = [-d[2] / n, 0, d[0] / n], v = [-d[1] * d[0] / n, n, -d[1] * d[2] / n], at = (e, k) => seen(hit3(o, d.map((x, i) => x + e[i] * r * k))), [x, y] = seen(p), W2 = view.width, H2 = view.height, M = 0.16 * W2;
    const ax = (e) => { const [x1, y1] = at(e, 0.5), [x2, y2] = at(e, -0.5); let X = (x1 - x2) * W2, Y = (y1 - y2) * H2; const l = Math.hypot(X, Y); if (l > M) { X *= M / l; Y *= M / l; } return [X, Y]; }, [a1, b1] = ax(u), [a2, b2] = ax(v); g2.setTransform(a1, b1, a2, b2, x * W2, y * H2); g2.globalAlpha = Math.min(1, a); paint(g2);
  }
  const BALL = ["255,5,13", "5,255,31", "10,41,255", "255,8,204", "255,128,0", "0,204,255"];
  function flatDraw(t, beat, flash, flashC, mirC, tvk) {
    const g = g2, w = view.width, h = view.height, yc = geo[2]; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; g.fillStyle = "#000"; g.fillRect(0, 0, w, h);
    if (lv[5] > 0.003) { g.globalAlpha = lv[5]; g.fillStyle = "rgb(70,24,235)"; g.fillRect(0, 0, w, h); } if (flash > 0.003) { g.globalCompositeOperation = "lighter"; g.globalAlpha = flash; g.fillStyle = `rgb(${RGB(flashC)})`; g.fillRect(0, 0, w, h); }
    g.globalCompositeOperation = "lighter";
    if (lv[0] > 0.003) for (let k = 0; k < 8; k++) { const th = (k + 0.5) * 0.3, n = Math.max(3, Math.floor(6.2832 * Math.sin(th) / 0.36)); for (let c = 0; c < n; c++) { const f = ((c + 0.5) / n) * 6.2832 - spin * (k % 2 ? -0.8 : 1), im = sprite(BALL[(c + k * 2) % 6], 0); mark([0, yc - 0.06, D * 0.5], [Math.sin(th) * Math.cos(f), -Math.cos(th), Math.sin(th) * Math.sin(f)], 0.14, ((c + k + beat.n) % 3 ? 1.3 : 0.15) * lv[0], (q) => q.drawImage(im, -1, -1, 2, 2)); } }
    if (lv[1] > 0.003) { g.fillStyle = `rgb(${RGB(mirC)})`; for (let k = 3; k < 27; k++) { const th = (k + 0.5) * 0.105, n = Math.max(3, Math.floor(6.2832 * Math.sin(th) / 0.115)); for (let c = 0; c < n; c++) { const e = ((Math.sin(c * 12.9898 + k * 78.233) * 43758.5453) % 1 + 1) % 1; if (e < 0.42) continue; const f = ((c + 0.3 + e * 0.4) / n) * 6.2832 - spin2; mark([0, yc - 0.2, D * 0.56], [Math.sin(th) * Math.cos(f), Math.cos(th), Math.sin(th) * Math.sin(f)], 0.03, lv[1] * (0.35 + 0.65 * e * e) * (0.75 + 0.25 * Math.sin(t * 3 + e * 40)), (q) => q.fillRect(-1, -0.85, 2, 1.7)); } } }
    if (lv[2] > 0.003) for (let i = 0; i < 46; i++) { const a = i * 2.39996 + spin * 0.35, z = 0.25 + (i * 0.618) % 1 * 0.9, c = sprite(i % 4 ? "20,255,40" : "255,14,22", 0); mark([0, yc, D * 0.35], [Math.sin(a) * z, -0.55 + 0.5 * Math.cos(a * 1.3), 0.75], 0.02, lv[2] * (0.6 + 0.4 * Math.sin(t * 4 + i * 7)), (q) => q.drawImage(c, -1, -1, 2, 2)); }
    for (let i = 0; i < 6; i++) if (col[i * 4 + 3] > 0.003 && wide[i] > 0) { const c = sprite(RGB([...col.subarray(i * 4, i * 4 + 3)]), 0); mark([...org.subarray(i * 3, i * 3 + 3)], [...dir.subarray(i * 3, i * 3 + 3)], 0.17, col[i * 4 + 3] * 1.3, (q) => q.drawImage(c, -1, -1, 2, 2)); }
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; if (room) { g.globalCompositeOperation = "multiply"; g.drawImage(room, 0, 0, w, h); } g.globalCompositeOperation = "lighter";
    for (let i = 0; i < BEAMS; i++) { // 공기 중의 빛줄기
      const a = Math.min(1.2, col[i * 4 + 3]); if (a < 0.003) continue; const c = RGB([...col.subarray(i * 4, i * 4 + 3)]), x = seg[i * 4] * w, y = seg[i * 4 + 1] * h, X = seg[i * 4 + 2] * w, Y = seg[i * 4 + 3] * h, l = Math.hypot(X - x, Y - y) || 1, nx = -(Y - y) / l, ny = (X - x) / l;
      if (wide[i] > 0) { const z = g.createLinearGradient(x, y, X, Y); z.addColorStop(0, `rgba(${c},${Math.min(0.6, a * 0.5)})`); z.addColorStop(1, `rgba(${c},${a * 0.08})`); g.fillStyle = z; for (const m of [1, 0.6]) { const k = h * (0.012 + wide[i] * 0.62) * m; g.beginPath(); g.moveTo(x + nx * h * 0.005, y + ny * h * 0.005); g.lineTo(X + nx * k, Y + ny * k); g.lineTo(X - nx * k, Y - ny * k); g.lineTo(x - nx * h * 0.005, y - ny * h * 0.005); g.fill(); } }
      else for (const [k, b] of [[0.016, 0.14], [0.0045, 0.75]]) { g.strokeStyle = `rgba(${c},${Math.min(1, a * b)})`; g.lineWidth = Math.max(1, h * k); g.beginPath(); g.moveTo(x, y); g.lineTo(X, Y); g.stroke(); }
      const r = h * 0.07; g.globalAlpha = Math.min(1, a * 0.8); g.drawImage(sprite(c, 1), x - r, y - r, r * 2, r * 2); g.globalAlpha = 1;
    }
    if (lv[5] > 0.003) for (let i = 0; i < 90; i++) { g.globalAlpha = lv[5] * (0.45 + 0.4 * Math.sin(t * 1.7 + i * 9)); g.fillStyle = ["#ff5ae6", "#4dffbf", "#8cbfff"][i % 3]; const r = Math.max(1, h * 0.003 * (1 + i % 3 * 0.5)); g.fillRect((i * 0.61803 % 1) * w, (i * 0.7548 % 1) * h * 0.8, r, r); }
    g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; g.fillStyle = `rgba(0,0,0,${1 - Math.min(1, tvk * 1.4)})`; g.fillRect(box.x * w, box.y * h, box.w * w, box.h * h);
  }
  function size() {
    if (g2) { const k = Math.min(1, 640 / Math.max(W, H)); view.width = Math.max(2, Math.round(W * k)); view.height = Math.max(2, Math.round(H * k)); return; }
     const k = Math.min(devicePixelRatio || 1, 1.5, 820 / Math.max(W, H * 0.8)) * scale; canvas.width = Math.max(2, Math.round(W * k)); canvas.height = Math.max(2, Math.round(H * k)); if (gl) gl.viewport(0, 0, canvas.width, canvas.height); }
  // 방의 크기: 그림에서 뒷벽이 차지하는 자리로 정한다 [눈높이, 옆벽까지, 천장까지, 테이블까지]
  function layout(w, h, wideRoom, tvBox, pic) {
    W = w; H = h; asp = w / h; box = tvBox; const cy = wideRoom ? 0.33 : 0.35, [hw, top, bot] = wideRoom ? [0.365 * asp, 0.02, 0.71] : [0.54 * asp, 0.045, 0.755]; geo = [cy, hw * D, (cy - top) * D, (bot - cy) * D];
    if (pic !== src) { src = pic; room = null; if (g2) flatPhoto(pic); else photo(pic); } size();
  }
  const seg = new Float32Array(BEAMS * 4), col = new Float32Array(BEAMS * 4), org = new Float32Array(BEAMS * 3), dir = new Float32Array(BEAMS * 3), wide = new Float32Array(BEAMS), lv = new Float32Array(6);
  const PAL = [[1, 0.08, 0.2], [0.15, 0.35, 1], [0.1, 1, 0.35], [1, 0.12, 0.85], [1, 0.6, 0.08], [0.1, 0.85, 1], [0.95, 0.9, 1]];
  function hit3(o, d) { // 빛이 방의 벽에 닿는 곳
    const [, X, Yc, Yt] = geo; let s = 9; if (d[2] > 1e-3) s = Math.min(s, (D - o[2]) / d[2]); if (d[2] < -1e-3) s = Math.min(s, (0.7 - o[2]) / d[2]);
    if (Math.abs(d[0]) > 1e-3) s = Math.min(s, ((d[0] > 0 ? X : -X) - o[0]) / d[0]); if (Math.abs(d[1]) > 1e-3) s = Math.min(s, ((d[1] > 0 ? Yc : -Yt) - o[1]) / d[1]);
    return o.map((x, k) => x + d[k] * Math.max(s, 0.05));
  }
  function beam(i, o, d, c, a, w) {
    const n = Math.hypot(...d); d = d.map((x) => x / n); const a0 = seen(o); let b0 = seen(hit3(o, d));
    if (!w) { const X = (b0[0] - a0[0]) * asp, Y = b0[1] - a0[1], l = Math.hypot(X, Y) || 1; b0 = [a0[0] + X / l * 4 / asp, a0[1] + Y / l * 4]; } // 레이저는 화면 밖(리모컨)까지 곧게 이어진다
    seg.set([...a0, ...b0], i * 4); col.set([...c, a], i * 4); org.set(o, i * 3); dir.set(d, i * 3); wide[i] = w;
  }
  // on: [회전, 미러볼, 레이저, 무대, 번쩍, 야광] 0~1, beat: { n: 몇 번째 박, p: 박 안의 자리 0~1 }, power: 흔드는 세기 0~1, flash: 0~1
  function draw(t, on, beat, power, hit, flash, tvk, calm) {
    if (half && t - last < 0.03) return true;
    const dt = Math.min(0.1, Math.max(0, t - last)); last = t; let any = flash > 0.003; for (let i = 0; i < 6; i++) { now[i] += (on[i] - now[i]) * Math.min(1, dt * 5); if (on[i] === 0 && now[i] < 0.004) now[i] = 0; if (now[i] > 0.003) any = true; lv[i] = now[i]; }
    if ((!U && !g2) || !geo) return false;
    if (!any) { if (!clear) { clear = true; view.style.display = "none"; } return true; } if (clear) { clear = false; view.style.display = "block"; }
    // 느린 기기에서는 그림을 작게 그린다. 가벼운 그림은 이미 작으므로 대신 초당 30장까지만 그린다 (큰 화면에서 무거운 것은 화면에 겹치는 일이다)
    if (dt > 0.03) slow++; if (++frames >= 60) { if (api.auto && slow > 32) { if (g2) half = true; else if (scale > 0.45) { scale *= 0.75; size(); } } frames = slow = 0; }
    const go = (calm ? 0.35 : 1) * (1 + power * 2.6), kick = Math.exp(-beat.p * 4.5), bar = Math.floor(beat.n / 4), [, X, Yc] = geo; spin += dt * go * (0.42 + 0.16 * hit); spin2 += dt * go * 0.2;
    const many = 1 / Math.sqrt(Math.max(1, now.reduce((x, y) => x + y, 0) * 0.75)); for (let i = 0; i < 6; i++) lv[i] *= many; // 여러 개를 켜도 하얗게 뜨지 않게
    lv[0] *= 0.72 + 0.4 * kick + power * 0.3; col.fill(0);
    if (now[3] > 0.003) for (let i = 0; i < 6; i++) { // 무대 조명: 여섯 대가 네 박마다 다른 움직임으로 훑는다
      const s = i % 2 ? 1 : -1, k = i >> 1, o = [s * X * [0.86, 0.5, 0.16][k], Yc - 0.04, D * [0.93, 0.8, 0.7][k]], w = t * go * 0.8 + k * 0.9, mode = Math.floor(bar / 2) % 4, sweep = mode === 0 ? Math.sin(w) : mode === 1 ? s * Math.sin(w * 1.3) : mode === 2 ? Math.sin(w * 0.7 + i) : s * (0.5 + 0.5 * Math.cos(w * 1.6));
      const chase = mode === 3 ? (beat.n % 3 === k ? 1.25 : 0.25) : 0.75 + 0.45 * kick; beam(i, o, [-s * 0.35 + sweep * 0.95, -1, -0.35 + 0.55 * Math.cos(w * 0.83 + i)], PAL[(bar + k + (mode === 2 ? i : 0)) % 7], now[3] * chase * many, 0.13);
    }
    if (now[2] > 0.003) for (let i = 0; i < 10; i++) { // 레이저: 양쪽 위에서 다섯 가닥씩 부채처럼 펴졌다 모인다
      const s = i % 2 ? 1 : -1, k = (i >> 1) - 2, open = 0.1 + 0.16 * (0.5 + 0.5 * Math.sin(t * go * 0.9)) + kick * 0.04, a = 0.75 + 0.42 * Math.sin(t * go * 0.55 + (s > 0 ? 1.4 : 0)) + k * open; beam(6 + i, [s * X * 0.93, Yc - 0.05, D * 0.95], [-s * Math.cos(a), -Math.sin(a), -0.28 + 0.2 * Math.sin(t * 0.4 + s)], bar % 4 === 3 ? [1, 0.06, 0.1] : bar % 4 === 1 && s > 0 ? [0.15, 0.4, 1] : [0.08, 1, 0.2], now[2] * (0.75 + 0.5 * kick) * many, 0);
    }
    const c = PAL[(bar >> 1) % 7], flashC = beat.n % 4 === 2 ? [0.75, 0.8, 1] : [1, 0.93, 0.98], mirC = mir = [0.55 + c[0] * 0.55, 0.55 + c[1] * 0.55, 0.6 + c[2] * 0.55]; if (g2) { flatDraw(t, beat, flash, flashC, mirC, tvk); return true; }
    gl.uniform4fv(U.geo, geo); gl.uniform4f(U.tv, box.x, box.y, box.w, box.h); gl.uniform1f(U.asp, asp); gl.uniform1f(U.D, D); gl.uniform1f(U.tvk, tvk); gl.uniform1f(U.tick, beat.n % 3); gl.uniform1f(U.spin, spin % 6283.185); gl.uniform1f(U.spin2, spin2 % 6.283185); gl.uniform1f(U.twinkle, t % 1000);
    gl.uniform1f(U.flash, flash); gl.uniform3f(U.flashC, ...flashC); gl.uniform3f(U.mirC, ...mirC); gl.uniform1fv(U.L, lv);
    gl.uniform4fv(U.seg, seg); gl.uniform4fv(U.col, col); gl.uniform3fv(U.org, org); gl.uniform3fv(U.dir, dir); gl.uniform1fv(U.wide, wide); gl.drawArrays(gl.TRIANGLES, 0, 3); return true;
  }
  // ── 화면 밖으로 이어지는 빛 ── 방 화면과 같은 방, 같은 순간의 레이저와 미러볼을 리모컨 쪽에 이어 그린다.
  // at(x, y): 방 화면을 0~1 로 본 자리를 그림판의 자리로 바꾼다. side: 리모컨이 옆에 있는지 (PC)
  const fr = (x) => x - Math.floor(x), h1 = (x, y) => { x = fr(x * 123.34); y = fr(y * 456.21); const d = x * (x + 45.32) + y * (y + 45.32); return fr((x + d) * (y + d)); };
  let mir = [1, 1, 1]; const P = [0, 0];
  function out(oy, oz, th, ph) { // 미러볼에서 나간 빛이 벽·바닥에 닿아 보이는 자리. 바닥과 옆벽은 화면 밖까지 이어져 있다고 본다
    const st = Math.sin(th), dx = st * Math.cos(ph), dy = Math.cos(th), dz = st * Math.sin(ph), [, X, Yc, Yt] = geo; let q = dz > 1e-3 ? (D - oz) / dz : 99; if (Math.abs(dx) > 1e-3) q = Math.min(q, X / Math.abs(dx)); if (Math.abs(dy) > 1e-3) q = Math.min(q, ((dy > 0 ? Yc : -Yt) - oy) / dy);
    const z = oz + dz * q; if (z < 0.35) return false; P[0] = 0.5 + dx * q / z / asp; P[1] = geo[0] - (oy + dy * q) / z; return true;
  }
  function spread(g, w, h, t, at, side) {
    if (!geo || clear) return; g.globalCompositeOperation = "lighter"; g.lineCap = "butt";
    if (lv[1] > 0.003) {
      const oy = geo[2] - 0.2, oz = D * 0.56, S = g2 ? 0.105 : 0.082, N = g2 ? 0.115 : 0.09, col1 = RGB(mir), m = w * 0.05; g.fillStyle = `rgb(${col1})`;
      for (let k = 0; k * S < 3.1; k++) { const n = Math.max(3, Math.floor(6.2832 * Math.sin((k + 0.5) * S) / N)); for (let c = 0; c < n; c++) {
        const e = h1(c * 0.137 + 0.31, k * 0.137 + 0.31); if (e < 0.42) continue; const th = (k + 0.5 - (h1(k + 7.7, c + 7.7) - 0.5) * 0.3) * S, ph = ((c + 0.5 - (h1(c + 3.1, k + 3.1) - 0.5) * 0.3) / n) * 6.2832 - spin2;
        if (!out(oy, oz, th, ph)) continue; const [x, y] = at(P[0], P[1]); if (x < -m || y < -m || x > w + m || y > h + m) continue;
        const a = 0.27 * S, b = 0.27 * 6.2832 / n, q = []; for (const [u, v] of [[-a, -b], [-a, b], [a, b], [a, -b]]) { if (!out(oy, oz, th + u, ph + v)) break; q.push(at(P[0], P[1])); } if (q.length < 4) continue; const f = Math.min(1, w * 0.085 / Math.max(Math.hypot(q[0][0] - q[2][0], q[0][1] - q[2][1]), Math.hypot(q[1][0] - q[3][0], q[1][1] - q[3][1]), 1)); if (f < 1) for (const z of q) { z[0] = x + (z[0] - x) * f; z[1] = y + (z[1] - y) * f; } // 가까운 곳의 조각이 단추를 가리지 않게
        g.globalAlpha = Math.min(0.75, lv[1] * (0.26 + 0.7 * e * e) * (0.75 + 0.25 * Math.sin(t * 3 + e * 40))); g.beginPath(); q.forEach((z, i) => (i ? g.lineTo(...z) : g.moveTo(...z))); g.fill();
      } }
      g.globalAlpha = 1;
    }
    for (let i = 6; i < BEAMS; i++) { const a = col[i * 4 + 3]; if (a < 0.003) continue; const c = RGB([...col.subarray(i * 4, i * 4 + 3)]), k = i * 4, go = (f) => { const [x, y] = at(f(seg[k]), seg[k + 1]), [X, Y] = at(f(seg[k + 2]), seg[k + 3]), u = Math.abs(at(0, 1)[1] - at(0, 0)[1]);
      for (const [q, o] of [[0.024, 0.16], [0.0062, 0.85]]) { g.strokeStyle = `rgba(${c},${Math.min(1, a * o)})`; g.lineWidth = Math.max(1, u * q); g.beginPath(); g.moveTo(x, y); g.lineTo(X, Y); g.stroke(); } };
      go((x) => x); if (side && i % 2) go((x) => 2 - x); } // 옆 리모컨에는 오른쪽 레이저의 짝을 거울처럼 하나 더 둔다
  }
  const api = { auto: true, draw, layout, spread, get dead() { return dead; }, get level() { return now; } };
  return api;
};
