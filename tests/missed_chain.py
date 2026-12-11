import os as _os, pathlib as _pl; _T=_os.path.dirname(_os.path.abspath(__file__)); _R=_os.path.dirname(_T); _U=_pl.Path(_R,'dist','index.html').as_uri(); _O=_os.path.join(_T,'out'); _os.makedirs(_O,exist_ok=True)
# a missed Thursday with Friday, Saturday and Sunday off: it should follow you through the rest days, up to three days
import sys, datetime; sys.path.insert(0,_T)
from gl import page
from playwright.sync_api import sync_playwright
setup=open(_os.path.join(_T,'setup_line.txt')).read().strip(); setup=setup[setup.index('"')+1:setup.rindex('"')]
def E(pg,c): return pg.evaluate("c=>window.__t(c)",c)
MODE=sys.argv[1] if len(sys.argv)>1 else 'auto'
with sync_playwright() as p:
    b,ctx,pg,errs=page(p,w=390,h=844,dpr=1)
    t0=datetime.datetime(2026,12,10,9,0)   # a Thursday
    pg.clock.install(time=t0)
    pg.goto(_U); pg.wait_for_timeout(500); E(pg,setup); pg.wait_for_timeout(300)
    print(E(pg,"""(()=>{ const t=todayISO(); S.prof.dow=[0,3]; S.since=addD(t,-10);
      if('%s'==='custom'){ S.mode='custom'; const lo=Object.keys(S.loadouts)[0], lo2=Object.keys(S.loadouts)[1]||lo; const T=tplFor(wkStart(t)); setDays(T.id,[lo,null,null,lo2,null,null,null]); }
      else S.mode='auto';
      const d0=addD(t,-3); lockDay(d0,true); const p=prog(d0); for(const it of itemsFor(d0)){ for(let k=0;k<it.sets;k++) setLog(d0,it,k, exOf(it).type==='time'? {s:it.sec,ps:it.sec}: {r:it.reps,w:it.wt==='bw'?0:+it.wt,pr:it.reps,ns:it.sets}); p.d[it.id]=it.sets; } p.fin=Date.now(); persist();
      return t+' '+dowOf(t)+' plan '+(planOf(t).L&&planOf(t).L.name)+' mode '+S.mode; })()"""%MODE))
    for k in range(1,6):
        pg.clock.set_system_time(t0+datetime.timedelta(days=k)); pg.reload(); pg.wait_for_timeout(500); E(pg,"(()=>{ ui.date=todayISO(); go(\"today\"); return 0})()"); pg.wait_for_timeout(300)
        print(E(pg,"""(()=>{ const t=todayISO(), r=planOf(t), X=(AUTO()?S.dayx:S.overrides)[t]; return t+' '+['Mon','Tue','Wed','Thu','Fri','Sat','Sun'][dowOf(t)]+': '+(r.L? r.L.name: 'rest')+' | day '+JSON.stringify(X||null)+' | missed '+JSON.stringify(S.missed)+(S.fold&&Object.keys(S.fold).length?' | fold '+JSON.stringify(Object.fromEntries(Object.entries(S.fold).map(([k,v])=>[k,v.from]))):''); })()"""))
        hm=pg.query_selector('.hmv'); print('   hero:', hm.inner_text().split('\n')[0] if hm else '-', '| why:', E(pg,'JSON.stringify((planOf(todayISO()).L||{}).why||[])')[:160])
    print('errs', errs[:3]); b.close()
