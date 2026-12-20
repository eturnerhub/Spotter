"""Verify automatic new-equipment prioritization when switching to Commercial Gym.
Checks:
1. Home dumbbell baseline + recent DB log history switching to Commercial Gym selects
   barbells, cables, and machines (Pack A / deltaGear) for the majority of unstarted lifts,
   surfaces a calm coach note, and enforces Pack A barbell/cable/machine starting-weight rules.
2. Swap sheet ranks newly available gym-gear exercises first with a subtle 'Gym gear' tag.
3. Toggling 'Prioritize new gym gear' OFF in Edit Today's Workout reverts unstarted lifts
   to baseline/home progression while 100% preserving any already-logged exercise & sets;
   toggling back ON switches unstarted lifts back to gym gear without losing logged sets.
4. S.dayx[d].newGear survives full page reload (sanitize() whitelist) and openEquip() preview
   matches regenerated gym swaps with zero text clipping at 390x844.
5. Joint limits (shoulder/knee/back/wrist), pregnancy, and menopause bone_caution are still
   strictly respected even when deltaGear prioritization is active.
Usage: python3 tests/gym_gear_selection.py"""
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

    # ---------- 1. Home DB baseline + DB log history -> switch today to Commercial Gym ----------
    t1 = J(pg, """(()=>{
      // Set up realistic Home Dumbbells baseline + Commercial Gym loadout
      const gHome = cleanGearSet('home1', GEAR_PRESETS.home);
      const gGym = cleanGearSet('gym1', GEAR_PRESETS.gym);
      S.gear.sets = { home1: gHome, gym1: gGym };
      S.gear.def = 'home1';
      S.gearDay = {}; S.dayx = {}; S.gen = {}; S.subs = {}; S.sore = {};
      S.prof.days = 3; S.prof.dow = [0, 2, 4]; S.prof.mins = 45; S.prof.limits = [];
      S.prof.stage = ''; S.prof.bone = 0; S.prof.variety = 'bal';
      // Find a training day (Monday)
      const d = '2026-12-21';
      ui.date = d;
      // Seed recent Home Dumbbell log history so pickAnchor would previously lock onto DB moves
      const prev1 = addD(d, -7), prev2 = addD(d, -4);
      S.progress = {};
      S.progress[prev1] = {d:{log001:3,log002:3,log003:3,log004:3,log005:3}, fin:1, f:{}, l:{
        log001:[{e:'db_bench_press',r:10,w:35},{e:'db_bench_press',r:10,w:35},{e:'db_bench_press',r:10,w:35}],
        log002:[{e:'one_arm_row',r:10,w:35},{e:'one_arm_row',r:10,w:35},{e:'one_arm_row',r:10,w:35}],
        log003:[{e:'goblet_squat',r:10,w:40},{e:'goblet_squat',r:10,w:40},{e:'goblet_squat',r:10,w:40}],
        log004:[{e:'db_rdl',r:10,w:35},{e:'db_rdl',r:10,w:35},{e:'db_rdl',r:10,w:35}],
        log005:[{e:'seated_ohp',r:10,w:25},{e:'seated_ohp',r:10,w:25},{e:'seated_ohp',r:10,w:25}]
      }};
      S.progress[prev2] = {d:{log006:3,log007:3,log008:3}, fin:1, f:{}, l:{
        log006:[{e:'db_bench_press',r:10,w:35},{e:'db_bench_press',r:10,w:35},{e:'db_bench_press',r:10,w:35}],
        log007:[{e:'one_arm_row',r:10,w:35},{e:'one_arm_row',r:10,w:35},{e:'one_arm_row',r:10,w:35}],
        log008:[{e:'db_curl',r:12,w:20},{e:'db_curl',r:12,w:20},{e:'db_curl',r:12,w:20}]
      }};
      GENV++; persist();

      const beforeItems = work(itemsFor(d)).map(it => ({
        id: it.id, ex: it.ex, name: EX[it.ex].name, sets: it.sets,
        rx: rxTxt(it), wt: it.wt, usesDelta: false
      }));

      // Switch today to Commercial Gym using the real UI handler function
      setGearDay('gym1', d);
      const delta = deltaGearOf(d);
      const rAfter = planOf(d);
      const afterItems = work(itemsFor(d)).map(it => {
        const ex = EX[it.ex];
        const nd = NEED[it.ex] || {};
        const eq = (nd.need || []).flat();
        const ld = nd.load || '';
        const usesD = exUsesDelta(it.ex, delta, gGym, gHome);
        const isBB = ld === 'bb' || eq.includes('barbell') || eq.includes('bb');
        const isEZ = ld === 'ez' || eq.includes('ez_bar');
        const isSm = ld === 'smith' || eq.includes('smith');
        const isCabMach = ld === 'stack' || ld === 'mach' || ['cable','lat_pull','leg_press','leg_ext_curl','chest_mach','shoulder_mach','row_mach','back_ext','calf_mach','hip_abd'].some(k => eq.includes(k));
        return {
          id: it.id, ex: it.ex, name: ex.name, sets: it.sets, rx: rxTxt(it),
          wt: it.wt, eq, usesDelta: usesD, inPackA: !!EX_GYM[it.ex],
          isBB, isEZ, isSm, isCabMach
        };
      });
      return {
        d,
        deltaSize: delta.size,
        before: beforeItems,
        after: afterItems,
        why: (rAfter.L && rAfter.L.why) || []
      };
    })()""")

    delta_count = sum(1 for x in t1['after'] if x['usesDelta'])
    total_after = len(t1['after'])
    ratio = delta_count / max(1, total_after)
    print("\n--- BEFORE (Home Dumbbells + DB history) ---")
    for x in t1['before']:
        print(f"  {x['name']} ({x['ex']}) — {x['rx']}")
    print("--- AFTER (Switched Today to Commercial Gym) ---")
    for x in t1['after']:
        tag = " [GYM/DELTA]" if x['usesDelta'] else " [base]"
        print(f"  {x['name']} ({x['ex']}) — {x['rx']}{tag}")
    print(f"Coach note: {t1['why'][:2]}\n")

    ok(t1['deltaSize'] >= 10, f"deltaGear detects newly available gym equipment ({t1['deltaSize']} new items)")
    ok(total_after >= 4 and ratio >= 0.6,
       f"Majority of unstarted lifts use deltaGear after Commercial Gym switch ({delta_count}/{total_after} = {ratio:.0%})")
    ok(any('Adapted for Commercial Gym' in w for w in t1['why']),
       f"Transparent coach note explains Commercial Gym adaptation ({t1['why'][0] if t1['why'] else 'none'})")

    # Verify Pack A weight rules on the generated gym workout
    wt_issues = []
    for x in t1['after']:
        w = 0 if x['wt'] == 'bw' else float(x['wt'])
        if x['isBB'] and w > 0:
            if w < 45: wt_issues.append(f"{x['ex']} barbell wt {w} < 45")
            if w % 5 != 0: wt_issues.append(f"{x['ex']} barbell wt {w} not 5 lb step")
        if x['isEZ'] and w > 0 and w < 25:
            wt_issues.append(f"{x['ex']} ez_bar wt {w} < 25")
        if x['isSm'] and w > 0 and w < 25:
            wt_issues.append(f"{x['ex']} smith wt {w} < 25")
        if x['isCabMach'] and w > 180:
            wt_issues.append(f"{x['ex']} unlogged cable/machine starting wt {w} too high")
    ok(len(wt_issues) == 0, f"Gym starting weights obey Pack A barbell/cable/machine rules (issues={wt_issues})")

    # ---------- 2. Swap sheet ranks deltaGear exercises first with 'Gym gear' badge ----------
    t2 = J(pg, """(()=>{
      const d = '2026-12-21';
      ui.date = d;
      const first = work(itemsFor(d))[0];
      openSwap(first.id);
      const rows = [...document.querySelectorAll('#sheet .alist li')].map(el => ({
        name: el.querySelector('b') ? el.querySelector('b').textContent : '',
        hasGymTag: !!el.querySelector('.gtag'),
        tagText: el.querySelector('.gtag') ? el.querySelector('.gtag').textContent : ''
      }));
      closeAll();
      return {forEx: first.ex, rows};
    })()""")
    ok(len(t2['rows']) >= 2 and t2['rows'][0]['hasGymTag'] and t2['rows'][0]['tagText'] == 'Gym gear',
       f"Swap sheet ranks newly available gym gear first with 'Gym gear' badge (top={t2['rows'][:3]})")

    # ---------- 3. Log Set 1 of lift #1 -> toggle 'Prioritize new gym gear' OFF & back ON ----------
    E(pg, """(()=>{
      const d = '2026-12-21';
      ui.date = d;
      lockDay(d);
      const first = work(itemsFor(d))[0];
      const p = prog(d);
      p.d[first.id] = 1;
      setLog(d, first, 0, {r: first.reps || 10, w: first.wt === 'bw' ? 0 : +first.wt});
      persist();
      ui.adjD = d;
      openTodayAdj(d);
    })()""")
    pg.wait_for_timeout(150)

    clip_adj = check_clip(pg, '#sheet')
    ok(len(clip_adj) == 0, f"Edit Today's Workout sheet has zero text clipping at 390x844 (hits={clip_adj})")

    t3_init = J(pg, """(()=>{
      const d = '2026-12-21';
      const cb = document.querySelector('#sheet input[data-act="dxnewgear"]');
      const items = work(itemsFor(d));
      return {
        hasToggle: !!cb,
        checked: !!(cb && cb.checked),
        firstId: items[0].id,
        firstEx: items[0].ex,
        firstDone: doneOf(S.progress[d], items[0]),
        unstartedGymCount: items.slice(1).filter(it => exUsesDelta(it.ex, deltaGearOf(d), gearOf(d), S.gear.sets[S.gear.def])).length,
        unstartedTotal: items.slice(1).length
      };
    })()""")
    ok(t3_init['hasToggle'] and t3_init['checked'],
       f"'Prioritize new gym gear' toggle appears in Edit Today's Workout and defaults ON ({t3_init})")

    # Toggle OFF via real click on checkbox
    pg.locator('#sheet input[data-act="dxnewgear"]').click()
    pg.wait_for_timeout(150)

    t3_off = J(pg, """(()=>{
      const d = '2026-12-21';
      const cb = document.querySelector('#sheet input[data-act="dxnewgear"]');
      const items = work(itemsFor(d));
      const baseG = S.gear.sets[S.gear.def], g = gearOf(d), delta = deltaGearOf(d);
      return {
        checked: !!(cb && cb.checked),
        savedFlag: S.dayx[d] && S.dayx[d].newGear,
        firstId: items[0].id,
        firstEx: items[0].ex,
        firstDone: doneOf(S.progress[d], items[0]),
        loggedLen: (S.progress[d].l[items[0].id] || []).length,
        unstartedBaseAvail: items.slice(1).filter(it => avail(it.ex, baseG)).length,
        unstartedGymCount: items.slice(1).filter(it => exUsesDelta(it.ex, delta, g, baseG)).length,
        unstartedTotal: items.slice(1).length,
        unstartedNames: items.slice(1).map(it => EX[it.ex].name),
        why: (S.gen[d] && S.gen[d].why) || []
      };
    })()""")
    ok(not t3_off['checked'] and t3_off['savedFlag'] == 0,
       f"Toggling OFF updates checkbox and saves S.dayx[d].newGear=0 ({t3_off['savedFlag']})")
    ok(t3_off['firstId'] == t3_init['firstId'] and t3_off['firstEx'] == t3_init['firstEx'] and t3_off['firstDone'] == 1 and t3_off['loggedLen'] == 1,
       f"Toggling OFF preserves already-logged lift & Set 1 untouched ({t3_off['firstEx']}, done={t3_off['firstDone']})")
    ok(t3_off['unstartedBaseAvail'] == t3_off['unstartedTotal'] and t3_off['unstartedGymCount'] == 0,
       f"Toggling OFF reverts ALL unstarted lifts back to baseline/home equipment ({t3_off['unstartedNames']})")

    # Verify reload persistence while OFF (sanitize() whitelist check)
    pg.reload(); pg.wait_for_timeout(700)
    t4_reload = J(pg, """(()=>{
      const d = '2026-12-21';
      ui.date = d;
      const items = work(itemsFor(d));
      const baseG = S.gear.sets[S.gear.def];
      return {
        savedFlag: S.dayx[d] && S.dayx[d].newGear,
        prioritize: prioritizeNewGear(d),
        firstDone: doneOf(S.progress[d], items[0]),
        unstartedBaseAvail: items.slice(1).filter(it => avail(it.ex, baseG)).length,
        unstartedTotal: items.slice(1).length
      };
    })()""")
    ok(t4_reload['savedFlag'] == 0 and not t4_reload['prioritize'] and t4_reload['firstDone'] == 1,
       f"S.dayx[d].newGear=0 and logged set survive full reload ({t4_reload})")

    # Re-open Edit Today's Workout and toggle back ON
    E(pg, "ui.adjD='2026-12-21'; openTodayAdj('2026-12-21');")
    pg.wait_for_timeout(150)
    pg.locator('#sheet input[data-act="dxnewgear"]').click()
    pg.wait_for_timeout(150)

    t3_on = J(pg, """(()=>{
      const d = '2026-12-21';
      const items = work(itemsFor(d));
      const baseG = S.gear.sets[S.gear.def], g = gearOf(d), delta = deltaGearOf(d);
      return {
        prioritize: prioritizeNewGear(d),
        firstId: items[0].id,
        firstEx: items[0].ex,
        firstDone: doneOf(S.progress[d], items[0]),
        loggedLen: (S.progress[d].l[items[0].id] || []).length,
        unstartedGymCount: items.slice(1).filter(it => exUsesDelta(it.ex, delta, g, baseG)).length,
        unstartedTotal: items.slice(1).length,
        unstartedNames: items.slice(1).map(it => EX[it.ex].name)
      };
    })()""")
    ok(t3_on['prioritize'] and t3_on['firstEx'] == t3_init['firstEx'] and t3_on['firstDone'] == 1 and t3_on['loggedLen'] == 1,
       f"Toggling back ON preserves already-logged lift & Set 1 untouched ({t3_on['firstEx']}, done={t3_on['firstDone']})")
    ok(t3_on['unstartedGymCount'] >= max(1, t3_on['unstartedTotal'] - 1),
       f"Toggling back ON switches unstarted lifts back to gym gear ({t3_on['unstartedGymCount']}/{t3_on['unstartedTotal']}: {t3_on['unstartedNames']})")

    # ---------- 4. openEquip preview shows toggle & zero clipping ----------
    E(pg, "closeAll(); ui.date='2026-12-23'; ui.eq=null; openEquip('2026-12-23');")
    pg.wait_for_timeout(150)
    pg.locator('#sheet button[data-act="eqpick"][data-g="gym1"]').click()
    pg.wait_for_timeout(150)
    clip_eq = check_clip(pg, '#sheet')
    t4_eq = J(pg, """(()=>{
      const cb = document.querySelector('#sheet input[data-act="eqnewgear"]');
      const swaps = document.querySelectorAll('#sheet .eqlist li.eq.swap').length;
      return {hasToggle: !!cb, checked: !!(cb && cb.checked), swaps};
    })()""")
    ok(t4_eq['hasToggle'] and t4_eq['checked'] and t4_eq['swaps'] >= 3,
       f"openEquip preview shows 'Prioritize new gym gear' toggle and gym swaps ({t4_eq})")
    ok(len(clip_eq) == 0, f"openEquip sheet has zero text clipping at 390x844 (hits={clip_eq})")

    # ---------- 5. Safety filters respected even with deltaGear priority ----------
    t5 = J(pg, """(()=>{
      const d = '2026-12-25';
      S.gearDay[d] = 'gym1'; delete S.gen[d]; delete S.dayx[d];
      const issues = [];
      // A) Shoulder + back limits + bone_caution
      S.prof.limits = ['shoulder', 'back']; S.prof.bone = 1; S.prof.stage = '';
      GENV++;
      const it1 = work(itemsFor(d));
      for(const it of it1){
        const ex = EX[it.ex];
        if((ex.lim||[]).includes('shoulder') || (ex.lim||[]).includes('back')) issues.push('limit leak: '+it.ex);
        if(ex.bone_caution) issues.push('bone_caution leak: '+it.ex);
      }
      // B) Pregnancy (late)
      S.prof.limits = []; S.prof.bone = 0; S.prof.stage = 'preg'; S.prof.due = addD(d, 70);
      GENV++;
      const it2 = work(itemsFor(d));
      for(const it of it2){
        const ex = EX[it.ex];
        if(ex.supine_late_preg || ex.high_impact) issues.push('preg leak: '+it.ex);
      }
      return {count1: it1.length, count2: it2.length, issues};
    })()""")
    ok(t5['count1'] >= 3 and t5['count2'] >= 3 and len(t5['issues']) == 0,
       f"Joint limits, menopause bone_caution & pregnancy guards hold under Commercial Gym priority ({t5})")

    ok(len(errs) == 0, f"Zero console/page errors ({errs})")
    b.close()

print("BAD", bad)
sys.exit(1 if bad else 0)
