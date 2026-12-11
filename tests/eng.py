import os as _os, pathlib as _pl; _T=_os.path.dirname(_os.path.abspath(__file__)); _R=_os.path.dirname(_T); _U=_pl.Path(_R,'dist','index.html').as_uri(); _O=_os.path.join(_T,'out'); _os.makedirs(_O,exist_ok=True)
import sys; sys.path.insert(0,_T)
from gl import page
from playwright.sync_api import sync_playwright
setup=open(_os.path.join(_T,'setup_line.txt')).read().strip(); setup=setup[setup.index('"')+1:setup.rindex('"')]
js=open(_os.path.join(_T,'eng.js')).read()
def E(pg,c): return pg.evaluate("c=>window.__t(c)",c)
with sync_playwright() as p:
    for mode in sys.argv[1].split(','):
        b,ctx,pg,errs=page(p,w=390,h=844,dpr=1)
        pg.goto(_U); pg.wait_for_timeout(700)
        E(pg,setup); pg.wait_for_timeout(200)
        for c in sys.argv[2:]: E(pg,c)
        E(pg,"window.__MODE='%s'"%mode); print('==',mode); print(E(pg,js)); print('errs',errs[:3]); b.close()
