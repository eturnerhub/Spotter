import os as _os, pathlib as _pl; _T=_os.path.dirname(_os.path.abspath(__file__)); _R=_os.path.dirname(_T); _U=_pl.Path(_R,'dist','index.html').as_uri(); _O=_os.path.join(_T,'out'); _os.makedirs(_O,exist_ok=True)
# every recovery item on the workout card (body map, heat or cold card, contrast rounds, breathing circle). Usage: W H
import sys, json; sys.path.insert(0,_T)
from gl import page
from playwright.sync_api import sync_playwright
from PIL import Image
setup=open(_os.path.join(_T,'setup_line.txt')).read().strip(); setup=setup[setup.index('"')+1:setup.rindex('"')]
def E(pg,c): return pg.evaluate("c=>window.__t(c)",c)
W=int(sys.argv[1]); H=int(sys.argv[2])
with sync_playwright() as p:
    b,ctx,pg,errs=page(p,w=W,h=H,dpr=2); pg.goto(_U); pg.wait_for_timeout(600); E(pg,setup); pg.wait_for_timeout(300)
    E(pg,"(()=>{ for(let k=0;k<7;k++){ const x=addD(todayISO(),k); if(planOf(x).L){ ui.date=x; break; } } const g=gearOf(ui.date); for(const k of REC_GEAR) g.has[k]=1; persist(); go('today'); return 0; })()"); pg.wait_for_timeout(400)
    pg.click('[data-act=start]'); pg.wait_for_timeout(2500)
    ids=json.loads(E(pg,"JSON.stringify(Object.keys(EX).filter(k=>EX[k].rec))")); shots=[]
    for k in ids:
        E(pg,f"(()=>{{ const c=itemsFor(ui.date).filter(x=>phaseOf(x)==='cool')[0]; (S.subs[ui.date]=S.subs[ui.date]||{{}})[c.id]='{k}'; ui.active=c.id; ui.pane='watch'; render(); return 0; }})()"); pg.wait_for_timeout(500)
        f=_os.path.join(_O,f'rec_{k}.png'); pg.screenshot(path=f); shots.append(f)
    print('errs',errs[:5])
    ims=[Image.open(f).crop((0,0,W*2,int(H*2))) for f in shots]; w,h=ims[0].size; cols=5; rows=(len(ims)+cols-1)//cols
    S=Image.new('RGB',(cols*(w+10),rows*(h+10)),'white')
    for i,im in enumerate(ims): S.paste(im,((i%cols)*(w+10),(i//cols)*(h+10)))
    S=S.resize((S.width*22//100,S.height*22//100)); S.save(_os.path.join(_O,'rec_cards.png')); b.close()
