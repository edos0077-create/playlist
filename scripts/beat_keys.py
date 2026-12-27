# 바니 비트 누름 소리: 흰 버튼 "탁"(tak.wav), FX 버튼 "틱"(tik.wav). 오락실 단추가 바닥에 닿는 소리와 스위치 딸깍을 계산으로 만든다.
# 저장소 맨 위에서: python scripts/beat_keys.py  (numpy 필요)
import numpy as np, wave
R=44100;rng=np.random.default_rng(11);T=lambda s:np.arange(int(R*s))/R
def band(x,lo,hi):
    f=np.fft.rfft(x);q=np.fft.rfftfreq(len(x),1/R);f*=1/(1+(lo/np.maximum(q,1))**4)/(1+(q/hi)**4);return np.fft.irfft(f,len(x))
def hit(t,lo,hi,k,at=0): e=np.where(t>=at,np.exp(-np.maximum(0,t-at)*k),0);x=band(rng.standard_normal(len(t)),lo,hi);return x/x.std()*e
def ring(t,fs,at=0): u=np.maximum(0,t-at);return sum(a*np.sin(2*np.pi*f*u+i)*np.exp(-u*k) for i,(f,a,k) in enumerate(fs))*(t>=at)
def save(n,x):
    x=np.tanh(x/np.abs(x).max()*1.5);f=int(R*.01);x[-f:]*=np.linspace(1,0,f);x=x/np.abs(x).max()*.9;w=wave.open(f"rhythm/sfx/{n}.wav","wb");w.setnchannels(1);w.setsampwidth(2);w.setframerate(R);w.writeframes((x*32767).astype("<i2").tobytes());w.close()
    s=np.abs(np.fft.rfft(x))**2;q=np.fft.rfftfreq(len(x),1/R);e=np.cumsum(x**2);print(n,"%d ms"%(len(x)/R*1000),"소리 대부분 %d ms"%(np.searchsorted(e,e[-1]*.9)/R*1000),"처음부터 %.1f ms"%(np.argmax(np.abs(x)>.3)/R*1000),"무게중심 %d Hz"%((s*q).sum()/s.sum()))
t=T(.09);save("tak",.8*hit(t,900,6500,260)+.55*hit(t,250,1400,95)+1.5*ring(t,[(410,.8,62),(890,1,80),(1640,.7,115),(2750,.35,170)])+.22*hit(t,2500,9000,420,.011))
t=T(.045);save("tik",.55*hit(t,2600,11000,620)+1.3*ring(t,[(2350,.7,190),(3900,1,260),(6100,.5,360)])+.3*hit(t,3500,12000,800,.007))
