import os as _os, pathlib as _pl; _T=_os.path.dirname(_os.path.abspath(__file__)); _R=_os.path.dirname(_T); _U=_pl.Path(_R,'dist','index.html').as_uri(); _O=_os.path.join(_T,'out'); _os.makedirs(_O,exist_ok=True)
import sys; sys.path.insert(0,_T)
from gl import page
from playwright.sync_api import sync_playwright
setup=open(_os.path.join(_T,'setup_line.txt')).read().strip(); setup=setup[setup.index('"')+1:setup.rindex('"')]
def E(pg,c): return pg.evaluate("c=>window.__t(c)",c)
W=390;H=844
with sync_playwright() as p:
    b,ctx,pg,errs=page(p,w=W,h=H,dpr=2); pg.goto(_U); pg.wait_for_timeout(500); E(pg,setup); pg.wait_for_timeout(300)
    # yesterday was a workout day, today is a rest day; trained three days ago so the history is real
    print(E(pg,"""(()=>{ const t=todayISO(), y=addD(t,-1), dy=dowOf(y), dt=dowOf(t); S.mode='auto';
      S.prof.dow=[ (dy+5)%7, dy ].sort((a,b)=>a-b); S.since=addD(t,-10); persist();
      const d0=addD(t,-3); lockDay(d0,true); const p=prog(d0); for(const it of itemsFor(d0)){ for(let k=0;k<it.sets;k++) setLog(d0,it,k, exOf(it).type==='time'? {s:it.sec,ps:it.sec}: {r:it.reps,w:it.wt==='bw'?0:+it.wt,pr:it.reps,ns:it.sets}); p.d[it.id]=it.sets; } p.fin=Date.now(); persist();
      ui.date=t; go('today'); return JSON.stringify({dows:S.prof.dow, y:dowOf(y), t:dowOf(t), yplan:planOf(y).L&&planOf(y).L.name, ystat:dayStatus(y), dx:S.dayx[t], missed:S.missed, today:planOf(t).L&&planOf(t).L.name}); })()"""))
    pg.wait_for_timeout(500); pg.screenshot(path=_O+'/a_moved.png')
    print('hero line:', pg.inner_text('.hmv') if pg.query_selector('.hmv') else None)
    print('why:', E(pg,"JSON.stringify(planOf(todayISO()).L.why)"))
    pg.click('[data-act=mvrest]'); pg.wait_for_timeout(500); pg.screenshot(path=_O+'/b_rest.png')
    print('after rest:', E(pg,"JSON.stringify({dx:S.dayx[todayISO()], missed:S.missed, plan:!!planOf(todayISO()).L})"), '| toast:', pg.inner_text('#toast'))
    pg.click('[data-act=mvback]'); pg.wait_for_timeout(500)
    print('after back:', E(pg,"JSON.stringify({dx:S.dayx[todayISO()], missed:S.missed, plan:planOf(todayISO()).L&&planOf(todayISO()).L.name})"), '| toast:', pg.inner_text('#toast'))
    # the day it came from
    E(pg,"(()=>{ ui.date=addD(todayISO(),-1); render(); return 0})()"); pg.wait_for_timeout(400); pg.screenshot(path=_O+'/c_origin.png')
    print('origin notes:', pg.inner_text('.cnotes')[:200] if pg.query_selector('.cnotes') else None)
    E(pg,"(()=>{ ui.date=todayISO(); go('plan'); return 0})()"); pg.wait_for_timeout(500)
    print('plan rows:', [r.inner_text().replace('\n',' | ') for r in pg.query_selector_all('.wkc .wrow')])
    pg.screenshot(path=_O+'/d_plan.png')
    print('errs', errs[:3]); b.close()
