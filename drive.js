// 심야 드라이브 스킨의 그림: 창밖(움직이는 강변도로)은 WebGL, 계기판·오디오 화면·가사(HUD)는 2D 로 그린다.
// 화면(index.html)과 스토리·녹화(story.js)가 같이 쓴다. 좌표는 모두 실내 그림(cabin-p: 941×1672, cabin-l: 1673×940)의 픽셀.
// cabin-p 는 휴대폰을 기울일 때 보일 양옆(왼쪽 300, 오른쪽 400)이 더 붙은 1641×1672 이고, 좌표는 원래 그림의 왼쪽 끝이 0 이다
(() => {
  const VIEW = {
    p: { w: 941, h: 1672, ox: -300, iw: 1641, panX: [-284, 384], vp: [515, 470, 1.1], scr: [484, 788, 288, 138], lcd: [[465.5, 781], [792.5, 781], [777, 934], [475.5, 934]], g: [[67, 772, 48], [189, 745, 67.5], [317, 774, 47], [608, 665, 30.5]], btn: [[590, 966], [623, 966], [658, 966]], bs: 1, knob: [[522, 966, 18], [728, 966, 18]],
      clip: [[-10, 640], [318, 640], [332, 722], [352, 748], [366, 775], [362, 812], [300, 812], [262, 815], [232, 800], [205, 792], [175, 789], [145, 793], [118, 806], [100, 815], [-10, 815]],
      hud: [470, 262, 36, 700], nav: [506, 612, 0.78], gas: [371, 1102, 63, 131], brk: [[257, 1129], [300, 1112], [312, 1104], [344, 1104], [336, 1152], [266, 1154]], brkHit: [198, 1098, 158, 130], bst: [282, 975, 23], bstHit: [254, 926, 118, 118], horn: [175, 892, 78], wheel: [-102, 582, 550, 572], rim: [173, 868, 266, 277], wxb: [[581, 1192.5, 41, 17.5], [627.5, 1192.5, 60, 17.5], [693.5, 1192.5, 41, 17.5]], wip: [[[150, 690], [590, 690]], 535, 2.86], lever: [612, 990, 70, 158], unit: [452, 772, 346, 232], glass: [-300, 180, 1641, 470] },
    l: { w: 1673, h: 940, ox: 0, iw: 1673, vp: [836, 190, 1.05], scr: [792, 398, 250, 119.8], lcd: [[773, 389.8], [1064.5, 389.8], [1048, 515], [784.5, 515]], g: [[418, 382, 42], [528, 354, 58], [642, 380, 40], [911, 283, 24]], btn: [[887, 541], [916, 541], [945, 541]], bs: 0.86, knob: [[829, 542, 15], [1003, 542, 15]],
      clip: [[330, 260], [650, 260], [666, 330], [690, 368], [690, 410], [640, 416], [590, 413], [560, 400], [528, 392], [495, 397], [470, 410], [440, 416], [330, 416]],
      hud: [880, 60, 31, 540], nav: [842, 247, 0.6], gas: [689, 647, 60, 115], brk: [[597, 684], [630, 671], [655, 652], [668, 652], [660, 692], [603, 695]], brkHit: [564, 648, 104, 96], bst: [584, 541, 16.5], bstHit: [566, 502, 88, 90], horn: [510, 483, 55], wheel: [249, 210, 509, 498], rim: [503.5, 459, 245.5, 240], wxb: [[888, 726.5, 31.5, 14], [922, 726.5, 48.5, 14], [973.5, 726.5, 31, 14]], wip: [[[500, 292], [960, 292]], 450, 2.86], lever: [907, 559, 60, 135], unit: [768, 388, 300, 180], glass: [120, 0, 1440, 265] },
  };
  // 도로와 난간·가로수는 소실점에서 1/거리 만큼 옮긴 자리의 사진을 읽어 다가오게 하고, 두 벌을 번갈아 섞어 끊김을 감춘다
  const FRAG = `precision highp float;uniform sampler2D P,L,C,B;uniform vec2 R,X;uniform float d,sh,tm,gl;uniform vec3 V,Z;uniform float HH,wx;uniform vec4 pv,wp;uniform vec3 M; // M: 옆으로 옮긴 만큼(차선), 구른 각의 cos·sin
uniform sampler2D K;uniform vec4 Ka,Kb,Kc,Ho;uniform vec2 Kh;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
const vec2 T=vec2(1660.,904.),O=vec2(860.,560.);
vec3 lin(vec3 c){return pow(c,vec3(2.2));}
vec4 tp(sampler2D s,vec2 p){vec4 t=texture2D(s,p/T);return vec4(lin(t.rgb/max(t.a,.004))*t.a,t.a);}
vec3 tx(sampler2D s,vec2 p){return lin(texture2D(s,p/T).rgb);}
float line(float q,float c,float w,float a){return smoothstep(w+a,w-a,abs(q-c));}
vec3 ground(vec2 D,float d){float u=1./D.y,q=D.x/D.y+M.x;vec3 c=vec3(0.);vec2 G=vec2(q*D.y,D.y);G*=min(1.,min(790./max(abs(G.x),1.),338./G.y));
 for(int i=0;i<2;i++){float f=fract(d/.0045+float(i)*.5),u2=u+f*.0045;vec2 p=O+G*(u/u2);c+=clamp(tp(P,p).rgb/max(tx(L,p),.0004),.0,2.6)*(1.-abs(2.*f-1.));}
 c=mix(vec3(1.),c,smoothstep(4.,30.,D.y))*tx(L,O+G);
 float z=fract((u+d)/.0095),on=smoothstep(.0,.04,z)*smoothstep(.42,.38,z),a=1.2/D.y,far=smoothstep(3.,14.,D.y);
 return mix(c,lin(vec3(.86,.78,.66)),on*far*.85*max(max(line(q,-1.13,.07,a),line(q,.96,.065,a)),line(q,2.65,.07,a)));}
vec4 side(vec2 D,float d,float k,float per){float u=1./abs(D.x);vec4 c=vec4(0.);for(int i=0;i<2;i++){float f=fract(d/k/per+float(i)*.5);c+=tp(P,O+D*(u/(u+f*per)))*(1.-abs(2.*f-1.));}return c;}
vec3 on(vec3 c,vec4 s,float m){return c*(1.-s.a*m)+s.rgb*m;}
vec3 lamps(vec2 D,float d,vec3 c){for(int i=0;i<5;i++){float u=(float(i)+1.-fract(d/.02))*.02+.004,X=6.6/u,x=(6.6-M.x)/u;if(X<62.)break;float v=smoothstep(62.,100.,X),k=X/366.;
 vec2 hp=vec2(x-.22*X,-1.045*X),e=D-hp;float w=3.6*k+.35;
 float pole=smoothstep(w+.8,w-.4,abs(D.x-x))*step(-1.05*X,D.y)*step(D.y,.05*X);
 float t=clamp((D.x-hp.x)/(x-hp.x),0.,1.),arm=smoothstep(w*.6+.8,w*.6-.4,abs(D.y-(hp.y+t*.006*X)))*step(hp.x,D.x)*step(D.x,x+w);
 c=mix(c,vec3(.17,.12,.07)*(1.-.5*clamp((D.y+1.05*X)/(1.05*X),0.,1.)),max(pole,arm)*v);
 float r=length(e*vec2(.7,1.7))/k,l=length(e)/k;c+=v*(vec3(3.,2.1,1.)*exp(-r*r/70.)+vec3(1.,.55,.16)*(.6*exp(-l/15.)+.09*exp(-l/55.)));}return c;}
vec3 bg(vec2 p,float d){vec2 D=p-O;float ax=abs(D.x);vec2 fp=p;if(D.y>14.&&D.x<0.){float y=D.y;fp.x+=(sin(y*1.7+tm*2.6+D.x*.02)+sin(y*.83-tm*1.9))*min(y*.035,1.6);}
 vec3 c=tx(B,fp);
 if(D.x<0.){vec2 S=vec2(D.x,D.y>0.?D.y*(3.45+M.x)/3.45:D.y);S*=min(1.,min(850./ax,338./max(S.y,1.)));float m=smoothstep(.126,.134,S.y/ax*max(1.,ax/max(-S.x,.01)))*smoothstep(8.,40.,ax);if(m>0.)c=mix(c,side(S,d,3.73,.00102).rgb,m);}
 else{vec2 S=vec2(D.x,D.y*(5.-M.x)/5.);float s=S.y/max(D.x,1.);S*=min(1.,min(790./ax,338./max(S.y,1.)));float hd=smoothstep(125.,190.,D.x);if(hd>0.&&s>-.98){c=on(c,side(S,d,7.,.0011),smoothstep(-.98,-.86,s)*hd);if(s>.03)c=on(c,side(S,d,5.,.0011),smoothstep(.03,.045,s)*hd);}}
 if(D.y>2.){float q=D.x/D.y+M.x,g=smoothstep(-3.5,-3.4,q)*smoothstep(5.1,4.9,q);if(g>0.)c=mix(c,ground(D,d),g*smoothstep(2.,7.,D.y));}
 return c;}
// 와이퍼가 지나간 뒤 흐른 시간 (닦인 자리는 물방울이 없다가 다시 맺힌다)
vec2 since(vec2 f,vec2 o){vec2 q=f-o;float l=length(q),a0=(atan(-q.y,q.x)-.03)/wp.w,a=clamp(q.y>0.&&q.x<0.?1.:a0,0.,1.); // x 닦인 뒤 지난 시간, y 닦이는 자리인지 (가장자리는 서서히)
 float t=acos(1.-2.*a)/3.14159*.9,u=1.8-t,w=30.+40.*sin(q.x*.021+o.x)*sin(q.x*.047);return vec2(wp.x>=u?wp.x-u:wp.x>=t?wp.x-t:wp.x+wp.y-u,smoothstep(wp.z,wp.z-30.-abs(w),l)*smoothstep(-.03,.0,a0));}
float vn(vec2 p){vec2 i=floor(p),e=fract(p);e=e*e*(3.-2.*e);return mix(mix(h1(i),h1(i+vec2(1.,0.)),e.x),mix(h1(i+vec2(0.,1.)),h1(i+1.),e.x),e.y);}
// 유리에 닿은 눈송이: 하얗게 달라붙었다가 녹아 물방울이 된다. x 흰 눈, yz 물방울의 휘는 방향, w 물방울
vec4 flakes(vec2 f,float s,float A,float out1){vec2 g=f/s,id=floor(g);float h=h1(id+s),n=h1(id*1.7+s),m=h1(id*2.9+s*2.),age=out1>.5?fract(tm*.055+h)*1.25:A*1.12-h;if(age<=0.||n<.18)return vec4(0.);
 float melt=smoothstep(.16,.62,age),a,l;vec2 e=fract(g)-.5-(vec2(n,m)-.5)*.42;e.y-=.10*melt*melt;a=atan(e.y,e.x);l=length(e);float R=(.13+.17*m)*(.65+.35*smoothstep(0.,.05,age));
 float rw=R*(.62+.55*vn(e*7.+id*3.7)+.38*vn(e*19.+id*5.1))*(1.-.45*melt),rd=R*.62*(1.+.12*sin(a*2.+n*5.));
 float w=smoothstep(rw,rw*.25,l)*(1.-melt)*(.62+.38*vn(f*.9)),d0=smoothstep(rd,rd*.8,l)*smoothstep(.12,.5,age)*smoothstep(1.25,1.05,age);return vec4(w,e/rd*d0,d0);}
// 유리에 맺힌 방울: 둥글지 않고 크기가 제각각 (대부분 작고 가끔 크다)
vec3 beads(vec2 f,float s,float amt){vec2 g=f/s,id=floor(g);float n=h1(id+s),m=h1(id*1.7+s*3.);float ag=amt-h1(id*2.3+s);if(ag<=0.)return vec3(0.);float hit=exp(-ag*34.);vec2 c=.5+(vec2(n,m)-.5)*.56,e=(fract(g)-c)*vec2(1.,.84);
 float life=fract(tm*.05+n*7.),a=atan(e.y,e.x),r=(.055+.26*pow(h1(id+4.4),3.))*(1.+.20*sin(a*2.+n*6.3)+.13*sin(a*3.+m*9.))*smoothstep(0.,.05,life)*smoothstep(1.,.85,life)*(1.+1.1*hit),l=length(e);if(r<.02||l>r)return vec3(0.);
 return vec3(e/r,smoothstep(r,r*.80,l)*(hit>.25?mix(1.,smoothstep(.35,.85,l/r),hit):1.));}
vec3 runs(vec2 f,float amt){float x=floor(f.x/58.),n=h1(vec2(x,7.));vec2 q=vec2(f.x/58.,f.y/210.-tm*(.05+.16*n)-n*9.);float y=floor(q.y),m=h1(vec2(x,y));if(m>amt*.4)return vec3(0.);
 vec2 e=vec2(fract(q.x)-.5-.4*(m*2.5-.5)-.045*sin(f.y*.05+n*9.)-.02*sin(f.y*.13),fract(q.y)-.74);float k=smoothstep(.075,.05,length(e*vec2(1.,2.6))),t=smoothstep(.03,.01,abs(e.x))*smoothstep(-.6,0.,e.y)*step(e.y,0.)*.45;return vec3(e*vec2(12.,26.)*k+vec2(e.x*14.*t,0.),max(k,t));}
// 빗줄기: 굵기·길이·밝기가 줄마다 다르고, 빛이 닿는 곳에서만 보인다 (밝기는 부르는 쪽에서 곱한다)
float rain(vec2 p,vec2 D,float s,float v,float L){vec2 u=normalize(vec2(D.x*.0007+.07+.02*sin(tm*.4+s),1.)),q=vec2(p.x-p.y*u.x,p.y)/vec2(s,s*L);float x=floor(q.x),k=h1(vec2(x,s));q.y-=tm*v*(.85+.3*k);q.y+=k*17.;float y=floor(q.y),n=h1(vec2(x,y+s)),m=h1(vec2(y,x*1.3+s));vec2 e=fract(q);
 float len=.25+.6*m,o=e.y/len;if(n<.72||o>1.)return 0.;return smoothstep(.20+.12*m,0.,abs(e.x-.3-.4*m))*sin(o*3.1416)*o*(.25+.75*k*m);}
// 눈: 멀리는 잔 눈발이 촘촘하고 흐릿하게, 가까이는 몇 송이만 초점이 나간 채 스쳐 간다. 달릴수록 진행 방향으로 늘어진다
float snow(vec2 D){float a=0.;vec2 dir=normalize(D+vec2(.001,-14.)),nr=vec2(-dir.y,dir.x);for(int i=0;i<9;i++){float fi=float(i),z=fract(fi/9.+d*8.+tm*.03),s=mix(9.,150.,z*z);
  vec2 q=D/s+vec2(sin(tm*.35+fi*2.1)*.35+tm*.10,-tm*(.45-.25*z))+fi*17.3;vec2 id=floor(q);float n=h1(id),m=h1(id+9.1),b=h1(id+3.7);if(n<.30)continue;
  vec2 e=fract(q)-.5-(vec2(b,m)-.5)*.5;e.x+=.06*sin(tm*(.8+m)+n*20.);float st=1.+min(sh*5200.*z,2.2),r=(.022+.05*m*m)*(1.+.35*z);vec2 w=vec2(dot(e,dir)/st,dot(e,nr))/r;float l=dot(w,w);
  a+=exp(-l*(1.25-.5*z))*(.18+.82*b*b)*smoothstep(0.,.15,z)*smoothstep(1.,.70,z)*mix(.9,.38,z);}return a;}
vec3 white(vec2 D,vec3 c){float l=dot(c,vec3(.3,.55,.15));if(D.x>30.&&D.y<0.){float g=smoothstep(.004,.05,c.g-c.b*1.25)*smoothstep(30.,140.,D.x)*(1.-smoothstep(.30,.7,l));c=mix(c,vec3(.80,.90,1.08)*l*2.1,g*.8);}
 if(D.y>3.){float q=D.x/D.y+M.x,n=h1(floor(vec2(q*22.,(1./D.y+d)*2600.))),w=smoothstep(.10,.42,min(abs(abs(q+.09)-.58),.5))*.62+.12*n;w*=smoothstep(-3.6,-3.2,q)*smoothstep(5.2,4.6,q)*smoothstep(3.,16.,D.y);c=mix(c,vec3(.74,.84,1.)*(l*1.9+.03),w);}return c;}
void main(){vec2 f=Z.xy+vec2(gl_FragCoord.x,HH-gl_FragCoord.y)/Z.z;
 vec4 k=texture2D(C,vec2(f.x-X.x,f.y)/vec2(X.y,R.y));k.rgb/=max(k.a,.004);vec2 r0=(f-V.xy)/V.z;r0=vec2(M.y*r0.x+M.z*r0.y,M.y*r0.y-M.z*r0.x);vec2 p=O+r0;vec3 c=vec3(0.),b=vec3(0.);float W=0.;
 vec4 fl=vec4(0.);float fr=0.,cr=0.,rim=0.,open=0.,sheen=0.;vec2 J=vec2(0.);
 if(Ka.z>0.&&k.a<.995){vec2 q=(f-Ho.xy)/Ho.zw;float a=atan(q.y,q.x)*4.6155+14.5,i=floor(a),e=fract(a),sd=9.; // 29각의 들쭉날쭉한 구멍
  if(Kh.y>0.){float j0=h1(vec2(mod(i,29.),3.)),j1=h1(vec2(mod(i+1.,29.),3.)),R0=(.74+.34*mix(j0,j1,e)+.10*sin(a*.433+1.))*Kh.y;sd=length(q)-R0;}
  if(sd<0.)open=1.;else{vec3 m=texture2D(K,(f-vec2(X.x,0.))/vec2(X.y,Kh.x)).rgb;float n=vn(f/38.)*150.,rv=max(smoothstep(0.,60.,Ka.z-length(f-Ka.xy)-n),max(smoothstep(0.,60.,Kb.z-length(f-Kb.xy)-n)*step(1.,Kb.z),smoothstep(0.,60.,Kc.z-length(f-Kc.xy)-n)*step(1.,Kc.z)));
   vec2 o=(m.xy-.50196)*2.*rv;p+=o*95.;cr=m.b*rv;sheen=max(0.,dot(o,vec2(-.55,-.83)));rim=smoothstep(.045,.0,sd);if(rim>0.){p+=normalize(q)*rim*vec2(60.,46.);cr=max(cr,rim*(.25+.75*pow(vn(vec2(a*2.3,4.)),2.))*smoothstep(.0,.006,sd));}}}
 if(wx>.5&&k.a<.995&&open<.5){vec2 s1=since(f,pv.xy),s2=since(f,pv.zw);float full=wx<1.5?3.6:5.4,w1=mix(.62,smoothstep(.05,full,s1.x)*.92,s1.y),w2=mix(.62,smoothstep(.05,full,s2.x)*.92,s2.y),o1=step(max(s1.y,s2.y),.35);W=min(w1,w2);
  if(wx<1.5){float A=W;b=beads(f,17.,A);vec3 b2=beads(f+7.,8.,A*.9);if(b2.z>b.z)b=b2;b2=beads(f+3.,34.,A*.62);if(b2.z>b.z)b=b2;b2=runs(f,A);if(b2.z>b.z)b=b2;
   vec2 u=f/vec2(30.,52.)-vec2(0.,tm*.22);float v0=vn(u);p+=vec2(vn(u+vec2(.35,0.))-v0,vn(u+vec2(0.,.35))-v0)*W*W*26.*(1.-b.z); // 물막: 풍경이 일렁인다
   p-=b.xy*(.35+.65*dot(b.xy,b.xy))*vec2(95.,80.);J=vec2(W*W*4.2*(1.-b.z));}
  else{fl=flakes(f,17.,W,o1);vec4 g=flakes(f+9.,30.,W*.9,o1);if(g.x>fl.x)fl.x=g.x;if(g.w>fl.w)fl.yzw=g.yzw;g=flakes(f+21.,11.,W,o1);if(g.x>fl.x)fl.x=g.x;if(g.w>fl.w)fl.yzw=g.yzw;
   float nz=vn(f/27.)*.34+vn(f/9.+7.)*.30+vn(f/3.6)*.26+vn(f/1.7)*.18;fr=smoothstep(.98-.50*W,1.42-.50*W,nz)*W*(.55+.6*vn(f/2.1+3.));p-=fl.yz*vec2(30.,26.);J=vec2(W*W*3.6*(1.-fl.w));}
  float q=h1(gl_FragCoord.xy)*6.283;J*=vec2(cos(q),sin(q));}
 if(k.a<.995){for(int i=0;i<SAMP;i++){float e=d+sh*float(i)/float(SAMP);vec3 q=bg(p+J,e);J=vec2(-J.y,J.x);if(wx>1.5)q=white(p-O,q);c+=lamps(p-O,e,q);}c/=float(SAMP);
  if(wx>.5){vec2 D=p-O,E=r0,fr0=V.xy+r0*V.z;float hz=exp(-abs(D.y+18.)/(wx<1.5?95.:120.));c=mix(c,wx<1.5?vec3(.055,.06,.085):vec3(.115,.125,.16),hz*(wx<1.5?.34:.38)+.05);
   vec3 li=tx(L,p)*1.1+max(lamps(E,d,vec3(0.))-.05,0.)*.30+vec3(.010,.012,.018); // 그 자리에 닿는 빛
   if(wx<1.5){c=mix(c,li*.55+vec3(.022,.026,.034)+c*.52,W*W*.55);if(b.z<.5)c+=li*(rain(fr0,E,2.6,2.3,26.)*.60+rain(fr0+31.,E,4.6,2.0,21.)*.75+rain(fr0+77.,E,9.,1.7,17.)*.45);
    if(E.y>26.){vec2 g=vec2(E.x/E.y*46.,900./E.y)+d*0.;vec2 id=floor(g);float n=h1(id+floor(tm*14.+h1(id)*9.));vec2 e=fract(g)-.5;c+=li*step(.965,n)*smoothstep(.45,.05,length(e*vec2(1.,1.6)))*.9;} // 길에 튀는 빗방울
    float e2=dot(b.xy,b.xy);c*=1.-.45*b.z*smoothstep(.45,1.,e2);c+=b.z*(li*.25+vec3(.10,.11,.13)*smoothstep(.55,.95,-b.y*.8-b.x*.45)*smoothstep(1.,.7,e2));}
   else{c=mix(c,li*.6+vec3(.045,.05,.065)+c*.5,W*W*.5);c+=snow(E)*(li*2.+vec3(.27,.30,.35));float e2=dot(fl.yz,fl.yz);c*=1.-.4*fl.w*smoothstep(.4,1.,e2);c+=fl.w*vec3(.12,.13,.16)*smoothstep(.45,.9,-fl.z*.8-fl.y*.45);vec3 sn=li*1.5+vec3(.20,.225,.27);c=mix(c,sn*.82,fr*.8);c=mix(c,sn,min(1.,fl.x*.92));}}}
 if(cr>0.||sheen>0.){vec3 li=tx(L,p)*1.25+tx(B,p)*.5+vec3(.045,.055,.065);c=c*(1.-.45*cr)+li*(cr*cr*2.2+cr*.55)+vec3(.05,.058,.066)*cr+li*sheen*.35;c=mix(c,c*vec3(.72,1.,.93)+vec3(.0,.012,.011),rim*.8);}
 float glow=.92+.55*gl*exp(-pow((fract(d/.02)-.93)*8.,2.))*smoothstep(.0,.9,f.x/R.x);
 vec3 y=c*1.12*(1.-k.a)+lin(k.rgb)*k.a*glow;vec2 v=(f/R-.5)*vec2(1.6,1.5);y=pow(clamp(y,0.,1.),vec3(1./2.2))*(1.-.16*dot(v,v));gl_FragColor=vec4(y,1.);}`;
  const FONT = '"Pretendard", "Noto Sans KR", system-ui, sans-serif';
  const pics = {};
  const load = (n) => (pics[n] ??= new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => { delete pics[n]; no(new Error(n)); }; i.src = `skins/drive/${n}.webp`; }));
  const mm = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;

  // 실제 차의 "turbo" 필기체를 본뜬 선. 가운데 (x, y), 너비 w
  const TURBO = new Path2D("M4 13C10 9 18 10 27 6M16 9C10 16 5 25 5 31C5 37 13 35 21 29M29 17C24 24 21 30 24 32C28 34 36 25 41 16M41 16C36 24 34 30 37 31C40 32 45 25 50 17M50 17C48 22 46 27 44 31M47 24C52 17 57 14 61 17M80 1C72 12 65 24 62 31M66 22C71 15 80 13 81 18C82 25 71 33 64 30M81 19C86 21 90 20 94 17M106 13C98 12 91 21 92 26C94 32 105 27 107 19C108 14 103 11 99 15");
  function turbo(x, cx, cy, w, color) { const k = w / 108; x.save(); x.translate(cx - w / 2, cy - 17 * k); x.scale(k, k); x.strokeStyle = color; x.lineWidth = 4.6; x.lineCap = x.lineJoin = "round"; x.stroke(TURBO); x.restore(); }

  const ang = (f) => ((219 - 255 * f) * Math.PI) / 180;
  function face(x, [cx, cy, R], nums, big, lab) { // 계기판 눈금과 숫자 (안 바뀌므로 한 번만 그려 둔다)
    const at = (a, r) => [cx + Math.cos(a) * r * R, cy - Math.sin(a) * r * R], K = (nums.length - 1) * 5;
    for (let i = 0; i <= K; i++) { const M = i % 5 === 0, a = ang(i / K); x.strokeStyle = big && i / K > 0.8 ? "#ff2a1c" : M ? "#f4efe9" : "#b3322a"; x.lineWidth = R * (M ? 0.032 : 0.016); x.beginPath(); x.moveTo(...at(a, 0.92)); x.lineTo(...at(a, M ? 0.8 : 0.86)); x.stroke(); }
    x.fillStyle = "#f4efe9"; x.textAlign = "center"; x.textBaseline = "middle"; x.font = `600 ${R * (big ? 0.19 : 0.2)}px ${FONT}`;
    nums.forEach((s, i) => x.fillText(s, ...at(ang(i / (nums.length - 1)), big ? 0.67 : 0.6)));
    if (lab) { x.font = `500 ${R * 0.14}px ${FONT}`; x.fillStyle = "#a79f98"; x.fillText(lab, cx, cy + R * 0.42); }
    if (big) turbo(x, cx, cy - R * 0.32, R * 0.66, "#f4efe9");
  }
  function needle(x, [cx, cy, R], n) {
    const a = ang(n), p = (r, w) => [cx + (Math.cos(a) * r - Math.sin(a) * w) * R, cy - (Math.sin(a) * r + Math.cos(a) * w) * R], poly = (l) => { x.beginPath(); l.forEach((q, i) => (i ? x.lineTo(...q) : x.moveTo(...q))); x.fill(); };
    x.fillStyle = "rgba(255,50,24,.28)"; poly([p(-0.14, 0.07), p(0.86, 0.04), p(0.86, -0.04), p(-0.14, -0.07)]);
    x.fillStyle = "#ff3420"; poly([p(-0.14, 0.03), p(0.85, 0.011), p(0.85, -0.011), p(-0.14, -0.03)]);
    const q = x.createRadialGradient(cx - R * 0.04, cy - R * 0.05, 0, cx, cy, R * 0.14); q.addColorStop(0, "#4a4546"); q.addColorStop(1, "#121011"); x.fillStyle = q; x.beginPath(); x.arc(cx, cy, R * 0.135, 0, 7); x.fill();
  }
  const HEART = new Path2D("M12 20.5S3.5 15.6 3.5 9.4A4.7 4.7 0 0 1 12 6.6a4.7 4.7 0 0 1 8.5 2.8c0 6.2-8.5 11.1-8.5 11.1z");
  const ICON = { like: HEART, share: new Path2D("M12 15V4M8 7.5 12 3.5l4 4M6 11v8.5h12V11"), rec: new Path2D("M4 7h11v10H4zM15 11l5-3v8l-5-3"), list: new Path2D("M9 6.5h11M9 12h11M9 17.5h11M4.5 6.5h.1M4.5 12h.1M4.5 17.5h.1"), wx0: new Path2D("M19 14.5A7.8 7.8 0 1 1 9.8 4.8a6.3 6.3 0 0 0 9.2 9.7z"), wx1: new Path2D("M7 13.5a4 4 0 0 1 .4-8 5.2 5.2 0 0 1 9.9 1.2 3.4 3.4 0 0 1 .2 6.8zM8.5 17l-1 3M12.5 17l-1 3M16.5 17l-1 3"), wx2: new Path2D("M12 3.5v17M4.6 7.8l14.8 8.4M19.4 7.8 4.6 16.2M9.8 5l2.2 2 2.2-2M9.8 19l2.2-2 2.2 2") };
  const PADS = ["like", "share", "rec", "list", "wx"];

  window.driveWx = 0; // 날씨: 0 맑음, 1 비, 2 눈 (녹화·공유 그림도 같이 쓴다)
  // 만들기: { gl: 창밖 캔버스, hud: 위 캔버스, view: "p"|"l", samples }
  window.driveScene = async ({ gl: gc, hud: oc, view, samples = 4 }) => {
    const F = VIEW[view], names = ["road", "glow", "room-" + view, "far-" + view, "lever-" + view, "wheel-" + view], [road, glow, cabin, far, lever, wheel] = await Promise.all(names.map(load));
    const G = gc.getContext("webgl", { alpha: false, antialias: false, preserveDrawingBuffer: !!gc.keep, powerPreference: "low-power" });
    let U = null, dead = false, cracked = false;
    const boot = () => {
      const pr = G.createProgram();
      for (const [t, s] of [[G.VERTEX_SHADER, "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}"], [G.FRAGMENT_SHADER, `#define SAMP ${samples}\n` + FRAG]]) { const h = G.createShader(t); G.shaderSource(h, s); G.compileShader(h); if (!G.getShaderParameter(h, G.COMPILE_STATUS)) throw new Error(G.getShaderInfoLog(h) || "shader"); G.attachShader(pr, h); }
      G.linkProgram(pr); G.useProgram(pr);
      G.bindBuffer(G.ARRAY_BUFFER, G.createBuffer()); G.bufferData(G.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), G.STATIC_DRAW); G.enableVertexAttribArray(0); G.vertexAttribPointer(0, 2, G.FLOAT, false, 0, 0);
      G.pixelStorei(G.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      [[road, "P"], [glow, "L"], [cabin, "C"], [far, "B"]].forEach(([i, n], k) => { G.activeTexture(G.TEXTURE0 + k); G.bindTexture(G.TEXTURE_2D, G.createTexture()); G.texImage2D(G.TEXTURE_2D, 0, G.RGBA, G.RGBA, G.UNSIGNED_BYTE, i); for (const q of [G.TEXTURE_WRAP_S, G.TEXTURE_WRAP_T]) G.texParameteri(G.TEXTURE_2D, q, G.CLAMP_TO_EDGE); for (const q of [G.TEXTURE_MIN_FILTER, G.TEXTURE_MAG_FILTER]) G.texParameteri(G.TEXTURE_2D, q, G.LINEAR); G.uniform1i(G.getUniformLocation(pr, n), k); });
      G.activeTexture(G.TEXTURE4); G.bindTexture(G.TEXTURE_2D, G.createTexture()); G.texImage2D(G.TEXTURE_2D, 0, G.RGBA, 1, 1, 0, G.RGBA, G.UNSIGNED_BYTE, new Uint8Array([128, 128, 0, 255])); for (const q of [G.TEXTURE_WRAP_S, G.TEXTURE_WRAP_T]) G.texParameteri(G.TEXTURE_2D, q, G.CLAMP_TO_EDGE); for (const q of [G.TEXTURE_MIN_FILTER, G.TEXTURE_MAG_FILTER]) G.texParameteri(G.TEXTURE_2D, q, G.LINEAR); G.uniform1i(G.getUniformLocation(pr, "K"), 4); cracked = false;
      U = (n) => (U[n] ??= G.getUniformLocation(pr, n)); G.uniform2f(U("R"), F.w, F.h); G.uniform2f(U("X"), F.ox, F.iw); G.uniform3f(U("V"), ...F.vp);
    };
    try { if (!G || !G.getShaderPrecisionFormat(G.FRAGMENT_SHADER, G.HIGH_FLOAT)?.precision) throw 0; boot(); } catch (e) { dead = true; if (e) console.warn("drive: 셰이더", e); }
    gc.addEventListener("webglcontextlost", (e) => { e.preventDefault(); dead = true; gc.style.visibility = "hidden"; dispatchEvent(new Event("resize")); }); gc.addEventListener("webglcontextrestored", () => { try { U = null; boot(); dead = false; gKey = ""; gc.style.visibility = ""; dispatchEvent(new Event("resize")); } catch (_) {} }); // 멈춘 동안은 하얗게 떠서 화면을 가리므로 숨긴다
    let flat = null; // WebGL 이 안 되는 기기: 멈춘 그림
    const still = () => { if (flat) return flat; flat = document.createElement("canvas"); flat.width = F.iw; flat.height = F.h; const x = flat.getContext("2d"); x.translate(-F.ox, 0); const k = F.vp[2], a = [F.vp[0] - 860 * k, F.vp[1] - 560 * k, 1660 * k, 904 * k]; x.drawImage(far, ...a); x.save(); x.beginPath(); // 가로수·난간·길만 (하늘 이음매가 보이지 않게)
      [[0, 2], [-900, 119], [-900, 900], [1500, 900], [1500, -1400], [150, -140], [150, 2]].forEach(([p, q], i) => x[i ? "lineTo" : "moveTo"](F.vp[0] + p * k, F.vp[1] + q * k)); x.clip(); x.drawImage(road, ...a); x.restore(); x.drawImage(cabin, F.ox, 0); return flat; };
    const x = oc.getContext("2d"); let fc = null, fk = 0;
    const faces = (k) => { // 눈금은 화면 크기에 맞춰 한 번만
      if (fc && fk === k) return fc;
      fk = k; const [, , w, h] = [0, 0, F.g[2][0] + F.g[2][2] + 8, F.g[0][1] + F.g[0][2] + 8]; fc = document.createElement("canvas"); fc.width = Math.ceil(w * k); fc.height = Math.ceil(h * k); const c = fc.getContext("2d"); c.scale(k, k);
      face(c, F.g[0], ["0", "60", "120", "180", "240", "300", "360"], 0, "km/h"); face(c, F.g[1], ["0", "1", "2", "3", "4", "5", "6", "7", "8"], 1); face(c, F.g[2], ["0", "2", "4", "6", "8", "10"], 0, "VOCAL");
      fc.w = w; fc.h = h; return fc;
    };
    function wipers(s) { // 나란한 2개가 함께 돈다. 셰이더의 닦인 자리(since)와 같은 시각에 지나간다
      const [ax, L, A] = F.wip, u = Math.min(1, wipe(s)[0] / 1.8), tri = u < 0.5 ? 2 * u : 2 - 2 * u; if (tri <= 0) return;
      const poly = (l, c) => { x.fillStyle = c; x.beginPath(); l.forEach((q, i) => (i ? x.lineTo(q[0] * L, q[1] * L) : x.moveTo(q[0] * L, q[1] * L))); x.closePath(); x.fill(); };
      for (const [px, py] of ax) {
      x.save(); x.translate(px, py); x.rotate(-(0.03 + (A * (1 - Math.cos(Math.PI * tri))) / 2)); const d = u < 0.5 ? -1 : 1; // 날은 나아가는 쪽 앞에 있다
      x.shadowColor = "rgba(0,0,0,.55)"; x.shadowBlur = 8;
      poly([[0.2, d * 0.004], [1, d * 0.003], [1, d * 0.0095], [0.2, d * 0.012]], "#050506"); // 고무 날
      poly([[0.24, 0], [0.6, d * -0.013], [0.97, d * -0.002], [1, d * 0.005], [0.2, d * 0.006]], "#121216"); // 바람을 누르는 에어로 날개
      x.shadowBlur = 0; poly([[0, -0.015], [0.5, -0.008], [0.64, -0.004], [0.64, 0.004], [0.5, 0.008], [0, 0.015]], "#1a1a1f"); // 팔
      x.strokeStyle = "rgba(205,215,235,.34)"; x.lineWidth = 1.1; x.beginPath(); x.moveTo(0.02 * L, d * -0.013 * L); x.lineTo(0.6 * L, d * -0.012 * L); x.lineTo(0.97 * L, d * -0.002 * L); x.stroke();
      x.fillStyle = "#26262c"; x.beginPath(); x.arc(0.6 * L, 0, 0.0125 * L, 0, 7); x.fill();
      x.strokeStyle = wxOf(s) === 1 ? "rgba(200,215,240,.30)" : "rgba(235,240,250,.5)"; x.lineWidth = wxOf(s) === 1 ? 1.4 : 3; x.beginPath(); x.moveTo(0.21 * L, d * 0.0145 * L); x.lineTo(0.995 * L, d * 0.0115 * L); x.stroke(); // 날 앞에 밀려 모인 물·눈
      x.restore(); }
    }
    const wxOf = (s) => s.wx ?? window.driveWx ?? 0, wipe = (s) => { const T = wxOf(s) === 2 ? 6.6 : 4.4; return [(s.tm || 0) % T, T]; };
    function clock([cx, cy, R], p) { // 대시보드 위 시계: 곡이 지난 만큼 한 바퀴
      x.save(); x.beginPath(); x.rect(F.ox, 0, F.iw, cy + R * 0.93); x.clip();
      for (let i = 0; i < 60; i += 1) { const a = (i * Math.PI) / 30, M = i % 5 === 0; x.strokeStyle = M ? "#fff" : "#c9908f"; x.lineWidth = R * (M ? 0.05 : 0.02); x.beginPath(); x.moveTo(cx + Math.cos(a) * R * 0.88, cy + Math.sin(a) * R * 0.88); x.lineTo(cx + Math.cos(a) * R * (M ? 0.7 : 0.8), cy + Math.sin(a) * R * (M ? 0.7 : 0.8)); x.stroke(); }
      const a = p * 2 * Math.PI - Math.PI / 2; x.strokeStyle = "#fff"; x.lineWidth = R * 0.05; x.beginPath(); x.moveTo(cx - Math.cos(a) * R * 0.18, cy - Math.sin(a) * R * 0.18); x.lineTo(cx + Math.cos(a) * R * 0.72, cy + Math.sin(a) * R * 0.72); x.stroke(); x.fillStyle = "#ddd"; x.beginPath(); x.arc(cx, cy, R * 0.08, 0, 7); x.fill(); x.restore();
    }
    const fitText = (s, w, size, min, weight) => { let px = size; x.font = `${weight} ${px}px ${FONT}`; const m = x.measureText(s).width; if (m > w) { px = Math.max(min, (px * w) / m); x.font = `${weight} ${px}px ${FONT}`; } if (x.measureText(s).width <= w) return s; let a = [...s]; while (a.length && x.measureText(a.join("") + "…").width > w) a.pop(); return a.join("").trimEnd() + "…"; };
    let tint = null, tintOf = null; // 앨범 표지를 아주 작게 줄인 것: 액정 뒤에서 번지는 빛
    const lcd = () => { const P = F.lcd, m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], r = (F.lcd[1][0] - F.lcd[0][0]) * 0.02; x.beginPath(); x.moveTo(...m(P[3], P[0])); for (let i = 0; i < 4; i++) x.arcTo(...P[i], ...P[(i + 1) % 4], r); x.closePath(); };
    function glassTop(s, cam) { // 화면을 덮은 어두운 유리: 빛 반사, 파인 테두리
      const [[l, t], [r0], [r1, b], [l1]] = F.lcd, W = r0 - l, H = b - t, sx = (cam ? Math.max(-400, Math.min(400, cam.x + cam.w / 2 - F.w / 2)) : 0) * 0.22, lamp = Math.exp(-(((((s.d / 0.02) % 1) - 0.93) * 8) ** 2));
      x.save(); lcd(); x.clip();
      x.fillStyle = "rgba(7,9,14,.13)"; x.fillRect(l, t, W, H); // 스모크 유리
      let q = x.createLinearGradient(l, t, l, t + H * 0.62); q.addColorStop(0, "rgba(190,205,235,.105)"); q.addColorStop(1, "rgba(190,205,235,.012)"); x.fillStyle = q; // 앞유리 하늘이 비스듬히 비친다
      x.beginPath(); x.moveTo(l, t); x.lineTo(l + W * 0.64 - sx, t); x.quadraticCurveTo(l + W * 0.47 - sx, t + H * 0.5, l + W * 0.36 - sx, b); x.lineTo(l, b); x.fill();
      x.beginPath(); x.moveTo(l + W * 0.70 - sx, t); x.lineTo(l + W * 0.735 - sx, t); x.quadraticCurveTo(l + W * 0.56 - sx, t + H * 0.5, l + W * 0.45 - sx, b); x.lineTo(l + W * 0.425 - sx, b); x.quadraticCurveTo(l + W * 0.53 - sx, t + H * 0.5, l + W * 0.70 - sx, t); x.fill();
      const wx0 = l + W * (0.86 - 0.12 * lamp) - sx, wy = t + H * 0.1; q = x.createRadialGradient(wx0, wy, 0, wx0, wy, W * 0.36); q.addColorStop(0, `rgba(255,178,92,${(0.06 + 0.10 * lamp).toFixed(3)})`); q.addColorStop(1, "rgba(255,178,92,0)"); x.fillStyle = q; x.fillRect(l, t, W, H); // 가로등이 지나가며 스친다
      x.shadowColor = "rgba(0,0,0,.95)"; x.shadowBlur = 9 * x.getTransform().a; x.lineWidth = 3; x.strokeStyle = "#000"; lcd(); x.stroke(); x.shadowBlur = 0; // 안으로 파인 그림자
      x.restore(); q = x.createLinearGradient(0, t, 0, b); q.addColorStop(0, "rgba(255,255,255,.05)"); q.addColorStop(0.75, "rgba(255,255,255,.10)"); q.addColorStop(1, "rgba(255,244,232,.42)"); lcd(); x.strokeStyle = q; x.lineWidth = 0.8; x.stroke(); // 유리 모서리
    }
    function screen(s, cam) {
      { // 유리 전체가 까맣고, 그 안에서 화면이 빛난다
        const [[l, t], [r0], [, b]] = F.lcd, W = r0 - l, H = b - t; x.save(); lcd(); x.clip(); x.fillStyle = "#030305"; x.fillRect(l, t, W, H);
        if (s.cover && tintOf !== s.cover) { tintOf = s.cover; tint ??= document.createElement("canvas"); tint.width = 6; tint.height = 4; try { tint.getContext("2d").drawImage(s.cover, 0, 0, 6, 4); } catch (_) {} }
        x.imageSmoothingEnabled = true; x.imageSmoothingQuality = "high"; if (s.cover && tint && !s.intro) { x.globalAlpha = 0.20; x.drawImage(tint, l - W * 0.1, t - H * 0.1, W * 1.2, H * 1.2); x.globalAlpha = 1; }
        const g = x.createRadialGradient(l + W / 2, t + H * 0.48, H * 0.2, l + W / 2, t + H * 0.48, W * 0.56); g.addColorStop(0, "rgba(26,29,40,.42)"); g.addColorStop(0.7, "rgba(9,10,15,.35)"); g.addColorStop(1, "rgba(2,2,4,.85)"); x.fillStyle = g; x.fillRect(l, t, W, H); x.restore();
      }
      const [x0, y0, w, h0] = F.scr, k = w / 288, h = h0 / k; x.save(); x.translate(x0, y0); x.scale(k, k);
      let q;
      if (s.crash) { // 사고 뒤: 비상등 안내
        const lit = s.haz; x.textAlign = "center"; x.textBaseline = "alphabetic"; x.lineJoin = "round"; x.strokeStyle = lit ? "#ff3326" : "#5a1713"; if (lit) { x.shadowColor = "#ff2a18"; x.shadowBlur = 14; } for (const [r, w] of [[34, 5], [17, 3.5]]) { x.lineWidth = w; x.beginPath(); for (let i = 0; i < 3; i++) x.lineTo(144 + Math.sin(i * 2.0944) * r, 48 - Math.cos(i * 2.0944) * r); x.closePath(); x.stroke(); } x.shadowBlur = 0;
        x.fillStyle = "#f1f2f5"; x.font = `700 17px ${FONT}`; x.fillText("비상등 작동 중", 144, 98); x.fillStyle = "#9a9ca5"; x.font = `500 11.5px ${FONT}`; x.fillText(s.crash > 3.2 ? "‘다시 출발’을 누르면 노래가 이어져요" : "충돌 감지", 144, 118);
      } else if (s.intro > 0) { // 시동: 자동차 옆선과 turbo
        x.globalAlpha = Math.min(1, s.intro * 4, (1 - s.intro) * 6 + 0.05); x.strokeStyle = "#e9edf2"; x.lineCap = "round"; const L = 330, on = Math.min(1, (1 - s.intro) * 2.2);
        x.setLineDash([L * on, L]); x.lineWidth = 2.4; x.stroke(new Path2D("M46 66C68 55 92 53 112 51C130 34 146 27 172 26C200 26 220 36 238 46C250 48 254 54 256 61")); x.lineWidth = 1; x.stroke(new Path2D("M118 51C134 38 148 32 170 32C188 32 202 37 214 45C184 49 150 51 118 51")); x.setLineDash([]);
        turbo(x, 146, 98, 92, "#f2f4f7"); x.globalAlpha = 1;
      } else {
        x.save(); x.beginPath(); x.roundRect(6, 8, 84, 84, 5); x.clip(); if (s.cover) { const i = s.cover, m = Math.min(i.naturalWidth, i.naturalHeight); x.drawImage(i, (i.naturalWidth - m) / 2, (i.naturalHeight - m) / 2, m, m, 6, 8, 84, 84); } else { x.fillStyle = "#1a1b20"; x.fillRect(6, 8, 84, 84); } x.restore();
        x.textAlign = "left"; x.textBaseline = "alphabetic"; x.fillStyle = "#f1f2f5"; x.fillText(fitText(s.title || "", 180, 23, 15, 700), 102, 30); x.fillStyle = "#9a9ca5"; x.fillText(fitText(s.producer ? "Producer. " + s.producer : "Bunny Player", 180, 11.5, 9, 400), 103, 47);
        q = x.createLinearGradient(0, 92, 0, 54); q.addColorStop(0, "#a01522"); q.addColorStop(1, "#ff6a4a"); x.fillStyle = q;
        for (let i = 0; i < 24; i++) { const u = (i / 23) * 11, j = Math.floor(u), z = s.sp[j] * (1 - u + j) + (s.sp[j + 1] || 0) * (u - j), b = 2 + z ** 2.4 * 38; x.fillRect(103 + i * 7.4, 92 - b, 5, b); }
        const p = s.dur ? Math.min(1, s.t / s.dur) : 0; x.fillStyle = "rgba(255,255,255,.15)"; x.fillRect(6, 107, 276, 3); x.fillStyle = "#e8303a"; x.fillRect(6, 107, 276 * p, 3); x.beginPath(); x.arc(6 + 276 * p, 108.5, 4, 0, 7); x.fillStyle = "#fff"; x.fill();
        x.fillStyle = "#9a9ca5"; x.font = `500 10.5px ${FONT}`; x.fillText(mm(s.t || 0), 6, 126); x.textAlign = "right"; x.fillText(mm(s.dur || 0), 282, 126); x.textAlign = "center";
        if (s.note) x.fillText(s.note, 144, 126);
        else PADS.forEach((n, i) => { // 아랫줄 단추: 좋아요 · 공유 · 녹화 · 곡 목록
          const X = 144 + (i - 2) * 40, lit = n === "like" && s.liked, cnt = n === "like" && s.likes != null, z = 0.64;
          if (s.press === n) { x.fillStyle = "rgba(255,255,255,.16)"; x.beginPath(); x.roundRect(X - 18, 113, 36, 19, 5); x.fill(); }
          x.save(); x.translate(X - 12 * z - (cnt ? 7 : 0), 122.5 - 12 * z); x.scale(z, z); x.lineWidth = 2.1; x.lineCap = x.lineJoin = "round"; x.strokeStyle = lit ? "#ff4038" : "#c9ccd3"; if (lit) { x.fillStyle = "#ff4038"; x.fill(ICON.like); } x.stroke(ICON[n === "wx" ? "wx" + wxOf(s) : n]); x.restore();
          if (cnt) { x.fillStyle = "#c9ccd3"; x.font = `600 10px ${FONT}`; x.textAlign = "left"; x.fillText(fitText(String(s.likes), 20, 10, 6, 600), X + 3, 126); }
        });
      }
      x.restore(); glassTop(s, cam);
    }
    // 앞유리 HUD: 계기판 아래에서 비춘 빛처럼 위가 살짝 넓고, 유리 두 겹 때문에 흐린 그림자가 하나 더 생긴다
    const hc = document.createElement("canvas"), hx = hc.getContext("2d"); let hudKey = "";
    function hud(s, k) { // 가사: 옅은 유리판 위의 주황 글씨
      const [cx, cy, size, max] = F.hud, W = max + 60, H = size * 2.2, line = s.line || "", key = line + "|" + k, S = Math.min(k * 1.25, 4);
      if (key !== hudKey) {
        hudKey = key; const w = Math.ceil(W * S), h = Math.ceil(H * S); if (hc.width !== w || hc.height !== h) { hc.width = w; hc.height = h; } else { hx.setTransform(1, 0, 0, 1, 0, 0); hx.shadowBlur = 0; hx.clearRect(0, 0, w, h); }
        hx.setTransform(S, 0, 0, S, 0, 0); hx.textAlign = "center"; hx.textBaseline = "middle";
        if (line) {
          let px = size; hx.font = `700 ${px}px ${FONT}`; let m = hx.measureText(line).width; if (m > max) { px *= max / m; hx.font = `700 ${px}px ${FONT}`; m = max; }
          hx.shadowColor = "rgba(255,92,20,.95)"; hx.shadowBlur = size * 0.42 * S; hx.fillStyle = "rgba(255,92,20,.85)"; hx.fillText(line, W / 2, H / 2); hx.shadowBlur = size * 0.14 * S; hx.fillStyle = "#ffb072"; hx.fillText(line, W / 2, H / 2); hx.shadowBlur = 0;
          const pw = Math.min(W - 4, m + size * 1.1), g = hx.createLinearGradient(0, H * 0.12, 0, H * 0.88); g.addColorStop(0, "rgba(150,175,210,.13)"); g.addColorStop(1, "rgba(150,175,210,.04)"); hx.beginPath(); hx.roundRect((W - pw) / 2, H * 0.12, pw, H * 0.76, size * 0.3); hx.fillStyle = g; hx.fill(); hx.strokeStyle = "rgba(190,210,235,.2)"; hx.lineWidth = 1; hx.stroke();
        }
      }
      const n = 60, top = cy - H / 2 - size * 0.25, a = s.hudA ?? 1; x.save(); x.globalCompositeOperation = "lighter"; x.imageSmoothingEnabled = true;
      for (const [dy, al] of [[size * 0.1, 0.13], [0, 0.72]]) { x.globalAlpha = al * a; for (let i = 0; i < n; i++) { const w = W * (1.03 - (0.06 * i) / n); x.drawImage(hc, 0, (hc.height * i) / n, hc.width, hc.height / n, cx - w / 2, top + (H * i) / n + dy, w, H / n); } }
      x.restore();
    }
    // 도로 위 HUD: 왼쪽 속도·제한속도, 가운데 앞차와 흐르는 차선, 오른쪽 다음 곡과 남은 시간
    const nc = document.createElement("canvas"), nx = nc.getContext("2d"), NW = 660, NH = 170; let navKey = "";
    const CAR = new Path2D("M-13 -2L-9.5 -11Q-9 -12.5 -7 -12.5H7Q9 -12.5 9.5 -11L13 -2Q15.5 -1 15.5 2V9H-15.5V2Q-15.5 -1 -13 -2ZM-10.5 -3H10.5L8 -10.2H-8ZM-14 9H-9V12.5H-14ZM9 9H14V12.5H9Z");
    function nav(s, k) {
      const [cx, cy, z] = F.nav, K = Math.min(k * z * 1.2, 4), kmh = Math.round(s.kmh), left = Math.max(0, Math.ceil((s.dur || 0) - (s.t || 0))), p = s.dur ? Math.min(1, s.t / s.dur) : 0, lv = Math.round((s.lv || 0) * 24) / 24, gear = !s.playing ? "PARK" : s.slip > 0.35 ? "SLIP" : s.boost > 0 ? "BOOST" : s.sport ? "SPORT" : "DRIVE", over = kmh > 80, warn = kmh > 300 ? 1 + (Math.floor((s.tm || 0) * 3.4) % 2) : 0;
      const key = [kmh, warn, left, lv, gear, s.next, k].join("|");
      if (key !== navKey) {
        navKey = key; const w = Math.ceil(NW * K), h = Math.ceil(NH * K); if (nc.width !== w || nc.height !== h) { nc.width = w; nc.height = h; } else { nx.setTransform(1, 0, 0, 1, 0, 0); nx.clearRect(0, 0, w, h); }
        nx.setTransform(K, 0, 0, K, (NW / 2) * K, 130 * K); nx.lineCap = "round"; nx.lineJoin = "round"; nx.textBaseline = "alphabetic";
        const glow = (c, b) => { nx.shadowColor = c; nx.shadowBlur = b * K; };
        // 양쪽으로 날개처럼 올라가는 막대: 왼쪽 소리 크기, 오른쪽 곡 진행
        for (const [d, v] of [[-1, lv], [1, p]]) {
          const arc = () => { nx.beginPath(); nx.moveTo(d * 62, 4); nx.lineTo(d * 252, 1); nx.quadraticCurveTo(d * 284, -1, d * 300, -46); }, g = nx.createLinearGradient(d * 62, 0, d * 300, 0); g.addColorStop(0, "#5fe08a"); g.addColorStop(0.6, "#ffe14a"); g.addColorStop(1, "#ff5a2a");
          nx.shadowBlur = 0; nx.setLineDash([]); nx.strokeStyle = "rgba(190,240,255,.28)"; nx.lineWidth = 3; arc(); nx.stroke(); if (v > 0.01) { glow("rgba(255,210,70,.8)", 5); nx.strokeStyle = g; nx.lineWidth = 5; nx.setLineDash([302 * v, 400]); arc(); nx.stroke(); nx.setLineDash([]); }
        }
        glow(warn ? "rgba(255,40,24,1)" : "rgba(140,255,190,.75)", warn === 1 ? 14 : 5); nx.fillStyle = warn === 1 ? "#ff4a38" : warn ? "#ff9a8c" : "#eafff2"; nx.textAlign = "right"; // 300 을 넘으면 붉게 깜빡인다
         nx.font = `700 58px ${FONT}`; nx.fillText(kmh, -172, -18); nx.textAlign = "left"; nx.font = `600 19px ${FONT}`; nx.fillStyle = warn ? "#ff9a8c" : "#a8f5c5"; nx.fillText("km/h", -166, -19);
        // 제한속도 표지 (강변북로·올림픽대로 80)
        glow(over ? "rgba(255,50,40,1)" : "rgba(255,50,40,.5)", over ? 9 : 4); nx.fillStyle = "rgba(15,10,12,.55)"; nx.strokeStyle = "#ff4438"; nx.lineWidth = 4.5; nx.beginPath(); nx.arc(-143, -57, 17, 0, 7); nx.fill(); nx.stroke(); nx.shadowBlur = 0; nx.fillStyle = "#fff"; nx.textAlign = "center"; nx.font = `700 17px ${FONT}`; nx.fillText("80", -143, -51);
        // 다음 곡: 화살표와 제목, 남은 시간
        glow("rgba(255,120,30,.85)", 6); nx.fillStyle = "#ff9a4a"; nx.beginPath(); [[136, -58], [153, -38], [142.5, -38], [142.5, -14], [129.5, -14], [129.5, -38], [119, -38]].forEach((q, i) => (i ? nx.lineTo(...q) : nx.moveTo(...q))); nx.closePath(); nx.fill();
        glow("rgba(140,255,190,.6)", 4); nx.textAlign = "left"; nx.fillStyle = "#eafff2"; nx.font = `700 34px ${FONT}`; nx.fillText(mm(left), 164, -17);
        const cut = (t, w) => { if (nx.measureText(t).width <= w) return t; let a = [...t]; while (a.length && nx.measureText(a.join("") + "…").width > w) a.pop(); return a.join("").trimEnd() + "…"; };
        nx.font = `600 20px ${FONT}`; nx.fillStyle = "#ffd9a8"; nx.fillText(cut(s.next ? s.next : "남은 시간", 160), 164, -52);
        glow("rgba(80,230,255,.8)", 4); nx.textAlign = "center"; nx.fillStyle = (s.sport || s.boost > 0 || s.slip > 0.35) && s.playing ? "#ff8a5a" : "#7fefff"; nx.font = `700 17px ${FONT}`; nx.fillText(gear, 0, 24); nx.strokeStyle = nx.fillStyle; nx.lineWidth = 2.5; for (const d of [-1, 1]) { nx.beginPath(); nx.moveTo(d * 38, 8); nx.lineTo(d * 47, 17); nx.lineTo(d * 38, 26); nx.stroke(); } nx.shadowBlur = 0;
      }
      x.save(); x.globalCompositeOperation = "lighter"; x.lineCap = "round";
      // 차선 안내: 소실점에서 다가오는 띠. 박자가 셀수록 밝다
      const [vx, vy] = F.vp, y1 = cy - 4 * z, y0 = vy + (y1 - vy) * 0.2, Y = y1 - vy, c = (y) => vx + ((cx - vx) * (y - vy)) / Y, hw = (y) => (62 * z * (y - vy)) / Y + 1, beat = s.playing ? 0.3 + 0.3 * (s.n[1] || 0) : 0.25; // 유리에 비친 빛이라 길이 비쳐 보이게
      x.strokeStyle = "rgba(225,255,240,.45)"; x.lineWidth = 2 * z; for (const d of [-1, 1]) { x.beginPath(); x.moveTo(c(y0) + d * hw(y0) * 1.35, y0); x.lineTo(c(y1) + d * hw(y1) * 1.35, y1); x.stroke(); }
      const N = 5, ph = ((s.d || 0) / 0.0095) % 1;
      for (let i = 0; i < N; i++) { const e = (i + ph) / N, f = 0.24 + 0.76 * e ** 1.7, a = vy + Y * f, b = vy + Y * Math.min(1, f + 0.035 + 0.07 * f), q = 1 - e; x.globalAlpha = beat * Math.min(1, e * 5, (1 - e) * 4); x.fillStyle = `rgb(${Math.round(70 + 185 * q)},${Math.round(235 - 10 * q)},${Math.round(130 - 70 * q)})`; x.beginPath(); x.moveTo(c(a) - hw(a), a); x.lineTo(c(a) + hw(a), a); x.lineTo(c(b) + hw(b), b); x.lineTo(c(b) - hw(b), b); x.fill(); }
      x.globalCompositeOperation = "source-over"; x.globalAlpha = 1; // 밝은 노면 위에서도 읽히게 글자 뒤를 살짝 어둡게
      for (const d of [-1, 1]) { const ex = cx + d * 185 * z, ey = cy - 36 * z; x.save(); x.translate(ex, ey); x.scale(1, 0.42); const g = x.createRadialGradient(0, 0, 0, 0, 0, 150 * z); g.addColorStop(0, "rgba(4,6,12,.42)"); g.addColorStop(0.55, "rgba(4,6,12,.26)"); g.addColorStop(1, "rgba(4,6,12,0)"); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 150 * z, 0, 7); x.fill(); x.restore(); }
      for (const [dy, al] of [[3 * z, 0.12], [0, 0.7]]) { x.globalAlpha = al; x.drawImage(nc, cx - (NW / 2) * z, cy - 130 * z + dy, NW * z, NH * z); }
      // 앞차
      const cs = z * 1.05, ay = vy + Y * 0.3; x.globalAlpha = 0.6; x.translate(c(ay), ay - 6 * cs); x.scale(cs, cs); x.fillStyle = "#dffcff"; x.fill(CAR, "evenodd"); x.fillStyle = `rgba(255,60,50,${0.55 + 0.45 * (s.n[1] || 0)})`; x.fillRect(-14, 1, 6, 3); x.fillRect(8, 1, 6, 3);
      x.restore();
    }
    function buttons(s) {
      const z = F.bs, tri = (cx, cy, d) => { x.beginPath(); x.moveTo(cx - d * 2.2 * z, cy - 3.2 * z); x.lineTo(cx + d * 2.2 * z, cy); x.lineTo(cx - d * 2.2 * z, cy + 3.2 * z); x.fill(); };
      F.btn.forEach(([bx, by], i) => {
        if (s.press === ["prev", "play", "next"][i]) { x.fillStyle = "rgba(0,0,0,.38)"; x.beginPath(); x.roundRect(bx - 14 * z, by - 7 * z, 28 * z, 14 * z, 2.5 * z); x.fill(); }
        x.fillStyle = "#141416"; if (i === 1) { if (s.playing) { x.fillRect(bx - 3 * z, by - 3.2 * z, 2 * z, 6.4 * z); x.fillRect(bx + z, by - 3.2 * z, 2 * z, 6.4 * z); } else { x.beginPath(); x.moveTo(bx - 2.6 * z, by - 3.6 * z); x.lineTo(bx + 3.4 * z, by); x.lineTo(bx - 2.6 * z, by + 3.6 * z); x.fill(); } } else { const d = i ? 1 : -1; tri(bx - 2.2 * z, by, d); tri(bx + 2.2 * z, by, d); }
      });
      F.knob.forEach(([cx, cy, r], i) => { const v = i ? (s.speed - 0.5) / 1.5 : s.vol, a = (0.75 + 1.5 * v) * Math.PI, c = Math.cos(a), n = Math.sin(a); x.lineCap = "round"; x.strokeStyle = "rgba(255,58,42,.35)"; x.lineWidth = r * 0.24; x.beginPath(); x.moveTo(cx + c * r * 0.3, cy + n * r * 0.3); x.lineTo(cx + c * r * 0.6, cy + n * r * 0.6); x.stroke(); x.strokeStyle = "#ff4a38"; x.lineWidth = r * 0.11; x.stroke(); });
    }
    function gear(s) { // 봉은 아래가 붙어 있고 위로 갈수록 많이 움직인다
      const [lx, ly, w, h] = F.lever, n = 24, iw = lever.naturalWidth, ih = lever.naturalHeight, dx = (s.gx || 0) * w * 0.2, dy = (s.gy || 0) * h * 0.085;
      x.save(); x.globalAlpha = 0.35; x.fillStyle = "#000"; x.filter = "none"; x.beginPath(); x.ellipse(lx + w / 2 + dx * 0.6 + w * 0.1, ly + h * 0.62, w * 0.42, h * 0.32, 0, 0, 7); x.fill(); x.restore();
      for (let i = 0; i < n; i++) { const f = 1 - i / n, f2 = 1 - (i + 1) / n, y = ly + (h * i) / n + dy * f, y2 = ly + (h * (i + 1)) / n + dy * f2; x.drawImage(lever, 0, (ih * i) / n, iw, ih / n, lx + dx * f, y, w, y2 - y + 0.6); }
      // 단 표시: P 멈춤 · D 재생 · S 스포트
      const gx = lx + w * (view === "p" ? 1.5 : 1.55), gy = ly + h * 0.62, z = w * 0.17; x.textAlign = "center"; x.textBaseline = "middle"; x.font = `700 ${z}px ${FONT}`;
      ["P", "D", "S"].forEach((c, i) => { const on = c === (s.playing ? (s.sport ? "S" : "D") : "P"); x.fillStyle = on ? "#ff4a38" : "rgba(214,216,220,.32)"; if (on) { x.shadowColor = "#ff4a38"; x.shadowBlur = 8; } x.fillText(c, gx, gy + i * z * 1.45); x.shadowBlur = 0; });
    }
    function weather(s) { // 기어 아래 원래 있던 버튼 줄에 넣는다: 맑음 · 비 · 눈. 고른 것에 불이 들어온다
      F.wxb.forEach(([X, Y, w, h], i) => {
        const on = wxOf(s) === i, dn = s.press === "wx" + i, z = (h * 0.86) / 24, q = x.createLinearGradient(0, Y, 0, Y + h); q.addColorStop(0, dn ? "#0f0d0d" : "#2b2726"); q.addColorStop(0.18, dn ? "#131111" : "#221f1e"); q.addColorStop(1, dn ? "#1a1716" : "#181514");
        x.fillStyle = q; x.beginPath(); x.roundRect(X, Y, w, h, 1.6); x.fill(); x.strokeStyle = "rgba(255,240,230,.13)"; x.lineWidth = 0.7; x.beginPath(); x.moveTo(X + 1.5, Y + 0.5); x.lineTo(X + w - 1.5, Y + 0.5); x.stroke();
        if (on) { const g = x.createRadialGradient(X + w / 2, Y + h / 2, 0, X + w / 2, Y + h / 2, w * 0.6); g.addColorStop(0, "rgba(255,60,30,.30)"); g.addColorStop(1, "rgba(255,60,30,0)"); x.fillStyle = g; x.fillRect(X, Y, w, h); }
        x.save(); x.translate(X + w / 2 - 12 * z, Y + h / 2 - 12 * z); x.scale(z, z); x.lineWidth = 2.3; x.lineCap = x.lineJoin = "round"; x.strokeStyle = on ? "#ff7a58" : "#dcdad8"; if (on) { x.shadowColor = "#ff3a20"; x.shadowBlur = 8; } x.stroke(ICON["wx" + i]); x.restore();
      });
    }
    function steer(s) { // 핸들: 테두리와 가운데의 중심이 조금 달라(비스듬히 본 모양) 고리로 나누어 돌린다. 크락션·부스터도 함께 돈다
      const a = s.steer || 0, [wx, wy, ww, wh] = F.wheel, [cx, cy, rx, ry] = F.rim, [hx, hy, hr] = F.horn, put = () => x.drawImage(wheel, wx, wy, ww, wh), about = (X, Y, f) => { x.save(); x.translate(X, Y); x.scale(rx, ry); x.rotate(a); x.scale(1 / rx, 1 / ry); x.translate(-X, -Y); f(); x.restore(); };
      const all = () => { if (Math.abs(a) < 0.002) return put(); const N = Math.min(26, 4 + Math.ceil((Math.hypot(hx - cx, hy - cy) * 2 * Math.abs(Math.sin(a / 2))) / 1.1)); // 많이 돌릴수록 잘게
        for (let i = 0; i <= N; i++) { const o = i ? 0.8 - (0.42 * (i - 1)) / (N - 1) : 1.08, q = i === N ? 0 : 0.8 - (0.42 * i) / (N - 1) - 0.03, f = i ? 1 - (i - 0.5) / (N - 0.5) : 1, X = i === N ? hx : hx + (cx - hx) * f, Y = i === N ? hy : hy + (cy - hy) * f;
          x.save(); x.beginPath(); x.ellipse(X, Y, rx * o, ry * o, 0, 0, 7); if (q) { x.moveTo(X + rx * q, Y); x.ellipse(X, Y, rx * q, ry * q, 0, 0, 7); } x.clip("evenodd"); about(X, Y, put); x.restore(); } };
      all(); const lamp = Math.exp(-(((((s.d / 0.02) % 1) - 0.93) * 8) ** 2)); if (lamp > 0.15) { x.save(); x.globalCompositeOperation = "lighter"; x.globalAlpha = 0.13 * lamp; all(); x.restore(); } // 가로등이 스칠 때 살짝 밝아진다
      about(hx, hy, () => {
        if (s.horn) { const k = 0.975; x.save(); x.beginPath(); x.arc(hx, hy, hr, 0, 7); x.clip(); x.fillStyle = "#050505"; x.fillRect(hx - hr, hy - hr, hr * 2, hr * 2); x.translate(hx, hy + 1); x.scale(k, k); x.translate(-hx, -hy); put(); x.fillStyle = "rgba(0,0,0,.16)"; x.fillRect(hx - hr, hy - hr, hr * 2, hr * 2); x.restore(); }
        booster(s);
      });
    }
    // 사고: 깨진 앞유리 (부딪힌 자리마다 한 번만 그려 둔다), 튀는 유리 조각, 김
    const rnd = (n) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
    const HITS = [[1.0, 0.30, 0.62], [1.62, 0.74, 0.40], [2.3, 0.52, 0.80]]; // 시각, 자리
    // 금 간 유리의 지도: 빨강·초록은 조각마다 빛이 꺾이는 방향, 파랑은 금의 밝기. white 면 흰 선만 (WebGL 이 안 되는 기기)
    function web(white) {
      const Z = white ? 1 : 1.5, H = F.glass[1] + F.glass[3] + 50, c = document.createElement("canvas"); c.width = Math.round(F.iw * Z); c.height = Math.round(H * Z); const g = c.getContext("2d"), D = F.w; g.scale(Z, Z); g.translate(-F.ox, 0); g.lineCap = "round";
      if (!white) { g.fillStyle = "rgb(128,128,0)"; g.fillRect(F.ox, 0, F.iw, H); }
      const C = HITS.map(([, u, v]) => [u * F.w, F.glass[1] + F.glass[3] * v]), mine = (n, x0, y0, m = 1) => { const d = Math.hypot(x0 - C[n][0], y0 - C[n][1]); return C.every((q, i) => i === n || d <= Math.hypot(x0 - q[0], y0 - q[1]) * m); };
      const nets = C.map(([X, Y], n) => { const K = [31, 27, 35][n], L = 15, P = []; for (let i = 0; i < K; i++) { let a = ((i + 0.9 * (rnd(n * 99 + i) - 0.5)) / K) * Math.PI * 2, bend = (rnd(i * 3 + n) - 0.5) * 0.05; const l = []; for (let j = 0; j <= L; j++) { a += bend + (rnd(n * 7 + i * 31 + j) - 0.5) * 0.045; const q = 3 + D * 1.15 * (j / L) ** 2.7 * (0.78 + 0.44 * rnd(i * 17 + j * 5 + n)); l.push([X + Math.cos(a) * q, Y + Math.sin(a) * q * 0.86]); } P.push(l); } return [P, K, L]; });
      if (!white) nets.forEach(([P, K, L], n) => { for (let i = 0; i < K; i++) for (let j = 0; j < L; j++) { const A = P[i], B = P[(i + 1) % K], mx = (A[j][0] + B[j + 1][0]) / 2, my = (A[j][1] + B[j + 1][1]) / 2; if (!mine(n, mx, my)) continue; // 가까울수록 많이 어긋난다
        const e = Math.max(0.05, 0.62 * (1 - j / L) ** 1.6) * (0.35 + 0.65 * rnd(i * 13 + j * 71 + n)), a = rnd(i * 41 + j * 19 + n * 3) * 7; g.fillStyle = `rgb(${Math.round(128 + 127 * e * Math.cos(a))},${Math.round(128 + 127 * e * Math.sin(a))},0)`; g.beginPath(); g.moveTo(...A[j]); g.lineTo(...A[j + 1]); g.lineTo(...B[j + 1]); g.lineTo(...B[j]); g.fill(); } });
      g.globalCompositeOperation = "lighter"; const seg = (a, b, v, w) => { const t = Math.atan2(b[1] - a[1], b[0] - a[0]), q = v * (0.30 + 0.70 * Math.abs(Math.cos(t - 0.9)) ** 3); g.strokeStyle = white ? `rgba(225,238,248,${q.toFixed(3)})` : `rgb(0,0,${Math.round(255 * Math.min(1, q))})`; g.lineWidth = w; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); }; // 금은 놓인 각도에 따라 빛나거나 거의 안 보인다
      const crack = (l, n, v, w) => { for (let j = 0; j < l.length - 1; j++) { const [a, b] = [l[j], l[j + 1]], m = 5; if (j > 2 && !mine(n, b[0], b[1], 1.18)) return; let p = a; for (let k = 1; k <= m; k++) { const t = k / m, h = Math.hypot(b[0] - a[0], b[1] - a[1]) * 0.018, q = k === m ? b : [a[0] + (b[0] - a[0]) * t + (rnd(j * 9 + k + a[0]) - 0.5) * h, a[1] + (b[1] - a[1]) * t + (rnd(j * 5 + k + a[1]) - 0.5) * h]; seg(p, q, v * (0.45 + 0.75 * rnd(k + j * 7 + a[0])), w * (1.15 - (0.6 * j) / l.length)); p = q; } } };
      nets.forEach(([P, K, L], n) => { const [X, Y] = C[n];
        P.forEach((l, i) => { crack(rnd(i + n * 5) > 0.45 ? l : l.slice(0, 6 + Math.floor(rnd(i * 2) * 5)), n, 0.95, 1.25); if (rnd(i * 7 + n) > 0.55) { const j = 5 + Math.floor(rnd(i) * 5), a = l[j], d = Math.atan2(l[j + 1][1] - a[1], l[j + 1][0] - a[0]) + (rnd(i * 9) > 0.5 ? 0.5 : -0.5), q = D * (0.05 + 0.16 * rnd(i * 4)); crack([a, [a[0] + Math.cos(d) * q * 0.5, a[1] + Math.sin(d) * q * 0.5], [a[0] + Math.cos(d * 0.96) * q, a[1] + Math.sin(d * 0.96) * q]], n, 0.7, 0.8); } }); // 방사 금과 곁가지
        for (let j = 1; j < L - 1; j++) for (let i = 0; i < K; i++) if (rnd(i * 5 + j * 29 + n * 11) > 0.10 + 0.95 * (j / L) ** 1.1) { const a = P[i][j], b = P[(i + 1) % K][j]; if (mine(n, a[0], a[1], 1.1)) crack([a, [(a[0] + b[0]) / 2 * 0.985 + X * 0.015, (a[1] + b[1]) / 2 * 0.985 + Y * 0.015], b], n, 0.75, 0.85); } // 거미줄 모양 금
        for (let i = 0; i < 900; i++) { const a = rnd(i + n * 40) * 7, q = D * 0.05 * rnd(i * 2.3 + n) ** 1.9, b = rnd(i * 6.7) * 7, z = 0.6 + 2.6 * rnd(i * 4.1), t = [X + Math.cos(a) * q, Y + Math.sin(a) * q * 0.86]; seg(t, [t[0] + Math.cos(b) * z, t[1] + Math.sin(b) * z], 0.75 * rnd(i * 9), 0.8); } }); // 부딪힌 자리는 가루가 된다
      return c;
    }
    const grow = (e) => (e <= 0 ? 0 : F.w * (0.42 * (1 - Math.exp(-e * 26)) + 0.10 * e) + 90);
    function crackUp(s) { // 셰이더에 금의 자리와 번진 만큼을 알린다
      const C = s.crash || 0; if (C && !cracked) { cracked = true; G.activeTexture(G.TEXTURE4); G.texImage2D(G.TEXTURE_2D, 0, G.RGBA, G.RGBA, G.UNSIGNED_BYTE, web(false)); }
      HITS.forEach(([at, u, v], n) => { const e = C - at; G.uniform4f(U("K" + "abc"[n]), u * F.w, F.glass[1] + F.glass[3] * v, n === 2 && e > 0 ? 300 + e * 9000 : grow(e), 0); });
      G.uniform4f(U("Ho"), HITS[2][1] * F.w, F.glass[1] + F.glass[3] * 0.52, F.w * 0.215, F.glass[3] * 0.36); G.uniform2f(U("Kh"), F.glass[1] + F.glass[3] + 50, C > HITS[2][0] ? Math.min(1, (C - HITS[2][0]) / 0.16) : 0);
    }
    let webFlat = null;
    function broken(s) { // 앞유리에 그리는 것 (실내 그림 뒤로 간다)
      const C = s.crash || 0; if (dead && C > 1) x.drawImage((webFlat ??= web(true)), F.ox, 0);
      if (C > 2.6) { const a = Math.min(1, (C - 2.6) / 1.5), y = F.glass[1] + F.glass[3]; for (let i = 0; i < 9; i++) { const z = (C * 0.16 + i / 9) % 1, X = F.w * (0.34 + 0.42 * rnd(i * 3)) + Math.sin(C * 0.7 + i) * 30, r = F.w * (0.07 + 0.17 * z), g = x.createRadialGradient(X, y - z * F.glass[3] * 1.05, 0, X, y - z * F.glass[3] * 1.05, r); g.addColorStop(0, `rgba(190,198,208,${(0.17 * a * Math.sin(z * Math.PI)).toFixed(3)})`); g.addColorStop(1, "rgba(190,198,208,0)"); x.fillStyle = g; x.fillRect(X - r, y - z * F.glass[3] * 1.05 - r, r * 2, r * 2); } } // 앞쪽에서 오르는 김
      if (s.haz) { x.globalCompositeOperation = "lighter"; for (const u of [0.04, 0.96]) { const X = u * F.w, y = F.glass[1] + F.glass[3], r = F.w * 0.42, g = x.createRadialGradient(X, y, 0, X, y, r); g.addColorStop(0, "rgba(255,140,20,.42)"); g.addColorStop(1, "rgba(255,120,10,0)"); x.fillStyle = g; x.fillRect(X - r, y - r, r * 2, r * 2); } x.globalCompositeOperation = "source-over"; } // 비상등이 밖을 비춘다
    }
    let mirror = null;
    function shards(s, cam) { // 떨어져 나온 유리 조각: 두께가 있는 판이 공중에서 돌고, 뒤의 화면이 꺾여 비친다. 빛을 정면으로 받는 순간만 번쩍인다
      const C = s.crash || 0; if (C <= 1 || C > 4.4) return; const hh = (cam.w * oc.height) / oc.width;
      mirror ??= document.createElement("canvas"); const mw = Math.ceil(oc.width / 2), mh = Math.ceil(oc.height / 2); if (mirror.width !== mw || mirror.height !== mh) { mirror.width = mw; mirror.height = mh; } { const g = mirror.getContext("2d"); g.clearRect(0, 0, mw, mh); if (!dead) g.drawImage(gc, 0, 0, mw, mh); g.drawImage(oc, 0, 0, mw, mh); }
      x.save(); x.lineJoin = "round"; x.lineCap = "round";
      HITS.forEach(([at, u, v], n) => { const e = C - at, T = 2.0; if (e <= 0 || e > T) return; const N = [26, 26, 44][n], M = [90, 90, 170][n], fade = Math.min(1, (T - e) * 2.5);
        for (let i = 0; i < N + M; i++) { const big = i < N, r1 = rnd(i * 2.7 + n * 13), r2 = rnd(i * 5.1 + n * 7), r3 = rnd(i * 8.3 + n), a = rnd(i + n * 50) * 7, sp = F.w * (0.12 + 1.15 * r1) * (big ? 0.62 : 1), sz = F.w * (big ? 0.014 + 0.040 * r2 ** 1.8 : 0.0012 + 0.0042 * r2 ** 2) * (1 + (big ? 1.9 : 1.2) * e);
          const X = u * F.w + Math.cos(a) * sp * e, Y = F.glass[1] + F.glass[3] * v + Math.sin(a) * sp * 0.75 * e + F.w * 0.42 * e * e; if (X < cam.x - sz * 2 || X > cam.x + cam.w + sz * 2 || Y < cam.y - sz * 2 || Y > cam.y + hh + sz * 2) continue;
          const t1 = r1 * 7 + e * (1.5 + 6 * r3) * (r2 > 0.5 ? 1 : -1), t2 = r2 * 7 + e * (1 + 5 * r1), t3 = r3 * 7 + e * 2 * (r1 - 0.5), c1 = Math.cos(t1), s1 = Math.sin(t1), c2 = Math.cos(t2), s2 = Math.sin(t2), c3 = Math.cos(t3), s3 = Math.sin(t3);
          const pr = (px, py) => { const ya = py * c1, za = py * s1, xa = px * c2 + za * s2; return [X + (xa * c3 - ya * s3), Y + (xa * s3 + ya * c3)]; }, nz = c1 * c2, nx0 = c1 * s2, ny0 = -s1, f = Math.abs(nz), K = big ? 3 + Math.floor(r3 * 3) : 4, long = big ? 1 + 1.7 * rnd(i * 11 + n) : 1, P = [];
          for (let k = 0; k < K; k++) { const q = ((k + 0.7 * (rnd(i * 3 + k * 7 + n) - 0.5)) / K) * Math.PI * 2, h = sz * (0.62 + 0.6 * rnd(i * 7 + k * 5)); P.push(pr(Math.cos(q) * h * long, Math.sin(q) * h / Math.sqrt(long))); }
          const face = () => { x.beginPath(); P.forEach((q) => x.lineTo(...q)); x.closePath(); }, flash = Math.max(0, Math.abs(nx0 * -0.42 + ny0 * 0.55 + nz * 0.72)) ** 26, fres = (1 - f) ** 2.5;
          if (!big) { x.globalAlpha = fade * Math.min(1, 0.10 + 0.25 * fres + 0.95 * flash); x.fillStyle = flash > 0.3 ? "#fffaf0" : "#b9d2da"; face(); x.fill(); continue; }
          const th = sz * 0.042, dx = (nx0 * c3 - ny0 * s3) * th, dy = (nx0 * s3 + ny0 * c3) * th + th * 0.12; // 두께
          x.globalAlpha = fade; for (let k = 0; k < K; k++) { const A = P[k], B = P[(k + 1) % K], g = Math.abs(Math.cos(Math.atan2(B[1] - A[1], B[0] - A[0]) + 0.6)); x.fillStyle = `rgba(${Math.round(30 + 120 * g ** 7)},${Math.round(48 + 122 * g ** 7)},${Math.round(50 + 120 * g ** 7)},.72)`; x.beginPath(); x.moveTo(...A); x.lineTo(...B); x.lineTo(B[0] + dx, B[1] + dy); x.lineTo(A[0] + dx, A[1] + dy); x.fill(); }
          x.save(); face(); x.clip(); const m = 1.10 + 0.22 * r2, R = sz * long * 1.35, q = mw / cam.w, sx = X - nx0 * sz * 1.1 / m - R / m, sy = Y - ny0 * sz * 1.1 / m - R / m; x.drawImage(mirror, (sx - cam.x) * q, (sy - cam.y) * q, (2 * R * q) / m, (2 * R * q) / m, X - R, Y - R, 2 * R, 2 * R); // 꺾여 비친 뒤쪽
          const g = x.createLinearGradient(X - R * 0.7, Y - R * 0.7, X + R * 0.7, Y + R * 0.7), al = 0.05 + 0.42 * fres, w = Math.min(0.92, flash * 1.05); g.addColorStop(0, `rgba(206,226,234,${(al + w * 0.9).toFixed(3)})`); g.addColorStop(0.42, `rgba(170,205,205,${(al * 0.35 + w * 0.35).toFixed(3)})`); g.addColorStop(0.46, `rgba(150,195,190,${(0.03 + w * 0.12).toFixed(3)})`); g.addColorStop(1, `rgba(190,215,220,${(al * 0.6 + w * 0.5).toFixed(3)})`); x.fillStyle = g; x.fillRect(X - R * 2, Y - R * 2, R * 4, R * 4); x.restore();
          for (let k = 0; k < K; k++) { const A = P[k], B = P[(k + 1) % K], q = Math.abs(Math.cos(Math.atan2(B[1] - A[1], B[0] - A[0]) - t3 - 0.8)) ** 5; x.globalAlpha = fade * (0.10 + 0.85 * q); x.strokeStyle = "#f3fbfd"; x.lineWidth = 0.45 + 0.9 * q; x.beginPath(); x.moveTo(...A); x.lineTo(...B); x.stroke(); } // 모서리는 빛을 받는 쪽만 가늘게 빛난다
        } });
      x.restore();
    }
    function hazard(s) { // 계기판의 양쪽 깜빡이
      if (!s.haz) return; const [cx, cy, R] = F.g[1], z = R * 0.17; x.save(); x.fillStyle = "#39ff6a"; x.shadowColor = "#20ff50"; x.shadowBlur = 12; for (const d of [-1, 1]) { const X = cx + d * R * 1.0, Y = cy - R * 0.83; x.beginPath(); [[1.3, 0], [0.1, -1.1], [0.1, -0.5], [-1.1, -0.5], [-1.1, 0.5], [0.1, 0.5], [0.1, 1.1]].forEach((q, i) => x[i ? "lineTo" : "moveTo"](X + d * q[0] * z, Y + q[1] * z)); x.fill(); } x.restore();
    }
    let knob = null; // 핸들 허브 오른쪽 아래의 다이얼: 빗살무늬 금속 테, 검은 유리 얼굴, 가운데 빨간 버튼 (얼굴 반지름 100 으로 한 번만 그려 둔다)
    const dial = () => { if (knob) return knob; knob = document.createElement("canvas"); knob.width = 380; knob.height = 300; const g = knob.getContext("2d"); g.translate(236, 142);
      const D = 74, el = (dx, r) => { g.beginPath(); g.ellipse(dx, -dx * 0.10, r * 0.95, r, 0, 0, 7); }; // 옆에서 비스듬히 본 원통: 왼쪽(허브 쪽)으로 D 만큼 두껍다
      let q = g.createLinearGradient(-190, 0, -60, 0); q.addColorStop(0, "#0b0b0d"); q.addColorStop(0.5, "#1c1c1f"); q.addColorStop(1, "#0a0a0b"); g.fillStyle = q; g.beginPath(); g.moveTo(-222, -52); g.quadraticCurveTo(-140, -78, -70, -84); g.lineTo(-70, 100); g.quadraticCurveTo(-140, 92, -222, 62); g.fill(); // 허브에서 나온 목
      g.save(); g.beginPath(); for (let k = 0; k <= 12; k++) { const dx = -D + (D * k) / 12; g.moveTo(dx + 107, -dx * 0.10); g.ellipse(dx, -dx * 0.10, 105, 111, 0, 0, 7); } g.clip();
      q = g.createLinearGradient(0, -112, 0, 118); for (const [a, c] of [[0, "#8d8f94"], [0.12, "#d9dbe0"], [0.24, "#5c5e63"], [0.5, "#2a2b2e"], [0.72, "#17181a"], [0.9, "#4a4b50"], [1, "#1c1c1f"]]) q.addColorStop(a, c); g.fillStyle = q; g.fillRect(-240, -130, 380, 280);
      g.lineWidth = 1.5; for (const d of [-1, 1]) for (let a = 0; a < 200; a++) { const t = (a / 200) * Math.PI * 2, y0 = Math.sin(t) * 111, x0 = Math.cos(t) * 105, t2 = t + d * 0.42; g.strokeStyle = d > 0 ? "rgba(0,0,0,.62)" : "rgba(255,255,255,.13)"; g.beginPath(); g.moveTo(x0 - D, y0 + D * 0.1); g.lineTo(Math.cos(t2) * 105, Math.sin(t2) * 111); g.stroke(); }
      q = g.createLinearGradient(-D - 106, 0, -60, 0); q.addColorStop(0, "rgba(0,0,0,.85)"); q.addColorStop(0.35, "rgba(0,0,0,.15)"); q.addColorStop(1, "rgba(0,0,0,.25)"); g.fillStyle = q; g.fillRect(-240, -130, 380, 280); g.restore();
      q = g.createLinearGradient(-90, -100, 80, 110); for (const [a, c] of [[0, "#f4f5f8"], [0.2, "#8a8c92"], [0.45, "#2c2d31"], [0.7, "#6d6f75"], [0.85, "#e4e6ea"], [1, "#3a3b3f"]]) q.addColorStop(a, c); el(0, 111); g.fillStyle = q; g.fill(); el(0, 104); g.fillStyle = "#050506"; g.fill(); // 크롬 테
      q = g.createRadialGradient(-30, -50, 8, 0, 0, 104); q.addColorStop(0, "#2a2b30"); q.addColorStop(0.5, "#121316"); q.addColorStop(1, "#08080a"); el(0, 100); g.fillStyle = q; g.fill();
      g.fillStyle = "#f3f3f1"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = `700 25px ${FONT}`; const arc = (t, R, up) => [...t].forEach((c, k) => { const a = (k - (t.length - 1) / 2) * 0.285 * up; g.save(); g.scale(0.95, 1); g.rotate(a); g.translate(0, -R * up); g.fillText(c, 0, 0); g.restore(); }); arc("TURBO", 74, 1); arc("BOOST", 74, -1);
      return knob; };
    function booster(s) { // 터보 부스터: 불이 들어와 있으면 쓸 수 있고, 쓰는 동안 양옆 눈금이 줄어들고, 쓰고 나면 꺼진다
      const [cx, cy, R] = F.bst, b = s.boost || 0, on = b > 0, lit = on || !s.boostUsed, dn = s.bstDown || on, k = R / 111; x.save(); x.translate(cx, cy); x.scale(k, k);
      let q = x.createRadialGradient(-20, 40, 40, -20, 40, 190); q.addColorStop(0, "rgba(0,0,0,.6)"); q.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = q; x.fillRect(-220, -160, 420, 400); x.drawImage(dial(), -236, -142); x.scale(0.95, 1);
      x.lineCap = "butt"; x.lineWidth = 5; for (const d of [-1, 1]) for (let i = 0; i < 4; i++) { const a = (d > 0 ? 0 : Math.PI) + (i - 1.5) * 0.27 * d, live = on && (3 - i + 0.2) / 4 < b; x.strokeStyle = live ? "#ff8a3a" : "rgba(243,243,241,.85)"; x.beginPath(); x.arc(0, 0, 76, a - 0.10, a + 0.10); x.stroke(); }
      x.fillStyle = "#020202"; x.beginPath(); x.arc(0, 0, 50, 0, 7); x.fill(); if (lit) { x.shadowColor = "#ff2418"; x.shadowBlur = (on ? 34 : 13) * x.getTransform().a; } // 빨간 버튼
      q = x.createRadialGradient(-12, dn ? 10 : -16, 4, 0, 0, 46); for (const [a, c] of lit ? (on ? [[0, "#ff9a6a"], [0.5, "#ff3a22"], [1, "#d8140c"]] : [[0, "#ff5a4a"], [0.55, "#ee1f1a"], [1, "#b80d0d"]]) : [[0, "#5c2320"], [0.6, "#3e1413"], [1, "#260b0b"]]) q.addColorStop(a, c); x.fillStyle = q; x.beginPath(); x.arc(0, dn ? 2 : 0, dn ? 42 : 45, 0, 7); x.fill(); x.shadowBlur = 0;
      q = x.createLinearGradient(-60, -100, 30, 40); q.addColorStop(0, "rgba(255,255,255,.17)"); q.addColorStop(0.5, "rgba(255,255,255,.03)"); q.addColorStop(0.51, "rgba(255,255,255,0)"); x.fillStyle = q; x.beginPath(); x.arc(0, 0, 100, 0, 7); x.fill(); x.restore(); // 유리 반사
    }
    function rush(s) { // 부스터를 쓰는 동안: 소실점에서 뻗어 나오는 빛줄기
      const b = s.boost || 0; if (b <= 0) return; const a = Math.min(1, b * 6, (1 - b) * 12), [vx, vy] = F.vp, L = F.w * 0.9; x.save(); x.globalCompositeOperation = "lighter"; x.lineCap = "round";
      for (let i = 0; i < 34; i++) { const h = Math.abs(Math.sin(i * 91.7 + 3)) % 1, g = i * 2.39996 + h, z = (((s.tm || 0) * (1.5 + h) + h * 7) % 1) ** 2, r0 = 60 + z * L, r1 = r0 * (1.12 + 0.12 * h), c = Math.cos(g), n = Math.sin(g) * 0.75, e = a * z * (1 - z) * 1.5; x.strokeStyle = i % 3 ? `rgba(255,190,130,${e.toFixed(3)})` : `rgba(150,200,255,${e.toFixed(3)})`; x.lineWidth = 0.8 + z * 2.6; x.beginPath(); x.moveTo(vx + c * r0, vy + n * r0); x.lineTo(vx + c * r1, vy + n * r1); x.stroke(); }
      const g = x.createRadialGradient(vx, vy, L * 0.25, vx, vy, L * 0.85); g.addColorStop(0, "rgba(255,60,20,0)"); g.addColorStop(1, `rgba(255,60,20,${(0.22 * a).toFixed(3)})`); x.fillStyle = g; x.fillRect(F.ox, 0, F.iw, F.glass[1] + F.glass[3]); x.restore();
    }
    function brake(s) { // 브레이크 페달: 핸들에 가리지 않은 모양대로만 눌린다
      const P = F.brk, a = s.brake || 0, X = P.map((q) => q[0]), Y = P.map((q) => q[1]), gx = Math.min(...X), gy = Math.min(...Y), w = Math.max(...X) - gx, h = Math.max(...Y) - gy, k = 1 - 0.07 * a, put = () => x.drawImage(cabin, gx - F.ox, gy, w, h, gx + (w * (1 - k)) / 2, gy + h * 0.07 * a, w * k, h * k);
      x.save(); x.beginPath(); P.forEach((q, i) => x[i ? "lineTo" : "moveTo"](...q)); x.closePath(); x.clip(); if (a > 0.01) { x.fillStyle = "#030203"; x.fillRect(gx, gy, w, h); put(); }
      x.globalCompositeOperation = "lighter"; x.globalAlpha = 0.55 + 0.2 * a; put(); if (a > 0.01) { const g = x.createRadialGradient(gx + w / 2, gy + h / 2, 0, gx + w / 2, gy + h / 2, w * 0.6); g.addColorStop(0, "rgba(255,60,30,.30)"); g.addColorStop(1, "rgba(255,60,30,0)"); x.globalAlpha = a; x.fillStyle = g; x.fillRect(gx, gy, w, h); } x.restore();
    }
    function gas(s) { // 가속 페달: 밟으면 위쪽을 축으로 뒤로 눕는다
      const [gx, gy, w, h] = F.gas, a = s.gas || 0; if (a > 0.01) { x.fillStyle = "#030203"; x.fillRect(gx, gy, w, h); }
      x.save(); x.beginPath(); x.rect(gx, gy, w, h); x.clip(); x.globalAlpha = a > 0.01 ? 1 : 0.55; if (a <= 0.01) x.globalCompositeOperation = "lighter"; // 가만히 있을 때는 살짝 밝혀 눈에 띄게
      const iw = w * (1 - 0.07 * a), ih = h * (1 - 0.13 * a); x.drawImage(cabin, gx - F.ox, gy, w, h, gx + (w - iw) / 2, gy + 2 * a, iw, ih);
      if (a > 0.01) { x.globalCompositeOperation = "lighter"; x.globalAlpha = 0.6 * a; x.drawImage(cabin, gx - F.ox, gy, w, h, gx + (w - iw) / 2, gy + 2 * a, iw, ih); const g = x.createRadialGradient(gx + w / 2, gy + h * 0.55, 0, gx + w / 2, gy + h * 0.55, h * 0.6); g.addColorStop(0, "rgba(255,60,30,.28)"); g.addColorStop(1, "rgba(255,60,30,0)"); x.globalAlpha = a; x.fillStyle = g; x.fillRect(gx, gy, w, h); }
      x.restore();
    }
    let gKey = "";
    return {
      F, view, get flat() { return dead; },
      // cam: 보이는 네모의 왼쪽 위 [x, y] 와 배율(css px / 그림 px), dpr 은 캔버스마다 따로
      draw(s, cam) {
        const gk = gc.width / cam.w, k = oc.width / cam.w;
        if (!dead) { const key = `${wxOf(s)}|${s.d}|${s.tm}|${s.shut}|${cam.x}|${cam.y}|${cam.w}|${s.boost || 0}|${s.lat || 0}|${s.yaw || 0}|${s.roll || 0}|${Math.min(4, s.crash || 0)}|${gc.width}|${gc.height}`; if (key !== gKey) { gKey = key; G.viewport(0, 0, gc.width, gc.height); G.uniform1f(U("d"), s.d % 1197); G.uniform1f(U("tm"), s.tm % 628.3); G.uniform1f(U("sh"), s.shut); G.uniform1f(U("gl"), 1); { const b = s.boost || 0, z = 1 + 0.12 * Math.min(1, b * 5, (1 - b) * 8) * (b > 0); G.uniform3f(U("V"), F.vp[0] - (s.yaw || 0) * F.w * 0.1, F.vp[1], F.vp[2] * z); G.uniform3f(U("M"), s.lat || 0, Math.cos(s.roll || 0), Math.sin(s.roll || 0)); } crackUp(s); /* 부스터: 앞으로 빨려 들듯 */ G.uniform1f(U("wx"), wxOf(s)); { const [ax, L, A] = F.wip; G.uniform4f(U("pv"), ...ax[0], ...ax[1]); G.uniform4f(U("wp"), ...wipe(s), L, A); } G.uniform1f(U("HH"), gc.height); G.uniform3f(U("Z"), cam.x, cam.y, gk); G.drawArrays(G.TRIANGLES, 0, 3); } }
        x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, oc.width, oc.height); x.setTransform(k, 0, 0, k, -cam.x * k, -cam.y * k);
        if (dead) x.drawImage(still(), F.ox, 0);
        // HUD 는 앞유리에 비치므로 시계·대시보드·핸들 뒤로 간다: 실내 그림이 있는 자리는 지운다
        if (wxOf(s) && !(s.crash > 1)) wipers(s); rush(s); if (!s.crash) { nav(s, k); hud(s, k); } else broken(s); if (dead) x.drawImage(cabin, F.ox, 0); else { x.globalCompositeOperation = "destination-out"; x.drawImage(cabin, F.ox, 0); x.globalCompositeOperation = "source-over"; }
        x.save(); x.beginPath(); F.clip.forEach((q, i) => (i ? x.lineTo(...q) : x.moveTo(...q))); x.clip(); const f = faces(k); x.drawImage(f, 0, 0, f.width / fk, f.height / fk); for (let i = 0; i < 3; i++) needle(x, F.g[i], s.n[i]); x.restore();
        clock(F.g[3], s.dur ? Math.min(1, s.t / s.dur) : 0);
        hazard(s); screen(s, cam); buttons(s); weather(s); brake(s); gas(s); gear(s); steer(s); if (s.crash) shards(s, cam);
      },
      hit(px, py) { // 누른 곳의 이름
        const inn = ([a, b, w, h], m = 0) => px >= a - m && px <= a + w + m && py >= b - m && py <= b + h + m;
        if (inn(F.lever, F.lever[2] * 0.22)) return "gear";
        { const [a, b, c] = F.wxb, w = c[0] + c[2] - a[0]; if (px > a[0] - 24 && px < a[0] + w + 24 && py > a[1] - 22 && py < a[1] + w * 0.8) return "wx" + (px < (a[0] + a[2] + b[0]) / 2 ? 0 : px < (b[0] + b[2] + c[0]) / 2 ? 1 : 2); }
        for (let i = 0; i < 2; i++) { const [cx, cy, r] = F.knob[i]; if (Math.hypot(px - cx, py - cy) < r * 1.7) return i ? "speed" : "vol"; }
        for (let i = 0; i < 3; i++) { const [cx, cy] = F.btn[i]; if (Math.abs(px - cx) < 17 * F.bs && Math.abs(py - cy) < 20 * F.bs) return ["prev", "play", "next"][i]; }
        const [sx, sy, sw, sh] = F.scr, u = (px - sx) / sw, v = (py - sy) / sh; if (u > -0.03 && u < 1.03 && v > 0.68 && v < 0.835) return "seek"; if (v >= 0.835 && v < 1.09 && u > 0.14 && u < 0.86) return PADS[Math.min(4, Math.max(0, Math.floor((u * 288 - 44) / 40)))]; if (u > 0 && u < 0.33 && v > 0 && v < 0.68) return "cover";
        if (inn(F.unit)) return "unit"; if (inn(F.glass)) return "glass"; return "";
      },
      seekAt: (px) => Math.min(1, Math.max(0, ((px - F.scr[0]) / (F.scr[2] / 288) - 6) / 276)),
      free() { G?.getExtension("WEBGL_lose_context")?.loseContext(); },
    };
  };

  // 바늘·속도: 소리 세기(lv: 14칸 — 박자, 크기, 음역 12개)를 받아 실제 바늘처럼 무게감 있게 따라간다
  window.driveMotion = () => {
    const TOP = 320.4 / 4300, MAX = 350.4 / 4300, BT = 5; // 가속 페달로 닿는 끝: 시속 320, 부스터 5초 동안은 350
    const n = [0, 0, 0], v = [0, 0, 0], sp = new Float32Array(12); let side = 1, lat = 0, latV = 0, yaw = 0, yawV = 0, wh = 0, whV = 0, slip = 0, over = 0, crash = 0, roll = 0, shake = 0, bt = 0, slow = 0, run = 0, d = 0, tm = 0, sweep = 0, push = 0, gear = 0, cut = 0;
    const m = {
      n, sp, rpm: 900, gas: 0, brake: 0, boost: 0, d: 0, tm: 0, shut: 0, kmh: 0, lv: 0, lat: 0, yaw: 0, steer: 0, slip: 0, crash: 0, roll: 0, shake: 0, haz: false, ev: "",
      mend() { crash = roll = lat = latV = yaw = yawV = wh = whV = slip = over = shake = run = push = bt = 0; m.rpm = 900; m.ev = ""; for (const k of ["lat", "yaw", "steer", "slip", "crash", "roll", "shake"]) m[k] = 0; m.haz = false; }, // 다시 출발
      fire() { bt = BT; gear = Math.min(gear, 1); cut = 0.07; m.rpm = Math.max(m.rpm, 4300); }, // 터보 부스터: 단을 낮추며 치고 나간다
      start() { sweep = 1.25; }, // 시동: 바늘이 끝까지 올라갔다 온다
      step(dt, lv, { playing, sport, calm, gas, brake, wx, hand = null }) { // hand: 핸들을 잡고 돌린 각(라디안), 놓으면 null
        dt = Math.min(dt, 0.1); m.ev = "";
        if (!crash && wx && playing && m.kmh > 300 && hand != null && Math.abs(wh) > 0.42) { over += dt; if (over > 0.12) { side = Math.sign(wh); crash = calm ? 3.3 : 0.001; m.ev = calm ? "hit" : "skid"; } } else over = Math.max(0, over - dt); // 비·눈길에서 시속 300 을 넘긴 채 핸들을 꺾으면 돌이킬 수 없다 (꺾은 쪽으로 구른다)
        if (crash) {
          const was = crash, hit = (t) => was < t && crash >= t; crash += dt; gas = brake = playing = false; bt = 0;
          const u = Math.min(1, Math.max(0, (crash - 1) / 2)), sk = Math.min(1, crash); roll = side * (Math.PI * 3 * (1 - (1 - u) ** 2) + (u === 1 ? 0.10 * Math.exp(-(crash - 3) * 2.2) * Math.sin((crash - 3) * 9) + 0.05 : 0));
          if (crash < 1) { yaw = side * Math.sin(crash * 8.5) * 1.9 * sk; lat += ((side > 0 ? 2.6 : -2.4) - lat) * dt * 1.6; run *= Math.exp(-dt * 0.35); wh += (-side * Math.sin(crash * 8.5 + 0.5) * 1.5 - wh) * Math.min(1, dt * 9); } else { yaw *= Math.exp(-dt * 1.5); run *= Math.exp(-dt * 1.9); wh += (0.5 - wh) * dt * 2; if (crash > 3) run = 0; }
          if (hit(1) || hit(1.62) || hit(2.3)) { shake = 1; m.ev = "hit"; } slip = crash < 1 ? 1 : 0; m.rpm = crash < 1 ? 5200 : 0; push = 0;
        } else {
          const v = Math.min(1, m.kmh / 70), grip = wx === 1 ? 1.5 : wx === 2 ? 0.95 : 9, near = lat < -1.05 ? -2.1 : lat > 0.92 ? 1.85 : 0, st = hand == null ? 0 : Math.max(-1, Math.min(1, hand / 1.5));
          const want = hand == null ? Math.max(-1.6, Math.min(1.6, (near - lat) * 2.4)) * v : Math.sign(st) * Math.abs(st) ** 1.25 * 3.4 * v; // 놓으면 가까운 차선 가운데로
          latV += (want - latV) * Math.min(1, dt * grip); lat += latV * dt; if (lat < -2.4 || lat > 2.7) { if (Math.abs(latV) > 1.1) { shake = Math.max(shake, 0.35); m.ev = "bump"; } lat = Math.max(-2.4, Math.min(2.7, lat)); latV *= -0.35; } if (Math.abs(latV) < 0.004 && hand == null && Math.abs(near - lat) < 0.004) { latV = 0; lat = near; }
          const s0 = wx && playing ? Math.min(1, Math.abs(want - latV) * 0.42 * v + Math.max(0, m.kmh - 170) / 190 + (brake && m.kmh > 25 ? 0.55 : 0)) : 0; slip += ((s0 > 0.12 ? s0 : 0) - slip) * Math.min(1, dt * 5); if (slip < 0.004) slip = 0;
          const yt = calm ? 0 : st * 0.26 * v + slip * (wx === 2 ? 0.62 : 0.46) * Math.sin(tm * 2.7 + Math.sin(tm * 1.3) * 1.4); yawV += ((yt - yaw) * 60 - yawV * 11) * dt; yaw += yawV * dt; if (Math.abs(yaw) + Math.abs(yawV) < 0.002) yaw = yawV = 0; // 꽁무니가 흔들린다
          if (hand != null) { wh += (hand - wh) * Math.min(1, dt * 26); whV = 0; } else { const h = Math.min(dt, 0.02); for (let t = 0; t < dt; t += h) { whV += ((slip * 0.35 * Math.sin(tm * 3.1) - wh) * 95 - whV * 13) * h; wh += whV * h; } if (Math.abs(wh) + Math.abs(whV) < 0.003) wh = whV = 0; }
        }
        shake *= Math.exp(-dt * 3.4); if (shake < 0.01) shake = 0; if (calm) shake = 0;
        m.lat = lat; m.yaw = yaw; m.steer = wh; m.slip = slip; m.crash = crash; m.roll = roll; m.shake = shake; m.haz = crash > 1.3 && Math.floor(crash * 2.8) % 2 === 0;
        if (brake) { gas = false; bt = 0; } // 둘 다 밟으면 브레이크가 이긴다
        if (!playing) bt = 0; if (bt > 0) { bt = Math.max(0, bt - dt); gas = true; } m.boost = bt / BT; m.on = gas;
        const avg = (a, b) => { let s = 0; for (let i = a; i < b; i++) s += lv[i]; return s / (b - a); };
        const on = playing && lv, tg = on ? [lv[1] * 0.8, lv[0] * 0.95, avg(6, 10)] : [0, 0, 0]; if (sweep > 0) { sweep -= dt; tg.fill(sweep > 0.55 ? 1 : 0); }
        // 엔진: 달릴 때는 단을 올려 가며 치솟고, 서 있을 때는 빈 회전으로 튕긴다
        if (cut > 0) cut -= dt;
        else if (gas) {
          m.rpm += (playing ? [9000, 3900, 2400, 1500, 900][gear] * (bt > 0 ? 1.7 : 1) : 10500) * dt;
          if (m.rpm > 7600) { if (playing && gear < 4) { gear++; m.rpm = 5100; cut = 0.09; } else { m.rpm = playing ? 7450 : 6900; cut = playing ? 0 : 0.05; } }
        }
        if (!gas) { if (!crash) m.rpm += (900 - m.rpm) * (1 - Math.exp(-dt * 2.6)); if (m.rpm < 2600) gear = 0; }
        m.cut = cut > 0; m.gas += ((gas ? 1 : 0) - m.gas) * Math.min(1, dt * 18); if (m.gas < 0.01) m.gas = 0;
        m.brake += ((brake ? 1 : 0) - m.brake) * Math.min(1, dt * 18); if (m.brake < 0.01) m.brake = 0; if (brake) push *= Math.exp(-dt * 6); slow = brake ? 1 : Math.max(0, slow - dt * 0.45);
        push = bt > 0 ? 1 : gas && playing ? Math.min(1, push + (1.12 - push) * dt * 0.32) : push * Math.exp(-dt * 0.55); if (push < 0.004) push = 0; // 밟고 있으면 7초쯤에 시속 320, 떼면 서서히
        const rev = m.rpm > 1000 && sweep <= 0; if (rev) { tg[1] = Math.max(gas ? 0 : tg[1], m.rpm / 8000); }
        if (bt > 0 && sweep <= 0) tg[2] = BT - bt < 0.4 ? 0.3 : 0.94 + 0.04 * Math.sin(tm * 41); // 오른쪽 바늘은 과급 압력처럼 끝까지
        if (sweep <= 0 && (push > 0 || slow > 0) && playing) { const w = Math.min(1, Math.max(push * 4, slow)); tg[0] = tg[0] * (1 - w) + (m.kmh / 360) * w; } // 페달을 밟는 동안 속도계는 실제 속도를 가리킨다
        const N = Math.max(1, Math.ceil(dt / 0.008)), h = dt / N;
        for (let i = 0; i < 3; i++) for (let j = 0; j < N; j++) { const k = sweep > 0 ? 160 : i === 0 ? 40 : tg[i] > n[i] ? 420 : 90, z = i === 0 || sweep > 0 ? 1 : 0.8; v[i] += (k * (tg[i] - n[i]) - 2 * z * Math.sqrt(k) * v[i]) * h; n[i] += v[i] * h; if (n[i] < 0 || n[i] > 1) { n[i] = Math.min(1, Math.max(0, n[i])); v[i] = 0; } }
        for (let b = 0; b < 12; b++) { const t = on ? lv[b + 2] : 0; sp[b] += (t - sp[b]) * Math.min(1, dt * (t > sp[b] ? 28 : 9)); }
        const want = playing ? (0.0115 + 0.008 * n[0]) * (sport ? 1.75 : 1) * (1 - push) + push * TOP : 0; if (crash) ; else if (brake) run = Math.max(0, run - dt * (0.004 + TOP / 4.2) * (wx ? 0.6 : 1)); /* 320 에서 4초쯤이면 선다 */ else if (bt > 0) run += (MAX - run) * Math.min(1, dt * (BT - bt < 0.4 ? 0.35 : 1.9)); /* 0.4초 뒤 터보가 터진다 */ else run += (want - run) * Math.min(1, dt * (playing ? (push > 0 ? 3 : slow > 0 ? 0.7 : 1.1) : 1.6)); if (!playing && run < 0.00012) run = 0;
        if (!calm) { d += run * dt; if (run || playing || wx) tm += dt; }
        m.d = d; m.tm = tm; m.shut = calm ? 0 : (run / 60) * 1.1; m.kmh = Math.min(350, run * 4300); m.lv = on ? Math.min(1, lv[1]) : 0;
        return crash > 0 || latV !== 0 || wh !== 0 || yaw !== 0 || slip > 0 || shake > 0 || hand != null || playing || (wx && !calm) || gas || brake || rev || m.gas > 0 || m.brake > 0 || run > 0 || sweep > 0 || n.some((q, i) => q > 0.002 || Math.abs(v[i]) > 0.01) || sp.some((q) => q > 0.004);
      },
    };
    return m;
  };
  // 배기음: 6기통이 두 바퀴에 여섯 번 터지는 소리를 짧게 만들어 두고, 회전수만큼 빠르게 돌린다
  // 터보 부스터 소리: 터빈이 도는 "쉬이잉"과 끝날 때 바람 빠지는 "푸슈슉"
  window.driveBoost = (c, out) => {
    const nb = c.createBuffer(1, c.sampleRate, c.sampleRate), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1; let cur = null;
    const noise = (t, end, type, Q) => { const n = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); n.buffer = nb; n.loop = true; f.type = type; f.Q.value = Q; n.connect(f).connect(g).connect(out); g.gain.setValueAtTime(0, t); n.start(t); n.stop(end); return [f.frequency, g.gain, n]; };
    const blow = (t, vol) => { const [f, g] = noise(t, t + 0.9, "bandpass", 0.9); f.setValueAtTime(3800, t); f.exponentialRampToValueAtTime(900, t + 0.6); g.linearRampToValueAtTime(vol, t + 0.012); for (let i = 1; i < 6; i++) { g.setTargetAtTime(vol * (0.25 - i * 0.03), t + i * 0.075 - 0.03, 0.012); g.setTargetAtTime(vol * (0.85 - i * 0.14), t + i * 0.075, 0.01); } g.setTargetAtTime(0, t + 0.45, 0.07); };
    return {
      fire(vol, dur, at) { const t = at ?? c.currentTime + 0.005, end = t + dur, [f, g, n] = noise(t, end + 0.4, "bandpass", 1.6), o = c.createOscillator(), og = c.createGain();
        f.setValueAtTime(500, t); f.exponentialRampToValueAtTime(4600, t + 1.1); g.linearRampToValueAtTime(vol * 0.8, t + 0.5); g.setTargetAtTime(vol * 0.42, t + 1.1, 0.4); g.setTargetAtTime(0, end, 0.04);
        o.frequency.setValueAtTime(1400, t); o.frequency.exponentialRampToValueAtTime(6200, t + 1.4); o.connect(og).connect(out); og.gain.setValueAtTime(0, t); og.gain.linearRampToValueAtTime(vol * 0.11, t + 0.9); og.gain.setTargetAtTime(0, end, 0.04); o.start(t); o.stop(end + 0.4);
        cur = { p: [g, og.gain], end, vol }; blow(end, vol * 0.9); },
      cut() { const t = c.currentTime; if (cur && t < cur.end) for (const q of cur.p) { q.cancelScheduledValues(t); q.setTargetAtTime(0, t, 0.05); } cur = null; },
    };
  };
  // 미끄러지는 소리와 사고 소리 (부딪힘·유리·깜빡이)
  window.driveCrash = (c, out) => {
    const nb = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    const filt = (t, f, q) => { const n = c.createBiquadFilter(); n.type = t; n.frequency.value = f; n.Q.value = q; return n; }, src = () => { const n = c.createBufferSource(); n.buffer = nb; n.loop = true; return n; };
    const s = src(), b1 = filt("bandpass", 1050, 9), b2 = filt("bandpass", 620, 1.2), g1 = c.createGain(), g2 = c.createGain(); g1.gain.value = g2.gain.value = 0; s.connect(b1).connect(g1).connect(out); s.connect(b2).connect(g2).connect(out); s.start();
    const burst = (t, type, f0, f1, q, v, len) => { const n = src(), f = filt(type, f0, q), g = c.createGain(); f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0008, t + len); n.connect(f).connect(g).connect(out); n.start(t, Math.random()); n.stop(t + len + 0.02); };
    const ping = (t, f, v, len) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.002); g.gain.exponentialRampToValueAtTime(0.0006, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len + 0.02); };
    return {
      skid(v, at) { const t = at ?? c.currentTime; for (const [g, k] of [[g1, 1.5], [g2, 0.5]]) { g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(v * k, t, 0.05); g.gain.setTargetAtTime(0, t + 0.25, 0.06); } b1.frequency.setTargetAtTime(880 + 420 * Math.random(), t, 0.05); },
      bump(v, at) { const t = at ?? c.currentTime + 0.003; burst(t, "lowpass", 420, 60, 1, v, 0.28); burst(t, "bandpass", 1700, 700, 3, v * 0.5, 0.2); },
      hit(v, at) { const t = at ?? c.currentTime + 0.003; burst(t, "lowpass", 900, 45, 1, v * 1.9, 0.75); ping(t, 62, v * 0.9, 0.5); burst(t + 0.01, "bandpass", 1300, 280, 2.5, v * 1.4, 0.5); // 쿵, 우지끈
        burst(t + 0.03, "highpass", 3200, 6200, 0.7, v * 0.8, 0.45); for (let i = 0; i < 26; i++) ping(t + 0.05 + Math.random() ** 1.7 * 1.0, 2600 + Math.random() * 5600, v * (0.03 + 0.07 * Math.random()), 0.05 + Math.random() * 0.16); }, // 와장창
      tick(v, on, at) { const t = at ?? c.currentTime + 0.003; burst(t, "bandpass", on ? 2300 : 1700, on ? 1900 : 1400, 5, v, 0.035); },
    };
  };
  // 과속 경고음: 계기판에서 나는 "띵" 한 번. 되풀이는 부르는 쪽에서
  window.driveChime = (c, out) => (vol, at) => {
    const t = at ?? c.currentTime + 0.005, g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.004); g.gain.setTargetAtTime(vol * 0.55, t + 0.09, 0.02); g.gain.setTargetAtTime(0, t + 0.17, 0.045); g.connect(out);
    for (const [f, a] of [[1046, 0.6], [2092, 0.22], [3150, 0.1], [1318, 0.16]]) { const o = c.createOscillator(), e = c.createGain(); o.frequency.value = f; e.gain.value = a; o.connect(e).connect(g); o.start(t); o.stop(t + 0.5); }
  };
  // 크락션: 911 에 달리는 낮은음(420Hz)·높은음(500Hz) 팡파르 한 쌍을 함께 울린다. 녹음이 아니라 합성
  window.driveHorn = (c, out) => {
    const node = (t, o) => { const f = c.createBiquadFilter(); f.type = t; for (const k in o) f[k].value = o[k]; return f; }, comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5;
    const lp = node("lowpass", { frequency: 5600, Q: 0.5 }), wet = c.createGain(), d1 = c.createDelay(0.5), d2 = c.createDelay(0.5), el = node("lowpass", { frequency: 1500 }); d1.delayTime.value = 0.083; d2.delayTime.value = 0.171; wet.gain.value = 0.13; // 길 건너에서 되돌아오는 소리
    lp.connect(comp); lp.connect(d1).connect(el); lp.connect(d2).connect(el); el.connect(wet).connect(comp); comp.connect(out);
    // 떨림판이 나팔을 울리는 소리: 배음이 촘촘하고 2~3kHz 가 가장 앙칼지다
    const wave = (f0, ph) => { const N = 26, re = new Float32Array(N + 1), im = new Float32Array(N + 1); for (let n = 1; n <= N; n++) { const f = f0 * n, a = 0.5 / Math.pow(n, 0.55) * (1 + 1.5 * Math.exp(-(((f - 2450) / 800) ** 2)) + 0.5 * Math.exp(-(((f - 900) / 330) ** 2))) / (1 + (f / 4600) ** 4) * (0.8 + 0.4 * Math.abs(Math.sin(n * 2.7 + ph))); re[n] = a * Math.cos(n * n * 0.35 + ph); im[n] = a * Math.sin(n * n * 0.35 + ph); } return c.createPeriodicWave(re, im); };
    const W = [[420, wave(420, 0.4), 1], [500, wave(500, 1.9), 0.82]], nb = c.createBuffer(1, c.sampleRate, c.sampleRate), nd = nb.getChannelData(0); let v = 0; for (let i = 0; i < nd.length; i++) nd[i] = v = v * 0.97 + (Math.random() * 2 - 1) * 0.12;
    let cur = null;
    return {
      on(vol, at) { if (cur) return; const t = at ?? c.currentTime + 0.004, g = c.createGain(), src = []; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * 1.12, t + 0.022); g.gain.setTargetAtTime(vol, t + 0.022, 0.05); g.connect(lp);
        const n = c.createBufferSource(), nf = c.createGain(); n.buffer = nb; n.loop = true; nf.gain.value = 5; n.connect(nf); n.start(t); src.push(n);
        for (const [f, w, a] of W) { const o = c.createOscillator(), e = c.createGain(); o.setPeriodicWave(w); e.gain.value = a * 0.42; o.frequency.setValueAtTime(f * 0.93, t); o.frequency.setTargetAtTime(f, t, 0.012); nf.connect(o.detune); o.connect(e).connect(g); o.start(t); src.push(o); }
        cur = { g, src, t, vol }; },
      off(at) { if (!cur) return; const { g, src, t: t0, vol } = cur, t = Math.max(at ?? c.currentTime, t0 + 0.2); cur = null; // 톡 눌러도 "빵"
        g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(vol, t); g.gain.setTargetAtTime(0, t, 0.022); src.forEach((o) => { if (o.frequency) o.frequency.setTargetAtTime(o.frequency.value * 0.96, t, 0.03); o.stop(t + 0.25); }); },
    };
  };
  // 자동차 소리가 한꺼번에 나도 찢어지지 않게 부드럽게 눌러 준다 (노래에는 걸지 않는다)
  window.driveOut = (c) => { const p = c.createDynamicsCompressor(), g = c.createWaveShaper(); p.threshold.value = -14; p.knee.value = 8; p.ratio.value = 8; p.attack.value = 0.002; p.release.value = 0.12; g.curve = Float32Array.from({ length: 2049 }, (_, i) => 0.85 * Math.tanh(((i - 1024) / 1024) * 1.15)); const up = c.createGain(); p.connect(up).connect(g).connect(c.destination); p.push = (v, t) => up.gain.setTargetAtTime(v, t, 0.05); return p; };
  window.driveEngine = (c, out) => {
    const R0 = 3000, sr = c.sampleRate, cyc = Math.round((sr * 120) / R0), CY = 24, buf = c.createBuffer(1, cyc * CY, sr), b = buf.getChannelData(0), fire = cyc / 6, amp = [1, 0.78, 0.94, 0.7, 1.06, 0.84];
    for (let k = 0; k < CY * 6; k++) { const at = Math.round(k * fire + (Math.random() - 0.5) * fire * 0.05), A = amp[k % 6] * (0.93 + Math.random() * 0.14); for (let i = 0; i < fire * 3; i++) { const u = i / fire, e = (1 - Math.exp(-u * 16)) * Math.exp(-u * 3.4); b[(at + i + b.length) % b.length] += A * e * (Math.cos(u * 5.2) + 0.35 * Math.sin(u * 17) + 0.3 * (Math.random() * 2 - 1)); } }
    let mean = 0, top = 0; for (const q of b) mean += q; mean /= b.length; for (let i = 0; i < b.length; i++) { b[i] -= mean; top = Math.max(top, Math.abs(b[i])); } for (let i = 0; i < b.length; i++) b[i] /= top;
    const nb = c.createBuffer(1, sr, sr), nd = nb.getChannelData(0); for (let i = 0; i < sr; i++) nd[i] = Math.random() * 2 - 1;
    const node = (t, o) => { const f = c.createBiquadFilter(); f.type = t; for (const k in o) f[k].value = o[k]; return f; }, src = c.createBufferSource(), drive = c.createGain(), ws = c.createWaveShaper(), lp = node("lowpass", { frequency: 900, Q: 0.8 }), g = c.createGain(), air = c.createBufferSource(), abp = node("bandpass", { frequency: 1500, Q: 0.7 }), ag = c.createGain(), comp = c.createDynamicsCompressor();
    ws.curve = Float32Array.from({ length: 1025 }, (_, i) => { const v = (i - 512) / 512; return Math.tanh(v * 3.2 + 0.25) - Math.tanh(0.25); }); ws.oversample = "2x";
    src.buffer = buf; src.loop = true; air.buffer = nb; air.loop = true; g.gain.value = ag.gain.value = 0;
    src.connect(drive).connect(ws).connect(node("highpass", { frequency: 45 })).connect(lp); let z = lp; const low = []; for (const f of [[125, 1.1, 5], [310, 1.4, 7], [820, 1.6, 6], [2100, 1.2, 3]]) { const q = node("peaking", { frequency: f[0], Q: f[1], gain: f[2] }); z.connect(q); z = q; low.push(q); }
    z.connect(g).connect(comp); air.connect(abp).connect(ag).connect(comp); comp.connect(out); src.start(); air.start();
    let was = false, hot = false, dip = 0, hush = 0, last = 0, pops = 0;
    const bang = (t, v, short) => { // 배기구에서 터지는 "펑": 날카로운 첫 파열, 낮은 폭발음, 벽에 부딪혀 돌아오는 여운
      const puff = (at, type, f0, f1, q, vol, len) => { const n = c.createBufferSource(), f = node(type, { frequency: f0, Q: q }), e = c.createGain(); n.buffer = nb; f.frequency.setValueAtTime(f0, at); f.frequency.exponentialRampToValueAtTime(f1, at + len); e.gain.setValueAtTime(0, at); e.gain.linearRampToValueAtTime(vol, at + 0.0015); e.gain.exponentialRampToValueAtTime(0.001, at + len); n.connect(f).connect(e).connect(out); n.start(at, Math.random() * 0.6, len + 0.02); };
      const k = 0.85 + Math.random() * 0.3; puff(t, "bandpass", 2400 * k, 1300, 0.7, v * 1.5, 0.022); puff(t + 0.002, "lowpass", (short ? 1900 : 1150) * k, short ? 380 : 190, 1.1, v * 2.6, short ? 0.055 : 0.15); if (!short) puff(t + 0.085, "lowpass", 520, 160, 0.7, v * 0.55, 0.34);
      const o = c.createOscillator(), h = c.createGain(); o.frequency.setValueAtTime(150 * k, t); o.frequency.exponentialRampToValueAtTime(46, t + 0.13); h.gain.setValueAtTime(0, t); h.gain.linearRampToValueAtTime(v * 1.7, t + 0.003); h.gain.exponentialRampToValueAtTime(0.001, t + 0.17); o.connect(h).connect(out); o.start(t); o.stop(t + 0.19);
    };
    const pop = (t, v) => { const n = c.createBufferSource(), f = node("lowpass", { frequency: 700 + Math.random() * 1500, Q: 1.5 }), e = c.createGain(), d = 0.03 + Math.random() * 0.05; n.buffer = nb; e.gain.setValueAtTime(v, t); e.gain.exponentialRampToValueAtTime(0.001, t + d); n.connect(f).connect(e).connect(comp); n.start(t, Math.random() * 0.8, d + 0.02); };
    return {
      set(rpm, gas, cut, vol, at, boost = 0, kmh = 0) { // 매 장면마다 부른다. 부르지 않으면 (화면이 가려지면) 스스로 잦아든다
        const t = at ?? c.currentTime, u = Math.min(1, Math.max(0, (rpm - 900) / 6700)), on = rpm > 960 || gas, to = (p, v, k) => { p.cancelScheduledValues(t); p.setTargetAtTime(v, t, k); };
        const B = boost > 0 ? Math.min(1, boost * 8, (1 - boost) * 12) : 0; to(low[0].gain, 5 + 7 * B, 0.06); to(low[1].gain, 7 + 4 * B, 0.06); // 부스터: 더 굵고 크게
        out.push?.(1 + 1.1 * B, t);
        to(src.playbackRate, rpm / R0, 0.018); to(drive.gain, gas ? 0.55 + 0.75 * u + 0.8 * B : 0.28 + 0.2 * u, 0.04); to(lp.frequency, gas ? 700 + 5200 * u + 2600 * B : 420 + 1500 * u, 0.05);
        to(g.gain, on ? vol * (t < dip ? 0.3 : 1) * (cut ? 0.12 : gas ? (0.3 + 0.3 * u) * (1 + 1.2 * B) : 0.5 * Math.min(1, u * 1.8)) : 0, cut ? 0.008 : 0.035); g.gain.setTargetAtTime(0, t + 0.25, 0.06);
        to(ag.gain, gas && !cut ? vol * 0.09 * u : 0, 0.05); ag.gain.setTargetAtTime(0, t + 0.25, 0.06); to(abp.frequency, 900 + 2600 * u, 0.05);
        if (hot && !boost) hush = t + 0.3; hot = boost > 0; // 부스터에서는 터지는 소리를 내지 않는다
        const lift = was && !gas && t > hush, shift = cut && !boost && t - last > 0.3; // 시속 100 을 넘어 달리다 기어가 바뀌거나 발을 떼면, 배기구에 남은 연료가 "펑, 펑" 터진다. 빠를수록 크고 잦다
        const hv = Math.min(1, (kmh - 100) / 200); if (lift && kmh > 298) { // 시속 300 에서 발을 떼면 "파바바바박 파박 팍… 펑"
          let q = 0.06; const k = 17 + Math.floor(Math.random() * 6); for (let i = 0; i < k; i++) { const e = i / k; bang(t + q, vol * (0.95 - 0.5 * e) * (0.7 + Math.random() * 0.6), true); q += 0.042 + Math.random() * 0.035 + (Math.random() < 0.12 + 0.35 * e ? 0.07 + 0.13 * Math.random() : 0); } bang(t + q + 0.12, vol * 0.85); dip = t + 0.07; pops = 0;
        } else if (hv > 0 && !boost && (lift || shift) && Math.random() < 0.55 + 0.9 * hv) { let q = lift ? 0.07 : 0.02; const k = 1 + Math.floor(Math.random() * (lift ? 1.2 + 1.8 * hv : 1 + hv)); for (let i = 0; i < k; i++) { bang(t + q, vol * (0.42 + 0.58 * hv) * (i ? 0.78 : 1) * (0.9 + Math.random() * 0.3)); q += 0.12 + Math.random() * (lift ? 0.24 : 0.07); } dip = t + 0.07; }
        if (lift && u > 0.45 && kmh <= 298) pops = 5 + Math.floor(Math.random() * 5); if (shift) { last = t; pop(t + 0.03, vol * 0.8); }
        if (gas) pops = 0; else if (pops > 0 && t - last > 0.05 && Math.random() < 0.35) { pops--; last = t; pop(t + 0.01, vol * (0.35 + Math.random() * 0.5)); }
        was = gas;
      },
    };
  };
  window.driveTurbo = turbo;
})();
