"""The workout's Start button and exercise clock, the pulled-down list, rest between cardio rounds, and Swap holding the
workout still (GEMINI.md item 15). Uses real touch events for the pull.
Usage: python3 tests/workout_ux_polish.py [W H]   (PASS or FAIL lines, screenshots in tests/out/ux_*.png, then BAD [...])"""
import os as _os, sys, json, re; _T=_os.path.dirname(_os.path.abspath(__file__)); sys.path.insert(0,_T)
import pathlib as _pl; _R=_os.path.dirname(_T); _U=_pl.Path(_R,'dist','index.html').as_uri()
from gl import page, THREE
from playwright.sync_api import sync_playwright
setup=open(_os.path.join(_T,'setup_line.txt')).read().strip(); setup=setup[setup.index('"')+1:setup.rindex('"')]
W,H=(int(sys.argv[1]),int(sys.argv[2])) if len(sys.argv)>2 else (390,844)
bad=[]
def ok(c,msg):
    print(('PASS ' if c else 'FAIL ')+msg)
    if not c: bad.append(msg)
P='#ses .pane:not(.peek) '
# move every running clock on by ms, as if that much time had passed
FF="""ms=>{ if(T){ T.end-=ms; if(T.start) T.start-=ms; if(T.swEnd) T.swEnd-=ms; if(T.hold) T.hold.until-=ms; }
  if(R){ if(R.up) R.st-=ms; else R.end-=ms; if(R.goEnd) R.goEnd-=ms; if(R.goAt) R.goAt-=ms; } const X=(S.progress[ui.date]||{}).xt; if(X&&X.c) X.at-=ms; xRun();
  if(ui.celeT&&ui.cele){ clearTimeout(ui.celeT); const f=ui.celeF; ui.cele=null; ui.celeF=null; if(f) f(); render(); } onTick(); return 1; }"""
ST="""JSON.stringify((()=>{ const el=document.querySelector('#ses'), pn=el.querySelector('.pane:not(.peek)'), q=s=>(pn&&pn.querySelector(s)||{}), b=pn&&pn.querySelector('.s-act .s-go'), r=b&&b.getBoundingClientRect(), p=S.progress[ui.date]||{d:{}};
  const it=itemsFor(ui.date).find(x=>x.id===SES_A);
  return {state:el.dataset.state, on:SES_A, active:ui.active, R:R?{up:!!R.up,same:!!R.same,go:!!R.go,nid:R.nid,total:R.total,left:R.up?null:(R.end-Date.now())/1000}:null, T:T?{id:T.id,ph:T.phase,set:T.set}:null,
    btn:b?b.textContent.trim():'', act:b?b.dataset.act:'', by:r?(r.top+r.height/2)/innerHeight:0, bx:r?(r.left+r.width/2)/innerWidth:0, btns:pn?[...pn.querySelectorAll('.s-act button')].map(x=>x.textContent.trim()):[],
    clock:q('.xclk b').textContent||'', pill:(q('.tpill').textContent||'').trim(), pillOff:!!(q('.tpill').classList&&q('.tpill').classList.contains('off')), sub:(q('.s-subact').textContent||'').trim(), panel:(q('.sxl-p').textContent||'').trim(),
    done:it?doneOf(p,it):null, xt:p.xt||null, hold:HOLD.on, sheet:!document.querySelector('#sheet').hidden, list:!document.querySelector('#wq').hidden}; })())"""
def E(pg,c): return pg.evaluate("c=>window.__t(c)",c)
def J(pg,c): return json.loads(E(pg,f"JSON.stringify({c})"))
def S(pg): return json.loads(E(pg,ST))
def ff(pg,ms): E(pg,f"({FF})({ms})"); pg.wait_for_timeout(80)
def tap(pg,sel,ms=250): pg.click(sel); pg.wait_for_timeout(ms)
def shot(pg,n): pg.screenshot(path=_os.path.join(_T,'out',f'ux_{n}_{W}.png'))
def new(b,w=W,h=H,touch=True):
    ctx=b.new_context(viewport={'width':w,'height':h},has_touch=touch,is_mobile=touch and w<900,color_scheme='light')
    ctx.route('https://cdn.jsdelivr.net/npm/three@0.149.0/build/three.min.js', lambda r: r.fulfill(status=200, content_type='application/javascript', body=THREE))
    pg=ctx.new_page(); errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)+' '+(e.stack or '')[:300])); pg.on('console',lambda m: errs.append(m.text) if m.type=='error' else None)
    pg.goto(_U); pg.wait_for_timeout(700); E(pg,setup); pg.wait_for_timeout(200); return ctx,pg,errs
def day(pg,items,cardio=None,warm=True,gear=None):
    """today: these lifts, with the planned warm-up, cardio (swapped to `cardio`: [move, rounds, sec]) and cool-down round them"""
    if gear: E(pg,"(()=>{ const g=gearOf(todayISO()).id; S.gear.sets[g]=cleanGearSet(g,GEAR_PRESETS['%s']); GENV++; persist(); return 1; })()"%gear)
    E(pg,"(()=>{ const d=todayISO(); S.bonus[d]={name:'Test',rec:0,mins:40,items:%s}; S.gen[d]={name:'Test',type:'full',mins:40,items:S.bonus[d].items}; GENV++; ui.date=d; persist(); go('today'); return 1; })()"%json.dumps(items)); pg.wait_for_timeout(200)
    if cardio: E(pg,"(()=>{ const d=ui.date, c=itemsFor(d).find(x=>phaseOf(x)==='cardio'); (S.subs[d]=S.subs[d]||{})[c.id]='%s'; (S.mods[d]=S.mods[d]||{})[c.id]={sets:%d,sec:%d}; persist(); render(); return 1; })()"%tuple(cardio))
    pg.click('[data-act=start]'); pg.wait_for_timeout(300); E(pg,"(document.querySelector('.sesburst')||{click(){}}).click(),1"); pg.wait_for_timeout(500)
    if not warm: E(pg,"(()=>{ const d=ui.date,p=prog(d); for(const x of itemsFor(d)) if(phaseOf(x)==='warm') p.d[x.id]=x.sets; persist(); ui.active=null; render(); return 1; })()"); pg.wait_for_timeout(250)
LIFTS=[{'id':'sqat01','ex':'goblet_squat','sets':3,'reps':10,'wt':'25'},{'id':'bnch01','ex':'db_bench_press','sets':2,'reps':10,'wt':'25'},{'id':'plnk01','ex':'plank','sets':2,'sec':30,'wt':'bw'},{'id':'rowx01','ex':'one_arm_row','sets':2,'reps':10,'wt':'25'}]
ids=lambda pg: J(pg,"itemsFor(ui.date).map(x=>x.id)")
def touch(pg,cdp,pts,step=16,hold=0):
    """a finger down at the first point, along the rest, and up"""
    T=lambda k,x,y: cdp.send('Input.dispatchTouchEvent',{'type':k,'touchPoints':[] if k in('touchEnd','touchCancel') else [{'x':x,'y':y}]})
    T('touchStart',*pts[0])
    for a,b in zip(pts,pts[1:]):
        n=max(2,int(max(abs(b[0]-a[0]),abs(b[1]-a[1]))/14))
        for k in range(1,n+1): T('touchMove',a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n); pg.wait_for_timeout(step)
    if hold: pg.wait_for_timeout(hold)
    return lambda: T('touchEnd',0,0)
# counts everything that changes inside the workout, and every picture drawn there
WATCH="""(()=>{ const s=document.querySelector('#ses'); window.__n={dom:0,paint:0,raf:0}; if(!window.__wrapped){ window.__wrapped=1; for(const k of ['paint','orbit']){ const f=GL[k]; GL[k]=function(cv){ if(cv&&cv.closest&&cv.closest('#ses')) window.__n.paint++; return f.apply(this,arguments); }; } }
  if(window.__mo) window.__mo.disconnect(); window.__mo=new MutationObserver(r=>{ window.__n.dom+=r.length; }); window.__mo.observe(s,{subtree:true,childList:true,characterData:true,attributes:true}); return 1; })()"""
with sync_playwright() as p:
    b0,_c,_p,_e=page(p,w=W,h=H,dpr=1); _c.close(); b=b0
    print('--- Swap: the workout under it holds still')
    ctx,pg,errs=new(b); day(pg,LIFTS,warm=False)
    tap(pg,P+'[data-act=begin]',500); E(pg,WATCH); pg.wait_for_timeout(900); n=J(pg,"window.__n"); ok(n['paint']>5 and n['dom']>=1,f'before: the figure moves and the exercise clock ticks {n}')
    tap(pg,P+'[data-act=set]',900); s=S(pg); ok(s['state']=='rest' and s['R']['same'],f"a rest is counting down {s['pill']}")
    anim="(()=>{ const a=document.querySelector('#ses .pane:not(.peek) [data-anim]'); return (performance.now()-a.dataset.t0)/1000; })()"
    pg.click('#ses .xsub [data-act=swap]'); a0=J(pg,anim); r0=S(pg)['R']['left']; pg.wait_for_timeout(350); shot(pg,'swap')
    lay=J(pg,"""(()=>{ const s=document.querySelector('#sheet'), c=getComputedStyle(s), i=getComputedStyle(s.querySelector('.shin')), r=s.getBoundingClientRect(), q=s.querySelector('.shin').getBoundingClientRect(), el=document.elementFromPoint(innerWidth/2,innerHeight/2);
      return {bg:c.backgroundColor, op:c.opacity, iso:c.isolation, z:+c.zIndex, sesz:+getComputedStyle(document.querySelector('#ses')).zIndex, blur:c.backdropFilter, full:r.top<=0&&r.left<=0&&r.right>=innerWidth&&r.bottom>=innerHeight, shin:Math.round(q.height)>=innerHeight, vis:getComputedStyle(document.querySelector('#ses')).visibility, top:!!el.closest('#sheet')}; })()""")
    ok(lay['bg'].startswith('rgb(') and lay['op']=='1' and lay['iso']=='isolate' and lay['z']>lay['sesz'] and lay['full'] and lay['shin'] and lay['blur']=='none',f'Swap is a solid, full layer of its own on top {lay}')
    ok(lay['vis']=='hidden' and lay['top'],'nothing of the workout is on screen behind it')
    E(pg,WATCH); pg.wait_for_timeout(2600); n=J(pg,"window.__n"); ok(n['dom']==0 and n['paint']==0,f'2.6 seconds with Swap up, a rest and a clock running: no redraws and no figure frames underneath {n}')
    loops=J(pg,"({anim:ANRAF,line:LRAF})"); ok(loops=={'anim':0,'line':0},f'the figure loop and the timer line loop are stopped, not just hidden {loops}')
    r1=S(pg)['R']['left']; ok(2.4<r0-r1<4.5,f'the rest kept its time by the clock: {r0:.1f}s to {r1:.1f}s')
    tap(pg,'#sheet [data-act=close]',60); s=S(pg); a1=J(pg,anim); want=max(0,s['R']['left']); m,sec=s['pill'].replace('Rest','').strip().split(':'); shown=int(m)*60+int(sec)
    ok(abs(shown-want)<=1.2 and not s['hold'],f'closed: the countdown is right at once ({shown}s shown, {want:.1f}s left)')
    ok(abs(a1-a0)<.6,f'the figure carries on from the pose it stopped in ({a0:.2f}s then {a1:.2f}s into its reps)')
    E(pg,WATCH); pg.wait_for_timeout(700); n=J(pg,"window.__n"); ok(n['paint']>3 and n['dom']>=1,f'and everything is moving again {n}')
    # a sheet on top of the sheet (How), then back, then closed
    pg.click('#ses .xsub [data-act=swap]'); pg.wait_for_timeout(200); pg.click('#sheet [data-guide]'); pg.wait_for_timeout(500); ok(J(pg,"ANRAF")!=0,'the How guide opened from Swap still moves'); E(pg,WATCH); pg.wait_for_timeout(500); n=J(pg,"window.__n"); ok(n['dom']==0 and n['paint']==0,f'with the workout still held {n}')
    pg.keyboard.press('Escape'); pg.wait_for_timeout(200); ok(S(pg)['hold'],'back to Swap: still held'); pg.keyboard.press('Escape'); pg.wait_for_timeout(200); s=S(pg); ok(not s['hold'] and not s['sheet'],'closed: let go')
    # something changes while it's covered: the rest runs out. One catch-up when it closes
    pg.click('#ses .xsub [data-act=swap]'); pg.wait_for_timeout(200); E(pg,WATCH); ff(pg,200000); ff(pg,1500); ff(pg,1500); n=J(pg,"window.__n"); ok(n['dom']==0,f'the rest ran out behind Swap: nothing drawn {n}')
    tap(pg,'#sheet [data-act=close]',200); s=S(pg); ok(s['state']=='work' and s['btn']=='Log set' and s['done']==1,f"closed: on set 2, working, Log set ready {s['state']} {s['btn']}")
    # swapping the move: a new move, so Start and a fresh clock
    ff(pg,30000); pg.click('#ses .xsub [data-act=swap]'); pg.wait_for_timeout(250); E(pg,"(()=>{ prog(ui.date).d.sqat01=0; delete prog(ui.date).l.sqat01; return 1; })()"); nm=pg.locator('#sheet [data-act=swuse]').first.get_attribute('data-ex'); pg.locator('#sheet [data-act=swuse]').first.click(); pg.wait_for_timeout(500); s=S(pg)
    ok(J(pg,"itemsFor(ui.date).find(x=>x.id==='sqat01').ex")==nm and s['state']=='ready' and s['btn']=='Start' and s['clock']=='',f"the move swapped in waits for Start, no clock yet {s['state']} {s['btn']} {s['clock']!r}")
    # a timed set whose rest runs out behind a sheet doesn't start out of sight
    E(pg,"(()=>{ const p=prog(ui.date); p.d.sqat01=3; p.d.bnch01=2; persist(); ui.active='plnk01'; render(); return 1; })()"); pg.wait_for_timeout(200)
    tap(pg,P+'[data-act=begin]'); ff(pg,6000); ff(pg,1500); ff(pg,31000); ff(pg,1500); pg.wait_for_timeout(200); s=S(pg); ok(s['state']=='rest' and s['done']==1,f"plank set 1 done, resting {s['R']}")
    pg.click('#ses .s-gear'); pg.wait_for_timeout(250); ff(pg,200000); ff(pg,1500); s=S(pg); ok(not s['T'],f"the rest ran out behind a sheet: set 2's timer doesn't start out of sight {s['T']}")
    tap(pg,'#sheet [data-act=close]',200); s=S(pg); ok(s['T'] and s['T']['ph']=='lead' and s['T']['set']==2,f"back on the workout: it counts you in {s['T']}")
    ok(not errs,f'no errors {errs[:2]}'); ctx.close()

    print('--- Start, and the exercise clock')
    ctx,pg,errs=new(b); day(pg,LIFTS); s=S(pg)
    ok(s['state']=='ready' and s['btn']=='Start' and s['act']=='begin' and J(pg,"exOf(itemsFor(ui.date)[0]).type")=='time',f"the first move (timed) opens on Start {s['btns']}")
    ok(s['pillOff'] and s['clock']=='' and J(pg,"!document.querySelector('#ses .rdyb,#ses .tm-rdy')&&!/Ready/.test(document.querySelector('#ses').innerText)"),'no Ready bar at the top, no clock yet')
    E(pg,"(()=>{ const d=ui.date,p=prog(d); for(const x of itemsFor(d)) if(phaseOf(x)==='warm') p.d[x.id]=x.sets; persist(); ui.active='sqat01'; render(); return 1; })()"); pg.wait_for_timeout(300); s=S(pg)
    ok(s['state']=='ready' and s['btn']=='Start' and s['btns']==['Start'],f"a lift opens on the same Start, one button {s['btns']}")
    ok(s['by']>.8 if W<700 else s['by']>.5,f"it's at the bottom, under your thumb ({s['by']:.2f} of the way down)")
    vis=J(pg,"(()=>{ const c=document.querySelector('#ses .pane:not(.peek)'); return {tiles:[...c.querySelectorAll('.sxt')].map(x=>x.innerText.replace(/\\s+/g,' ').trim()), cue:(c.querySelector('.cue')||{}).innerText||''}; })()"); ok('10' in ' '.join(vis['tiles']) and '25' in ' '.join(vis['tiles']) and '3' in vis['tiles'][0] and len(vis['cue'])>10,f"with its sets, reps, weight and tip up {vis['tiles']}"); shot(pg,'ready')
    ff(pg,120000); s=S(pg); ok(s['state']=='ready' and not s['T'] and s['active']=='sqat01','two minutes on: nothing started by itself')
    pg.click(P+'[data-act=begin]'); pg.wait_for_timeout(120); s=S(pg); ok(s['state']=='work' and s['clock']=='0:00',f"tap Start: working, and the clock starts at 0:00 ({s['state']} {s['clock']})")
    ok(s['btn']=='Log set' and s['act']=='set',f"the same button is now Log set {s['btns']}"); pg.wait_for_timeout(900); shot(pg,'work')
    pos=J(pg,"(()=>{ const c=document.querySelector('#ses .pane:not(.peek) .xclk').getBoundingClientRect(), k=document.querySelector('#ses .pane:not(.peek) .sxc').getBoundingClientRect(), h=document.querySelector('#ses .s-band').getBoundingClientRect(); return {right:Math.round(k.right-c.right), above:c.bottom<=k.top+1, below:c.top>=h.bottom-1, inside:c.right<=innerWidth}; })()"); ok(pos['right']<20 and pos['above'] and pos['below'] and pos['inside'],f'the clock sits in the top corner, clear of the header and the card {pos}')
    glow=J(pg,"+getComputedStyle(document.querySelector('#ses .pane:not(.peek) .sxh')).opacity"); ok(glow>.9,f'the working glow is on ({glow})')
    ff(pg,73000); pg.wait_for_timeout(100); s=S(pg); ok(s['clock'] in('1:14','1:15','1:16'),f"a minute and a bit later it reads {s['clock']}")
    tap(pg,P+'[data-act=set]',500); s=S(pg); ok(s['state']=='rest' and s['R']['same'] and s['clock']!='',f"Log set: calm rest, the clock carries on quietly {s['pill']} {s['clock']}")
    ff(pg,200000); ff(pg,1500); ff(pg,1500); s=S(pg); ok(s['state']=='work' and s['btn']=='Log set' and s['done']==1,f"rest over: straight back to working on set 2, no Start ({s['btns']})")
    tap(pg,P+'[data-act=set]',300); tap(pg,P+'[data-act=rskip]',200); ff(pg,1500); s=S(pg); ok(s['state']=='work' and s['btn']=='Log set' and s['done']==2,f"rest skipped: straight into set 3, no Start ({s['btns']})")
    # reload in the middle: still working, the clock still right
    c0=s['clock']; pg.reload(); pg.wait_for_timeout(900); ok(not pg.query_selector('#ses:not([hidden])') and 'Continue, 2 of' in pg.inner_text('#main [data-act=start]'),'reload: Home, with Continue on the card'); pg.click('#main [data-act=start]'); pg.wait_for_timeout(900); s=S(pg); mm=lambda t:int(t.split(':')[0])*60+int(t.split(':')[1])
    ok(s['state']=='work' and s['on']=='sqat01' and s['btn']=='Log set' and 0<=mm(s['clock'])-mm(c0)<=4,f"Continue: still on set 3 and working, the clock carried on {c0} to {s['clock']}")
    tap(pg,P+'[data-act=set]',200); ff(pg,10); pg.wait_for_timeout(300); s=S(pg); ok(s['on']=='bnch01' and s['state']=='ready' and s['btn']=='Start' and s['clock']=='',f"the next move opens on Start with no clock {s['on']} {s['state']} {s['clock']!r}")
    pg.click(P+'[data-act=begin]'); pg.wait_for_timeout(120); s=S(pg); ok(s['clock']=='0:00',f"and its clock starts from 0:00 ({s['clock']})")
    E(pg,"(()=>{ prog(ui.date).d.bnch01=2; xStop(ui.date); persist(); ui.active='plnk01'; render(); return 1; })()"); pg.wait_for_timeout(200); s=S(pg); ok(s['btn']=='Start' and s['state']=='ready',f"a timed move: the same Start {s['btns']}")
    pg.click(P+'[data-act=begin]'); pg.wait_for_timeout(120); s=S(pg); ok(s['state']=='work' and s['clock']=='0:00' and s['T']['ph']=='lead',f"tap: working, clock at 0:00, five seconds to get set {s['btns']}")
    tap(pg,P+'[data-act=tcancel]'); s=S(pg); ok(s['state']=='ready' and s['btn']=='Start' and s['clock']=='','cancelled before it began: back to Start')
    tap(pg,P+'[data-act=begin]'); tap(pg,P+'[data-act=tskip]'); ff(pg,1000); s=S(pg); ok('Pause' in s['btns'] and 'Done' in s['btns'],f"running: Pause and Done {s['btns']}")
    tap(pg,P+'[data-act=tpause]'); s=S(pg); ok('Resume' in s['btns'] and 'Done' in s['btns'],f"paused: Resume and Done {s['btns']}"); tap(pg,P+'[data-act=tpause]'); ff(pg,12000); tap(pg,P+'[data-act=tdone]',400); s=S(pg); lg=J(pg,"logOf(S.progress[ui.date],itemsFor(ui.date).find(x=>x.id==='plnk01'),0)"); ok(s['done']==1 and 11<=lg['s']<=16,f"Done logs the time so far {lg}")
    ff(pg,200000); ff(pg,1500); s=S(pg); ok(s['T'] and s['T']['set']==2,f"set 2 of a timed move starts from its rest, no Start {s['T']}")
    ok(not errs,f'no errors {errs[:2]}'); ctx.close()

    print('--- one steady look from the first set to the last, and smooth fades between states')
    ctx,pg,errs=new(b); day(pg,LIFTS,cardio=['shadow_boxing',3,30],warm=False)
    LOOK="""(()=>{ const g=(s,p,k)=>{ const e=document.querySelector(s); return e? getComputedStyle(e,p||null)[k]: ''; }, P='#ses .pane:not(.peek) ', el=document.querySelector('#ses');
      return {phase:el.dataset.phase,state:el.dataset.state,heat:getComputedStyle(el).getPropertyValue('--heat')+el.style.getPropertyValue('--heat'),wash:[g('#ses','::before','opacity'),g('#ses','::before','color'),g('#ses','::before','backgroundImage')].join('|'),rim:[g(P+'.sxh','','opacity'),g(P+'.sxh','::before','boxShadow'),g(P+'.sxh','::before','backgroundImage')].join('|'),go:g(P+'.s-go','','backgroundColor')+g(P+'.s-go','','boxShadow'),name:g('#ses .xcar .xt.on','','boxShadow'),line:g('#ses .s-prog i','','backgroundColor')}; })()"""
    ok(not re.search(r'--heat(?!-)',pg.content()),'the old session heat (--heat) is gone; --heat-1 to 4 are the body map')
    L=[]
    for sq,bn,pl,rw,on in ((0,0,0,0,'sqat01'),(1,0,0,0,'sqat01'),(2,0,0,0,'sqat01'),(3,1,0,0,'bnch01'),(3,2,2,0,'rowx01'),(3,2,2,1,'rowx01')):
        E(pg,"(()=>{ const p=prog(ui.date); T=null; stopRest(true); delete p.xt; Object.assign(p.d,{sqat01:%d,bnch01:%d,plnk01:%d,rowx01:%d}); persist(); ui.active='%s'; render(); return 1; })()"%(sq,bn,pl,rw,on)); pg.wait_for_timeout(300)
        if pg.locator(P+'[data-act=begin]').count(): tap(pg,P+'[data-act=begin]',100)
        pg.wait_for_timeout(700); L.append(J(pg,LOOK))
    ok(all(x['state']=='work' and x['phase']=='lifting' and x['heat']=='' for x in L) and all(x==L[0] for x in L),f"working: set 1 to the last set of the lifting look exactly the same ({len(L)} sets, {[k for k in L[0] if any(x[k]!=L[0][k] for x in L)]})")
    TOK=J(pg,"(()=>{ const o={}; for(const k of ['warmup','lifting','cardio','cooldown']){ const e=document.createElement('i'); e.dataset.phase=k; document.body.append(e); const c=getComputedStyle(e); o[k]=['--phase-accent','--phase-glow','--phase-ink','--phase-ink-light'].map(v=>c.getPropertyValue(v).trim().toUpperCase()); e.remove(); } return o; })()")
    ok(TOK=={'warmup':['#F2C94C','#E5A924','#F7D978','#8F6800'],'lifting':['#E65363','#D6384E','#F48A96','#A82034'],'cardio':['#F28430','#E06214','#FAA868','#B04A04'],'cooldown':['#4EC3F7','#1E9CE0','#8AD9FC','#0B6696']} and L[0]['go'].startswith('rgb(230, 83, 99)') and 'rgb(214, 56, 78)' in L[0]['wash'],f"the chill neon colours, on the button and in the room's light {TOK['lifting']}")
    # every frame of a fade: where it starts, somewhere in between, where it ends, and how long that took
    FADE="""()=>{ window.__f=[]; const t0=performance.now(), q=()=>{ const s=document.querySelector('#ses'), a=getComputedStyle(s,'::before'); window.__f.push([performance.now()-t0,+a.opacity,a.color,s.dataset.phase+' '+s.dataset.state]); if(performance.now()-t0<1900) requestAnimationFrame(q); }; q(); }"""
    def fade(do,k):
        pg.evaluate(FADE); do(); pg.wait_for_timeout(2100); F=pg.evaluate("window.__f"); a,z=F[0][k],F[-1][k]; mid=[x for x in F if x[k]!=a and x[k]!=z]; return a,z,len(set(str(x[k]) for x in mid)),(mid[-1][0]-mid[0][0] if mid else 0)
    E(pg,"(()=>{ const p=prog(ui.date); stopRest(true); p.d.rowx01=0; if(p.l) delete p.l.rowx01; ui.edit=null; ui.active='rowx01'; persist(); render(); return 1; })()"); pg.wait_for_timeout(700)
    if pg.locator(P+'[data-act=begin]').count(): tap(pg,P+'[data-act=begin]',800)
    a,z,n,ms=fade(lambda: pg.click(P+'[data-act=set]'),1); ok(a==1 and z<.1 and n>=2 and 50<=ms<=330,f"work to rest: the room's light fades out {a} to {z} through {n} steps in {ms:.0f} ms")
    a,z,n,ms=fade(lambda: pg.click(P+'[data-act=rskip]'),1); ok(a<.1 and z==1 and n>=2 and 50<=ms<=330,f"and back to work it comes back in {a} to {z} through {n} steps in {ms:.0f} ms")
    c=J(pg,"itemsFor(ui.date).find(x=>phaseOf(x)==='cardio').id"); a,z,n,ms=fade(lambda: E(pg,"(()=>{ const p=prog(ui.date); stopRest(true); for(const x of itemsFor(ui.date)) if(phaseOf(x)==='main') p.d[x.id]=x.sets; delete p.xt; ui.active='%s'; persist(); render(); return 1; })()"%c),2); ok(a=='rgb(214, 56, 78)' and z=='rgb(224, 98, 20)' and n>=2 and 50<=ms<=330,f"lifting to cardio: crimson eases into tangerine through {n} steps in {ms:.0f} ms")
    ok(not errs,f'no errors {errs[:2]}'); ctx.close()

    print("--- today's exercises, pulled down")
    ctx,pg,errs=new(b); cdp=ctx.new_cdp_session(pg); day(pg,LIFTS,warm=False); E(pg,"(window.__here=1,window.__y=scrollY,window.__pd=[],window.addEventListener('touchmove',e=>window.__pd.push(e.defaultPrevented),false),1)"); order0=ids(pg)
    g=pg.locator('#ses .s-grab').bounding_box(); ok(g and g['y']<14 and abs(g['x']+g['width']/2-W/2)<3,f'a grabber at the top middle of the header {g}')
    css=J(pg,"({band:getComputedStyle(document.querySelector('#ses .s-band')).touchAction, grab:getComputedStyle(document.querySelector('#ses .s-grab')).touchAction, ses:getComputedStyle(document.querySelector('#ses')).overscrollBehaviorY, root:getComputedStyle(document.documentElement).overscrollBehaviorY, body:getComputedStyle(document.body).overscrollBehaviorY})"); ok(css=={'band':'none','grab':'none','ses':'contain','root':'contain','body':'contain'},f'the header is locked against pull to refresh {css}')
    up=touch(pg,cdp,[(W/2,24),(W/2,150)],hold=60); s=S(pg); half=J(pg,"({y:WQ&&WQ.y,h:WQ&&WQ.h,open:!!(WQ&&WQ.open)})"); ok(s['list'] and 60<half['y']<half['h'] and s['hold'],f'pulling: the list follows the finger, and the workout holds still {half}'); shot(pg,'pull')
    up2=touch(pg,cdp,[(W/2,150),(W/2,150)]) if False else None; up(); pg.wait_for_timeout(500); s=S(pg); ok(s['list'] and J(pg,"WQ.y===WQ.h"),'let go: it opens all the way'); shot(pg,'list')
    pd=J(pg,"window.__pd"); ok(pd and all(pd) and J(pg,"window.__here===1&&scrollY===window.__y"),f'every move of the pull was kept from the browser, and the page did not reload or scroll ({len(pd)} moves)')
    L=J(pg,"[...document.querySelectorAll('#wq .wqr')].map(r=>({id:r.dataset.id,st:r.dataset.st,name:r.querySelector('b').textContent,zone:r.querySelector('.wqz').textContent,lab:r.getAttribute('aria-label')}))"); by={x['id']:x for x in L}; heads=J(pg,"[...document.querySelectorAll('#wq .wqh>span:first-child')].map(x=>x.textContent)")
    ok(sorted(by)==sorted(order0) and heads==['Current','Up next','Done'],f'every exercise is there, as Current, Up next and Done {len(L)} {heads}')
    ok(by['sqat01']['st']=='cur' and by['bnch01']['st']=='next' and by['rowx01']['st']=='todo' and all(by[i]['st']=='done' for i in order0 if i.startswith('w-')) and 'Up next' in by['bnch01']['lab'],'each with its status')
    ok(all(x['zone'] for x in L) and by['sqat01']['zone']=='Dumbbells' and by['plnk01']['zone']=='Floor',f"and its station {[x['zone'] for x in L]}")
    zn=J(pg,"[...new Set(Object.values(EX).map(zoneOf))]"); ok(set(['Rack','Cable','Machine','Floor','Cardio','Dumbbells'])<=set(zn) and not [z for z in zn if not z or '_' in z],f'every station in the catalog has a plain name {zn}')
    # push it back up
    h=pg.locator('#wq .wq-g').bounding_box(); touch(pg,cdp,[(W/2,h['y']+12),(W/2,h['y']-260)])(); pg.wait_for_timeout(500); s=S(pg); ok(not s['list'] and not s['hold'],'pushed back up: closed, the workout moves again')
    # a small pull, or a sideways one, does nothing
    touch(pg,cdp,[(W/2,24),(W/2,52)],step=60,hold=250)(); pg.wait_for_timeout(500); ok(not S(pg)['list'],'a small pull springs back'); touch(pg,cdp,[(60,60),(W-60,66)])(); pg.wait_for_timeout(400); ok(not S(pg)['list'],'a sideways drag on the header leaves it shut')
    pill=pg.locator('#ses .xcar .xt.on').bounding_box(); a0=S(pg)['active']; touch(pg,cdp,[(pill['x']+pill['width']/2,pill['y']+20),(pill['x']+pill['width']/2,pill['y']+240)])(); pg.wait_for_timeout(500); s=S(pg); ok(s['list'] and s['active']==a0,'a pull that starts on an exercise name works too, and does not tap it')
    tap(pg,'#wq [data-act=wqclose].btn',450)
    # one tap opens it; jump ahead
    tap(pg,P+'[data-act=begin]',300); tap(pg,P+'[data-act=set]',500); ok(S(pg)['state']=='rest','set 1 of the squat in, resting'); tap(pg,'#ses .s-grab',450); ok(S(pg)['list'],'a tap on the grabber opens it')
    pg.click('#wq .wqr[data-id=rowx01]'); pg.wait_for_timeout(700); s=S(pg); o1=ids(pg); print('  ',o1)
    ok(s['on']=='rowx01' and s['state']=='ready' and s['btn']=='Start' and not s['list'],f"tap the row: it's up now, behind Start {s['on']} {s['state']} {s['btn']}")
    lifts=[i for i in o1 if i in('sqat01','bnch01','plnk01','rowx01')]; ok(lifts==['rowx01','sqat01','bnch01','plnk01'] and sorted(o1)==sorted(order0),f'the squat (set 1 in) and the rest follow it, nothing lost {lifts}')
    ok(not s['R'] or s['R']['up'],f"no countdown carried over to it {s['R']}"); shot(pg,'jumped')
    ok(J(pg,"S.order[ui.date]")==o1,'the new order is saved with the day')
    raw=json.loads(pg.evaluate("localStorage.getItem('ethan-workout-v1')")); ok(raw['order'][E(pg,'ui.date')]==o1,'and on the device')
    pg.reload(); pg.wait_for_timeout(900); pg.click('#main [data-act=start]'); pg.wait_for_timeout(900); s=S(pg); ok(ids(pg)==o1 and s['on']=='rowx01' and s['state']=='ready' and J(pg,"doneOf(S.progress[ui.date],itemsFor(ui.date).find(x=>x.id==='sqat01'))")==1,f"reload: same order, still on the row, the squat's set kept {s['on']}")
    cdp=ctx.new_cdp_session(pg)
    # jump again, across sections (a cool-down stretch now), then Undo
    k=[i for i in o1 if i.startswith('k-')][-1]; tap(pg,'#ses .s-tt',450); ok(S(pg)['list'],"a tap on the section's name opens it too"); pg.click(f'#wq .wqr[data-id="{k}"]'); pg.wait_for_timeout(600); o2=ids(pg); s=S(pg)
    ok(s['on']==k and s['state']=='ready' and o2.index(k)<o2.index('rowx01') and sorted(o2)==sorted(o1),f'a stretch from the end can come now: up, with the lifts after it {o2}')
    pg.click('#toast [data-act=undo-toast]'); pg.wait_for_timeout(400); s=S(pg); ok(ids(pg)==o1 and s['on']=='rowx01' and s['btn']=='Start',f"Undo: the order and the move are back {s['on']}")
    # do the row, then the skipped squat comes back on set 2, without Start
    tap(pg,P+'[data-act=begin]',200)
    for q in range(2):
        tap(pg,P+'[data-act=set]',300)
        if q==0: tap(pg,P+'[data-act=rskip]',150); ff(pg,1500)
    ff(pg,10); pg.wait_for_timeout(400); s=S(pg); ok(s['on']=='sqat01' and s['done']==1 and s['btn']=='Log set',f"the row done: back to the squat you left, on set 2 {s['on']} {s['btns']}")
    # a finished move: look at it, order untouched. The one you're on: just closes
    o3=ids(pg); tap(pg,'#ses .s-grab',450); pg.click('#wq .wqr[data-id=rowx01]'); pg.wait_for_timeout(500); s=S(pg); ok(s['on']=='rowx01' and ids(pg)==o3,f"tapping a finished move opens it, order unchanged {s['on']}")
    tap(pg,'#ses .s-grab',450); st=J(pg,"[...document.querySelectorAll('#wq .st-cur')].length"); pg.click('#wq .wqr[data-id=sqat01]'); pg.wait_for_timeout(500); s=S(pg); ok(s['on']=='sqat01' and ids(pg)==o3,'and back again, order still the same')
    # a timer running: the list says so and keeps you on it
    tap(pg,'#ses .s-grab',450); pg.click('#wq .wqr[data-id=plnk01]'); pg.wait_for_timeout(500); tap(pg,P+'[data-act=begin]',200); ff(pg,-20000);  # a long count-in: on a slow machine the real 5 seconds ran out before Cancel was tapped
    tap(pg,'#ses .s-grab',450); ok('timer is running' in pg.inner_text('#wq'),'a timer running: the list says to finish or cancel it first'); pg.click('#wq .wqr[data-id=bnch01]'); pg.wait_for_timeout(300); s=S(pg); ok(s['T'] and s['on']=='plnk01','and the timed move stays on'); tap(pg,'#wq [data-act=wqclose].btn',450); tap(pg,P+'[data-act=tcancel]'); ok(not S(pg)['T'],'Cancel stops it')
    # busy station, after a jump: only the lifts trade places, the rest of your order stays
    tap(pg,'#ses .s-grab',450); pg.click(f'#wq .wqr[data-id="{k}"]'); pg.wait_for_timeout(500); o4=ids(pg); E(pg,"(ui.active='bnch01',render(),1)"); pg.wait_for_timeout(200)
    pg.wait_for_selector(P+'[data-act=skipstation]',timeout=5000)
    tap(pg,P+'[data-act=skipstation]',300); o5=ids(pg); ok(o5.index(k)==o4.index(k) and o5!=o4 and sorted(o5)==sorted(o4),f'Station taken still works after a jump, and keeps the rest of your order {o5}')
    ok(not errs,f'no errors {errs[:2]}'); ctx.close()

    print('--- cardio: rest between rounds, and Start before the next one')
    ctx,pg,errs=new(b); day(pg,[LIFTS[0]],cardio=['shadow_boxing',3,30],warm=False); c=J(pg,"itemsFor(ui.date).find(x=>phaseOf(x)==='cardio')"); print('  ',c)
    E(pg,"(()=>{ prog(ui.date).d.sqat01=2; persist(); ui.active='sqat01'; render(); return 1; })()"); pg.wait_for_timeout(200); tap(pg,P+'[data-act=set]',200); ff(pg,10); pg.wait_for_timeout(400); s=S(pg)
    ok(s['on']==c['id'] and s['state']=='ready' and s['btn']=='Start' and not s['T'],f"the lifting done: cardio waits behind Start {s['on']} {s['state']}"); ok(s['sub'].startswith('Resting') and 'of 1:00' in s['sub'],f"a quiet count while you catch your breath {s['sub']!r}")
    ff(pg,150000); s=S(pg); ok(s['state']=='ready' and not s['T'] and not s['R'] and s['sub']=='Rested',f"two and a half minutes on: still waiting, never starts by itself {s['sub']!r}")
    tap(pg,P+'[data-act=begin]'); ff(pg,6000); ff(pg,1500)
    for n in (1,2):
        ok(S(pg)['T'] and S(pg)['T']['set']==n,f"round {n} is running {S(pg)['T']}"); ff(pg,31000); ff(pg,1500); pg.wait_for_timeout(250); s=S(pg)
        ok(s['state']=='rest' and s['R'] and s['R']['same'] and s['R']['total']==c['rs'] and s['R']['left']>c['rs']-6 and not s['T'],f"round {n} done, every lift done too: Calm Rest, {s['R'] and round(s['R']['left'])} of {c['rs']} seconds")
        ok(f'Round {n} done' in s['panel'] and f'Round {n+1} of 3' in s['panel'],f"with what's next on the card {s['panel']!r}"); l0=s['R']['left']; pg.wait_for_timeout(1100); s=S(pg); ok(.8<l0-s['R']['left']<2 and s['pill'].startswith('Rest'),f"counting down {s['pill']}")
        glow=J(pg,"+getComputedStyle(document.querySelector('#ses .pane:not(.peek) .sxh')).opacity")
        if n==1: pg.wait_for_timeout(600); shot(pg,'round_rest'); ok(J(pg,"+getComputedStyle(document.querySelector('#ses .pane:not(.peek) .sxh')).opacity")<.05,'as calm as a rest between sets: the glow is gone'); ok('Skip rest' in s['btns'],f"Skip rest is one tap {s['btns']}"); tap(pg,P+'[data-act=rskip]'); s=S(pg); ok(s['R'] and s['R']['left']<=5.1,'skipped: five seconds to get set'); ff(pg,5500); ff(pg,1500)
        else: ff(pg,(c['rs']+1)*1000); ff(pg,1500)
    s=S(pg); ok(s['T'] and s['T']['set']==3,f"the rest ran out: round 3 goes by itself {s['T']}"); ff(pg,31000); ff(pg,1500); ff(pg,10); pg.wait_for_timeout(500); s=S(pg)
    ok(s['state']=='ready' and s['on']!=c['id'] and not s['R'] and not s['T'] and s['btn']=='Start',f"the last round: no rest after it, on to the next move behind Start {s['on']}")
    # rest timer off: rounds still get their rest
    E(pg,"(()=>{ S.rest=0; prog(ui.date).d['%s']=0; delete prog(ui.date).l['%s']; persist(); ui.active='%s'; render(); return 1; })()"%((c['id'],)*3)); pg.wait_for_timeout(200); tap(pg,P+'[data-act=begin]'); ff(pg,6000); ff(pg,1500); ff(pg,31000); ff(pg,1500); s=S(pg); ok(s['R'] and s['R']['same'] and s['R']['total']>=30,f"with the rest timer off, rounds still rest {s['R']}"); E(pg,"(S.rest=60,stopRest(true),persist(),1)")
    # a round move with no rest of its own: 30 to 60 seconds, matched to the round
    rr=J(pg,"[[20],[45],[90],[600]].map(([sec])=>roundRest({ex:'shadow_boxing',sets:3,sec})).concat(roundRest({ex:'burpee',sets:3,reps:8}),roundRest({ex:'shadow_boxing',sets:3,sec:45,rs:0}),roundRest({ex:'shadow_boxing',sets:3,sec:45,rs:25}))"); ok(rr==[30,45,60,60,45,45,25],f'a sensible rest when none is set, never none, and its own when it has one {rr}')
    ints=J(pg,"Object.keys(EX).filter(k=>EX[k].cardio&&EX[k].kind==='int').map(k=>{ const it=cardioItem(k,10,ui.date); return [k,it.sets,roundRest(it),cardioIt(it)]; })"); ok(ints and all(x[1]<2 or (x[2]>=25 and x[3]) for x in ints),f'all {len(ints)} interval moves in the catalog rest between rounds')
    ok(not errs,f'no errors {errs[:2]}'); ctx.close()
    # two cardio blocks, one after the other (your own workout), the first in rounds with no rest saved, the second steady
    ctx,pg,errs=new(b); day(pg,[LIFTS[0],{'id':'ccaa01','ex':'spin_bike_climb_int','sets':2,'sec':40,'wt':'bw'},{'id':'ccbb02','ex':'burpee','sets':2,'reps':8,'wt':'bw'},{'id':'cccc03','ex':'incline_treadmill_walk','sets':1,'sec':600,'wt':'bw'}],warm=False,gear='gym')
    cc=J(pg,"itemsFor(ui.date).filter(x=>phaseOf(x)==='cardio').map(x=>({id:x.id,sets:x.sets,sec:x.sec||0,rs:x.rs||0,k:exOf(x).type}))"); print('  ',cc); mine=[x for x in cc if x['id'] in('ccaa01','ccbb02','cccc03')]; ok(len(mine)==3,'three cardio moves in a row in your own workout')
    E(pg,"(()=>{ prog(ui.date).d.sqat01=3; persist(); ui.active='%s'; render(); return 1; })()"%mine[0]['id']); pg.wait_for_timeout(250)
    for q,x in enumerate(mine):
        s=S(pg); ok(s['on']==x['id'] and s['state']=='ready' and s['btn']=='Start' and not s['T'],f"cardio move {q+1} waits behind Start {s['on']} {s['state']}")
        if q: ff(pg,180000); s=S(pg); ok(s['on']==x['id'] and s['state']=='ready' and not s['T'],'three minutes on: still waiting')
        tap(pg,P+'[data-act=begin]')
        if x['k']!='time':
            s=S(pg); ok(s['btn']=='Log round' and s['state']=='work',f"rounds counted in reps: Log round {s['btns']}"); tap(pg,P+'[data-act=set]',400); s=S(pg); ok(s['state']=='rest' and s['R']['total']==45 and 'Round 1 done' in s['panel'],f"and a rest between them {s['R']}"); ff(pg,46000); ff(pg,1500); s=S(pg); ok(s['state']=='work' and s['btn']=='Log round','rest over: straight into round 2'); tap(pg,P+'[data-act=set]',200)
        elif x['sets']>1:
            ff(pg,6000); ff(pg,1500); ff(pg,(x['sec']+1)*1000); ff(pg,1500); s=S(pg); ok(s['R'] and s['R']['same'] and s['R']['total']==max(30,min(60,x['sec'])),f"your own intervals with no rest saved: {s['R'] and s['R']['total']}s between rounds of {x['sec']}s"); ff(pg,70000); ff(pg,1500); ff(pg,(x['sec']+1)*1000); ff(pg,1500)
        else:
            ff(pg,6000); ff(pg,1500); ff(pg,300000); s=S(pg); ok(s['T'] and s['T']['ph']=='work' and not s['R'],f"steady cardio runs straight through: five minutes in, no break {s['pill']}"); ff(pg,301000); ff(pg,1500); s=S(pg); ok(not s['R'] or s['R']['up'],'and no rest countdown after a single block')
        ff(pg,10); pg.wait_for_timeout(400)
    ok(not errs,f'no errors {errs[:2]}'); ctx.close()

    print('--- nothing cut off, at every size')
    CUT="""(()=>{ const o=[]; for(const e of document.querySelectorAll('ROOT *')){ if(!e.childNodes.length||![...e.childNodes].some(n=>n.nodeType===3&&n.nodeValue.trim())) continue; const c=getComputedStyle(e), r=e.getBoundingClientRect(); if(!r.width||c.visibility==='hidden'||+c.opacity===0||e.closest('.peek,.xcar,svg,.sr')) continue;
      if(e.scrollWidth>e.clientWidth+1&&c.display!=='inline'&&c.overflowX!=='visible') o.push('cut '+e.textContent.trim().slice(0,40)); if(r.left<-1||r.right>innerWidth+1) o.push('off '+e.textContent.trim().slice(0,40)); } return o; })()"""
    for w,h in ((320,640),(390,844),(844,390),(1280,800)):
        ctx,pg,errs=new(b,w,h); day(pg,LIFTS,cardio=['shadow_boxing',3,30],warm=False); res={}
        def chk(n,root='#ses'): res[n]=J(pg,CUT.replace('ROOT',root))
        chk('ready'); btn=pg.locator(P+'.s-go').bounding_box(); ok(btn['y']+btn['height']<=h and btn['y']>=0,f"{w}x{h}: Start is on screen {round(btn['y'])}")
        tap(pg,P+'[data-act=begin]',400); chk('work'); o=J(pg,"(()=>{ const a=document.querySelector('#ses .pane:not(.peek) .xclk').getBoundingClientRect(), t=document.querySelector('#ses .s-band').getBoundingClientRect(); return a.top>=t.bottom-2&&a.right<=innerWidth; })()"); ok(o,f'{w}x{h}: the clock is clear of the header')
        tap(pg,'#ses .s-grab',500); chk('list','#wq'); last=J(pg,"(()=>{ const l=document.querySelector('#wq .wq-l'); l.scrollTop=1e5; const a=[...l.querySelectorAll('.wqr')].pop().getBoundingClientRect(), b=l.getBoundingClientRect(), g=document.querySelector('#wq .wq-g').getBoundingClientRect(); return {fits:a.bottom<=b.bottom+1, handle:g.bottom<=innerHeight, side:l.scrollWidth<=l.clientWidth+1}; })()"); ok(all(last.values()),f'{w}x{h}: the whole list can be reached, with its handle on screen {last}'); pg.keyboard.press('Escape'); pg.wait_for_timeout(400); ok(not S(pg)['list'],f'{w}x{h}: Escape closes it')
        c=J(pg,"itemsFor(ui.date).find(x=>phaseOf(x)==='cardio').id"); E(pg,"(()=>{ const p=prog(ui.date); p.d.sqat01=3; p.d.bnch01=p.d.plnk01=p.d.rowx01=2; xStop(ui.date); ui.active='%s'; render(); return 1; })()"%c); pg.wait_for_timeout(250); tap(pg,P+'[data-act=begin]'); ff(pg,6000); ff(pg,1500); chk('timing'); a=J(pg,"(()=>{ const a=document.querySelector('#ses .pane:not(.peek) .xclk').getBoundingClientRect(), t=document.querySelector('#ses .pane:not(.peek) .tpill').getBoundingClientRect(); return Math.round(a.left-t.right); })()"); ok(a>=4,f'{w}x{h}: the clock is clear of the timer ({a}px)')
        ff(pg,31000); ff(pg,1500); pg.wait_for_timeout(700); chk('round rest'); q=J(pg,"(()=>{ const l=document.querySelector('#ses .pane:not(.peek) .sxl-p'), n=l.querySelector('.sdnx').getBoundingClientRect(), b=l.getBoundingClientRect(); return n.bottom<=b.bottom+1&&n.top>=b.top; })()"); ok(q,f"{w}x{h}: the rest between rounds fits its card")
        cut={k:v for k,v in res.items() if v}; ok(not cut and not errs,f'{w}x{h}: no text cut off or off screen, no errors {cut} {errs[:1]}'); ctx.close()
    b.close()
print('BAD',bad)
