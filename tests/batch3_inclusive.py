"""Batch 3 Inclusive Modes verification (Teen 13-17, Senior/Longevity 60+, Stage 1 Adaptive).
Checks:
1. Teen Mode (age 15):
   - Auto-activates from age 15, overrides fat-loss deficit (eat:'less') to growth-safe maintenance.
   - Blocks weight-loss body projections, weigh-in deficit nudges, and fat-loss cardio add-ons.
   - Zero teen_ok !== 1 moves; working sets stay in controlled 8-15 rep range.
   - Progression requires 2 consecutive clean sessions at top of range before bumping weight.
2. Senior / Longevity Mode (age 68):
   - Beginner 68-year-old gets senior_ok === 1 lifts, low-impact cardio, >=180s warm-up,
     and a brief nc:1 balance/stability primer (0 hypertrophy sets added).
   - Experienced 68-year-old retains capability-first progression without arbitrary downgrade.
3. Seated / Wheelchair Mode (adapt: 'seated'):
   - 100% of generated moves (warm-up, lifting, cardio, cool-down), Swap candidates, and
     all 7-pillar Try-a-Session moves are seated_ok === 1 and exclude leg-pedaling/standing moves.
   - Zero empty workout slots; lower-body targets are 0; lagging()/shortOf() never flag legs;
     Home weekly bars and Plan muscle groups hide Legs.
4. One-Arm & One-Leg Modes (adapt: 'one_arm' / 'one_leg'):
   - 100% compatible move selection in adapted region while non-affected region trains normally.
   - Unilateral timed moves in adapted region do NOT double timer (tot === sec, half === 0)
     and log full single-side seconds without halving.
   - All Batch 3 fields survive sanitize(), full reload, and Undo.
5. Body & Safety sheet renders all Batch 3 controls cleanly at 390x844 with zero clipping and zero console errors.
Usage: python3 tests/batch3_inclusive.py"""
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

    # ---------- 1. Teen Mode (age 15) ----------
    t1 = J(pg, """(()=>{
      const gGym = cleanGearSet('gymt', GEAR_PRESETS.gym);
      S.gear.sets = { gymt: gGym }; S.gear.def = 'gymt';
      S.prof.age = 15; S.prof.exp = 'new'; S.prof.eat = 'less'; S.prof.goal = 'lose';
      S.prof.teenMode = 0; S.prof.seniorMode = 0; S.prof.seniorOff = 0; S.prof.adapt = 'none';
      S.prof.days = 3; S.prof.mins = 45; S.prof.limits = []; S.prof.stage = ''; S.prof.bone = 0;
      S.prof.dietMode = 'full'; S.prof.dietHome = 1;
      S.progress = {}; S.gen = {}; S.dayx = {}; S.order = {}; GENV++;
      const d = wkDates(wkStart(todayISO())).find(x => planOf(x).L) || todayISO();
      S.weighIns = [{d: addD(d, -21), lb: 145}, {d: d, lb: 146}];
      const ft = foodTargets(d);
      const cw = cardioWhy();
      const bh = bodyTab() + progressTab();
      const items = itemsFor(d);
      const lift = work(items);
      const badTeen = items.filter(it => !(EX[it.ex].inc && EX[it.ex].inc.teen_ok === 1)).map(it => it.ex);
      const badReps = lift.filter(it => EX[it.ex].type === 'reps' && !EX[it.ex].pw && (it.reps < 8 || it.reps > 15)).map(it => [it.ex, it.reps]);
      // Test 2-clean-session rule in presc() for Teen Mode
      const testEx = 'db_bench_press';
      const baseW = 50;
      const [lo, hi] = repRange('anchor', testEx, 0);
      // 1 clean session at top of range -> should HOLD weight (not bump yet)
      S.progress[addD(d, -4)] = {
        n:'A', fin:1, d:{x1:3},
        l:{x1:[{e:testEx,r:hi,w:baseW,pr:hi},{e:testEx,r:hi,w:baseW,pr:hi},{e:testEx,r:hi,w:baseW,pr:hi}]},
        f:{[testEx]:'r'}
      };
      S.updatedAt = (S.updatedAt || 0) + 1;
      const pr1 = presc(testEx, 'anchor', d, gGym, {phase: 0});
      // 2nd consecutive clean session at top of range -> now bumps weight
      S.progress[addD(d, -2)] = {
        n:'B', fin:1, d:{x1:3},
        l:{x1:[{e:testEx,r:hi,w:baseW,pr:hi},{e:testEx,r:hi,w:baseW,pr:hi},{e:testEx,r:hi,w:baseW,pr:hi}]},
        f:{[testEx]:'r'}
      };
      S.updatedAt = (S.updatedAt || 0) + 1;
      const pr2 = presc(testEx, 'anchor', d, gGym, {phase: 0});
      return {
        teenActive: teenOn(),
        eatLessBlocked: !eatLess(),
        ftLose: ft.lose, ftTeen: ft.teen, ftCal: ft.cal, ftMaint: ft.maint, wiNudge: ft.wiNudge,
        fatJob: cw.fatJob,
        projBlocked: bh.includes('Readiness') && typeof projectBody === 'undefined' && !/bdelta|headed|fat loss|lose weight|deficit|by (January|February|March|April|May|June)/i.test(bh.replace(/<[^>]+>/g, ' ')),
        badTeen, badReps,
        liftSample: lift.map(it => ({ex: it.ex, name: EX[it.ex].name, sets: it.sets, reps: it.reps, sec: it.sec, wt: it.wt})),
        pr1W: +pr1.wt, pr2W: +pr2.wt, baseW, lo, hi
      };
    })()""")
    print("SAMPLE_TEEN_15:", [(x['name'], f"{x['sets']}x{x['reps'] or (str(x['sec'])+'s')}") for x in t1['liftSample']])
    ok(t1['teenActive'] and t1['eatLessBlocked'] and not t1['ftLose'] and t1['ftTeen'], "Teen (age 15): auto-activates Teen Mode and blocks fat-loss deficit")
    ok(t1['ftCal'] >= t1['ftMaint'] - 20 and t1['wiNudge'] == 0 and not t1['fatJob'], f"Teen (age 15): growth-safe maintenance fueling ({t1['ftCal']} vs maint {t1['ftMaint']}), weighNudge={t1['wiNudge']}, fatJob={t1['fatJob']}")
    ok(t1['projBlocked'], "Teen (age 15): no weight-loss projection anywhere on Body or Progress")
    ok(len(t1['badTeen']) == 0 and len(t1['badReps']) == 0 and len(t1['liftSample']) >= 4, f"Teen (age 15): zero teen_ok!==1 moves ({t1['badTeen']}), all working reps in 8-15 ({t1['badReps']})")
    ok(t1['pr1W'] == t1['baseW'] and t1['pr2W'] > t1['baseW'], f"Teen (age 15): requires 2 clean sessions before bumping weight (1st={t1['pr1W']}, 2nd={t1['pr2W']}, base={t1['baseW']})")

    # ---------- 2. Senior / Longevity Mode (age 68: Beginner vs Experienced) ----------
    t2 = J(pg, """(()=>{
      const gGym = cleanGearSet('gyms', GEAR_PRESETS.gym);
      S.gear.sets = { gyms: gGym }; S.gear.def = 'gyms';
      S.prof.age = 68; S.prof.exp = 'new'; S.prof.eat = 'same'; S.prof.goal = 'health';
      S.prof.canPush = '0'; S.prof.canJog = 'no'; S.prof.impactOv = 0;
      S.prof.teenMode = 0; S.prof.seniorMode = 0; S.prof.seniorOff = 0; S.prof.adapt = 'none';
      S.prof.days = 3; S.prof.mins = 45; S.prof.limits = []; S.prof.stage = ''; S.prof.bone = 0;
      S.progress = {}; S.gen = {}; S.dayx = {}; S.order = {}; GENV++;
      const d = wkDates(wkStart(todayISO())).find(x => planOf(x).L) || todayISO();
      const rxBeg = RX();
      const itemsBeg = itemsFor(d);
      const liftBeg = work(itemsBeg);
      const badSenior = liftBeg.filter(it => !(EX[it.ex].inc && EX[it.ex].inc.senior_ok === 1) && !it.primer).map(it => it.ex);
      const primer = itemsBeg.find(it => it.primer && it.nc);
      const primerVol = {}; if(primer) addVol(primerVol, primer, 1);
      const primerVolSum = Object.values(primerVol).reduce((a,b)=>a+b, 0);
      const highImpBeg = itemsBeg.filter(it => EX[it.ex].high_impact || JUMPS.includes(it.ex) || RUNS.includes(it.ex)).map(it => it.ex);
      const begSample = itemsBeg.map(it => ({ph: phaseOf(it), name: EX[it.ex].name, primer: !!it.primer, nc: !!(it.nc||EX[it.ex].nc)}));
      // Experienced 68-year-old lifter (capability-first)
      S.prof.exp = 'reg'; S.prof.canPush = '10+'; S.prof.canJog = 'yes';
      S.gen = {}; GENV++;
      const capFlag = seniorCapable();
      const limCap = limSet(d);
      // Verify experienced 68yo can still access non-beginner barbell/compound moves like back_squat
      const canBackSquat = !limCap.has('back_squat');
      // Verify progression bumps cleanly after 1 strong session for experienced senior
      const testEx = 'db_bench_press';
      const [, hi] = repRange('anchor', testEx, 0);
      S.progress[addD(d, -3)] = {
        n:'A', fin:1, d:{x1:3},
        l:{x1:[{e:testEx,r:hi,w:50,pr:hi},{e:testEx,r:hi,w:50,pr:hi},{e:testEx,r:hi,w:50,pr:hi}]},
        f:{[testEx]:'r'}
      };
      S.updatedAt = (S.updatedAt || 0) + 1;
      const prCap = presc(testEx, 'anchor', d, gGym, {phase: 0});
      return {
        begSeniorOn: seniorOn(),
        begCapable: false,
        begLowImpact: rxBeg.cardio.low,
        begWarmGen: rxBeg.warm.gen,
        begHold: rxBeg.cool.hold,
        badSenior,
        hasPrimer: !!primer,
        primerEx: primer ? primer.ex : null,
        primerVolSum,
        highImpBeg,
        begSample,
        capFlag, canBackSquat, prCapW: +prCap.wt
      };
    })()""")
    print("SAMPLE_SENIOR_68_BEG:", [(x['ph'], x['name'], 'PRIMER' if x['primer'] else '') for x in t2['begSample']])
    ok(t2['begSeniorOn'] and t2['begLowImpact'] and t2['begWarmGen'] >= 180 and t2['begHold'] >= 40, f"Senior (68 beginner): auto-active, low-impact={t2['begLowImpact']}, warm={t2['begWarmGen']}s, hold={t2['begHold']}s")
    ok(len(t2['badSenior']) == 0 and len(t2['highImpBeg']) == 0, f"Senior (68 beginner): 100% senior_ok lifts ({t2['badSenior']}), zero high-impact moves ({t2['highImpBeg']})")
    ok(t2['hasPrimer'] and t2['primerVolSum'] == 0, f"Senior (68 beginner): includes nc:1 balance primer ({t2['primerEx']}) adding {t2['primerVolSum']} hypertrophy sets")
    ok(t2['capFlag'] and t2['canBackSquat'] and t2['prCapW'] > 50, f"Senior (68 experienced): capability-first keeps back_squat unlocked ({t2['canBackSquat']}) & full progression (50 -> {t2['prCapW']} lb)")

    # ---------- 3. Seated / Wheelchair Mode ----------
    t3 = J(pg, """(()=>{
      const gGym = cleanGearSet('gymseat', GEAR_PRESETS.gym);
      S.gear.sets = { gymseat: gGym }; S.gear.def = 'gymseat';
      S.prof.age = 35; S.prof.exp = 'reg'; S.prof.eat = 'same'; S.prof.goal = 'muscle';
      S.prof.teenMode = 0; S.prof.seniorMode = 0; S.prof.seniorOff = 1; S.prof.adapt = 'seated';
      S.prof.days = 3; S.prof.mins = 45; S.prof.limits = []; S.prof.stage = ''; S.prof.bone = 0;
      S.prof.cardio = 'auto'; S.prof.stretch = 1;
      S.progress = {}; S.gen = {}; S.dayx = {}; S.order = {}; GENV++;
      const ws = wkStart(todayISO());
      const d = wkDates(ws).find(x => planOf(x).L) || todayISO();
      const T = autoTargets(ws);
      const legTargets = ['quads','hamstrings','glutes','calves'].map(m => [m, T[m] || 0]);
      // Inspect all planned workouts this week
      const weekMoves = [], emptyDays = [];
      for(const dt of wkDates(ws)){
        const r = planOf(dt);
        if(!r.L) continue;
        const its = itemsFor(dt);
        if(!its.length) emptyDays.push(dt);
        for(const it of its) weekMoves.push({d:dt, ph:phaseOf(it), ex:it.ex, name:EX[it.ex].name, seated:!!(EX[it.ex].inc&&EX[it.ex].inc.seated_ok===1), no:SEATED_NO.has(it.ex)||exRegion(it.ex)==='lower'});
      }
      const badSeated = weekMoves.filter(x => !x.seated || x.no);
      // Check swaps for first 3 lifting moves
      const todayItems = itemsFor(d), todayLift = work(todayItems);
      const badSwaps = [];
      for(const it of todayLift.slice(0, 3)){
        for(const [k] of alts(it.ex, 8, new Set([it.ex]), gGym)){
          if(!(EX[k].inc && EX[k].inc.seated_ok === 1) || SEATED_NO.has(k) || exRegion(k)==='lower' || limSet(d).has(k)) badSwaps.push([it.ex, k]);
        }
      }
      // Check ALL 7-pillar Try-a-Session workouts in Seated Mode
      const badTry = [], emptyTry = [];
      for(const pil of PILLARS){
        for(const sess of pil.sessions){
          const its = buildTryItems(sess, d);
          if(its.length < 3) emptyTry.push([sess.id, its.length]);
          for(const it of its){
            if(!(EX[it.ex].inc && EX[it.ex].inc.seated_ok === 1) || SEATED_NO.has(it.ex) || exRegion(it.ex)==='lower') badTry.push([sess.id, it.ex]);
          }
        }
      }
      // Check weekly lagging/shortOf and Home/Plan HTML hide Legs
      const lag = lagging({chest:10,lats:10,upper_back:10,side_delts:10,rear_delts:10,biceps:10,triceps:10,abs:10});
      const sh = shortOf({chest:10,lats:10,upper_back:10,side_delts:10,rear_delts:10,biceps:10,triceps:10,abs:10});
      const homeW = homeWeekSummary(d);
      // what the pages themselves say: the week and this block on Train, the balance and the map on Health
      const said = v => { go(v); if(v==='progress'){ ui.healthTab='body'; render(); } return $('#main').innerText; };
      const legWord = /\\b(legs|quads|glutes|hamstrings|calves)\\b/i;
      const planSays = (said('plan').match(legWord)||[''])[0], healthSays = (said('progress').match(legWord)||[''])[0];
      return {
        legTargets,
        emptyDays,
        weekCount: weekMoves.length,
        badSeated,
        badSwaps,
        badTry,
        emptyTry,
        lag, sh,
        homeHidesLegs: !homeW.includes('>Legs<'),
        planHidesLegs: !planSays && !healthSays, planSays, healthSays,
        sampleToday: todayItems.map(it => [phaseOf(it), EX[it.ex].name])
      };
    })()""")
    print("SAMPLE_SEATED:", t3['sampleToday'])
    ok(len(t3['emptyDays']) == 0 and t3['weekCount'] >= 15 and len(t3['badSeated']) == 0, f"Seated Mode: 100% of {t3['weekCount']} weekly moves (warm/lift/cardio/cool) are seated_ok (bad={t3['badSeated']}, empty={t3['emptyDays']})")
    ok(len(t3['badSwaps']) == 0, f"Seated Mode: 100% of swap candidates are seated_ok (bad={t3['badSwaps']})")
    ok(len(t3['badTry']) == 0 and len(t3['emptyTry']) == 0, f"Seated Mode: 100% of all 7-pillar Try-a-Session moves are seated_ok with >=3 moves (bad={t3['badTry']}, empty={t3['emptyTry']})")
    ok(all(v == 0 for _, v in t3['legTargets']) and len(t3['lag']) == 0 and len(t3['sh']) == 0 and t3['homeHidesLegs'] and t3['planHidesLegs'], f"Seated Mode: lower-body targets 0 ({t3['legTargets']}), zero leg lagging ({t3['lag']}), Home, Train & Health hide Legs ({t3['planSays']!r}, {t3['healthSays']!r})")

    # ---------- 4. One-Arm & One-Leg Modes + Single-Side Timer/Logging + Reload/Undo ----------
    t4 = J(pg, """(()=>{
      const gGym = cleanGearSet('gym1a', GEAR_PRESETS.gym);
      S.gear.sets = { gym1a: gGym }; S.gear.def = 'gym1a';
      S.prof.age = 32; S.prof.exp = 'reg'; S.prof.eat = 'same'; S.prof.goal = 'muscle';
      S.prof.teenMode = 0; S.prof.seniorMode = 0; S.prof.seniorOff = 1;
      S.prof.adapt = 'one_arm'; S.prof.adaptSide = 'l';
      S.prof.days = 4; S.prof.mins = 45; S.prof.limits = []; S.prof.stage = ''; S.prof.bone = 0;
      S.progress = {}; S.gen = {}; S.dayx = {}; S.order = {}; GENV++;
      const d = wkDates(wkStart(todayISO())).find(x => planOf(x).L) || todayISO();
      // Force full-body day to verify upper adapts AND lower trains normally
      S.dayx[d] = { type: 'full' }; GENV++;
      const items1A = itemsFor(d), lift1A = work(items1A);
      const badUpper1A = lift1A.filter(it => (exRegion(it.ex) === 'upper' || EX[it.ex].cat === 'Push' || EX[it.ex].cat === 'Pull') && (!(EX[it.ex].inc && EX[it.ex].inc.one_arm_ok === 1) || ONE_ARM_NO.has(it.ex))).map(it => it.ex);
      const hasLower1A = lift1A.some(it => exRegion(it.ex) === 'lower');
      // Test single-side timed hold in One-Arm mode (cross_body_stretch)
      const uniUpper = { id: 'test_u1', ex: 'cross_body_stretch', sets: 1, sec: 30, wt: 'bw' };
      const twoSidedIn1A = isTwoSided(uniUpper);
      // Inject uniUpper into today's session and startWork + completeSet
      S.gen[d] = { name: 'One-Arm Test', type: 'upper', mins: 30, light: 0, dl: 0, items: [uniUpper, ...lift1A.slice(0,2)], pg: {}, why: [] };
      GENV++; ui.date = d;
      startWork('test_u1');
      const timerTot = T ? T.total : -1, timerHalf = T ? T.half : -1;
      const loggedSecBefore = timerTot;
      T = null;
      completeSet('test_u1', loggedSecBefore, true);
      const loggedSec = S.progress[d] && S.progress[d].l && S.progress[d].l.test_u1 ? S.progress[d].l.test_u1[0].s : -1;

      // Now test One-Leg mode
      S.prof.adapt = 'one_leg'; S.prof.adaptSide = 'r';
      S.progress = {}; S.gen = {}; S.dayx[d] = { type: 'full' }; GENV++;
      const items1L = itemsFor(d), lift1L = work(items1L);
      const badLower1L = lift1L.filter(it => exRegion(it.ex) === 'lower' && (!(EX[it.ex].inc && EX[it.ex].inc.one_leg_ok === 1) || ONE_LEG_NO.has(it.ex))).map(it => it.ex);
      const hasUpper1L = lift1L.some(it => exRegion(it.ex) === 'upper');
      const uniLower = { id: 'test_l1', ex: 'calf_stretch', sets: 1, sec: 35, wt: 'bw' };
      const twoSidedIn1L = isTwoSided(uniLower);
      const rx1A = rxLine({ id:'r1', ex:'one_arm_row', sets:3, reps:10, wt:'25' });

      // Test Undo via snapshot() on adapt toggle, then leave one_arm persisted for reload check
      S.prof.adapt = 'one_arm'; S.prof.adaptSide = 'l'; S.prof.seniorMode = 1; S.prof.teenMode = 0;
      const undo = snapshot();
      S.prof.adapt = 'seated'; S.prof.adaptSide = 'r';
      const midAdapt = S.prof.adapt;
      undo();
      const afterUndoAdapt = S.prof.adapt, afterUndoSide = S.prof.adaptSide;
      persist();
      return {
        badUpper1A, hasLower1A,
        twoSidedIn1A, timerTot, timerHalf, loggedSec,
        badLower1L, hasUpper1L, twoSidedIn1L,
        rx1A,
        midAdapt, afterUndoAdapt, afterUndoSide,
        sample1A: lift1A.map(it => ({name: EX[it.ex].name, reg: exRegion(it.ex), ok1a: !!(EX[it.ex].inc && EX[it.ex].inc.one_arm_ok === 1)})),
        sample1L: lift1L.map(it => ({name: EX[it.ex].name, reg: exRegion(it.ex), ok1l: !!(EX[it.ex].inc && EX[it.ex].inc.one_leg_ok === 1)}))
      };
    })()""")
    print("SAMPLE_ONE_ARM:", [(x['name'], x['reg']) for x in t4['sample1A']])
    print("SAMPLE_ONE_LEG:", [(x['name'], x['reg']) for x in t4['sample1L']])
    ok(len(t4['badUpper1A']) == 0 and t4['hasLower1A'], f"One-Arm Mode: 100% compatible upper moves ({t4['badUpper1A']}) and lower trains normally ({t4['hasLower1A']})")
    ok(not t4['twoSidedIn1A'] and t4['timerTot'] == 30 and t4['timerHalf'] == 0 and t4['loggedSec'] == 30, f"One-Arm Mode: single-side timed hold does NOT double timer (tot={t4['timerTot']}, half={t4['timerHalf']}, logged={t4['loggedSec']}s)")
    ok(len(t4['badLower1L']) == 0 and t4['hasUpper1L'] and not t4['twoSidedIn1L'], f"One-Leg Mode: 100% compatible lower moves ({t4['badLower1L']}), upper trains normally ({t4['hasUpper1L']}), single-side hold active")
    ok(t4['midAdapt'] == 'seated' and t4['afterUndoAdapt'] == 'one_arm' and t4['afterUndoSide'] == 'l', f"Undo restores Batch 3 adaptive state cleanly ({t4['midAdapt']} -> {t4['afterUndoAdapt']}/{t4['afterUndoSide']})")

    # Reload persistence check
    pg.reload(); pg.wait_for_timeout(700)
    t5 = J(pg, """({ adapt: S.prof.adapt, adaptSide: S.prof.adaptSide, seniorMode: S.prof.seniorMode, teenMode: S.prof.teenMode })""")
    ok(t5['adapt'] == 'one_arm' and t5['adaptSide'] == 'l' and t5['seniorMode'] == 1, f"Reload preserves Batch 3 fields via sanitize(): {t5}")

    # ---------- 5. Body & Safety Sheet UI + Clipping Check at 390x844 ----------
    t6 = J(pg, """(()=>{
      go('menu'); openPage('safety');
      const sh = $('#main');
      const txt = sh ? sh.textContent : '';
      const clips = [];
      for(const el of sh.querySelectorAll('button, p, b, small, h2, span')){
        const r = el.getBoundingClientRect();
        if(r.width < 2 || r.height < 2) continue;
        if(el.scrollWidth > el.clientWidth + 2){
          const st = getComputedStyle(el);
          if(st.overflowX === 'hidden' || st.overflow === 'hidden') clips.push(el.textContent.trim().slice(0,40));
        }
      }
      return {
        open: !!sh && !sh.hidden,
        hasTeen: txt.includes('Teen Mode'),
        hasSenior: txt.includes('Senior Mode'),
        hasAdapt: txt.includes('Seated / Wheelchair') && txt.includes('One-Arm') && txt.includes('One-Leg'),
        clips
      };
    })()""")
    ok(t6['open'] and t6['hasTeen'] and t6['hasSenior'] and t6['hasAdapt'] and len(t6['clips']) == 0, f"Body & Safety sheet displays all Batch 3 controls with 0 clips at 390x844 (clips={t6['clips']})")

    # ---------- 6. Age change refreshes cached workouts + Senior/Skill gating + Discoverability ----------
    t7 = J(pg, """(()=>{
      const gGym = cleanGearSet('gym6', GEAR_PRESETS.gym);
      S.gear.sets = { gym6: gGym }; S.gear.def = 'gym6';
      S.prof.age = 28; S.prof.exp = 'reg'; S.prof.push = 'top'; S.prof.pull = 'some'; S.prof.jog = 'twenty';
      S.prof.teenMode = 0; S.prof.seniorMode = 0; S.prof.seniorOff = 0; S.prof.adapt = 'none'; S.prof.impactOv = 0;
      S.prof.limits = []; S.prof.stage = ''; S.prof.bone = 0; S.progress = {}; S.gen = {}; S.dayx = {}; GENV++;
      const d = todayISO();
      // Simulate cached unstarted workout with pistol_squat
      S.gen[d] = { name: 'Cached Lower', type: 'lower', mins: 45, light: 0, dl: 0,
        items: [{ id:'c1', ex:'pistol_squat', sets:3, reps:5, wt:'bw' }, { id:'c2', ex:'back_squat', sets:3, reps:8, wt:'135' }],
        pg: {}, why: [] };
      // On Fitness Profile, change age to 68, call saveBody()
      go('profile');
      $('#bage').value = '68';
      saveBody();
      const cacheCleared = !S.gen[d];
      const limAfterAge = limSet(d);
      const pistolBlocked = limAfterAge.has('pistol_squat') && limAfterAge.has('dragon_flag_negative');
      const backSquatKept = !limAfterAge.has('back_squat');
      // Now explicitly toggle Senior / Longevity Mode ON -> 100% senior_ok lifts
      S.prof.seniorMode = 1; S.prof.seniorOff = 0; unlockUpcoming();
      const limExplicit = limSet(d);
      const explicitStrict = limExplicit.has('back_squat') && limExplicit.has('pistol_squat');
      // One home for the modes: the Menu row (which says what's on), and nothing about them on Health
      go('progress');
      const healthClean = !$('#main [data-act="safetyopen"]') && !/life stage/i.test($('#main').textContent);
      const menu = viewMenu(), menuRow = menu.includes('data-v="safety"') && menu.includes('Limits, Age &amp; Adaptive Modes') && /Senior/.test(menu);
      return { cacheCleared, pistolBlocked, backSquatKept, explicitStrict, healthClean, menuRow };
    })()""")
    ok(t7['cacheCleared'] and t7['pistolBlocked'] and t7['backSquatKept'], f"Age -> 68 via saveBody() immediately refreshes cached workout, blocks pistol squats/extreme skills, keeps back_squat for experienced 68yo ({t7})")
    ok(t7['explicitStrict'], f"Explicit Senior / Longevity Mode toggle enforces full senior_ok filtering even for experienced lifters ({t7['explicitStrict']})")
    ok(t7['menuRow'] and t7['healthClean'], f"Modes live in one place: the Menu row names what's on ({t7['menuRow']}), and Health repeats none of it ({t7['healthClean']})")

    ok(len(errs) == 0, f"Zero runtime console errors ({errs})")
    b.close()

print('BAD', bad)
sys.exit(1 if bad else 0)

