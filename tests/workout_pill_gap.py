import os as _os, pathlib as _pl; _T=_os.path.dirname(_os.path.abspath(__file__)); _R=_os.path.dirname(_T); _U=_pl.Path(_R,'dist','index.html').as_uri(); _O=_os.path.join(_T,'out'); _os.makedirs(_O,exist_ok=True)
# the gap between the header and the timer pill on the card, while idle, timing and resting, at six sizes
import sys; sys.path.insert(0,_T)
from gl import page
from playwright.sync_api import sync_playwright
setup=open(_os.path.join(_T,'setup_line.txt')).read().strip(); setup=setup[setup.index('"')+1:setup.rindex('"')]
def E(pg,c): return pg.evaluate("c=>window.__t(c)",c)
def begin(pg):   # a move not started yet waits behind Start
    b=pg.locator('#ses .pane:not(.peek) [data-act=begin]')
    if b.count(): b.first.click(); pg.wait_for_timeout(150)
G="(()=>{ const t=document.querySelector('#ses .pane:not(.peek) .tpill'), h=document.querySelector('#ses .s-band'); if(!t||t.classList.contains('off')) return 'no pill'; return Math.round(t.getBoundingClientRect().top-h.getBoundingClientRect().bottom); })()"
with sync_playwright() as p:
  for (W,H) in [(320,568),(360,645),(390,844),(667,375),(844,390),(1280,800)]:
    b,ctx,pg,errs=page(p,w=W,h=H,dpr=1); pg.goto(_U); pg.wait_for_timeout(600); E(pg,setup); pg.wait_for_timeout(300)
    E(pg,"(()=>{ for(let k=0;k<7;k++){ const x=addD(todayISO(),k); if(planOf(x).L){ ui.date=x; break; } } go('today'); return 0; })()"); pg.wait_for_timeout(400)
    pg.click('[data-act=start]'); pg.wait_for_timeout(2500); out=['idle '+str(E(pg,G))]
    begin(pg); pg.wait_for_timeout(1800); out.append('timing '+str(E(pg,G)))
    E(pg,"(()=>{ const it=itemsFor(ui.date).find(x=>phaseOf(x)==='main'); T=null; ui.active=it.id; render(); return 0; })()"); pg.wait_for_timeout(600)
    begin(pg); pg.click('#ses .pane:not(.peek) [data-act=set]'); pg.wait_for_timeout(2200); out.append('rest '+str(E(pg,G)))
    print(f'{W}x{H}: gap under header (px):', ', '.join(out), errs[:2]); b.close()
