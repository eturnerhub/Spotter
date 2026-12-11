import os as _os, pathlib as _pl; _T=_os.path.dirname(_os.path.abspath(__file__)); _R=_os.path.dirname(_T); _U=_pl.Path(_R,'dist','index.html').as_uri(); _O=_os.path.join(_T,'out'); _os.makedirs(_O,exist_ok=True)
import sys; sys.path.insert(0,_T)
from gl import page
from playwright.sync_api import sync_playwright
setup=open(_os.path.join(_T,'setup_line.txt')).read().strip(); setup=setup[setup.index('"')+1:setup.rindex('"')]
def E(pg,c): return pg.evaluate("c=>window.__t(c)",c)
with sync_playwright() as p:
  for W,H in [(320,640),(844,390),(1280,800)]:
    b,ctx,pg,errs=page(p,w=W,h=H,dpr=2); pg.goto(_U); pg.wait_for_timeout(500); E(pg,setup); pg.wait_for_timeout(300)
    E(pg,"""(()=>{ const t=todayISO(), y=addD(t,-1), dy=dowOf(y); S.mode='auto'; S.prof.dow=[ (dy+5)%7, dy ].sort((a,b)=>a-b); S.since=addD(t,-10); persist(); ui.date=t; go('today'); return 0})()"""); pg.wait_for_timeout(500)
    # anything clipped inside the line: text wider or taller than its box
    clip=pg.evaluate("""()=>{ const o=[]; for(const el of document.querySelectorAll('.hmv, .hmv *')){ if(el.scrollWidth>el.clientWidth+1||el.scrollHeight>el.clientHeight+1) o.push(el.className||el.tagName); } const r=document.querySelector('.hmv').getBoundingClientRect(), h=document.querySelector('.hero').getBoundingClientRect(); return {o, inHero: r.left>=h.left&&r.right<=h.right}; }""")
    pg.screenshot(path=_O+f'/m_{W}.png'); print(W,H,clip)
    pg.click('[data-act=mvrest]'); pg.wait_for_timeout(500); pg.screenshot(path=_O+f'/r_{W}.png')
    print('  rest clip', pg.evaluate("""()=>{ const o=[]; for(const el of document.querySelectorAll('.hmv, .hmv *')){ if(el.scrollWidth>el.clientWidth+1||el.scrollHeight>el.clientHeight+1) o.push(el.className||el.tagName); } return o; }"""), errs[:2]); b.close()
