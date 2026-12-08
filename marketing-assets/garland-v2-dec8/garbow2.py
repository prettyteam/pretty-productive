"""Add the moving Christmas garland + striped red bow to any picture.
python3 garbow.py in.jpg out-base [--scale 0.75] [--n 12]
Writes out-base.gif (moving) and out-base.jpg (still, for texts)."""
import math, sys, os, argparse
import numpy as np
from PIL import Image
HERE=os.path.dirname(os.path.abspath(__file__))
G=os.path.join(HERE,'gar')
ap=argparse.ArgumentParser(); ap.add_argument('src'); ap.add_argument('out')
ap.add_argument('--scale',type=float,default=0.75); ap.add_argument('--n',type=int,default=14)
ap.add_argument('--bowh',type=int,default=190); ap.add_argument('--side',type=int,default=380)
ap.add_argument('--colors',type=int,default=128); ap.add_argument('--ms',type=int,default=220)
a=ap.parse_args()
base=Image.open(a.src).convert('RGBA')
W,H=base.size; k=W/1200
from PIL import ImageFilter
def L(n): return Image.open(os.path.join(G,n+'.webp')).convert('RGBA')
def glow(l):
    # same lights as the PO receipt (visit-receipts/email-christmas-v7/anim.py)
    a_=l.getchannel('A')
    core=a_.point(lambda v:min(255,int(v*1.8)))
    halo=a_.filter(ImageFilter.GaussianBlur(2.2)).point(lambda v:min(150,int(v*1.6)))
    out=Image.new('RGBA',l.size,(255,205,90,0)); out.putalpha(halo)
    c=Image.new('RGBA',l.size,(255,248,222,0)); c.putalpha(core)
    return Image.alpha_composite(out,c)
TOPW=round(1176*k); TOPX=round(12*k); TOPY=round(4*k)
EDGE=round(34*k)
def top(n):
    im=L(n); im=im.resize((TOPW,round(im.height*TOPW/im.width)),Image.LANCZOS)
    al=np.array(im.getchannel('A')).astype(float); hh=al.shape[0]; ys=np.arange(hh)
    rows=np.where(al[:, :EDGE*2].max(axis=1)>40)[0]; cyl=rows.mean() if len(rows) else hh/2
    rows=np.where(al[:, -EDGE*2:].max(axis=1)>40)[0]; cyr=rows.mean() if len(rows) else hh/2
    for x in range(EDGE):                      # ends come to a soft point, no grey smudge
        half=(x+1)/EDGE*hh/2
        al[:,x]*=np.clip((half-np.abs(ys-cyl))/2.0,0,1)
        al[:,TOPW-1-x]*=np.clip((half-np.abs(ys-cyr))/2.0,0,1)
    im.putalpha(Image.fromarray(al.astype(np.uint8)))
    # right half = mirror of left half, seam hidden under the bow, so both top corners match (Dec 8 2026)
    h2=TOPW//2; lh=im.crop((0,0,h2,im.height)); im.paste(Image.new('RGBA',(TOPW-h2,im.height),(0,0,0,0)),(h2,0))
    im.paste(lh.transpose(Image.FLIP_LEFT_RIGHT),(TOPW-h2,0)); return im
tb=top('rgar'); tl=[glow(top('rgar-l%d'%i)) for i in range(3)]
SW=round(100*k); SH=round(a.side*k); F=round(70*k)
def side(n,off,mirror):
    im=L(n); im=im.resize((SW,round(im.height*SW/im.width)),Image.LANCZOS).crop((0,off,SW,off+SH))
    if mirror: im=im.transpose(Image.FLIP_LEFT_RIGHT)
    al=np.array(im.getchannel('A')).astype(float)
    # taper to a point (no grey ghost)
    cols=np.where(al.max(axis=0)>40)[0]; cx=(cols.min()+cols.max())/2 if len(cols) else SW/2
    xs=np.arange(SW)
    for y in range(SH-F,SH):
        half=(SH-y)/F*SW/2
        al[y]*=np.clip((half-np.abs(xs-cx))/2.0,0,1)
    T=round(26*k)
    for y in range(T): al[y]*=(y/T)
    im.putalpha(Image.fromarray(al.astype(np.uint8))); return im
sl=[side('rgarv',0,False)]+[glow(side('rgarv-l%d'%i,0,False)) for i in range(3)]
sr=[s.transpose(Image.FLIP_LEFT_RIGHT) for s in sl]  # exact mirror of the left side so both corners match (Dec 8 2026)
bow=Image.open(os.path.join(HERE,'bow.png')).convert('RGBA')
bh=round(a.bowh*k); bow=bow.resize((round(bow.width*bh/bow.height),bh),Image.LANCZOS)
def fade(im,o):
    im=im.copy(); im.putalpha(im.getchannel('A').point(lambda v:int(v*o))); return im
def stack(b,lights,ops):
    out=b.copy()
    for l,o in zip(lights,ops): out=Image.alpha_composite(out,fade(l,o))
    return out
def rot(im,ang,pivot):
    w,h=im.size; big=Image.new('RGBA',(w*3,h*3),(0,0,0,0)); big.paste(im,(w,h))
    return big.rotate(ang,resample=Image.BICUBIC,center=(w+pivot[0],h+pivot[1])),(w,h)
N=a.n; frames=[]
for i in range(N):
    t=i/N
    ops=[max(0,math.sin(2*math.pi*(t+ph)))**0.8*0.95+0.05 for ph in (0,0.33,0.66)]
    fr=base.copy()
    ang=1.0*math.sin(2*math.pi*t)
    for S,x0,sg in ((sl,round(4*k),1),(sr,W-round(4*k)-SW,-1)):
        im=stack(S[0],S[1:],ops); r,(ox,oy)=rot(im,sg*ang,(SW/2,0))
        lay=Image.new('RGBA',fr.size,(0,0,0,0)); lay.paste(r,(x0-ox,round(30*k)-oy),r); fr=Image.alpha_composite(fr,lay)
    dx=dy=0  # top garland held still, drawn over the sides
    fr.alpha_composite(stack(tb,tl,ops),(TOPX+dx,TOPY+dy))
    # bow stays still (Alexandra, Dec 3 2026)
    fr.alpha_composite(bow,(W//2-bow.width//2,round(14*k)))
    frames.append(fr.convert('RGB'))
frames[N//4].save(a.out+'.jpg',quality=92)
S=a.scale
fs=[f.resize((round(W*S),round(H*S)),Image.LANCZOS) for f in frames] if S!=1 else frames
# one shared palette from a few frames
samp=Image.new('RGB',(fs[0].width,fs[0].height*3))
for j,ix in enumerate((0,N//3,2*N//3)): samp.paste(fs[ix],(0,fs[0].height*j))
pal=samp.quantize(colors=a.colors,method=Image.MEDIANCUT)
qb=fs[0].quantize(palette=pal,dither=Image.FLOYDSTEINBERG)
ref=np.array(fs[0]).astype(int); q=[qb]
for f in fs[1:]:
    m=(np.abs(np.array(f).astype(int)-ref).sum(axis=2)>10)
    m=Image.fromarray((m*255).astype(np.uint8)).filter(ImageFilter.MaxFilter(3))
    qq=qb.copy(); qq.paste(f.quantize(palette=pal,dither=Image.FLOYDSTEINBERG),(0,0),m); q.append(qq)
q[0].save(a.out+'.gif',save_all=True,append_images=q[1:],duration=a.ms,loop=0,optimize=True,disposal=1)
print(a.out, os.path.getsize(a.out+'.gif')//1024,'KB gif', fs[0].size)
