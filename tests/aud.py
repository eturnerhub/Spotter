import os as _os, pathlib as _pl; _T=_os.path.dirname(_os.path.abspath(__file__)); _R=_os.path.dirname(_T); _U=_pl.Path(_R,'dist','index.html').as_uri(); _O=_os.path.join(_T,'out'); _os.makedirs(_O,exist_ok=True)
# cut-off audit for this round: Today, Plan (with the week map), Profile and its sheets, the workout, swap, rating
import sys,json; sys.path.insert(0,_T)
from gl import page
from playwright.sync_api import sync_playwright
setup=open(_os.path.join(_T,'setup_line.txt')).read().strip(); setup=setup[setup.index('"')+1:setup.rindex('"')]
CLIP=open(_os.path.join(_T,'clip.js')).read(); hist=open(_os.path.join(_T,'sim2.js')).read()
def E(pg,c): return pg.evaluate("c=>window.__t(c)",c)
def J(pg,c): return json.loads(E(pg,f'JSON.stringify({c})'))
with sync_playwright() as p:
  for (w,h) in [(320,640),(390,844),(844,390),(1280,800)]:
    b,ctx,pg,errs=page(p,w=w,h=h,dpr=1)
    pg.goto(_U); pg.wait_for_timeout(500)
    rep={}
    def chk(lab,root=None):
        pg.evaluate(CLIP); pg.wait_for_timeout(50)
        r=pg.evaluate("s=>window.__clip(s?document.querySelector(s):document.body)",root)
        if r: rep[lab]=r
    E(pg,"(()=>{ ui.setup.i=SETUP.indexOf('move'); render(); return 0})()"); pg.wait_for_timeout(300); chk('setup move')
    E(pg,setup); pg.wait_for_timeout(300); E(pg,"window.__MODE='hit'"); E(pg,hist)
    for v in ['today','plan','progress','profile','looks','loadouts']:
        E(pg,f"(()=>{{ ui.date=todayISO(); go('{v}'); return 0; }})()"); pg.wait_for_timeout(500); chk(v)
    for t in ['body','progress','fuel']:
        E(pg,f"(()=>{{ ui.healthTab='{t}'; go('progress'); return 0; }})()"); pg.wait_for_timeout(400); chk('health '+t)
    E(pg,"(()=>{ openMus('chest'); prioTry('chest','focus'); return 0; })()"); pg.wait_for_timeout(900); chk('health inspector')
    for t in ['try','lib']:
        E(pg,f"(()=>{{ ui.trainTab='{t}'; go('plan'); return 0; }})()"); pg.wait_for_timeout(400); chk('train '+t)
    E(pg,"(()=>{ ui.trainTab='plan'; return 0; })()")
    E(pg,"(()=>{ go('plan'); openHow(); return 0; })()"); pg.wait_for_timeout(300); chk('openHow','#sheet')
    E(pg,"(()=>{ closeAll(); go('menu'); return 0; })()"); pg.wait_for_timeout(300); chk('menu')
    for f in J(pg,"Object.keys(PAGE_N)"):
        E(pg,f"(()=>{{ go('menu'); openPage('{f}'); return 0; }})()"); pg.wait_for_timeout(300); chk('page '+f)
    for f in ["openPQ('limits')","openPQ('focus')",'openLifeStage()','openKind()','openLife()']:
        E(pg,f"(()=>{{ go('menu'); openPage('focus'); {f}; return 0; }})()"); pg.wait_for_timeout(300); chk('page '+f)
    E(pg,"(()=>{ go('today'); return 0; })()"); pg.wait_for_timeout(200)
    E(pg,"(()=>{ closeAll(); openTodayAdj(todayISO()); feelSet(todayISO(),'lo'); reTop(); return 0; })()"); pg.wait_for_timeout(500); chk('adjust today','#sheet')
    for q in ['hinge','squat','ovh']:
        E(pg,f"(()=>{{ closeAll(); openPQ('{q}'); return 0; }})()"); pg.wait_for_timeout(250); chk('pq '+q,'#sheet')
    E(pg,"(()=>{ closeAll(); S.pref.no={db_bent_row:'dis',kb_swing:'hurt',seated_ohp:'pos'}; S.pref.like={goblet_squat:1}; persist(); ui.trainTab='lib'; ui.libG='no'; go('plan'); return 0; })()"); pg.wait_for_timeout(250); chk('set aside')
    E(pg,"(()=>{ ui.libG='fav'; render(); return 0; })()"); pg.wait_for_timeout(250); chk('favorites'); E(pg,"(()=>{ ui.libG=''; ui.trainTab='plan'; return 0; })()")
    E(pg,"(()=>{ closeAll(); S.prof.mob={hinge:'tight'}; S.prof.mobAt=addD(todayISO(),-22); persist(); go('today'); return 0; })()"); pg.wait_for_timeout(500); chk('today recheck')
    # the workout
    E(pg,"(()=>{ S.rest=60; for(let k=0;k<7;k++){ const x=addD(todayISO(),k); if(planOf(x).L){ ui.date=x; break; } } go('today'); return 0; })()"); pg.wait_for_timeout(400)
    pg.click('[data-act=start]'); pg.wait_for_timeout(3300)
    E(pg,"(()=>{ const it=itemsFor(ui.date).find(x=>+x.wt>0&&x.sets>=3)||itemsFor(ui.date).find(x=>!exOf(x).warm); ui.active=it.id; render(); return 0; })()"); pg.wait_for_timeout(400); chk('ses move','#ses')
    pg.click('#ses .pane:not(.peek) [data-act=begin]'); pg.wait_for_timeout(500); chk('ses working','#ses'); pg.click('#ses .pane:not(.peek) [data-act=set]'); pg.wait_for_timeout(700); chk('ses reps','#ses')   # (after the tip has folded away: 0.45 s)
    if pg.query_selector('#ses .sxl-p [data-act=rpick]'):
        chk('ses set panel','#ses')
        pg.click('#ses .sxl-p [data-act=rpick] >> nth=3'); pg.wait_for_timeout(300); chk('ses golite','#ses')
    E(pg,"(()=>{ R.end=Date.now()+6000; return 0; })()"); pg.wait_for_timeout(500); chk('ses rest last seconds','#ses')
    E(pg,"(()=>{ restGo(); return 0; })()"); pg.wait_for_timeout(400); chk('ses handoff','#ses')
    E(pg,"(()=>{ ui.edit=null; render(); return 0; })()"); pg.wait_for_timeout(300); chk('ses handoff big','#ses')
    E(pg,"(()=>{ stopRest(true); render(); openSwap(ui.active); return 0; })()"); pg.wait_for_timeout(300); chk('swap 1','#sheet')
    for why in ['pos','hurt','hard','easy','dis','gear']:
        E(pg,f"(()=>{{ ui.sw.why='{why}'; ui.sw.cause=''; reSheet(()=>openSheet(swapSheet())); return 0; }})()"); pg.wait_for_timeout(250); chk('swap '+why,'#sheet')
    E(pg,"(()=>{ closeAll(); const it=itemsFor(ui.date).find(x=>x.blk==='cardio'); if(it){ ui.active=it.id; render(); openSwap(it.id); ui.sw.why='dis'; reSheet(()=>openSheet(swapSheet())); } return 0; })()"); pg.wait_for_timeout(300); chk('swap cardio','#sheet')
    E(pg,"(()=>{ closeAll(); const p=prog(ui.date); p.fin=Date.now(); S.wfb[ui.date]={r:-1,why:['moves','long','awk','hard']}; ui.live=null; ui.ovr=null; persist(); go('today'); return 0; })()"); pg.wait_for_timeout(500); chk('rated')
    print(f'== {w}x{h}: {sum(len(v) for v in rep.values())} problems', errs[:2])
    for k,v in rep.items():
        for x in v: print('  ',k,'::',' | '.join(x))
    b.close()
