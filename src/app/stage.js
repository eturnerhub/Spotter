/* ---------- cycle and life stage (v2 spec 1.3) ----------
   All optional, and nothing here is cycle-syncing: research finds the phase of the cycle makes a trivial difference to most
   people's training (McNulty 2020), so there is no calendar. Instead:
   - Period check-ins: two extra choices in "How's today going?" (low energy, cramps), shown with the same explain-first card.
   - Pregnant: no high heat or cold plunges; cardio at a talk-through pace; from 20 weeks no lying on your back or stomach,
     no jumping, and weights held steady (ACOG 804; Canadian guideline 2019). Warning signs shown on workout days.
   - Had a baby: gentle days (walking, stretching, daily pelvic floor work, as the 2025 Canadian postpartum guideline advises)
     until you say your doctor or midwife has cleared you; then workouts build back over the weeks to 12 after birth, with no
     running or jumping before 12 weeks (Goom, Donnelly and Brockwell 2019).
   - Perimenopause or menopause: lifting for strong bones, a balance move and an upper-back move rotating in, a little impact in
     warm-ups and weight-bearing cardio (LIFTMOR; Strong, Steady and Straight 2022). */
const LSTAGE={preg:{n:'Pregnant',s:'Due date sets the weeks'},post:{n:'Had a baby this past year',s:'Birth date and your clearance set the pace'},meno:{n:'Perimenopause or menopause',s:'Lifting and impact for strong bones'}};
// moves done lying on your back, or on your stomach
const SUPINE=['db_bench_press','bb_bench_press','db_floor_press','db_fly','db_pullover','skull_crusher','glute_bridge','single_leg_glute_bridge','lying_leg_raise','dead_bug','crunch','hollow_hold','figure_four_stretch','knee_to_chest','rec_foam_upper_back'];
const PRONE=['superman','prone_y_raise','leg_curl','cobra_stretch','rec_foam_quads'];
const HEATX=['rec_sauna','rec_steam_room','rec_hot_bath','rec_contrast_cycle'], COLDX=['rec_ice_bath'];
const JUMPS=['jump_rope','burpee','high_knees','jumping_jacks'], RUNS=['easy_jog'];
// where you are, for a day: weeks pregnant or since birth, and which rules apply
function lifeStage(d,p){ p=p||S.prof; d=d||todayISO(); const s=p.stage; if(!LSTAGE[s]) return null;
  if(s==='preg'){ const wk= p.due? 40-daysBetween(d,p.due)/7: null; return {s, wk: wk==null? null: Math.max(0,wk), late: wk==null||wk>=20}; }
  if(s==='post'){ const wk= p.born? Math.max(0,daysBetween(p.born,d)/7): null;
    if(wk!=null&&wk>=52) return null;
    const gentle=!p.clear, early=!gentle&&(wk==null||wk<12);
    return {s, wk, gentle, early, ramp: gentle||wk==null? 1: Math.min(1,.6+.4*Math.max(0,wk-6)/6)}; }
  return {s}; }
const wkTxt=w=>w==null? '': `${Math.max(1,Math.round(w))} ${Math.round(w)===1?'week':'weeks'}`;
// moves set aside for your stage (joins your limits, so swaps and every picker leave them out too)
function stageLim(p){ const T=lifeStage(todayISO(),p); if(!T) return [];
  if(T.s==='preg') return [...HEATX,...COLDX,...(T.late? [...SUPINE,...PRONE,...JUMPS]: [])];
  if(T.s==='post') return T.gentle? ['inchworm',...PRONE,...JUMPS,...RUNS]: T.early? [...JUMPS,...RUNS]: [];
  return []; }
// the first weeks after birth: gentle days instead of workouts
const stageGentle=d=>{ const T=lifeStage(d); return !!(T&&T.gentle); };
// pregnant from 20 weeks: weights stay where they are
const stageHold=d=>{ const T=lifeStage(d); return !!(T&&T.s==='preg'&&T.late); };
// the reasons, for the plan and the day
function stageWhyLines(p){ const T=lifeStage(todayISO(),p); if(!T) return [];
  if(T.s==='preg') return [['body', `Pregnant${T.wk!=null?`: about ${wkTxt(T.wk)}`:''}`, 'Cardio stays at a pace you can talk through. No saunas, steam rooms, hot baths or cold plunges, and pelvic floor squeezes join your cool-downs.'
    +(T.late? ' From 20 weeks, moves done lying on your back or stomach are swapped, there is no jumping, and weights stay where they are.': ' From 20 weeks, moves on your back or stomach and jumping are swapped out.')]];
  if(T.s==='post') return T.gentle? [['body','Recovering after birth','Walking, gentle stretching and pelvic floor squeezes. Workouts come back once your doctor or midwife says you\'re ready.']]
    : T.early? [['body','Building back after birth',`Workouts build back to your usual sets by 12 weeks after birth${T.ramp<1?` (about ${Math.round(T.ramp*100)}% now)`:''}. No running or jumping until then.`]]
    : [['body','After birth','Leaking, heaviness or pain when you run or jump? A pelvic health physical therapist can help.']];
  if(T.s==='meno') return [['up','Strong bones','Lifting heavy enough that the last reps are hard, a balance move and an upper-back move in your workouts, a little impact in warm-ups, and cardio on your feet.']];
  return []; }
// pregnancy warning signs (ACOG): shown with the day's reasons
const PREG_STOP='Stop and call your doctor or midwife if you have bleeding, fluid leaking, regular painful contractions, dizziness, a headache, chest pain, calf pain or swelling, shortness of breath before you start, or weakness that affects your balance.';
// traits your stage brings into workouts (with sports' traits): balance and an upper-back move for menopause
const stageTraits=()=>{ const T=lifeStage(); return T&&T.s==='meno'? ['balance','thext']: []; };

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
      <p class="tfx">${!T? '': T.gentle? 'Gentle days for now: walking, stretching and pelvic floor squeezes.': T.early? 'Workouts build back up, with no running or jumping until 12 weeks after birth.': 'Back to your usual plan.'} Leaking, heaviness or pain? A pelvic health physical therapist can help.</p>`:''}
    ${L.stage==='meno'?`<p class="tfx">Lifting and a little impact help keep bones strong, and balance work helps prevent falls. If you've had a fracture from a minor fall, ask your doctor which impact is right for you.</p>`:''}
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
