"""Catalog integrity & Pack A (Commercial Gym) verification.
Checks EVERY exercise across all src/data*.js files for:
- Zero duplicate IDs across data packs
- Valid muscle keys & weights, equipment keys, 7-pillar tags, rep/time bounds (<=3600)
- Complete safety & Batch 3 inclusive metadata, clean no-animation fallback
- Commercial Gym preset workout generation, barbell/EZ/Smith minimums & 5 lb steps,
  conservative DB->barbell scaling, Session 1 cable/machine calibration cue
- Joint limits (shoulder, knee, back, wrist), pregnancy, and menopause bone_caution
  filtering + valid Commercial Gym swap coverage for every primary muscle group.
Usage: python3 tests/catalog_integrity.py"""
import os as _os, pathlib as _pl, sys, json, subprocess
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

# 1. Static cross-file duplicate ID check across all src/data*.js files via Node
dup_script = r"""
const fs=require('fs');
const packs=['data.js','data_more.js','data_flow.js','data_rec.js','data_next.js','data_gym.js','data_skills.js','data_kb_band.js','data_cardio_rec.js'];
const seen=new Map(), dups=[];
let envCode='';
for(const f of packs){
  const src=fs.readFileSync('src/'+f,'utf8');
  let added=[];
  if(f==='data.js'){
    added=new Function(src+'; return Object.keys(EX);')();
  } else if(f==='data_more.js'||f==='data_flow.js'||f==='data_rec.js'){
    const cap=[]; const prevAll=new Function(envCode+'; return {EX,MUSCLES,NEED_MORE:typeof NEED_MORE!=="undefined"?NEED_MORE:{}};')();
    const proxy=new Proxy(Object.assign({},prevAll.EX),{set:(t,k,v)=>{ cap.push(k); t[k]=v; return true; }});
    if(f==='data_more.js') new Function('EX','MUSCLES',src)(proxy, prevAll.MUSCLES);
    else new Function('EX','MUSCLES','NEED_MORE',src)(proxy, prevAll.MUSCLES, prevAll.NEED_MORE);
    added=cap;
  } else if(f==='data_next.js'){
    added=new Function(envCode+'\n'+src+'; return Object.keys(EX_NEXT);')();
  } else if(f==='data_gym.js'){
    added=new Function(envCode+'\n'+src+'; return Object.keys(EX_GYM);')();
  } else if(f==='data_skills.js'){
    added=new Function(envCode+'\n'+src+'; return Object.keys(EX_SKILLS);')();
  } else if(f==='data_kb_band.js'){
    added=new Function(envCode+'\n'+src+'; return Object.keys(EX_KB_BAND);')();
  } else if(f==='data_cardio_rec.js'){
    added=new Function(envCode+'\n'+src+'; return Object.keys(EX_CARDIO_REC);')();
  }
  for(const k of added){
    if(seen.has(k)) dups.push([k, seen.get(k), f]);
    else seen.set(k, f);
  }
  envCode+='\n'+src;
}
const EX_RAW=new Function(envCode+'; return EX;')();
const missingInc=[];
for(const [k,ex] of Object.entries(EX_RAW)){
  const ic=ex&&ex.inc;
  if(!ic||['seated_ok','one_arm_ok','one_leg_ok','senior_ok','teen_ok'].some(f=>ic[f]!==0&&ic[f]!==1)) missingInc.push(k);
}
console.log(JSON.stringify({total:seen.size, dups, missingInc}));
"""
dup_res = json.loads(subprocess.check_output(['node', '-e', dup_script], cwd=_R, text=True))
ok(len(dup_res['dups']) == 0, f"Zero duplicate IDs across all 9 data files ({dup_res['total']} unique exercises, dups={dup_res['dups']})")
ok(len(dup_res['missingInc']) == 0, f"100% of raw data files ({dup_res['total']} moves) carry explicit verified Batch 3 inclusive flags (missing={dup_res['missingInc'][:5]})")

with sync_playwright() as p:
    b, ctx, pg, errs = page(p, w=390, h=844, dpr=1)
    pg.goto(_U); pg.wait_for_timeout(700)
    E(pg, setup); pg.wait_for_timeout(300)

    # 2. Full runtime schema audit across EVERY exercise in EX
    audit = J(pg, """(()=>{
      const eqSet=new Set(EQUIP.map(x=>x[0]));
      const ldSet=new Set(['db',...Object.keys(LADDER)]);
      const pilSet=new Set(PILLAR_IDS);
      const zoneSet=new Set(ZONES);
      const kindSet=new Set(EX_KINDS);
      const packDIds=new Set([...Object.keys(EX_CARDIO_REC),...Object.keys(EX_CARDIO_REC_UPGRADES)]);
      const badM=[], badEq=[], badPil=[], badZone=[], badKind=[], badTime=[], badMeta=[], badAnim=[], banned=[];
      for(const [k,ex] of Object.entries(EX)){
        if(!ex.name||!ex.type||!ex.def) badMeta.push(k+':core');
        for(const [m,w] of Object.entries(ex.m||{})) if(!MUSCLES[m]||typeof w!=='number'||w<=0||w>1) badM.push(k+':'+m);
        for(const [m,w] of Object.entries(ex.hm||{})) if(!MUSCLES[m]||typeof w!=='number'||w<=0||w>1) badM.push(k+':hm:'+m);
        const nd=NEED[k]||{};
        for(const grp of (nd.need||[])) for(const ek of grp){ const i=ek.indexOf(':'), b=i>0? ek.slice(0,i): ek; if(!(eqSet.has(ek)||eqSet.has(b)&&(GEAR_IS[b]||{})[ek.slice(i+1)]&&EQA[ek])) badEq.push(k+':'+ek); }
        if(nd.load&&!ldSet.has(nd.load)) badEq.push(k+':load:'+nd.load);
        if(!pilSet.has(ex.pillar)) badPil.push(k+':'+ex.pillar);
        if(!zoneSet.has(ex.zone)) badZone.push(k+':'+(ex.zone||'missing'));
        if(packDIds.has(k)&&(!kindSet.has(ex.kind)||!(ex.met>0))) badKind.push(k+':'+ex.kind+':'+ex.met);
        if(ex.type==='time'){ const s=+(ex.def&&ex.def.sec)||0; if(s<=0||s>3600) badTime.push(k+':'+s); }
        else { const r=+(ex.def&&ex.def.reps)||0; if(r<=0||r>100) badTime.push(k+':reps:'+r); }
        const sf=ex.safety, ic=ex.inc;
        if(!sf||!Array.isArray(sf.limits)||sf.supine_late_preg==null||sf.bone_caution==null||sf.high_impact==null) badMeta.push(k+':safety');
        if(!ic||ic.seated_ok==null||ic.one_arm_ok==null||ic.one_leg_ok==null||ic.senior_ok==null||ic.teen_ok==null) badMeta.push(k+':inc');
        // Verify clean SVG fallback for every pose-less exercise (no crash)
        if(!ex.rec&&(ex.anim||{}).np){ const svg=figSVG(k); if(!svg||!svg.includes('<svg')) badAnim.push(k); }
      }
      // Verify omitted risky moves are NOT added in EX_GYM
      for(const k of Object.keys(EX_GYM)){
        const nm=(EX_GYM[k].name||'').toLowerCase();
        if(/bench dip|barbell upright row|behind[- ]the[- ]neck/.test(nm)) banned.push(k);
      }
      return {total:Object.keys(EX).length, gymNew:Object.keys(EX_GYM).length, upgraded:Object.keys(EX_UPGRADES).length,
        kbBandNew:Object.keys(EX_KB_BAND).length, kbBandUp:Object.keys(EX_KB_BAND_UPGRADES).length,
        cardioRecNew:Object.keys(EX_CARDIO_REC).length, cardioRecUp:Object.keys(EX_CARDIO_REC_UPGRADES).length,
        badM, badEq, badPil, badZone, badKind, badTime, badMeta, badAnim, banned};
    })()""")
    ok(audit['total'] >= 370 and audit['gymNew'] >= 78 and audit['kbBandNew'] >= 28 and audit['cardioRecNew'] >= 44,
       f"Catalog expanded cleanly: {audit['total']} total ({audit['gymNew']} Pack A + {audit['kbBandNew']} Pack C + {audit['cardioRecNew']} Pack D new + {audit['cardioRecUp']} Pack D upgraded)")
    ok(not audit['badM'], f"All muscle keys & weights valid ({audit['badM'][:5]})")
    ok(not audit['badEq'], f"All equipment keys & load ladders valid ({audit['badEq'][:5]})")
    ok(not audit['badPil'], f"All 7-pillar tags valid ({audit['badPil'][:5]})")
    ok(not audit['badZone'], f"100% of catalog ({audit['total']} moves) carry valid canonical station zones ({audit['badZone'][:5]})")
    ok(not audit['badKind'], f"All Pack D kind & MET tags valid ({audit['badKind'][:5]})")
    ok(not audit['badTime'], f"All rep & time bounds valid (<=3600s) ({audit['badTime'][:5]})")
    ok(not audit['badMeta'], f"Complete safety + Batch 3 inclusive metadata on every move ({audit['badMeta'][:5]})")
    ok(not audit['badAnim'], f"Clean warm muscle-map SVG fallback on every pose-less move ({audit['badAnim'][:5]})")
    ok(not audit['banned'], f"No banned higher-risk moves added in Pack A ({audit['banned']})")

    # 3. Commercial Gym preset workout generation, barbell/EZ/Smith minimums & 5 lb steps, DB->BB scaling & Session 1 calibration cue
    gym_res = J(pg, """(()=>{
      const g = cleanGearSet('comm1', GEAR_PRESETS.gym);
      S.gear.sets[g.id] = g; S.gear.def = g.id;
      S.prof.days = 4; S.prof.mins = 45; S.prof.exp = 'reg'; S.prof.limits = []; S.prof.stage = ''; S.prof.bone = 0;
      S.progress = {}; S.gen = {}; GENV++;
      const dUp = '2026-12-21', dLo = '2026-12-22';
      const upIts = itemsFor(dUp).filter(x=>!exOf(x).warm);
      const loIts = itemsFor(dLo).filter(x=>!exOf(x).warm);
      const allGym = upIts.concat(loIts);
      const kinds = new Set(allGym.map(x=>(NEED[x.ex]||{}).load||'bw'));

      // Check bar minimums & 5 lb increments across all bb, ez, smith moves
      const barBad = [];
      for(const k of Object.keys(EX)){
        const ld = (NEED[k]||{}).load;
        if(!['bb','ez','smith'].includes(ld)) continue;
        const p = presc(k, 'anchor', dUp, g, {phase:0, deload:false, energy:'mid'});
        const w = +p.wt;
        if(w < BAR_MIN[ld] || w % 5 !== 0) barBad.push([k, ld, w]);
      }

      // DB -> Barbell conservative scaling (~1.15-1.25x total DB load, snapped to 5 lb, starts at lo reps)
      const prevD = addD(dUp, -7);
      S.progress[prevD] = {d:{x1:3}, fin:1, l:{x1:[{e:'db_bench_press', r:10, w:30, pr:10}, {e:'db_bench_press', r:10, w:30, pr:10}]}};
      // 30 lb pair = 60 lb total DB -> ~72 lb -> 70 or 75 lb barbell (between 65 and 80 lb), lo reps = 8
      const bbFromDb = presc('bb_bench_press', 'anchor', dUp, g, {phase:0, deload:false, energy:'mid'});
      // Small DB squat log (20 lb goblet) must NOT blow up leg_press_45 or cable stack
      S.progress[prevD].l.x2 = [{e:'goblet_squat', r:12, w:20, pr:12}];
      const lpStart = presc('leg_press_45', 'anchor', dLo, g, {phase:0, deload:false, energy:'mid'});
      const cabStart = presc('cable_rope_pushdown', 'iso', dUp, g, {phase:0, deload:false, energy:'mid'});

      // Session 1 calibration cue shows before Set 1 on unlogged cable/machine, clears once Set 1 is logged
      const dummyIt = {id:'c1', ex:'mach_chest_press', sets:3, reps:10, wt:'70'};
      const calBefore = calNote(dummyIt, {d:{}}, dUp);
      const calAfterSet1 = calNote(dummyIt, {d:{c1:1}}, dUp);

      // The Full Guide renders cleanly both ways: a gym move with its 3D clip (anim_gym.js) draws the figure, and a move
      // still without a clip (any left in the catalog) falls back to the warm muscle-heat card
      openGuide('leg_press_45');
      const figOk = !!document.querySelector('#sheet canvas.figc') && !document.querySelector('#sheet .rc-move');
      const np = Object.keys(EX).find(k=>EX[k].anim&&EX[k].anim.np&&!EX[k].rec);
      if(np) openGuide(np);
      const guideOk = figOk && (!np || !!document.querySelector('#sheet .rc-move'));
      closeAll();

      return {
        upSample: upIts.map(x=>({ex:x.ex, name:EX[x.ex].name, sets:x.sets, reps:x.reps||x.sec, wt:x.wt, load:(NEED[x.ex]||{}).load||'bw'})),
        loSample: loIts.map(x=>({ex:x.ex, name:EX[x.ex].name, sets:x.sets, reps:x.reps||x.sec, wt:x.wt, load:(NEED[x.ex]||{}).load||'bw'})),
        kinds: [...kinds], barBad,
        bbFromDb, lpStart, cabStart,
        calBefore, calAfterSet1, guideOk
      };
    })()""")
    ok(len(gym_res['upSample']) >= 4 and len(gym_res['loSample']) >= 4, f"Commercial Gym generates balanced Upper ({len(gym_res['upSample'])}) & Lower ({len(gym_res['loSample'])}) workouts")
    ok('bb' in gym_res['kinds'] and ('stack' in gym_res['kinds'] or 'mach' in gym_res['kinds']), f"Commercial Gym workouts use barbells + cables/machines ({gym_res['kinds']})")
    ok(len(gym_res['barBad']) == 0, f"All bb (>=45), ez (>=25), smith (>=25) moves enforce minimums & 5 lb steps ({gym_res['barBad'][:5]})")
    bbw = float(gym_res['bbFromDb']['wt'])
    ok(65 <= bbw <= 80 and bbw % 5 == 0 and gym_res['bbFromDb']['reps'] == 8,
       f"DB (30 lb pair = 60 lb) -> Barbell Bench scales conservatively to {bbw} lb x {gym_res['bbFromDb']['reps']} reps")
    ok(float(gym_res['lpStart']['wt']) <= 160 and gym_res['lpStart']['cal'] == 1 and gym_res['cabStart']['cal'] == 1,
       f"Unlogged machine/cable starts conservatively with cal=1 (leg_press={gym_res['lpStart']['wt']} lb, rope_pushdown={gym_res['cabStart']['wt']} lb)")
    ok(bool(gym_res['calBefore']) and gym_res['calAfterSet1'] == '', 'Session 1 cable/machine calibration cue shows before Set 1 and clears immediately after Set 1')
    ok(gym_res['guideOk'], 'Full Guide renders cleanly: a gym move draws its 3D clip, and a move with no clip shows the warm muscle-heat map')

    # 4. Joint limits, pregnancy, and menopause bone_caution filtering + swap coverage across EVERY primary muscle group
    safety_res = J(pg, """(()=>{
      const g = cleanGearSet('comm2', GEAR_PRESETS.gym);
      const d = '2026-12-21';
      const checkCase = (name, patch, mustExclude) => {
        const keep = clone(S.prof);
        Object.assign(S.prof, {limits:[], stage:'', due:'', bone:0}, patch);
        const L = limSet(d);
        const missedEx = mustExclude.filter(k=>!L.has(k));
        const noSwap = [];
        for(const m of MAIN){
          const cands = Object.keys(EX).filter(k=>!EX[k].warm&&!L.has(k)&&avail(k,g)&&(EX[k].m[m]||0)>=.75);
          if(!cands.length) noSwap.push(m);
        }
        S.prof = keep;
        return {name, missedEx, noSwap};
      };
      return [
        checkCase('shoulder', {limits:['shoulder']}, ['bb_incline_bench','bb_seated_ohp','weighted_pull_up']),
        checkCase('knee', {limits:['knee']}, ['bb_front_squat','hack_squat','smith_bss']),
        checkCase('back', {limits:['back']}, ['bb_pendlay_row','bb_good_morning','cable_rope_crunch','cable_chop_high_low']),
        checkCase('wrist', {limits:['wrist']}, ['weighted_chest_dip','bb_front_squat','ab_wheel_rollout']),
        checkCase('late_preg', {stage:'preg', due:addD(d, 70)}, ['db_decline_press','ez_skullcrusher','bb_close_grip_bench','back_ext_45','ab_wheel_rollout']),
        checkCase('bone_caution', {stage:'meno', bone:1}, ['cable_rope_crunch','cable_chop_high_low','cable_chop_low_high','bb_good_morning'])
      ];
    })()""")
    for c in safety_res:
        ok(not c['missedEx'] and not c['noSwap'],
           f"Safety filter '{c['name']}': excludes flagged gym moves (missed={c['missedEx']}) & keeps Commercial Gym swaps for all 12 main muscles (gaps={c['noSwap']})")

    # Print sample Commercial Gym workouts for verification report
    print('SAMPLE_UPPER', json.dumps(gym_res['upSample']))
    print('SAMPLE_LOWER', json.dumps(gym_res['loSample']))

    ok(len(errs) == 0, f'Zero runtime console errors ({errs[:3]})')
    b.close()

print('BAD', bad)
sys.exit(1 if bad else 0)
