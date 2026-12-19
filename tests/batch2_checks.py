"""Batch 2 checks: 3-tab + 8-row side drawer, Primary Focus + Variety Dial + 7 Universal Pillars,
Smart Activity Logger (Golf cart vs walking, zero fake hypertrophy sets, reload & Undo),
Capability-First Joint Cushion, Body-Fat Ladder, Diet modes, Weekly Weigh-Ins, Lactation,
Postpartum Return-to-Impact, and Menopause Bone-Caution.
Usage: python3 tests/batch2_checks.py   (PASS or FAIL lines, then BAD [...])"""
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

CLIP = open(_os.path.join(_T, 'clip.js')).read()
def check_clip(pg, sel=None):
    pg.evaluate(CLIP)
    pg.wait_for_timeout(40)
    hits = pg.evaluate("s=>window.__clip(s?document.querySelector(s):document.body)", sel) or []
    return [h for h in hits if 'div#live.sr' not in str(h)]

with sync_playwright() as p:
    b, ctx, pg, errs = page(p, w=390, h=844, dpr=1)
    pg.goto(_U); pg.wait_for_timeout(700)
    E(pg, setup); pg.wait_for_timeout(300)

    # ---------- 1. 3-tab navigation & all 8 side-drawer routes with zero text clipping at 390x844 ----------
    tabs = J(pg, "[...document.querySelectorAll('.tabbar .tab')].map(t=>t.textContent.trim())")
    ok(tabs == ['Home', 'Train', 'Health'], f'3 bottom tabs are Home, Train, Health ({tabs})')
    for go_id, label in [('today', 'Home'), ('plan', 'Train'), ('progress', 'Health')]:
        E(pg, f"go('{go_id}')"); pg.wait_for_timeout(200)
        clips = check_clip(pg)
        ok(len(clips) == 0, f'{label} tab renders cleanly with zero clipping at 390x844 ({clips[:3]})')

    pg.click('[data-act=drawer]'); pg.wait_for_timeout(200)
    drows = J(pg, "[...document.querySelectorAll('#drawer .drow')].map(x=>x.dataset.r)")
    ok(len(drows) == 8, f'Side drawer has all 8 routes ({drows})')
    dclips = check_clip(pg, '#drawer')
    ok(len(dclips) == 0, f'Side drawer has zero text clipping ({dclips[:3]})')
    for r in drows:
        E(pg, f"openDrawerRoute('{r}')"); pg.wait_for_timeout(180)
        sel = '#sheet' if r != 'gear' else '#main'
        clips = check_clip(pg, sel)
        ok(len(clips) == 0, f'Drawer route "{r}" opens cleanly with zero clipping ({clips[:3]})')
        E(pg, "closeAll()")

    # ---------- 2. Primary Focus + Variety Dial + Try-Anything 7 Universal Pillars ----------
    r2 = J(pg, """(()=>{
      const g=gearOf(todayISO()); Object.assign(g.has,{db:1,bench:1,pullup:1,bands:1,out:1});
      // Safe moves open in swaps without discipline checkboxes
      S.prof.disc={strength:'main'}; S.prof.sports={}; S.prof.limits=[]; S.prof.stage='';
      S.prof.pfocus='sports'; S.prof.variety='explorer'; GENV++;
      const openAll = grpOn('yog_warrior_2') && grpOn('bal_barre_plie') && grpOn('rot_band_chop');
      const tradeNote = swapTradeNote('db_bench_press','push_up');
      // 7 Universal Pillars exist & Try-Anything rebalances without dropping weekly targets
      const pillarCount = PILLARS.length;
      const d = '2026-12-21'; // Monday
      const ws = wkStart(d), tgtBefore = autoTargets(ws);
      const hit = findTrySession('mb_yoga');
      const prev = preview(d, ()=>{ const obj=trySessionPlanObj(hit.sess,d); S.gen[d]={name:obj.name,type:obj.type,mins:obj.mins,light:0,dl:0,items:obj.items.map(x=>mkItem(x)),pg:{},why:obj.why}; });
      const tgtAfter = autoTargets(ws);
      // 80/20 ordering: primer before lifting on a lower day with explorer variety
      const ld = '2026-12-22'; // Tuesday = lower body
      delete S.gen[ld]; GENV++;
      const lits = itemsFor(ld);
      const prIdx = lits.findIndex(x=>x.primer||(exOf(x).pw&&exOf(x).nc));
      const liftIdx = lits.findIndex(x=>!exOf(x).warm&&!x.primer&&!(exOf(x).pw&&exOf(x).nc));
      const cardIdx = lits.findIndex(x=>phaseOf(x)==='cardio');
      // Variety Dial: focused vs explorer
      S.prof.variety='focused'; GENV++; const fPick = pickRot(['lateral_raise','upright_row','rear_delt_fly','db_fly','front_raise'], ld, false);
      S.prof.variety='balanced'; GENV++;
      return {openAll, tradeNote, pillarCount, tgtKeep: tgtBefore.chest===tgtAfter.chest && tgtBefore.quads===tgtAfter.quads,
        prBeforeLift: prIdx>=0 && liftIdx>prIdx, cardAfterLift: cardIdx<0 || cardIdx>liftIdx, fPick};
    })()""")
    ok(r2['openAll'], 'Safe moves stay unlocked without discipline lockouts')
    ok(bool(r2['tradeNote']), f"Calm trade-off note shown when swapping loaded compound to bodyweight ({r2['tradeNote']})")
    ok(r2['pillarCount'] == 7, f"7 Universal Pillars available ({r2['pillarCount']})")
    ok(r2['tgtKeep'], 'Try-Anything session preview keeps weekly muscle targets protected')
    ok(r2['prBeforeLift'] and r2['cardAfterLift'], f"80/20 ordering: crisp nc:1 primer before lifting, cardio after ({r2})")

    # ---------- 3. Smart Activity Logger: Golf 18 cart vs walking, zero fake sets, reload & Undo ----------
    r3 = J(pg, """(()=>{
      const d = '2026-12-22'; // Tuesday = Lower body
      S.prof.days=4; S.prof.mins=45; S.prof.cardio='auto'; S.prof.stretch=1; S.prof.pfocus='strength'; S.prof.variety='balanced';
      delete S.acts[d]; delete S.gen[d]; GENV++;
      const baseIts = itemsFor(d);
      const legSets = its => its.filter(x=>!exOf(x).warm&&!exOf(x).nc&&LOWER.includes(topM(x.ex))).reduce((a,x)=>a+x.sets,0);
      const baseLeg = legSets(baseIts), baseVol = wkDoneVol(wkStart(d));

      const gAct = actFind('golf');
      const pCart = gAct.pre.find(x=>x.k==='18_cart'), pWalk = gAct.pre.find(x=>x.k==='18_walk');
      const eCart = buildActEntry({key:'golf',name:'Golf',preset:pCart.k,label:pCart.l,mins:pCart.mins,met:pCart.met,cardio:pCart.cardio,ms:pCart.ms,guard:pCart.guard,legCut:pCart.legCut,hingeSwap:pCart.hingeSwap,cool:pCart.cool,effort:'normal'});
      const eWalk = buildActEntry({key:'golf',name:'Golf',preset:pWalk.k,label:pWalk.l,mins:pWalk.mins,met:pWalk.met,cardio:pWalk.cardio,ms:pWalk.ms,guard:pWalk.guard,legCut:pWalk.legCut,hingeSwap:pWalk.hingeSwap,cool:pWalk.cool,effort:'normal'});

      S.acts[d] = [eCart]; delete S.gen[d]; GENV++;
      const cartIts = itemsFor(d), cartLeg = legSets(cartIts), cartCardio = cartIts.filter(x=>phaseOf(x)==='cardio').length;
      const cartHinge = cartIts.some(x=>['bb_rdl','db_rdl','bb_deadlift','kb_deadlift','single_leg_rdl'].includes(x.ex));
      const cartCool = cartIts.filter(x=>phaseOf(x)==='cool').map(x=>x.ex);

      S.acts[d] = [eWalk]; delete S.gen[d]; GENV++;
      const walkIts = itemsFor(d), walkLeg = legSets(walkIts), walkCardio = walkIts.filter(x=>phaseOf(x)==='cardio').length;
      const walkHinge = walkIts.some(x=>['bb_rdl','db_rdl','bb_deadlift','kb_deadlift','single_leg_rdl'].includes(x.ex));
      const walkCool = walkIts.filter(x=>phaseOf(x)==='cool').map(x=>x.ex);
      const walkVol = wkDoneVol(wkStart(d));
      const ftWalk = foodTargets(d);

      // Undo check
      const u = snapshot();
      delete S.acts[d]; persist();
      const gone = !actsFor(d).length;
      u();
      const restored = actsFor(d).length === 1 && actsFor(d)[0].preset === '18_walk';
      // Synonym search check
      const synBoulder = actFiltered('bouldering').some(a=>a.k==='climbing');
      const synSnow = actFiltered('shoveling snow').some(a=>a.k==='chores');
      persist();
      return {baseLeg, cartLeg, cartCardio, cartHinge, cartCool, walkLeg, walkCardio, walkHinge, walkCool,
        fakeSets: Object.keys(walkVol).length - Object.keys(baseVol).length,
        actKcal: ftWalk.actKcal, gone, restored, synBoulder, synSnow};
    })()""")
    ok(r3['cartLeg'] >= r3['baseLeg'] - 1 and not r3['cartHinge'] and 'mob_thoracic_open_book' in r3['cartCool'],
       f"Golf 18 (cart): keeps leg volume ({r3['cartLeg']}/{r3['baseLeg']}), swaps spinal hinges, adds upper-back rotation cool-down")
    ok(r3['walkLeg'] < r3['cartLeg'] and r3['walkCardio'] == 0 and 'calf_stretch' in r3['walkCool'] and 'mob_thoracic_open_book' in r3['walkCool'],
       f"Golf 18 (walking): dials back legs ({r3['walkLeg']} < {r3['cartLeg']}), drops post-lift cardio, adds calf & upper-back cool-down")
    ok(r3['fakeSets'] == 0 and r3['actKcal'] > 0, f"Zero fake hypertrophy sets added ({r3['fakeSets']}) & fueling nudged (+{r3['actKcal']} kcal)")
    ok(r3['gone'] and r3['restored'] and r3['synBoulder'] and r3['synSnow'], 'Activity Undo works and offline synonym search matches bouldering & shoveling snow')

    # Reload persistence for logged activity
    pg.reload(); pg.wait_for_timeout(1200)
    reloaded_act = J(pg, "actsFor('2026-12-22').map(a=>a.preset)")
    ok(reloaded_act == ['18_walk'], f'Logged activity survives full page reload ({reloaded_act})')
    E(pg, "delete S.acts['2026-12-22']; persist()")

    # ---------- 4. Capability-First Joint Cushion (no standalone BMI/weight cutoff) ----------
    r4 = J(pg, """(()=>{
      const keepP=clone(S.prof), keepB=clone(S.body);
      // Experienced 240 lb lifter: NOT downgraded
      S.body.lb=240; S.body.hIn=71; S.body.bfm='pct'; S.body.bf=20;
      S.prof.exp='reg'; S.prof.jog='twenty'; S.prof.push='hi'; S.prof.pull='some'; S.prof.limits=[]; S.prof.age=32; S.prof.bone=0; S.prof.impactOv=0;
      RXV=null; const expCush = jointCushion(), expLow = RX().cardio.low;
      // Unconditioned heavy beginner: quietly shifted to low-impact
      S.body.lb=240; S.body.bf=32; S.prof.exp='new'; S.prof.jog='walk'; S.prof.push='lo'; S.prof.pull='none';
      RXV=null; const begCush = jointCushion(), begLow = RX().cardio.low;
      // Also beginner with blank jog (non-jogger) at 240 lb
      S.prof.jog=''; RXV=null; const begBlankCush = jointCushion(), begBlankLow = RX().cardio.low;
      // Overrideable
      S.prof.impactOv=1; RXV=null; const ovCush = jointCushion();
      S.prof=keepP; S.body=keepB; RXV=null;
      return {expCush, expLow, begCush, begLow, begBlankCush, begBlankLow, ovCush};
    })()""")
    ok(not r4['expCush'] and not r4['expLow'], f'Experienced 240 lb lifter NOT downgraded by weight alone ({r4})')
    ok(r4['begCush'] and r4['begLow'] and r4['begBlankCush'] and r4['begBlankLow'] and not r4['ovCush'],
       f'Unconditioned heavy beginner shifted to low-impact and overrideable ({r4})')

    # ---------- 5. Body-Fat Ladder, Diet Modes, Weekly Weigh-Ins, Lactation, Postpartum RTI, Menopause Bone-Caution ----------
    r5 = J(pg, """(()=>{
      const keepP=clone(S.prof), keepB=clone(S.body);
      // 3-tier Body-Fat Ladder: Navy formula works
      const navyM = bfFromNavy(70, 35, 15.5, 0, 'm');
      const navyF = bfFromNavy(65, 30, 13, 39, 'f');
      // Diet modes & Home fueling strip toggle
      S.prof.dietMode='full'; S.prof.dietHome=1;
      const stripOn = /Daily fueling/.test(homeDietStrip(todayISO())) && /carbs/.test(homeDietStrip(todayISO()));
      S.prof.dietMode='off';
      const stripOff = homeDietStrip(todayISO()) === '';
      // Weekly weigh-in persistence & 2+ week auto-nudge
      S.prof.sex='f'; S.prof.age=34; S.prof.eat='less'; S.prof.stage=''; S.prof.lact=0; S.body.lb=160; S.body.hIn=65;
      S.weighIns = [{d:addD(todayISO(),-21), lb:160}, {d:addD(todayISO(),-14), lb:160.2}, {d:todayISO(), lb:160.1}];
      const fBase = foodTargets(todayISO());
      const wiNudgeStall = fBase.wiNudge; // stalled while eating less -> -150 kcal
      // Lactation override: +350 kcal, suppresses deficit & weigh-in deficit nudge
      S.prof.lact = 1;
      const fLact = foodTargets(todayISO());
      const lactSuppressesDeficit = !fLact.lose && fLact.lact && fLact.lactAdd===350 && fLact.wiNudge===0 && fLact.cal > fBase.maint + 250;
      // Postpartum Return-to-Impact checklist gates running & jumping
      S.prof.lact = 0; S.prof.stage='post'; S.prof.born=addD(todayISO(),-140); S.prof.clear=1; S.prof.rti={leak:0,heavy:0,pain:0};
      const postGated = stageLim(S.prof, todayISO()).includes('easy_jog') && stageLim(S.prof, todayISO()).includes('ply_squat_jump');
      S.prof.rti={leak:1,heavy:1,pain:1};
      const postUnlocked = !stageLim(S.prof, todayISO()).includes('easy_jog') && !stageLim(S.prof, todayISO()).includes('ply_squat_jump');
      // Menopause Bone-Caution filters loaded spinal flexion/twisting & high-impact jolts
      S.prof.stage='meno'; S.prof.bone=1; RXV=null; GENV++;
      const boneLim = stageLim(S.prof, todayISO());
      const boneFilters = boneLim.includes('crunch') && boneLim.includes('rot_db_chop') && boneLim.includes('ply_squat_jump') && RX().cardio.low;
      // Save weigh-in + bone + lact + dietMode for reload check
      S.prof.dietMode='simple'; S.prof.lact=1; S.prof.bone=1;
      persist();
      return {navyOk: navyM>10 && navyM<30 && navyF>15 && navyF<40, stripOn, stripOff, wiNudgeStall, lactSuppressesDeficit, postGated, postUnlocked, boneFilters};
    })()""")
    ok(r5['navyOk'], 'Body-Fat Ladder Tier 2 US Navy formula produces accurate body fat % for men and women')
    ok(r5['stripOn'] and r5['stripOff'], 'Diet mode toggles Home fueling strip cleanly (Full macros vs Off)')
    ok(r5['wiNudgeStall'] == -150, f"Weekly weigh-in trend nudges daily calories after 2+ weeks ({r5['wiNudgeStall']} kcal)")
    ok(r5['lactSuppressesDeficit'], 'Lactation toggle adds +350 kcal buffer and suppresses calorie deficits')
    ok(r5['postGated'] and r5['postUnlocked'], 'Postpartum Return-to-Impact checklist gates running/jumping until all 3 symptom checks pass')
    ok(r5['boneFilters'], 'Menopause Bone-Caution filters loaded spinal flexion/twisting and high-impact jolts')

    # Verify Phase 4 persistence across full reload
    pg.reload(); pg.wait_for_timeout(1200)
    r5p = J(pg, "({dm:S.prof.dietMode, lact:S.prof.lact, bone:S.prof.bone, wi:(S.weighIns||[]).length})")
    ok(r5p == {'dm': 'simple', 'lact': 1, 'bone': 1, 'wi': 3}, f'Phase 4 Diet, Weigh-Ins, Lactation, and Bone-Caution survive reload ({r5p})')
    ok(len(errs) == 0, f'Zero runtime console errors ({errs[:3]})')
    b.close()

print('BAD', bad)
sys.exit(1 if bad else 0)
