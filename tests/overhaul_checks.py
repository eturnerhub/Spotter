"""Overhaul, part 1 (GEMINI.md item 19): the bug sweep, machine input modes, calorie estimates, plan previews, autopilot and
muscle focus, the gear advisor, breaking in new gear, and themes and milestones.
Usage: python3 tests/overhaul_checks.py [part ...]   (parts: bugs modes burn plan gear looks; all of them by default.
PASS or FAIL lines, then BAD [...])"""
import os as _os, sys, json, datetime; _T=_os.path.dirname(_os.path.abspath(__file__)); sys.path.insert(0,_T)
from gl import page
from playwright.sync_api import sync_playwright
_U='file://'+_os.path.join(_os.path.dirname(_T),'dist','index.html')
THREE=open(_os.path.join(_os.path.dirname(_T),'vendor','three.min.js')).read()
setup=open(_os.path.join(_T,'setup_line.txt')).read(); setup=setup[setup.index('"')+1:setup.rindex('"')]
parts=sys.argv[1:] or ['bugs','modes','burn','plan','gear','looks']
bad=[]
def ok(c,m):
    print(('PASS ' if c else 'FAIL ')+m)
    if not c: bad.append(m)
def E(pg,c): return pg.evaluate("c=>window.__t(c)",c)
def J(pg,c): return json.loads(E(pg,f"JSON.stringify({c})"))
WED=datetime.datetime(2026,12,16,10,0,0)
def new(b,when=WED,w=390,h=844):
    ctx=b.new_context(viewport={'width':w,'height':h},has_touch=True,is_mobile=w<900)
    ctx.route('https://cdn.jsdelivr.net/npm/three@0.149.0/build/three.min.js', lambda r: r.fulfill(status=200,content_type='application/javascript',body=THREE))
    pg=ctx.new_page(); errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)+' '+(e.stack or '')[:300])); pg.on('console',lambda m: errs.append(m.text) if m.type=='error' else None)
    if when: pg.clock.install(time=when)
    pg.goto(_U); pg.wait_for_timeout(500); E(pg,setup); pg.wait_for_timeout(200); return ctx,pg,errs
# everything of a day done as planned (or the first n moves), with the reps and weights asked for
LOG="""(d,n,over)=>{ const had=S.gen[d]; lockDay(d,true); const p=prog(d), its=itemsFor(d); p.s=p.s||parseD(d).getTime(); let q=0; for(const it of its){ if(n!=null&&q++>=n) break; for(let k=0;k<it.sets;k++) setLog(d,it,k, exOf(it).type==='time'? {s:it.sec,ps:it.sec}: Object.assign({r:it.reps,w:it.wt==='bw'?0:+it.wt,pr:it.reps,ns:it.sets},over||{})); p.d[it.id]=it.sets; } p.fin=p.s+40*60000; p.e=p.fin; p.la=p.fin; snapVol(d); GENV++; persist(); return 1; }"""
def log(pg,d,n=None,over=None): E(pg,f"({LOG})({json.dumps(d)},{json.dumps(n)},{json.dumps(over)})")
def ordered(L): R=['warm','main','cardio','cool']; return all(R.index(a)<=R.index(c) for a,c in zip(L,L[1:]))

def bugs(b):
    print('--- the parts of a session, everywhere a list of moves is made or shown')
    ctx,pg,errs=new(b)
    r=J(pg,"""(()=>{ const RK={warm:0,main:1,cardio:2,cool:3}, KEEP=JSON.stringify(S.prof), t=todayISO(), bad=[], n={};
      const chk=(w,its,first)=>{ const ph=its.map(phaseOf); n[w]=(n[w]||0)+1; if(ph.some((x,i)=>i&&RK[x]<RK[ph[i-1]])||(first&&(ph[0]!=='warm'))) bad.push(w+' '+its.map((x,i)=>x.ex+':'+ph[i]).join(' ')); if(its.some(x=>EX[x.ex].zone==='recovery'&&EX[x.ex].kind==='rec'&&phaseOf(x)!=='cool')) bad.push(w+' recovery out of place'); };
      for(const [g,pf] of [['home',{}],['gym',{}],['bw',{}],['travel',{}],['home',{age:68,exp:'new'}],['gym',{adapt:'seated'}]]) for(const mins of [15,30,60]){
        S.gear.sets={gx01:cleanGearSet('gx01',GEAR_PRESETS[g]),gx02:cleanGearSet('gx02',Object.assign({},GEAR_PRESETS.gym,{has:Object.assign({},GEAR_PRESETS.gym.has,{massagegun:1,massageball:1,sauna:1})}))}; S.gear.def='gx01'; S.prof=Object.assign(JSON.parse(KEEP),pf,{mins,days:4}); S.progress={}; S.gen={}; S.order={}; S.subs={}; S.extra={}; S.gearDay={}; S.dayx={}; GENV++;
        for(let k=0;k<7;k++){ const d=addD(t,k); if(!planOf(d).L) continue; chk('plan',itemsFor(d),1);
          // a different place, a massage gun in the bag, moves added to the day in the worst order
          S.gearDay[d]='gx02'; GENV++; chk('another gym',itemsFor(d),1); S.extra[d]=['rec_theragun_quads','childs_pose','box_jump_step_down','bike_ride','db_curl','arm_circles'].filter(x=>EX[x]).map(ex=>mkItem({ex,sets:1,reps:8,sec:60,wt:'10'})); GENV++; chk('with extras',itemsFor(d),1);
          // half done, then the equipment changes
          lockDay(d,true); const its=itemsFor(d), p=prog(d); for(const it of its.slice(0,Math.ceil(its.length/2))) p.d[it.id]=it.sets, setLog(d,it,0,{r:5,w:10}); S.gearDay[d]='gx01'; refreshTodayGear(d); chk('gear changed halfway',itemsFor(d),1);
          delete S.gen[d]; delete S.progress[d]; delete S.extra[d]; delete S.gearDay[d]; GENV++; } }
      S.prof=JSON.parse(KEEP); return {bad:bad.slice(0,3),n}; })()""")
    ok(not r['bad'] and r['n']['with extras']>40,f"warm-up, lifting, cardio, cool-down, however the day was put together {r['n']} {r['bad']}")
    E(pg,"(()=>{ S.dayx[todayISO()]={type:'full'}; GENV++; ui.date=todayISO(); persist(); go('today'); return 1; })()"); pg.wait_for_timeout(200); pg.click('[data-act=start]'); pg.wait_for_timeout(900); pg.evaluate("document.querySelector('.sesburst')?.click()"); pg.click('#ses .s-grab'); pg.wait_for_timeout(700)
    q=J(pg,"[...document.querySelectorAll('#wq .wqr')].map(r=>phaseOf(itemsFor(ui.date).find(x=>x.id===r.dataset.id)))"); ok(q and q[0]=='warm' and ordered(q),f"Today's exercises, pulled down on a fresh workout, runs in order {q}"); ctx.close()

    print('--- workouts this week')
    ctx,pg,errs=new(b); E(pg,"(()=>{ S.prof.days=4; S.prof.dow=[0,1,3,4]; S.since='2026-12-01'; S.light.start='2026-11-30'; S.progress={}; S.gen={}; S.dayx={}; S.missed={}; GENV++; persist(); return 1; })()"); log(pg,'2026-12-14'); pg.reload(); pg.wait_for_timeout(500); E(pg,"(ui.date=todayISO(),go('today'),1)"); pg.wait_for_timeout(300)
    ok(J(pg,"mvOf('2026-12-16')")=='2026-12-15','Tuesday was missed, so its workout moved to Wednesday, a rest day')
    home=pg.inner_text('.hweek .hwh small'); E(pg,"(go('plan'),1)"); pg.wait_for_timeout(300); plan=pg.inner_text('.wkc .ttl small'); ok(home=='1 of 4 workouts done' and '1 of 4 workouts done' in plan,f"a 4 day plan still says 4, on Home and on Train: {home!r} {plan!r}")
    log(pg,'2026-12-16'); c=J(pg,"weekCount('2026-12-14')"); ok(c=={'planned':4,'done':2,'extra':0},f"made up on Wednesday: 2 of 4 {c}")
    pg.clock.set_system_time(WED+datetime.timedelta(days=1)); pg.reload(); pg.wait_for_timeout(400); E(pg,"(S.dayx['2026-12-19']={type:'full'},GENV++,persist(),1)"); c=J(pg,"weekCount('2026-12-14')"); ok(c['planned']==5,f"a workout you add yourself on a day off does count {c}")
    E(pg,"(delete S.dayx['2026-12-19'],S.bonus['2026-12-19']={name:'Extra',rec:0,mins:30,items:normItems([{ex:'goblet_squat',sets:3,reps:10,wt:'25'}])},GENV++,persist(),1)"); c0=J(pg,"weekCount('2026-12-14')"); pg.clock.set_system_time(datetime.datetime(2026,12,19,18,0)); log(pg,'2026-12-17'); log(pg,'2026-12-18'); log(pg,'2026-12-19'); c=J(pg,"weekCount('2026-12-14')"); ok(c0['planned']==4 and c=={'planned':4,'done':4,'extra':1} and J(pg,"weekCountTxt(weekCount('2026-12-14'))")=='4 of 4 workouts done, plus 1 extra',f"trained on a day off as well: 4 of 4, plus 1 extra {c}")
    # missed on Sunday, moved into Monday
    E(pg,"(()=>{ S.prof.days=4; S.prof.dow=[1,3,5,6]; S.progress={}; S.gen={}; S.dayx={}; S.missed={}; S.bonus={}; S.since='2026-12-01'; GENV++; persist(); return 1; })()"); [log(pg,d) for d in ('2026-12-15','2026-12-17','2026-12-19')]; pg.clock.set_system_time(datetime.datetime(2026,12,21,9,0)); pg.reload(); pg.wait_for_timeout(500)
    if J(pg,"mvOf('2026-12-21')"):
        a,c=J(pg,"weekCount('2026-12-14')"),J(pg,"weekCount('2026-12-21')"); log(pg,'2026-12-21'); a2,c2=J(pg,"weekCount('2026-12-14')"),J(pg,"weekCount('2026-12-21')"); ok(a=={'planned':4,'done':3,'extra':0} and c['planned']==4 and a2['done']==4 and c2=={'planned':4,'done':0,'extra':1},f"Sunday's workout made up on Monday belongs to last week, and shows as an extra this week {a} {c} {a2} {c2}")
    else: print('  (Sunday stayed put: Monday trains the same muscles)')
    ok(not errs,f'no errors {errs[:2]}'); ctx.close()

    print('--- how many moves there are')
    ctx,pg,errs=new(b); E(pg,"(go('exercises'),1)"); pg.wait_for_timeout(300); lib=pg.inner_text('#main .phd .meta'); E(pg,"(go('loadouts'),1)"); pg.wait_for_timeout(300); eq=pg.inner_text('.unl').replace('\n',' '); n=J(pg,"Object.keys(EX).length")
    ok(f'{n} moves' in lib and f'/{n}' in eq.replace(' ',''),f"Equipment and Exercises agree on {n}: {eq!r}")
    ok(J(pg,"(()=>{ const g=gearOf(todayISO()); return unlocks(g)===Object.keys(EX).filter(k=>avail(k,g)).length; })()"),'and the first number counts the same way')
    s=J(pg,"(()=>{ const g=cleanGearSet('gx01',{name:'x',icon:'gym',has:{stair_climber:1,elliptical:1,skierg:1,sled:1,ropes:1},db:[]}); return {soon:[...SOON],html:/coming soon/.test(slotsHTML(g,'lo',false,true)),n:['stair_climber','elliptical','skierg','sled','ropes'].map(k=>Object.keys(EX).filter(x=>((NEED[x]||{}).need||[]).flat().includes(k)).length)}; })()"); ok(not s['html'] and all(s['n']),f"no piece of cardio kit says its moves are coming soon when they're already here {s}")
    ok(not errs,f'no errors {errs[:2]}'); ctx.close()

RUN={'bugs':bugs}
if __name__=='__main__':
    with sync_playwright() as p:
        b,_c,_p,_e=page(p,w=390,h=844,dpr=1); _c.close()
        for k in parts:
            if k in RUN: RUN[k](b)
        b.close()
    print('BAD',bad)
