# 같은 연한 색 칸에 놓을 때: 동그라미 가장자리의 바탕만 스르르 사라지게(물건은 그대로)
import numpy as np, io, json
from PIL import Image
from scipy import ndimage as nd
D='/tmp/claude-0/s/926865632091/scratchpad/draft/'; T=json.load(open(D+'tint.json')); Z=json.load(open(D+'geo.json')); N='find wish pig perf rank drop compare wallet newcard edit'.split(); W=Image.new('RGB',(5*300,600))
for i,n in enumerate(N):
    a=np.asarray(Image.open(D+'new/'+n+'.png')).astype('float32'); cx,cy,r=Z[n]; rgb,al=a[...,:3],a[...,3]/255; p=np.array([int(T[n][j:j+2],16) for j in (1,3,5)],'float32'); k=(rgb@p)/(p@p); res=np.abs(rgb-k[...,None]*p).max(2)
    Y,X=np.mgrid[0:a.shape[0],0:a.shape[1]]; h=np.hypot(X-cx,Y-cy); base=(res<16)&(k>.93); rim=np.abs(h-r)<9; light=rgb.min(2)>195
    bg=(base&(h<r+4))|(rim&light&(al>0)); obj=nd.binary_opening(~bg&(h<r+60)&(al>.5),iterations=2); bg&=~nd.binary_dilation(obj,iterations=1)|(res<9)
    keep=np.where(bg,np.clip((r-10-h)/60,0,1),1); keep=nd.gaussian_filter(keep,1.2); keep=np.where(obj&~rim,1,keep); a[...,3]*=keep
    im=Image.fromarray(a.clip(0,255).astype('uint8'),'RGBA'); q=380/max(im.size); im=im.resize((round(im.width*q),round(im.height*q)),Image.LANCZOS); c=Image.new('RGBA',(380,380)); c.paste(im,((380-im.width)//2,(380-im.height)//2)); b=io.BytesIO(); c.save(b,'WEBP',quality=84,alpha_quality=95,method=6); open(D+'img/f-'+n+'.webp','wb').write(b.getvalue())
    t=Image.new('RGBA',(300,300),T[n]); m=c.copy(); m.thumbnail((290,290)); t.alpha_composite(m,(5,5)); W.paste(t.convert('RGB'),(i%5*300,i//5*300))
W.save(D+'free.png')
