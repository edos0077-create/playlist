# 실내 그림(cabin-p/l)에서 핸들을 오려 wheel-p/l 로, 핸들을 뺀 실내를 room-p/l 로 만든다 (핸들을 돌리기 위해). 저장소 맨 위에서 실행.
import cv2,numpy as np,os
from PIL import Image
V={'p':dict(ox=300,R=(941,1672),c=(173,868),r=(266,277),line=[(-60,680),(-28,673),(20,655),(100,650),(330,641),(400,652)],top=
[(-44,800),(-46,785),(-40,770),(-25,752),(-5,735),(8,715),(18,698),(35,680),(60,662),(95,648),(130,641),(165,638),(200,640),(235,647),(265,657),(290,672),(312,690),(325,708),(335,725),(345,742),(360,758),(378,772),(388,788),(389,803),(384,815),(372,822),(335,820),(300,818),(262,817),(248,813),(235,804),(221,797),(200,792),(175,790),(150,792),(130,797),(115,805),(100,813),(85,817),(60,820),(20,822),(0,826),(-15,830),(-30,828),(-40,815)],lo=
[(-36,919),(-20,915),(10,914),(40,914),(65,918),(78,926),(93,957),(117,981),(124,992),(132,1073),(134,1087),(115,1091),(86,1083),(55,1066),(28,1046),(0,1023),(-17,996),(-28,969),(-38,946)],ro=
[(283,922),(310,918),(345,913),(375,913),(385,922),(387,946),(377,969),(364,996),(345,1021),(317,1044),(287,1066),(256,1081),(232,1087),(229,1073),(240,1000),(244,980),(263,957),(277,934)]),
'l':dict(ox=0,R=(1673,940),c=(503.5,459),r=(245.5,240),line=[(290,300),(322,291),(400,272),(640,258),(700,267)],top=
[(314,420),(308,412),(307,398),(312,385),(326,373),(344,355),(353,337),(362,315),(375,303),(395,286),(427,272),(463,265),(510,261),(557,265),(586,270),(611,285),(632,301),(645,315),(652,333),(659,346),(677,364),(695,380),(703,394),(702,409),(694,418),(672,419),(636,418),(600,416),(578,409),(564,402),(546,397),(513,394),(481,398),(463,405),(445,414),(402,418),(366,420),(341,427),(326,427)],lo=
[(323,506),(337,504),(384,506),(420,510),(429,517),(442,538),(463,560),(470,567),(476,632),(478,654),(456,653),(427,645),(398,632),(366,607),(344,582),(328,556),(321,535),(320,517)],ro=
[(604,510),(622,506),(654,501),(686,499),(697,506),(702,520),(697,538),(686,560),(668,589),(643,614),(614,634),(586,646),(562,650),(562,632),(569,564),(589,538),(598,522)])}
for v,o in V.items():
    a=np.array(Image.open(f'skins/drive/cabin-{v}.webp').convert('RGBA')).astype(np.float32);H,W=a.shape[:2];yy,xx=np.mgrid[0:H,0:W].astype(np.float32);cx,cy=o['c'][0]+o['ox'],o['c'][1]
    pre=a.copy();pre[...,:3]*=a[...,3:]/255
    # 테두리 바깥선: 타원 가까이에서 밝기·투명도가 가장 크게 바뀌는 곳을 찾아 매끈하게 맞춘다
    g=cv2.GaussianBlur(np.dstack([pre[...,:3].mean(2)*1.0,a[...,3]*.6]),(0,0),1.1);th=np.linspace(-np.pi,np.pi,720,endpoint=False);ks=np.linspace(.965,1.035,57);P=[]
    for t in th:
        s=cv2.remap(g,(cx+np.cos(t)*o['r'][0]*ks).astype(np.float32)[None],(cy+np.sin(t)*o['r'][1]*ks).astype(np.float32)[None],1)[0];d=np.abs(np.diff(s,axis=0)).sum(1);i=d.argmax();P.append((ks[i],d[i]))
    P=np.array(P);A=np.stack([f(th*n) for n in range(0,5) for f in ((np.cos,np.sin) if n else (np.cos,))],1);w=P[:,1].clip(0,12)
    for _ in range(12):
        q=np.linalg.lstsq(A*w[:,None],P[:,0]*w,rcond=None)[0];e=np.abs(A@q-P[:,0]);w=P[:,1].clip(0,12)/(1+(e/.004)**2)
    print(v,'outer',np.round(q,4),'err',np.median(e))
    t=np.arctan2((yy-cy)/o['r'][1],(xx-cx)/o['r'][0]);rad=np.hypot((yy-cy)/o['r'][1],(xx-cx)/o['r'][0]);edge=sum(c*f(t*n) for c,(n,f) in zip(q,[(n,f) for n in range(0,5) for f in ((np.cos,np.sin) if n else (np.cos,))]))
    body=np.clip((edge-rad)*o['r'][0]/1.4+.2,0,1)
    hole=np.zeros((H*4,W*4),np.uint8)
    for k in ('top','lo','ro'):
        p=np.array(o[k],np.float32);n=len(p);z=[]; # 매끈한 곡선으로
        for i in range(n):
            p0,p1,p2,p3=p[i-1],p[i],p[(i+1)%n],p[(i+2)%n]
            for u in np.linspace(0,1,8,endpoint=False):z.append(.5*(2*p1+(p2-p0)*u+(2*p0-5*p1+4*p2-p3)*u*u+(3*p1-p0-3*p2+p3)*u**3))
        cv2.fillPoly(hole,[np.round((np.array(z)+[o['ox'],0])*4).astype(np.int32)],255)
    hole=cv2.GaussianBlur(cv2.resize(hole,(W,H),interpolation=cv2.INTER_AREA),(0,0),.7).astype(np.float32)/255
    m=body*(1-hole)
    # 핸들 그림: 화면에서 창밖과 함께 그려지던 밝기(가장자리 어둡기)를 미리 입힌다
    vx,vy=((xx-o['ox'])/o['R'][0]-.5)*1.6,(yy/o['R'][1]-.5)*1.5;rgb=np.clip(a[...,:3]*.963*(1-.16*(vx*vx+vy*vy))[...,None],0,255)
    x0,x1,y0,y1=int(cx-o['r'][0]-9),int(cx+o['r'][0]+9),int(cy-o['r'][1]-9),int(cy+o['r'][1]+9);wh=np.dstack([rgb,m*255]).round().astype(np.uint8)[y0:y1,x0:x1]
    Image.fromarray(wh).save(f'skins/drive/wheel-{v}.webp',quality=88,alpha_quality=95,method=6);print('wheel box',[x0-o['ox'],y0,x1-x0,y1-y0])
    # 핸들 뒤: 둘레의 색을 안으로 번지게 채운다
    kk=cv2.dilate((m>.01).astype(np.uint8),np.ones((5,5),np.uint8))>0;f=pre.copy();ln=np.interp(np.arange(W)-o['ox'],*zip(*o['line']));al=((yy>ln)|(rad<.95)).astype(np.float32)*255
    solid=(pre[...,3]>250)&~kk;sm=[(np.where(solid[...,None],pre[...,:3],0),solid.astype(np.float32))]
    while min(sm[-1][1].shape)>4:
        c,n=sm[-1];sm.append((cv2.resize(c,(c.shape[1]//2,c.shape[0]//2),interpolation=cv2.INTER_AREA),cv2.resize(n,(n.shape[1]//2,n.shape[0]//2),interpolation=cv2.INTER_AREA)))
    c,n=sm.pop();fill=c/np.maximum(n,1e-6)[...,None]
    while sm:
        c,n=sm.pop();up=cv2.resize(fill,(c.shape[1],c.shape[0]),interpolation=cv2.INTER_CUBIC);n1=np.clip(n,0,1)[...,None];fill=c+up*(1-n1)
    dp=np.clip(cv2.distanceTransform(kk.astype(np.uint8),2,5)/16,0,1)[...,None];fill=np.clip(cv2.GaussianBlur(fill,(0,0),2.5),0,70)*(1-.68*dp);al=cv2.GaussianBlur(al,(0,0),.8);s=kk[...,None];rm=a.copy();rm[...,:3]=np.where(s,fill,a[...,:3]);rm[...,3]=np.where(kk,al,a[...,3])
    Image.fromarray(rm.round().astype(np.uint8)).save(f'skins/drive/room-{v}.webp',quality=86,alpha_quality=92,method=6)
    print(*(f"{n}-{v} {os.path.getsize(f'skins/drive/{n}-{v}.webp')}" for n in('room','wheel')))
