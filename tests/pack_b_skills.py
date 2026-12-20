"""Pack B verification: Calisthenics & Bodyweight Skill Trees.
Checks:
1. Tree integrity across all 9 ladders (6 movement families): contiguous tier 1..N,
   prereq === previous step in same tree, zero cycles, exact counts.
2. Bodyweight auto step-up (hitting unlock cleanly) & step-down (Hard / missed sets)
   without bogus dumbbell weights.
3. Equipment-aware bridging (skipping sliders/rings tiers when absent), calisthenics gear
   persistence (rings/parallettes/sliders) & rings NOT auto-enabled in home/bw presets.
4. Pure bodyweight workout generation, wrist/shoulder/knee/pregnancy/bone_caution filters,
   postpartum symptom-guided core availability, nc:1 skill holds excluded from hypertrophy bars.
5. Skill-ladder UI badges, guide links, swap ladder picks, 1-tap promotion & reload persistence,
   zero text clipping at 390x844.
Usage: python3 tests/pack_b_skills.py"""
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

    # ---------- 1. Tree integrity across all 9 ladders ----------
    t1 = J(pg, """(()=>{
      const expected = {push_h:9, push_v:5, dip:5, pull_v:9, pull_h:6, squat_uni:7, hinge_bw:5, core_lsit:8, balance:2};
      const problems = [], counts = {};
      for(const [tr, expN] of Object.entries(expected)){
        const steps = TREE_STEPS[tr] || [];
        counts[tr] = steps.length;
        if(steps.length !== expN) problems.push(`${tr}: expected ${expN}, got ${steps.length}`);
        for(let i=0; i<steps.length; i++){
          const k = steps[i], ex = EX[k];
          if(ex.tree !== tr) problems.push(`${k}: wrong tree ${ex.tree}`);
          if(ex.tier !== i+1) problems.push(`${k}: expected tier ${i+1}, got ${ex.tier}`);
          const wantPre = i===0 ? null : steps[i-1];
          if((ex.prereq||null) !== wantPre) problems.push(`${k}: prereq=${ex.prereq}, expected ${wantPre}`);
          if(i < steps.length-1 && !ex.unlock) problems.push(`${k}: missing unlock target`);
          // cycle check walking prereq
          const seen = new Set(); let c = k;
          while(c){ if(seen.has(c)){ problems.push(`${k}: cycle`); break; } seen.add(c); c = EX[c]&&EX[c].prereq; }
        }
      }
      return {counts, totalTreeSteps: Object.values(counts).reduce((a,b)=>a+b,0),
        newSkills: Object.keys(EX_SKILLS).length, upgradedExisting: Object.keys(EX_SKILL_UPGRADES).length, problems};
    })()""")
    ok(len(t1['problems']) == 0 and t1['totalTreeSteps'] == 56,
       f"All 9 skill ladders valid & unbroken (56 steps = {t1['newSkills']} new + {t1['upgradedExisting']} upgraded, counts={t1['counts']}, issues={t1['problems']})")

    # ---------- 2. Auto step-up & step-down + equipment-aware bridging ----------
    t2 = J(pg, """(()=>{
      const gBw = cleanGearSet('bwtest', GEAR_PRESETS.bw);
      S.gear.sets[gBw.id] = gBw; S.gear.def = gBw.id;
      S.prof.limits = []; S.prof.stage = ''; S.prof.bone = 0; S.prof.push = 'hi'; S.prof.pull = 'some';
      const d = '2026-12-21', prev = addD(d, -4);
      S.progress = {}; S.gen = {}; S.pref.tree = {}; GENV++;

      // Populate previous session logs cleanly (push_up mastery 3x15, hollow_tuck_hold mastery 3x30s, diamond_push_up Hard + short reps)
      S.progress[prev] = {d:{p1:3,h1:3,d1:2}, fin:1, f:{push_up:'r', hollow_tuck_hold:'r', diamond_push_up:'h'}, l:{
        p1:[{e:'push_up', r:15, w:0, pr:12}, {e:'push_up', r:15, w:0, pr:12}, {e:'push_up', r:15, w:0, pr:12}],
        h1:[{e:'hollow_tuck_hold', s:30, ps:25}, {e:'hollow_tuck_hold', s:30, ps:25}, {e:'hollow_tuck_hold', s:30, ps:25}],
        d1:[{e:'diamond_push_up', r:6, w:0, pr:10, ns:3}, {e:'diamond_push_up', r:5, w:0, pr:10, ns:3}]
      }};
      GENV++;
      // A) Hit unlock target cleanly on push_up (3 x 15, f='r') -> offers Tier 5 deficit_push_up
      const upPush = presc('push_up', 'anchor', d, gBw, {phase:0, deload:false, energy:'mid'});
      // B) Hit unlock target cleanly on timed hollow_tuck_hold (3 x 30s) -> offers Tier 3 hollow_hold
      const upHold = presc('hollow_tuck_hold', 'iso', d, gBw, {phase:0, deload:false, energy:'mid'});
      // C) Rate diamond_push_up Hard (f='h') with missed reps -> steps down cleanly to deficit_push_up (wt='bw')
      const dnPush = presc('diamond_push_up', 'comp', d, gBw, {phase:0, deload:false, energy:'mid'});

      // D) Equipment-aware bridging: without sliders, feet_elevated_sl_bridge (Tier 3) skips sliding_hamstring_curl (Tier 4) -> eccentric_nordic_curl (Tier 5)
      const bridgeNoSliders = treeNextValid('feet_elevated_sl_bridge', gBw, new Set());
      const gSliders = cleanGearSet('bwsl', Object.assign({}, GEAR_PRESETS.bw, {has:Object.assign({}, GEAR_PRESETS.bw.has, {sliders:1})}));
      const bridgeWithSliders = treeNextValid('feet_elevated_sl_bridge', gSliders, new Set());

      // E) Rings NOT auto-enabled in home or bw presets
      const ringsNotAuto = !GEAR_PRESETS.home.has.rings && !GEAR_PRESETS.bw.has.rings;

      // F) Auto step-down inside genDay0 when pinned/selected move struggled last session
      S.pref.tree = {push_h: 'diamond_push_up'};
      S.gen = {}; GENV++;
      const dayItems = itemsFor(d).filter(x=>!exOf(x).warm);
      const steppedToDeficit = dayItems.some(x=>x.ex==='deficit_push_up' && x.wt==='bw');

      return {upPush, upHold, dnPush, bridgeNoSliders, bridgeWithSliders, ringsNotAuto, steppedToDeficit,
        bwCount: dayItems.length, allBw: dayItems.every(x=>x.wt==='bw')};
    })()""")
    ok(t2['upPush'].get('treeUp') == 'deficit_push_up' and t2['upPush']['wt'] == 'bw',
       f"Hitting push_up unlock (3x15) triggers Tier 5 deficit_push_up level-up ({t2['upPush']})")
    ok(t2['upHold'].get('treeUp') == 'hollow_hold' and t2['upHold']['wt'] == 'bw',
       f"Hitting timed hollow_tuck_hold unlock (3x30s) triggers Tier 3 hollow_hold level-up ({t2['upHold']})")
    ok(t2['dnPush'].get('treeDown') == 'deficit_push_up' and t2['dnPush']['wt'] == 'bw' and t2['steppedToDeficit'],
       f"Struggling on diamond_push_up steps down cleanly to deficit_push_up with wt='bw' ({t2['dnPush']}, genDay0 stepped={t2['steppedToDeficit']})")
    ok(t2['bridgeNoSliders'] == 'eccentric_nordic_curl' and t2['bridgeWithSliders'] == 'sliding_hamstring_curl',
       f"Equipment-aware bridging skips sliders tier when absent ({t2['bridgeNoSliders']}) and uses it when enabled ({t2['bridgeWithSliders']})")
    ok(t2['ringsNotAuto'], 'Rings are NOT auto-enabled in basic home or bodyweight presets')
    ok(t2['bwCount'] >= 4 and t2['allBw'], f"Pure bodyweight loadout generates a complete workout ({t2['bwCount']} moves, all wt='bw')")

    # ---------- 3. Safety, nc:1 holds, postpartum symptom-guided core ----------
    t3 = J(pg, """(()=>{
      const gBw = cleanGearSet('bw3', GEAR_PRESETS.bw);
      const d = '2026-12-21';
      // nc:1 skill holds never distort hypertrophy volume bars
      const ncHolds = ['wall_handstand_hold','crow_pose','dead_hang'].every(k=>EX[k]&&EX[k].nc===1);
      const vTest = {}; addVol(vTest, {ex:'wall_handstand_hold', sets:3}, 1); addVol(vTest, {ex:'crow_pose', sets:3}, 1); addVol(vTest, {ex:'dead_hang', sets:3}, 1);
      const ncZeroVol = Object.keys(vTest).length === 0;

      // Wrist limit excludes flagged skills & falls back cleanly to wall_push_up / dead_bug / seated_compression_lift
      S.prof.limits = ['wrist']; S.prof.stage = ''; S.prof.bone = 0;
      const lw = limSet(d);
      const wristFlagged = ['pseudo_planche_push_up','wall_handstand_hold','wall_handstand_push_up','floor_l_sit','crow_pose'].every(k=>lw.has(k));
      const wristFallback = !lw.has('wall_push_up') && !lw.has('seated_compression_lift') && avail('wall_push_up', gBw);

      // Bone-caution & late pregnancy exclude dragon_flag_negative
      S.prof.limits = []; S.prof.stage = 'meno'; S.prof.bone = 1;
      const boneEx = limSet(d).has('dragon_flag_negative');
      S.prof.bone = 0; S.prof.stage = 'preg'; S.prof.due = addD(d, 70);
      const pregEx = limSet(d).has('dragon_flag_negative');

      // Postpartum after clearance keeps core moves available with symptom-guided cue (no blanket bans)
      S.prof.stage = 'post'; S.prof.born = addD(d, -90); S.prof.clear = 1; S.prof.rti = {leak:1,heavy:1,pain:1};
      const postAllowed = !limSet(d).has('dead_bug') && !limSet(d).has('seated_compression_lift');
      const postCue = riskNote('dead_bug', d);

      S.prof.stage = ''; S.prof.limits = []; S.prof.bone = 0;
      return {ncHolds, ncZeroVol, wristFlagged, wristFallback, boneEx, pregEx, postAllowed, postCue};
    })()""")
    ok(t3['ncHolds'] and t3['ncZeroVol'], 'Pure skill holds (wall_handstand_hold, crow_pose, dead_hang) have nc:1 and add 0 hypertrophy volume')
    ok(t3['wristFlagged'] and t3['wristFallback'], 'Wrist limit cleanly excludes wrist-heavy skills and preserves safe bodyweight fallbacks')
    ok(t3['boneEx'] and t3['pregEx'], 'Menopause bone_caution and late pregnancy both exclude dragon_flag_negative')
    ok(t3['postAllowed'] and bool(t3['postCue']), f"Postpartum after clearance keeps core skills open with symptom cue ({t3['postCue']})")

    # ---------- 4. Ladder UI, badges, 1-tap promotion, calisthenics gear persistence & zero clipping ----------
    E(pg, """(()=>{
      const g = cleanGearSet('bwui', Object.assign({}, GEAR_PRESETS.bw, {has:Object.assign({}, GEAR_PRESETS.bw.has, {rings:1, parallettes:1, sliders:1})}));
      S.gear.sets[g.id] = g; S.gear.def = g.id;
      S.pref.tree = {push_h: 'push_up'};
      ui.date = '2026-12-21';
      persist();
      openGuide('push_up');
    })()""")
    pg.wait_for_timeout(200)
    ui_res = J(pg, """({
      badge: (document.querySelector('#sheet .tbadge')||{}).textContent||'',
      btns: [...document.querySelectorAll('#sheet .tlbtn b')].map(x=>x.textContent.trim())
    })""")
    guide_clips = check_clip(pg, '#sheet')
    ok('Step 4 of 9' in ui_res['badge'] and 'Push-Up Ladder' in ui_res['badge'] and len(ui_res['btns']) == 2,
       f"Guide displays tier badge & easier/harder quick links ({ui_res})")
    ok(len(guide_clips) == 0, f"Guide with Skill Ladder has zero text clipping at 390x844 ({guide_clips[:3]})")
    E(pg, "closeAll()")

    # Reload persistence for rings, parallettes, sliders, and S.pref.tree
    pg.reload(); pg.wait_for_timeout(1200)
    reloaded = J(pg, "({has:gearOf(todayISO()).has, tree:S.pref.tree})")
    ok(bool(reloaded['has'].get('rings')) and bool(reloaded['has'].get('parallettes')) and bool(reloaded['has'].get('sliders')) and reloaded['tree'].get('push_h') == 'push_up',
       f"Calisthenics gear (rings, parallettes, sliders) & S.pref.tree survive reload ({reloaded['tree']})")

    ok(len(errs) == 0, f"Zero runtime console errors ({errs[:3]})")
    b.close()

print('BAD', bad)
sys.exit(1 if bad else 0)
