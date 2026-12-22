"""Look at moves from all round: python3 tests/anim_look.py out.png [--us 0,.5,1] [--yaws 65,335,205] [--w 250] id1 id2 ...
One row per move: each yaw (90 the near side, 0 the front, 180 the back) at each point of the rep, cropped to the figure."""
import os, sys, json, base64, io
_T=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,_T)
from gl import page
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw, ImageFont
_U='file://'+os.path.join(os.path.dirname(_T),'dist','index.html')
E=lambda pg,c: pg.evaluate("c=>window.__t(c)",c)
JS="""(()=>{ const id=%s, us=%s, ys=%s, r=[]; GL.cache(false); const cv=document.createElement('canvas'); cv.style.cssText='width:%dpx;height:%dpx;position:fixed;left:0;top:0'; document.body.appendChild(cv);
  for(const y of ys) for(const u of us){ GL.orbit(cv,id,u,y); r.push(cv.toDataURL('image/png')); } cv.remove(); GL.cache(true); return JSON.stringify(r); })()"""
def sheet(out,ids,us=(0,.5,1),yaws=(65,335,205),w=250,bld=None,cols=1):
    with sync_playwright() as p:
        b,ctx,pg,errs=page(p,w=1200,h=900,dpr=1); pg.goto(_U); pg.wait_for_timeout(900)
        if bld: E(pg,f"(()=>{{ BUILD=Object.assign({{}},BUILD,{bld}); return 1; }})()")
        rows=[]
        for i in ids:
            ims=[]
            for s in json.loads(E(pg,JS%(json.dumps(i),json.dumps(list(us)),json.dumps(list(yaws)),w*2,w*2))):
                im=Image.open(io.BytesIO(base64.b64decode(s.split(',')[1]))).convert('RGBA'); im=Image.alpha_composite(Image.new('RGBA',im.size,'#2b2f55'),im).convert('RGB'); ims.append(im)
            # one crop for the whole row, so sizes stay comparable
            bx=[1e9,1e9,0,0]
            for im in ims:
                q=Image.eval(im.convert('L'),lambda v:255 if v>62 or v<38 else 0).getbbox() or (0,0)+im.size
                bx=[min(bx[0],q[0]),min(bx[1],q[1]),max(bx[2],q[2]),max(bx[3],q[3])]
            bx=[max(0,bx[0]-6),max(0,bx[1]-6),min(ims[0].width,bx[2]+6),min(ims[0].height,bx[3]+6)]
            ims=[im.crop(bx) for im in ims]; k=min(w/ims[0].width,w*.8/ims[0].height); ims=[im.resize((int(im.width*k),int(im.height*k)),Image.LANCZOS) for im in ims]
            rows.append((i,ims))
        b.close()
    f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',13); n=len(us)*len(yaws); blocks=[]
    for i,r in rows:
        W=sum(im.width+3 for im in r)+8; H=r[0].height+20; bl=Image.new('RGB',(W,H),'#f4efe9'); d=ImageDraw.Draw(bl); d.text((4,2),i,fill='#222',font=f); x=4
        for q,im in enumerate(r): bl.paste(im,(x,18)); x+=im.width+3+(6 if (q+1)%len(us)==0 else 0)
        blocks.append(bl)
    # pack rows, several moves side by side when they are narrow
    MW=max(max(bl.width for bl in blocks),n*w if cols==1 else 0); y=0; x=0; h=0; pos=[]
    for bl in blocks:
        if x and x+bl.width>MW: x=0; y+=h+4; h=0
        pos.append((x,y)); x+=bl.width+8; h=max(h,bl.height)
    sh=Image.new('RGB',(MW+8,y+h+4),'#f4efe9')
    for bl,q in zip(blocks,pos): sh.paste(bl,q)
    sh.save(out); print(out,sh.size,'errs',errs[:2])
if __name__=='__main__':
    a=sys.argv[1:]; out=a.pop(0); kw={}
    for k,c in (('us',lambda s:[float(v) for v in s.split(',')]),('yaws',lambda s:[int(v) for v in s.split(',')]),('w',int),('bld',str)):
        if '--'+k in a: i=a.index('--'+k); kw[k]=c(a[i+1]); del a[i:i+2]
    sheet(out,a,**kw)
