# cabin-p.webp 의 양옆을 cabin-l.webp 로 이어 붙인다 (휴대폰을 기울일 때 보이는 왼쪽 문·조수석). 저장소 맨 위에서 실행. 원래의 좁은 그림은 git 기록(5506ce1)에서 읽는다
import cv2,numpy as np,os,tempfile
S=tempfile.mkdtemp();EL,ER=300,400
import subprocess
def src(n):
    b=subprocess.run(['git','show','5506ce1:skins/drive/'+n],capture_output=True,check=True).stdout
    return cv2.imdecode(np.frombuffer(b,np.uint8),-1)
p=src('cabin-p.webp').astype(np.float32);l=src('cabin-l.webp').astype(np.float32)
def g(i): return cv2.createCLAHE(3).apply(cv2.cvtColor(i[:,:,:3].astype(np.uint8),cv2.COLOR_BGR2GRAY))
s=cv2.SIFT_create(12000,contrastThreshold=.01);kp,dp=s.detectAndCompute(g(p),None);kl,dl=s.detectAndCompute(g(l),None)
m=[a for a,b in cv2.BFMatcher().knnMatch(dl,dp,k=2) if a.distance<.75*b.distance]
A=np.float32([kl[a.queryIdx].pt for a in m]);B=np.float32([kp[a.trainIdx].pt for a in m]);H,k=cv2.findHomography(A,B,cv2.RANSAC,6)
W=941+EL+ER;Hh=1672;M=np.array([[1,0,EL],[0,1,0],[0,0,1.]])@H
w=cv2.warpPerspective(l,M,(W,Hh),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
cov=cv2.warpPerspective(np.ones(l.shape[:2],np.float32),M,(W,Hh))
P=np.zeros((Hh,W,4),np.float32);P[:,EL:EL+941]=p
# 겹치는 띠에서 어긋남을 재어 바깥으로 이어 간다
def prem(i): a=i[:,:,3:]/255; return np.clip(i[:,:,:3]*a+(1-a)*np.array([90,60,40.]),0,255).astype(np.uint8)
f=cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM);gp=cv2.cvtColor(prem(P),6);gw=cv2.cvtColor(prem(w),6);gp2=gp.copy();gp2[:,:EL]=gw[:,:EL];gp2[:,EL+941:]=gw[:,EL+941:]
fl=f.calc(gp2,gw,None);fl=np.dstack([cv2.medianBlur(fl[:,:,i],5) for i in (0,1)])
bL=np.median(fl[:,EL+6:EL+40],axis=1);bR=np.median(fl[:,EL+941-40:EL+941-6],axis=1)
bL=np.stack([cv2.GaussianBlur(bL[:,i:i+1],(1,41),12)[:,0] for i in (0,1)],1);bR=np.stack([cv2.GaussianBlur(bR[:,i:i+1],(1,41),12)[:,0] for i in (0,1)],1)
print('seam shift L',np.abs(bL[500:1335]).max(0),'R',np.abs(bR[500:1335]).max(0))
x=np.arange(W,dtype=np.float32);F=np.zeros((Hh,W,2),np.float32);FE=220
for i in (0,1):
    F[:,:,i]+=bL[:,i:i+1]*np.where(x<EL+60,np.clip(1-(EL-x)/FE,0,1),0)*(x<EL+470);F[:,:,i]+=bR[:,i:i+1]*np.where(x>EL+881,np.clip(1-(x-EL-941)/FE,0,1),0)
yy,xx=np.mgrid[0:Hh,0:W].astype(np.float32);w2=cv2.remap(w,xx+F[:,:,0],yy+F[:,:,1],cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE);c2=cv2.remap(cov,xx+F[:,:,0],yy+F[:,:,1],1)
# 밝기 맞춤 (행마다)
def gain(a,b): r=(cv2.GaussianBlur(a.mean(1),(1,121),35)+4)/(cv2.GaussianBlur(b.mean(1),(1,121),35)+4); return np.clip(r,.6,1.6)
al=lambda i:i[:,:,:3]*(i[:,:,3:]>200)
gL=gain(al(P)[:,EL:EL+40],al(w2)[:,EL:EL+40]);gR=gain(al(P)[:,EL+901:EL+941],al(w2)[:,EL+901:EL+941]);t=np.clip(1-np.abs(np.where(x<W/2,EL-x,x-EL-941))/260,0,1)[None,:,None]
G=np.where((x<W/2)[None,:,None],gL[:,None,:],gR[:,None,:]);w2[:,:,:3]=np.clip(w2[:,:,:3]*(1+(G-1)*t),0,255)
np.save(S+'/w2.npy',w2);np.save(S+'/c2.npy',c2)
bw=26;mk=np.clip((x-EL)/bw,0,1)*np.clip((EL+941-x)/bw,0,1);mk=mk[None,:,None]
o=P*mk+w2*(1-mk)
np.save(S+'/ext.npy',o)

import cv2,numpy as np,os
from PIL import Image
o=np.load(S+'/ext.npy');c2=np.load(S+'/c2.npy');w2=np.load(S+'/w2.npy');Hh,W=o.shape[:2];yy,xx=np.mgrid[0:Hh,0:W].astype(np.float32)
def pre(i): r=i.copy();r[:,:,:3]*=i[:,:,3:]/255;return r
op=pre(o);wp=pre(w2)
# 천장: 가장자리 기둥(세로줄)을 바깥으로 늘이며 조금씩 내린다
def roof(x0,sgn):
    u=np.clip((xx-x0)*sgn,0,None)/330; sh=6*u+26*u*u
    return cv2.remap(cv2.GaussianBlur(op,(1,1),0),np.clip(np.where((xx-x0)*sgn>0,x0-sgn*((xx-x0)*sgn%24)*.0,xx),0,W-1).astype(np.float32),(yy-sh).astype(np.float32),1,borderMode=cv2.BORDER_REPLICATE)
R=np.where((xx<W/2)[:,:,None],roof(EL+34,-1),roof(EL+941-34,1));R[600:]=0
# 기둥: 가로 그림이 끝나는 곳의 가로줄을 기울기대로 위로 잇는다
y0=386.;sl=.285
Pl=cv2.remap(wp,np.clip(xx+(y0-yy)*sl,0,W-1).astype(np.float32),np.full_like(xx,y0),1);y1=360.
Pr=cv2.remap(wp,np.clip(xx-(y1-yy)*.42,0,W-1).astype(np.float32),np.full_like(xx,y1),1)
Q=np.where((xx<W/2)[:,:,None],Pl,Pr)
T=Q+R*(1-Q[:,:,3:]/255)*1.0
T=np.where(R[:,:,3:]>T[:,:,3:],R,T)
a=cv2.GaussianBlur(c2,(1,1),0);yt=np.where(xx<W/2,y0,y1);k=np.clip((yy-yt)/16,0,1)[:,:,None]
bw=26;mk=(np.clip((xx-EL)/bw,0,1)*np.clip((EL+941-xx)/bw,0,1))[:,:,None]
P=op.copy();side=wp*k+T*(1-k);F=np.load(S+'/ext.npy')
p0=np.zeros_like(op);import subprocess
b=subprocess.run(['git','show','5506ce1:skins/drive/cabin-p.webp'],capture_output=True).stdout;p0[:,EL:EL+941]=pre(cv2.imdecode(np.frombuffer(b,np.uint8),-1).astype(np.float32))
out=p0*mk+side*(1-mk);A=out[:,:,3:];rgb=np.where(A>1,out[:,:,:3]/np.maximum(A/255,.004),0);r=np.clip(np.dstack([rgb,A]),0,255).astype(np.uint8)
im=Image.fromarray(cv2.cvtColor(r,cv2.COLOR_BGRA2RGBA));im.save('skins/drive/cabin-p.webp',quality=84,alpha_quality=90,method=6);print(im.size,os.path.getsize('skins/drive/cabin-p.webp'),len(b))
