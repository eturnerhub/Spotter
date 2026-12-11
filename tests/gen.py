import os as _os, pathlib as _pl; _T=_os.path.dirname(_os.path.abspath(__file__)); _R=_os.path.dirname(_T); _U=_pl.Path(_R,'dist','index.html').as_uri(); _O=_os.path.join(_T,'out'); _os.makedirs(_O,exist_ok=True)
import sys, json; sys.path.insert(0,_T)
from gl import page
from playwright.sync_api import sync_playwright
setup=open(_os.path.join(_T,'setup_line.txt')).read().strip(); setup=setup[setup.index('"')+1:setup.rindex('"')]
def E(pg,c): return pg.evaluate("c=>window.__t(c)",c)
with sync_playwright() as p:
    b,ctx,pg,errs=page(p,w=390,h=844,dpr=1)
    pg.goto(_U); pg.wait_for_timeout(800)
    E(pg,setup); pg.wait_for_timeout(300)
    for c in sys.argv[1:]: print(E(pg,c))
    print('errs',errs[:4]); b.close()
