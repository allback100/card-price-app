# 받은 그림 3장 → 18개로 오리기. 동그라미 밖으로 튀어나온 물건과 그림자까지 살리고, 흰 바탕만 투명하게
import numpy as np, io
from PIL import Image, ImageFilter
from scipy import ndimage as nd
U='/root/.claude/uploads/6d7a0c36-96ab-5713-92f2-c07951484e78/'; O='/tmp/claude-0/s/926865632091/scratchpad/draft/new/'
S=[('442f3e49-image.png','find compare calc drop wish record'.split()),('bde10c41-image.png','pig newcard perf limit oldprice backup'.split()),('362d28d3-image.png','rank edit wallet paid due empty'.split())]
tint={}; geo={}
for f,names in S:
    im=Image.open(U+f).convert('RGB'); a=np.asarray(im).astype('float32'); H,W=a.shape[:2]; print(f,im.size,'모서리',a[3,3])
    m=a.min(2); solid=nd.binary_closing(m<246,iterations=2); lab,n=nd.label(nd.binary_dilation(solid,iterations=3)); size=nd.sum(solid,lab,range(1,n+1)); keep=[i+1 for i,s in enumerate(size) if s>20000]
    print(' 덩어리',len(keep)); boxes=sorted(keep,key=lambda i:((nd.center_of_mass(lab==i)[0]>H/2),nd.center_of_mass(lab==i)[1]))
    for name,i in zip(names,boxes):
        me=nd.binary_fill_holes((lab==i)&solid); y,x=np.nonzero(me); pad=34; y0,y1,x0,x1=max(0,y.min()-pad),min(H,y.max()+pad),max(0,x.min()-pad),min(W,x.max()+pad)
        A=a[y0:y1,x0:x1]; M=me[y0:y1,x0:x1]; core=nd.binary_opening(M,iterations=2)
        sat=A.max(2)-A.min(2); grey=(sat<14)&(A.min(2)>150)           # 옅은 회색 = 바닥 그림자일 수 있는 곳
        obj=core&~grey; obj=nd.binary_opening(nd.binary_fill_holes(nd.binary_closing(obj,iterations=3)),iterations=2)
        # 흰 물건(영수증, 달력)은 어두운 가장자리로 둘러싸여 채워짐. 바깥에 남은 회색은 그림자로
        l2,k=nd.label(obj); 
        if k>1: s2=nd.sum(obj,l2,range(1,k+1)); obj=np.isin(l2,[j+1 for j,v in enumerate(s2) if v>250])
        # 연한 동그라미의 자리를 재서 그 안은 모두 채움(흰 물건에 구멍이 나지 않게)
        light=(A.min(2)>170)&(sat>12)&(sat<95); past=np.median(A[light],0); q=np.abs(A-past).max(2)<16; l3,k3=nd.label(q); q=np.isin(l3,[j+1 for j,v in enumerate(nd.sum(q,l3,range(1,k3+1))) if v>300]); yy,xx=np.nonzero(q); cx,cy,r=(xx.min()+xx.max())/2,(yy.min()+yy.max())/2,min(xx.max()-xx.min(),yy.max()-yy.min())/2; Y,X=np.mgrid[0:A.shape[0],0:A.shape[1]]; obj|=np.hypot(X-cx,Y-cy)<r-3; tint[name]='#%02X%02X%02X'%tuple(int(v) for v in past)
        al=nd.gaussian_filter(nd.binary_erosion(obj,iterations=1).astype('float32'),.9); base=253.
        near=nd.binary_dilation(M,iterations=30); sh=np.clip((base-A.mean(2))/base,0,1)*near*(1-al); sh=np.where(sh<.012,0,sh)
        t=al+sh*(1-al); i2=nd.distance_transform_edt(~nd.binary_erosion(obj,iterations=2),return_distances=False,return_indices=True); C=np.where(nd.binary_erosion(obj,iterations=2)[...,None],A,A[i2[0],i2[1]])
        rgb=(C*al[...,None]+np.array([20,26,40.])*(sh*(1-al))[...,None])/np.maximum(t,1e-3)[...,None]
        out=Image.fromarray(np.dstack([np.clip(rgb,0,255),t*255]).astype('uint8'),'RGBA'); b=out.getchannel('A').point(lambda v:255 if v>8 else 0).getbbox(); out=out.crop(b); geo[name]=(cx-b[0],cy-b[1],r); out.save(O+name+'.png'); print('  ',name,out.size)
    
bg=[(33,99,224),(255,255,255),(255,233,150),(24,36,58)]; N=[n for _,l in S for n in l]; W=Image.new('RGB',(6*260,3*260))
for i,n in enumerate(N):
    c=Image.new('RGBA',(260,260),bg[i%4]+(255,)); p=Image.open(O+n+'.png'); p.thumbnail((250,250),Image.LANCZOS); c.alpha_composite(p,((260-p.width)//2,(260-p.height)//2)); W.paste(c.convert('RGB'),((i%6)*260,(i//6)*260))
W.save('new.png'); a=np.asarray(Image.open(O+'wish.png').convert('RGB')).reshape(-1,3); q=a[(a[:,2]>180)&(a[:,0]<60)]; print('파랑',np.median(q,0))

import json
json.dump(tint,open('tint.json','w')); json.dump(geo,open('geo.json','w'),default=float); print(tint)
for n in N:
    p=Image.open(O+n+'.png'); k=380/max(p.size); p=p.resize((round(p.width*k),round(p.height*k)),Image.LANCZOS); c=Image.new('RGBA',(380,380)); c.paste(p,((380-p.width)//2,(380-p.height)//2)); b=io.BytesIO(); c.save(b,'WEBP',quality=84,alpha_quality=95,method=6); open('img/g-'+n+'.webp','wb').write(b.getvalue())
