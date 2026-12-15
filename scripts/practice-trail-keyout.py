# 오솔길 그림(PRAC-21b) 배경 지우기: 마젠타 배경 → 투명, 장식 한 장 → 5개로 나누기, 확인판 만들기. 사용법은 docs/practice-illustrations.md
import sys, numpy as np
from PIL import Image
D=sys.argv[1]
def key(name, out, maxside):
    im=np.asarray(Image.open(f'{D}/{name}/{name}.png').convert('RGB')).astype(float)
    r,g,b=im[...,0],im[...,1],im[...,2]
    # magenta distance: high r,b, low g
    m=np.minimum(r,b)-g  # ~250 for magenta
    a=np.clip((200-m)/120,0,1)  # m>=200 -> 0 alpha, m<=80 -> 1
    # despill: pull r,b toward g where partially magenta
    spill=np.clip(np.minimum(r,b)-g,0,None)*(1-a)
    rgb=im.copy(); rgb[...,0]-=spill*0.9; rgb[...,2]-=spill*0.9
    rgba=np.dstack([np.clip(rgb,0,255),a*255]).astype(np.uint8)
    img=Image.fromarray(rgba,'RGBA')
    bb=img.getchannel('A').point(lambda v:255 if v>20 else 0).getbbox()
    img=img.crop(bb)
    img.thumbnail((maxside,maxside),Image.LANCZOS)
    img.save(out)
    return img
import os
os.makedirs(f'{D}/out',exist_ok=True)
for n,s in [('foot',96),('sign',120),('here',72),('flag',140),('flagdone',140)]:
    key(n,f'{D}/out/{n}.png',s)
# deco: split components
full=key('deco',f'{D}/out/deco-all.png',4000)
A=np.asarray(full.getchannel('A'))>20
cols=A.any(axis=0); segs=[];start=None
for x,v in enumerate(cols):
    if v and start is None: start=x
    if not v and start is not None:
        if x-start>20: segs.append((start,x))
        start=None
if start is not None: segs.append((start,len(cols)))
for i,(x0,x1) in enumerate(segs):
    p=full.crop((x0,0,x1,full.height)); p=p.crop(p.getchannel('A').point(lambda v:255 if v>20 else 0).getbbox()); p.thumbnail((90,90),Image.LANCZOS); p.save(f'{D}/out/deco{i+1}.png')
print('deco parts',len(segs))
# meadow & dirt: textures
m=Image.open(f'{D}/meadow/meadow.png').convert('RGB'); m.thumbnail((1600,1600)); m.save(f'{D}/out/meadow.png')
t=Image.open(f'{D}/dirt/dirt.png').convert('RGB').resize((256,256),Image.LANCZOS); t.save(f'{D}/out/dirt.png')
# contact sheet on checker
files=sorted(os.listdir(f'{D}/out')); W=1400; sheet=Image.new('RGB',(W,700),(255,255,255))
from PIL import ImageDraw
dr=ImageDraw.Draw(sheet)
for y in range(0,700,20):
    for x in range(0,W,20):
        if (x//20+y//20)%2: dr.rectangle([x,y,x+19,y+19],fill=(225,225,225))
x=10;y=10;rowh=0
for f in files:
    if f=='deco-all.png': continue
    im=Image.open(f'{D}/out/{f}').convert('RGBA'); im.thumbnail((300,200))
    if x+im.width>W: x=10;y+=rowh+30;rowh=0
    sheet.paste(im,(x,y),im); dr.text((x,y+im.height+2),f,fill=(0,0,0)); x+=im.width+20; rowh=max(rowh,im.height)
sheet.save(f'{D}/sheet.png'); print(files)
