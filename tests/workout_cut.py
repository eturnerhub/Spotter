import os as _os, pathlib as _pl; _T=_os.path.dirname(_os.path.abspath(__file__)); _R=_os.path.dirname(_T); _U=_pl.Path(_R,'dist','index.html').as_uri(); _O=_os.path.join(_T,'out'); _os.makedirs(_O,exist_ok=True)
# cut-off check for the rebuilt workout screen: the rest panel, the last five seconds, Go, the timer states, the list of sets
import sys; sys.path.insert(0,_T)
from gl import page
from playwright.sync_api import sync_playwright
setup=open(_os.path.join(_T,'setup_line.txt')).read().strip(); setup=setup[setup.index('"')+1:setup.rindex('"')]
CLIP=open(_os.path.join(_T,'clip.js')).read()
def E(pg,c): return pg.evaluate("c=>window.__t(c)",c)
def begin(pg):   # a move not started yet waits behind Start
    b=pg.locator('#ses .pane:not(.peek) [data-act=begin]')
    if b.count(): b.first.click(); pg.wait_for_timeout(150)
with sync_playwright() as p:
  for (w,h) in [(320,640),(390,844),(844,390),(1280,800)]:
    b,ctx,pg,errs=page(p,w=w,h=h,dpr=1); pg.goto(_U); pg.wait_for_timeout(500); E(pg,setup); pg.wait_for_timeout(300)
    rep={}
    def chk(lab,root='#ses'):
        # (a card may still be growing when the computer is busy: what's cut has to be cut a second later too)
        for wait in (700,1200):
            pg.wait_for_timeout(wait); pg.evaluate(CLIP); pg.wait_for_timeout(60); r=pg.evaluate("s=>window.__clip(document.querySelector(s))",root)
            r=[x for x in (r or []) if 'div#live.sr' not in str(x) and '.peek' not in str(x)]
            if not r: break
        if r: rep[lab]=r
    E(pg,"(()=>{ for(let k=0;k<7;k++){ const x=addD(todayISO(),k); if(planOf(x).L){ ui.date=x; break; } } go('today'); return 0; })()"); pg.wait_for_timeout(400)
    pg.click('[data-act=start]'); pg.wait_for_timeout(3300); chk('start (warm-up)')
    E(pg,"(()=>{ const it=itemsFor(ui.date).find(x=>+x.wt>0&&x.sets>=3); ui.active=it.id; render(); return 0; })()"); chk('lift idle')
    begin(pg); chk('lift working'); pg.click('#ses .pane:not(.peek) [data-act=set]'); chk('rest panel')
    pg.click('#ses .sxl-p [data-act=rpick] >> nth=3'); chk('go lighter prompt')
    if pg.query_selector('#ses .sfin [data-act=fin2]'):
        pg.click('#ses .sfin [data-act=fin2]'); chk('finishing the set lighter')
        pg.click('#ses .pane:not(.peek) [data-act=finpart]'); chk('back with both parts')
    else: rep['no finish offer']=1
    E(pg,"(()=>{ R.end=Date.now()+4000; onTick(); return 0})()"); chk('last seconds')
    E(pg,"(()=>{ R.end=Date.now()+100; return 0})()"); pg.wait_for_timeout(200); chk('go')
    pg.wait_for_timeout(800)
    E(pg,"(()=>{ const its=itemsFor(ui.date), p=prog(ui.date), it=its.find(x=>x.id===ui.active); p.d[it.id]=it.sets-1; stopRest(true); ui.edit=null; render(); return 0})()")
    begin(pg); pg.click('#ses .pane:not(.peek) [data-act=set]'); chk('last set (its moment)')
    pg.wait_for_timeout(1800); chk('next move (ready)')
    begin(pg); chk('next move (working)')
    E(pg,"(()=>{ const its=itemsFor(ui.date), p=prog(ui.date), c=curItem(its,p); p.d[c.id]=2; setLog(ui.date,c,0,{r:c.reps,w:+c.wt||0}); setLog(ui.date,c,1,{r:c.reps-2,w:+c.wt||0}); persist(); render(); return 0})()")
    pg.click('#ses .sxt-s'); chk('your sets'); pg.click('#ses .slg >> nth=1'); chk('editor'); pg.click('#ses [data-act=qok]'); pg.wait_for_timeout(300)
    E(pg,"""(()=>{ const d=ui.date; const k=Object.keys(EX).find(k=>EX[k].type==='time'&&EX[k].uni&&EX[k].ph==='cool'); (S.extra[d]=S.extra[d]||[]).push({id:'tuni1',ex:k,sets:2,sec:30,reps:0,wt:'bw'}); persist(); stopRest(true); ui.logv=null; ui.active='tuni1'; render(); return 0; })()""")
    chk('timed idle'); E(pg,"(()=>{ startTimed('tuni1'); return 0; })()"); chk('timed lead')
    E(pg,"(()=>{ startWork('tuni1'); T.end=Date.now()+(T.half+.2)*1000; return 0; })()"); chk('switch')
    pg.click('#ses [data-act=tpause]'); chk('paused')
    print(f'== {w}x{h}:', len(rep), 'problems', errs[:2])
    for k,v in rep.items(): print('  ',k,'::',str(v)[:300])
    b.close()
