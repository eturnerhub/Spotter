"""Pack D verification: Cardio Machines, Turf Conditioning & Recovery (src/data_cardio_rec.js).
Checks:
1. All Pack D entries carry valid canonical `zone`, `kind`, 2024 Compendium `met`, `nc: 1`
   (zero hypertrophy volume inflation), proper Commercial Gym gear coverage, and zero
   stretches containing 'switch sides halfway'.
2. Logging a 30-minute Zone 2 cardio machine session (incline_treadmill_walk, 1800s) survives
   sanitize() and full reload intact, adds zero fake hypertrophy lifting sets, credits 30
   weekly cardio minutes, and nudges daily MET fueling & hydration accurately.
3. Pregnancy mode completely hides/blocks sauna_session, cold_plunge, rec_sauna, rec_ice_bath
   across limSet(), Finish screen (recAfter), Recovery hub (recTherm), and Library (libResults);
   late pregnancy also blocks legs_up_the_wall and high_impact cardio/turf moves.
4. Knee-limited, menopause bone_caution, and capability-first joint-cushion profiles on a
   Commercial Gym loadout cleanly select low-impact cardio machines (incline_treadmill_walk,
   elliptical_cruise, spin_bike_z2, recumbent_bike_flush, rower_z2, backward_sled_drag)
   instead of running or box jumps; maxSec caps hold on high-impact/interval/turf drills while
   steady-state cardio stays valid up to 3600s (60 min).
5. Zero runtime console errors.
Usage: python3 tests/pack_d_cardio_rec.py"""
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

    # ---------- 1. Pack D schema, zone, kind, met, nc:1, gym gear & stretch cue audit ----------
    t1 = J(pg, """(()=>{
      const allD = [...Object.keys(EX_CARDIO_REC), ...Object.keys(EX_CARDIO_REC_UPGRADES)];
      const zoneSet = new Set(ZONES), kindSet = new Set(EX_KINDS);
      const badZone = [], badKind = [], badMet = [], badNc = [], badStretchTxt = [];
      const vTest = {};
      for(const k of allD){
        const ex = EX[k];
        if(!zoneSet.has(ex.zone)) badZone.push(k);
        if(!kindSet.has(ex.kind)) badKind.push(k);
        if(!(ex.met > 0 && ex.met <= 20)) badMet.push(k);
        if(!ex.nc) badNc.push(k);
        addVol(vTest, {ex:k, sets:3}, 1);
        const txt = JSON.stringify([ex.tempo, ex.setup, ex.cues, ex.steps]).toLowerCase();
        if(/switch sides halfway|swap sides halfway/.test(txt)) badStretchTxt.push(k);
      }
      // Verify Commercial Gym preset enables all commercial cardio & turf gear
      const gGym = GEAR_PRESETS.gym.has;
      const reqGear = ['treadmill','stair_climber','elliptical','rower','bike','skierg','sled','ropes','foam_roller'];
      const missingGymGear = reqGear.filter(k => !gGym[k]);
      return {
        newCount: Object.keys(EX_CARDIO_REC).length,
        upCount: Object.keys(EX_CARDIO_REC_UPGRADES).length,
        totalCatalog: Object.keys(EX).length,
        badZone, badKind, badMet, badNc, ncZeroVol: Object.keys(vTest).length === 0,
        badStretchTxt, missingGymGear
      };
    })()""")
    ok(t1['newCount'] == 44 and t1['upCount'] == 29 and t1['totalCatalog'] >= 370,
       f"Pack D complete: {t1['newCount']} new + {t1['upCount']} upgraded (total catalog = {t1['totalCatalog']} unique moves)")
    ok(not t1['badZone'] and not t1['badKind'] and not t1['badMet'],
       f"All Pack D moves carry valid zone, kind & 2024 Compendium MET ({t1['badZone']}, {t1['badKind']}, {t1['badMet']})")
    ok(not t1['badNc'] and t1['ncZeroVol'], "All Pack D cardio/conditioning/recovery moves have nc:1 and add 0 hypertrophy lifting sets")
    ok(not t1['badStretchTxt'], f"No Pack D stretch/mobility entry says 'switch sides halfway' ({t1['badStretchTxt']})")
    ok(not t1['missingGymGear'], f"Commercial Gym loadout enables all commercial cardio & turf gear ({t1['missingGymGear']})")

    # ---------- 2. 30-min Zone 2 cardio session: reload persistence, zero lifting volume, weekly cardio + MET fueling ----------
    t2_before = J(pg, """(()=>{
      const d = todayISO();
      const gGym = cleanGearSet('gymd1', GEAR_PRESETS.gym);
      S.gear.sets = { gymd1: gGym }; S.gear.def = 'gymd1';
      S.progress = {}; S.acts = {}; S.prof.cardio = 'off'; S.prof.stage = ''; S.prof.bone = 0; S.prof.limits = [];
      GENV++; persist();
      const ft0 = foodTargets(d);
      const cw0 = Math.round(cardioWeek(wkStart(d)) / 60);
      // Log a 30-minute (1800s) Zone 2 incline treadmill walk
      S.progress[d] = {d:{crd001:1}, fin:1, l:{crd001:[{e:'incline_treadmill_walk', s:1800, ps:1800}]}};
      snapVol(d); GENV++; persist();
      const ft1 = foodTargets(d);
      const cw1 = Math.round(cardioWeek(wkStart(d)) / 60);
      const cf = cardioFuel(d);
      const volSum = Object.values(S.progress[d].v || {}).reduce((a,b)=>a+b, 0);
      return {d, cal0:ft0.cal, cal1:ft1.cal, water0:ft0.water, water1:ft1.water, cw0, cw1, cf, volSum};
    })()""")
    ok(t2_before['volSum'] == 0, f"30-min Zone 2 cardio session adds ZERO fake hypertrophy lifting sets (vol={t2_before['volSum']})")
    ok(t2_before['cw1'] - t2_before['cw0'] == 30, f"30-min Zone 2 cardio session credits +30 weekly cardio minutes ({t2_before['cw0']} -> {t2_before['cw1']} min)")
    ok(t2_before['cf']['kcal'] >= 150 and t2_before['cal1'] > t2_before['cal0'] and t2_before['water1'] > t2_before['water0'],
       f"2024 Compendium MET fueling nudges daily calories (+{t2_before['cf']['kcal']} kcal: {t2_before['cal0']} -> {t2_before['cal1']}) and hydration ({t2_before['water0']} -> {t2_before['water1']} L)")

    # Reload and confirm 30-minute (1800s) cardio log survives sanitize() intact
    pg.reload(); pg.wait_for_timeout(700)
    t2_after = J(pg, """(()=>{
      const d = todayISO();
      const lg = S.progress[d] && S.progress[d].l && S.progress[d].l.crd001 && S.progress[d].l.crd001[0];
      return {lg, cw: Math.round(cardioWeek(wkStart(d))/60), cf: cardioFuel(d)};
    })()""")
    ok(t2_after['lg'] and t2_after['lg'].get('e') == 'incline_treadmill_walk' and t2_after['lg'].get('s') == 1800 and t2_after['cw'] >= 30,
       f"30-minute Zone 2 cardio session survives sanitize() & reload intact ({t2_after['lg']}, cw={t2_after['cw']} min)")

    # ---------- 3. Pregnancy mode hides/blocks sauna_session, cold_plunge, legs_up_the_wall & high_impact moves ----------
    t3 = J(pg, """(()=>{
      const d = todayISO();
      const gSpa = cleanGearSet('gymspa', Object.assign({}, GEAR_PRESETS.gym, {has:Object.assign({}, GEAR_PRESETS.gym.has, {sauna:1, coldplunge:1, steam:1, tub:1})}));
      S.gear.sets = { gymspa: gSpa }; S.gear.def = 'gymspa';
      S.prof.stage = 'preg'; S.prof.due = addD(d, 70); S.prof.limits = []; S.prof.bone = 0; S.prof.cardio = 'auto';
      GENV++;
      const lim = limSet(d);
      const blockedTherm = ['sauna_session','cold_plunge','rec_sauna','rec_ice_bath'].every(k => lim.has(k));
      const blockedLateSup = lim.has('legs_up_the_wall');
      const blockedHiImp = ['treadmill_easy_run','treadmill_hill_int','outdoor_tempo_run','box_jump_step_down','jump_rope'].every(k => lim.has(k));
      const finHtml = recAfter([{id:'x1',ex:'db_bench_press',sets:3,reps:10,wt:'20'}], d);
      const thermPick = recTherm(gSpa, lim, 0);
      ui.libAll = true; ui.libQ = ''; ui.libG = '';
      const libHtml = libResults();
      const libHidesTherm = !libHtml.includes('data-guide="sauna_session"') && !libHtml.includes('data-guide="cold_plunge"') && !libHtml.includes('data-guide="rec_sauna"') && !libHtml.includes('data-guide="rec_ice_bath"');
      return {blockedTherm, blockedLateSup, blockedHiImp, finEmpty: finHtml === '', thermPick, libHidesTherm};
    })()""")
    ok(t3['blockedTherm'] and t3['finEmpty'] and t3['thermPick'] is None and t3['libHidesTherm'],
       f"Pregnancy locks sauna_session & cold_plunge across limSet, Finish screen, Recovery hub & Library ({t3})")
    ok(t3['blockedLateSup'] and t3['blockedHiImp'],
       "Late pregnancy blocks legs_up_the_wall and all high_impact cardio/turf moves")

    # ---------- 4. Knee, bone_caution & capability-first low-impact defaults + maxSec caps ----------
    t4 = J(pg, """(()=>{
      const d = '2026-12-23';
      const gGym = cleanGearSet('gymlow', GEAR_PRESETS.gym);
      S.gear.sets = { gymlow: gGym }; S.gear.def = 'gymlow';
      S.prof.cardio = 'auto'; S.prof.stage = ''; S.prof.impactOv = 0;
      const lowSet = new Set(['incline_treadmill_walk','elliptical_cruise','spin_bike_z2','recumbent_bike_flush','rower_z2','skierg_z2','backward_sled_drag','bike_ride','rowing','brisk_walk']);
      const hiSet = new Set(['treadmill_easy_run','treadmill_hill_int','outdoor_tempo_run','box_jump_step_down','jump_rope','easy_jog','high_knees','burpee']);

      // A) Knee limit
      S.prof.limits = ['knee']; S.prof.bone = 0; S.prof.exp = 'reg'; S.body.lb = 175; S.prof.jog = 'twenty'; RXK = '';
      const pickKnee = cardioPick(gGym, RX(), d, 'main');
      const limKnee = limSet(d);
      const kneeBlocksHi = ['treadmill_easy_run','treadmill_hill_int','box_jump_step_down','outdoor_tempo_run','jump_rope'].every(k => limKnee.has(k));

      // B) Menopause + Bone-Caution
      S.prof.limits = []; S.prof.stage = 'meno'; S.prof.bone = 1; RXK = '';
      const pickBone = cardioPick(gGym, RX(), d, 'main');
      const boneBlocksRot = limSet(d).has('med_ball_rot_slam') && limSet(d).has('box_jump_step_down');

      // C) Unconditioned heavier beginner (capability-first joint cushion)
      S.prof.stage = ''; S.prof.bone = 0; S.prof.exp = 'new'; S.prof.jog = 'walk'; S.body.lb = 245; RXK = '';
      const pickCush = cardioPick(gGym, RX(), d, 'main');

      // D) maxSec caps on high-impact / interval / turf drills + 3600s steady-state support
      S.prof.exp = 'reg'; S.prof.jog = 'twenty'; S.body.lb = 175; RXK = '';
      const itSlam = cardioItem('battle_rope_slams', 15, d);
      const itWaves = cardioItem('battle_rope_waves', 15, d);
      const itHill = cardioItem('treadmill_hill_int', 15, d);
      const itSteady = cardioItem('incline_treadmill_walk', 60, d);

      return {
        pickKnee, kneeOk: lowSet.has(pickKnee) && !hiSet.has(pickKnee) && kneeBlocksHi,
        pickBone, boneOk: lowSet.has(pickBone) && !hiSet.has(pickBone) && boneBlocksRot,
        pickCush, cushOk: lowSet.has(pickCush) && !hiSet.has(pickCush),
        slamSec: itSlam.sec, wavesSec: itWaves.sec, hillSec: itHill.sec, steadySec: itSteady.sec
      };
    })()""")
    ok(t4['kneeOk'], f"Knee-limited profile defaults to low-impact commercial cardio ({t4['pickKnee']}) and blocks running/box jumps")
    ok(t4['boneOk'], f"Bone-caution profile defaults to low-impact commercial cardio ({t4['pickBone']}) and blocks rotational slams & box jumps")
    ok(t4['cushOk'], f"Unconditioned heavy beginner (joint cushion) defaults to low-impact commercial cardio ({t4['pickCush']})")
    ok(t4['slamSec'] <= 45 and t4['wavesSec'] <= 60 and t4['hillSec'] <= 60 and t4['steadySec'] == 3600,
       f"maxSec caps hold on turf/intervals (slams={t4['slamSec']}s<=45, waves={t4['wavesSec']}s<=60, hill={t4['hillSec']}s<=60) and steady-state supports 3600s ({t4['steadySec']}s)")

    ok(len(errs) == 0, f"Zero runtime console errors ({errs[:3]})")
    b.close()

print("BAD", bad)
sys.exit(1 if bad else 0)
