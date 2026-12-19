/* ---------- cycle and life stage (v2 spec 1.3) ----------
   All optional, and nothing here is cycle-syncing: research finds the phase of the cycle makes a trivial difference to most
   people's training (McNulty 2020), so there is no calendar. Instead:
   - Period check-ins: two extra choices in "How's today going?" (low energy, cramps), shown with the same explain-first card.
   - Pregnant: Spotter's cautious defaults, not rules the guidelines set. ACOG 804 advises avoiding prolonged lying on your back
     after about 20 weeks and avoiding overheating; the 2019 Canadian guideline suggests changing position if lying on your back
     makes you lightheaded, and both allow people who trained hard before pregnancy to keep doing more. Spotter swaps moves on
     your back or stomach and jumping from 20 weeks, holds weights steady, keeps cardio at a talk-through pace, and leaves out high
     heat and cold plunges (heat: overheating early in pregnancy is linked to birth defects; cold: there is little research).
     Warning signs (ACOG 804) are shown on workout days.
   - Had a baby: gentle days (walking, stretching, daily pelvic floor work, as the 2025 Canadian postpartum guideline advises)
     until you say your doctor or midwife has cleared you; then workouts build back over the weeks to 12 after birth (Spotter's
     own ramp). No running or jumping before 12 weeks: Goom, Donnelly and Brockwell 2019 (expert consensus) suggest 3 to 6
     months at the earliest, and only once there's no leaking, heaviness or pain, so 12 weeks is a floor, not a green light.
   - Perimenopause or menopause: lifting heavy enough that the last reps are hard, plus impact, is what helps bone (LIFTMOR;
     Strong, Steady and Straight 2022). A balance move and an upper-back move rotate in, warm-ups start with a little impact,
     and cardio puts walking first; walking on its own does little for bone, so it isn't described as bone work. */
const LSTAGE={preg:{n:'Pregnant',s:'Due date sets the weeks'},post:{n:'Had a baby this past year',s:'Birth date and your clearance set the pace'},meno:{n:'Perimenopause or menopause',s:'Lifting and impact for strong bones'}};
// moves done lying on your back, or on your stomach
const SUPINE=['yog_supine_twist','pil_hundred','pil_heel_slides','db_bench_press','bb_bench_press','db_floor_press','db_fly','db_pullover','skull_crusher','glute_bridge','single_leg_glute_bridge','lying_leg_raise','dead_bug','crunch','hollow_hold','figure_four_stretch','knee_to_chest','rec_foam_upper_back'];
const PRONE=['superman','prone_y_raise','leg_curl','cobra_stretch','rec_foam_quads'];
const HEATX=['rec_sauna','rec_steam_room','rec_hot_bath','rec_contrast_cycle'], COLDX=['rec_ice_bath'];
const JUMPS=['jump_rope','burpee','high_knees','jumping_jacks','ply_squat_jump','ply_broad_jump','ply_lateral_skater','ply_box_jump','ath_pogo_hop','ath_fast_feet',
  'lnd_step_off_stick','lnd_mini_jump_stick','lnd_broad_hop_stick','lnd_lateral_hop_stick','lnd_single_leg_hop_stick','lnd_quarter_turn_stick'], RUNS=['easy_jog'];
// newer moves that stay in pregnancy with a gentler pace or a change (their risk.preg line says how)
const PREG_MOD=new Set(['yog_downward_dog','yog_tree_pose','bal_center_balance','ath_lateral_shuffle','ath_explosive_step_up','ath_db_push_press','mob_worlds_greatest',
  'rot_shadow_swing','rot_step_pivot_drive','rot_db_chop','rot_db_lift','rot_half_kneel_chop','rot_band_chop','rot_band_lift','rot_band_punch','lnd_single_leg_snap']);
/* a move's own note for you, shown as its cue: pregnant (for the moves above), a sore knee (pad your knees, a shorter stance),
   or a sore lower back (slower, smaller). Moves that are set aside for these never reach a workout, so they get no note. */
/* late pregnancy (from 20 weeks): a change for moves that load the belly face down. After birth, once cleared: core moves
   stay in, with a line on what to watch for. A 2023 trial (Gluppe, J Physiother) found curl-ups 6 to 12 months after birth
   didn't widen a tummy gap or worsen pelvic floor symptoms; the 2025 Canadian postpartum guideline (Davenport, BJSM) asks for
   daily pelvic floor training and individual progression. */
const LATE_CUE={plank:'Hands on a bench or the wall takes load off your belly. Stop if your belly domes or cones down the middle.',
  mountain_climber:'Hands on a bench or the wall, and step instead of running. Stop if your belly domes or cones down the middle.'};
const POST_CORE='If you feel pain, leaking or heaviness low in your pelvis, ease off or swap it.';
function riskNote(k,d){ const T=lifeStage(d), L=S.prof.limits||[], e=EX[k]||{}, r=e.risk||{};
  if(T&&T.s==='preg'&&T.late&&LATE_CUE[k]) return LATE_CUE[k];
  if(T&&T.s==='post'&&!T.gentle&&!e.warm&&((e.m||{}).abs>=1||(e.m||{}).obliques>=1)) return POST_CORE;
  if(r.preg&&T&&T.s==='preg'&&PREG_MOD.has(k)) return r.preg;
  if(r.knee&&L.includes('knee')) return r.knee; if(r.back&&L.includes('back')) return r.back; return ''; }
// where you are, for a day: weeks pregnant or since birth, and which rules apply
function lifeStage(d,p){ p=p||S.prof; d=d||todayISO(); const s=p.stage; if(!LSTAGE[s]) return null;
  if(s==='preg'){ const wk= p.due? 40-daysBetween(d,p.due)/7: null; return {s, wk: wk==null? null: Math.max(0,wk), late: wk==null||wk>=20}; }
  if(s==='post'){ const wk= p.born? Math.max(0,daysBetween(p.born,d)/7): null;
    if(wk!=null&&wk>=52) return null;
    const gentle=!p.clear, early=!gentle&&(wk==null||wk<12);
    return {s, wk, gentle, early, ramp: gentle? 1: wk==null? .6: Math.min(1,.6+.4*Math.max(0,wk-6)/6)}; }   // cleared with no birth date: start at 60%
  return {s}; }
// pregnant (on day d): no calorie deficit, no fat-loss cardio, no weight-loss projection, whatever "eat less" says
const pregOn=(p,d)=>{ const T=lifeStage(d||todayISO(),p); return !!(T&&T.s==='preg'); };
const eatLess=p=>(p||S.prof).eat==='less'&&!pregOn(p||S.prof);
/* extra calories a day when pregnant, by trimester: none in the first (to 13 weeks), about 340 in the second (14 to 27),
   about 450 from 28 weeks (Institute of Medicine Dietary Reference Intakes, repeated by ACOG's nutrition guidance).
   No due date: none, so the targets stay at what you burn. */
const pregKcal=T=> !T||T.s!=='preg'||T.wk==null||T.wk<14? 0: T.wk<28? 340: 450;
const wkTxt=w=>w==null? '': `${Math.max(1,Math.round(w))} ${Math.round(w)===1?'week':'weeks'}`;
// moves set aside for your stage (joins your limits, so swaps and every picker leave them out too)
function stageLim(p,d){ const T=lifeStage(d||todayISO(),p); if(!T) return [];
  if(T.s==='preg') return [...HEATX,...COLDX,...(T.late? [...SUPINE,...PRONE,...JUMPS]: [])];
  if(T.s==='post') return T.gentle? ['inchworm',...PRONE,...JUMPS,...RUNS]: T.early? [...JUMPS,...RUNS]: [];
  return []; }
// the first weeks after birth: gentle days instead of workouts
const stageGentle=d=>{ const T=lifeStage(d); return !!(T&&T.gentle); };
// pregnant from 20 weeks: weights stay where they are
const stageHold=d=>{ const T=lifeStage(d); return !!(T&&T.s==='preg'&&T.late); };
// the reasons, for the plan and the day
function stageWhyLines(p){ const T=lifeStage(todayISO(),p); if(!T) return [];
  if(T.s==='preg') return [['body', `Pregnant${T.wk!=null?`: about ${wkTxt(T.wk)}`:''}`, 'Spotter plays it safe: cardio at a pace you can talk through, no saunas, steam rooms, hot baths or cold plunges, and pelvic floor squeezes in your cool-downs.'
    +(T.late? ' From 20 weeks, moves on your back or stomach are swapped (lying flat for long can make you lightheaded), there is no jumping, and weights stay where they are.': ' From 20 weeks, moves on your back or stomach and jumping are swapped out.')
    +' If you trained hard before pregnancy, your provider may clear you for more.']];
  if(T.s==='post') return T.gentle? [['body','Recovering after birth','Walking, gentle stretching and pelvic floor squeezes. Workouts come back once your doctor or midwife says you\'re ready.']]
    : T.early? [['body','Building back after birth',`Workouts build back to your usual sets by 12 weeks after birth${T.ramp<1?` (about ${Math.round(T.ramp*100)}% now)`:''}. No running or jumping before then.`]]
    : [['body','After birth','Running and jumping are back. Start small, and if you have leaking, heaviness or pain, stop and see a pelvic health physical therapist first.']];
  if(T.s==='meno') return [['up','Strong bones','Lifting heavy enough that the last reps are hard, plus impact, is what helps bone, so warm-ups start with a little impact. A balance move and an upper-back move rotate in to keep you steady and upright.']];
  return []; }
// pregnancy warning signs (ACOG): shown with the day's reasons
const PREG_STOP='Stop and call your doctor or midwife if you have bleeding, fluid leaking, regular painful contractions, dizziness, a headache, chest pain, calf pain or swelling, shortness of breath before you start, or weakness that affects your balance.';
// traits your stage brings into workouts (with sports' traits): balance and an upper-back move for menopause
const stageTraits=d=>{ const T=lifeStage(d); return T&&T.s==='meno'? ['balance','thext']: []; };

/* ---------- the editor: Profile sheet (pd) and setup (su) ---------- */
const lifeDraft=p=>({cyc:p.cyc?1:0,stage:p.stage||'',due:p.due||'',born:p.born||'',clear:p.clear?1:0});
function lifeEd(L,P){ const T=lifeStage(todayISO(),L), on=(k,v)=>`aria-pressed="${L[k]===v}"`;
  return `<p class="lbl">Period check-ins</p><div class="seg sm cyseg" role="group" aria-label="Period check-ins"><button data-act="${P}cyc" data-v="0" ${on('cyc',0)}>Off</button><button data-act="${P}cyc" data-v="1" ${on('cyc',1)}>On</button></div>
    <p class="note sm">${L.cyc? 'Low energy and cramps are now choices in “How\'s today going?” on Today. No calendar to keep.': 'Adds low energy and cramps to “How\'s today going?” on Today. No calendar: the phase of your cycle makes little difference to training for most people.'}</p>
    <p class="lbl">Life stage<small>Optional</small></p>
    <div class="bigopts lstg">${Object.entries(LSTAGE).map(([k,x])=>`<button class="bopt${L.stage===k?' on':''}" data-act="${P}stg" data-v="${k}" aria-pressed="${L.stage===k}"><b>${esc(x.n)}</b><small>${esc(x.s)}</small></button>`).join('')}</div>
    ${L.stage==='preg'?`<label class="field trin">Due date<input type="date" id="${P}due" data-lfo="${P}" data-f="due" value="${esc(L.due)}"></label>
      <p class="tfx">${T&&T.wk!=null? `About ${esc(wkTxt(T.wk))} along. `: 'Add your due date so Spotter knows the weeks. '}Check with your doctor or midwife before starting or changing exercise while pregnant.</p>
      <p class="tfx warn">${ico('heart')}${esc(PREG_STOP)}</p>`:''}
    ${L.stage==='post'?`<label class="field trin">Your baby's birth date<input type="date" id="${P}born" data-lfo="${P}" data-f="born" value="${esc(L.born)}"></label>
      <p class="lbl">Cleared for exercise by your doctor or midwife?</p><div class="seg sm cyseg" role="group" aria-label="Cleared for exercise"><button data-act="${P}clr" data-v="0" ${on('clear',0)}>Not yet</button><button data-act="${P}clr" data-v="1" ${on('clear',1)}>Yes</button></div>
      <p class="tfx">${!T? '': T.gentle? 'Gentle days for now: walking, stretching and pelvic floor squeezes.': T.early? 'Workouts build back up, with no running or jumping before 12 weeks after birth.': 'Back to your usual plan. Start running and jumping small.'} Leaking, heaviness or pain? A pelvic health physical therapist can help.</p>`:''}
    ${L.stage==='meno'?`<p class="tfx">Lifting heavy enough to be hard, plus impact, helps keep bones strong, and balance work helps prevent falls. Walking is great for your heart but does little for bone on its own. If you've had a fracture from a minor fall, ask your doctor which impact is right for you.</p>`:''}
    ${L.stage?`<div class="lrow"><button class="btn ghost sm" data-act="${P}stg" data-v="">None of these</button></div>`:''}`; }
function lifeTap(L,f,t){ const v=t.dataset.v;
  if(f==='cyc') L.cyc=+v?1:0; else if(f==='clr') L.clear=+v?1:0; else if(f==='stg') L.stage= LSTAGE[v]? (L.stage===v? '': v): ''; else return false; return true; }
function openLifeStage(){ ui.pq='stage'; const L=lifeDraft(S.prof);
  openSheet(`<div class="shh"><h2>Cycle and life stage</h2><button class="btn ghost sm" data-act="close">Done</button></div>
    <p class="note">All optional, and it stays on this device. Spotter isn't medical advice.</p>${lifeEd(L,'pd')}`); }
function lifeSave(L){ const today=todayISO(); for(const d in S.progress) if(d<=today&&logCount(S.progress[d])) lockDay(d,true);
  Object.assign(S.prof,lifeDraft(L)); GENV++; persist(); }
function lifeLine(p){ p=p||S.prof; const T=lifeStage(todayISO(),p), a=[];
  if(T) a.push(T.s==='preg'&&T.wk!=null? `Pregnant, about ${wkTxt(T.wk)}`: T.s==='post'&&T.wk!=null? `${wkTxt(T.wk)} after birth`: LSTAGE[T.s].n);
  if(p.cyc&&!(T&&T.s==='preg')) a.push('Period check-ins on'); return a.join(', ')||'Off'; }
