import os as _os, pathlib as _pl; _T=_os.path.dirname(_os.path.abspath(__file__)); _R=_os.path.dirname(_T); _U=_pl.Path(_R,'dist','index.html').as_uri(); _O=_os.path.join(_T,'out'); _os.makedirs(_O,exist_ok=True)
import sys, os; sys.path.insert(0,_T)
from gl import page
from playwright.sync_api import sync_playwright
setup=open(_os.path.join(_T,'setup_line.txt')).read().strip(); setup=setup[setup.index('"')+1:setup.rindex('"')]
hist=open(_os.path.join(_T,'sim2.js')).read(); out=sys.argv[1]; os.makedirs(out,exist_ok=True)
W=int(os.environ.get('W','390')); H=int(os.environ.get('H','844'))
def E(pg,c): return pg.evaluate("c=>window.__t(c)",c)
with sync_playwright() as p:
    b,ctx,pg,errs=page(p,w=W,h=H,dpr=2)
    pg.goto(_U); pg.wait_for_timeout(900)
    E(pg,setup); pg.wait_for_timeout(300); E(pg,"window.__MODE='hit'"); E(pg,hist)
    for i,c in enumerate(sys.argv[2:]):
        if c.startswith('click:'): pg.click(c[6:]); pg.wait_for_timeout(700)
        elif c.startswith('shot:'):
            n=c[5:]; full=n.endswith('!'); n=n.rstrip('!'); pg.screenshot(path=f'{out}/{n}.png',full_page=full)
        else: E(pg,c); pg.wait_for_timeout(900)
    print(errs[:3]); b.close()
