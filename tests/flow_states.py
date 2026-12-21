"""The workout's three states (ready, work, rest) and the steady locked-in glow at work (GEMINI.md item 14).
Usage: python3 tests/flow_states.py [W H]   (PASS or FAIL lines, screenshots in tests/out/fs_*.png, then BAD [...])"""
import os as _os, sys, json; _T=_os.path.dirname(_os.path.abspath(__file__)); sys.path.insert(0,_T)
import pathlib as _pl; _R=_os.path.dirname(_T); _U=_pl.Path(_R,'dist','index.html').as_uri()
from gl import page
setup=open(_os.path.join(_T,'setup_line.txt')).read().strip(); setup=setup[setup.index('"')+1:setup.rindex('"')]
FF="""ms=>{ if(T){ T.end-=ms; if(T.start) T.start-=ms; if(T.swEnd) T.swEnd-=ms; if(T.hold) T.hold.until-=ms; }
  if(R){ if(R.up) R.st-=ms; else R.end-=ms; if(R.goEnd) R.goEnd-=ms; if(R.goAt) R.goAt-=ms; } if(ui.celeT&&ui.cele){ clearTimeout(ui.celeT); const f=ui.celeF; ui.cele=null; ui.celeF=null; if(f) f(); render(); } onTick(); return 1; }"""
def mk(p,w=390,h=844,**kw):
    b,ctx,pg,errs=page(p,w=w,h=h,dpr=1)
    if kw.get('rm'):
        ctx.close(); ctx=b.new_context(viewport={'width':w,'height':h},reduced_motion='reduce'); pg=ctx.new_page(); errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.goto(_U); pg.wait_for_timeout(700); E(pg,setup); pg.wait_for_timeout(300)
    return b,pg,errs
def E(pg,c): return pg.evaluate("c=>window.__t(c)",c)
def ff(pg,ms): E(pg,f"({FF})({ms})"); pg.wait_for_timeout(60)
def tap(pg,sel): pg.click(sel); pg.wait_for_timeout(120)
def start_day(pg,d):
    E(pg,f"ui.date='{d}'"); E(pg,"go('today')"); pg.wait_for_timeout(300)
    pg.click('[data-act=start]'); pg.wait_for_timeout(900)
from playwright.sync_api import sync_playwright
W,H=(int(sys.argv[1]),int(sys.argv[2])) if len(sys.argv)>2 else (390,844)
bad=[]
def ok(c,msg):
    print(('PASS ' if c else 'FAIL ')+msg)
    if not c: bad.append(msg)
SS="""JSON.stringify((()=>{ const el=document.querySelector('#ses'), pn=el.querySelector('.pane:not(.peek)'), x=pn&&pn.querySelector('.sx3'), tp=pn&&pn.querySelector('.tpill');
  return {state:el.dataset.state, heat:getComputedStyle(el).getPropertyValue('--heat'), rdyCol:tp?getComputedStyle(tp).borderTopColor:'', cls:x?x.className:'', pill:tp?tp.textContent.trim():'', pillBtn:!!(tp&&tp.tagName==='BUTTON'), pillOff:!!(tp&&tp.classList.contains('off')),
    active:ui.active, work:ui.work&&ui.work.id, R:R?{up:!!R.up,same:!!R.same,go:!!R.go}:null, T:T?T.phase:null, edit:!!ui.edit,
    band:+getComputedStyle(el.querySelector('.s-band')).opacity, glow:(()=>{ const h=pn.querySelector('.sxh'); return h? +getComputedStyle(h).opacity: 0; })(), glowBg:getComputedStyle(el,'::before').backgroundImage, ring:(()=>{ const h=pn.querySelector('.sxh'); return h? getComputedStyle(h).boxShadow: ''; })(),
    btns:[...pn.querySelectorAll('.s-act button')].map(b=>b.textContent.trim()).join(' | ')}; })())"""
def S(pg): return json.loads(E(pg,SS))
def shot(pg,n): pg.screenshot(path=_os.path.join(_T,'out',f'fs_{n}.png'))
with sync_playwright() as p:
    b,pg,errs=mk(p,W,H); d=E(pg,"todayISO()")
    E(pg,"""(()=>{ const d=todayISO(); S.bonus[d]={name:'Test',rec:0,mins:40,items:[{id:'bx1',ex:'goblet_squat',sets:3,reps:10,wt:'25'},{id:'bx3',ex:'db_rdl',sets:3,reps:10,wt:'25'},{id:'bx5',ex:'db_bench_press',sets:2,reps:10,wt:'25'}]}; S.gen[d]={name:'Test',type:'full',mins:40,items:S.bonus[d].items}; GENV++; persist(); return 1; })()""")
    start_day(pg,d)
    # straight to the first lift (past any warm-up)
    E(pg,"(()=>{ const it=itemsFor(ui.date).find(x=>x.id==='bx1'); for(const x of itemsFor(ui.date)) if(phaseOf(x)==='warm') prog(ui.date).d[x.id]=x.sets; ui.active='bx1'; ui.rdy={id:'bx1',d:ui.date,at:Date.now()}; persist(); render(); return 1; })()")
    pg.wait_for_timeout(400); s=S(pg)
    ok(s['state']=='ready' and s['pillBtn'] and 'Ready' in s['pill'], f"a new move: ready, with the Ready bar at the top of its card {s['state']} {s['pill']}")
    ok('Log set' in s['btns'] or 'set' in s['btns'].lower(), f"its weight, reps and Log set are there straight away {s['btns']}")
    ok(s['rdyCol'].replace(' ','') in ('rgb(255,210,63)',), f"the Ready bar is yellow, still to do (green is for done) {s['rdyCol']}")
    pg.wait_for_timeout(2200); shot(pg,'1_ready')
    # nothing moves on or starts by itself
    ff(pg,120000); s=S(pg); ok(s['state']=='ready' and s['active']=='bx1' and not s['T'] and not s['R'], f"two minutes on: still ready, nothing started or moved on {s['state']} {s['active']}")
    # tap Ready: work
    tap(pg,'#ses .pane:not(.peek) .tpill.rdyb'); pg.wait_for_timeout(900); s=S(pg)
    ok(s['state']=='work' and s['pillOff'], f"tap Ready: working, no clock {s['state']} pill off={s['pillOff']}")
    ok(s['band']<.7, f"the header steps back while you work (opacity {s['band']})")
    g1=s['glow']; ok(g1>.95 and '0px 0px 0px' not in s['ring'], f"working: the steady glow is on, with no edge line of its own {g1} {s['ring'][:60]}")
    shot(pg,'2_work_cold')
    # log set 1: calm rest
    tap(pg,'#ses .pane:not(.peek) [data-act=set]'); pg.wait_for_timeout(1700); s=S(pg)
    ok(s['state']=='rest' and s['R'] and s['R']['same'] and s['edit'], f"log the set: calm rest with the countdown and the set to adjust {s['state']} {s['R']}")
    ok(s['band']>.95, f"rest: the header is back (opacity {s['band']})")
    shot(pg,'3_rest')
    # rest runs out: straight back to work on the next set, no taps
    ff(pg,300000); pg.wait_for_timeout(1500); ff(pg,3000); pg.wait_for_timeout(300); s=S(pg)
    ok(s['state']=='work' and s['work']=='bx1' and not s['R'], f"rest over: straight back to working on set 2 {s['state']} {s['R']}")
    # skip the Ready tap on a new move: Log set straight away goes into rest (no double tap)
    E(pg,"(()=>{ const it=itemsFor(ui.date).find(x=>x.id==='bx1'); setLog(ui.date,it,1,{r:10,w:25,pr:10}); prog(ui.date).d.bx1=2; stopRest(true); ui.work=null; persist(); render(); return 1; })()")
    tap(pg,'#ses .pane:not(.peek) [data-act=set]'); pg.wait_for_timeout(2400); s=S(pg)
    ok(s['active']=='bx3' and s['state'] in ('ready',) , f"last set of a move: after its moment the next move is up, ready {s['active']} {s['state']} {s['pill']}")
    ok(not s['edit'] and 'Next up' not in (E(pg,"(document.querySelector('#ses .pane:not(.peek) .sxl-p')||{}).textContent||''")), 'no Next up panel and no wait in between')
    rdl_up=s['R'] and s['R']['up']; print('   squat to RDL (shared main muscle?)', rdl_up, s['pill'])
    tap(pg,'#ses .pane:not(.peek) [data-act=set]'); pg.wait_for_timeout(1700); s=S(pg)
    ok(s['state']=='rest' and s['R'] and s['R']['same'] and not (s['R']['up']), f"Log set without tapping Ready: logged, and straight into rest {s['state']} {s['R']}")
    ok(E(pg,"doneOf(S.progress[ui.date],itemsFor(ui.date).find(x=>x.id==='bx3'))")==1, 'set 1 of the new move is logged with one tap')
    ok(not s['heat'].strip(), f"no session heat any more {s['heat']!r}")
    E(pg,"(()=>{ const p=prog(ui.date); p.f=p.f||{}; p.f.db_rdl='h'; persist(); render(); return 1; })()"); pg.wait_for_timeout(200)
    # late in the session, at work: the same glow as at the start; at rest, it goes
    E(pg,"(()=>{ const its=itemsFor(ui.date), p=prog(ui.date); const it=its.find(x=>x.id==='bx3'); setLog(ui.date,it,1,{r:10,w:25,pr:10}); setLog(ui.date,it,2,{r:10,w:25,pr:10}); p.d.bx3=3; for(const x of its) if(phaseOf(x)==='cardio') p.d[x.id]=x.sets; stopRest(true); ui.edit=null; ui.active='bx5'; ui.work={id:'bx5',d:ui.date}; persist(); render(); return 1; })()")
    pg.wait_for_timeout(1500); s=S(pg); hw=s['glow']
    ok(s['state']=='work' and abs(hw-g1)<.01, f"late in the session at work: the same glow as early on, it doesn't build ({g1} then {hw})")
    shot(pg,'4_work_hot')
    tap(pg,'#ses .pane:not(.peek) [data-act=set]'); pg.wait_for_timeout(2200); s=S(pg)
    ok(s['state']=='rest' and s['glow']<.02, f"rest is an exhale: the card's glow goes, {hw:.2f} to {s['glow']:.2f}")
    shot(pg,'5_rest_hot')
    # the last working set: calm again
    ff(pg,300000); pg.wait_for_timeout(1500); ff(pg,3000); pg.wait_for_timeout(300)
    tap(pg,'#ses .pane:not(.peek) [data-act=set]'); pg.wait_for_timeout(2600); s=S(pg)
    ok(s['glow']<.02, f"the last working set in: calm, state {s['state']} active {s['active']}")
    ok(s['state']!='work' and s['active'] not in ('bx5',), f"and the cool-down (or finish) comes up calm {s['state']} {s['active']}")
    shot(pg,'6_after')
    # reduced motion: no pulse, the tones stay
    print('   errs', errs[:3]); ok(not errs, 'no page errors'); b.close()
    b,pg,errs=mk(p,W,H,rm=1)
    E(pg,"""(()=>{ const d=todayISO(); S.bonus[d]={name:'Test',rec:0,mins:40,items:[{id:'bx1',ex:'goblet_squat',sets:3,reps:10,wt:'25'}]}; S.gen[d]={name:'Test',type:'full',mins:40,items:S.bonus[d].items}; GENV++; persist(); return 1; })()"""); start_day(pg,d)
    E(pg,"(()=>{ for(const x of itemsFor(ui.date)) if(phaseOf(x)==='warm') prog(ui.date).d[x.id]=x.sets; ui.active='bx1'; render(); return 1; })()"); pg.wait_for_timeout(500)
    an=E(pg,"getComputedStyle(document.querySelector('#ses .pane:not(.peek) .tpill'),'::before').animationName")
    ok(an=='none', f"reduced motion: the Ready bar doesn't pulse ({an})")
    ok(not errs, f'no page errors {errs[:2]}'); b.close()
print('BAD',bad)
