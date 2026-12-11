import os as _os, pathlib as _pl; _T=_os.path.dirname(_os.path.abspath(__file__)); _R=_os.path.dirname(_T); _U=_pl.Path(_R,'dist','index.html').as_uri(); _O=_os.path.join(_T,'out'); _os.makedirs(_O,exist_ok=True)
# hard sets and minutes per workout at 20 to 60 minutes, and the rest times in use
import sys, json; sys.path.insert(0,_T)
from gl import page
from playwright.sync_api import sync_playwright
setup=open(_os.path.join(_T,'setup_line.txt')).read().strip(); setup=setup[setup.index('"')+1:setup.rindex('"')]
def E(pg,c): return pg.evaluate("c=>window.__t(c)",c)
with sync_playwright() as p:
    b,ctx,pg,errs=page(p,w=390,h=844,dpr=1); pg.goto(_U); pg.wait_for_timeout(600); E(pg,setup); pg.wait_for_timeout(300)
    for mins in (20,30,45,60):
        print(mins,'min:', E(pg,f"""(()=>{{ S.prof.mins={mins}; persist(); genFresh(); const ws=wkStart(todayISO()), out=[]; let sets=0, days=0, tm=0;
          for(let w=0;w<4;w++) for(const d of wkDates(addD(ws,7*w))){{ const r=planOf(d); if(!r.L) continue; const its=itemsFor(d).filter(x=>!exOf(x).warm); days++; sets+=its.reduce((a,x)=>a+(+x.sets||0),0); tm+=minsOf(itemsFor(d)); }}
          const rs=[...new Set(Object.keys(EX).filter(k=>!EX[k].warm).map(k=>restSec(EX[k])))].sort((a,b)=>a-b);
          return 'hard sets per workout '+(sets/days).toFixed(1)+' | minutes per workout '+(tm/days).toFixed(1)+' | rest values '+rs.join(','); }})()"""))
    b.close()
