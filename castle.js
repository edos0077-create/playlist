// 무한성 스킨 (비밀번호가 있어야 열린다). index.html 이 필요할 때만 받는다.
// 그림은 여기에도 저장소에도 없다: 서버(functions/api 의 castle)가 비밀번호를 확인한 뒤 꾸러미 하나로 내려 준다.
//   꾸러미 = "BNY1" + 머리말 길이(uint32) + 머리말 JSON { 이름: [자리, 길이] } + webp 들 (room 성 · doorL/doorR 문 두 짝 · fig 연주자 · arm 술대/손/소매 끝을 세로로 쌓은 층. 그 아래로 줄 짚는 손과 손가락 셋이 더 있으면 노래에 맞춰 짚는다 · c0~5 꼬마들(재생 중에 가끔 빼꼼) · sw0~4 칼(칼로 베기, blade.js) · head 머리(몸은 가만히 있고 머리만 앞뒤로 움직인다). arm 이 없는 옛 꾸러미는 그림 한 장을 밀고 당긴다)
// 성: 가운데가 어두운 그림 한 장을 크기만 다르게 겹겹이 넣어 끝없이 떨어지게 한다. 층마다 도는 방향이 달라 방들이 엇갈려 돈다.
(() => {
  const VERT = "attribute vec2 a;varying vec2 v;void main(){v=a;gl_Position=vec4(a,0.,1.);}";
  const ROOM = `precision highp float;varying vec2 v;uniform sampler2D t;uniform vec2 box,tilt;uniform float A,z,turn,beat,wave,dim;
  void main(){
    vec2 p=v*box*.5;float r=length(p);
    if(wave>0.){float d=r-wave*1.1;p+=normalize(p+1e-4)*sin(d*46.)*exp(-d*d*90.)*.022*(1.-wave);}
    float f=fract(z),n0=floor(z);vec3 c=vec3(0.);
    for(int i=0;i<6;i++){
      float k=2.-float(i),s=pow(2.,f+k),id=k-n0,odd=mod(id,2.),a=(odd*2.-1.)*turn;
      vec2 q=p+tilt*.05*s;q=vec2(cos(a)*q.x-sin(a)*q.y,sin(a)*q.x+cos(a)*q.y)/s;
      vec2 u=vec2(q.x/A,-q.y);if(odd>.5)u.x=-u.x;
      vec2 e=.5-abs(u);float m=smoothstep(0.,.13,e.x)*smoothstep(0.,.1,e.y);
      if(m<=0.)continue;
      vec3 g=texture2D(t,u+.5).rgb;float l=dot(g,vec3(.3,.55,.15));
      m*=mix(smoothstep(.02,.2,l),1.,smoothstep(.1,.32,min(e.x,e.y)));
      c=mix(c,g,m);
    }
    float l=dot(c,vec3(.3,.55,.15));
    c+=c*vec3(1.1,.72,.35)*smoothstep(.34,.8,l)*beat;
    c*=mix(.3,1.,smoothstep(0.,.42,r));c+=vec3(.004,.008,.022)*(1.-smoothstep(0.,.4,r));
    gl_FragColor=vec4(c*dim,1.);
  }`;
  // 연주자: 손(술대)·머리카락·가슴을 조금씩 밀고 당기고, 줄을 뜯으면 줄이 빛난다
  const FIG = `precision highp float;varying vec2 v;uniform sampler2D t,lvl;uniform float T,hand,ring,calm,lz,bar;uniform vec2 m1,m2,p1,p2;uniform vec3 c0,c1,c2,c3,c4;
  #define CELLS 26.
 
#ifdef ARM
  uniform sampler2D t2;uniform vec2 mv,rot;
  vec2 spin(vec2 p,vec2 o,float a){p-=o;float c=cos(a),s=sin(a);return o+vec2(c*p.x+s*p.y,c*p.y-s*p.x);}
  vec4 lay(vec2 p,float n){vec2 q=(p-vec2(180.,730.))/vec2(400.,260.);if(q.x<.003||q.x>.997||q.y<.005||q.y>.995)return vec4(0.);return texture2D(t2,vec2(q.x,(q.y+n)/TILES));}
  vec2 toHand(vec2 p){return spin(p-mv,vec2(300.,797.),rot.x);}
  vec2 toPick(vec2 q){return spin(q,vec2(434.,854.),rot.y);}
  #ifdef GRIP
  uniform vec2 g1,g2;
  #endif
  #ifdef HEAD
  uniform sampler2D t3;
  // 머리만 앞뒤로: 숙이면 정수리가 다가와 커지고 얼굴은 아래로 짧아진다. 젖히면 반대. 등 뒤의 긴 머리는 아래로 갈수록 덜 움직인다
  vec4 face(vec2 p,float n){
    float back=smoothstep(105.,135.,abs(p.x-447.)),k=1.-back*smoothstep(330.,520.,p.y),up=clamp((400.-p.y)/390.,0.,1.);
    vec2 d=vec2((p.x-447.)*(.012+.05*up),11.+9.*up),f=(p-vec2(447.,315.))/vec2(105.,85.);d.y+=6.*exp(-dot(f,f));
    vec2 q=(p-d*n*k-vec2(60.,0.))/vec2(640.,560.);if(q.x<.002||q.x>.998||q.y<.001||q.y>.996)return vec4(0.);return texture2D(t3,q);
  }
  #endif
  #ifdef FIN
  uniform vec2 f1,f2;uniform float nod;
  vec4 top(vec2 p,float n){vec2 q=(p-vec2(600.,270.))/vec2(400.,260.);if(q.x<.003||q.x>.997||q.y<.005||q.y>.995)return vec4(0.);return texture2D(t2,vec2(q.x,(q.y+n)/TILES));}
  #endif
#endif
  // 그림 속 네 줄이 지나가는 자리: 높이 y 에서의 가로 위치 넷 (왼쪽 줄부터)
  vec4 lines(float y){vec4 x=mix(vec4(0.84826,0.85658,0.86489,0.87414),vec4(0.83437,0.84302,0.85213,0.86155),clamp((y-0.08705)/0.03571,0.,1.));
    if(y>0.12277)x=mix(vec4(0.83437,0.84302,0.85213,0.86155),vec4(0.79033,0.80016,0.81088,0.82144),clamp((y-0.12277)/0.11719,0.,1.));
    if(y>0.23996)x=mix(vec4(0.79033,0.80016,0.81088,0.82144),vec4(0.77081,0.78167,0.79286,0.80421),clamp((y-0.23996)/0.05246,0.,1.));
    if(y>0.29241)x=mix(vec4(0.77081,0.78167,0.79286,0.80421),vec4(0.75565,0.76694,0.77872,0.79063),clamp((y-0.29241)/0.04241,0.,1.));
    if(y>0.33482)x=mix(vec4(0.75565,0.76694,0.77872,0.79063),vec4(0.71968,0.73134,0.74514,0.75813),clamp((y-0.33482)/0.10268,0.,1.));
    if(y>0.43750)x=mix(vec4(0.71968,0.73134,0.74514,0.75813),vec4(0.68522,0.69903,0.71573,0.73064),clamp((y-0.43750)/0.08705,0.,1.));
    if(y>0.52455)x=mix(vec4(0.68522,0.69903,0.71573,0.73064),vec4(0.67102,0.68586,0.70388,0.71957),clamp((y-0.52455)/0.03348,0.,1.));
    if(y>0.55804)x=mix(vec4(0.67102,0.68586,0.70388,0.71957),vec4(0.65937,0.67496,0.69393,0.71013),clamp((y-0.55804)/0.02790,0.,1.));
    if(y>0.58594)x=mix(vec4(0.65937,0.67496,0.69393,0.71013),vec4(0.47291,0.49829,0.52619,0.55329),clamp((y-0.58594)/0.48438,0.,1.));
    if(y>1.07031)x=mix(vec4(0.47291,0.49829,0.52619,0.55329),vec4(0.46652,0.49219,0.51942,0.54688),clamp((y-1.07031)/0.02344,0.,1.));
    if(y>1.09375)x=mix(vec4(0.46652,0.49219,0.51942,0.54688),vec4(0.46004,0.48538,0.51194,0.53906),clamp((y-1.09375)/0.02455,0.,1.));
    if(y>1.11830)x=mix(vec4(0.46004,0.48538,0.51194,0.53906),vec4(0.45290,0.47801,0.50435,0.53214),clamp((y-1.11830)/0.03348,0.,1.));
    return x;}
  void main(){
    vec2 u=vec2(v.x*.5+.5,.5-v.y*.5),o=u;
    vec2 h=(u-vec2(.47,.635))/vec2(.17,.1);float g=exp(-dot(h,h)*1.3);
    #ifndef ARM
    o-=vec2(.95,.42)*g*hand;
    #endif
    float hair=smoothstep(.3,.12,u.x)*smoothstep(.3,.5,u.y)*smoothstep(.92,.7,u.y);
    o.x+=hair*sin(T*1.1+u.y*7.)*.007*calm;
    float br=sin(T*1.5)*.0028*calm*smoothstep(.8,.3,u.y);o.y+=br;
    #if defined(FIN) && !defined(HEAD)
    float nf=smoothstep(.42,.27,u.y)*smoothstep(.7,.655,u.x)*nod; // 고개를 앞으로 까딱: 정수리가 더 많이 내려오고 얼굴이 조금 가까워진다
    o.y-=nf*(.0105+.010*clamp(1.-u.y/.27,0.,1.));o.x-=(u.x-.498)*nf*.022;
    o.x+=nod*.004*smoothstep(.3,.4,u.y)*smoothstep(.75,.45,u.y)*smoothstep(.34,.2,u.x); // 긴 머리는 한 박자 늦게 흔들린다
    #endif
    #ifdef ARM
    vec2 S=vec2(896.,1344.),w=(u*S-vec2(225.,815.))/vec2(130.,150.);o-=mv/S*.85*exp(-dot(w,w)*1.1)*smoothstep(-3.,-42.,u.x*S.x-308.-.0018*(u.y*S.y-880.)*(u.y*S.y-880.)); // 소매 끝도 손을 따라간다. 악기 몸통(왼쪽 둘레가 이 곡선)은 움직이지 않는다
    #endif
    vec4 c=texture2D(t,o);
    float Y=o.y*1.5;vec4 K4=vec4(0.,1.,2.,3.),X4=lines(Y),E4=vec4(1.13281,1.13839,1.14397,1.14955),T4=vec4(0.08705,0.08850,0.09040,0.09397),s=clamp((E4-Y)/(E4-T4),0.,1.),in4=smoothstep(T4-.0006,T4+.0016,vec4(Y))*(1.-smoothstep(E4-.002,E4+.002,vec4(Y))); // 줄마다 금장식 바로 아래(T4)에서 맨 아래 못(E4)까지
    {vec4 D=(o.x-X4+sin(s*62.+T*70.+K4)*.0014*ring)*.94,G=exp(-D*D*52900.),L=exp(-D*D*384400.);float gl=dot(G,in4),ln=dot(L,in4);
      c.rgb=mix(c.rgb,vec3(1.,.96,.86)*c.a,min(ln,1.)*.8);c.rgb+=vec3(1.,.8,.4)*min(gl,1.)*min(ring*1.35,1.15)*c.a;}
    if(lz>.003){vec3 gw=vec3(0.),core=vec3(0.);float ca=0.,ln=lz*(1.-bar);
      if(ln>.003){ // 한 줄 레이저: 줄마다 다른 색. 파동은 아래(줄걸이)에서 위(줄감개)로 올라가고, 지나는 곳은 줄이 떨린다
      vec4 h=vec4(texture2D(lvl,vec2(s.x*.984+.008,.5)).x,texture2D(lvl,vec2(s.y*.984+.008,.5)).y,texture2D(lvl,vec2(s.z*.984+.008,.5)).z,texture2D(lvl,vec2(s.w*.984+.008,.5)).w),D=abs(o.x-X4+sin(s*(70.+K4*9.)-T*(26.+K4*3.))*.0042*h*smoothstep(0.,.05,s)*smoothstep(1.,.93,s))*.94;
      for(int i=0;i<4;i++){float d=i==0?D.x:i==1?D.y:i==2?D.z:D.w,e=i==0?h.x:i==1?h.y:i==2?h.z:h.w,n=i==0?in4.x:i==1?in4.y:i==2?in4.z:in4.w;vec3 q=i==0?vec3(.08,.85,1.):i==1?vec3(1.,.16,.62):i==2?vec3(1.,.72,.08):vec3(.3,1.,.3);
        float l=exp(-pow(d*680.,2.))*n;core=mix(core,mix(q,vec3(1.),.08+.5*e),l);ca=max(ca,l);gw+=q*n*(exp(-pow(d*330.,2.))*(.15+.75*e)+exp(-d*95.)*.22*e*e);}
      c.rgb=mix(c.rgb,core*c.a,ca*ln);c.rgb+=min(gw,vec3(1.3))*ln*c.a;}
      ln=lz*bar;if(ln>.003){ // 칸칸이 켜지는 음량 막대: 색은 아래에서 위로 c0~c4. 줄이 모이는 위쪽은 칸도 가늘어진다
      vec4 dx=o.x-X4,S=clamp((E4-Y+.37*dx)/(E4-T4),0.,1.)*CELLS,C=floor(S),F=S-C,M=vec4(m1,m2)*CELLS,Q=floor(vec4(p1,p2)*CELLS-.01);float hw=clamp((X4.y-X4.x)*.25,.0019,.0056),soft=.0009;
      vec4 row=smoothstep(.0,.09,F)*(1.-smoothstep(.70,.79,F))*in4,side=1.-smoothstep(hw-soft,hw+soft,abs(dx)*.94),lit=clamp(M-C,0.,1.),pk=(1.-step(.5,abs(C-Q)))*step(.5,Q),on4=max(lit,pk);
      c.rgb*=1.-.68*ln*min(1.,dot(exp(-dx*dx*190000.),in4)); // 칸 사이로 비치는 흰 줄은 어둡게
      vec4 rim=(1.-smoothstep(hw+.0008,hw+.0034,abs(dx)*.94))*in4;c.rgb*=1.-.62*ln*max(max(rim.x,rim.y),max(rim.z,rim.w)); // 나무 색에 묻히지 않게 칸 둘레를 어둡게
      vec4 cell=row*side,halo=exp(-pow(max(abs(dx)*.94-hw,0.)*190.,vec4(1.)))*on4*in4*(.35+.65*row);
      for(int i=0;i<4;i++){float n=i==0?cell.x:i==1?cell.y:i==2?cell.z:cell.w,l=i==0?on4.x:i==1?on4.y:i==2?on4.z:on4.w,g=i==0?halo.x:i==1?halo.y:i==2?halo.z:halo.w,z=(i==0?C.x:i==1?C.y:i==2?C.z:C.w)/(CELLS-1.);
        vec3 q=z<.5?mix(c0,c1,smoothstep(.1,.36,z)):mix(c2,c3,smoothstep(.56,.74,z));q=mix(q,c2,smoothstep(.36,.5,z)*(1.-smoothstep(.5,.56,z)));q=mix(q,c4,smoothstep(.82,.97,z));
        float a=n*(.16+.84*l);core=mix(core,q*(.3+.75*l),a);ca=max(ca,a);gw+=q*g*.3;}
      c.rgb=mix(c.rgb,core*c.a,ca*ln);c.rgb+=min(gw,vec3(.8))*ln*c.a;}}
    #ifdef ARM
    vec2 p=(u+vec2(0.,br))*S;float cuff=(1.-lay(o*S,2.).a)*smoothstep(214.,222.,o.x*S.x),sh=0.;
    for(int i=0;i<5;i++){float k=float(i)-2.;vec2 q=toHand(p-vec2(-7.+k*2.5,22.+k*k*1.4-abs(k)));sh+=max(lay(toPick(q),0.).a,lay(q,1.).a);}
    c.rgb*=1.-.55*sh/5.*cuff*smoothstep(300.,330.,p.x);
    vec2 q=toHand(p);vec4 k=lay(toPick(q),0.)*cuff,n=lay(q,1.)*cuff;
    n.rgb*=1.-.2*(lay(o*S-vec2(7.,2.),2.).a+lay(o*S-vec2(15.,4.),2.).a); // 소매가 손목에 드리운 그늘
    #ifdef HEAD
    vec2 hp=o*S;float hs=face(hp-vec2(3.,7.),nod).a;c.rgb*=1.-.3*hs*(1.-smoothstep(330.,520.,p.y)*.4);vec4 hd=face(hp,nod);c=hd+c*(1.-hd.a);
    #endif
    c=k+c*(1.-k.a);
    #ifdef GRIP
    vec4 e=lay(spin(q,vec2(377.8,875.8),g2.x),9.)*cuff;c=e+c*(1.-e.a);e=lay(spin(q,vec2(396.0,862.0),g1.y),8.)*cuff;c=e+c*(1.-e.a);e=lay(spin(q,vec2(409.5,841.2),g1.x),7.)*cuff;c=e+c*(1.-e.a);
    #endif
    c=n+c*(1.-n.a);
    #ifdef FIN
    vec2 h2=p-vec2(.34,-.94)*f2.y*smoothstep(455.,370.,p.y),qa=spin(h2,vec2(705.3,299.7),f1.x),qb=spin(h2,vec2(699.,328.2),f1.y),qc=spin(h2,vec2(698.,354.3),f2.x),sd=vec2(-3.,5.);
    c.rgb*=1.-.38*max(max(top(qa-sd,4.).a,top(qb-sd,5.).a),top(qc-sd,6.).a);
    vec4 x=top(qc,6.);c=x+c*(1.-x.a);x=top(qb,5.);c=x+c*(1.-x.a);x=top(qa,4.);c=x+c*(1.-x.a);x=top(h2,3.);c=x+c*(1.-x.a);
    #endif
    #endif
    gl_FragColor=c;
  }`;
  // 비파를 뜯는 손: [초, 오른쪽, 아래(px), 손목이 도는 각, 술대가 도는 각]. 살짝 들었다가 내리치고 천천히 돌아온다
  const HIT = 0.12, STROKE = [[0, 0, 0, 0, 0], [0.09, -12, -4, -0.13, -0.24], [0.15, 22, 17, 0.1, 0.24], [0.24, 27, 22, 0.12, 0.28], [0.6, 5, -5, -0.01, -0.05], [0.95, 0, 0, 0, 0]];
  function stroke(s) {
    let i = 1; while (i < STROKE.length - 1 && s > STROKE[i][0]) i++; const a = STROKE[i - 1], b = STROKE[i]; let k = Math.max(0, Math.min(1, (s - a[0]) / (b[0] - a[0]))); k = i === 2 ? k * k * (2 - k) : k * k * (3 - 2 * k);
    return a.map((x, n) => x + (b[n] - x) * k);
  }
  const LUTE = [[640, 78], [728, 40], [836, 58], [880, 158], [842, 236], [776, 250], [800, 330], [730, 420], [672, 530], [694, 690], [694, 880], [640, 1020], [520, 1068], [400, 1050], [325, 970], [306, 850], [340, 745], [440, 640], [565, 530], [622, 400], [688, 225], [640, 170]]; // 그림 속 악기의 둘레(px)
  const ease = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  const pluckAt = (s) => (s < 0.05 ? -0.45 * ease(s / 0.05) : s < 0.11 ? -0.45 + 1.45 * ease((s - 0.05) / 0.06) : 1 - ease((s - 0.11) / 0.3)); // 박자마다 가볍게 뜯기: 0.1초에 줄에 닿는다
  const STRING = [[0.09, 0.84826, 0.85658, 0.86489, 0.87414], [0.12277, 0.83437, 0.84302, 0.85213, 0.86155], [0.23996, 0.79033, 0.80016, 0.81088, 0.82144], [0.29241, 0.77081, 0.78167, 0.79286, 0.80421], [0.33482, 0.75565, 0.76694, 0.77872, 0.79063], [0.4375, 0.71968, 0.73134, 0.74514, 0.75813], [0.52455, 0.68522, 0.69903, 0.71573, 0.73064], [0.58594, 0.65937, 0.67496, 0.69393, 0.71013], [1.07031, 0.47291, 0.49829, 0.52619, 0.55329], [1.14, 0.4529, 0.47801, 0.50435, 0.53214]];
  const stringAt = (n, s) => { const y = 1.14 - s * 1.05; let i = 1; while (i < STRING.length - 1 && y > STRING[i][0]) i++; const a = STRING[i - 1], b = STRING[i], k = (y - a[0]) / (b[0] - a[0]); return [(a[n + 1] + (b[n + 1] - a[n + 1]) * k) * 896, (y / 1.5) * 1344]; };
  function flatPen(cv) { let g = cv.getContext("2d"); if (!g && cv.parentNode) { const c = cv.cloneNode(false); cv.replaceWith(c); g = c.getContext("2d"); } return g; }
  function flatRoom(cv, im) { // 성: 같은 그림을 크기를 두 배씩 달리해 겹쳐, 안으로 끝없이 들어간다 (ROOM 과 같은 계산)
    const g = flatPen(cv); if (!g) return null; cv = g.canvas; cv.flat = true;
    const th = 720, tw = Math.round((th * im.naturalWidth) / im.naturalHeight), mk = () => { const c = document.createElement("canvas"); c.width = tw; c.height = th; return c; }, tile = mk(), glow = mk(), t = tile.getContext("2d"), o = glow.getContext("2d");
    t.drawImage(im, 0, 0, tw, th); const d = t.getImageData(0, 0, tw, th), e = o.createImageData(tw, th), st = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
    for (let y = 0, i = 0; y < th; y++) for (let x = 0; x < tw; x++, i += 4) { const ex = Math.min(x + 0.5, tw - x - 0.5) / tw, ey = Math.min(y + 0.5, th - y - 0.5) / th, l = (d.data[i] * 0.3 + d.data[i + 1] * 0.55 + d.data[i + 2] * 0.15) / 255, q = st(0.1, 0.32, Math.min(ex, ey)), m = st(0, 0.13, ex) * st(0, 0.1, ey) * (st(0.02, 0.2, l) * (1 - q) + q), b = st(0.34, 0.8, l);
      d.data[i + 3] = 255 * m; e.data[i] = d.data[i] * 1.1; e.data[i + 1] = d.data[i + 1] * 0.72; e.data[i + 2] = d.data[i + 2] * 0.35; e.data[i + 3] = 255 * m * b; }
    t.putImageData(d, 0, 0); o.putImageData(e, 0, 0);
    let dark = null, key = "";
    return (v) => {
      const w = cv.width, h = cv.height, U = w / v.box[0], f = v.z - Math.floor(v.z), n0 = Math.floor(v.z), rip = v.wave > 0 ? 1 + 0.035 * Math.sin(v.wave * 9) * (1 - v.wave) : 1;
      g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = "source-over"; g.globalAlpha = 1; g.fillStyle = "#000"; g.fillRect(0, 0, w, h);
      const put = (im, i) => { const k = 2 - i, z = Math.pow(2, f + k) * rip, odd = (((k - n0) % 2) + 2) % 2, a = (odd * 2 - 1) * v.turn, H = z * U, W = H * v.A; if (H < 6) return; g.setTransform(1, 0, 0, 1, w / 2 - v.tilt[0] * 0.05 * z * U, h / 2 + v.tilt[1] * 0.05 * z * U); g.rotate(a); if (odd) g.scale(-1, 1); g.drawImage(im, -W / 2, -H / 2, W, H); };
      for (let i = 0; i < 6; i++) put(tile, i);
      if (v.beat > 0.04) { g.globalCompositeOperation = "lighter"; g.globalAlpha = Math.min(1, v.beat); for (let i = 1; i < 4; i++) put(glow, i); g.globalCompositeOperation = "source-over"; g.globalAlpha = 1; }
      g.setTransform(1, 0, 0, 1, 0, 0); if (key !== w + "x" + h) { key = w + "x" + h; dark = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, U * 0.42); for (let i = 0; i <= 6; i++) dark.addColorStop(i / 6, `rgba(1,2,6,${0.7 * (1 - st(0, 1, i / 6))})`); } g.fillStyle = dark; g.fillRect(0, 0, w, h);
    };
  }
  function flatFig(cv, pics) {
    const g = flatPen(cv); if (!g) return null; cv = g.canvas; cv.flat = true;
    const arm = pics.arm, tiles = arm ? (arm.naturalHeight > 2000 ? 10 : arm.naturalHeight > 1000 ? 7 : 3) : 0, hand = document.createElement("canvas"), hg = hand.getContext("2d"); hand.width = 400; hand.height = 260; let lvl = null;
    const tile = (c, n, x, y) => c.drawImage(arm, 0, (n * arm.naturalHeight) / tiles, arm.naturalWidth, arm.naturalHeight / tiles, x, y, 400, 260), about = (c, x, y, a) => { c.translate(x, y); c.rotate(a); c.translate(-x, -y); }, rgb = (q, a) => `rgba(${q.map((x) => Math.round(Math.min(1, x) * 255)).join(",")},${a})`, SOLO = [[0.08, 0.85, 1], [1, 0.16, 0.62], [1, 0.72, 0.08], [0.3, 1, 0.3]];
    return (v) => {
      const k = cv.width / 896, nod = v.nod || 0; if (v.lvl) lvl = v.lvl;
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.setTransform(k, 0, 0, cv.height / 1344, 0, 0); g.drawImage(pics.fig, 0, 0, 896, 1344);
      const lz = v.lz || 0, ring = Math.min(1, v.ring || 0), ln = lz * (1 - (v.bar || 0)), br = lz * (v.bar || 0), path = (n, a, b, N, off) => { g.beginPath(); for (let i = 0; i <= N; i++) { const s = a + ((b - a) * i) / N, p = stringAt(n, s); g.lineTo(p[0] + (off ? off(s) : 0), p[1]); } };
      const glow = (c, a, w) => { g.strokeStyle = c; g.lineCap = g.lineJoin = "round"; for (const [k, q] of [[1, 0.16], [0.72, 0.16], [0.46, 0.2]]) { g.globalAlpha = a * q; g.lineWidth = w * k; g.stroke(); } }; // 부드러운 빛: 굵기를 달리해 이어 그린다 (칸마다 따로 그리면 막대가 두 겹으로 보인다)
      g.save();
      if (ring > 0.02) for (let n = 0; n < 4; n++) { path(n, 0, 1, 14); glow("#ffcc66", ring, 13); g.globalAlpha = ring * 0.8; g.strokeStyle = "#fff5db"; g.lineWidth = 2; g.stroke(); }
      if (ln > 0.01) for (let n = 0; n < 4; n++) { // 한 줄 레이저
        const h = (s) => (lvl ? lvl[Math.min(63, Math.floor(s * 63)) * 4 + n] / 255 : 0); let e = 0; for (let i = 0; i < 16; i++) e += h(i / 16) / 16; path(n, 0, 1, 44, (s) => Math.sin(s * (70 + n * 9) - (v.T || 0) * (26 + n * 3)) * 3.8 * h(s) * Math.min(1, s * 20, (1 - s) * 14));
        glow(rgb(SOLO[n], 1), ln * (0.5 + e), 12); g.globalAlpha = ln; g.strokeStyle = rgb(SOLO[n].map((x) => x + (1 - x) * (0.08 + 0.5 * e)), 1); g.lineWidth = 2.6; g.stroke();
      }
      if (br > 0.01 && v.c0) { // 칸칸이 켜지는 음량 막대
        const N = 26, C = [v.c0, v.c1, v.c2, v.c3, v.c4], M = [...v.m1, ...v.m2], Q = [...v.p1, ...v.p2].map((x) => Math.floor(x * N - 0.01)), step = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, mix = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k);
        const hue = (z) => { let q = z < 0.5 ? mix(C[0], C[1], step(0.1, 0.36, z)) : mix(C[2], C[3], step(0.56, 0.74, z)); q = mix(q, C[2], step(0.36, 0.5, z) * (1 - step(0.5, 0.56, z))); return mix(q, C[4], step(0.82, 0.97, z)); };
        for (let n = 0; n < 4; n++) { path(n, 0, 1, 14); g.lineCap = "butt"; g.strokeStyle = "#1a0d06"; g.globalAlpha = br * 0.62; g.lineWidth = 5; g.stroke(); }
        for (let i = 0; i < N; i++) { const s = i / N, q = hue(i / (N - 1)), w = Math.max(3.8, 10.8 - 8.2 * s); for (let n = 0; n < 4; n++) { const lit = Math.max(Math.min(1, Math.max(0, M[n] * N - i)), Q[n] === i && i > 0 ? 1 : 0); path(n, s + 0.05 / N, s + 0.76 / N, 1); g.lineCap = "butt";
          g.strokeStyle = "#1a0d06"; g.globalAlpha = br * 0.5; g.lineWidth = w + 2.4; g.stroke(); g.strokeStyle = rgb(q.map((x) => x * (0.3 + 1.05 * lit)), 1); g.globalAlpha = br * (0.16 + 0.84 * lit); g.lineWidth = w; g.stroke(); } }
      }
      g.restore();
      if (pics.head) { g.save(); g.translate(447, 400); g.scale(1 + 0.03 * nod, 1); g.translate(-447, -400 + 13 * nod); g.drawImage(pics.head, 60, 0, 640, 560); g.restore(); }
      if (!arm) return; const mv = v.mv || [0, 0], rot = v.rot || [0, 0], g1 = v.g1 || [0, 0], g2 = v.g2 || [0, 0], put = (n, o) => { hg.setTransform(1, 0, 0, 1, -180, -730); hg.translate(mv[0], mv[1]); about(hg, 300, 797, rot[0]); if (o) about(hg, ...o); tile(hg, n, 180, 730); };
      hg.setTransform(1, 0, 0, 1, 0, 0); hg.globalCompositeOperation = "source-over"; hg.clearRect(0, 0, 400, 260); put(0, [434, 854, rot[1]]); if (tiles === 10) { put(9, [377.8, 875.8, g2[0]]); put(8, [396, 862, g1[1]]); put(7, [409.5, 841.2, g1[0]]); } put(1);
      hg.setTransform(1, 0, 0, 1, 0, 0); hg.globalCompositeOperation = "destination-out"; tile(hg, 2, mv[0] * 0.6, mv[1] * 0.6); hg.clearRect(0, 0, 38, 260); g.drawImage(hand, 180, 730);
      if (tiles > 3) { const f1 = v.f1 || [0, 0], f2 = v.f2 || [0, 0]; for (const [n, o] of [[6, [698, 354.3, f2[0]]], [5, [699, 328.2, f1[1]]], [4, [705.3, 299.7, f1[0]]], [3]]) { g.save(); g.translate(0.34 * f2[1], -0.94 * f2[1]); if (o) about(g, ...o); tile(g, n, 600, 270); g.restore(); } }
    };
  }
  function painter(cv, frag, img, opts, names, flat) { // 그림 한 장짜리 WebGL 화면
    let gl, U;
    const boot = () => {
      gl = cv.getContext("webgl", { premultipliedAlpha: true, antialias: false, ...opts }); if (!gl) return false;
      const p = gl.createProgram();
      for (const [ty, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, frag]]) { const s = gl.createShader(ty); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) { console.warn(gl.getShaderInfoLog(s)); return false; } gl.attachShader(p, s); }
      gl.linkProgram(p); gl.useProgram(p);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const a = gl.getAttribLocation(p, "a"); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      [img].flat().forEach((im, n) => { if (n) { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.uniform1i(gl.getUniformLocation(p, "t" + (n + 1)), n); }
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
      for (const [k, x] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, x); });
      U = Object.fromEntries(names.map((n) => [n, gl.getUniformLocation(p, n)]));
      if (names.includes("lz")) { // 줄 네 가닥의 파동이 들어갈 자리
        gl.uniform1i(gl.getUniformLocation(p, "lvl"), 5); gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
        for (const [k, x] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, x);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 64, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(256));
      }
      return true;
    };
    if (!boot()) return flat(cv);
    let lost = false, stand = null, spare = null; const swap = (a, b) => { if (a?.parentNode && b) { a.replaceWith(b); b.closest(".cst")?.classList.toggle("plain", !!b.flat); dispatchEvent(new Event("resize")); } };
    cv.addEventListener("webglcontextlost", (e) => { e.preventDefault(); lost = true; stand ||= cv.cloneNode(false); spare ||= flat(stand); swap(cv, stand); }); // 도중에 멈추면 그 캔버스를 빼고 보통 그림판을 대신 끼운다 (둘이 겹치지 않는다)
    cv.addEventListener("webglcontextrestored", () => { try { lost = !boot(); } catch (_) {} if (!lost) swap(stand, cv); });
    return (vals) => {
      if (lost) { spare?.(vals); return; }
      gl.viewport(0, 0, cv.width, cv.height);
      for (const n in vals) { const x = vals[n]; if (x instanceof Uint8Array) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 64, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, x); else if (x.length === 3) gl.uniform3f(U[n], x[0], x[1], x[2]); else if (Array.isArray(x)) gl.uniform2f(U[n], x[0], x[1]); else gl.uniform1f(U[n], x); }
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
  }

  // ── 비파 소리 "챙!": 배음을 하나하나 더해 만든다. 줄을 세게 당겨 음이 살짝 올라갔다가 0.1초쯤 뒤 뚝 떨어지고,
  //    아주 높은 소리까지 밝게 울리다 0.2초 안팎에 죽는다. 한 옥타브 위가 가장 크고 바탕음은 작다 ──
  const AT = [0, 0.012, 0.03, 0.06, 0.09, 0.13, 0.18, 0.24, 0.32, 0.42, 0.7]; // 초
  const DB = [ // 음역마다 시간에 따른 세기(dB)
    [366, [-15, -22, -30, -32, -24, -36, -31, -27, -28, -24, -14]], [731, [-2, 3, 0, -1, -10, -12, -13, -19, -29, -28, -12]], [1098, [-3, -6, -11, -13, -11, -20, -24, -20, -26, -29, -21]], [1500, [-2, -12, -13, -8, -16, -28, -23, -31, -27, -31, -18]], [2150, [-2, -12, -21, -32, -20, -16, -31, -21, -37, -34, -21]], [3000, [-6, -7, -16, -26, -13, -27, -30, -30, -33, -33, -37]], [4200, [-18, -21, -23, -19, -27, -21, -24, -33, -35, -42, -38]], [6000, [-17, -27, -13, -24, -21, -33, -38, -44, -51, -54, -43]], [8500, [-27, -15, -20, -21, -28, -36, -44, -47, -58, -62, -53]], [12500, [-30, -46, -31, -38, -33, -51, -58, -68, -77, -76, -66]]];
  const BEND = [[0, 0.03, 0.055, 0.09, 0.14, 0.25, 0.7], [0.985, 1, 0.985, 0.915, 0.905, 0.913, 0.912]]; // 음 높이: 세게 당겨졌다가 0.1초 만에 한 음 반쯤 떨어진다
  const lerp = (xs, ys, x) => { let k = 1; while (k < xs.length - 1 && x > xs[k]) k++; const a = Math.max(0, Math.min(1, (x - xs[k - 1]) / (xs[k] - xs[k - 1]))); return ys[k - 1] + (ys[k] - ys[k - 1]) * a; };
  const twangs = new Map();
  const setOf = (c, k, tune) => (tune ? k + "t" : k + ":" + c.sampleRate);
  function twang(c, f0, tune) { const g = pluckOf(c, f0, tune); let r = g.next(); while (!r.done) r = g.next(); return r.value; }
  function* pluckOf(c, f0, tune) { // tune: 가락용. 음이 떨어지지 않고 길게 울린다
    const id = setOf(c, f0, tune), slowT = tune ? 3.6 : 1; if (twangs.has(id)) return twangs.get(id);
    const sr = tune ? 44100 : c.sampleRate, len = Math.round(sr * 0.72 * slowT), b = tune ? new AudioBuffer({ length: len, sampleRate: sr }) : c.createBuffer(1, len, sr), d = b.getChannelData(0), phase = new Float32Array(len), xs = DB.map((r) => Math.log(r[0]));
    for (let i = 0, p = 0; i < len; i++) { const t = i / sr; phase[i] = p; p += (2 * Math.PI * f0 * (tune ? 1 + 0.012 * Math.exp(-t * 45) : lerp(BEND[0], BEND[1], t))) / sr; }
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let h = 1; h * f0 < Math.min(tune ? 8500 : 15500, sr * 0.45); h++) {
      const x = Math.log(h * f0), env = AT.map((_, k) => lerp(xs, DB.map((r) => r[1][k]), x) + (h > 4 ? (rnd() - 0.5) * 5 : 0)), a = rnd() * 6.283, a2 = rnd() * 6.283, bend = h * (1 + 0.000025 * h * h), wob = 40 + rnd() * 110;
      let g = 0; for (let i = 0; i < len; i++) { if (!(i & 63)) g = Math.pow(10, lerp(AT, env, i / sr / slowT) / 20); d[i] += g * (1 + 0.28 * Math.sin((i / sr) * wob + a2)) * (Math.sin(phase[i] * bend + a) + 0.35 * Math.sin(phase[i] * bend * 1.0035 + a2)); }
      yield;
    }
    let y = 0, top = 0; // 술대가 줄과 몸통을 때리는 순간
    for (let i = 0; i < len; i++) { const t = i / sr, w = rnd() * 2 - 1; y += (w - y) * 0.5; const hit = tune ? 0.5 : 1; d[i] = (d[i] + hit * ((w - y) * 1.1 * Math.exp(-t * 90) + y * 0.5 * Math.exp(-t * 45) + (w - y) * 0.7 * Math.pow(Math.max(0, Math.sin(phase[i])), 6) * Math.exp(-t * 14))) * Math.min(1, i / 60) * Math.min(1, (len - i) / (sr * 0.05)); top = Math.max(top, Math.abs(d[i])); }
    for (let i = 0; i < len; i++) d[i] /= top;
    twangs.set(id, b); return b;
  }
  const NOTE = 366; // 줄의 높이(Hz)
  // 넓은 성의 울림: 점점 어두워지며 사라지는 잡음으로 만든 잔향
  const halls = new WeakMap();
  let lim = null;
  function outOf(c) { // 비파와 거문고가 함께 크게 울려도 소리가 찢어지지 않게 가장 센 순간만 눌러 준다
    if (lim?.context !== c) { lim = c.createDynamicsCompressor(); lim.threshold.value = -4; lim.knee.value = 4; lim.ratio.value = 16; lim.attack.value = 0.002; lim.release.value = 0.12; lim.connect(c.destination); } return lim;
  }
  function hallOf(c) {
    if (halls.has(c)) return halls.get(c);
    const sr = c.sampleRate, n = Math.round(sr * 1.9), b = c.createBuffer(2, n, sr);
    for (let k = 0; k < 2; k++) { const d = b.getChannelData(k); let y = 0; for (let i = 0; i < n; i++) { const t = i / sr; y += (Math.random() * 2 - 1 - y) * (0.12 + 0.6 * Math.exp(-t * 5)); d[i] = y * Math.exp(-t * 3.4) * Math.min(1, t / 0.018); } }
    const v = c.createConvolver(); v.buffer = b; v.connect(c.destination); halls.set(c, v); return v;
  }
  // 곡이 넘어갈 때는 "챙!" 한 번 + 성이 움직이는 낮은 울림, 연주자를 누르면 울림을 줄여 한 번
  const WAYS = { shift: [[0, 1, 1]], one: [[0, 1, 1]] };
  // 함께 연주: 노래 멜로디의 음 하나를 "챙" 으로 뜯는다. 소리 셋(라·미·시)을 만들어 두고 빠르기를 바꿔 모든 음을 낸다
  const KEYS = [57, 64, 71], hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
  // 거문고: 비파 아래를 받치는 낮은 소리. 굵은 줄을 술대로 내려쳐 "둥" 하고 길게 울린다. 소리 둘을 만들어 두고 빠르기를 바꿔 쓴다
  const LOW = [37, 43], deeps = new Map();
  function* deepOf(k) {
    const sr = 22050, len = Math.round(sr * 3.2), b = new AudioBuffer({ length: len, sampleRate: sr }), d = b.getChannelData(0), f = hz(k), ph = new Float32Array(len); let p = 0, seed = 11, y = 0, e = 0; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < len; i++) { ph[i] = p; p += (2 * Math.PI * f * (1 + 0.02 * Math.exp((-28 * i) / sr))) / sr; }
    for (let h = 1; h < 34 && h * f < 5200; h++) {
      const amp = (Math.abs(Math.sin(Math.PI * h * 0.14)) / Math.pow(h, 0.72) / (1 + Math.pow((h * f) / 1700, 2.2))) * (h === 1 ? 0.55 : 1), dec = Math.exp(-(1 + 0.55 * Math.pow(h, 0.9)) / sr), a = rnd() * 6, q = h * Math.sqrt(1 + 0.00012 * h * h);
      for (let i = 0, g = amp; i < len; i++, g *= dec) d[i] += g * Math.sin(ph[i] * q + a); yield;
    }
    for (let i = 0; i < len; i++) { const t = i / sr; if (t < 0.12) { const w = rnd() * 2 - 1; y += (w - y) * 0.1; d[i] += y * 1.5 * Math.exp(-t * 60) + w * 0.06 * Math.exp(-t * 220); } d[i] *= Math.min(1, t / 0.002, (len - i) / 2000); e = Math.max(e, Math.abs(d[i])); }
    for (let i = 0; i < len; i++) d[i] /= e; deeps.set(k, b); return b;
  }
  function deepNote(c, at, midi, dur, vol, shake) {
    const k = LOW[midi > 40 ? 1 : 0], b = deeps.get(k); if (vol <= 0 || !b) return; const t = Math.max(at, c.currentTime + 0.004), end = t + dur, s = c.createBufferSource(), g = c.createGain(), wet = c.createGain(), speed = Math.pow(2, (midi - k) / 12);
    s.buffer = b; s.playbackRate.value = speed; g.gain.setValueAtTime(vol * DEEP, t); g.gain.setTargetAtTime(0, end, 0.07); wet.gain.value = 0.12;
    if (shake && dur > 0.8) { const o = c.createOscillator(), w = c.createGain(); o.frequency.value = 4.6; w.gain.setValueAtTime(0, t + 0.35); w.gain.linearRampToValueAtTime(speed * 0.018, t + 0.8); o.connect(w).connect(s.playbackRate); o.start(t); o.stop(end + 0.5); } // 농현: 뒤에서 천천히 흔든다
    s.connect(g).connect(outOf(c)); g.connect(wet).connect(hallOf(c)); s.start(t); s.stop(end + 0.5); s.onended = () => { g.disconnect(); wet.disconnect(); };
  }
  const DEEP = 0.65, WITH = 0.55;
  let warmed = false;
  function warmTune(wait) { // 성 화면이 열리면 미리 만들어 둔다. 화면이 멈칫하지 않게 한 번에 6ms 씩만
    if (warmed || !window.AudioBuffer) return; warmed = true; let n = 0, g = null;
    const go = () => { const t = performance.now(); while (performance.now() - t < 6) { g ||= n < KEYS.length ? pluckOf(null, hz(KEYS[n]), true) : deepOf(LOW[n - KEYS.length]); if (g.next().done) { g = null; if (++n >= KEYS.length + LOW.length) return; } } setTimeout(go, 12); }; setTimeout(go, wait);
  }
  function pluckNote(c, at, midi, dur, vol, hard = 0.8, slide = 0) { // hard: 세기, slide: 1 이면 한 음 아래에서 밀어 올리고, 2 이면 뒤를 떤다
    if (vol <= 0 || !twangs.has(setOf(c, hz(KEYS[2]), true))) return; // 아직 소리를 만드는 중
    // 사람이 치면 같은 음도 뜯는 자리·세기·음 높이가 조금씩 다르다. 바탕 소리도 가까운 둘 가운데서 번갈아 고른다
    const v = () => Math.random() * 2 - 1, near = [...KEYS].sort((a, b) => Math.abs(a - midi) - Math.abs(b - midi)), k = Math.abs(near[1] - midi) < 6 && Math.random() < 0.4 ? near[1] : near[0], spot = c.createBiquadFilter(), s = c.createBufferSource(), g = c.createGain(), wet = c.createGain(), t = Math.max(at, c.currentTime + 0.004), soft = c.createBiquadFilter(), a = vol * 0.5 * 0.9 * Math.pow(hard, 1.35) * (1 + v() * 0.09), end = t + Math.max(0.26, dur + 0.1);
    s.buffer = twang(c, hz(k), true); const speed = Math.pow(2, (midi - k + v() * 0.045) / 12); s.playbackRate.value = speed; if (slide & 1) { s.playbackRate.setValueAtTime(speed * 0.905, t); s.playbackRate.setValueAtTime(speed * 0.905, t + 0.035); s.playbackRate.linearRampToValueAtTime(speed, t + 0.1); }
    if (slide & 2 && dur > 0.5) { const o = c.createOscillator(), w = c.createGain(); o.frequency.value = 5.3 + v() * 0.4; w.gain.setValueAtTime(0, t + 0.22); w.gain.linearRampToValueAtTime(speed * 0.0125, t + 0.6); o.connect(w).connect(s.playbackRate); o.start(t); o.stop(end + 0.9); } // 농현: 길게 울리는 음은 노래하듯 떤다
    soft.type = "lowpass"; soft.frequency.value = (900 + 9000 * hard * hard) * (1 + v() * 0.22); spot.type = "peaking"; spot.frequency.value = 1500 * Math.pow(2, v() * 0.9); spot.Q.value = 0.9; spot.gain.value = v() * 4.5; // 살살 뜯으면 부드럽게, 세게 뜯으면 날카롭게
    g.gain.setValueAtTime(a, t); g.gain.setTargetAtTime(0, end, 0.2); wet.gain.value = 0.27;
    s.connect(soft).connect(spot).connect(g).connect(outOf(c)); g.connect(wet).connect(hallOf(c)); s.start(t); s.stop(end + 0.9); s.onended = () => { g.disconnect(); wet.disconnect(); };
  }
  function strum(c, vol, twice, o = {}) {
    if (!c || c.state === "closed" || vol <= 0) return;
    const { note = NOTE, hall = 0.32, boom = 0.7, late = 0, hits = twice ? WAYS.shift : WAYS.one } = o, t0 = c.currentTime + 0.01 + late, out = c.createGain(), wet = c.createGain(), v = hallOf(c);
    out.gain.value = vol * 0.34; out.connect(c.destination); wet.gain.value = hall; out.connect(wet).connect(v);
    setTimeout(() => wet.disconnect(), 4000);
    hits.forEach(([at, k, amp], n) => {
      const s = c.createBufferSource(), g = c.createGain(); 
      s.buffer = twang(c, note); s.playbackRate.value = k * (1 + (Math.random() - 0.5) * 0.008); g.gain.value = amp * 0.85; s.connect(g).connect(out); s.start(t0 + at);
      if (boom && (n === hits.length - 1)) for (const [f, a, len] of [[82, 0.8, 1.1], [123, 0.25, 0.7], [164, 0.3, 0.45]]) { // 바닥을 울리는 북 같은 저음
        const o = c.createOscillator(), h = c.createGain(), t = t0 + at; o.type = "sine"; o.frequency.setValueAtTime(f * 1.7, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.07);
        h.gain.setValueAtTime(0.0001, t); h.gain.exponentialRampToValueAtTime(a * boom * amp * (twice ? 1 : 0.55), t + 0.008); h.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(h).connect(out); o.start(t); o.stop(t + len + 0.05);
      }
    });
  }
  // 운영자가 넣어 둔 소리 파일이 있으면 그 소리로. 앞의 빈 곳은 건너뛰고 3초까지만
  let own = null, ownRaw = null;
  async function fetchSound() { try { const r = await fetch("api/castle/sound"); if (r.ok && /^audio\//.test(r.headers.get("content-type") || "")) ownRaw = await r.arrayBuffer(); } catch (_) {} }
  function readSound(c) {
    if (!ownRaw || !c) return; const raw = ownRaw; ownRaw = null;
    new Promise((ok, no) => { const p = c.decodeAudioData(raw, ok, no); p?.catch?.(() => {}); }).then((b) => { const d = b.getChannelData(0); let top = 0, i = 0; for (const x of d) top = Math.max(top, Math.abs(x)); while (i < d.length && Math.abs(d[i]) < top * 0.06) i++; own = top ? { b, from: Math.max(0, i / b.sampleRate - 0.004), amp: 0.7 / top } : null; }).catch(() => {});
  }
  let ownOn = null;
  function ring1(c, vol, twice, late = 0) {
    if (!own || !c || c.state === "closed") { strum(c, vol, twice, { late }); return; }
    if (vol <= 0) return;
    const s = c.createBufferSource(), g = c.createGain(), t = c.currentTime + 0.005 + late, len = Math.min(3, own.b.duration - own.from);
    if (ownOn) { ownOn.g.gain.setTargetAtTime(0, t, 0.02); ownOn.s.stop(t + 0.15); }
    s.buffer = own.b; g.gain.setValueAtTime(vol * own.amp, t); g.gain.setValueAtTime(vol * own.amp, t + len * 0.85); g.gain.linearRampToValueAtTime(0, t + len); s.connect(g).connect(c.destination); s.start(t, own.from, len); ownOn = { s, g }; s.onended = () => { if (ownOn?.s === s) ownOn = null; };
  }
  // 곡의 빠르기(분당 박): 세기 자료(1초 30칸)에서 새 소리가 얼마 만에 되풀이되는지 찾는다
  function tempo(lv) {
    const n = Math.floor(lv.length / 14), on = new Float32Array(n); if (n < 300) return 110; let mean = 0;
    for (let i = 2; i < n; i++) { let u = Math.max(0, lv[i * 14] - lv[(i - 1) * 14]) * 1.5; for (let q = 2; q < 14; q++) u += Math.max(0, lv[i * 14 + q] - lv[(i - 2) * 14 + q]) / 6; on[i] = u; mean += u / n; }
    for (let i = 0; i < n; i++) on[i] -= mean;
    const same = (L) => { const a = Math.floor(L), f = L - a; let s = 0; for (let i = 0; i < n - a - 1; i++) s += on[i] * (on[i + a] * (1 - f) + on[i + a + 1] * f); return s / (n - a); };
    let best = 110, top = -Infinity; for (let b = 60; b <= 180; b += 0.5) { const L = 1800 / b, v = (same(L) + 0.6 * same(2 * L) + 0.4 * same(4 * L)) * Math.exp(-0.5 * (Math.log2(b / 110) / 0.75) ** 2); if (v > top) { top = v; best = b; } }
    return best;
  }
  function clack(c, vol) { // 문이 탁 닫히는 소리
    if (!c || c.state !== "running" || vol <= 0) return;
    const t = c.currentTime + 0.005, o = c.createOscillator(), g = c.createGain(); o.type = "triangle"; o.frequency.setValueAtTime(260, t); o.frequency.exponentialRampToValueAtTime(90, t + 0.06); g.gain.setValueAtTime(vol * 0.4, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.08); o.connect(g).connect(c.destination); o.start(t); o.stop(t + 0.1);
  }

  // ── 비밀번호 확인과 그림 받기 ──
  async function fetchPack() {
    const r = await fetch("api/castle");
    if (!r.ok || !/octet-stream/.test(r.headers.get("content-type") || "")) { const e = new Error((await r.json().catch(() => null))?.error || "지금은 이 스킨을 열 수 없어요."); e.status = r.status; throw e; }
    const buf = await r.arrayBuffer(), n = new DataView(buf).getUint32(4, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, n))), out = {};
    await Promise.all(Object.entries(head).map(async ([k, [at, len]]) => { const im = new Image(); im.src = URL.createObjectURL(new Blob([new Uint8Array(buf, 8 + n + at, len)], { type: "image/webp" })); await im.decode(); out[k] = im; }));
    return out;
  }
  function askPassword() { // 맞으면 true, 취소하면 false
    return new Promise((done) => {
      const m = document.createElement("div"); m.className = "modal cst-lock"; m.setAttribute("role", "dialog"); m.setAttribute("aria-modal", "true"); m.setAttribute("aria-labelledby", "cstT");
      m.innerHTML = '<form class="modal-card"><h3 id="cstT">🔒 무한성</h3><p>비밀번호가 있어야 들어갈 수 있어요.</p><input type="password" autocomplete="off" autocapitalize="none" maxlength="64" aria-label="비밀번호" placeholder="비밀번호"><div class="err" aria-live="assertive"></div><div class="btns"><button type="button" class="cancel">취소</button><button type="submit" class="ok">들어가기</button></div></form>';
      const f = m.firstChild, i = f.querySelector("input"), err = f.querySelector(".err"), ok = f.querySelector(".ok");
      const end = (v) => { removeEventListener("keydown", esc, true); m.remove(); done(v); }, esc = (e) => { if (e.key === "Escape") { e.stopPropagation(); end(false); } };
      f.querySelector(".cancel").onclick = () => end(false); m.onclick = (e) => { if (e.target === m) end(false); }; addEventListener("keydown", esc, true);
      f.onsubmit = async (e) => {
        e.preventDefault(); if (!i.value.trim()) return; ok.disabled = true; err.textContent = "";
        try {
          const r = await fetch("api/castle/open", { method: "POST", headers: { "x-bunny": "1", "content-type": "application/json" }, body: JSON.stringify({ password: i.value }) }), d = await r.json().catch(() => null);
          if (r.ok && d?.ok) { end(true); return; }
          err.textContent = d?.error || "지금은 확인할 수 없어요.";
        } catch (_) { err.textContent = "인터넷 연결을 확인해 주세요."; }
        ok.disabled = false; i.select(); f.classList.remove("shake"); void f.offsetWidth; f.classList.add("shake");
      };
      document.body.append(m); i.focus();
    });
  }

  // host: { audio, card, app, track, cover, lvUrl, line, next, prev, toggle, isOn, busy, fx, wakeFx, vol, toast }
  window.castleStrum = strum; // 시험용
  window.castleSkin = (host) => {
    const root = document.documentElement, calm = matchMedia("(prefers-reduced-motion: reduce)");
    let blade = null, odd = false, pics = null, el = null, paintRoom = null, paintFig = null, frame = 0, last = 0, seen = true, skip = 0;
    let z = 0, speed = 0.03, turn = 0, turnTo = 0, wave = 0, beat = 0, hand = 0, handAt = -9, struck = true, ring = 0, low = 0, T = 0, tx = 0, ty = 0, gx = 0, gy = 0, q = 1, slow = 0;
    let laser = "", lz = 0, bar = 1; const waves = new Uint8Array(256), meter = [0, 0, 0, 0], peaks = [0, 0, 0, 0], held = [0, 0, 0, 0]; try { laser = { gold: "gold", bar: "bar", 1: "bar", album: "album", line: "line" }[localStorage.getItem("cstLaser")] || ""; } catch (_) {} // 음악 파동: "" 끔 · 칸칸이 켜지는 막대(gold 금빛 · bar 무지개 · album 앨범 색) · line 한 줄 레이저
    const HUES = { gold: [[0.86, 0.56, 0.1], [0.95, 0.68, 0.16], [1, 0.79, 0.28], [1, 0.89, 0.5], [1, 0.97, 0.82]], bar: [[0.05, 0.72, 0.36], [0.72, 0.92, 0.1], [1, 0.74, 0.05], [0.98, 0.26, 0.1], [0.82, 0.1, 0.5]] }; let albumHue = null, sparks = [], sparkOn = false; const paint = (HUES[laser] || HUES.gold).map((c) => [...c]), fired = [0, 0, 0, 0];
    if (laser === "line") bar = 0;
    let bpm = 110; // 곡의 평균 빠르기: 성으로 들어가는 속도를 정한다
    let duet = 0, quiet = false, level = 1, lute = 1, quietT = 0, lag = 0, lagN = 0, lagR = 1, tune = null, tuneUp = 0, ni = 0, vi = 0, li = 0, bass = [], solo = null, duo = null, size = 1, seekAt = -1; try { duet = localStorage.getItem("cstDuet") ? 1 : 0; } catch (_) {}
    let fingers = false, grip = false, gs = 0, sway = 0, flux = 0.3, loud = 0.5, tapAt = -9, tapDir = 1, tapAmp = 0, tapped = true, was2 = 0; const fin = [0, 0, 0, 0], avg = [0.4, 0.4, 0.4, 0.4];
    let track = null, lv = null, lvOf = null, line = "", openTimer = 0, swapTimer = 0;
    const $ = (s) => el.querySelector(s);

    // 켤 때와 스킨을 고를 때 거의 동시에 불려도 그림은 한 번만 받고, 화면도 하나만 만든다
    let getting = null, asking = null;
    const get = () => getting ??= fetchPack().then((p) => { if (pics) return; pics = p; build(); fetchSound().then(() => readSound(host.fx())); }).finally(() => { getting = null; });
    async function unlock(ask) { // 그림이 준비되면 true
      if (pics) return true;
      for (;;) {
        try { await get(); return true; }
        catch (e) { if (!ask) return false; if (e.status !== 401) { host.toast(e.status ? e.message : "인터넷 연결을 확인해 주세요."); return false; } if (!(await (asking ??= askPassword().finally(() => { asking = null; })))) return false; }
      }
    }
    function build() {
      const font = document.createElement("link"); font.rel = "stylesheet"; font.href = "https://fonts.googleapis.com/css2?family=Nanum+Brush+Script&display=swap"; document.head.append(font); // 붓글씨
      el = document.createElement("div"); el.className = "cst";
      el.innerHTML = '<canvas class="cst-room" aria-hidden="true"></canvas><button class="cst-bg" aria-label="전체 화면으로 보기"></button>'
        + '<div class="cst-door" aria-hidden="true"><div class="cst-in"><img alt=""><i class="l"></i><i class="r"></i></div></div>'
        + '<div class="cst-aura" aria-hidden="true"></div><canvas class="cst-fig" aria-hidden="true"></canvas><canvas class="cst-spark" aria-hidden="true"></canvas><button class="cst-hit" aria-label="재생 · 멈춤 (악기를 누르면 비파 소리)"></button>'
        + '<button class="cst-duet" aria-label="함께 연주" title="함께 연주" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 2.2 14.3 9.6M18.2 2.4l3.4 2.9M13.9 9.1c2.3 2 2 5.600-.6 8.500-2.700 3-6.700 3.800-9 1.700S2.600 13 5.300 10.300c2.500-2.500 6.200-3.200 8.600-1.200ZM6.600 14.200l3.300 3M15.200 8.500 8.200 15.700"/></svg></button>'
        + '<button class="cst-wave" aria-label="음악 파동" title="음악 파동" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.500 12h2l1.800-4.500 2.700 9 3-13 3 17 2.700-11 1.500 2.500h2.300"/></svg></button>'
        + '<p class="cst-name" aria-hidden="true"><b></b><small></small></p><p class="cst-line" aria-hidden="true"></p>';
      host.card.prepend(el);
      $(".l").style.backgroundImage = `url(${pics.doorL.src})`; $(".r").style.backgroundImage = `url(${pics.doorR.src})`;
      paintRoom = makeRoom($(".cst-room"));
      fingers = (pics.arm?.naturalHeight || 0) > 1000; grip = (pics.arm?.naturalHeight || 0) > 2000; paintFig = makeFig($(".cst-fig"));
      // 악기를 누르면 비파 소리만, 연주자의 머리·몸을 누르면 재생·멈춤, 옆으로 밀면 곡 넘기기, 성을 누르면 전체 화면
      let sx = 0, sy = 0, id = null, moved = false;
      if (pics.sw0 && pics.sw1 && pics.sw2) { const j = document.createElement("script"); j.src = "blade.js?v=2"; j.onload = () => { blade = castleBlade({ el, host, pics, draw, calm, busy: () => !host.isOn(), again }); }; document.head.append(j); } // 칼로 베기
      el.addEventListener("pointerdown", (e) => { id = e.pointerId; sx = e.clientX; sy = e.clientY; moved = false; host.wakeFx(); readSound(host.fx()); });
      el.addEventListener("pointerup", (e) => { if (e.pointerId !== id) return; id = null; if (blade?.held) return; const dx = e.clientX - sx; if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(e.clientY - sy) * 1.4) { moved = true; dx < 0 ? host.next() : host.prev(); } });
      el.addEventListener("pointercancel", () => { id = null; });
      el.addEventListener("click", (e) => { if (moved) { moved = false; e.stopPropagation(); e.preventDefault(); } }, true);
      const hit = $(".cst-hit"), onLute = (e) => { // 악기(몸통 · 목 · 줄감개와 짚은 손)를 눌렀나. 가장자리는 조금 넉넉하게
        if (!e.detail) return false; const b = $(".cst-fig").getBoundingClientRect(), x = ((e.clientX - b.left) / b.width) * 896, y = ((e.clientY - b.top) / b.height) * 1344; let inside = false;
        for (let i = 0, j = LUTE.length - 1; i < LUTE.length; j = i++) {
          const [ax, ay] = LUTE[i], [bx, by] = LUTE[j]; if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
          const k = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2))); if (Math.hypot(x - ax - k * (bx - ax), y - ay - k * (by - ay)) < 26) return true;
        }
        return inside;
      };
      const onHead = (e) => { const b = hit.getBoundingClientRect(), x = ((e.clientX - b.left) / b.width) * 896, y = ((e.clientY - b.top) / b.height) * 1344; return e.detail && y < 400 && ((x - 447) / 150) ** 2 + ((y - 190) / 215) ** 2 < 1; };
      hit.onclick = (e) => { if (!onLute(e) && onHead(e)) { still = !still; try { localStorage.setItem("cstNod", still ? "" : 1); } catch (_) {} if (!still) nodOnce(); wake(); host.toast(still ? "고개를 멈췄어요" : "고개를 박자에 맞춰 까딱여요. 다시 누르면 멈춰요"); return; }
        if (onLute(e)) { play(true, false, 0.07); nodOnce(); wake(); return; } const was = host.audio.paused && host.track(); host.toggle(); if (was || !host.audio.paused) play(true); wake(); };
      $(".cst-bg").onclick = () => full(!root.classList.contains("cst-full"));
      if (!paintRoom) $(".cst-room").style.background = `url(${pics.room.src}) center / cover`; // WebGL 이 없는 기기는 그림 그대로
      if (!paintFig) $(".cst-fig").style.background = `url(${pics.fig.src}) center / contain no-repeat`;
      const db = $(".cst-duet"), show = () => { const s = duet === 2 ? "단독 연주" : "함께 연주"; db.classList.toggle("on", !!duet); db.classList.toggle("solo", duet === 2); db.setAttribute("aria-pressed", !!duet); db.setAttribute("aria-label", s); db.title = s; }; show();
      db.onclick = () => {
        duet = (duet + 1) % 3; show(); part(); try { localStorage.setItem("cstDuet", duet ? 1 : ""); } catch (_) {}
        seekAt = -1; hushSong(); wake();
        host.toast(!duet ? "비파 연주를 껐어요" : tune && !tune.length ? "이 곡은 아직 비파 악보가 없어요" : duet === 1 ? "함께 연주 · 한 번 더 누르면 비파만 나와요" : "단독 연주 · 비파만 나와요. 한 번 더 누르면 꺼져요");
      };
      const wb = $(".cst-wave"), showWave = () => { wb.classList.toggle("on", !!laser); wb.setAttribute("aria-pressed", !!laser); }; showWave();
      wb.onclick = () => { laser = { "": "gold", gold: "bar", bar: "album", album: "line", line: "" }[laser]; if (laser && lz < 0.05) { bar = laser === "line" ? 0 : 1; hue().forEach((c, i) => { paint[i] = [...c]; }); } showWave(); try { localStorage.setItem("cstLaser", laser); } catch (_) {} wake(); host.toast({ gold: "금빛 막대 · 누를 때마다 바뀌어요 (1/4)", bar: "무지개 막대 (2/4)", album: "앨범 색 막대 (3/4)", line: "한 줄 레이저 (4/4)", "": "음악 파동을 껐어요" }[laser]); };
      addEventListener("keydown", (e) => { if (e.key === "Escape") full(false); });
      document.addEventListener("fullscreenchange", () => { if (!document.fullscreenElement) full(false); });
      new IntersectionObserver((l) => { seen = l[0].isIntersecting; wake(); }).observe(el);
      new ResizeObserver(fit).observe(el);
      document.addEventListener("visibilitychange", () => { hushSong(); wake(); });
      host.audio.addEventListener("play", wake);
      addEventListener("deviceorientation", (e) => { if (e.gamma == null) return; const land = innerWidth > innerHeight; tx = Math.max(-1, Math.min(1, (land ? e.beta : e.gamma) / 28)); ty = Math.max(-1, Math.min(1, ((land ? -e.gamma : e.beta) - 45) / 32)); });
      el.addEventListener("pointermove", (e) => { if (e.pointerType !== "mouse") return; const r = el.getBoundingClientRect(); tx = ((e.clientX - r.left) / r.width - 0.5) * 1.4; ty = ((e.clientY - r.top) / r.height - 0.5) * 1.4; });
      if (host.track()) change(true); fit(); peekSoon();
    }
    const flat = (cv) => flatFig(cv, pics), makeFig = (cv) => pics.arm ? painter(cv, (pics.head ? "#define HEAD\n" : "") + (grip ? "#define GRIP\n#define FIN\n#define TILES 10.\n" : fingers ? "#define FIN\n#define TILES 7.\n" : "#define TILES 3.\n") + "#define ARM\n" + FIG, [pics.fig, pics.arm, pics.head].filter(Boolean), { alpha: true }, ["T", "ring", "calm", "lz", "bar", "m1", "m2", "p1", "p2", "c0", "c1", "c2", "c3", "c4", "mv", "rot", ...(fingers ? ["f1", "f2", "nod"] : []), ...(grip ? ["g1", "g2"] : [])], flat) : painter(cv, FIG, pics.fig, { alpha: true }, ["T", "hand", "ring", "calm", "lz", "bar", "m1", "m2", "p1", "p2", "c0", "c1", "c2", "c3", "c4"], flat), makeRoom = (cv) => painter(cv, ROOM, pics.room, { alpha: false }, ["box", "tilt", "A", "z", "turn", "beat", "wave", "dim"], (c) => flatRoom(c, pics.room));
    function full(on) {
      if (root.classList.contains("cst-full") === on) return;
      root.classList.toggle("cst-full", on);
      if (on) { try { el.parentElement.requestFullscreen?.()?.catch(() => {}); } catch (_) {} try { window.DeviceOrientationEvent?.requestPermission?.().catch(() => {}); } catch (_) {} host.toast("성을 한 번 더 누르면 원래 화면으로 돌아가요"); }
      else if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      fit();
    }
    function fit() {
      if (!el || !host.isOn()) return;
      const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return;
      const wide = w > h * 1.15; el.classList.toggle("wide", wide); el.classList.toggle("tall", h > w * 1.75);
      el.style.setProperty("--u", (wide ? Math.min(h, w / 2.05) : Math.min(w, h / 1.3)) + "px");
      const dpr = Math.min(devicePixelRatio || 1, 3), set = (c, k) => { const a = Math.max(1, Math.round(c.clientWidth * k)), b = Math.max(1, Math.round(c.clientHeight * k)); if (c.width !== a || c.height !== b) { c.width = a; c.height = b; } };
      const plain = !!$(".cst-room").flat; el.classList.toggle("plain", plain); // 그래픽 기능 없이 그리는 기기: 큰 화면에서도 느려지지 않게 덜 촘촘히
      set($(".cst-room"), Math.min(dpr, 2, Math.sqrt((plain ? 3.6e5 : 1.1e6) / (w * h))) * q); set($(".cst-fig"), Math.min(dpr, (plain ? 640 : 896) / Math.max(1, $(".cst-fig").clientWidth)));
      draw(); wake();
    }
    function play(sound, twice, skip = 0) { // skip: 직접 누를 때는 손을 드는 동작을 줄여 바로 울린다
      readSound(host.fx()); // 비파를 뜯는 동작
      handAt = T - skip; struck = false; // 줄에 닿는 순간(HIT) 줄이 빛나고 성이 출렁인다
      if (sound) ring1(host.fx(), host.vol(), twice, HIT - skip);
    }
    const door = (open) => el.classList.toggle("open", open);
    function again() { // 같은 곡을 처음부터: 비파를 뜯고 문이 닫혔다 열린다
      clearTimeout(openTimer); door(false); setTimeout(() => clack(host.fx(), host.vol()), 230); play(true, true); nodOnce(); turnTo += Math.PI; openTimer = setTimeout(() => door(true), 700); wake();
    }
    // ── 꼬마들: 노래가 나오는 동안 가끔 문 옆 · 연주자 뒤 · 문 안 · 화면 가장자리에서 빼꼼 나왔다 들어간다 ──
    const kids = () => Object.keys(pics || {}).filter((k) => /^c\d+$/.test(k)); let bag = [], spot = -1, peekT = 0;
    // 나올 때 버벅이지 않게 화면에 나올 크기로 그림자까지 미리 그려 둔다
    const drawn = new Map(), PAD = 10, tall = () => (parseFloat(el.style.getPropertyValue("--u")) || el.clientWidth) * 0.29;
    function sprite(who) {
      const h = Math.round(tall()), im = pics[who], had = drawn.get(who); if (had?.h === h) return had;
      const k = Math.min(devicePixelRatio || 1, 3), w = Math.round((h * im.naturalWidth) / im.naturalHeight), c = document.createElement("canvas"), g = c.getContext("2d"); c.width = (w + PAD * 2) * k; c.height = (h + PAD * 2) * k;
      g.imageSmoothingQuality = "high"; g.shadowColor = "rgba(0,0,0,.55)"; g.shadowBlur = 6 * k; g.shadowOffsetY = 3 * k; g.drawImage(im, PAD * k, PAD * k, w * k, h * k);
      const s = { c, w, h }; drawn.set(who, s); return s;
    }
    function peek(who, where) { // 글자(제목·가사)와 버튼을 가리지 않는 자리를 찾는다. 없으면 이번에는 쉰다
      const E = el.getBoundingClientRect(), box = (s) => { const r = $(s)?.getBoundingClientRect(); return r && r.width ? { l: r.left - E.left, t: r.top - E.top, w: r.width, h: r.height } : null; };
      const { c, w, h } = sprite(who), u = tall() / 0.29, D = box(".cst-door"), F = box(".cst-fig"), W = E.width, H = E.height, wide = el.classList.contains("wide"), opened = el.classList.contains("open"), R = Math.random;
      const keep = [".cst-name", ".cst-line", ".cst-wave", ".cst-sword", ".cst-duet"].map(box).filter(Boolean);
      // [어디에 끼울지, 숨은 자리, 나온 자리, 기울기, 자리의 기준점] — 자리는 꼬마 한가운데
      const plans = [
        (side) => { const y = D.t + D.h * (0.3 + R() * 0.45), e = side < 0 ? D.l : D.l + D.w; return [$(".cst-door"), [e - side * w * 0.7, y], [e + side * w * 0.2, y - h * 0.03], side * 15]; },
        (side) => { const x = F.l + F.w / 2, y = F.t + F.h * (0.5 + R() * 0.2); return [$(".cst-fig"), [x + side * u * 0.04, y], [x + side * F.w * 0.47, y - h * 0.3], side * 17]; },
        () => { const x = D.w * (0.2 + R() * 0.6); return [$(".cst-in .l"), [x, D.h + h * 0.55], [x, D.h - h * (wide ? 0.25 : 0.42)], (R() - 0.5) * 10, D]; },
        (side) => { const y = H * (0.2 + R() * 0.6), e = side < 0 ? 0 : W; return [null, [e + side * w * 0.75, y], [e - side * w * 0.14, y], -side * 20]; },
        () => { const x = W * (0.2 + R() * 0.8) - w * 0.55; return [null, [x, H + h * 0.6], [x, H - h * 0.02], (R() - 0.5) * 10]; },
      ];
      let plan = null;
      for (let n = 0; n < 60 && !plan; n++) {
        const k = where ?? Math.floor(R() * 5); if (where == null && k === spot && n < 40) continue; if (k === 2 && !opened) { if (where === 2) break; continue; }
        const p = plans[k](R() < 0.5 ? -1 : 1), [, a, b, tip, o] = p, dx = o?.l || 0, dy = o?.t || 0, m = 8, z = (Math.abs(tip) * 1.12 * Math.PI) / 180, rx = (w * Math.cos(z) + h * Math.sin(z)) / 2 + Math.abs(b[0] - a[0]) * 0.07, ry = (h * Math.cos(z) + w * Math.sin(z)) / 2 + Math.abs(b[1] - a[1]) * 0.07; // 기울어진 만큼 넉넉하게
        const L = o ? Math.max(o.l, b[0] + dx - rx) : Math.min(a[0], b[0]) - rx, Q = o ? Math.min(o.l + o.w, b[0] + dx + rx) : Math.max(a[0], b[0]) + rx, U = b[1] + dy - ry, V = o ? o.t + o.h : Math.max(a[1], b[1]) + ry; // 지나가는 길 전부
        if (keep.some((r) => L < r.l + r.w + m && Q > r.l - m && U < r.t + r.h + m && V > r.t - m)) continue;
        plan = p; spot = k;
      }
      if (!plan) return false;
      const [before, a, b, r] = plan, d = document.createElement("div"); d.className = "cst-peek"; d.setAttribute("aria-hidden", "true"); d.style.cssText = `width:${w + PAD * 2}px;height:${h + PAD * 2}px;left:${-w / 2 - PAD}px;top:${-h / 2 - PAD}px`; d.append(c);
      before ? before.before(d) : $(".cst-duet").before(d);
      const at = ([x, y], t) => `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) rotate(${t}deg)`, mid = [a[0] + (b[0] - a[0]) * 0.42, a[1] + (b[1] - a[1]) * 0.42], over = [b[0] + (b[0] - a[0]) * 0.07, b[1] + (b[1] - a[1]) * 0.07], ms = 3600;
      const wob = calm.matches ? null : c.animate([{ transform: "rotate(-4deg) scale(1,1)" }, { transform: "rotate(0) scale(1.03,.97)" }, { transform: "rotate(4deg) scale(1,1)" }], { duration: 460, iterations: Infinity, direction: "alternate", easing: "ease-in-out", delay: 1100 });
      d.animate(calm.matches ? [{ transform: at(b, r), opacity: 0 }, { transform: at(b, r), opacity: 1, offset: 0.15 }, { transform: at(b, r), opacity: 1, offset: 0.85 }, { transform: at(b, r), opacity: 0 }]
        : [{ transform: at(a, 0), easing: "cubic-bezier(.3,0,.3,1)" }, { transform: at(mid, r * 0.5), offset: 0.12 }, { transform: at(mid, r * 0.5), offset: 0.22, easing: "cubic-bezier(.3,.1,.3,1)" }, { transform: at(over, r * 1.12), offset: 0.35, easing: "ease-in-out" }, { transform: at(b, r), offset: 0.42 }, { transform: at(b, r), offset: 0.82, easing: "cubic-bezier(.6,0,.8,.5)" }, { transform: at(a, 0) }], { duration: ms, delay: 300, fill: "both" }).onfinish = () => { wob?.cancel(); d.remove(); }; // 숨은 채로 잠깐 준비한 뒤 살짝 내다보고, 쏙 나왔다가, 쏙 들어간다
      return true;
    }
    function peekSoon() {
      clearTimeout(peekT); if (!kids().length) return;
      if (!bag.length) bag = kids().sort(() => Math.random() - 0.5); setTimeout(() => { if (bag.length && host.isOn() && el.clientWidth) sprite(bag.at(-1)); }, 5000); // 다음에 나올 꼬마를 미리 그려 둔다
      peekT = setTimeout(() => {
        if (host.isOn() && !host.audio.paused && !document.hidden && seen && !host.busy() && !$(".cst-half,.cst-peek")) { if (!bag.length) bag = kids().sort(() => Math.random() - 0.5); if (peek(bag.at(-1))) bag.pop(); } // 여섯이 한 번씩 다 나온 뒤에 다시 섞는다
        peekSoon();
      }, 8000 + Math.random() * 11000);
    }
    function change(first) { // 곡이 바뀜: 비파를 뜯으면 문이 닫히고, 방들이 돌고, 다음 방의 문이 열린다
      if (!el) return;
      const t = host.track(); if (!t) return;
      if (t === track && !first) return;
      track = t; clearTimeout(openTimer); clearTimeout(swapTimer);
      const was = el.classList.contains("open"), on = host.isOn() && !hush;
      if (was) { door(false); if (on) setTimeout(() => clack(host.fx(), host.vol()), 230); }
      if (!first && on) { play(true, true); nodOnce(); turnTo += Math.PI; }
      swapTimer = setTimeout(() => {
        const im = $(".cst-in img"); im.onload = im.onerror = () => { pickHue(im); clearTimeout(openTimer); openTimer = setTimeout(() => door(true), first ? 80 : 420); }; im.src = host.cover(t);
        $(".cst-name b").textContent = t.title; $(".cst-name small").textContent = t.producer || ""; el.style.setProperty("--nl", Math.max(8, [...t.title].length));
      }, was ? 260 : 0);
      if (calm.matches) turn = turnTo;
      lvOf = t; lv = null;
      fetch(host.lvUrl(t)).then((r) => (r.ok && !/text\/html/.test(r.headers.get("content-type") || "") ? r.arrayBuffer() : null)).then((b) => { if (b && lvOf === t) { lv = new Uint8Array(b); bpm = tempo(lv); } }).catch(() => {});
      tune = solo = duo = null; bass = []; seekAt = -1; // 멜로디(노래방용으로 뽑아 둔 [시작, 길이, 음 높이])
      fetch(host.lvUrl(t).replace("lv/", "mr/").replace(".bin", ".json")).then((r) => (r.ok && /json/.test(r.headers.get("content-type") || "") ? r.json() : null)).then((d) => {
        if (lvOf !== t) return; const own = d?.b?.[0]?.length > 3, n = d?.b?.length ? d.b.map(([a, l, k, v, s]) => [a, l, k + (d.bt || 0), v, s]) : (d?.n || []).filter((q, i, a) => !i || q[0] - a[i - 1][0] >= 0.085), // b: 비파용으로 다듬은 악보 (scripts/biwa.py). 아직 없으면 노래방용 멜로디
          m = n.map((q) => q[2]).sort((a, b) => a - b)[n.length >> 1] || 64;
        solo = n; duo = d?.bd?.length ? d.bd.map(([a, l, k, v, s]) => [a, l, k + (d.bt || 0), v, s]) : n; size = d?.bv || 1; part(); bass = d?.bl ? d.bl.map(([a, l, k, v, s]) => [a, l, k + (d.bt || 0), v, s]) : []; tuneUp = own ? 0 : m < 59 ? 12 : m > 72 ? -12 : 0; seekAt = -1;
      }).catch(() => { if (lvOf === t) tune = solo = duo = []; });
      wake();
    }
    // 단독 연주: 비파가 실제로 울릴 수 있을 때만 노래 소리를 끈다. 화면이 꺼지거나 다른 화면으로 가서 비파가 멈추면 노래가 다시 들린다
    function part() { tune = duet === 2 ? solo : duo; seekAt = -1; } // 단독 연주는 비파가 가락을 이끌고, 함께 연주는 가락을 가수에게 맡기고 받쳐 준다
    function hushSong() {
      const can = !!duet && !!el && host.isOn() && !document.hidden && seen && !host.rec() && host.fx()?.state === "running" && !(tune && !tune.length), to = !can ? 1 : duet === 2 ? 0 : 1;
      quiet = can && duet === 2; if (to !== level) host.duck(level = to); lute = quiet ? 1.25 : WITH * size; // 함께 연주는 노래를 그대로 두고 비파가 그 뒤에 선다
      clearTimeout(quietT); if (duet && el && host.isOn()) quietT = setTimeout(hushSong, 250);
    }
    function playAlong(t) { // 곧 나올 음을 미리 걸어 둔다. 손도 그 음에 맞춰 뜯는다
      if (!duet || !tune?.length) return false;
      const c = hush ? null : host.fx(), rate = host.audio.playbackRate || 1, find = (x, l = tune) => { let a = 0, b = l.length; while (a < b) { const m = (a + b) >> 1; if (l[m][0] < x) a = m + 1; else b = m; } return a; };
      if (seekAt < 0 || t < seekAt - 0.05 || t > seekAt + 0.6) { ni = find(t - 0.02); li = find(t - 0.02, bass); vi = find(t); lagN = 0; }
      seekAt = t;
      if (c && c.state === "running") {
        const late = Math.min(0.25, c.outputLatency || 0), raw = c.currentTime - t / rate; if (rate !== lagR || Math.abs(raw - lag) > 0.12) { lagN = 0; lagR = rate; } lag = lagN ? lag + (raw - lag) * Math.max(0.05, 1 / (lagN + 1)) : raw; lagN++; // 휴대폰은 노래 시계가 껑충껑충 간다. 고르게 펴서 박자가 흔들리지 않게 한다
        for (; ni < tune.length && tune[ni][0] < t + (0.16 + late) * rate; ni++) { const [at, d, m, hard, slide] = tune[ni]; if (at > t - 0.04) pluckNote(c, lag + at / rate - late, m + tuneUp, d / rate, host.vol() * lute, hard, slide); }
        for (; li < bass.length && bass[li][0] < t + (0.16 + late) * rate; li++) { const [at, d, m, v, shake] = bass[li]; if (at > t - 0.04) deepNote(c, lag + at / rate - late, m, d / rate, host.vol() * lute * v * (quiet ? 0.9 : 0.8), shake); }
      } else { ni = find(t); li = find(t, bass); }
      for (; vi < tune.length && tune[vi][0] < t + 0.1 * rate; vi++) {
        const [, d, m, hard = 0.7] = tune[vi]; if (T - tapAt > 0.1) { tapAt = T; tapDir = -tapDir; tapAmp = Math.min(1, 0.35 + hard * 0.75); tapped = false; }
        fin[((Math.round(m) % 3) + 3) % 3] = 1; pitchTo = Math.max(-1, Math.min(1, (m + tuneUp - 64) / 9));
      }
      return vi < tune.length && tune[vi][0] < t + 1.2 || (vi > 0 && t < tune[vi - 1][0] + tune[vi - 1][1] + 0.5);
    }
    let pitchTo = 0;
    function nodNow() { // 고개: 박자에 숙였다가 살짝 뒤로 젖히며 돌아온다
      const n = T - nodAt, want = nodAmp * (n < 0.13 ? ease(n / 0.13) : n < 0.42 ? 1 - 1.32 * ease((n - 0.13) / 0.29) : -0.32 * (1 - ease((n - 0.42) / 0.3)));
      return (nodV += (want - nodV) * Math.min(1, dtNow * 38));
    }
    let still = true; try { still = !localStorage.getItem("cstNod"); } catch (_) {} // 처음에는 고개를 까딱이지 않는다. 머리를 누르면 박자에 맞춰 까딱인다
    const nodOnce = () => { nodAt = T; nodAmp = 0.85; }; // 곡을 넘기거나 악기를 누르면 뜯는 손과 함께 한 번
    let nodV = 0, nodAt = -9, nodAmp = 0, kick = 0, dtNow = 0.016;
    function words() {
      const s = host.line() || ""; if (s === line) return; line = s;
      const p = $(".cst-line"); p.textContent = s; p.style.setProperty("--n", Math.max(8, [...s].length)); p.classList.remove("in"); void p.offsetWidth; p.classList.toggle("in", !!s);
    }
    function draw(to) { // to: 공유 그림·녹화 영상용 캔버스 { room, fig, w, h }
      const roomTo = to ? to.room : paintRoom, figTo = to ? to.fig : paintFig, w = to?.w || el.clientWidth, h = to?.h || el.clientHeight, m = Math.max(w * 1.15, h), c = calm.matches ? 0 : 1;
      if (to || !blade?.cutting || (odd = !odd)) roomTo?.({ box: [w / m, h / m], tilt: [gx, -gy], A: 941 / 1672, z, turn, beat, wave: c * (wave < 1 ? wave : 0), dim: 1 });
      const s = T - handAt, tap = Math.sin(Math.PI * hand) * c, base = { T: T % 600, ring: ring > 0.01 ? ring : 0, calm: c, lz, ...(lz > 0.003 ? { lvl: strings(), bar, m1: meter.slice(0, 2), m2: meter.slice(2), p1: peaks.slice(0, 2), p2: peaks.slice(2), c0: paint[0], c1: paint[1], c2: paint[2], c3: paint[3], c4: paint[4] } : {}) };
      if (pics.arm) { const m = stroke(s), g = gs * c, w = s < 0.9 ? 0 : sway * c;
        figTo?.({ ...base, mv: [m[1] + g * 13 + w * 5, m[2] + g * 8 + w * 3], rot: [m[3] + g * 0.055 + w * 0.02, m[4] + g * 0.15], ...(fingers ? { f1: [fin[0] * 0.2 * c, (fin[1] - 0.35 * fin[0]) * 0.13 * c], f2: [-fin[2] * 0.19 * c, (fin[3] * 7 + Math.sin(T * 33) * 1.1 * Math.abs(fin[3])) * c], nod: c * nodNow() } : {}),
          ...(grip ? { g1: [(fin[2] * 0.1 - g * 0.07 - m[4] * 0.25) * c, (fin[1] * 0.09 - g * 0.06 - m[4] * 0.2) * c], g2: [(fin[0] * 0.09 - g * 0.05 - m[4] * 0.16) * c, 0] } : {}) }); return; }
      const k = s < 0.09 ? -0.028 * (s / 0.09) : s < 0.2 ? -0.028 + 0.075 * ((s - 0.09) / 0.11) : 0.047 * Math.exp(-(s - 0.2) * 5);
      figTo?.({ ...base, hand: (s < 2 ? k : 0) + hand * 0.011 * c });
    }
    function tick(now) {
      frame = 0;
      if (!el || !host.isOn() || document.hidden || !seen) return;
      if (host.busy()) { clearTimeout(rest); rest = setTimeout(wake, 300); return; } // 창이 떠 있는 동안은 쉰다
      if (now - last < 13) { frame = requestAnimationFrame(tick); return; }
      const gap = now - last, dt = Math.min(0.1, gap / 1000), on = !host.audio.paused && !host.audio.ended; last = now;
      if (!on && now > skip + 4000 && handAt < T - 3 && Math.abs(turnTo - turn) < 0.01 && ring < 0.02) { if ((skip2 = !skip2)) { frame = requestAnimationFrame(tick); return; } } else if (on) skip = now; // 멈춰 있을 때는 초당 30장
      if (gap > 30 && gap < 200) { if (++slow > 50 && q > 0.5) { q -= 0.2; slow = 0; fit(); } } else slow = Math.max(0, slow - 0.5); // 느린 기기는 성을 조금 흐리게
      step(dt, on); words(); draw(); flying(); frame = requestAnimationFrame(tick);
    }
    function step(dt, on) { // 소리에 맞춘 움직임을 dt 초만큼 나아가게
      T += dt; dtNow = dt; if (host.track() !== track) change(); if (duet && level === 1 && !hush) hushSong(); const along = on && playAlong(host.audio.currentTime || 0);
      const i = Math.floor((host.audio.currentTime || 0) * 30) * 14, b = !on ? 0 : lv ? (lv[i] || 0) / 255 : Math.max(0, 1 - ((T * 2) % 1) * 4), a = !on ? 0 : lv ? (lv[i + 1] || 0) / 255 : 0.5;
      beat += (b * 0.75 + a * 0.12 - beat) * Math.min(1, dt * (b > beat ? 26 : 7));
      if (on && pics.arm) { // 치는 순간이 박자에 맞도록 0.1초 앞을 미리 본다
        const j = Math.floor(((host.audio.currentTime || 0) + 0.1) * 30) * 14, k = lv ? (lv[j] || 0) / 255 : (T * 2 + 0.2) % 1 < 0.2 ? 0.7 : 0;
        if (!still && k > 0.5 && kick <= 0.5 && T - nodAt > 0.44) { nodAt = T - 0.02; nodAmp = Math.min(1, 0.4 + k * 0.6); } kick = k;
        // 아래 손: 새 음이 시작될 때마다(열두 음역이 함께 커진 만큼) 뜯는다. 저음 박자가 겹치면 더 크게
        let up = 0; if (lv && j >= 42) for (let q = 2; q < 14; q++) up += Math.max(0, (lv[j + q] || 0) - (lv[j - 28 + q] || 0)) / 255; else up = k * 3;
        flux += (up - flux) * Math.min(1, dt * 0.9);
        if (!along && up > Math.max(0.55, flux * 1.7) && was2 <= Math.max(0.55, flux * 1.7) && T - tapAt > 0.17) { tapAt = T; tapDir = -tapDir; tapAmp = Math.min(1, 0.3 + Math.min(0.4, (up - flux) * 0.16) + k * 0.45); tapped = false; }
        was2 = up;
        const lvl = lv ? (lv[j + 1] || 0) / 255 : 0.5; loud += (lvl - loud) * Math.min(1, dt * 1.3); sway += (Math.max(-1, Math.min(1, (lvl - loud) * 2.6)) - sway) * Math.min(1, dt * 9);
        [[7, 8], [9, 10], [11, 12], [5, 6]].forEach(([p, q], n) => { // 음역마다 손가락 하나씩, 낮은 가락은 손 전체가 목을 타고 오르내린다
          if (along) { fin[n] += ((n < 3 ? 0 : pitchTo) - fin[n]) * Math.min(1, dt * (n < 3 ? 7 : 12)); return; }
          const v = lv ? ((lv[j + p] || 0) + (lv[j + q] || 0)) / 510 : 0.5 + 0.5 * Math.sin(T * (5 + n * 1.7) + n), d = Math.max(n < 3 ? -0.15 : -1, Math.min(1, (v - avg[n]) * 3.4)); avg[n] += (v - avg[n]) * Math.min(1, dt * 1.6);
          fin[n] += (d - fin[n]) * Math.min(1, dt * (n < 3 ? 20 : 7));
        });
      } else { for (let n = 0; n < 4; n++) fin[n] *= Math.exp(-dt * 6); sway *= Math.exp(-dt * 6); }
      gs += (pluckAt(T - tapAt) * tapAmp * (T - handAt < 0.9 ? 0 : 1) * (tapDir > 0 ? 1 : -0.7) - gs) * Math.min(1, dt * 55);
      if (!tapped && T - tapAt >= 0.1) { tapped = true; ring = Math.max(ring, 0.35 + 0.4 * tapAmp); }
      if (on && b > 0.62 && low < 0.4) hand = 1; low = b; hand = Math.max(0, hand - dt * 5);
      if (!calm.matches) {
        speed += (pace(on) - speed) * Math.min(1, dt * 4); z += dt * (speed + Math.abs(turnTo - turn) * 0.4);
        turn += (turnTo - turn) * Math.min(1, dt * 3.6); if (turnTo - turn < 0.001) turn = turnTo;
      }
      if (!struck && T - handAt >= HIT) { struck = true; ring = 1; wave = 0.001; }
      if (wave > 0) { wave += dt * 1.15; if (wave > 1) wave = 0; }
      lz += ((laser ? 1 : 0) - lz) * Math.min(1, dt * 7); if (!laser && lz < 0.004) lz = 0;
      if (lz) { if (laser) { bar += ((laser === "line" ? 0 : 1) - bar) * Math.min(1, dt * 8); hue().forEach((c, i) => c.forEach((x, n) => { paint[i][n] += (x - paint[i][n]) * Math.min(1, dt * 5); })); } if (bar < 0.004) bar = 0; bars(dt, on); }
      fly(dt);
      ring = Math.max(0, ring - dt * 0.9); gx += (tx - gx) * Math.min(1, dt * 5); gy += (ty - gy) * Math.min(1, dt * 5);
    }
    const hue = () => (laser === "album" && albumHue) || HUES[laser] || HUES.gold;
    function pickHue(im) { // 앨범 그림에서 가장 눈에 띄는 색 둘을 골라, 어두운 쪽에서 밝은 쪽으로 다섯 단계를 만든다
      albumHue = null; if (!im?.naturalWidth) return;
      try {
        const n = 40, c = document.createElement("canvas"), g = c.getContext("2d", { willReadFrequently: true }), bin = Array.from({ length: 24 }, () => [0, 0, 0]); c.width = c.height = n; g.drawImage(im, 0, 0, n, n); const d = g.getImageData(0, 0, n, n).data; let all = 0;
        for (let i = 0; i < d.length; i += 4) { const R = d[i] / 255, G = d[i + 1] / 255, B = d[i + 2] / 255, mx = Math.max(R, G, B), mn = Math.min(R, G, B), C = mx - mn; if (C < 0.1 || mx < 0.16) continue; let h = mx === R ? ((G - B) / C + 6) % 6 : mx === G ? (B - R) / C + 2 : (R - G) / C + 4; h *= 60; const w = C * (0.4 + mx), b = bin[Math.floor(h / 15) % 24]; b[0] += w; b[1] += Math.cos((h * Math.PI) / 180) * w; b[2] += Math.sin((h * Math.PI) / 180) * w; all += w; }
        if (all < 12) { albumHue = [[0.45, 0.47, 0.54], [0.58, 0.6, 0.66], [0.7, 0.72, 0.78], [0.82, 0.84, 0.88], [1, 1, 1]]; return; } // 흑백 그림
        const at = (b) => ((Math.atan2(b[2], b[1]) * 180) / Math.PI + 360) % 360, far = (x, y) => Math.abs(((x - y + 540) % 360) - 180), best = [...bin].filter((b) => b[0]).sort((x, y) => y[0] - x[0]), a = at(best[0]), two = best.find((b) => far(at(b), a) > 38 && b[0] > all * 0.05), z = two ? at(two) : (a + 28) % 360;
        const hsl = (h, S, L) => [0, 8, 4].map((k) => { const q = (k + h / 30) % 12; return L - S * Math.min(L, 1 - L) * Math.max(-1, Math.min(q - 3, 9 - q, 1)); }), turn2 = ((z - a + 540) % 360) - 180, mid = far(a, z) > 100 ? a : (a + turn2 / 2 + 360) % 360;
        albumHue = [hsl(a, 0.8, 0.42), hsl(a, 0.85, 0.54), hsl(mid, 0.88, 0.62), hsl(z, 0.92, 0.66), hsl(z, 0.95, 0.84)];
      } catch (_) {}
    }
    function burst(k) { // 막대가 맨 위까지 차면 줄 끝에서 불빛이 튄다
      if (calm.matches || sparks.length > 60) return;
      const x = [760, 767.5, 774.9, 781.5][k], y = [78, 79, 81, 84][k], u = 896 / 300, c = paint[4], d = paint[3]; // 연주자 그림(폭 896) 위의 자리
      for (let i = 0; i < 7; i++) { const a = -1.15 + (Math.random() - 0.5) * 2.1, v = (50 + Math.random() * 95) * u, q = i % 3 ? d : c; sparks.push({ x, y, px: x, py: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, life: 0.4 + Math.random() * 0.45, r: (0.8 + Math.random() * 1.1) * u, c: q.map((n) => Math.round(n * 255)).join() }); }
    }
    function fly(dt) { sparks = sparks.filter((p) => (p.t += dt) < p.life); for (const p of sparks) { p.vy += 567 * dt; p.vx *= 1 - 1.4 * dt; p.px = p.x; p.py = p.y; p.x += p.vx * dt; p.y += p.vy * dt; } }
    function drawSparks(g) { // g: 연주자 그림 좌표로 맞춰 둔 붓
      g.save(); g.globalCompositeOperation = "lighter"; g.lineCap = "round";
      for (const p of sparks) { const a = 1 - p.t / p.life;
        g.strokeStyle = `rgba(${p.c},${0.28 * a})`; g.lineWidth = p.r * 4.4; g.beginPath(); g.moveTo(p.px, p.py); g.lineTo(p.x, p.y); g.stroke(); g.strokeStyle = `rgba(${p.c},${a})`; g.lineWidth = p.r * 1.3; g.beginPath(); g.moveTo(p.x - p.vx * 0.035, p.y - p.vy * 0.035); g.lineTo(p.x, p.y); g.stroke(); }
      g.restore();
    }
    function flying() {
      if (!sparks.length && !sparkOn) return;
      const c = $(".cst-spark"), f = $(".cst-fig"), k = Math.min(devicePixelRatio || 1, 2), W = Math.round(el.clientWidth * k), H = Math.round(el.clientHeight * k), z = (f.offsetWidth / 896) * k; if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
      const g = c.getContext("2d"); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); g.setTransform(z, 0, 0, z, f.offsetLeft * k, f.offsetTop * k); drawSparks(g); sparkOn = sparks.length > 0;
    }
    function bars(dt, on) { // 막대 높이: 치면 바로 오르고 천천히 내려온다. 맨 위 칸은 잠깐 머물렀다 떨어진다
      const j = Math.floor((host.audio.currentTime || 0) * 30);
      for (let k = 0; k < 4; k++) {
        let v = 0; if (on) { if (lv) { let m = 0; for (let q = 2 + k * 3; q < 5 + k * 3; q++) m = Math.max(m, lv[j * 14 + q] || 0); if (!k) m = 0.45 * m + 0.55 * (lv[j * 14] || 0); v = Math.min(1, 0.05 + 0.95 * (m / 255) ** 1.7); } else v = 0.3 + 0.25 * Math.sin(T * (4 + k) + k); }
        if (calm.matches) { meter[k] += (v - meter[k]) * Math.min(1, dt * 1.5); peaks[k] = 0; continue; } // 동작 줄이기: 번쩍이지 않고 천천히
        meter[k] = v > meter[k] ? meter[k] + (v - meter[k]) * Math.min(1, dt * 30) : Math.max(v, meter[k] - dt * 1.5);
        if (v > 0.93 && meter[k] > 0.93 && bar > 0.5 && laser && T - fired[k] > 0.45) { fired[k] = T; burst(k); }
        if (meter[k] >= peaks[k]) { peaks[k] = meter[k]; held[k] = 0.35; } else if ((held[k] -= dt) < 0) peaks[k] = Math.max(meter[k], peaks[k] - dt * 0.75);
      }
    }
    function strings() { // 줄마다 맡은 음역의 세기를 아래에서 위로 한 박자에 걸쳐 흘려 보낸다. 왼쪽 줄이 낮은 소리
      const t = host.audio.currentTime || 0, on = !host.audio.paused && !host.audio.ended, span = Math.min(0.85, 60 / bpm);
      for (let i = 0; i < 64; i++) for (let k = 0; k < 4; k++) {
        const x = (t - (calm.matches ? 0 : (i / 63) * span)) * 30, j = Math.floor(x), f = x - j; let e = 0;
        if (on && lv && j >= 0) { const at = (n) => { let m = 0; for (let q = 2 + k * 3; q < 5 + k * 3; q++) m = Math.max(m, lv[n * 14 + q] || 0); if (!k) m = Math.max(m * 0.8, lv[n * 14] || 0); return m / 255; }, now = at(j) * (1 - f) + at(j + 1) * f, was = at(Math.max(0, j - 4)); e = Math.min(1, 0.4 * now ** 4 + 1.6 * Math.max(0, now - was - 0.06)); }
        waves[i * 4 + k] = Math.max(e * 255, on ? 0 : waves[i * 4 + k] * 0.9);
      }
      return waves;
    }
    // 앞으로 가는 속도: 곡 전체의 평균 빠르기(bpm)로만 정해져 한 곡 안에서는 늘 일정하다. 느린 곡은 천천히, 빠른 곡은 빠르게
    const pace = (on) => (on ? (host.audio.playbackRate || 1) * 0.34 * (bpm / 112) ** 2 : 0.025);
    let skip2 = false, rest = 0;
    function wake() { if (!frame && el && host.isOn() && !document.hidden && seen) { warmTune(900); last = performance.now() - 16; frame = requestAnimationFrame(tick); } }
    new MutationObserver(() => { if (!el) return; if (host.isOn()) { fit(); wake(); } else full(false); }).observe(root, { attributes: true, attributeFilter: ["data-skin"] });
    // ── 공유 그림(still)과 녹화 영상: 1080×1920 자리에 지금 스킨 모습 그대로 ──
    const BRUSH = '"Nanum Brush Script", "Gungsuh", "Pretendard", serif', BOX = { x: 280, y: 262, w: 520, h: 500 }, FIGURE = { x: 190, y: 690, w: 700, h: 1050 };
    function upright(g, s, size, high) { // 세로쓰기: 한글은 바로, 영어는 눕혀서. 두 줄 안에 들어가게 크기를 줄여 [크기, 줄들]
      const parts = s.match(/[A-Za-z0-9'’.,!?&()/:;+\-]+|\s+|[^\s]/g) || [];
      let one = true; // 되도록 한 줄로, 7할까지 줄여도 넘치면 두 줄로
      for (let px = size; ; px -= 4) { if (one && px < size * 0.68) { one = false; px = size; }
        g.font = `${px}px ${BRUSH}`; const cols = [[]]; let y = 0;
        for (const t of parts) { const turn = /^[A-Za-z0-9'’.,!?&()/:;+\-]+$/.test(t) && !/^[.,!?]$/.test(t), len = /^\s/.test(t) ? px * 0.34 : turn ? g.measureText(t).width + px * 0.06 : px * 0.86; if (y + len > high && y) { cols.push([]); y = 0; if (/^\s/.test(t)) continue; } cols.at(-1).push([t, y, turn, len]); y += len; }
        if ((cols.length < (one ? 2 : 3) && cols.every((c) => c.every((q) => q[1] + q[3] <= high + 1))) || px <= 34) return [px, cols.slice(0, 3)];
      }
    }
    function column(g, s, x, y, size, high, color) { // x: 첫 줄의 가운데. 세로쓰기라 다음 줄은 왼쪽으로
      const [px, cols] = upright(g, s, size, high); g.save(); g.font = `${px}px ${BRUSH}`; g.textBaseline = "middle"; g.lineJoin = "round"; g.strokeStyle = "rgba(0,0,0,.72)"; g.lineWidth = px * 0.13; g.fillStyle = color; g.shadowColor = "#000"; g.shadowBlur = px * 0.22;
      const all = (how) => cols.forEach((c, i) => c.forEach(([t, at, turn, len]) => { g.save(); g.translate(x - i * px * 0.98, y + at); if (turn) { g.rotate(Math.PI / 2); g.textAlign = "left"; g[how](t, 0, 0); } else { g.textAlign = "center"; g[how](t, 0, len / 2); } g.restore(); }));
      all("strokeText"); g.shadowBlur = 0; all("fillText"); g.restore(); return cols.length * px;
    }
    async function stage(d) { // d: { img, title, producer, still }
      await Promise.race([Promise.all([document.fonts.load(`60px ${BRUSH}`, d.title + (d.producer || "") + (d.text || "")).catch(() => {})]), new Promise((ok) => setTimeout(ok, 4000))]);
      const mk = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; }, k = d.still ? 1 : 0.6, roomC = mk(1080 * k, 1920 * k), figC = mk(d.still ? 896 : 520, d.still ? 1344 : 780), to = { room: makeRoom(roomC), fig: makeFig(figC), w: 1080, h: 1920 };
      let at = 0, plucked = false, kid = null, wait = 3; const all = kids().sort(() => Math.random() - 0.5);
      const drawKid = (g) => { // 연주자 뒤에서 빼꼼
        if (!kid) return; const im = pics[kid.who], h = 300, w = (h * im.naturalWidth) / im.naturalHeight, s = kid.t, up = s < 0.7 ? ease(s / 0.7) : s < 2.7 ? 1 : 1 - ease((s - 2.7) / 0.5), x = 540 + kid.side * (120 + 235 * up), y = 1190 - 60 * up;
        g.save(); g.translate(x, y); g.rotate(kid.side * up * 0.28 + Math.sin(s * 6.5) * 0.05 * (s > 0.7 && s < 2.7 ? 1 : 0)); g.shadowColor = "rgba(0,0,0,.55)"; g.shadowBlur = 16; g.drawImage(im, -w / 2, -h / 2, w, h); g.restore();
      };
      const paintAll = (g, line, open) => {
        draw(to); g.fillStyle = "#0a0504"; g.fillRect(0, 0, 1080, 1920);
        to.room ? g.drawImage(roomC, 0, 0, 1080, 1920) : g.drawImage(pics.room, 270, 0, 530, 941, 0, 0, 1080, 1920);
        const B = BOX, p = 17; g.save(); g.shadowColor = "rgba(255,160,50,.34)"; g.shadowBlur = 90; g.fillStyle = "#3a1c0c"; g.fillRect(B.x, B.y, B.w, B.h); g.shadowColor = "rgba(0,0,0,.8)"; g.shadowBlur = 44; g.shadowOffsetY = 18; g.fillRect(B.x, B.y, B.w, B.h); g.restore();
        const wood = g.createLinearGradient(B.x, 0, B.x + B.w, 0); [[0, "#2b1409"], [0.08, "#5d3015"], [0.5, "#3a1c0c"], [0.92, "#5d3015"], [1, "#2b1409"]].forEach(([a, c]) => wood.addColorStop(a, c)); g.fillStyle = wood; g.fillRect(B.x, B.y, B.w, B.h); g.strokeStyle = "#120804"; g.lineWidth = 2; g.strokeRect(B.x, B.y, B.w, B.h);
        const x = B.x + p, y = B.y + p, w = B.w - 2 * p, h = B.h - 2 * p; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); const im = d.img, z = Math.max(w / im.naturalWidth, h / im.naturalHeight); g.drawImage(im, x + (w - im.naturalWidth * z) / 2, y + (h - im.naturalHeight * z) / 2, im.naturalWidth * z, im.naturalHeight * z);
        if (open < 1) { g.shadowColor = "rgba(0,0,0,.6)"; g.shadowBlur = 24; g.drawImage(pics.doorL, x - (w / 2) * 1.05 * open, y, w / 2, h); g.drawImage(pics.doorR, x + w / 2 + (w / 2) * 1.05 * open, y, w / 2, h); } g.restore();
        const F = FIGURE, a = g.createRadialGradient(540, 1330, 0, 540, 1330, 560); a.addColorStop(0, "rgba(8,4,3,.8)"); a.addColorStop(0.55, "rgba(8,4,3,.48)"); a.addColorStop(1, "rgba(8,4,3,0)"); g.fillStyle = a; g.fillRect(0, 760, 1080, 1160);
        drawKid(g); g.save(); g.shadowColor = "rgba(255,170,70,.4)"; g.shadowBlur = 26; g.drawImage(to.fig ? figC : pics.fig, F.x, F.y, F.w, F.h); g.restore();
        g.save(); g.translate(F.x, F.y); g.scale(F.w / 896, F.w / 896); drawSparks(g); g.restore();
        const wide = column(g, d.title, 222, 280, 92, 620, "#fff"); if (d.producer) column(g, d.producer, 222 - wide + 6, 292, 46, 560, "#ffe0a8");
        if (line) column(g, line, 972, 280, 84, 660, "#fff");
      };
      return {
        paint(g, v) { // v: { t, line, rec: 녹화를 시작한 뒤 지난 초(없으면 미리보기), left: 끝나기까지 남은 초 }. 이미지는 null
          if (!v) { // 이미지: 노래가 한창인 순간의 모습
            const was = [lz, bar, [...meter], [...peaks], still]; pickHue(d.img); if (laser) { lz = 1; bar = laser === "line" ? 0 : 1; hue().forEach((c, i) => { paint[i] = [...c]; }); [0.92, 0.72, 0.84, 0.6].forEach((x, i) => { meter[i] = x; peaks[i] = x + 0.06; }); }
            if (all.length) kid = { who: all[0], side: Math.random() < 0.5 ? -1 : 1, t: 1.4 }; paintAll(g, "", 1); [lz, bar] = was; was[2].forEach((x, i) => { meter[i] = x; peaks[i] = was[3][i]; }); return;
          }
          const now = performance.now(), dt = Math.min(0.1, at ? (now - at) / 1000 : 0.016), on = !host.audio.paused && !host.audio.ended; at = now;
          if (v.rec > 0 && !plucked) { plucked = true; play(false); nodOnce(); } if (v.rec == null) plucked = false;
          hush = true; try { step(dt, on); } finally { hush = false; }
          if (kid && (kid.t += dt) > 3.2) { kid = null; wait = 5 + Math.random() * 5; } if (!kid && all.length && on && (wait -= dt) < 0) { all.push(all.shift()); kid = { who: all[0], side: Math.random() < 0.5 ? -1 : 1, t: 0 }; }
          const open = v.rec == null ? 1 : Math.min(ease(Math.max(0, Math.min(1, (v.rec - 0.35) / 0.7))), v.left == null ? 1 : ease(Math.max(0, Math.min(1, (v.left - 0.12) / 0.6)))); // 문이 열리며 시작하고 닫히며 끝난다
          paintAll(g, v.line, open);
        },
        ready: () => pickHue(d.img),
        free() { for (const c of [roomC, figC]) (c.getContext("webgl") || c.getContext("experimental-webgl"))?.getExtension("WEBGL_lose_context")?.loseContext(); wake(); },
      };
    }
    let hush = false; // 녹화 화면을 그리는 동안에는 비파 소리를 내지 않는다
    return { unlock, stage, peek: (i, w) => peek(kids()[i], w), change: () => change(), wake, get hue() { return albumHue; }, burst, get sparks() { return sparks.length; }, get pace() { return { z, bpm, speed }; }, get ready() { return !!pics; } };
  };
})();
