import os as _os, pathlib as _pl; _T=_os.path.dirname(_os.path.abspath(__file__)); _R=_os.path.dirname(_T); _U=_pl.Path(_R,'dist','index.html').as_uri(); _O=_os.path.join(_T,'out'); _os.makedirs(_O,exist_ok=True)
# reopening the app must keep everything: set up a full profile (disciplines, sports, life stage), log a set, reload, compare
import sys, json; sys.path.insert(0,_T)
from gl import page
from playwright.sync_api import sync_playwright
setup=open(_os.path.join(_T,'setup_line.txt')).read().strip(); setup=setup[setup.index('"')+1:setup.rindex('"')]
def E(pg,c): return pg.evaluate("c=>window.__t(c)",c)
FP="JSON.stringify({done:!!S.prof.done,kind:S.prof.kind,disc:S.prof.disc,sports:S.prof.sports,stage:S.prof.stage,due:S.prof.due,cyc:S.prof.cyc,days:Object.keys(S.progress).length,logs:Object.values(S.progress).reduce((a,p)=>a+logCount(p),0)})"
CASES=[('plain profile',"0"),
  ('with disciplines and sports',"Object.assign(S.prof,{disc:{strength:'main',yoga:'some'},sports:{golf:{s:'in',days:[5]}}})"),
  ('with life stage and check-ins',"Object.assign(S.prof,{stage:'meno',cyc:1})")]
bad=0
with sync_playwright() as p:
    for name,code in CASES:
        b,ctx,pg,errs=page(p,w=390,h=844,dpr=1); pg.goto(_U); pg.wait_for_timeout(600); E(pg,setup); pg.wait_for_timeout(300)
        E(pg,f"(()=>{{ {code}; let d=todayISO(); for(let k=0;k<7&&!planOf(d).L;k++) d=addD(d,-1); const it=itemsFor(d).find(x=>!x.blk&&!exOf(x).warm); setLog(d,it,0,{{r:it.reps||10,w:it.wt==='bw'?0:+it.wt,pr:it.reps,ns:it.sets}}); persist(); return 0; }})()")
        before=E(pg,FP); pg.reload(); pg.wait_for_timeout(1500); after=E(pg,FP)
        ok=before==after; bad+= not ok
        print(name.ljust(30),'KEPT' if ok else 'LOST', '' if ok else f'\n   before {before}\n   after  {after}', '| errs', errs[:2]); b.close()
print('problems',bad)
# the safety net: saved data that can't be read is never written over, Today says so, and it can be saved as a backup file
with sync_playwright() as p:
    b,ctx,pg,errs=page(p,w=390,h=844,dpr=1); pg.goto(_U); pg.wait_for_timeout(500)
    pg.evaluate("localStorage.setItem('ethan-workout-v1','{\"prof\":{\"done\":1,')"); pg.reload(); pg.wait_for_timeout(1500)
    E(pg,"(()=>{ persist(); return 0; })()")
    kept=pg.evaluate("localStorage.getItem('ethan-workout-v1')")=='{"prof":{"done":1,'
    rescue=pg.evaluate("localStorage.getItem('ethan-workout-v1:rescue')")=='{"prof":{"done":1,'
    notice=pg.evaluate("!!document.querySelector('.loadfail [data-act=rescuedl]')")
    print('unreadable data: kept', kept, '| rescue copy', rescue, '| notice on Today', notice); b.close()
# a backup restored, then the app reopened: still there
with sync_playwright() as p:
    b,ctx,pg,errs=page(p,w=390,h=844,dpr=1); pg.goto(_U); pg.wait_for_timeout(600); E(pg,setup); pg.wait_for_timeout(300)
    E(pg,"(()=>{ let d=todayISO(); for(let k=0;k<7&&!planOf(d).L;k++) d=addD(d,-1); const it=itemsFor(d).find(x=>!x.blk&&!exOf(x).warm); setLog(d,it,0,{r:it.reps||10,w:it.wt==='bw'?0:+it.wt,pr:it.reps,ns:it.sets}); persist(); window.__bk=backupText(); return 0; })()")
    bk=E(pg,"window.__bk"); before=E(pg,FP)
    pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(1200)
    E(pg,"(r=>{ restoreBackup(r); return 0; })("+json.dumps(bk)+")"); pg.wait_for_timeout(500)
    pg.reload(); pg.wait_for_timeout(1500); after=E(pg,FP)
    print('restore, then reopen:', 'KEPT' if before==after else f'LOST\n  {before}\n  {after}', '| errs', errs[:2]); b.close()
