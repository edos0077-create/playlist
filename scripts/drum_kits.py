# 북소리 다섯 벌(바니 · 우주 · 해적 · 풍물 · 겨울): 녹음한 북(arcade/don.wav, ka.wav) + 낮은 몸통 울림 + 때리는 순간 + 짧은 방 울림.
# 휴대폰 스피커는 낮은 소리를 못 내므로 중간 높이의 울림을 함께 키운다. 저장소 맨 위에서: python scripts/drum_kits.py  (numpy 필요)
import numpy as np, wave, os
R=44100;O="arcade/snd/";os.makedirs(O,exist_ok=True);rng=np.random.default_rng(7)
T=lambda s:np.arange(int(R*s))/R
def sweep(t,a,b,k): return np.sin(2*np.pi*np.cumsum(b+(a-b)*np.exp(-t*k))/R)
def band(x,lo,hi):
    f=np.fft.rfft(x);q=np.fft.rfftfreq(len(x),1/R);f*=1/(1+(lo/np.maximum(q,1))**4)/(1+(q/hi)**4);return np.fft.irfft(f,len(x))
def hit(t,lo,hi,k): return band(rng.standard_normal(len(t)),lo,hi)*np.exp(-t*k)
def room(x,wet,k,lo=200,hi=5000):
    n=int(R*.28);ir=band(rng.standard_normal(n),lo,hi)*np.exp(-np.arange(n)/R*k);ir/=np.sqrt((ir**2).sum());m=len(x)+n
    y=np.fft.irfft(np.fft.rfft(x,m)*np.fft.rfft(ir,m),m)[:len(x)];return x+wet*y
def save(n,x,drive=1.6):
    x=x/np.abs(x).max();x=np.tanh(x*drive);f=int(R*.03);x[-f:]*=np.linspace(1,0,f)**2;x=x/np.abs(x).max()*.97
    g=band(x,250,16000);loud=np.sqrt((g[:int(R*.12)]**2).mean());w=wave.open(O+n+".wav","wb");w.setnchannels(1);w.setsampwidth(2);w.setframerate(R);w.writeframes((x*32767).astype("<i2").tobytes());w.close()
    e=np.sqrt((x[:int(R*.1)]**2).mean());s=np.abs(np.fft.rfft(x));q=np.fft.rfftfreq(len(x),1/R);print(n,"%.2f초"%(len(x)/R),"세기 %.2f"%e,"휴대폰에서 %.2f"%loud,"무게중심 %dHz"%((s*q).sum()/s.sum()),"200Hz 아래 %d%%"%(100*(s[q<200]**2).sum()/(s**2).sum()))
def rec(n,rate,L):
    w=wave.open(f"arcade/{n}.wav");r=w.getframerate();x=np.frombuffer(w.readframes(w.getnframes()),"<i2")/32768;y=np.interp(np.arange(int(R*L))*rate*r/R,np.arange(len(x)),x,right=0);return y/np.abs(y).max()
def don(f0,f1,k,L=.6,click=.5,over=.35,extra=None,wet=.3,drive=3,pitch=1):
    t=T(L);x=1.1*rec('don',pitch,L)+.8*sweep(t,f0,f1,28)*np.exp(-t*k)+1.5*over*sweep(t,f0*1.9,f1*1.59,30)*np.exp(-t*k*1.7)+over*1.5*sweep(t,f0*3.1,f1*3.2,34)*np.exp(-t*k*2.4)+click*hit(t,300,4500,130)+.9*hit(t,220,1100,38)
    if extra is not None: x=x+extra(t)
    return room(x,wet,16),drive
def ka(fs,k,L=.32,snap=.9,wet=.3,extra=None,drive=3,pitch=1):
    t=T(L);x=1.0*rec('ka',pitch,L)+.6*sum(a*np.sin(2*np.pi*f*t+i)*np.exp(-t*k*(1+.25*i)) for i,(f,a) in enumerate(fs))+snap*hit(t,1800,11000,170)+.3*hit(t,500,2500,80)
    if extra is not None: x=x+extra(t)
    return room(x,wet,22,600,9000),drive
bell=lambda a,k,fs:(lambda t:a*sum(np.sin(2*np.pi*f*t+i)*np.exp(-t*k) for i,f in enumerate(fs))/len(fs))
def pyong(L=.36):
    t=T(L);f=np.where(t<.045,2600-1700*t/.045,900+1500*(1-np.exp(-(t-.045)*16)));p=2*np.pi*np.cumsum(f)/R;x=(np.sin(p)+.35*np.sin(2*p)+.12*np.sin(3*p))*np.exp(-np.maximum(0,t-.05)*11)
    return room(x+.35*rec('ka',1.2,L)+.25*hit(t,2000,9000,220),.3,18,600,8000),1.9
def ting(L=.8):
    t=T(L);x=sum(a*np.sin(2*np.pi*f*t)*np.exp(-t*k) for f,a,k in((2093,1,6),(2099,.45,6),(4186,.5,9),(5870,.38,13),(8370,.2,20)))
    return room(x+.3*rec('ka',1.3,L)+.35*hit(t,3000,12000,260),.25,14,900,9000),1.5
KIT=[ # 바니 · 우주 · 해적 · 풍물 · 겨울
 (don(190,68,7.5),ka([(1150,1),(1880,.7),(2950,.45)],48)),
 (don(320,48,5.2,L=.75,click=.35,over=.2,extra=lambda t:.3*sweep(t,1800,120,18)*np.exp(-t*16)),pyong()),
 (don(160,82,9,click=.8,over=.6,pitch=.85,extra=lambda t:.35*hit(t,180,900,28)),ka([(620,1),(1010,.8),(1720,.4)],42,snap=.6,pitch=.72)),
 (don(230,92,10,L=.5,click=.9,over=.5,wet=.22,pitch=1.2),ka([(1750,1),(2600,.8),(4100,.5)],62,snap=1.2,pitch=1.25)),
 (don(175,64,7,extra=bell(.22,9,[3100,4170,5230,6480])),ting()),
]
for i,(d,k) in enumerate(KIT): save(f"don{i}",*d);save(f"ka{i}",*k)
# 쾅: 두 손으로 함께 칠 때. 그 북의 쿵을 낮추어 겹치고, 배 속까지 울리는 저음과 터지는 소리를 더한다
for i in range(5):
    w=wave.open(O+f"don{i}.wav");y=np.frombuffer(w.readframes(w.getnframes()),"<i2")/32768;t=T(1.0);n=len(t);low=np.interp(np.arange(n)*.72,np.arange(len(y)),y,right=0);hi=np.interp(np.arange(n)*1.02,np.arange(len(y)),y,right=0)
    x=1.1*low+.6*hi+.9*sweep(t,150,42,14)*np.exp(-t*4.5)+.9*hit(t,250,2600,15)+.5*hit(t,1500,9000,42)+.35*hit(t,120,700,7);save(f"kwang{i}",room(x,.35,9,150,4000),3.2)
# 챙: 드럼의 큰 심벌. 서로 어긋난 쇳소리 여럿 + 쏴 하고 퍼지는 소리. 노래의 네 마디 첫 박에 북과 함께 울린다
t=T(1.5);fs=rng.uniform(420,9500,46);x=sum(np.sin(2*np.pi*f*t+p)*np.exp(-t*(2.2+f/2600))/(1+f/5000) for f,p in zip(fs,rng.uniform(0,6.28,46)))/9
x=x+1.5*hit(t,3200,14000,3.6)+1.6*hit(t,1200,9000,16)+.8*hit(t,300,2500,60)
save("chang",x*np.minimum(1,t/.0015),1.5)
