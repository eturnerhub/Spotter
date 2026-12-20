"""Contact sheet of exercise figures in the WebGL renderer: python3 tests/anim_sheet.py out.png id1 id2 ...
Each row: one move at the start, middle and end of the rep (two views), so poses can be checked by eye."""
import os, sys, json, base64, io
_T=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,_T)
from gl import page
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw, ImageFont
_U='file://'+os.path.join(os.path.dirname(_T),'dist','index.html')
out=sys.argv[1]; ids=sys.argv[2:]; US=[0,.25,.5,.75,1]
JS="""(()=>{ const id=%s, us=%s, r=[]; for(const u of us){ const cv=document.createElement('canvas'); cv.style.cssText='width:420px;height:230px;position:fixed;left:0;top:0';
  document.body.appendChild(cv); GL.paint(cv,id,u,'both'); r.push(cv.toDataURL('image/png')); cv.remove(); } return JSON.stringify(r); })()"""
E=lambda pg,c: pg.evaluate("c=>window.__t(c)",c)
with sync_playwright() as p:
    b,ctx,pg,errs=page(p,w=900,h=700,dpr=1); pg.goto(_U); pg.wait_for_timeout(900)
    rows=[]
    for i in ids:
        ok=E(pg,f"!!(EX['{i}']&&EX['{i}'].anim&&!EX['{i}'].anim.np)")
        ims=[(lambda im: Image.alpha_composite(Image.new('RGBA',im.size,'#262a4e'),im).convert('RGB'))(Image.open(io.BytesIO(base64.b64decode(s.split(',')[1]))).convert('RGBA')) for s in json.loads(E(pg,JS%(json.dumps(i),json.dumps(US))))] if ok else []
        rows.append((i,ims))
    f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',14)
    W=max((sum(im.width for im in r)+10*len(r) for _,r in rows if r),default=400); H=sum((max((im.height for im in r),default=30)+22) for _,r in rows)
    sh=Image.new('RGB',(W+10,H+10),'#f4efe9'); d=ImageDraw.Draw(sh); y=5
    for i,r in rows:
        d.text((8,y),i+('' if r else '  (no animation)'),fill='#222',font=f); y+=18; x=5
        for im in r: sh.paste(im,(x,y)); x+=im.width+10
        y+=max((im.height for im in r),default=12)+4
    sh.save(out); print(out, 'errs', errs[:3]); b.close()
