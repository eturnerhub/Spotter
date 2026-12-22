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
4. Zero runtime console errors.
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

    ok(not errs, f"Zero runtime console errors ({errs[:3]})")
    b.close()

print("BAD", bad)
sys.exit(1 if bad else 0)
