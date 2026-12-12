import math, sys
from PIL import Image, ImageSequence
W=int(sys.argv[2]) if len(sys.argv)>2 else 1200
s=W/1200
logo=Image.open(sys.argv[1]).convert('RGBA'); bb=logo.split()[3].getbbox(); logo=logo.crop(bb) if bb else logo
out=sys.argv[3]
gar=Image.open('/tmp/garland.gif'); frames=[f.convert('RGBA') for f in ImageSequence.Iterator(gar)]
gh=int(frames[0].height*W/frames[0].width)
sw=int(84*s)
base=Image.open('/tmp/rgarv.webp').convert('RGBA'); L=[Image.open(f'/tmp/rgarv-l{i}.webp').convert('RGBA') for i in range(3)]
def scl(im): return im.resize((sw,int(im.height*sw/im.width)),Image.LANCZOS)
base=scl(base); L=[scl(x) for x in L]
LW=int(230*s); logo=logo.resize((LW,int(logo.height*LW/logo.width)),Image.LANCZOS)
gap=int(40*s)
bowb=int(gh*0.90); gap=int(48*s); top_logo=bowb+gap; H=top_logo+logo.height+gap
sy=int(gh*0.14); slen=H-sy+int(10*s)
fade=int(120*s)
def strand(img):
    c=img.crop((0,0,sw,slen)).copy()
    a=c.split()[3]; px=a.load()
    for y in range(slen-fade,slen):
        k=(slen-y)/fade
        for x in range(sw): px[x,y]=int(px[x,y]*k)
    c.putalpha(a); return c
B=strand(base); LL=[strand(x) for x in L]
per=[2.6,3.1,2.2]; dl=[0,.9,1.6]
n=len(frames); dur=gar.info.get('duration',100)
outf=[]
for i,f in enumerate(frames):
    t=i*dur/1000
    cv=Image.new('RGBA',(W,H),(255,255,255,255))
    st=B.copy()
    for k in range(3):
        # loop-safe: use whole cycles across the GIF length
        T=n*dur/1000; cyc=max(1,round(T/per[k])); ph=(t/T)*cyc+dl[k]/per[k]
        o=0.2+0.8*(0.5-0.5*math.cos(2*math.pi*ph))
        l=LL[k].copy(); a=l.split()[3].point(lambda v,o=o:int(v*o)); l.putalpha(a); st.alpha_composite(l)
    cv.alpha_composite(st,(0,sy)); cv.alpha_composite(st.transpose(Image.FLIP_LEFT_RIGHT),(W-sw,sy))
    g=f.resize((W,gh),Image.LANCZOS)
    import numpy as np
    A=np.array(g); m=(A[:,:,0]>242)&(A[:,:,1]>242)&(A[:,:,2]>242); A[m,3]=0
    cv.alpha_composite(Image.fromarray(A),(0,0))
    cv.alpha_composite(logo,((W-LW)//2,top_logo))
    outf.append(cv.convert('RGB').quantize(colors=128,method=Image.MEDIANCUT,dither=Image.Dither.NONE))
outf[0].save(out,save_all=True,append_images=outf[1:],duration=dur,loop=0,optimize=True)
print(out,W,H,n)
