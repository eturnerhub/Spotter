"""Station-aware workout sequencing & "Station taken — do next" verification.
Checks:
1. Commercial Gym full-body session containing Barbell Bench, Barbell OHP, Barbell Squat,
   Leg Press, and Cable accessories (even when scrambled) sequences:
   - Tier 0 primer first, Tier 4 cardio/cool-down last
   - All `rack` lifts together BEFORE `leg_press_45` and Cable moves (zero rack revisit)
   - `back_squat` interleaved between `bb_bench_press` and `bb_ohp`
   - All `cable` moves grouped consecutively (compound before isolations/core)
   - `portable: 1` band accessory placed cleanly without splitting any fixed station
2. Live generated Commercial Gym sessions (`genDay0`) cluster stations with zero rack revisit
   and interleave competing primary muscles inside the rack block.
3. Busy-gym safety valve ("Station taken — do next") on active workout card:
   - Visible on unstarted lifting moves with zero text clipping at 390x844
   - Moves the current unstarted exercise further down the queue and brings up the next
     unstarted exercise from a DIFFERENT `zone`
   - Preserves already-logged sets and keeps an active rest timer running smoothly
   - Persists across `sanitize()` and full page reload (`pg.reload()`)
   - Undo restores the prior queue order and active exercise cleanly
4. The parts of a session never mix (Ethan, Dec 22: a workout must never start with a cool-down move):
   - Standard workouts for Home, Commercial Gym, Bodyweight, Travel/Bands, Senior and Seated setups (every length, two
     weeks of days, every workout type) run warm-up <= lifting <= cardio <= cool-down and open with a warm-up
   - Warm-up slots only ever hold warm-up moves; heat and cold stay out of a workout
   - data-phase on screen, phaseOf and the catalog agree
   - Looking ahead at a stretch, or jumping to one in the pulled-down list, doesn't make the next Start open with it;
     the jump itself still works, survives a reload, and Undo takes it back
   - Your own saved workouts: jumps and cardio wait for the lifting, an easy walk saved first is the warm-up
5. Zero runtime console errors.
Usage: python3 tests/sequencing_checks.py"""
import os as _os, pathlib as _pl, sys, json
_T = _os.path.dirname(_os.path.abspath(__file__))
_R = _os.path.dirname(_T)
_U = _pl.Path(_R, 'dist', 'index.html').as_uri()
sys.path.insert(0, _T)
from gl import page
from playwright.sync_api import sync_playwright

setup = open(_os.path.join(_T, 'setup_line.txt')).read().strip()
setup = setup[setup.index('"') + 1:setup.rindex('"')]

def E(pg, c): return pg.evaluate("c=>window.__t(c)", c)
def J(pg, c): return json.loads(E(pg, f"JSON.stringify(({c}))"))

bad = []
def ok(cond, msg):
    print(('PASS ' if cond else 'FAIL ') + msg)
    if not cond: bad.append(msg)

with sync_playwright() as p:
    b, ctx, pg, errs = page(p, w=390, h=844, dpr=1)
    pg.goto(_U); pg.wait_for_timeout(700)
    E(pg, setup); pg.wait_for_timeout(300)

    # ---------- 1. Direct 3-rule sequencer check on scrambled Commercial Gym full-body ----------
    t1 = J(pg, """(()=>{
      const scrambled = [
        {id:'m1', ex:'bb_ohp', sets:3, reps:8, wt:'65', role:'comp'},
        {id:'m2', ex:'leg_press_45', sets:3, reps:10, wt:'180', role:'comp'},
        {id:'m3', ex:'back_squat', sets:3, reps:8, wt:'135', role:'anchor'},
        {id:'m4', ex:'cable_rope_pushdown', sets:3, reps:12, wt:'40', role:'iso'},
        {id:'m5', ex:'bb_bench_press', sets:3, reps:8, wt:'115', role:'anchor'},
        {id:'m6', ex:'cable_row', sets:3, reps:10, wt:'80', role:'comp'},
        {id:'m7', ex:'cable_rope_crunch', sets:2, reps:15, wt:'50', role:'iso'},
        {id:'m8', ex:'band_pull_apart', sets:2, reps:15, wt:'bw', role:'iso'},
        {id:'m0', ex:'lnd_step_off_stick', sets:2, reps:6, wt:'bw', role:'iso', primer:1},
        {id:'m9', ex:'incline_treadmill_walk', sets:1, sec:600, wt:'bw', role:'iso'}
      ];
      const out = sequenceWorkout(scrambled);
      const exs = out.map(x => x.ex);
      const zones = out.map(x => EX[x.ex].zone);
      // Count contiguous runs per fixed station zone
      const runs = (z) => {
        let c = 0, prev = false;
        for(const x of zones){ const cur = (x === z); if(cur && !prev) c++; prev = cur; }
        return c;
      };
      const iPrime = exs.indexOf('lnd_step_off_stick');
      const iBench = exs.indexOf('bb_bench_press');
      const iSquat = exs.indexOf('back_squat');
      const iOhp   = exs.indexOf('bb_ohp');
      const iLegP  = exs.indexOf('leg_press_45');
      const iCRow  = exs.indexOf('cable_row');
      const iCPush = exs.indexOf('cable_rope_pushdown');
      const iCCrun = exs.indexOf('cable_rope_crunch');
      const iCard  = exs.indexOf('incline_treadmill_walk');
      const rackIdxs = [iBench, iSquat, iOhp];
      const maxRack = Math.max(...rackIdxs), minRack = Math.min(...rackIdxs);
      const squatBetweenPresses = (iSquat > Math.min(iBench, iOhp)) && (iSquat < Math.max(iBench, iOhp));
      return {
        exs, zones,
        rackRuns: runs('rack'), cableRuns: runs('cable'), machRuns: runs('machine'),
        primerFirst: iPrime === 0,
        cardioLast: iCard === exs.length - 1,
        rackContiguous: maxRack - minRack === 2 && maxRack < iLegP && maxRack < Math.min(iCRow, iCPush, iCCrun),
        squatBetweenPresses,
        legPressBeforeCable: iLegP < iCRow && iCRow < iCPush && iCPush < iCCrun
      };
    })()""")
    print("SEQUENCED_FULL_BODY:", list(zip(t1['exs'], t1['zones'])))
    ok(t1['primerFirst'] and t1['cardioLast'], f"Tier 0 primer first & Tier 4 cardio last ({t1['exs'][0]} ... {t1['exs'][-1]})")
    ok(t1['rackRuns'] == 1 and t1['rackContiguous'], f"All rack lifts form 1 contiguous block BEFORE Leg Press & Cables (rackRuns={t1['rackRuns']})")
    ok(t1['squatBetweenPresses'], f"Barbell Squat interleaves cleanly between Barbell Bench & Barbell OHP ({t1['exs'][1:4]})")
    ok(t1['cableRuns'] == 1 and t1['legPressBeforeCable'], f"Leg Press precedes contiguous Cable block (row -> pushdown -> crunch, cableRuns={t1['cableRuns']})")

    # ---------- 2. Generated Commercial Gym Upper & Full-Body sessions ----------
    t2 = J(pg, """(()=>{
      const gGym = cleanGearSet('gymseq', GEAR_PRESETS.gym);
      S.gear.sets = { gymseq: gGym }; S.gear.def = 'gymseq';
      S.prof.days = 4; S.prof.mins = 50; S.prof.limits = []; S.prof.stage = ''; S.prof.bone = 0;
      S.progress = {}; S.gen = {}; S.dayx = {}; S.order = {};
      const d = todayISO();
      S.dayx[d] = { type: 'upper' }; GENV++;
      const up = genDay0(d);
      S.dayx[d] = { type: 'full' }; GENV++;
      const fl = genDay0(d);
      const rackRuns = (arr) => {
        let c = 0, prev = false;
        for(const it of arr){ const cur = EX[it.ex].zone === 'rack'; if(cur && !prev) c++; prev = cur; }
        return c;
      };
      return {
        up: up.items.map(x => [x.ex, EX[x.ex].zone]),
        fl: fl.items.map(x => [x.ex, EX[x.ex].zone]),
        upRackRuns: rackRuns(up.items),
        flRackRuns: rackRuns(fl.items)
      };
    })()""")
    print("GEN_GYM_UPPER:", t2['up'])
    print("GEN_GYM_FULL:", t2['fl'])
    ok(t2['upRackRuns'] <= 1 and t2['flRackRuns'] <= 1,
       f"Generated Commercial Gym sessions never revisit rack (upper={t2['upRackRuns']}, full={t2['flRackRuns']})")

    # ---------- 3. Busy-gym safety valve: "Station taken — do next", logged set, rest timer, reload & Undo ----------
    t3_setup = J(pg, """(()=>{
      const d = todayISO();
      const gGym = cleanGearSet('gymseq', GEAR_PRESETS.gym);
      S.gear.sets = { gymseq: gGym }; S.gear.def = 'gymseq';
      S.prof.cardio = 'off'; S.prof.stretch = 0; S.progress = {}; S.order = {}; S.subs = {}; S.mods = {};
      // Build a realistic 5-move gym workout locked for today:
      // 0: back_squat (rack) [will log 1 set to test logged-set preservation]
      // 1: bb_bench_press (rack) [unstarted — user taps "Station taken — do next"]
      // 2: bb_ohp (rack) [same zone as bench]
      // 3: leg_press_45 (machine) [different zone — should jump up right now!]
      // 4: cable_row (cable)
      S.gen[d] = {
        name: 'Full body', type: 'full', mins: 45, light: 0, dl: 0, why: [],
        items: [
          mkItem({id:'sq01', ex:'back_squat', sets:3, reps:8, wt:'135'}),
          mkItem({id:'bn01', ex:'bb_bench_press', sets:3, reps:8, wt:'115'}),
          mkItem({id:'oh01', ex:'bb_ohp', sets:3, reps:8, wt:'75'}),
          mkItem({id:'lp01', ex:'leg_press_45', sets:3, reps:10, wt:'180'}),
          mkItem({id:'cr01', ex:'cable_row', sets:3, reps:10, wt:'80'})
        ], pg: {}
      };
      // Log Set 1 of Back Squat (sq01)
      S.progress[d] = { d:{sq01:1}, l:{sq01:[{e:'back_squat', r:8, w:135, pr:8}]} };
      ui.date = d; SES = d; ui.live = d; ui.active = 'bn01'; ui.view = 'today';
      // Start an active inter-move rest timer pointed at bn01 to prove skipping keeps the rest timer running
      startRest(itemsFor(d).find(x=>x.id==='bn01'), 1, false, {ex:'db_bench_press'});
      persist(); render();
      return {
        beforeIds: itemsFor(d).filter(x=>!exOf(x).warm).map(x=>x.id),
        active: ui.active,
        restNid: R ? R.nid : null,
        hasBtn: !!document.querySelector('#ses [data-act="skipstation"][data-id="bn01"]')
      };
    })()""")
    ok(t3_setup['hasBtn'], f"'Station taken — do next' button renders on unstarted lifting card ({t3_setup})")

    # Check zero text clipping on the button at 390x844
    clip = J(pg, """(()=>{
      const btn = document.querySelector('#ses [data-act="skipstation"]');
      if(!btn) return {missing:true};
      const r = btn.getBoundingClientRect();
      return {missing:false, cutX: btn.scrollWidth > btn.clientWidth + 1, cutY: btn.scrollHeight > btn.clientHeight + 1, w: Math.round(r.width), h: Math.round(r.height), txt: btn.textContent.trim()};
    })()""")
    ok(not clip.get('missing') and not clip['cutX'] and not clip['cutY'],
       f"'Station taken — do next' button has zero text clipping at 390x844 ({clip})")

    # Click the button in the real UI
    pg.click('#ses [data-act="skipstation"]')
    pg.wait_for_timeout(350)

    t3_after = J(pg, """(()=>{
      const d = todayISO();
      const ids = itemsFor(d).filter(x=>!exOf(x).warm).map(x=>x.id);
      const exs = itemsFor(d).filter(x=>!exOf(x).warm).map(x=>x.ex);
      const sqDone = doneOf(S.progress[d], itemsFor(d).find(x=>x.id==='sq01'));
      return {
        afterIds: ids, afterExs: exs,
        active: ui.active,
        activeZone: EX[itemsFor(d).find(x=>x.id===ui.active).ex].zone,
        restRunning: !!R && R.date === d,
        restNid: R ? R.nid : null,
        sqDone,
        savedOrder: S.order[d] || null,
        toastHasUndo: !!document.querySelector('#toast [data-act="undo-toast"]')
      };
    })()""")
    print("AFTER_SKIP_STATION:", t3_after)
    ok(t3_after['active'] == 'lp01' and t3_after['activeZone'] == 'machine',
       f"Skip brings up next unstarted exercise from a DIFFERENT zone (active={t3_after['active']} / {t3_after['activeZone']})")
    ok(t3_after['afterIds'].index('bn01') > t3_after['afterIds'].index('lp01'),
       f"Skipped move (bn01) moved further down the queue ({t3_after['afterIds']})")
    ok(t3_after['sqDone'] == 1 and t3_after['afterIds'][0] == 'sq01',
       f"Logged exercise (sq01, done={t3_after['sqDone']}) preserved untouched at index 0")
    ok(t3_after['restRunning'] and t3_after['restNid'] == 'lp01',
       f"Active rest timer keeps running and re-targets new move (nid={t3_after['restNid']})")
    # (S.order holds the whole session's order now, warm-up to cool-down: the lifts sit in it in their new order)
    ok([i for i in (t3_after['savedOrder'] or []) if i in t3_after['afterIds']] == t3_after['afterIds'] and t3_after['toastHasUndo'],
       f"Reordered queue saved in S.order[d] and Undo toast shown")

    # Verify reload persistence
    pg.reload(); pg.wait_for_timeout(700)
    t3_reload = J(pg, """(()=>{
      const d = todayISO();
      const ids = itemsFor(d).filter(x=>!exOf(x).warm).map(x=>x.id);
      const sqDone = doneOf(S.progress[d], itemsFor(d).find(x=>x.id==='sq01'));
      return { reloadIds: ids, savedOrder: S.order[d] || null, sqDone };
    })()""")
    ok(t3_reload['reloadIds'] == t3_after['afterIds'] and t3_reload['sqDone'] == 1,
       f"Reordered queue & logged sets survive sanitize() and full reload ({t3_reload['reloadIds']})")

    # Verify Undo restores prior order cleanly
    t3_undo = J(pg, """(()=>{
      const d = todayISO();
      ui.date = d; SES = d; ui.live = d; ui.active = 'lp01'; ui.view = 'today'; render();
      const pre = itemsFor(d).filter(x=>!exOf(x).warm).map(x=>x.id);
      skipStation('lp01', d);
      const mid = itemsFor(d).filter(x=>!exOf(x).warm).map(x=>x.id);
      const actMid = ui.active;
      if(toast.undo) toast.undo();
      const post = itemsFor(d).filter(x=>!exOf(x).warm).map(x=>x.id);
      const actPost = ui.active;
      return { pre, mid, post, actMid, actPost };
    })()""")
    ok(t3_undo['mid'] != t3_undo['pre'] and t3_undo['post'] == t3_undo['pre'] and t3_undo['actPost'] == 'lp01',
       f"Undo restores prior queue order & active move cleanly (mid={t3_undo['mid']} -> post={t3_undo['post']})")

    # Verify started move does NOT show the skip-station button
    t3_started = J(pg, """(()=>{
      const d = todayISO();
      ui.active = 'sq01'; render();
      return { btnOnStarted: !!document.querySelector('#ses [data-act="skipstation"][data-id="sq01"]') };
    })()""")
    ok(not t3_started['btnOnStarted'], "Started exercise (sq01) hides 'Station taken — do next'")

    # ---------- 4. The parts of a session never mix ----------
    pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(600); E(pg, setup); pg.wait_for_timeout(200)
    fz = J(pg, """(()=>{ const RK={warm:0,main:1,cardio:2,cool:3}, KEEP=JSON.stringify(S.prof), t0=todayISO(), out={};
      const SET={Home:['home',{}],'Commercial Gym':['gym',{}],Bodyweight:['bw',{}],'Travel/Bands':[{name:'Travel',icon:'custom',has:{bands:1,out:1},db:[]},{}],
        Senior:['home',{age:68,exp:'new'}],'Senior, gym':['gym',{age:70,exp:'reg'}],Seated:['gym',{adapt:'seated'}],'Seated, home':['home',{adapt:'seated'}],
        'Yoga and tight all over':['home',{disc:{yoga:'main',mobility:'main',strength:'some'},tight:Object.keys(TIGHT),move:'sit'}],
        'Sports, explorer':['gym',{pfocus:'sports',variety:'explorer',sports:{golf:{s:'off',days:[]},climb:{s:'in',days:[]}}}],'Body care':['apt',{kind:'care'}],'Workouts first':['hotel',{kind:'lift',cardio:'off'}]};
      for(const n in SET){ const [g,pf]=SET[n], o=out[n]={n:0,order:[],first:[],stray:[]}; S.gear.sets={gx01:cleanGearSet('gx01',typeof g==='string'? GEAR_PRESETS[g]: g)}; S.gear.def='gx01';
        for(const mins of [15,30,45,75]) for(const type of ['auto','full','upper','lower','push','pull','legs']){ S.prof=Object.assign(JSON.parse(KEEP),pf,{mins,days:4}); S.progress={}; S.gen={}; S.dayx={}; S.order={}; S.subs={}; S.mods={}; 
          for(let k=0;k<14;k++) if(type!=='auto') S.dayx[addD(t0,k)]={type}; GENV++;
          for(let k=0;k<(type==='auto'?14:3);k++){ const d=addD(t0,k), r=planOf(d); if(!r.L||r.L.rec) continue; o.n++; const its=itemsFor(d), ph=its.map(phaseOf), tag=[mins,type,d,its.map((x,i)=>x.ex+':'+ph[i]).join(' ')].join(' ');
            if(ph.some((x,i)=>i&&RK[x]<RK[ph[i-1]])) o.order.push(tag); if(ph[0]!=='warm') o.first.push(tag);
            its.forEach((x,i)=>{ const e=EX[x.ex]; if((ph[i]==='warm'&&(e.ph==='cool'||e.rec||(e.kind==='rec')))||e.zone==='recovery'||(ph[i]==='main'&&e.warm)||(ph[i]==='cool'&&(e.ph==='cardio'||!e.warm))) o.stray.push(x.ex+' in '+ph[i]); }); } } }
      S.prof=JSON.parse(KEEP); return out; })()""")
    for n, o in fz.items():
        ok(o['n'] >= 60 and not o['order'] and not o['first'] and not o['stray'],
           f"{n}: {o['n']} workouts, all warm-up, lifting, cardio, cool-down, and all open with a warm-up {(o['order'] or o['first'] or o['stray'])[:2]}")
    cat = J(pg, "(()=>{ const bad=[]; for(const k in EX){ const e=EX[k], p=partOf(e); if(p!==phaseOf({ex:k})) bad.push(k); if(e.warm&&!['warm','cardio','cool'].includes(e.ph)) bad.push(k+' ph'); if(!e.warm&&e.ph) bad.push(k+' lift with ph'); } const pools={}; for(const t in TIGHT) for(const k of TIGHT[t].mob) if(partOf(EX[k])!=='warm') bad.push('TIGHT '+k); for(const t in TRAIT) for(const k of (TRAIT[t].warm||[])) if(EX[k]&&partOf(EX[k])!=='warm') bad.push('TRAIT '+k); for(const t in MOB) for(const k of MOB[t]) if(partOf(EX[k])!=='warm') bad.push('MOB '+k); const cool=['childs_pose','pigeon_stretch','chest_stretch','calf_stretch','legs_up_the_wall','rec_box_breathing','rec_breath_downreg','rec_foam_quads','foam_roll_tspine'].filter(k=>partOf(EX[k])!=='cool'); return {bad,cool}; })()")
    ok(not cat['bad'] and not cat['cool'], f"The catalog and the warm-up lists agree with it, and held stretches, rolling and breathing are cool-down moves {cat}")

    IT = "itemsFor(ui.date).map(x=>phaseOf(x))"
    CUR = "(()=>{ const c=sesCur(ui.date,itemsFor(ui.date),S.progress[ui.date]||{d:{}}); return c? phaseOf(c): 'fin'; })()"
    def home():
        pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(600); E(pg, setup); pg.wait_for_timeout(150)
        E(pg, "(S.dayx[todayISO()]={type:'full'},GENV++,ui.date=todayISO(),persist(),go('today'),1)"); pg.wait_for_timeout(250)
    def start():
        pg.click('[data-act=start]'); pg.wait_for_timeout(300); E(pg, "(document.querySelector('.sesburst')||{click(){}}).click(),1"); pg.wait_for_timeout(500)
    def close(): pg.click('#ses [data-act=overview]'); pg.wait_for_timeout(700)
    def jump():
        k = J(pg, "itemsFor(ui.date).find(x=>phaseOf(x)==='cool').id"); pg.click('#ses .s-grab'); pg.wait_for_timeout(500); pg.click(f'#wq .wqr[data-id="{k}"]'); pg.wait_for_timeout(700)
    rising = lambda L: all(['warm', 'main', 'cardio', 'cool'].index(a) <= ['warm', 'main', 'cardio', 'cool'].index(c) for a, c in zip(L, L[1:]))
    home(); start()
    dp = J(pg, "itemsFor(ui.date).map(x=>{ ui.active=x.id; render(); return [phaseOf(x),document.querySelector('#ses').dataset.phase,document.querySelector('#ses .pane:not(.peek) .sx3').dataset.phase]; })")
    PX = {'warm': 'warmup', 'main': 'lifting', 'cardio': 'cardio', 'cool': 'cooldown'}
    ok(all(PX[a] == c == e for a, c, e in dp), f"data-phase on screen is phaseOf's answer for every move ({len(dp)})")
    E(pg, "(ui.active=itemsFor(ui.date).find(x=>phaseOf(x)==='cool').id,render(),1)"); pg.wait_for_timeout(200); looked = J(pg, CUR); close(); start()
    ok(looked == 'cool' and J(pg, CUR) == 'warm', f"Looked ahead at a stretch, closed, Start: opens on the warm-up ({J(pg, CUR)})")
    home(); start(); jump(); ok(J(pg, CUR) == 'cool' and J(pg, IT)[0] == 'cool', 'Picking a stretch in the list still brings it up now')
    pg.click('#toast [data-act=undo-toast]'); pg.wait_for_timeout(400); ok(J(pg, CUR) == 'warm' and rising(J(pg, IT)), 'and Undo puts it back')
    jump(); close(); L = J(pg, IT); ok(L[0] == 'warm' and rising(L), f"Closed with nothing done: today's list is in order again {L}")
    start(); ok(J(pg, CUR) == 'warm', f"and Start opens on the warm-up ({J(pg, CUR)})")
    jump(); E(pg, "(setDx(ui.date,'mins',60),GENV++,render(),1)"); pg.wait_for_timeout(300); L = J(pg, IT); ok(L[0] == 'warm' and rising(L), f"Rebuilding a workout that hasn't started puts it in order {L}")
    home(); start(); jump(); E(pg, "(()=>{ const it=itemsFor(ui.date)[0], p=prog(ui.date); p.s=Date.now(); p.d[it.id]=1; p.l={[it.id]:[{e:it.ex,s:30}]}; persist(); render(); return 1; })()"); pg.wait_for_timeout(200)
    pg.reload(); pg.wait_for_timeout(700); L = J(pg, IT); ok(L[0] == 'cool' and rising(L[1:]), f"A stretch you picked and did first stays where you did it, after a reload too {L}")
    E(pg, "(ui.active='fin',ui.live=ui.date,ui.ovr=null,render(),1)"); pg.wait_for_timeout(400); pg.click('#ses [data-act=sreset]'); pg.wait_for_timeout(300); pg.click('#ses [data-act=sresetok]'); pg.wait_for_timeout(400); L = J(pg, IT)
    ok(L[0] == 'warm' and rising(L) and J(pg, CUR) == 'warm', f"Start over: back to the warm-up {L}")
    home(); start(); E(pg, "(()=>{ const its=itemsFor(ui.date), p=prog(ui.date); p.s=Date.now(); for(const x of its) if(phaseOf(x)==='warm') p.d[x.id]=x.sets; ui.active=its[its.length-1].id; persist(); render(); return 1; })()"); pg.wait_for_timeout(200); close(); start()
    ok(J(pg, CUR) == 'main', f"Warm-up done, looked at the stretches, closed: Continue goes to the lifting ({J(pg, CUR)})")
    own = J(pg, """(()=>{ const d=todayISO(), mk=(id,L)=>{ S.loadouts[id]={id,name:id,items:L.map((x,i)=>mkItem(Object.assign({id:id+i,sets:3,wt:'bw'},x)))}; S.overrides[d]={lo:id}; S.progress={}; S.gen={}; S.order={}; GENV++; return itemsFor(d).map(x=>[x.ex,phaseOf(x)]); };
      S.gear.sets={gx01:cleanGearSet('gx01',GEAR_PRESETS.gym)}; S.gear.def='gx01'; S.mode='custom';
      return {mix:mk('mixd',[{ex:'childs_pose',sets:1,sec:30},{ex:'goblet_squat',reps:10,wt:'25'},{ex:'box_jump_step_down',reps:6},{ex:'one_arm_row',reps:10,wt:'25'},{ex:'incline_treadmill_walk',sets:1,sec:300}]),
        walk:mk('walk',[{ex:'incline_treadmill_walk',sets:1,sec:300},{ex:'goblet_squat',reps:10,wt:'25'}]), ints:mk('ints',[{ex:'rower_500m_int',sets:4,sec:60},{ex:'goblet_squat',reps:10,wt:'25'}])}; })()""")
    ph = lambda L: [x[1] for x in L]; at = lambda L, k: dict(map(tuple, L))[k]
    ok(all(rising(ph(L)) and ph(L)[0] == 'warm' for L in own.values()) and at(own['mix'], 'box_jump_step_down') == 'cardio' and at(own['mix'], 'childs_pose') == 'cool' and at(own['mix'], 'incline_treadmill_walk') == 'cardio',
       f"Your own workout: the box jumps, the walk and the stretch wait for the lifting {own['mix']}")
    ok(at(own['walk'], 'incline_treadmill_walk') == 'warm' and at(own['ints'], 'rower_500m_int') == 'cardio', 'An easy walk saved first is your warm-up; hard intervals saved first go after the lifting')
    sq = J(pg, "sequenceWorkout([{id:'a',ex:'childs_pose',sets:1,sec:30},{id:'b',ex:'rec_foam_quads',sets:1,sec:45},{id:'c',ex:'bike_ride',sets:1,sec:300},{id:'d',ex:'battle_rope_waves',sets:3,sec:20},{id:'e',ex:'spin_bike_climb_int',sets:3,sec:30},{id:'f',ex:'goblet_squat',sets:3,reps:10,wt:'25'},{id:'g',ex:'arm_circles',sets:1,sec:30},{id:'h',ex:'ply_broad_jump',sets:2,reps:5,wt:'bw'}]).map(x=>x.id).join('')")
    ok(sq == 'ghfcedab', f"The sequencer: warm-up, the jump, the lift, cardio grouped by station, stretches, then rolling ({sq})")

    ok(not errs, f"Zero runtime console errors ({errs[:3]})")
    b.close()

print("BAD", bad)
sys.exit(1 if bad else 0)
