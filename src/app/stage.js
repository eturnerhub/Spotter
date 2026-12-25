/* ---------- cycle and life stage (v2 spec 1.3 + Batch 2 Health upgrades) ----------
   All optional, and nothing here is rigid cycle-syncing: research finds the phase of the cycle makes a trivial difference
   to most people's training (McNulty 2020), so optional phase/symptom context gently adjusts session effort expectations
   without rigid lockouts.
   - Period check-ins & optional phase/symptom context: low energy, cramps, or phase notes.
   - Pregnant: cautious defaults (ACOG 804 / 2019 Canadian guideline), warning signs on workout days, no calorie deficit.
   - Postpartum: gentle recovery until cleared, gradual ramp, plus Return-to-Impact symptom-free checklist before
     re-enabling running/jumping after clearance (Goom, Donnelly & Brockwell 2019).
   - Lactation fueling toggle: adds ~+350 kcal energy & hydration buffer and suppresses aggressive deficits.
   - Perimenopause / menopause + Bone-Caution (Osteopenia) toggle: biases toward progressive resistance training; when
     Bone-Caution is enabled, filters loaded end-range spinal flexion/twisting and high-impact jolts. */
const LSTAGE={preg:{n:'Pregnant',s:'Due date sets the weeks'},post:{n:'Had a baby this past year',s:'Birth date, your doctor\'s okay, and when to run and jump again'},meno:{n:'Perimenopause or menopause',s:'Strength and balance, and extra care for your bones if you want it'}};
const CYC_CTX={'':'None / normal',foll:'Follicular (steady energy)',lut:'Luteal (slightly warmer / higher effort)',per:'Period (cramps or lower energy)'};
// moves done lying on your back, or on your stomach
const SUPINE=['yog_supine_twist','pil_hundred','pil_heel_slides','db_bench_press','bb_bench_press','db_floor_press','db_fly','db_pullover','skull_crusher','glute_bridge','single_leg_glute_bridge','lying_leg_raise','dead_bug','crunch','hollow_hold','figure_four_stretch','knee_to_chest','rec_foam_upper_back'];
const PRONE=['superman','prone_y_raise','leg_curl','cobra_stretch','rec_foam_quads'];
const HEATX=['rec_sauna','rec_steam_room','rec_hot_bath','rec_contrast_cycle'], COLDX=['rec_ice_bath'];
const JUMPS=['jump_rope','burpee','high_knees','jumping_jacks','ply_squat_jump','ply_broad_jump','ply_lateral_skater','ply_box_jump','ath_pogo_hop','ath_fast_feet',
  'lnd_step_off_stick','lnd_mini_jump_stick','lnd_broad_hop_stick','lnd_lateral_hop_stick','lnd_single_leg_hop_stick','lnd_quarter_turn_stick'], RUNS=['easy_jog'];
// loaded end-range spinal flexion/twisting filtered when Bone-Caution / Osteopenia is toggled on
const BONE_FLEX=['crunch','lying_leg_raise','pil_hundred','rot_db_chop','rot_db_lift','rot_step_pivot_drive','rot_half_kneel_chop','yog_supine_twist','good_morning','bb_deadlift'];
// newer moves that stay in pregnancy with a gentler pace or a change (their risk.preg line says how)
const PREG_MOD=new Set(['yog_downward_dog','yog_tree_pose','bal_center_balance','ath_lateral_shuffle','ath_explosive_step_up','ath_db_push_press','mob_worlds_greatest',
  'rot_shadow_swing','rot_step_pivot_drive','rot_db_chop','rot_db_lift','rot_half_kneel_chop','rot_band_chop','rot_band_lift','rot_band_punch','lnd_single_leg_snap']);
const LATE_CUE={plank:'Hands on a bench or the wall takes load off your belly. Stop if your belly domes or cones down the middle.',
  mountain_climber:'Hands on a bench or the wall, and step instead of running. Stop if your belly domes or cones down the middle.'};
const POST_CORE='If you feel pain, leaking or heaviness low in your pelvis, ease off or swap it.';
const RTI_ITEMS=[['leak','No leaking (urine or bowel) when coughing, lifting, or hopping'],
  ['heavy','No pelvic heaviness, dragging, or pressure during activity'],
  ['pain','No pelvic, hip, or lower-back pain during brisk walking']];
const rtiReady=p=>{ const r=(p||S.prof).rti||{}; return !!(r.leak&&r.heavy&&r.pain); };
function riskNote(k,d){ const T=lifeStage(d), L=S.prof.limits||[], e=EX[k]||{}, r=e.risk||{};
  if(T&&T.s==='preg'&&T.late&&LATE_CUE[k]) return LATE_CUE[k];
  if(T&&T.s==='post'&&!T.gentle&&!e.warm&&((e.m||{}).abs>=1||(e.m||{}).obliques>=1)) return POST_CORE;
  if(r.preg&&T&&T.s==='preg'&&PREG_MOD.has(k)) return r.preg;
  if(r.knee&&L.includes('knee')) return r.knee;
  if(L.includes('knee')&&e.safety&&Array.isArray(e.safety.limits)&&e.safety.limits.includes('knee_pad')) return 'Pad your knee with a folded mat or towel if kneeling bothers it.';
  if(e.paraOk&&L.includes('wrist')) return 'Using parallettes or push-up handles keeps your wrists neutral.';
  if(r.back&&L.includes('back')) return r.back; return ''; }
// where you are, for a day: weeks pregnant or since birth, and which rules apply
function lifeStage(d,p){ p=p||S.prof; d=d||todayISO(); const s=p.stage; if(!LSTAGE[s]) return null;
  if(s==='preg'){ const wk= p.due? 40-daysBetween(d,p.due)/7: null; return {s, wk: wk==null? null: Math.max(0,wk), late: wk==null||wk>=20}; }
  if(s==='post'){ const wk= p.born? Math.max(0,daysBetween(p.born,d)/7): null;
    if(wk!=null&&wk>=52) return null;
    const gentle=!p.clear, early=!gentle&&(wk==null||wk<12), rti=!gentle&&!early&&rtiReady(p);
    return {s, wk, gentle, early, rti, ramp: gentle? 1: wk==null? .6: Math.min(1,.6+.4*Math.max(0,wk-6)/6)}; }   // cleared with no birth date: start at 60%
  return {s, bone:!!p.bone}; }
// pregnant, lactating, teen (13–17), or already light for their height (a BMI under 18.5): no calorie deficit, no fat-loss cardio, no weight-loss projection
const pregOn=(p,d)=>{ const T=lifeStage(d||todayISO(),p); return !!(T&&T.s==='preg'); };
const lactOn=p=>!!(p||S.prof).lact;
// why food isn't cut, for anyone it's never cut for
const noCut=p=>{ p=p||S.prof; return teenOn(p)? 'Teen Mode is on, so your food stays enough to grow on.': pregOn(p)? 'Food is never cut back during pregnancy.': lactOn(p)? 'Food is never cut back while breastfeeding.': 703*S.body.lb/(S.body.hIn*S.body.hIn)<18.5? "You're already light for your height, so your food stays at what you burn.": ''; };
const eatLess=p=>(p||S.prof).eat==='less'&&!noCut(p);
/* extra calories a day when pregnant, by trimester: none in the first (to 13 weeks), about 340 in the second (14 to 27),
   about 450 from 28 weeks (Institute of Medicine Dietary Reference Intakes, repeated by ACOG's nutrition guidance). */
const pregKcal=T=> !T||T.s!=='preg'||T.wk==null||T.wk<14? 0: T.wk<28? 340: 450;
const wkTxt=w=>w==null? '': `${Math.max(1,Math.round(w))} ${Math.round(w)===1?'week':'weeks'}`;
// moves set aside for your stage or Bone-Caution toggle (joins limits, so swaps and every picker leave them out too)
function stageLim(p,d){ p=p||S.prof; const T=lifeStage(d||todayISO(),p), out=[];
  if(T&&T.s==='preg') out.push(...HEATX,...COLDX,...(T.late? [...SUPINE,...PRONE,...JUMPS]: []));
  else if(T&&T.s==='post'){
    if(T.gentle) out.push('inchworm',...PRONE,...JUMPS,...RUNS);
    else if(T.early||!T.rti) out.push(...JUMPS,...RUNS); }
  if(p.bone) out.push(...BONE_FLEX,...JUMPS);
  return out; }
// the first weeks after birth: gentle days instead of workouts
const stageGentle=d=>{ const T=lifeStage(d); return !!(T&&T.gentle); };
// pregnant from 20 weeks: weights stay where they are
const stageHold=d=>{ const T=lifeStage(d); return !!(T&&T.s==='preg'&&T.late); };
// the reasons, for the plan and the day
function stageWhyLines(p){ p=p||S.prof; const T=lifeStage(todayISO(),p), out=[];
  if(T&&T.s==='preg') out.push(['body', `Pregnant${T.wk!=null?`: about ${wkTxt(T.wk)}`:''}`, 'Spotter plays it safe: cardio at a pace you can talk through, no saunas, steam rooms, hot baths or cold plunges, and pelvic floor squeezes in your cool-downs.'
    +(T.late? ' From 20 weeks, exercises on your back or stomach are swapped (lying flat for long can make you lightheaded), there is no jumping, and weights stay where they are.': ' From 20 weeks, exercises on your back or stomach and jumping are swapped out.')
    +' If you trained hard before pregnancy, your provider may clear you for more.']);
  else if(T&&T.s==='post'){
    if(T.gentle) out.push(['body','Recovering after birth','Walking, gentle stretching and pelvic floor squeezes. Workouts come back once your doctor or midwife says you\'re ready.']);
    else if(T.early) out.push(['body','Building back after birth',`Workouts build back to your usual sets by 12 weeks after birth${T.ramp<1?` (about ${Math.round(T.ramp*100)}% now)`:''}. No running or jumping before then.`]);
    else if(!T.rti) out.push(['body','Ready to run and jump?','Running and jumping wait until you confirm you have no leaking, heaviness or pain. It\'s in the Menu, under Limits.']);
    else out.push(['body','After birth','No symptoms, so running and jumping are back. Start small, and ease off if any come back.']); }
  else if(T&&T.s==='meno'){
    out.push(p.bone
      ? ['up','Menopause, with care for your bones','Strength and balance come first. Exercises that bend or twist your back under load, and hard jumps, are left out.']
      : ['up','Strong bones','Lifting that gets heavier over time, plus some safe impact, helps keep bones strong, and balance and upper-back exercises take turns to keep you steady and upright.']); }
  else if(p.bone) out.push(['up','Extra care for your bones','Exercises that bend or twist your back under load, and hard jumps, are left out. Strength work stays, because it supports your bones.']);
  if(p.lact) out.push(['leaf','Extra food while breastfeeding',(calFood()? 'Adds about 350 kcal and extra water': 'Adds extra food and water')+' to your daily targets, and turns off eating less to lose weight.']);
  if(p.cyc&&p.cycCtx&&!(T&&T.s==='preg')) out.push(['heart',`Your cycle: ${CYC_CTX[p.cycCtx]||''}`,'Nothing is off limits. Train by how you feel today.']);
  return out; }
// pregnancy warning signs (ACOG): shown with the day's reasons
const PREG_STOP='Stop and call your doctor or midwife if you have bleeding, fluid leaking, regular painful contractions, dizziness, a headache, chest pain, calf pain or swelling, shortness of breath before you start, or weakness that affects your balance.';
// traits your stage brings into workouts (with sports' traits): balance and an upper-back move for menopause
const stageTraits=d=>{ const T=lifeStage(d); return T&&T.s==='meno'? ['balance','thext']: []; };

/* ---------- the editor: its page (pd) and setup (su) ---------- */
const lifeDraft=p=>({cyc:p.cyc?1:0, cycCtx:CYC_CTX[p.cycCtx]? p.cycCtx: '', stage:p.stage||'', due:p.due||'', born:p.born||'', clear:p.clear?1:0,
  lact:p.lact?1:0, bone:p.bone?1:0, rti:{leak:p.rti&&p.rti.leak?1:0, heavy:p.rti&&p.rti.heavy?1:0, pain:p.rti&&p.rti.pain?1:0}});
function lifeEd(L,P){ const T=lifeStage(todayISO(),L), on=(k,v)=>`aria-pressed="${L[k]===v}"`;
  const rtiBox= L.stage==='post'&&L.clear? `<div class="rtibox"><p class="lbl">Ready to run and jump?</p>
    <p class="note sm">Running and jumping come back once all three are true:</p>
    ${RTI_ITEMS.map(([k,txt])=>`<label class="tgl"><input type="checkbox" data-act="${P}rti" data-k="${k}"${L.rti&&L.rti[k]?' checked':''}><span><b>${esc(txt)}</b></span></label>`).join('')}
    <p class="tfx">${rtiReady(L)? 'No symptoms, so running and jumping are open (after 12 weeks).': 'Running and jumping wait until all three are true.'}</p></div>`: '';
  return `<p class="lbl">Menstrual cycle check-in</p><div class="seg sm cyseg" role="group" aria-label="Period check-ins"><button data-act="${P}cyc" data-v="0" ${on('cyc',0)}>Off</button><button data-act="${P}cyc" data-v="1" ${on('cyc',1)}>On</button></div>
    <p class="note sm">${L.cyc? 'Adds low energy and cramps to “How\'s today going?” on Home, and you can say where you are in your cycle below.': 'Lets you say when your period makes a day harder, so Spotter can go easier.'}</p>
    ${L.cyc&&L.stage!=='preg'?`<p class="lbl">Where you are in your cycle<small>Optional</small></p><div class="chips sm" role="group">${Object.entries(CYC_CTX).map(([k,n])=>`<button class="chip" data-act="${P}cctx" data-v="${k}" aria-pressed="${(L.cycCtx||'')===k}">${esc(n)}</button>`).join('')}</div>`:''}
    <p class="lbl">Life stage<small>Optional</small></p>
    <div class="bigopts lstg">${Object.entries(LSTAGE).map(([k,x])=>`<button class="bopt${L.stage===k?' on':''}" data-act="${P}stg" data-v="${k}" aria-pressed="${L.stage===k}"><b>${esc(x.n)}</b><small>${esc(x.s)}</small></button>`).join('')}</div>
    ${L.stage==='preg'?`<label class="field trin">Due date<input type="date" id="${P}due" data-lfo="${P}" data-f="due" value="${esc(L.due)}"></label>
      <p class="tfx">${T&&T.wk!=null? `About ${esc(wkTxt(T.wk))} along. `: 'Add your due date so Spotter knows the weeks. '}Check with your doctor or midwife before starting or changing exercise while pregnant.</p>
      <p class="tfx warn">${ico('heart')}${esc(PREG_STOP)}</p>`:''}
    ${L.stage==='post'?`<label class="field trin">Your baby's birth date<input type="date" id="${P}born" data-lfo="${P}" data-f="born" value="${esc(L.born)}"></label>
      <p class="lbl">Cleared for exercise by your doctor or midwife?</p><div class="seg sm cyseg" role="group" aria-label="Cleared for exercise"><button data-act="${P}clr" data-v="0" ${on('clear',0)}>Not yet</button><button data-act="${P}clr" data-v="1" ${on('clear',1)}>Yes</button></div>
      <p class="tfx">${!T? '': T.gentle? 'Gentle days for now: walking, stretching and pelvic floor squeezes.': T.early? 'Workouts build back up, with no running or jumping before 12 weeks after birth.': T.rti? 'Back to your usual plan. Start running and jumping small.': 'Workouts are back; answer the three questions below to bring back running and jumping.'}</p>${rtiBox}`:''}
    ${L.stage==='meno'?`<p class="tfx">Strength training that gets heavier over time comes first, with balance work, to keep your bones and muscles strong.</p>`:''}
    ${L.stage?`<div class="lrow"><button class="btn ghost sm" data-act="${P}stg" data-v="">None of these</button></div>`:''}
    <p class="lbl">Food &amp; bone protection</p>
    <label class="tgl"><input type="checkbox" data-act="${P}lact"${L.lact?' checked':''}><span><b>Breastfeeding</b><small>${calFood()? 'Adds about 350 kcal and extra water a day': 'Adds extra food and water every day'}, and turns off eating less to lose weight</small></span></label>
    <label class="tgl"><input type="checkbox" data-act="${P}bone"${L.bone?' checked':''}><span><b>Extra care for low bone density</b><small>For osteopenia or osteoporosis. Leaves out hard jumps, and bending or twisting your back under load</small></span></label>`; }
function lifeTap(L,f,t){ const v=t.dataset.v;
  if(f==='cyc') L.cyc=+v?1:0;
  else if(f==='cctx') L.cycCtx=CYC_CTX[v]? v: '';
  else if(f==='clr') L.clear=+v?1:0;
  else if(f==='stg') L.stage= LSTAGE[v]? (L.stage===v? '': v): '';
  else if(f==='lact') L.lact= t.checked!=null? (t.checked?1:0): (L.lact?0:1);
  else if(f==='bone') L.bone= t.checked!=null? (t.checked?1:0): (L.bone?0:1);
  else if(f==='rti'){ const k=t.dataset.k; if(!['leak','heavy','pain'].includes(k)) return false; L.rti=Object.assign({leak:0,heavy:0,pain:0},L.rti||{}); L.rti[k]= t.checked!=null? (t.checked?1:0): (L.rti[k]?0:1); }
  else return false; return true; }
function openLifeStage(){ ui.pq='stage'; const L=lifeDraft(S.prof);
  openSheet(`<div class="shh"><h2>Women's health &amp; life stage</h2><button class="btn ghost sm" data-act="close">Done</button></div>
    <p class="note">All optional, and it stays on this device. Spotter isn't medical advice.</p>${lifeEd(L,'pd')}`,openLifeStage); }
function lifeSave(L){ const today=todayISO(); for(const d in S.progress) if(d<=today&&logCount(S.progress[d])) lockDay(d,true);
  Object.assign(S.prof,lifeDraft(L)); GENV++; persist(); }
function lifeLine(p){ p=p||S.prof; const T=lifeStage(todayISO(),p), a=[];
  if(T) a.push(T.s==='preg'&&T.wk!=null? `Pregnant, about ${wkTxt(T.wk)}`: T.s==='post'&&T.wk!=null? `${wkTxt(T.wk)} after birth`: LSTAGE[T.s].n);
  if(p.lact) a.push('Breastfeeding');
  if(p.bone) a.push('Bone care');
  if(p.cyc&&!(T&&T.s==='preg')) a.push('Cycle check-ins on');
  return a.join(' · ')||'Off'; }
