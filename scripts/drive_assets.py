# 심야 드라이브 스킨의 그림 재료를 만든다. 원본(실내 그림 ip/il.png, 야경에서 나눈 plate/low/far_*.png, 문장 dl/original.png)이 있는 폴더에서 실행하고 OUT 을 이 저장소의 skins/drive/ 로 맞춘다
import cv2, numpy as np, sys
from PIL import Image
OUT='skins/drive/'
CF={'p':dict(scr=(484,788,772,926),g=[(67,772,48),(189,745,67.5),(317,774,47),(608,665,33)],crest=(174,893,78),btn=[(590,966),(623,966),(658,966)],bs=1,top=.40,
  lever=[(640,994),(660,995),(672,1003),(678,1018),(678,1045),(672,1080),(667,1106),(664,1146),(632,1146),(632,1106),(625,1080),(618,1045),(616,1018),(624,1002)]),
 'l':dict(scr=(792,398,1042,512),g=[(418,382,42),(528,354,58),(642,380,40),(911,283,26)],crest=(510,482,66),btn=[(887,541),(916,541),(945,541)],bs=.86,top=.30,
  lever=[(930,563),(948,563),(959,570),(963,582),(962,606),(956,632),(951,655),(950,692),(925,692),(925,655),(919,632),(913,606),(911,582),(918,569)])}
cr=Image.open('dl/original.png').convert('RGBA'); _a=np.asarray(cr).copy(); _n,_l,_s,_=cv2.connectedComponentsWithStats((_a[...,3]>120).astype('u1')); _k=1+_s[1:,4].argmax(); _a[...,3]=np.where(cv2.dilate((_l==_k).astype('u1'),np.ones((3,3)))>0,_a[...,3],0); cr=Image.fromarray(_a); cr=cr.crop(cr.getchannel('A').point(lambda v:255 if v>40 else 0).getbbox()); print('crest',cr.size)
for v,c in CF.items():
    im=cv2.imread(f'i{v}.png'); H,W=im.shape[:2]; yy,xx=np.mgrid[0:H,0:W].astype('f')
    # 핸들 가운데: 뭉개진 문장을 지우고 선명한 것으로
    cx,cy,h=c['crest']; m=np.zeros((H,W),'u1'); cv2.ellipse(m,(cx,cy),(int(h*.47),int(h*.58)),0,0,360,255,-1); im=cv2.inpaint(im,m,5,cv2.INPAINT_TELEA)
    w=round(h*cr.width/cr.height); e=np.asarray(cr.resize((w,h),Image.LANCZOS),'f'); x0,y0=round(cx-w/2),round(cy-h/2)
    A=np.zeros((H,W),'f'); A[y0:y0+h,x0:x0+w]=e[...,3]/255; R=np.zeros((H,W,3),'f'); R[y0:y0+h,x0:x0+w]=e[...,2::-1]
    sh=cv2.GaussianBlur(np.roll(A,(3,1),(0,1)),(0,0),2.6)*.75; f=im.astype('f')*(1-sh[...,None]); lit=1.02-.30*(yy-y0)/h; f=f*(1-A[...,None])+R*(lit*.92)[...,None]*A[...,None]
    rim=np.clip(A-np.roll(A,(1,1),(0,1)),0,1); f+=rim[...,None]*60; f=np.clip(f,0,255)
    # 계기판 속을 비운다 (눈금·숫자·바늘은 drive.js 가 그린다)
    for i,(gx,gy,r) in enumerate(c['g']):
        m=np.clip((r*.925-np.hypot(xx-gx,yy-gy))/1.2+.5,0,1)
        if i<3:
            hub=[(0,640),(318,640),(332,722),(352,748),(366,775),(362,812),(300,812),(262,815),(232,800),(205,792),(175,789),(145,793),(118,806),(100,815),(0,815)] if v=='p' else [(330,260),(650,260),(666,330),(690,368),(690,410),(640,416),(590,413),(560,400),(528,392),(495,397),(470,410),(440,416),(330,416)]
            k=np.zeros((H,W),'u1'); cv2.fillPoly(k,[np.array(hub)],255); m=m*(cv2.GaussianBlur(k,(0,0),.7)/255)
        else: m=m*(yy<gy+r*.93)
        col=np.array([5,4,6] if i<3 else [14,10,58],'f'); f=f*(1-m[...,None])+col*m[...,None]
    for bx,by in c['btn']: # 단추 글자 지우기
        z=c['bs']; m=np.zeros((H,W),'u1'); cv2.rectangle(m,(int(bx-10*z),int(by-4*z)),(int(bx+10*z),int(by+4*z)),255,-1); f=cv2.inpaint(f.astype('u1'),m,3,cv2.INPAINT_TELEA).astype('f')
    # 기어 봉 떼기
    L=np.zeros((H,W),'u1'); cv2.fillPoly(L,[np.array(c['lever'])],255,cv2.LINE_AA); la=cv2.GaussianBlur(L,(0,0),.6)/255.; lev=f.copy(); f=cv2.inpaint(f.astype('u1'),cv2.dilate(L,np.ones((5,5),'u1')),6,cv2.INPAINT_TELEA).astype('f')
    lx=[p[0] for p in c['lever']]; ly=[p[1] for p in c['lever']]; bb=(min(lx)-4,min(ly)-4,max(lx)+4,max(ly)+2); s=np.clip((yy-c['lever'][7][1]+14)/14,0,1)
    f=f*(1-(la*s)[...,None])+lev*(la*s)[...,None]
    def night(f,a=None):
        b,g,r=f[...,0],f[...,1],f[...,2]; f=f.copy(); f[...,1]=np.where(cv2.dilate((a<1).astype('u1'),np.ones((9,9)))>0,np.minimum(g,(r+b)/2*1.02),np.minimum(g,np.maximum(r,b)*1.05))
        x=(f/255)**2.2; u,w=xx/W,yy/H; top=c['top']; key=.30+.30*np.exp(-((w-top-.10)/.16)**2); warm=np.clip(u*1.25-.1,0,1)*np.exp(-((w-top)/.22)**2); cool=np.clip(1-u*1.3,0,1)*np.exp(-((w-top)/.25)**2)
        k=np.stack([key*(1-.30*warm+.35*cool),key*(1+.02*cool),key*(1+.55*warm-.12*cool)],-1)
        if v=='p': k*=np.where(w<.14,.75,1)[...,None]
        y=x*k
        for gx,gy,r in c['g']:
            m=np.clip((r*1.1-np.hypot(xx-gx,yy-gy))/3,0,1)[...,None]; y=y*(1-m)+x*.85*m
        return y**(1/2.2)*255
    o=cv2.imread(f'i{v}.png').astype('f'); mx=np.maximum(o[...,2],o[...,0]); a=1-np.clip((o[...,1]-mx-18)/150,0,1); a=np.clip((a-.12)/.85,0,1); a=cv2.erode(a,np.ones((2,2))); a[int(H*.62):]=1
    y=np.dstack([night(f,a),a*255]).clip(0,255).astype('u1'); z=np.dstack([night(lev,a),la*255]).clip(0,255).astype('u1')[bb[1]:bb[3],bb[0]:bb[2]]; print(v,'lever',bb)
    sv=lambda n,i,q:Image.fromarray(i[...,[2,1,0,3]] if i.shape[2]==4 else i[...,::-1]).save(OUT+n+'.webp',quality=q,method=6)
    sv('cabin-'+v,y,86); sv('lever-'+v,z,90); sv('far-'+v,cv2.imread(f'far_{v}.png'),84)
sv('road',cv2.imread('plate.png',cv2.IMREAD_UNCHANGED),82); lo=cv2.imread('low.png'); sv('glow',cv2.resize(lo,(415,226),interpolation=cv2.INTER_AREA),88)
