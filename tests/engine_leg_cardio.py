import os as _os, pathlib as _pl; _T=_os.path.dirname(_os.path.abspath(__file__)); _R=_os.path.dirname(_T); _U=_pl.Path(_R,'dist','index.html').as_uri(); _O=_os.path.join(_T,'out'); _os.makedirs(_O,exist_ok=True)
# cardio after a heavy leg workout: no running, jumping or burpees
import sys, json; sys.path.insert(0,_T)
from gl import page
from playwright.sync_api import sync_playwright
setup=open(_os.path.join(_T,'setup_line.txt')).read().strip(); setup=setup[setup.index('"')+1:setup.rindex('"')]
def E(pg,c): return pg.evaluate("c=>window.__t(c)",c)
with sync_playwright() as p:
    b,ctx,pg,errs=page(p,w=390,h=844,dpr=1); pg.goto(_U); pg.wait_for_timeout(600); E(pg,setup); pg.wait_for_timeout(300)
    for gear in ("{}","{out:1}","{bike:1,out:1}"):
        print('extra gear', gear, E(pg,f"""(()=>{{ const g=gearOf(todayISO()); Object.assign(g.has,{gear}); S.prof.mins=45; S.prof.cardio='more'; S.prof.eat='less'; persist(); genFresh(); const out=[];
          for(let k=0;k<14;k++){{ const d=addD(todayISO(),k); const r=planOf(d); if(!r.L) continue; const its=itemsFor(d), lo=its.filter(x=>!exOf(x).warm).reduce((a,x)=>a+['quads','hamstrings','glutes','calves'].reduce((s,m)=>s+(exOf(x).m[m]||0)*(+x.sets||0),0),0);
            const c=its.filter(x=>phaseOf(x)==='cardio'); out.push(dayTitle(d).slice(0,14)+' legs '+lo.toFixed(0)+' -> '+(c.map(x=>exOf(x).name+(x.gr?' [legs]':'')).join(',')||'no cardio')); }}
          return '\\n   '+out.join('\\n   '); }})()"""))
    print('errs',errs[:3]); b.close()
