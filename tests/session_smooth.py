"""The smoother session (GEMINI.md item 10): Swap opens on the list, Confirm and Next up on the set just done, the next move
comes up half a minute into the count-up between moves (Batch 1: no countdown, no Go, nothing starting by itself), timed
moves run on their own, rests pause, and the move review after Finish.
Usage: python3 tests/session_smooth.py W H   (prints PASS or FAIL lines, then BAD [...])"""
import os as _os, pathlib as _pl, sys, json; _T=_os.path.dirname(_os.path.abspath(__file__)); _R=_os.path.dirname(_T); _U=_pl.Path(_R,'dist','index.html').as_uri(); sys.path.insert(0,_T)
from gl import page
from playwright.sync_api import sync_playwright
setup=open(_os.path.join(_T,'setup_line.txt')).read().strip(); setup=setup[setup.index('"')+1:setup.rindex('"')]
FF="""ms=>{ if(T){ T.end-=ms; if(T.start) T.start-=ms; if(T.swEnd) T.swEnd-=ms; if(T.hold) T.hold.until-=ms; }
  if(R){ if(R.up){ R.st-=ms; if(R.rdy) R.rdy-=ms; } else R.end-=ms; if(R.goEnd) R.goEnd-=ms; if(R.goAt) R.goAt-=ms; } if(ui.celeT&&ui.cele){ clearTimeout(ui.celeT); ui.cele=null; render(); } onTick(); return 1; }"""
ST="""(()=>{ const items=itemsFor(ui.date), cur=items.find(x=>x.id===ui.active); const pn=document.querySelector('#ses .pane:not(.peek)');
 return JSON.stringify({T:T?{id:T.id,ph:T.phase,set:T.set,hold:T.hold&&T.hold.k,paused:!!T.paused}:null,R:R?{nid:R.nid,next:R.next,left:Math.round((R.end-Date.now())/1000),go:R.go,up:!!R.up,el:R.up?Math.round((Date.now()-R.st)/1000):null,mark:R.mark||0,grn:!!R.grn}:null,
  active:ui.active,edit:ui.edit&&{id:ui.edit.id,k:ui.edit.k,auto:ui.edit.auto,adv:ui.edit.adv},done:cur?doneOf(S.progress[ui.date],cur)+'/'+cur.sets:null,
  btns:pn?[...pn.querySelectorAll('.s-act button')].map(b=>b.textContent.trim()).join(' | '):null, panel:pn?(pn.querySelector('.sxl-p')||{}).textContent.slice(0,140):null, pill:pn?(pn.querySelector('.tpill')||{}).textContent:null}); })()"""
def mk(p,w=390,h=844):
    b,ctx,pg,errs=page(p,w=w,h=h,dpr=1)
    pg.goto(_U); pg.wait_for_timeout(700)
    E(pg,setup); pg.wait_for_timeout(300)
    return b,pg,errs
def E(pg,c): return pg.evaluate("c=>window.__t(c)",c)
def ff(pg,ms): E(pg,f"({FF})({ms})"); pg.wait_for_timeout(60)
def st(pg): return json.loads(E(pg,ST))
def tap(pg,sel): pg.click(sel); pg.wait_for_timeout(120)
def start_day(pg,d):
    E(pg,f"ui.date='{d}'"); E(pg,"go('today')"); pg.wait_for_timeout(300)
    pg.click('[data-act=start]'); pg.wait_for_timeout(900)

W,H=(int(sys.argv[1]),int(sys.argv[2])) if len(sys.argv)>2 else (390,844)
bad=[]
def ok(c,msg):
    print(('PASS ' if c else 'FAIL ')+msg)
    if not c: bad.append(msg)
with sync_playwright() as p:
    b,pg,errs=mk(p,W,H)
    d=E(pg,"todayISO()")
    d=E(pg,"(()=>{ for(let k=0;k<14;k++){ const x=addD(todayISO(),k); const w=itemsFor(x).filter(i=>!exOf(i).warm); if(w.length>=2&&w[0].sets>=2&&exOf(w[0]).type==='reps') return x; } })()")
    start_day(pg,d)
    main=E(pg,"JSON.stringify(itemsFor(ui.date).filter(i=>!exOf(i).warm).map(i=>[i.id,i.ex,i.sets,exOf(i).type]))"); print(main)
    import json; main=json.loads(main); a,bb=main[0],main[1]
    # --- swap straight to the list
    E(pg,f"(()=>{{ ui.active='{bb[0]}'; render(); return 1; }})()"); pg.wait_for_timeout(300)
    pg.click(f'#ses .xsub [data-act=swap]'); pg.wait_for_timeout(500)
    sh=pg.inner_text('#sheet')
    ok("What isn't working" not in sh and 'Do this instead' in sh, 'swap opens on the list')
    ok(pg.locator('#sheet [data-act=swask]').count()==1, 'optional reason button is there')
    pg.wait_for_timeout(900); pg.screenshot(path=_os.path.join(_T,'out',f'smooth_swap_{W}.png'))
    pg.click('#sheet [data-act=swask]'); pg.wait_for_timeout(400)
    ok("What isn't working" in pg.inner_text('#sheet'), 'reason step opens when asked')
    pg.click('#sheet [data-act=swwhy][data-v=dis]'); pg.wait_for_timeout(400)
    pg.click('#sheet [data-act=swwhy][data-v=""]'); pg.wait_for_timeout(400)
    ok("What isn't working" in pg.inner_text('#sheet'), 'Change goes back to the reasons')
    pg.click('#sheet [data-act=close]'); pg.wait_for_timeout(500)
    pg.click(f'#ses .xsub [data-act=swap]'); pg.wait_for_timeout(500)
    first=pg.locator('#sheet [data-act=swuse]').first; newex=first.get_attribute('data-ex'); first.click(); pg.wait_for_timeout(600)
    swp=E(pg,"JSON.stringify((S.progress[ui.date]||{}).sw||[])"); ok(bb[1] in swp, f'swapped-out move recorded {swp}')
    ok(E(pg,"!(S.pref.no||{})['%s']"%bb[1]), 'plain swap does not set the move aside')
    # --- a set: rest, the panel with Confirm, back to the move
    E(pg,f"(()=>{{ ui.active='{a[0]}'; render(); return 1; }})()"); pg.wait_for_timeout(300)
    pg.click('#ses .pane:not(.peek) [data-act=set]'); pg.wait_for_timeout(1500); ff(pg,1500)
    s=st(pg); print(s)
    ok(s['R'] and 'Confirm' in pg.inner_text('#ses .pane:not(.peek) .sxl-p'), 'set done panel has Confirm')
    ok('Next up' not in pg.inner_text('#ses .pane:not(.peek) .sxl-p'), 'no Next up mid-move')
    cb=pg.locator('#ses .pane:not(.peek) .sdok').bounding_box(); card=pg.locator('#ses .pane:not(.peek) .sxc').bounding_box()
    ok(cb and cb['y']>=card['y'] and cb['y']+cb['height']<=card['y']+card['height'], f'Confirm inside the card {cb} {card}')
    pg.wait_for_timeout(900); pg.screenshot(path=_os.path.join(_T,'out',f'smooth_setdone_{W}.png'))
    pg.click('#ses .pane:not(.peek) .sdok'); pg.wait_for_timeout(500); s=st(pg)
    ok(s['R'] and not s['edit'] and s['active']==a[0] and s['panel']=='', f'Confirm: back to the move, rest still running {s}')
    # finish the rest of move a up to the last set
    for k in range(a[2]-1):
        E(pg,"restSkip(),1"); ff(pg,1500); ff(pg,1500)
        pg.click('#ses .pane:not(.peek) [data-act=set]'); pg.wait_for_timeout(400); ff(pg,3000)
    s=st(pg); print(s)
    ok(s['R'] and s['edit'] and s['edit']['adv'] and 'Next up' in (s['panel'] or ''), 'last set: Next up shows')
    pg.wait_for_timeout(900); pg.screenshot(path=_os.path.join(_T,'out',f'smooth_nextup_{W}.png'))
    ok(s['R']['up'] and s['pill'].startswith('Rested'), f"between moves: a count-up, not a countdown {s['pill']}")
    ok('Skip rest' not in (s['btns'] or ''), f"no rest buttons on the count-up {s['btns']}")
    ff(pg,max(0,(24-s['R']['el']))*1000); s2=st(pg); ok(s2['active']==a[0] and s2['R']['el']>=20, f'still on the move before half a minute {s2["R"]}')
    ff(pg,8000); s3=st(pg); print(s3)
    ok(s3['active']==s['edit']['adv'] and s3['R'] and s3['R']['up'] and not s3['R']['go'], 'half a minute on: the next move comes up, the count still going')
    mk_=s3['R']['mark']; el=s3['R']['el']; at= mk_ or 60
    ff(pg,(at-el-3)*1000); s4=st(pg); ok(s4['R'] and not s4['R']['grn'] and s4['pill'].startswith('Rested'), f"still counting before {at} seconds {s4['pill']}")
    ff(pg,5000); s4=st(pg)
    ok(s4['R'] and s4['R']['grn'] and s4['pill'].strip().endswith('Ready') and not s4['T'], f"at {at} seconds: Ready lands, nothing started {s4['pill']}")
    ok('tm-pop' in E(pg,"document.querySelector('#ses .pane:not(.peek) .sx3').className"), 'with its landing animation')
    ff(pg,120000); s5=st(pg)
    ok(s5['R'] and s5['R']['grn'] and s5['pill'].strip().endswith('Ready') and not s5['T'], f"Ready waits without counting {s5['pill']}")
    E(pg,"render(),1"); pg.wait_for_timeout(200)
    ok('tm-pop' not in E(pg,"document.querySelector('#ses .pane:not(.peek) .sx3').className"), 'and the animation plays once (a redraw later doesn\'t replay it)')
    pg.wait_for_timeout(900); pg.screenshot(path=_os.path.join(_T,'out',f'smooth_switched_{W}.png'))
    print('errs',errs[:5])
    b.close()
with sync_playwright() as p:
    b,pg,errs=mk(p,W,H)
    # 1. interval cardio with the rest timer off: rounds still rest, and the rest can pause
    E(pg,"S.rest=0,1")
    d=E(pg,"(()=>{ for(let k=0;k<14;k++){ const x=addD(todayISO(),k); if(itemsFor(x).some(i=>i.blk==='cardio'&&exOf(i).type==='time'&&i.sets>1)) return x; } })()")
    start_day(pg,d)
    cid=E(pg,"itemsFor(ui.date).find(i=>i.blk==='cardio'&&exOf(i).type==='time'&&i.sets>1).id")
    E(pg,f"(()=>{{ ui.active='{cid}'; render(); return 1; }})()"); pg.wait_for_timeout(300)
    pg.click('#ses .pane:not(.peek) [data-act=timed]'); pg.wait_for_timeout(200)
    ff(pg,5200); ff(pg,800); 
    for _ in range(4): ff(pg,10000)
    s=st(pg); print(s)
    ok(s['R'] and s['done']=='1/'+s['done'].split('/')[1], 'cardio round rests with the rest timer off')
    ok('Pause' in s['btns'], f"rest before a timed round has Pause: {s['btns']}")
    pg.click('#ses .pane:not(.peek) [data-act=rpause]'); pg.wait_for_timeout(300); s=st(pg)
    lp=s['R']['left']; ff(pg,30000); s=st(pg)
    ok(s['R'] and not s['R']['go'] and 'Resume' in s['btns'] and s['pill'].startswith('Paused'), f'paused rest holds {s}')
    pg.wait_for_timeout(700); pg.screenshot(path=_os.path.join(_T,'out',f'smooth_rpause_{W}.png'))
    pg.click('#ses .pane:not(.peek) [data-act=radd][data-d="15"]'); pg.wait_for_timeout(200)
    pg.click('#ses .pane:not(.peek) [data-act=rpause]'); pg.wait_for_timeout(200); s=st(pg)
    ok(s['R'] and 'Skip rest' in s['btns'] and not s['pill'].startswith('Paused'), f'resumed {s["R"]} {s["pill"]}')
    ff(pg,60000); ff(pg,1500); ff(pg,500); s=st(pg)
    ok(s['T'] and s['T']['set']==2, f'next round starts by itself {s["T"]}')
    # 2. a timed lifting-block move with the rest timer off: the next set counts itself in
    E(pg,"T=null; stopRest(true); 1")
    tid=E(pg,"""(()=>{ const it=itemsFor(ui.date).find(i=>!exOf(i).warm); const k=Object.keys(EX).find(k=>EX[k].type==='time'&&!EX[k].warm&&!EX[k].uni&&avail(k,gearOf(ui.date))); 
      (S.subs[ui.date]=S.subs[ui.date]||{})[it.id]=k; persist(); ui.active=it.id; render(); return it.id+'|'+k+'|'+itemsFor(ui.date).find(x=>x.id===it.id).sets; })()""")
    print('timed lift', tid); tid=tid.split('|')[0]
    pg.wait_for_timeout(300); pg.click('#ses .pane:not(.peek) [data-act=timed]'); pg.wait_for_timeout(200)
    for _ in range(12): ff(pg,6000)
    s=st(pg); print(s)
    ok(s['T'] and s['T']['set']>=2 or s['done'].startswith(s['done'].split('/')[1]), f'rest off: timed sets run on by themselves {s["T"]} {s["done"]}')
    print('errs',errs[:5]); b.close()
with sync_playwright() as p:
    b,pg,errs=mk(p,W,H)
    d=E(pg,"todayISO()")
    if not E(pg,"!!planOf(todayISO()).L"): d=E(pg,"(()=>{ for(let k=0;k<7;k++){ const x=addD(todayISO(),k); if(planOf(x).L) return x; } })()")
    start_day(pg,d)
    # swap the second lift, then log everything
    sid=E(pg,"(()=>{ const it=itemsFor(ui.date).filter(i=>!exOf(i).warm)[1]; ui.sw={id:it.id,why:'',cause:''}; const k=altList? null: null; return it.id+'|'+it.ex; })()")
    iid,iex=sid.split('|')
    E(pg,f"(()=>{{ ui.active='{iid}'; render(); return 1; }})()"); pg.wait_for_timeout(300)
    pg.click('#ses .xsub [data-act=swap]'); pg.wait_for_timeout(500); pg.locator('#sheet [data-act=swuse]').first.click(); pg.wait_for_timeout(600)
    E(pg,"(()=>{ const d=ui.date; for(const it of itemsFor(d)){ for(let k=doneOf(S.progress[d],it);k<it.sets;k++) setLog(d,it,k, exOf(it).type==='time'? {s:it.sec,ps:it.sec}: {r:it.reps,w:+it.wt||0,pr:it.reps}); prog(d).d[it.id]=it.sets; } T=null; stopRest(true); persist(); ui.active='fin'; render(); return 1; })()")
    pg.wait_for_timeout(500)
    pg.click('#ses [data-act=finish]'); pg.wait_for_timeout(900)
    txt=pg.inner_text('body')
    ok('Rate your moves' in txt and 'Swapped out' in txt, 'review lists the moves and the swapped-out one')
    ok("How was this workout" not in txt and 'What was off' not in txt, 'old rating gone')
    n=pg.locator('.rvl li').count(); print('rows',n)
    pg.locator('.rate').scroll_into_view_if_needed(); pg.wait_for_timeout(300); pg.screenshot(path=_os.path.join(_T,'out',f'smooth_review_{W}.png'))
    # thumbs
    first=pg.locator('.rvl li').first; k=first.locator('.rv.dn').get_attribute('data-ex')
    first.locator('.rv.dn').click(); pg.wait_for_timeout(300)
    ok(E(pg,f"S.pref.no['{k}']==='dis'"), 'thumbs down leaves it out')
    pg.locator('.rvl li').first.locator('.rv.up').click(); pg.wait_for_timeout(300)
    ok(E(pg,f"!!S.pref.like['{k}']&&!S.pref.no['{k}']"), 'thumbs up replaces the thumbs down')
    sw=pg.locator('.rvl li:has-text("Swapped out") .rv.dn'); sw.click(); pg.wait_for_timeout(300)
    ok(E(pg,f"S.pref.no['{iex}']==='dis'"), 'swapped-out move can be left out')
    pg.click('[data-act=weff][data-v=hard]'); pg.wait_for_timeout(300)
    ok(E(pg,"JSON.stringify(S.wfb[ui.date])")=='{"r":0,"why":["hard"]}' and E(pg,"fbBias().vol")<0, 'too hard nudges volume down')
    pg.click('[data-act=weff][data-v=hard]'); pg.wait_for_timeout(300)
    ok(E(pg,"!S.wfb[ui.date]"), 'tap again clears it')
    pg.click('[data-act=weff][data-v=ok]'); pg.wait_for_timeout(300)
    # cut-off text check in the review
    cut=E(pg,"JSON.stringify([...document.querySelectorAll('.rate b, .rate small, .rate .chip, .rate h4, .rate p')].filter(e=>e.scrollWidth>e.clientWidth+1||e.scrollHeight>e.clientHeight+1).map(e=>e.textContent))")
    ok(cut=='[]', f'no cut-off text in the review {cut}')
    # reload: the swap record survives
    pg.reload(); pg.wait_for_timeout(1200)
    ok(E(pg,f"JSON.stringify(S.progress['{d}'].sw||[])").find(iex)>=0, 'swapped-out record survives a reload')
    E(pg,f"ui.date='{d}'; go('today')"); pg.wait_for_timeout(600)
    ok('Swapped out' in pg.inner_text('main') or 'Swapped out' in pg.inner_text('body'), 'review on the Today page after reload')
    pg.screenshot(path=_os.path.join(_T,'out',f'smooth_today_{W}.png'), full_page=True)
    print('errs',errs[:5]); b.close()
print('BAD',bad)
