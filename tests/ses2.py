import os as _os, pathlib as _pl; _T=_os.path.dirname(_os.path.abspath(__file__)); _R=_os.path.dirname(_T); _U=_pl.Path(_R,'dist','index.html').as_uri(); _O=_os.path.join(_T,'out'); _os.makedirs(_O,exist_ok=True)
import sys, io; sys.path.insert(0,_T)
from gl import page
from playwright.sync_api import sync_playwright
from PIL import Image
setup=open(_os.path.join(_T,'setup_line.txt')).read().strip(); setup=setup[setup.index('"')+1:setup.rindex('"')]
w=int(sys.argv[1]); h=int(sys.argv[2]); out=sys.argv[3]
def E(pg,c): return pg.evaluate("c=>window.__t(c)",c)
def begin(pg):   # a move not started yet waits behind Start
    b=pg.locator('#ses .pane:not(.peek) [data-act=begin]')
    if b.count(): b.first.click(); pg.wait_for_timeout(150)
with sync_playwright() as p:
    b,ctx,pg,errs=page(p,w=w,h=h,dpr=2)
    pg.goto(_U); pg.wait_for_timeout(500); E(pg,setup); pg.wait_for_timeout(300)
    d=E(pg,"(()=>{ for(let k=0;k<7;k++){ const x=addD(todayISO(),k); if(itemsFor(x).some(it=>posFor(it.ex))){ ui.date=x; break; } } go('today'); return ui.date; })()"); pg.wait_for_timeout(400)
    pg.click('[data-act=start]'); pg.wait_for_timeout(3300)
    shots=[]
    def snap(wait=500): pg.wait_for_timeout(wait); shots.append(Image.open(io.BytesIO(pg.screenshot())))
    print('move', E(pg,"(()=>{ const it=itemsFor(ui.date).find(x=>posFor(x.ex)); ui.active=it.id; render(); return it.ex; })()")); snap(600)
    begin(pg); pg.click('#ses .pane:not(.peek) [data-act=set]'); snap(400)
    pg.click('#ses [data-act=swap]'); pg.click('#sheet [data-act=swask]'); pg.wait_for_timeout(300); pg.click('#sheet [data-act=swwhy][data-v=pos]'); snap(400)
    pg.click('#sheet [data-act=swcause][data-v=tight]'); snap(400)
    pg.click('#sheet [data-act=swuse] >> nth=0'); snap(500)
    print('mob', E(pg,"JSON.stringify(S.prof.mob)"), 'items', E(pg,"itemsFor(ui.date).filter(x=>!exOf(x).warm).map(x=>x.ex+(x.auto?'(auto '+x.auto.from+')':'')).join(', ')"))
    print('cue', pg.inner_text('#ses .cue') if pg.query_selector('#ses .cue') else None)
    W=sum(s.width for s in shots)+10*(len(shots)-1); H=max(s.height for s in shots); im=Image.new('RGB',(W,H),'white'); x=0
    for s in shots: im.paste(s,(x,0)); x+=s.width+10
    im=im.resize((im.width//2,im.height//2)); im.save(out); print(im.size, len(shots), errs[:3]); b.close()
