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
    home=pg.inner_text('.hweek .hwh small'); E(pg,"(go('plan'),1)"); pg.wait_for_timeout(300); plan=pg.inner_text('.wkc .sch h2'); ok(home.split(',')[0]=='1 of 4 workouts done' and '1 of 4 done' in plan.lower(),f"a 4 day plan still says 4, on Home and on Train: {home!r} {plan!r}")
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
    ok(f'{n} exercises' in lib and f'/{n}' in eq.replace(' ',''),f"Equipment and Exercises agree on {n}: {eq!r}")
    ok(J(pg,"(()=>{ const g=gearOf(todayISO()); return unlocks(g)===Object.keys(EX).filter(k=>avail(k,g)).length; })()"),'and the first number counts the same way')
    s=J(pg,"(()=>{ const g=cleanGearSet('gx01',{name:'x',icon:'gym',has:{stair_climber:1,elliptical:1,skierg:1,sled:1,ropes:1},db:[]}); return {tags:['stair_climber','elliptical','skierg','sled','ropes'].filter(k=>GEAR[k].catalogReady),n:['stair_climber','elliptical','skierg','sled','ropes'].map(k=>Object.keys(EX).filter(x=>((NEED[x]||{}).need||[]).flat().includes(k)).length)}; })()"); ok(not s['tags'] and all(s['n']),f"no piece of cardio kit says its exercises are still to come when they're already here {s}")
    ok(not errs,f'no errors {errs[:2]}'); ctx.close()

GYM="(()=>{ S.gear.sets={gx01:cleanGearSet('gx01',Object.assign({},GEAR_PRESETS.gym,{name:'City Gym'})),gx02:cleanGearSet('gx02',Object.assign({},GEAR_PRESETS.gym,{name:'Work Gym'}))}; S.gear.def='gx01'; S.loadoutInputModes={}; S.progress={}; S.gen={}; S.subs={}; S.mods={}; S.dayx={}; GENV++; persist(); return 1; })()"
def go(pg,items):
    """today is this lift list; opens it, warm-up done"""
    E(pg,"(()=>{ const d=todayISO(); S.bonus[d]={name:'Test',rec:0,mins:40,items:normItems(%s)}; S.gen[d]={name:'Test',type:'full',mins:40,items:S.bonus[d].items}; GENV++; ui.date=d; persist(); go('today'); return 1; })()"%json.dumps(items)); pg.wait_for_timeout(200)
    pg.click('[data-act=start]'); pg.wait_for_timeout(500); E(pg,"(document.querySelector('.sesburst')||{click(){}}).click(),1"); pg.wait_for_timeout(700)
    E(pg,"(()=>{ const d=ui.date,p=prog(d); for(const x of itemsFor(d)) if(phaseOf(x)==='warm') p.d[x.id]=x.sets; persist(); ui.active=null; render(); return 1; })()"); pg.wait_for_timeout(250)
P='#ses .pane:not(.peek) '
def modes(b):
    print('--- a row for strength, a rower for cardio')
    ctx,pg,errs=new(b); E(pg,GYM)
    n=J(pg,"({row:EQN.row_mach,erg:EQN.rower,grp:['row_mach','rower'].map(k=>EQ_CATS.find(c=>c[0]===GEAR[k].c)[1])})"); ok(n['row']=='Seated Row Machine' and n['erg']=='Rowing Machine (Erg)' and n['grp']==['Cables & machines','Cardio, turf & combat'],f"named apart, in their own groups {n}")
    r=J(pg,"""(()=>{ const o={}; for(const [w,k] of [['row','row_mach'],['erg','rower']]){ const g=cleanGearSet('gx03',{name:'x',icon:'home',has:{[k]:1},db:[]}); if(MACH_KEYS.includes(k)) g.has.machines=1; o[w]=Object.keys(EX).filter(x=>((NEED[x]||{}).need||[]).length&&avail(x,g)&&!avail(x,{id:'none',has:{},db:[]})).map(x=>[x,partOf(EX[x]),(NEED[x]||{}).load||'']); } return o; })()""")
    ok(all(x[1]=='cardio' and not x[2] for x in r['erg']) and all(x[1]=='main' for x in r['row']) and not any(x[0] in('leg_extension','lat_pulldown','leg_curl') for x in r['row']),f"a rower only unlocks cardio, a row machine only rows {r}")
    c=J(pg,"""(()=>{ const bad=[], cards=Object.keys(EX).filter(k=>partOf(EX[k])==='cardio'); for(const k of cards){ const i=mkItem({ex:k,sets:3,reps:10,wt:'90'}); if(i.wt!=='bw'||(NEED[k]||{}).load||Object.values(SLOT).some(a=>a.includes(k))) bad.push(k); } const d=todayISO(); S.dayx={}; for(let q=0;q<14;q++) for(const x of itemsFor(addD(d,q))) if(phaseOf(x)==='cardio'&&(x.wt!=='bw'||x.lv)) bad.push(x.ex+x.wt); return bad; })()"""); ok(not c,f"no cardio machine is ever given sets of pounds or a lifting slot {c}")

    print('--- how each machine counts')
    m=J(pg,"(()=>{ const g=S.gear.sets.gx01, f=k=>modeOf(k,g); return {rower:f('rower_z2'),ski:f('skierg_z2'),press:f('leg_press_45'),cable:f('cable_row'),bench:f('bb_bench_press'),db:f('db_curl'),band:f('band_pull_apart'),push:f('push_up'),walk:f('incline_treadmill_walk'),all:Object.keys(EX).every(k=>IMODES[f(k)])}; })()"); ok(m=={'rower':'dial_time','ski':'dial_time','press':'weight','cable':'weight','bench':'weight','db':'weight','band':'band','push':'bw','walk':'bw','all':True},f"sensible defaults {m}")
    go(pg,[{'id':'lega01','ex':'leg_press_45','sets':3,'reps':10,'wt':'180'},{'id':'bnch01','ex':'bb_bench_press','sets':2,'reps':8,'wt':'135'}])
    ok('Weight' in pg.inner_text(P+'.sxs') and '180' in pg.inner_text(P+'.sxs'),'a leg press opens in pounds')
    pg.click(P+'[data-act=modeopen]'); pg.wait_for_timeout(400); t=pg.inner_text('#sheet'); ok('Pin / Level' in t and 'Plates/side' in t and 'City Gym' in t,'tap the weight: how this machine counts, saved for this gym'); pg.screenshot(path=_os.path.join(_T,'out','ov_mode.png'))
    pg.click('#sheet [data-act=modeset][data-v=plates_per_side]'); pg.wait_for_timeout(300); a=pg.inner_text('#sheet .modev').replace('\n',' '); ok('90 lb a side' in a,f"plates: 90 a side {a}")
    pg.click('#sheet [data-act=modeset][data-v=level]'); pg.wait_for_timeout(300); it=J(pg,"itemsFor(ui.date).find(x=>x.id==='lega01')"); ok(it.get('lv')==4 and it['wt']=='bw' and it['reps']==10,f"level, straight away, keeping the reps {it}")
    pg.click('#sheet [data-act=modeadj][data-d="1"]'); pg.wait_for_timeout(250); pg.click('#sheet [data-act=close]'); pg.wait_for_timeout(500); a=pg.inner_text(P+'.sxs').replace('\n',' '); ok('Level' in a and '5' in a and 'lb' not in a,f"one up: level 5, no pounds anywhere {a}")
    for k in range(3):
        if pg.locator(P+'[data-act=begin]').count(): pg.click(P+'[data-act=begin]'); pg.wait_for_timeout(200)
        pg.click(P+'[data-act=set]'); pg.wait_for_timeout(1200)
        if k==0: ok('Level 5' in pg.inner_text(P+'.sdone'),'the set is logged at level 5')
        if pg.locator(P+'[data-act=rskip]').count(): pg.click(P+'[data-act=rskip]'); pg.wait_for_timeout(500)
    l=J(pg,"S.progress[ui.date].l.lega01"); s=J(pg,"daySummary(ui.date)"); ok(len(l)==3 and all(x.get('lv')==5 and x['w']==0 for x in l) and s['lbs']==0,f"three sets at level 5, and none of it counts as pounds lifted {l[0]}")
    pg.reload(); pg.wait_for_timeout(700); r=J(pg,"({m:S.loadoutInputModes,l:S.progress[todayISO()].l.lega01[2],it:itemsFor(todayISO()).find(x=>x.id==='lega01')})"); ok(r['m']=={'gx01':{'leg_press_45':'level'}} and r['l']['lv']==5 and r['it']['lv']==5,f"all of it is still there after a reload {r['m']}")
    ok(J(pg,"[modeOf('leg_press_45',S.gear.sets.gx01),modeOf('leg_press_45',S.gear.sets.gx02)]")==['level','weight'],'only at this gym: the other one still shows pounds')
    d=J(pg,"sanitize({loadouts:{},prof:{done:1},gear:{sets:{gx01:S.gear.sets.gx01},def:'gx01'},loadoutInputModes:{gx01:{leg_press_45:'nonsense',nope:'level',cable_row:'level'},gone:{cable_row:'level'}}}).loadoutInputModes"); ok(d=={'gx01':{'cable_row':'level'}},f"junk doesn't load {d}")

    print('--- moving up by level')
    E(pg,"(()=>{ S.progress={}; S.gen={}; S.mods={}; S.bonus={}; GENV++; persist(); return 1; })()"); R="(()=>{ const g=S.gear.sets.gx01, d=todayISO(), H=%s; S.progress={}; H.forEach((h,i)=>{ const x=addD(d,-7*(i+1)); S.progress[x]={d:{a1aa:3},l:{a1aa:h.r.map(r=>({e:'leg_press_45',r,w:h.w||0,pr:h.pr||10,ns:3,...(h.lv?{lv:h.lv}:{})}))},f:h.f?{leg_press_45:h.f}:{}}; }); GENV++; HIST=null; const q=presc('leg_press_45','comp',d,g,{phase:0,energy:'%s'}); return q; })()"
    rx=lambda H,en='': J(pg,R%(json.dumps(H),en)); lo,hi=J(pg,"repRange('comp','leg_press_45',0)")
    q=rx([{'lv':5,'r':[hi]*3,'pr':hi}]); ok(q['lv']==6 and q['reps']==lo and q['pg'][0]=='up' and q['wt']=='bw',f"every set at the top of the range: up to level 6, reps start over {q}")
    q=rx([{'lv':5,'r':[lo+1]*3,'pr':lo+1}]); ok(q['lv']==5 and q['reps']==lo+2,f"inside the range: same level, one more rep {q}")
    q=rx([{'lv':5,'r':[lo-3]*3,'pr':lo}]); ok(q['lv']==4 and q['pg'][0]=='down',f"well short: a level down {q}")
    q=rx([{'lv':20,'r':[hi]*3,'pr':hi}]); ok(q['lv']==20 and q['reps']>hi,f"top of the stack: more reps instead {q}")
    q=rx([{'lv':5,'r':[hi]*3,'pr':hi}],'lo'); ok(q['lv']==5,f"low energy: no jump {q}")
    q=rx([]); ok(q['lv']>=3 and q['pg'][0]=='new',f"never done: a careful start {q}")
    E(pg,"(setInputMode('gx01','leg_press_45','weight'),1)"); q=rx([{'lv':5,'r':[hi]*3,'pr':hi},{'w':180,'r':[hi]*3,'pr':hi}]); ok('lv' not in q and float(q['wt'])>=180,f"switched back to pounds: it picks up from the last time you logged pounds {q}")
    k=J(pg,"(()=>{ const d=todayISO(); S.progress={}; S.progress[addD(d,-3)]={d:{a1aa:1},l:{a1aa:[{e:'leg_press_45',r:10,w:180}]}}; return [bestBefore('leg_press_45',d,'l'),bestBefore('leg_press_45',d,'w')>180]; })()"); ok(k==[0,True],f"a level is never called a new best over a weight {k}")

    print('--- the rower: dial, time and distance')
    E(pg,GYM); E(pg,"(()=>{ const d=todayISO(); S.dayx[d]={type:'full'}; GENV++; const c=itemsFor(d).find(x=>phaseOf(x)==='cardio'); S.dayx={}; return 1; })()"); go(pg,[{'id':'sqat01','ex':'goblet_squat','sets':1,'reps':8,'wt':'25'}])
    c=J(pg,"(()=>{ const d=ui.date, c=itemsFor(d).find(x=>phaseOf(x)==='cardio'); if(!c) return null; (S.subs[d]=S.subs[d]||{})[c.id]='rower_z2'; S.mods[d]={[c.id]:{sets:1,sec:300}}; const p=prog(d); p.d.sqat01=1; persist(); ui.active=c.id; render(); return itemsFor(d).find(x=>x.id===c.id); })()"); pg.wait_for_timeout(300)
    a=pg.inner_text(P+'.sxs').replace('\n',' '); ok(c and c['ex']=='rower_z2' and c['dl']==5 and c['wt']=='bw' and 'Dial' in a and 'lb' not in a and 'Weight' not in a,f"dial and minutes, no pounds {a}")
    pg.click(P+'[data-act=modeopen]'); pg.wait_for_timeout(300); pg.click('#sheet [data-act=modeadj][data-d="1"]'); pg.wait_for_timeout(200); pg.click('#sheet [data-act=close]'); pg.wait_for_timeout(400); ok(J(pg,"itemsFor(ui.date).find(x=>phaseOf(x)==='cardio').dl")==6,'the dial goes to 6')
    E(pg,"(completeSet('%s',300),1)"%c['id']); pg.wait_for_timeout(2600); E(pg,"(()=>{ ui.active='%s'; render(); return 1; })()"%c['id']); pg.wait_for_timeout(300); pg.click(P+'[data-act=logv]'); pg.wait_for_timeout(300); pg.click(P+'[data-act=sedit]'); pg.wait_for_timeout(300)
    for _ in range(3): pg.click(P+'[data-act=qadj][data-f=dm][data-d="100"]'); pg.wait_for_timeout(120)
    x=J(pg,"S.progress[ui.date].l['%s'][0]"%c['id']); ok(x['dl']==6 and x['dm']==300 and x['s']==300,f"logged with its dial and distance {x}"); pg.reload(); pg.wait_for_timeout(600); x=J(pg,"S.progress[todayISO()].l['%s'][0]"%c['id']); ok(x['dl']==6 and x['dm']==300,'and kept after a reload')
    n=J(pg,"(()=>{ const d=addD(todayISO(),2), y=stampDial({ex:'rower_z2'},gearOf(d),d); return [y.dl,lastDist('rower_z2',d,300).dm]; })()"); ok(n==[6,300],f"next time: the same dial, and a distance to beat {n}")
    ok(not errs,f'no errors {errs[:2]}'); ctx.close()

    print('--- fits on small and wide screens')
    for w,h in ((320,640),(844,390)):
        ctx,pg,errs=new(b,None,w,h); E(pg,GYM); E(pg,"(setInputMode('gx01','leg_press_45','plates_per_side'),1)"); go(pg,[{'id':'lega01','ex':'leg_press_45','sets':3,'reps':10,'wt':'270'}]); cut=J(pg,"[...document.querySelectorAll('#ses .pane:not(.peek) .sxs *')].filter(e=>e.children.length===0&&e.textContent.trim()&&(e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).display!=='inline')).map(e=>e.textContent)")
        pg.click(P+'[data-act=modeopen]'); pg.wait_for_timeout(400); r=J(pg,"(()=>{ const s=document.querySelector('#sheet').getBoundingClientRect(); return [...document.querySelectorAll('#sheet .chip,#sheet .qrow,#sheet h2')].every(e=>{ const r=e.getBoundingClientRect(); return r.left>=-1&&r.right<=innerWidth+1&&e.scrollWidth<=e.clientWidth+1; }); })()"); pg.screenshot(path=_os.path.join(_T,'out',f'ov_mode_{w}.png')); ok(not cut and r and not errs,f"{w}x{h}: nothing cut off {cut} {errs[:1]}"); ctx.close()

def burn(b):
    print('--- calorie estimates')
    ctx,pg,errs=new(b); E(pg,GYM); E(pg,"(S.body.lb=180,S.body.hIn=70,S.prof.sex='m',S.prof.age=30,persist(),1)")
    k=J(pg,"kcalOf(7,600,180)"); want=7*3.5*(180*.45359237)/200*10; ok(abs(k-want)<.01,f"MET x 3.5 x kg / 200 x minutes: 10 minutes on the rower at 180 lb is {k:.1f} kcal, by hand {want:.1f}")
    r=J(pg,"""(()=>{ const d=todayISO(); S.gen[d]={name:'T',type:'full',mins:40,items:normItems([{id:'sqat01',ex:'back_squat',sets:3,reps:10,wt:'135'},{id:'curl01',ex:'db_curl',sets:2,reps:12,wt:'20'},{id:'row001',ex:'one_arm_row',sets:1,reps:10,wt:'40'}])}; const p=prog(d); GENV++;
      for(const it of itemsFor(d)) if(/01$/.test(it.id)) for(let k=0;k<it.sets;k++) setLog(d,it,k,{r:it.reps,w:+it.wt,pr:it.reps}), p.d[it.id]=k+1; p.s=Date.now()-45*60000; p.la=Date.now(); GENV++; const B=burnDay(d), sq=30*repSec(EX.back_squat), cu=24*repSec(EX.db_curl), rw=20*repSec(EX.one_arm_row); const hand=kcalOf(metOf('back_squat'),sq)+kcalOf(metOf('db_curl'),cu)+kcalOf(metOf('one_arm_row'),rw);
      return {k:B.kcal,hand,min:B.min,wall:workMins(p),wallK:kcalOf(metOf('back_squat'),45*60),mets:[metOf('back_squat'),metOf('one_arm_row'),metOf('db_curl')],parts:B.parts,net:B.net}; })()""")
    ok(abs(r['k']-r['hand'])<.01 and r['min']<6,f"lifting counts the {r['min']:.1f} minutes under the weight, both sides of a one arm row, not the 45 on the clock: {r['k']:.0f} kcal, where the whole 45 minutes would claim {r['wallK']:.0f}"); ok(r['mets'][0]>r['mets'][1]>r['mets'][2] and r['net']<r['k'],f"heavier lifts count for more {r['mets']}")
    allm=J(pg,"Object.keys(EX).filter(k=>!(metOf(k)>=1&&metOf(k)<=12)).concat(Object.keys(EX).filter(k=>!(workSec({e:k,...(EX[k].type==='time'?{s:30}:{r:8})})>0)))"); ok(not allm,f"every move in the app has one {allm[:4]}")
    E(pg,"(()=>{ const d=todayISO(); setLog(d,{id:'c-rower_z2',ex:'rower_z2',sets:1,sec:600},0,{s:600,ps:600}); S.progress[d].d['c-rower_z2']=1; persist(); return 1; })()"); q=J(pg,"burnDay(todayISO())"); ok(abs(q['parts']['cardio']-want)<.01 and abs(q['kcal']-q['parts']['main']-q['parts']['cardio'])<.01,f"cardio is worked out on its own: {q['parts']['cardio']:.0f} of {q['kcal']:.0f} kcal")
    ok(J(pg,"[0,3,62,128,1284].map(kcalTxt)")==['0','~5','~60','~130','~1,280'],'shown as a round number with a ~, never as exact')
    E(pg,"(()=>{ const d=todayISO(); S.dayx[d]={type:'full'}; delete S.progress[d]; delete S.gen[d]; GENV++; persist(); return 1; })()"); log(pg,'2026-12-16'); E(pg,"(ui.date=todayISO(),ui.active='fin',ui.live=ui.date,ui.ovr=null,go('today'),1)"); pg.wait_for_timeout(600); t=pg.inner_text('#ses .fin'); ok('kcal est.' in t and '~' in t,'on the finish screen'); ok(' kcal' in pg.inner_text('#ses .fph'),f"and for the cardio on its own {pg.inner_text('#ses .fph')!r}"); pg.screenshot(path=_os.path.join(_T,'out','ov_fin.png'))
    E(pg,"(ui.live=null,ui.ovr=ui.date,render(),1)"); pg.wait_for_timeout(500); ok('kcal est.' in pg.inner_text('.hweek .hwh'),f"and for the week on Home {pg.inner_text('.hweek .hwh small')!r}")
    print('--- off, and never for teens')
    E(pg,"(S.prof.showCalorieEstimates=0,persist(),1)"); pg.reload(); pg.wait_for_timeout(500); E(pg,"(ui.active='fin',ui.live=ui.date,ui.ovr=null,go('today'),1)"); pg.wait_for_timeout(400); ok('kcal' not in pg.inner_text('#ses') and J(pg,"S.prof.showCalorieEstimates")==0,'turned off: gone everywhere, and it stays off')
    E(pg,"(S.prof.showCalorieEstimates=1,S.prof.age=15,S.prof.burnCredit=1,S.prof.dietMode='off',persist(),render(),1)"); pg.wait_for_timeout(300); t1=pg.inner_text('#ses'); E(pg,"(ui.live=null,ui.ovr=ui.date,render(),1)"); pg.wait_for_timeout(300); hw=pg.inner_text('.hweek'); E(pg,"(go('menu'),openPage('prefs'),1)"); pg.wait_for_timeout(400); ok('kcal' not in t1 and 'kcal' not in hw and 'Equipment ideas' in pg.inner_text('#main') and 'calorie estimates' not in pg.inner_text('#main').lower() and not J(pg,"calOn()||burnCredOn()"),'Teen Mode: no estimates and no switch for them, whatever was saved')
    E(pg,"(closeAll(),S.prof.age=30,S.prof.burnCredit=0,persist(),1)"); ok(J(pg,"sanitize({loadouts:{},prof:{done:1}}).prof.showCalorieEstimates")==1,'on for anyone who never chose')
    print('--- food matched to training')
    f=J(pg,"""(()=>{ const d=todayISO(), y=addD(d,2); S.prof.dietMode='full'; S.prof.burnCredit=0; const a=foodTargets(d), r=foodTargets(y); S.prof.burnCredit=1; const c=foodTargets(d), s=foodTargets(y), n=Math.round(burnDay(d).net/5)*5; S.prof.lact=1; const l=burnCredOn(); S.prof.lact=0; S.prof.stage='preg'; S.prof.due=addD(d,120); const pr=burnCredOn(); S.prof.stage=''; S.prof.due=''; persist(); return {off:[a.cal,r.cal,a.burnKcal],on:[c.cal,s.cal,c.burnKcal],n,l,pr,days:trainDows().length}; })()""")
    ok(f['off'][2]==0 and f['on'][2]==f['n'] and f['on'][1]<f['off'][1] and f['on'][0]-f['on'][1]==f['n'] or abs(f['on'][0]-f['on'][1]-f['n'])<=10,f"on: rest days ask for less and today adds what the workout burned, so nothing is counted twice {f}"); ok(not f['l'] and not f['pr'],'never while pregnant or breastfeeding')
    ok(not errs,f'no errors {errs[:2]}'); ctx.close()

HOME="(()=>{ const id=S.gear.def; S.gear.sets[id]=cleanGearSet(id,{name:'Home',has:{bench:1,bands:1,out:1},db:[8,12,25]}); S.prof.days=4; S.prof.dow=[0,1,3,4]; S.prof.mins=40; S.prof.exp='back'; S.since='2026-11-30'; S.light.start='2026-11-30'; S.gen={}; S.progress={}; S.dayx={}; S.missed={}; S.gearDay={}; GENV++; persist(); return 1; })()"
# one logged session of the moves given: [move, sets, reps, weight, reps asked, how it felt]
SESS="""(d,L)=>{ S.gen[d]={name:'T',type:'full',mins:40,items:normItems(L.map(([ex,sets,reps,wt],i)=>({id:'tst0'+i,ex,sets,reps,wt:String(wt)})))}; const p=prog(d); GENV++; const its=itemsFor(d); L.forEach(([ex,sets,reps,wt,pr,f],i)=>{ const it=its.find(x=>x.id==='tst0'+i); for(let k=0;k<sets;k++) setLog(d,it,k,{r:reps,w:+wt,pr:pr||reps}); p.d[it.id]=sets; if(f) (p.f=p.f||{})[ex]=f; }); p.s=p.la=p.fin=parseD(d).getTime()+36e6; snapVol(d); GENV++; persist(); return 1; }"""
def sess(pg,d,L): E(pg,f"({SESS})({json.dumps(d)},{json.dumps(L)})")

def plan(b):
    print('--- what a change would do, before it is made')
    ctx,pg,errs=new(b); E(pg,HOME)
    r=J(pg,"""(()=>{ const a=JSON.stringify(S), w0=JSON.stringify([0,1,2,3,4,5,6].map(i=>itemsFor(addD(todayISO(),i)))), f=p=>previewPlanImpact(S,p), id=S.gear.def;
      const o={none:f({}),mins:f({mins:55}),less:f({mins:20}),days:f({days:5}),gear:f({gear:{add:['barbell','rack']}}),nob:f({gear:{remove:['bench']}}),lim:f({limits:['knee']}),vari:f({variety:'explorer'}),pf:f({pfocus:'stamina'}),sport:f({sports:{golf:{s:'in',days:[5]}}}),life:f({life:9}),split:f({split:'full'}),foc:f({musclePriority:{glutes:'focus',side_delts:'focus'}}),foca:f({musclePriority:{glutes:'focus',side_delts:'focus'},priorityTime:'add'}),mt:f({musclePriority:{chest:'maintain'}})};
      o.pure=JSON.stringify(S)===a&&JSON.stringify([0,1,2,3,4,5,6].map(i=>itemsFor(addD(todayISO(),i))))===w0; o.exN=Object.fromEntries(Object.keys(EX).map(k=>[EX[k].name,1])); return o; })()"""); N=r.pop('exN')
    ok(r['pure'],'looking never changes anything: your data and your next 7 workouts are the same after 15 previews'); ok(not r['none']['changed'] and r['none']['minutesDelta']=='Stays at 40 min' and not r['none']['swaps'],f"no change, no difference {r['none']['minutesDelta']!r}")
    ok(r['mins']['minutesDelta']=='+15 min/session' and r['less']['minutesDelta']=='−20 min/session' and r['less']['gains'] and r['less']['tradeoffs'],f"minutes {r['mins']['minutesDelta']!r} {r['less']['minutesDelta']!r} {r['less']['gains']} {r['less']['tradeoffs']}")
    ok('1 more training day' in r['days']['gains'] and '1 fewer rest day' in r['days']['tradeoffs'],f"days {r['days']['gains']} {r['days']['tradeoffs']}")
    ok(any(s['reason']=='Uses your barbell' for s in r['gear']['swaps']) and any('more exercises' in g for g in r['gear']['gains']) and any(s['reason']=='Needs the bench' for s in r['nob']['swaps']),f"equipment {[(s['from'],s['to'],s['reason']) for s in r['gear']['swaps'][:2]+r['nob']['swaps'][:1]]}")
    ok(r['lim']['swaps'] and all('knee' in s['reason'] for s in r['lim']['swaps'] if s['reason'].startswith('Easier')) and 'Easier on your knee' in r['lim']['gains'],f"a joint to look after {[(s['from'],s['to'],s['reason']) for s in r['lim']['swaps'][:2]]}")
    ok(all(r[k]['changed'] for k in ('vari','pf','sport','life','split')),f"variety, focus, sport, daily strain and split each show a difference {[(k,(r[k]['gains']+r[k]['tradeoffs'])[:2]) for k in ('vari','pf','sport','life','split')]}")
    ok(r['foc']['minutesDelta']=='Stays at 40 min' and r['foca']['minutesDelta'].startswith('+') and any('glutes' in g or 'side delts' in g for g in r['foc']['gains']) and r['foc']['tradeoffs'] and any('chest' in t for t in r['mt']['tradeoffs']),f"muscle focus: keep the time {r['foc']['gains']} {r['foc']['tradeoffs']}, or {r['foca']['minutesDelta']}")
    ok(all(s['from'] in N and s['to'] in N and s['reason'] and len(s['reason'])<48 for k,v in r.items() if isinstance(v,dict) for s in v['swaps']) and all(len(x)<44 for k,v in r.items() if isinstance(v,dict) for x in v['gains']+v['tradeoffs']),'every swap has two real names and a short reason, and every pill is short')
    u=J(pg,"""(()=>{ const W=()=>JSON.stringify([1,2,3,4,5,6].map(i=>itemsFor(addD(todayISO(),i)).map(x=>[x.ex,x.sets,x.wt]))), P=()=>JSON.stringify([S.prof,S.gear,S.musclePriority]), a=[W(),P()], pv=previewPlanImpact(S,{mins:20,gear:{remove:['bench']}}), undo=commitPlan({mins:20,gear:{remove:['bench']}}), b=[W(),P()], m=S.prof.mins; revertPlan(pv.undoSnapshot); const c=[W(),P()]; return {m,ch:a[0]!==b[0],back:a[0]===c[0]&&a[1]===c[1],undo:JSON.stringify(undo.prof)===JSON.stringify(pv.undoSnapshot.prof)}; })()""")
    ok(u=={'m':20,'ch':True,'back':True,'undo':True},f"saved in one step and taken back in one step {u}")
    print('--- muscle focus')
    m=J(pg,"""(()=>{ const T0=autoTargets(wkStart(todayISO())).glutes, a=[setPriority('glutes','focus'),setPriority('side_delts','focus'),setPriority('chest','focus'),setPriority('chest','maintain'),setPriority('traps','maintain')]; persist(); const ws=wkStart(todayISO()), T=autoTargets(ws); return {a,T0,g:T.glutes,blk:S.priorityPlan.blk,now:prioOf('glutes',ws),later:prioOf('glutes',addD(S.priorityPlan.blk,28)),mp:S.musclePriority}; })()""")
    ok(m['a']==[True,True,False,True,False] and m['g']>m['T0'] and m['now']=='focus' and m['later']=='auto' and m['blk']=='2026-11-30',f"two in focus at most, for this 4-week block only {m}")
    pg.reload(); pg.wait_for_timeout(500); ok(J(pg,"S.musclePriority")==m['mp'],'kept after a reload'); z=J(pg,"(()=>{ const f=d=>{ const s=sanitize(Object.assign(JSON.parse(JSON.stringify(S)),d)); return [s.musclePriority,s.priorityPlan]; }; const o=JSON.parse(JSON.stringify(S)); delete o.musclePriority; delete o.priorityPlan; o.pref.mus={quads:2,biceps:1,abs:1,calves:-1}; const s=sanitize(o); return {many:f({musclePriority:{glutes:'focus',chest:'focus',lats:'focus',abs:'x',nope:'focus'}}),old:[s.musclePriority,s.priorityPlan.blk],over:f({priorityPlan:{blk:'2026-11-01',time:'add'}})}; })()")
    ok(z['many'][0]=={'glutes':'focus','chest':'focus'} and z['old']==[{'quads':'focus','biceps':'focus','calves':'maintain'},'2026-11-30'] and z['over'][0]=={},f"saved data is cleaned, and the old less/more/most dials carry over {z['old'][0]}")
    E(pg,"(resetPriority(),persist(),openMus('glutes'),1)"); pg.wait_for_timeout(700); pg.click('.insd [data-act=priotry][data-v=focus]'); pg.wait_for_timeout(900); t=pg.inner_text('.insp'); ok('Keep 40 min' in t and 'Add ' in t and 'Plan impact' in t and J(pg,"S.musclePriority")=={},'picking Focus asks how to make room and shows what it does, before anything is saved'); pg.screenshot(path=_os.path.join(_T,'out','ov_focus.png'))
    pg.click('.insd [data-act=priotry][data-t=add]'); pg.wait_for_timeout(900); pg.click('.insd [data-act=prioapply]'); pg.wait_for_timeout(400); ok(J(pg,"[S.priorityPlan.time,autoTargets(wkStart(todayISO()))._addMin>0,S.musclePriority.glutes]")==['add',True,'focus'],'a few more minutes instead'); pg.click('.insd [data-act=priotry][data-v=auto]'); pg.wait_for_timeout(700); pg.click('.insd [data-act=prioapply]'); pg.wait_for_timeout(300); ok(J(pg,"S.musclePriority")=={},'and back to Auto the same way')
    print('--- Autopilot: moving up on its own')
    E(pg,HOME); sess(pg,'2026-12-14',[['goblet_squat',3,18,25,18],['db_curl',2,11,12,12]]); a=J(pg,"({now:autopilotReceipt('2026-12-14').autoUpgrades.map(u=>u.kind+u.from),next:autopilotReceipt().autoUpgrades.filter(u=>u.kind==='move'),wk:[7,8,9,10,11].flatMap(i=>itemsFor(addD('2026-12-14',i)).map(x=>x.ex)),same:[1,2,3,4].flatMap(i=>itemsFor(addD('2026-12-14',i)).map(x=>x.ex))})")
    up=a['next'][0] if a['next'] else {}; ok(up.get('from')=='goblet_squat' and up.get('to')=='bulgarian_split_squat' and up['did']=='25 lb × 18' and up['keep']=='goblet_squat' and 'goblet_squat' not in a['wk'] and up['to'] in a['wk'] and not any(x.startswith('move') for x in a['now']),f"25 lb x 18 goblet squats: a harder squat is lined up for next week, with nothing to tap {up}")
    for nm,L in [('one set fell short',[['goblet_squat',3,13,25,15]]),('it was marked hard',[['goblet_squat',3,18,25,18,'h']]),('a heavier dumbbell is waiting',[['goblet_squat',3,18,12,18]])]:
        E(pg,HOME); sess(pg,'2026-12-14',L); ok(not J(pg,"autopilotReceipt().autoUpgrades.filter(u=>u.kind==='move')"),f'not when {nm}')
    E(pg,HOME); sess(pg,'2026-12-14',[['goblet_squat',3,18,25,18]]); E(pg,"(S.prof.age=15,persist(),1)"); t1=J(pg,"autopilotReceipt().autoUpgrades.filter(u=>u.kind==='move').length"); sess(pg,'2026-12-07',[['goblet_squat',3,18,25,18]]); E(pg,"(S.prof.age=15,persist(),1)"); t2=J(pg,"autopilotReceipt().autoUpgrades.filter(u=>u.kind==='move').length"); E(pg,"(S.prof.age=70,S.prof.seniorMode=1,S.prof.exp='new',S.prof.jog='',persist(),1)"); t3=J(pg,"autopilotReceipt().autoUpgrades.filter(u=>u.kind==='move').length"); E(pg,"(S.prof.age=30,S.prof.seniorMode=0,S.prof.exp='back',persist(),1)"); ok([t1,t2,t3]==[0,1,0],f'Teen Mode waits for two clean sessions, joint-friendly senior plans keep the moves they know {[t1,t2,t3]}')
    E(pg,HOME); sess(pg,'2026-12-14',[['goblet_squat',3,18,25,18]]); E(pg,"(go('today'),ui.healthTab='progress',go('progress'),1)"); pg.wait_for_timeout(300); ok('next week' in pg.inner_text('.apcard').lower() and pg.inner_text('.apcard .rcl s')=='Goblet squat' and pg.inner_text('.apcard .rcl b')=='Bulgarian split squat' and 'Keep goblet squat' in pg.inner_text('.apcard'),'a receipt on Progress: the old move struck through, the new one, and a quiet way to keep the old'); pg.locator('.apcard').screenshot(path=_os.path.join(_T,'out','ov_auto.png')); pg.click('.apcard [data-act=apkeep][data-v=goblet_squat]'); pg.wait_for_timeout(300)
    k=J(pg,"({keep:S.autoKeep.ex,n:autopilotReceipt().autoUpgrades.filter(u=>u.kind==='move').length,wk:[7,8,9,10,11].flatMap(i=>itemsFor(addD('2026-12-14',i)).map(x=>x.ex))})"); pg.reload(); pg.wait_for_timeout(400); ok('goblet_squat' in k['keep'] and k['n']==0 and 'goblet_squat' in k['wk'] and J(pg,"Object.keys(S.autoKeep.ex)")==['goblet_squat'],'turned down in one tap: the old squat stays, for good')
    # a muscle that trailed: everything done for two weeks but the calves
    w=J(pg,"""(()=>{ S.autoKeep={ex:{},mus:{}}; S.progress={}; S.gen={}; S.since='2026-11-30'; GENV++; for(const ws of ['2026-11-30','2026-12-07']){ const T=autoTargets(ws,1); trainDows().forEach((i,q)=>{ const d=addD(ws,i); S.progress[d]={d:{x:1},l:{},fin:1,v:Object.fromEntries(MAIN.map(m=>[m,T[m]/4*(m==='calves'? .75: 1)]))}; }); } GENV++; const R=autopilotReceipt('2026-12-14'), a=autoTargets('2026-12-14'), p=autoTargets('2026-12-14',1); const o={R:R.autoRebalances,a:a.calves,p:p.calves}; keepPreviousExercise('calves'); o.off=autopilotReceipt('2026-12-14').autoRebalances.length; S.autoKeep={ex:{},mus:{}}; GENV++; delete S.progress['2026-12-07']; delete S.progress['2026-12-08']; GENV++; o.missed=autopilotReceipt('2026-12-14').autoRebalances.length; return o; })()""")
    ok(len(w['R'])==1 and w['R'][0]['muscle']=='calves' and w['a']>w['p'] and w['R'][0]['add']>0 and w['off']==0 and w['missed']==0,f"calves trailed for two weeks, so they get a bit more; not if you say so, and not after missed workouts {w['R']}")
    print('--- what the app shows')
    E(pg,HOME); E(pg,"(S.prof.dietMode='simple',persist(),1)"); sess(pg,'2026-12-14',[['goblet_squat',3,10,25,12]])
    see="({tabs:[...document.querySelectorAll('.tab')].filter(t=>getComputedStyle(t).display!=='none').map(t=>t.textContent.trim()),panes:[...document.querySelectorAll('.hdt')].length,diet:!!document.querySelector('.hpane .dhero,.hpane [class*=diet]'),wk:!!document.querySelector('.hweek'),fuel:!!document.querySelector('.fuelst'),start:!!document.querySelector('#main [data-act=start]')})"
    R={}
    for f in ['both','workout','diet','lifting_light_fuel']:
        E(pg,f"(setAppFocus('{f}'),ui.date='2026-12-17',persist(),go('today'),1)"); pg.wait_for_timeout(300); R[f]=J(pg,see); pg.screenshot(path=_os.path.join(_T,'out',f'ov_app_{f}.png')); h=''
        for tb in ['body','progress','fuel']: E(pg,f"(ui.healthTab='{tb}',go('progress'),1)"); pg.wait_for_timeout(300); h+='|'+pg.inner_text('#main'); m=J(pg,"!!$('#main [data-act=dietmode]')"); R[f]['m']=R[f].get('m') or m
        R[f]['h']={'diet':'kcal a day' in h,'modes':R[f].pop('m'),'weigh':'weigh-in' in h.lower(),'lifts':'\nweekly progress' in h.lower()}
    ok(R['both']['tabs']==['Home','Train','Health','Menu'] and not R['both']['fuel'] and R['both']['panes']==2 and R['both']['start'],f"both: everything {R['both']}"); ok(R['workout']['panes']==0 and not R['workout']['diet'] and R['workout']['wk'] and R['workout']['h']=={'diet':False,'modes':False,'weigh':True,'lifts':True},f"training only: no food cards {R['workout']}")
    ok(R['diet']['tabs']==['Home','Health','Menu'] and not R['diet']['start'] and not R['diet']['wk'] and R['diet']['h']['diet'] and not R['diet']['h']['lifts'],f"food only: no Train tab, no workout cards {R['diet']}"); ok(R['lifting_light_fuel']['fuel'] and R['lifting_light_fuel']['panes']==0 and R['lifting_light_fuel']['start'] and R['lifting_light_fuel']['h']['diet'] and not R['lifting_light_fuel']['h']['modes'],f"lifting, light on food: one line of food {R['lifting_light_fuel']}")
    pg.reload(); pg.wait_for_timeout(400); ok(J(pg,"[S.appFocus,sanitize(Object.assign({},S,{appFocus:'x'})).appFocus]")==['lifting_light_fuel','both'],'remembered, and anything unknown means both'); ok(not errs,f'no errors {errs[:2]}'); ctx.close()

# a piece's setup sheet on the Equipment page: open it, tap a weight, close it with Done
def sheet(pg,k):
    if not pg.query_selector(f'#main [data-act=gear][data-v={k}]'): pg.click(f"#main [data-act=eqcat][data-v={J(pg,f'GEAR.{k}.c')}]"); pg.wait_for_timeout(250)
    pg.click(f'#main [data-act=gear][data-v={k}]'); pg.wait_for_timeout(350)
def wt(pg,w): pg.click(f'#sheet [data-act=gswt][data-v="{w}"]'); pg.wait_for_timeout(200)
def done(pg): pg.click('#sheet .impact .btn'); pg.wait_for_timeout(400)
def gear(b):
    print('--- one gear idea, for this person')
    ctx,pg,errs=new(b); E(pg,HOME)
    FULL="{bench:1,bands:1,pullup:1,kettlebell:1,step:1,dip_bar:1,rings:1,parallettes:1,sliders:1,rope:1,ropes:1,ez_bar:1,barbell:1,rack:1,landmine:1,bike:1}"
    def tip(prof,has,db,icon='home',more='{}'): return J(pg,f"getGearSuggestion(Object.assign({{}},S.prof,{prof}),{{}},cleanGearSet('tt01x',Object.assign({{name:'T',icon:'{icon}',has:{has},db:{db}}},{more})))")
    ev=J(pg,"""(()=>{ const bad=[], P=Object.keys(GEARI), costly=k=>COSTLY(GEARI[k].t), prof=[{pfocus:'strength'},{pfocus:'strength',exp:'reg'},{pfocus:'health'},{pfocus:'stamina'},{pfocus:'sports',sports:{golf:{s:'in',days:[5]}}},{pfocus:'strength',limits:['knee']},{pfocus:'stamina',limits:['back']},{pfocus:'health',age:70,seniorMode:1},{adapt:'seated'},{age:15,exp:'new'}]; let n=0, seen={}; const rnd=(s=>()=>(s=(s*16807)%2147483647)/2147483647)(7);
      for(const pf of prof) for(let q=0;q<26;q++){ const has={}; for(const k of P) if(rnd()<(q<13?.35:.8)) has[k]=1; const g=cleanGearSet('tt01x',{name:'T',icon:'home',has,db:has.db?[5,10,15,20,25,30]:[]}), pr=Object.assign({},S.prof,pf), T=getGearSuggestion(pr,{},g); if(!T) continue; n++; seen[T.item]=1; const basics=(g.has.db||g.has.kettlebell||g.has.barbell)&&g.has.bands&&g.has.bench&&g.has.pullup, w=JSON.stringify([pf,T.item]);
        if(T.item==='barre'&&pf.pfocus!=='health') bad.push('barre '+w); if(T.costly&&!basics&&!pf.adapt&&!pf.limits&&pf.pfocus==='strength') bad.push('costly before the basics '+w); if(T.costly&&!(/big purchase/.test(T.text)&&T.price&&T.footprint)) bad.push('cost not said '+w); if(T.item==='rope'&&(pf.limits||pf.seniorMode)) bad.push('high impact '+w); if(has[T.item]) bad.push('already have '+w); if(['barbell','rack'].includes(T.item)&&pf.exp==='new') bad.push('too soon '+w);
        withState(Object.assign({},S,{prof:pr}),()=>{ const lim=limSet(todayISO()); if(T.moves.some(m=>lim.has(m))) bad.push('a move they skip '+w); }); if(/undefined|NaN/.test(T.title+T.text)) bad.push('text '+w); }
      return {bad:bad.slice(0,5),n,seen:Object.keys(seen)}; })()""")
    ok(not ev['bad'] and ev['n']>150 and len(ev['seen'])>8,f"260 people and places: never barre gear for a muscle builder, nothing costly before the basics, nothing high impact on sore joints, costs said plainly {ev['bad']} {ev['seen']}")
    a=tip("{pfocus:'strength'}","{bands:1,pullup:1}","[10,15,20]"); ok(a['item']=='bench' and a['tier']=='moderate' and not a['costly'],f"a basic that's missing comes first {a['title']!r} {a['text']!r}")
    a=tip("{pfocus:'strength'}",FULL,"[5,10,15,20,25,30,35,40]"); ok(a['tier']=='commercial' and a['costly'] and a['price']=='$600 or more' and 'feet' in a['footprint'] and 'big purchase' in a['text'] and 'no rush' in a['text'],f"a full home gym: the big piece says what it costs and takes up {a['title']!r} {a['price']!r} {a['footprint']!r}")
    ok(tip("{}","{bench:1,cable:1}","[5,10]",'gym') is None and tip("{}","{bench:1,cable:1}","[5,10]",'gym',"{own:1}") is not None,"no shopping list for someone else's gym, unless you say you choose its gear"); ok(tip("{showGearTips:0}","{bench:1}","[8,12,25]") is None,'and none at all with gear ideas off')
    a=tip("{}","{bench:1}","[12,20]"); c=tip("{}","{bench:1}","[10,15,20,25]"); ok(a['kind']=='gap' and a['item']=='db:15' and '15' in a['text'] and c['kind']!='gap',f"12 straight to 20: a middle weight {a['text']!r}")
    print('--- outgrown, and said like good news')
    E(pg,HOME); T="(()=>{ const T=getGearSuggestion(); return T? [T.kind,T.item,T.title,T.text]: null; })()"; E(pg,"(S.gear.sets[S.gear.def].db=[10,15,20,25],persist(),1)")
    sess(pg,'2026-12-14',[['goblet_squat',3,14,25,12],['db_bench_press',3,13,25,12]]); one=J(pg,T); sess(pg,'2026-12-01',[['goblet_squat',3,13,25,12],['db_bench_press',3,12,25,12]]); two=J(pg,T)
    ok((not one or one[0]!='ceiling') and two[0]=='ceiling' and two[1]=='db:30' and two[2]=="You've outgrown your 25 lb dumbbells!" and not any(w in two[3].lower() for w in ('problem','too light','limit','lack')),f"one good day isn't enough, two weeks is {one and one[0]} then {two}")
    E(pg,"(snoozeGear('db:30'),persist(),1)"); pg.reload(); pg.wait_for_timeout(500); z=J(pg,T); ok(z[1]!='db:30','not now: put away, and the next idea takes its place'); far=J(pg,"(()=>{ S.gearSnooze['db:30']='2026-10-10'; const s=sanitize(JSON.parse(JSON.stringify(S))); return [snoozed('db:30'),'db:30' in s.gearSnooze]; })()"); ok(far==[False,False],'for 60 days')
    E(pg,"(S.gearSnooze={},ui.loSel=S.gear.def,go('loadouts'),1)"); pg.wait_for_timeout(400); n=len(pg.query_selector_all('.gtip .gtc')) if '$' in pg.inner_text('.gtip .gtc') else 0; pg.locator('.gtip').screenshot(path=_os.path.join(_T,'out','ov_tip.png')); pg.click('.gtip [data-act=gearnot]'); pg.wait_for_timeout(300); ok(n==1 and J(pg,"Object.keys(S.gearSnooze)")==['db:30'],'one card on the Equipment page')
    print('--- breaking in something new')
    E(pg,HOME); E(pg,"(()=>{ S.gear.sets.fresh1=cleanGearSet('fresh1',{name:'New',icon:'custom',has:{}}); go('loadouts'); ui.loSel='fresh1'; render(); return 1; })()"); pg.wait_for_timeout(300); sheet(pg,'bench'); done(pg); ok(J(pg,"S.pendingNewGear")=={} and J(pg,"hasEq(S.gear.sets.fresh1,'bench')"),'setting up a place is not new gear')
    sess(pg,'2026-12-14',[['db_curl',3,16,12,12],['goblet_squat',3,10,25,12]]); E(pg,"(go('today'),go('loadouts'),ui.loSel=S.gear.def,render(),1)"); pg.wait_for_timeout(300); sheet(pg,'db'); wt(pg,15); done(pg); t=pg.inner_text('#toast'); pg.screenshot(path=_os.path.join(_T,'out','ov_receipt.png'))
    ok('15 lb dumbbells added' in t and 'gentler step from 12 to 25' in t and J(pg,"newGear(S.gear.def)")==[{'k':'db','w':15}],f"a receipt right away {t!r}"); sheet(pg,'db'); wt(pg,15); o1=J(pg,"newGear(S.gear.def)"); wt(pg,15); o2=J(pg,"S.pendingNewGear"); wt(pg,15); done(pg); ok(o1==[{'k':'db','w':15,'one':1}] and o2=={},'taken off again, it is forgotten')
    sheet(pg,'barbell'); done(pg); t=pg.inner_text('#toast'); ok('Barbell added' in t and 'new exercises, like' in t,f"a bigger piece says what it opens {t!r}")
    pg.reload(); pg.wait_for_timeout(500); q=J(pg,"({p:newGear(S.gear.def),days:[1,2,5,6,7].map(i=>addD(todayISO(),i)).map(d=>({d,b:(breakIn(d)||{}).text||'',ex:itemsFor(d).filter(x=>(NEED[x.ex]||{}).load==='bb').length}))})"); ok(len(q['p'])==2 and any(x['b'] for x in q['days']) and any(x['ex'] for x in q['days']),f"kept after a reload, and the plan starts using it {q['days']}")
    d=next(x['d'] for x in q['days'] if x['b']); pg.clock.set_system_time(datetime.datetime.fromisoformat(d+'T09:00:00')); pg.reload(); pg.wait_for_timeout(500); E(pg,"(ui.date=todayISO(),go('today'),1)"); pg.wait_for_timeout(300); line=pg.inner_text('.ngl span').rstrip('.'); once=pg.inner_text('#main').count('Breaking in'); nb=pg.query_selector_all('.mvr .ngb'); why=J(pg,"planOf(todayISO()).L.why"); pg.locator('.ngl').scroll_into_view_if_needed(); pg.screenshot(path=_os.path.join(_T,'out','ov_break.png'))
    ok(line.startswith('Breaking in your new ') and line.endswith(' today') and once==1 and len(nb)==1 and line+'.' in why,f"the next workout that uses it says so once {line!r}, with one New gear badge")
    pg.click('#main [data-act=start]'); pg.wait_for_timeout(1300); ok('Breaking in' in pg.inner_text('#toast'),'and once more as it starts'); pg.wait_for_timeout(3200); fid=J(pg,"breakIn(todayISO()).first"); E(pg,f"(ui.active={json.dumps(fid)},render(),1)"); pg.wait_for_timeout(500); ok(bool(pg.query_selector('#ses .xsub .ngb')),'the badge is on that move in the workout too'); pg.screenshot(path=_os.path.join(_T,'out','ov_badge.png'))
    used=J(pg,"breakIn(todayISO()).items"); log(pg,d); E(pg,"(delete S.progress[todayISO()].fin,persist(),ui.active='fin',render(),1)"); pg.wait_for_timeout(300); pg.click('#ses [data-act=finish]'); pg.wait_for_timeout(1200); left=J(pg,"newGear(S.gear.def)"); ok(all(u not in left for u in used) and not J(pg,"breakIn(todayISO())"),f"finished: what it used isn't new any more {used} left {left}"); pg.reload(); pg.wait_for_timeout(500); ok(J(pg,"newGear(S.gear.def)")==left and J(pg,"!!S.gear.sets[S.gear.def].newAt.barbell"),'and stays that way'); ok(not errs,f'no errors {errs[:2]}'); ctx.close()

def looks(b):
    print('--- milestones, from the log')
    ctx,pg,errs=new(b); E(pg,HOME)
    H="""(()=>{ const H={}, at=(d,L,o)=>H[d]=Object.assign({d:{},l:Object.fromEntries(L.map(([e,n,r,w,s],i)=>['x0000'+i,Array.from({length:n},()=>s? {e,s}: {e,r,w})])),fin:1},o||{});
      // six workouts over four weeks in a row, then a gap, then one more
      at('2026-09-07',[['goblet_squat',3,10,20],['db_bench_press',3,10,20]]); at('2026-09-10',[['goblet_squat',3,10,20],['bike_ride',1,0,0,1200],['childs_pose',1,0,0,60]]); at('2026-09-15',[['goblet_squat',3,11,20]]); at('2026-09-22',[['goblet_squat',3,10,25],['db_bench_press',3,10,25]]); at('2026-09-29',[['goblet_squat',3,9,25]]); at('2026-10-01',[['goblet_squat',1,12,25]]); at('2026-11-02',[['db_bench_press',3,8,25]]); at('2026-11-04',[['goblet_squat',1,5,10]],{fin:0}); return H; })()"""
    r=J(pg,f"(()=>{{ const H={H}, a=computeMilestoneUnlocks(H,S.prof), t=JSON.stringify(H), b=computeMilestoneUnlocks(JSON.parse(t),S.prof); return {{st:a.stats,e:a.earned,n:a.next.id,same:JSON.stringify(a)===JSON.stringify(b)&&t===JSON.stringify(H),u:a.unlocks.map(x=>[x.id,x.have,x.need,x.pct,x.got,x.opens.kind,x.opens.value,x.opens.name])}}; }})()"); st=r['st']
    lbs=(3*10*20+3*10*20*2)+(3*10*20)+(3*11*20)+(3*10*25+3*10*25*2)+(3*9*25)+(12*25)+(3*8*25*2)+(5*10)
    ok(st['workouts']==7 and st['sets']==3+3+3+3+3+3+3+1+3+1 and st['lbs']==lbs and st['cardio']==20 and st['cools']==1 and st['weeks']==5 and st['run']==4,f"counted by hand: 7 workouts, 26 sets, {lbs} lb, 20 minutes of cardio, 4 weeks in a row {st}")
    ok(st['prs']==4 and r['e']==['block1'] and r['same'],f"4 times past an earlier best, the first 4-week block earned, and the same log always gives the same answer {r['e']}")
    vals=[u[6] for u in r['u']]; L=J(pg,"({L:LOOKS,N:Object.keys(LOOK_NEEDS),D:LOOK_DEF})"); allv=[v for k in L['L'] for v in L['L'][k]]
    ok(sorted(vals)==sorted(L['N']) and len(set(vals))==14 and all(u[5] and u[7] and 0<=u[3]<=100 and u[1]<=u[2] for u in r['u']) and set(L['L']['theme'])=={'synth-pulse','kinetic-carbon','warm-forge','daylight','ultraviolet','arctic-glass','solar-flare','emerald-volt'} and set(L['L']['pattern'])=={'smooth','matte','tactical-grid','carbon-weave','topo-contours','aurora-drift'} and set(L['L']['finish'])=={'satin','frosted-rim','prism-shimmer','brushed-gold'} and set(L['L']['ambient'])=={'lush','subtle','off'} and set(L['L']['heatPalette'])=={'classic-ember','glacier-pulse','plasma-violet','emerald-surge','solar-gold'},'each of the 14 looks that open later has exactly one milestone')
    ok(L['D']=={'theme':'synth-pulse','heatPalette':'classic-ember','ambient':'lush','pattern':'smooth','finish':'satin'} and not any(L['D'][k] in L['N'] for k in L['D']),'the defaults are open to everyone'); e=J(pg,"(()=>{ const a=computeMilestoneUnlocks({},{}); return [a.earned,a.unlocks.every(x=>x.have===0&&!x.got)]; })()"); ok(e==[[],True],'nothing logged, nothing earned, and no error')
    bw=J(pg,"(()=>{ const H={}; for(let i=0;i<30;i++) H[addD('2026-08-01',i*2)]={fin:1,d:{},l:{x00001:[1,2,3,4,5].map(()=>({e:'push_up',r:35,w:0}))}}; const u=computeMilestoneUnlocks(H,S.prof).unlocks.find(x=>x.id==='lb100k'); return [u.name,u.have,u.got]; })()"); ok(bw==['5,000 reps',5000,True],f"no weights at home: that one counts reps instead {bw}")
    print('--- someone who already trained, opening this for the first time')
    E(pg,f"(()=>{{ const H={H}; S.since='2026-09-01'; Object.assign(S.progress,H); for(let i=0;i<26;i++) S.progress[addD('2026-11-10',i)]={{fin:1,d:{{}},l:{{x00001:Array.from({{length:8}},()=>({{e:'goblet_squat',r:10,w:25}}))}}}}; delete S.appearance; GENV++; persist(); return 1; }})()"); pg.reload(); pg.wait_for_timeout(600)
    a=J(pg,"S.appearance"); ok(set(a['earned'])>={'block1','w25'} and 'w100' not in a['earned'] and a['theme']=='synth-pulse',f"earned the moment it opens {list(a['earned'])}"); raw=pg.evaluate("JSON.parse(localStorage['ethan-workout-v1']).appearance"); ok(raw==a,'and saved')
    c=J(pg,"[chooseLook('theme','ultraviolet'),chooseLook('finish','brushed-gold'),chooseLook('theme','nope'),chooseLook('ambient','off'),chooseLook('pattern','matte'),look(),(persist(),1)]"); ok(c[:5]==[True,False,False,True,True] and c[5]=={'theme':'ultraviolet','heatPalette':'classic-ember','ambient':'off','pattern':'matte','finish':'satin'},f"open looks can be picked, others can't yet {c[5]}")
    pg.reload(); pg.wait_for_timeout(500); at=pg.evaluate("Object.assign({},document.documentElement.dataset)"); ok(all(at.get('heat' if k=='heatPalette' else k)==v for k,v in c[5].items()) and J(pg,"look()")==c[5],f"kept after a reload, and on the page for the stylesheet {at}")
    z=J(pg,"(()=>{ const f=A=>{ const o=JSON.parse(JSON.stringify(S)); o.appearance=A; return sanitize(o).appearance; }; S.progress={}; GENV++; const keep=look().theme; S.appearance.finish='brushed-gold'; const lk=look().finish, sv=sanitize(JSON.parse(JSON.stringify(S))).appearance.finish; return {bad:f({theme:'x',ambient:3,pattern:'toString',finish:null,earned:{zz:'2026-01-01',w25:'soon',w50:'2026-10-10'}}),none:f(undefined),arr:f([1]),keep,lk,sv}; })()")
    ok(z['bad']=={'theme':'synth-pulse','heatPalette':'classic-ember','ambient':'lush','pattern':'smooth','finish':'satin','earned':{'w50':'2026-10-10'}} and z['none']['earned']=={} and z['arr']['theme']=='synth-pulse','anything that makes no sense goes back to the default'); ok(z['keep']=='ultraviolet' and z['lk']=='satin' and z['sv']=='brushed-gold','earned stays earned when old workouts leave the log; a look that is not open shows the default')
    print('--- the figure wears the finish')
    f=J(pg,"(()=>{ const a=Object.assign({},FB.look); S.appearance.finish='brushed-gold'; S.appearance.earned.w100='2026-12-01'; applyLook(); const b=Object.assign({},FB.look); S.appearance.finish='satin'; applyLook(); const c=Object.assign({},FB.look); return {a,b,c}; })()"); ok(f['a']['rim']==f['c']['rim'] and f['a']['cloth']==f['c']['cloth'] and not f['c'].get('accent') and f['b']['rim']!=f['a']['rim'] and f['b']['cloth']!=f['a']['cloth'] and f['b']['base']==f['a']['base'],f"gold edges and shorts, the same skin, and back again {f['b']}")
    # finishing a workout can earn one
    E(pg,HOME); E(pg,"(()=>{ S.appearance.earned={}; for(let i=0;i<24;i++) S.progress[addD('2026-10-01',i)]={fin:1,d:{},l:{x00001:[{e:'goblet_squat',r:10,w:25}]}}; S.dayx[todayISO()]={type:'full'}; GENV++; persist(); return 1; })()"); log(pg,'2026-12-16'); E(pg,"(delete S.progress[todayISO()].fin,persist(),ui.date=todayISO(),ui.live=ui.date,ui.ovr=null,ui.active='fin',go('today'),1)"); pg.wait_for_timeout(500); b4=J(pg,"!!S.appearance.earned.w25"); pg.click('#ses [data-act=finish]'); pg.wait_for_timeout(900); ok(not b4 and J(pg,"S.appearance.earned.w25")=='2026-12-16','the 25th workout earns its look as it finishes'); ok(not errs,f'no errors {errs[:2]}'); ctx.close()

RUN={'bugs':bugs,'modes':modes,'burn':burn,'plan':plan,'gear':gear,'looks':looks}
if __name__=='__main__':
    with sync_playwright() as p:
        b,_c,_p,_e=page(p,w=390,h=844,dpr=1); _c.close()
        for k in parts:
            if k in RUN: RUN[k](b)
        b.close()
    print('BAD',bad)
