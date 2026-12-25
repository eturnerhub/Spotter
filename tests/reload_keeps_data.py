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
# ---------- data security checks (Dec 18): every line prints PASS or FAIL, and the total comes last ----------
K="'ethan-workout-v1'"
fails=[]
def chk(c,msg):
    print(('PASS ' if c else 'FAIL ')+msg)
    if not c: fails.append(msg)
def fresh(p):
    b,ctx,pg,errs=page(p,w=390,h=844,dpr=1); pg.goto(_U); pg.wait_for_timeout(600); E(pg,setup); pg.wait_for_timeout(300)
    E(pg,"(()=>{ let d=todayISO(); for(let k=0;k<7&&!planOf(d).L;k++) d=addD(d,-1); const it=itemsFor(d).find(x=>!x.blk&&!exOf(x).warm); setLog(d,it,0,{r:it.reps||10,w:it.wt==='bw'?0:+it.wt,pr:it.reps,ns:it.sets}); persist(); return 0; })()")
    return b,pg,errs
BROKEN='{"prof":{"done":1,'
with sync_playwright() as p:
    # 1. restoring a backup while the lock is on (saved data couldn't be opened): the lock lifts and the restore is saved
    b,pg,errs=fresh(p); bk=E(pg,"backupText()"); before=E(pg,FP)
    pg.evaluate(f"localStorage.setItem({K},'{BROKEN}')"); pg.reload(); pg.wait_for_timeout(1500)
    chk(E(pg,"!!LOADERR"), 'unreadable data turns the lock on')
    chk(E(pg,"!!document.querySelector('.loadfail [data-act=bkopen]')"), 'the notice offers Restore a backup')
    E(pg,"(r=>{ restoreBackup(r); return 0; })("+json.dumps(bk)+")"); pg.wait_for_timeout(500)
    chk(E(pg,"LOADERR===null"), 'restore clears the lock')
    chk(pg.evaluate(f"localStorage.getItem({K}+':rescue')") is None, 'restore drops the copy kept safe')
    chk(pg.evaluate(f"localStorage.getItem({K})")!=BROKEN, 'restore is written to storage')
    pg.reload(); pg.wait_for_timeout(1500)
    chk(E(pg,FP)==before and E(pg,"LOADERR===null") and not E(pg,"!!document.querySelector('.loadfail')"), 'restore survives a reload, no notice')
    # 2. Undo right after that restore puts back exactly what was stored (no empty state saved over anything)
    pg.evaluate(f"localStorage.setItem({K},'{BROKEN}')"); pg.reload(); pg.wait_for_timeout(1500)
    E(pg,"(r=>{ restoreBackup(r); return 0; })("+json.dumps(bk)+")"); pg.wait_for_timeout(400)
    pg.click('#toast [data-act=undo], #toast button'); pg.wait_for_timeout(400)
    chk(E(pg,"!!LOADERR") and pg.evaluate(f"localStorage.getItem({K})")==BROKEN and pg.evaluate(f"localStorage.getItem({K}+':rescue')")==BROKEN, 'Undo puts back the stored text, the copy kept safe and the lock')
    E(pg,"persist(),0"); chk(pg.evaluate(f"localStorage.getItem({K})")==BROKEN, 'nothing saves over it after Undo')
    print('   errs', errs[:2]); b.close()

    # 3. a backup that can't be cleaned is refused without touching anything
    b,pg,errs=fresh(p); raw0=pg.evaluate(f"localStorage.getItem({K})")
    E(pg,"openBackup(),0"); pg.wait_for_timeout(300)
    E(pg,"(()=>{ const bk=backupText(), s0=sanitize; sanitize=()=>{ throw new Error('test: cleaning failed'); }; try{ restoreBackup(bk); } finally { sanitize=s0; } return 0; })()"); pg.wait_for_timeout(300)
    chk(E(pg,"!document.querySelector('#bkerr').hidden"), 'and says so on the restore sheet')
    chk(pg.evaluate(f"localStorage.getItem({K})")==raw0, 'a backup that throws while cleaning changes nothing')
    print('   errs', errs[:2]); b.close()

    # 4. 30-minute timed sets: log, item lengths in your own workouts, today's changes and bonus workouts survive a reload
    b,pg,errs=fresh(p)
    td, tid = json.loads(E(pg,"""JSON.stringify((()=>{ const d=[0,1,2,3,4,5,6].map(i=>addD(todayISO(),i)).find(x=>itemsFor(x).length)||todayISO();
      const k=Object.keys(EX).find(k=>EX[k].type==='time'&&EX[k].warm&&!EX[k].uni);
      const it=itemsFor(d).find(x=>exOf(x).type==='time')||itemsFor(d)[0];
      S.progress[d]=S.progress[d]||{d:{}}; S.progress[d].l=S.progress[d].l||{}; S.progress[d].l[it.id]=[{e:it.ex,s:1800,ps:1800}];
      (S.mods[d]=S.mods[d]||{})[it.id]={sec:1800};
      S.bonus[addD(d,1)]={name:'Long cardio',items:[{id:'b1',ex:k,sets:1,wt:'bw',sec:1800}],rec:0,mins:40};
      const L=Object.values(S.loadouts)[0]; if(L) L.items.push({id:'lng1',ex:k,sets:1,wt:'bw',sec:1800});
      persist(); return [d, it.id]; })())"""))
    pg.reload(); pg.wait_for_timeout(1500)
    got=json.loads(E(pg,"""JSON.stringify((()=>{ const d='"""+td+"""', id='"""+tid+"""', L=Object.values(S.loadouts)[0];
      return {log:(S.progress[d].l[id]||[])[0], mod:(S.mods[d]||{})[id], bonus:(S.bonus[addD(d,1)]||{items:[{}]}).items[0].sec, lo:L&&(L.items.find(x=>x.id==='lng1')||{}).sec}; })())"""))
    print('   30-minute values after reload', got)
    chk(got['log'] and got['log'].get('s')==1800 and got['log'].get('ps')==1800, '30-minute timed log (s, ps) kept')
    chk((got['mod'] or {}).get('sec')==1800, "30-minute change to today's move kept")
    chk(got['bonus']==1800, '30-minute bonus workout move kept')
    chk(got['lo'] in (1800,None), '30-minute move in your own workout kept')
    E(pg,f"(()=>{{ const d='{td}'; S.progress[d].l['{tid}'][0].s=3700; persist(); return 0; }})()"); pg.reload(); pg.wait_for_timeout(1500)
    chk(E(pg,f"S.progress['{td}'].l['{tid}']? S.progress['{td}'].l['{tid}'][0].s: -1")==3600, 'over 60 minutes is held to 60')
    print('   errs', errs[:2]); b.close()

    # 5. Undo covers bonus workouts and soreness
    b,pg,errs=fresh(p)
    ok=E(pg,"""(()=>{ const d=addD(todayISO(),1); S.bonus[d]={name:'Extra',items:[],rec:1,mins:20}; S.sore={chest:{d:todayISO(),lv:2}};
      const u=snapshot(); delete S.bonus[d]; S.sore={}; u(); return !!S.bonus[d]&&!!S.sore.chest; })()""")
    chk(ok, 'Undo brings back a deleted bonus workout and cleared soreness')
    b.close()

    # 6. data that quietly goes missing while loading (no error, just fewer logged days) turns the lock on; the stored copy stays
    b,pg,errs=fresh(p)
    E(pg,"""(()=>{ const o=JSON.parse(backupText()); const d=Object.keys(o.progress).find(k=>o.progress[k].l&&Object.keys(o.progress[k].l).length);
      const P=o.progress[d]; const mk=e=>{ const c=JSON.parse(JSON.stringify(P)); for(const id in c.l) c.l[id]=c.l[id].map(x=>Object.assign({},x,{e})); return c; };
      for(let i=1;i<=3;i++) o.progress[addD(d,-i*2)]=mk('not_a_move');
      window.__shrink=JSON.stringify(o);
      const g=JSON.parse(backupText()); for(let i=1;i<=3;i++) g.progress[addD(d,-i*2)]=mk(P.l[Object.keys(P.l)[0]][0].e); window.__ok=JSON.stringify(g); return 0; })()""")
    shrink=E(pg,"window.__shrink"); good=E(pg,"window.__ok")
    pg.evaluate("r=>localStorage.setItem('ethan-workout-v1',r)",shrink); pg.reload(); pg.wait_for_timeout(1500)
    chk(E(pg,"!!LOADERR") and pg.evaluate(f"localStorage.getItem({K})")==shrink and pg.evaluate(f"localStorage.getItem({K}+':rescue')")==shrink, 'most logged days lost on load: lock on, stored copy untouched')
    pg.evaluate("r=>{ localStorage.removeItem('ethan-workout-v1:rescue'); localStorage.setItem('ethan-workout-v1',r); }",good); pg.reload(); pg.wait_for_timeout(1500)
    chk(E(pg,"LOADERR===null"), 'the same data with real moves loads normally')
    print('   errs', errs[:2]); b.close()

    # 7. an error while bringing old saves up to date leaves the stored copy exactly as it was
    b,pg,errs=fresh(p); raw0=pg.evaluate(f"localStorage.getItem({K})")
    E(pg,"(()=>{ LOADRAW=localStorage.getItem(KEY); LOADERR=null; freezePast=()=>{ throw new Error('test: migration failed'); }; for(const _ of bootData()); return 0; })()")
    chk(E(pg,"!!LOADERR") and pg.evaluate(f"localStorage.getItem({K})")==raw0 and pg.evaluate(f"localStorage.getItem({K}+':rescue')")==raw0, 'migration error: lock on, stored copy untouched, copy kept safe')
    E(pg,"(()=>{ S.prof.name='x'; persist(); return 0; })()"); chk(pg.evaluate(f"localStorage.getItem({K})")==raw0, 'no save gets through while locked')
    b.close()

    # 8. the stored copy gone but the copy kept safe still there: it's loaded, saved, and the safe copy dropped
    b,pg,errs=fresh(p); before=E(pg,FP); raw0=pg.evaluate(f"localStorage.getItem({K})")
    pg.evaluate(f"r=>{{ localStorage.removeItem({K}); localStorage.setItem({K}+':rescue',r); }}",raw0); pg.reload(); pg.wait_for_timeout(1500)
    chk(E(pg,FP)==before and pg.evaluate(f"localStorage.getItem({K})") is not None and pg.evaluate(f"localStorage.getItem({K}+':rescue')") is None, 'missing stored copy: loaded from the copy kept safe')
    print('   errs', errs[:2]); b.close()
print('ALL problems', bad+len(fails), fails)
