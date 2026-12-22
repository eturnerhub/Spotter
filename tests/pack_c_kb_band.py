"""Pack C verification: Kettlebells & Resistance Bands (src/data_kb_band.js).
Checks:
1. Station `zone` enum compliance across all 36 Pack C moves (28 new + 8 upgraded),
   `portable: 1` & non-weighted safety on all 15 band staples, and `nc: 1` zero-volume check
   on ballistic/skill KB drills.
2. 'Travel / Bands Only' loadout preset (and 1-tap openEquip button) generates a balanced
   full-body session with zero numeric/dumbbell weights leaking onto band moves (including
   after swapping directly from a loaded DB lift).
3. Kettlebell load-scaling handles single ('one') vs pair ('pair') bells, snaps down to
   realistic 4 kg / ~8-10 lb steps or user-owned KB weights (which survive reload), applies
   conservative first-exposure scaling for ballistic/skill moves, and enforces pw:1 5-8 rep cap.
4. Safety filters (bone_caution, late pregnancy, wrist/shoulder/back limits) exclude flagged
   Pack C moves cleanly while preserving valid swaps, and seated-capable band moves carry seated_ok:1.
5. Zero text clipping at 390x844 and zero runtime console errors.
Usage: python3 tests/pack_c_kb_band.py"""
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

    # ---------- 1. Pack C zone, portable, nc:1, and Batch 3 metadata audit ----------
    t1 = J(pg, """(()=>{
      const packC = [...Object.keys(EX_KB_BAND), ...Object.keys(EX_KB_BAND_UPGRADES)];
      const zoneSet = new Set(ZONES);
      const badZone = [], badBand = [], badSeated = [];
      const bands = packC.filter(k => EX[k].eq === 'band');
      const kbs = packC.filter(k => (NEED[k]||{}).load === 'kb');
      for(const k of packC){
        const ex = EX[k];
        if(!zoneSet.has(ex.zone)) badZone.push(k+':'+ex.zone);
      }
      for(const k of bands){
        const ex = EX[k], nd = NEED[k]||{};
        if(ex.zone !== 'floor' || ex.portable !== 1 || nd.load || ex.def.wt !== 'bw') badBand.push(k);
      }
      const seatedReq = ['band_pull_apart','band_face_pull','band_external_rotation','band_chest_press',
        'band_row','band_lat_pulldown','band_press','band_curl','band_triceps_pushdown','band_pallof_press'];
      for(const k of seatedReq) if(!(EX[k] && EX[k].inc && EX[k].inc.seated_ok === 1)) badSeated.push(k);

      // nc:1 ballistic/skill KB drills must add 0 to weekly hypertrophy volume bars
      const ncIds = ['kb_swing','kb_single_arm_swing','kb_snatch','kb_turkish_get_up','kb_halo'];
      const ncOk = ncIds.every(k => EX[k] && EX[k].nc === 1);
      const vTest = {}; for(const k of ncIds) addVol(vTest, {ex:k, sets:3}, 1);
      const ncZeroVol = Object.keys(vTest).length === 0;

      return {
        newCount: Object.keys(EX_KB_BAND).length,
        upCount: Object.keys(EX_KB_BAND_UPGRADES).length,
        kbCount: kbs.length, bandCount: bands.length,
        badZone, badBand, badSeated, ncOk, ncZeroVol
      };
    })()""")
    ok(t1['newCount'] == 28 and t1['upCount'] == 8 and t1['kbCount'] == 21 and t1['bandCount'] == 15,
       f"Pack C catalog complete: {t1['newCount']} new + {t1['upCount']} upgraded ({t1['kbCount']} KB + {t1['bandCount']} Band)")
    ok(len(t1['badZone']) == 0, f"Every Pack C move carries a valid canonical station zone ({t1['badZone']})")
    ok(len(t1['badBand']) == 0, f"All 15 band staples are zone:'floor', portable:1, non-weighted ({t1['badBand']})")
    ok(len(t1['badSeated']) == 0, f"All 10 seated-capable band staples carry seated_ok:1 ({t1['badSeated']})")
    ok(t1['ncOk'] and t1['ncZeroVol'], "Ballistic/skill KB drills (swing, single-arm swing, snatch, TGU, halo) are nc:1 and add 0 hypertrophy volume")

    # ---------- 2. Travel / Bands Only preset + zero weight leak onto bands ----------
    t2 = J(pg, """(()=>{
      const gTrv = cleanGearSet('trv1', GEAR_PRESETS.travel);
      S.gear.sets = { trv1: gTrv }; S.gear.def = 'trv1';
      S.gearDay = {}; S.dayx = {}; S.gen = {}; S.subs = {}; S.sore = {};
      S.prof.days = 3; S.prof.dow = [0, 2, 4]; S.prof.mins = 45; S.prof.limits = []; S.prof.stage = ''; S.prof.bone = 0;
      const d = '2026-12-21'; ui.date = d; S.progress = {}; GENV++;
      const items = work(itemsFor(d));
      const allBwWt = items.every(x => x.wt === 'bw');
      const hasBandMove = items.some(x => EX[x.ex].eq === 'band');
      // Swap directly from a 35 lb DB bench press into band_chest_press -> wt MUST become 'bw' (never 35!)
      const swapped = swapItem({id:'swb001', ex:'db_bench_press', sets:3, reps:10, wt:'35'}, 'band_chest_press', d);
      // mkItem and fitGear also strip bogus weights on band moves
      const mkCleaned = mkItem({id:'mkb001', ex:'band_row', sets:3, reps:12, wt:'40'});
      const fitted = fitGear({id:'fgb001', ex:'band_curl', sets:3, reps:12, wt:'25'}, gTrv, new Set(), new Set(), d);
      return {
        hasOut: !!gTrv.has.out, hasBands: !!gTrv.has.bands,
        count: items.length, names: items.map(x => EX[x.ex].name),
        allBwWt, hasBandMove,
        swappedWt: swapped.wt, mkWt: mkCleaned.wt, fittedWt: fitted.wt
      };
    })()""")
    ok(t2['hasOut'] and t2['hasBands'] and t2['count'] >= 4 and t2['allBwWt'],
       f"Travel / Bands Only generates a full balanced non-weighted session ({t2['count']} moves: {t2['names']})")
    ok(t2['swappedWt'] == 'bw' and t2['mkWt'] == 'bw' and t2['fittedWt'] == 'bw',
       f"Zero numeric/dumbbell weight leak onto band moves (swap={t2['swappedWt']}, mkItem={t2['mkWt']}, fitGear={t2['fittedWt']})")

    # ---------- 3. Kettlebell load scaling (one vs pair, increments, owned KB, ballistic cap, pw:1 5-8 cap) ----------
    t3 = J(pg, """(()=>{
      const d = '2026-12-21', prev = addD(d, -4);
      const gKB = cleanGearSet('kbstd', {name:'KB Gym', icon:'home', has:{kb:1, kettlebell:1, out:1}, db:[]});
      const gOwned = cleanGearSet('kbown', {name:'Home KBs', icon:'home', has:{kb:1, kettlebell:1, out:1}, db:[], kb:[18, 26, 35, 53]});
      S.gear.sets = { kbstd: gKB, kbown: gOwned }; S.gear.def = 'kbown';
      S.prof.exp = 'reg'; S.prof.limits = []; S.prof.stage = ''; S.prof.bone = 0;
      S.progress = {};
      // Seed a heavy barbell squat (225 lb) and top-bell KB swing (53 lb x 8, Easy) to test conservative ballistic scaling & pw:1 rep cap
      S.progress[prev] = {d:{log201:3,log202:3,log203:3}, fin:1, f:{kb_swing:'e', kb_snatch:'e'}, l:{
        log201:[{e:'back_squat', r:8, w:225}, {e:'back_squat', r:8, w:225}, {e:'back_squat', r:8, w:225}],
        log202:[{e:'kb_swing', r:8, w:53, pr:8}, {e:'kb_swing', r:8, w:53, pr:8}, {e:'kb_swing', r:8, w:53, pr:8}],
        log203:[{e:'kb_snatch', r:8, w:53, pr:8}, {e:'kb_snatch', r:8, w:53, pr:8}, {e:'kb_snatch', r:8, w:53, pr:8}]
      }};
      GENV++; persist();

      // A) Single-KB vs Pair-KB load scaling on standard KB ladder
      const oneGob = presc('kb_goblet_squat', 'anchor', d, gKB, {phase:0, deload:false, energy:'mid'});
      const pairSq = presc('kb_double_front_squat', 'anchor', d, gKB, {phase:0, deload:false, energy:'mid'});
      const pairFl = presc('kb_floor_press', 'anchor', d, gKB, {phase:0, deload:false, energy:'mid'});

      // B) Snapping down to user's owned KB bells [18, 26, 35, 53]
      const ownGob = presc('kb_goblet_squat', 'anchor', d, gOwned, {phase:0, deload:false, energy:'mid'});
      const ownOhp = presc('kb_single_arm_ohp', 'comp', d, gOwned, {phase:0, deload:false, energy:'mid'});

      // C) Conservative first-exposure ballistic/skill scaling (heavy 225 lb squat must NOT yield wild starting TGU or clean!)
      const firstTgu = presc('kb_turkish_get_up', 'iso', d, gKB, {phase:0, deload:false, energy:'mid'});
      const firstClean = presc('kb_clean', 'comp', d, gKB, {phase:0, deload:false, energy:'mid'});

      // D) pw:1 crisp-rep cap (5-8 reps) even when at top owned bell (53 lb) and rated Easy
      const topSwing = presc('kb_swing', 'anchor', d, gOwned, {phase:0, deload:false, energy:'mid'});
      const topSnatch = presc('kb_snatch', 'comp', d, gOwned, {phase:0, deload:false, energy:'mid'});

      return {
        kbLadderLb: LADDER.kb.lb, kbLadderKg: LADDER.kb.kg,
        oneGob, pairSq, pairFl, ownGob, ownOhp, firstTgu, firstClean, topSwing, topSnatch
      };
    })()""")
    ok(all(float(x['wt']) in t3['kbLadderLb'] for x in [t3['oneGob'], t3['pairSq'], t3['pairFl'], t3['firstTgu'], t3['firstClean']]),
       f"Standard KB weights snap cleanly to realistic 4 kg / ~8-10 lb KB ladder ({t3['oneGob']['wt']}, {t3['pairSq']['wt']}, {t3['pairFl']['wt']})")
    ok(float(t3['pairSq']['wt']) <= float(t3['oneGob']['wt']) and float(t3['pairSq']['wt']) >= 15,
       f"Pair-KB squat weight per bell ({t3['pairSq']['wt']} lb each) scales properly vs single-KB goblet ({t3['oneGob']['wt']} lb)")
    ok(float(t3['ownGob']['wt']) in [18, 26, 35, 53] and float(t3['ownOhp']['wt']) in [18, 26, 35, 53],
       f"Owned kettlebell array [18,26,35,53] snaps cleanly (goblet={t3['ownGob']['wt']}, ohp={t3['ownOhp']['wt']})")
    ok(float(t3['firstTgu']['wt']) <= 25 and float(t3['firstClean']['wt']) <= 35,
       f"Ballistic/skill first-exposure scaling stays conservative despite 225 lb squat log (TGU={t3['firstTgu']['wt']} lb, clean={t3['firstClean']['wt']} lb)")
    ok(5 <= t3['topSwing']['reps'] <= 8 and 5 <= t3['topSnatch']['reps'] <= 8 and 5 <= t3['firstClean']['reps'] <= 8,
       f"pw:1 loaded power moves stay strictly capped at 5-8 crisp reps even at heaviest owned bell (swing={t3['topSwing']['reps']}, snatch={t3['topSnatch']['reps']}, clean={t3['firstClean']['reps']})")

    # Verify owned KB array survives full reload (sanitize() whitelist check)
    pg.reload(); pg.wait_for_timeout(700)
    kb_reloaded = J(pg, "S.gear.sets.kbown && S.gear.sets.kbown.kb")
    ok(kb_reloaded == [18, 26, 35, 53], f"Owned kettlebell weights survive full page reload ({kb_reloaded})")

    # ---------- 4. Safety filters (bone_caution, late pregnancy, wrist/shoulder/back) & valid swaps ----------
    t4 = J(pg, """(()=>{
      const d = '2026-12-21';
      const gAll = cleanGearSet('kbb1', {name:'KB+Bands', icon:'home', has:{kb:1, kettlebell:1, bands:1, out:1}, db:[]});
      S.gear.sets.kbb1 = gAll; S.gear.def = 'kbb1';

      // A) Menopause bone_caution excludes kb_windmill & band_woodchopper, preserves band_pallof_press & kb_suitcase_carry
      S.prof.limits = []; S.prof.stage = 'meno'; S.prof.bone = 1;
      const lb = limSet(d);
      const boneEx = lb.has('kb_windmill') && lb.has('band_woodchopper');
      const boneKeep = !lb.has('band_pallof_press') && !lb.has('kb_suitcase_carry');

      // B) Late pregnancy excludes kb_floor_press, kb_turkish_get_up, band_glute_bridge; keeps band_chest_press & band_lateral_walk
      S.prof.bone = 0; S.prof.stage = 'preg'; S.prof.due = addD(d, 70);
      const lp = limSet(d);
      const pregEx = lp.has('kb_floor_press') && lp.has('kb_turkish_get_up') && lp.has('band_glute_bridge');
      const pregKeep = !lp.has('band_chest_press') && !lp.has('band_lateral_walk');

      // C) Wrist + shoulder limits exclude kb_snatch & kb_clean while leaving valid band/KB alternatives
      S.prof.stage = ''; S.prof.limits = ['wrist', 'shoulder'];
      const lws = limSet(d);
      const wsEx = lws.has('kb_snatch') && lws.has('kb_clean');
      const swAlts = alts('kb_clean', 5, lws, gAll, d).map(x => x[0]);

      S.prof.limits = [];
      return {boneEx, boneKeep, pregEx, pregKeep, wsEx, swAlts};
    })()""")
    ok(t4['boneEx'] and t4['boneKeep'], "Menopause bone_caution excludes kb_windmill & band_woodchopper while preserving band_pallof_press & kb_suitcase_carry")
    ok(t4['pregEx'] and t4['pregKeep'], "Late pregnancy excludes supine Pack C moves while preserving standing band_chest_press & band_lateral_walk")
    ok(t4['wsEx'] and len(t4['swAlts']) >= 2, f"Wrist/shoulder limits exclude kb_snatch & kb_clean and preserve valid swaps ({t4['swAlts'][:3]})")

    # ---------- 5. 1-tap '+ Travel / Bands Only' in openEquip UI + zero text clipping ----------
    E(pg, """(()=>{
      const gHome = cleanGearSet('h01', GEAR_PRESETS.home);
      S.gear.sets = { h01: gHome }; S.gear.def = 'h01';
      S.gearDay = {}; S.gen = {}; ui.date = '2026-12-21'; ui.eq = null;
      persist();
      openEquip('2026-12-21');
    })()""")
    pg.wait_for_timeout(150)
    clip_eq = check_clip(pg, '#sheet')
    has_btn = pg.locator('#sheet button[data-act="eqtravel"]').count() == 1
    if has_btn:
        pg.locator('#sheet button[data-act="eqtravel"]').click()
        pg.wait_for_timeout(150)
    eq_after = J(pg, "({hasTrv: Object.values(S.gear.sets).some(x=>x.name==='Travel / Bands Only'), sel: ui.eq && S.gear.sets[ui.eq.g] && S.gear.sets[ui.eq.g].name})")
    clip_eq2 = check_clip(pg, '#sheet')
    ok(has_btn and eq_after['hasTrv'] and eq_after['sel'] == 'Travel / Bands Only',
       f"1-tap '+ Travel / Bands Only' preset button works in openEquip ({eq_after})")
    ok(len(clip_eq) == 0 and len(clip_eq2) == 0, f"openEquip with Travel / Bands Only has zero text clipping at 390x844 ({clip_eq}, {clip_eq2})")

    ok(len(errs) == 0, f"Zero runtime console errors ({errs[:3]})")
    b.close()

print("BAD", bad)
sys.exit(1 if bad else 0)
