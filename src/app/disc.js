/* ---------- disciplines and sports (v2 spec, layer 2) ----------
   Disciplines are the kinds of training you do or want to try, each at a priority:
     main (drives what your sessions are made of), some (sprinkled in), demand (there when you ask, never scheduled).
   Disciplines with moves in Spotter change plans now (live); the rest are kept and change plans once their moves arrive.
   Sports and hobbies bring only their own traits (golf brings rotation and core work, never sprints), and in season the
   day before and the day of play go easy on the parts the sport works hardest, so you play fresh. */
const DISC={
  strength:{n:'Strength and muscle',s:'Free weights, machines and cables',ic:'db',live:1,fx:{main:'Your lifting plan, built around muscle and strength',some:'Some lifting in the week',demand:'Lifting when you ask for it'}},
  calis:{n:'Bodyweight and calisthenics',s:'Push-ups, pull-ups, dips and bodyweight skills',ic:'bw',live:1,fx:{main:'Push-ups, pull-ups and dips over the weighted versions',some:'One bodyweight skill move in your workouts',demand:'Bodyweight moves when you swap or add them'}},
  cardio:{n:'Cardio and conditioning',s:'Steady cardio, intervals, jump rope and circuits',ic:'heart',live:1,fx:{main:'More cardio, with short hard bursts when you\'re fit for them',some:'Cardio at the end of workouts',demand:'Cardio when you add it'}},
  endurance:{n:'Endurance and distance',s:'Running, cycling, rowing and long walks',ic:'out',live:1,fx:{main:'More easy, steady cardio, and leg strength stays in your week',some:'A little more steady cardio',demand:'Steady cardio when you add it'}},
  mobility:{n:'Stretching, mobility and joint care',s:'Flexibility, posture resets and joint care. No yoga needed.',ic:'leaf',live:1,fx:{main:'Longer cool-downs and extra mobility in every warm-up',some:'A stretch more in your cool-downs',demand:'Stretching days when you ask for them'}},
  combat:{n:'Combat and martial arts',s:'Boxing, kickboxing, bag work and footwork',ic:'flame',live:1,fx:{main:'Shadow boxing as your cardio, and a little more of it',some:'Shadow boxing as your cardio more often',demand:'Shadow boxing when you add it'}},
  swim:{n:'Swimming',s:'Pool strokes, drills and swim fitness',ic:'pool',live:0},
  yoga:{n:'Yoga, Pilates and mind-body',s:'Yoga poses, mat Pilates and breath-led movement',ic:'breath',live:1,fx:{main:'Yoga poses in your warm-ups and cool-downs, and a Pilates move in every workout',some:'A yoga pose or a Pilates move worked into your week',demand:'Yoga and Pilates moves when you swap or add them'}},
  dance:{n:'Dance, ballet and barre',s:'Barre, turnout, balance and posture',ic:'spark',live:1,fx:{main:'Barre moves in your warm-ups, and barre strength in every leg workout',some:'A barre move worked into your week',demand:'Barre moves when you swap or add them'}},
  athletic:{n:'Athletic power and agility',s:'Jumps, landings, quick feet and explosive moves',ic:'up',live:1,fx:{main:'Jumps and quick feet in every workout, in short, crisp sets',some:'A jump or quick-feet drill worked into your week',demand:'Power moves when you swap or add them'}},
  other:{n:'Something else',s:'Name it and Spotter keeps it in mind',ic:'custom',live:0}};
const DLV={main:'Main focus',some:'Sprinkle in',demand:'On demand'};
// Primary Focus + 3-step Variety Dial (replaces rigid discipline lockouts with smart ranking & structured rotation)
const PFOCUS={
  strength:{n:'Build Muscle & Strength',s:'Progressive lifting with protected core lifts and clear muscle targets.',ic:'db'},
  health:{n:'Whole-Body Health',s:'Balanced strength, mobility, and easy cardio to feel good and stay resilient.',ic:'leaf'},
  stamina:{n:'Stamina & Conditioning',s:'More aerobic and conditioning work paired with strength that supports it.',ic:'heart'},
  sports:{n:'Sports & Athletic Prep',s:'Explosive primers, rotational control, and strength built around play days.',ic:'up'}};
const VARIETY={
  focused:{n:'Focused',s:'Repeatable core lifts, minimal surprises.'},
  balanced:{n:'Balanced',s:'~80% protected core lifts + 1 rotated athletic primer or mobility/conditioning finisher.'},
  explorer:{n:'Explorer',s:'Actively rotates variations, primers, and finishers while guarding weekly muscle targets.'}};
const pfocusOf=p=>PFOCUS[(p||S.prof).pfocus]? (p||S.prof).pfocus: 'strength';
const varietyOf=p=>VARIETY[(p||S.prof).variety]? (p||S.prof).variety: 'balanced';
// what each sport asks of your body. tr: its traits; guard: the muscles it works hardest, rested before and on play days
const SPORT={
  golf:{n:'Golf',tr:['trot','hiprot','antirot','onearm'],guard:['lower_back','forearms'],gn:'your lower back and grip'},
  pickle:{n:'Pickleball',tr:['lateral','calf','cuff','balance'],guard:['calves','sh'],gn:'your calves and shoulders'},
  tennis:{n:'Tennis and racquet sports',tr:['rotpow','lateral','cuff','forearm'],guard:['sh','calves','forearms'],gn:'your shoulders, calves and forearms'},
  ski:{n:'Skiing and snowboarding',tr:['eccq','lathip','ankle','antirot'],guard:['quads','lower_back'],gn:'your quads and lower back'},
  hike:{n:'Hiking and backpacking',tr:['stepup','calf','core'],guard:['quads','calves'],gn:'your quads and calves'},
  court:{n:'Basketball and court sports',tr:['landing','lateral','calf'],guard:['quads','calves','hamstrings'],gn:'your legs'},
  field:{n:'Soccer and field sports',tr:['adduct','hamecc','lateral'],guard:['hamstrings','adductors','calves'],gn:'your hamstrings, inner thighs and calves'},
  climb:{n:'Climbing and bouldering',tr:['pull','forearm','hipopen','core'],guard:['forearms','lats'],gn:'your grip and lats',noSeason:1},
  cycle:{n:'Cycling',tr:['hipflex','thext','glutham','core'],guard:['quads','lower_back'],gn:'your quads and lower back'},
  paddle:{n:'Surfing, kayaking and paddling',tr:['thext','shend','pushpow','rotcore'],guard:['sh','lats','lower_back'],gn:'your shoulders and back'},
  garden:{n:'Gardening and home projects',tr:['hinge','squat','backrel','grip'],guard:['lower_back','quads'],gn:'your lower back and knees'},
  other:{n:'Something else',tr:[],guard:[],gn:''}};
const SEAS={in:'In season',off:'Off season',pause:'Paused'};
// shoulders as muscles
const GUARDM=k=> k==='sh'? ['front_delts','side_delts','rear_delts']: [k];
/* each trait: lift = moves for one extra slot in a workout (ty: which workouts it fits), warm = loosening moves for the warm-up,
   cool = stretches for the cool-down. A trait with none of these yet waits for its moves (shown as coming later). */
const UPPERD=['full','upper','push','pull'], LOWERD=['full','lower','legs'], ANYD=['full','upper','lower','push','pull','legs'];
const TRAIT={
  trot:{n:'Upper-back rotation',lift:['rot_band_archer'],ty:UPPERD,warm:['mob_thoracic_open_book','mob_golf_hip_tspine','rot_thread_the_needle','rot_seated_chair_twist','rot_wall_open_book','rot_quadruped_twist','mob_worlds_greatest'],cool:['mob_thoracic_open_book','rot_thread_the_needle']},
  hiprot:{n:'Hip rotation',warm:['hip_circles'],cool:['figure_four_stretch','butterfly_stretch']},
  antirot:{n:'Core that resists twisting',lift:['dead_bug','bird_dog','plank'],ty:ANYD},
  onearm:{n:'One-arm shoulder control',lift:['one_arm_row','prone_y_raise','band_pull_apart'],ty:UPPERD},
  lateral:{n:'Side-to-side quickness',lift:['lateral_lunge','band_lateral_walk'],ty:LOWERD,warm:['leg_swings']},
  calf:{n:'Strong calves and ankles',lift:['single_leg_calf_raise','standing_calf_raise'],ty:LOWERD,cool:['calf_stretch']},
  cuff:{n:'Shoulder care',lift:['face_pull','band_pull_apart','prone_y_raise'],ty:UPPERD,warm:['arm_circles']},
  balance:{n:'One-leg balance',lift:['single_leg_rdl'],ty:LOWERD},
  rotpow:{n:'Rotational power',lift:['rot_band_chop','rot_db_chop','rot_band_punch','rot_db_lift','rot_band_lift','rot_half_kneel_chop','rot_step_pivot_drive'],ty:ANYD,warm:['rot_shadow_swing']},
  forearm:{n:'Forearm and wrist care',lift:['hammer_curl'],ty:UPPERD},
  eccq:{n:'Quads for long descents',lift:['wall_sit','split_squat'],ty:LOWERD},
  lathip:{n:'Side-hip stability',lift:['band_lateral_walk','single_leg_glute_bridge','lateral_lunge'],ty:LOWERD},
  ankle:{n:'Ankle mobility',warm:['leg_swings'],cool:['calf_stretch']},
  stepup:{n:'Step-up endurance',lift:['step_up','reverse_lunge'],ty:LOWERD},
  core:{n:'Core endurance',lift:['plank','hollow_hold','bird_dog'],ty:ANYD},
  landing:{n:'Landing softly',lift:['lnd_mini_jump_stick','lnd_step_off_stick','lnd_lateral_hop_stick','lnd_broad_hop_stick','lnd_quarter_turn_stick','lnd_single_leg_hop_stick'],ty:LOWERD,warm:['lnd_snap_down','lnd_single_leg_snap']},
  adduct:{n:'Inner-thigh strength',lift:['sumo_squat','lateral_lunge'],ty:LOWERD,cool:['butterfly_stretch']},
  hamecc:{n:'Hamstring strength',lift:['single_leg_rdl','db_rdl','leg_curl'],ty:LOWERD},
  pull:{n:'Pulling strength',lift:['pull_up','chin_up','inverted_row','one_arm_row','band_row'],ty:UPPERD},
  hipopen:{n:'Open hips',warm:['hip_circles'],cool:['butterfly_stretch','figure_four_stretch']},
  hipflex:{n:'Open hip flexors',cool:['hip_flexor_stretch']},
  thext:{n:'Upper-back extension',lift:['prone_y_raise','superman'],ty:ANYD,cool:['cobra_stretch']},
  glutham:{n:'Glute and hamstring balance',lift:['hip_thrust','single_leg_glute_bridge','glute_bridge'],ty:LOWERD},
  shend:{n:'Shoulder endurance',lift:['face_pull','band_pull_apart','lateral_raise'],ty:UPPERD,warm:['arm_circles']},
  pushpow:{n:'Push-up power',lift:['push_up'],ty:UPPERD},
  rotcore:{n:'Rotational core',lift:['rot_half_kneel_chop','rot_band_chop','rot_db_chop','rot_band_lift','rot_db_lift'],ty:ANYD},
  hinge:{n:'Bending from the hips',lift:['db_rdl','kb_deadlift','glute_bridge'],ty:LOWERD},
  squat:{n:'Comfortable squatting',lift:['goblet_squat'],ty:LOWERD,warm:['bodyweight_squat']},
  backrel:{n:'Lower-back relief',cool:['knee_to_chest','childs_pose']},
  grip:{n:'Grip and shoulder care',lift:['hammer_curl','band_pull_apart'],ty:UPPERD},
  // calisthenics sprinkled in: one bodyweight skill move
  calis:{n:'A bodyweight skill',lift:['pike_push_up','hollow_hold','pull_up','diamond_push_up'],ty:ANYD},
  // disciplines as traits (d:1): sprinkled in, or with a slot of their own in every workout as a main focus. msg is the reason line.
  yoga:{n:'Yoga and Pilates',d:1,msg:'a Pilates move for your core and hips.',lift:['pil_hundred','pil_side_lying_leg','pil_heel_slides'],ty:ANYD,warm:['yog_cat_cow','yog_downward_dog','yog_warrior_2','yog_warrior_1','yog_tree_pose'],cool:['yog_low_lunge','yog_supine_twist']},
  dance:{n:'Barre',d:1,msg:'barre strength, from your dance and barre.',lift:['bal_barre_plie','bal_arabesque_lift','bal_turnout_clamshell','bal_releve_pointe_prep','bal_barre_squat_pulse'],ty:LOWERD,warm:['bal_tendu_degage','bal_rond_de_jambe','bal_center_balance','bal_foot_doming']},
  athletic:{n:'Power and agility',d:1,msg:'short, crisp power work.',lift:['ply_squat_jump','ply_lateral_skater','ply_broad_jump','ath_pogo_hop','ply_box_jump','ath_explosive_step_up','ath_db_push_press'],ty:ANYD,card:['ath_fast_feet','ath_lateral_shuffle']}};
const traitLive=t=>{ const x=TRAIT[t]; return !!x&&!!((x.lift&&x.lift.length)||(x.warm&&x.warm.length)||(x.cool&&x.cool.length)); };
// your picks (with defaults from your starting point for anyone who hasn't picked yet)
function discOf(p){ p=p||S.prof; if(p.disc&&Object.keys(p.disc).length) return p.disc; const k=p.kind;
  return k==='stretch'? {mobility:'main'}: k==='care'? {strength:'main',mobility:'main'}: k==='lift'? {strength:'main'}: {strength:'main',cardio:'some'}; }
const dLv=(k,p)=> discOf(p)[k]||'';
const dLive=(k,lv,p)=> DISC[k]&&DISC[k].live&&dLv(k,p)===lv;
// sports you have, in season or off season (paused ones are left out)
function sportsOn(p){ p=p||S.prof; return Object.entries(p.sports||{}).filter(([k,v])=>SPORT[k]&&v&&v.s!=='pause').map(([k,v])=>Object.assign({k},v)); }
// how much other hard activity your week has, from your in-season play days (feeds recovery and cardio)
//   (before you pick any sports, the older answer to "other sports or hard activity" still counts)
function sportLoad(p){ p=p||S.prof; return Object.keys(p.sports||{}).length? trainSport(p): (p.sport||'none'); }
/* in season: the day before you play goes easy on what the sport works hardest, so you play fresh, and the rest of the week
   makes those sets up. Playing 3 or more days a week, it only goes a little lighter (or those muscles would never get trained).
   Returns the muscles to spare, how far (as readiness), and the reason; or null. */
// the day you play and the day before: easier on what the sport works hardest (genDay0 only drops moves where those muscles
// do the main work; a shoulder guard for tennis doesn't empty an upper-body day)
function sportGuard(d){ const dw=dowOf(d), tm=dowOf(addD(d,1)), ms=new Set(), why=[]; let lvl=1;
  for(const x of sportsOn().filter(x=>x.s==='in'&&(x.days||[]).length)){ const S0=SPORT[x.k], today=x.days.includes(dw); if((!today&&!x.days.includes(tm))||!S0.guard.length) continue;
    const many=x.days.length>=3, when= today? 'today': 'tomorrow'; lvl=Math.min(lvl,many? .6: .3); for(const g of S0.guard) for(const m of GUARDM(g)) ms.add(m);
    why.push(many? `${S0.n} ${when}: today goes a little lighter on ${S0.gn}.`: `${S0.n} ${when}: today goes easy on ${S0.gn}, so you're fresher when you play. Those sets come later in the week.`); }
  return ms.size? {ms,why,lvl}: null; }
// the day you play and the day before: what the sport works hardest gets extra stretching
function sportCare(d){ const dw=dowOf(d), tm=dowOf(addD(d,1)), ms=new Set(), why=[];
  for(const x of sportsOn().filter(x=>x.s==='in'&&(x.days||[]).length)){ const S0=SPORT[x.k], today=x.days.includes(dw); if(!S0.guard.length||(!today&&!x.days.includes(tm))) continue;
    for(const g of S0.guard) for(const m of GUARDM(g)) ms.add(m); why.push(`${S0.n} ${today?'today':'tomorrow'}: extra stretches for ${S0.gn}.`); }
  return ms.size? {ms,why}: null; }
// the traits your sports (and sprinkled-in calisthenics) bring, as a list to take turns through
function traitList(d){ const t=[]; for(const x of sportsOn()) for(const tr of SPORT[x.k].tr) if(!t.includes(tr)) t.push(tr);
  if(dLv('calis')==='some') t.push('calis'); for(const tr of stageTraits(d)) if(!t.includes(tr)) t.push(tr);
  for(const k of ['yoga','dance','athletic']){ const lv=dLv(k); if(lv==='main'||lv==='some') t.push(k); } return t; }
// a main-focus discipline's own warm-up moves and stretches (they come first)
const traitMain=()=>traitList().filter(t=>TRAIT[t]&&TRAIT[t].d&&dLv(t)==='main');
const traitWarmMain=()=>[...new Set(traitMain().flatMap(t=>TRAIT[t].warm||[]))];
const traitCoolMain=()=>[...new Set(traitMain().flatMap(t=>TRAIT[t].cool||[]))];
/* moves from the newer library (data_next.js) join swaps and alternatives only once one of their groups is part of your week
   (a sport that brings it, a discipline you picked, even on demand), so nobody else's plans or swaps change */
let NXG=null;
function nxGroups(k){ if(!NXG){ NXG={}; if(typeof EX_NEXT!=='undefined') for(const [t,x] of Object.entries(TRAIT)) for(const id of [...(x.lift||[]),...(x.warm||[]),...(x.cool||[]),...(x.card||[])]) if(EX_NEXT[id]) (NXG[id]=NXG[id]||[]).push(t); }
  return NXG[k]||null; }
function grpOn(k){ if(typeof EX_NEXT==='undefined'||!EX_NEXT[k]) return true; const gs=nxGroups(k)||[], on=new Set(traitList());
  return gs.some(t=>on.has(t)||(DISC[t]&&dLv(t)==='demand')); }
// whose trait it is, for the reason line
function traitWho(tr){ if(tr==='calis') return 'bodyweight training'; const x=sportsOn().find(x=>SPORT[x.k].tr.includes(tr)); return x? (x.k==='other'&&S.prof.sportO? S.prof.sportO: SPORT[x.k].n).toLowerCase(): ''; }
// warm-up moves and cool-down stretches your sports ask for
const traitWarm=()=>[...new Set(traitList().flatMap(t=>(TRAIT[t]&&TRAIT[t].warm)||[]))];
const traitCool=()=>[...new Set(traitList().flatMap(t=>(TRAIT[t]&&TRAIT[t].cool)||[]))];
// pure bodyweight moves (nothing to load them with): what calisthenics as a main focus leans toward
const isBwMove=k=>{ const n=NEED[k]||{}; return !n.load&&!(n.need||[]).some(g=>g.some(x=>['cable','machines','bb','kb','bands'].includes(x))); };
/* ---------- the editor: the same in setup (su, answers kept in ui.setup.d) and on the Profile page (pd, saved as you tap) ---------- */
// what a sport changes, in a line
function sportFx(k,v){ const x=SPORT[k], tr=x.tr.filter(traitLive).map(t=>TRAIT[t].n.toLowerCase()), soon=x.tr.filter(t=>!traitLive(t)).map(t=>TRAIT[t].n.toLowerCase());
  if(k==='other') return 'Spotter keeps it in mind. Moves for it come later.';
  if(v.s==='pause') return 'Kept for later. Nothing changes until you set it back in season.';
  const adds= tr.length? `Workouts add ${listJoin(tr)}.`: '', later= soon.length? ` Work for ${listJoin(soon)} comes later.`: '';
  if(v.s==='off') return `${adds}${later}`.trim()||'Spotter keeps it in mind.';
  if(!(v.days||[]).length) return 'Pick the days you play, so Spotter keeps you fresh for them.';
  return `${(v.days||[]).length>=3? 'The day before you play goes a little lighter on': 'The day before you play goes easy on'} ${x.gn}. ${adds}${later}`.trim(); }
function trainEd(T,P,o){ const lifts=o.kind!=='stretch', dsc=T.disc, sp=T.sports;
  const rows=Object.entries(DISC).filter(([k])=>!(k==='strength'&&!lifts)).map(([k,x])=>{ const lv=dsc[k]||'', on=!!lv, fixed=k==='strength';
    const lvs= fixed? ['main','some']: ['main','some','demand'];
    const off= on&&lv!=='demand'&&['cardio','endurance','combat'].includes(k)&&o.cardOff? `<p class="tfx warn">${ico('heart')}${esc(o.cardOff)}</p>`: '';
    return `<div class="trow${on?' on':''}" data-anchor="tr-${k}">
      <button class="tro" data-act="${P}dsc" data-k="${k}" aria-pressed="${on}"${fixed?' aria-disabled="true"':''}><span class="tic">${ico(x.ic)}</span><span class="trt"><b>${esc(x.n)}</b><small>${esc(x.s)}</small>${x.live||k==='other'?'':'<em class="soon">Moves coming later</em>'}</span><i class="tck" aria-hidden="true">${ico('check')}</i></button>
      ${on?`<div class="seg sm tlv" role="group" aria-label="${esc(x.n)}: how much">${lvs.map(v=>`<button data-act="${P}dlv" data-k="${k}" data-v="${v}" aria-pressed="${lv===v}">${DLV[v]}</button>`).join('')}</div>
      ${k==='other'?`<label class="field trin">What is it?<input id="${P}discO" data-tro="${P}" data-f="discO" maxlength="30" value="${esc(T.discO||'')}" placeholder="Rucking, rowing, anything"></label>`:''}
      ${x.live&&x.fx&&!(fixed&&lv==='main')?`<p class="tfx">${esc(x.fx[lv])}</p>`:''}${off}`:''}</div>`; }).join('');
  const sps=Object.keys(SPORT).filter(k=>sp[k]).map(k=>{ const v=sp[k], x=SPORT[k];
    return `<div class="sprow" data-anchor="sp-${k}"><b>${esc(k==='other'? (T.sportO||'Something else'): x.n)}</b>
      ${k==='other'?`<label class="field trin">What is it?<input id="${P}sportO" data-tro="${P}" data-f="sportO" maxlength="30" value="${esc(T.sportO||'')}" placeholder="Volleyball, rowing, anything"></label>`:''}
      <div class="seg sm" role="group" aria-label="Season">${Object.entries(SEAS).filter(([s])=>!(x.noSeason&&s==='off')).map(([s,n])=>`<button data-act="${P}sse" data-k="${k}" data-v="${s}" aria-pressed="${v.s===s}">${x.noSeason&&s==='in'?'Playing':n}</button>`).join('')}</div>
      ${v.s==='in'?`<div class="chips sm dpk" role="group" aria-label="Days you play">${DOW.map((n,i)=>`<button class="chip" data-act="${P}sdy" data-k="${k}" data-v="${i}" aria-pressed="${(v.days||[]).includes(i)}">${n}</button>`).join('')}</div>`:''}
      <p class="tfx">${esc(sportFx(k,v))}</p></div>`; }).join('');
  return `<div class="trn">${rows}</div>
    <p class="lbl">Sports and hobbies<small>Pick any you play</small></p>
    <div class="chips sm spk" data-anchor="spk">${Object.entries(SPORT).map(([k,x])=>`<button class="chip" data-act="${P}spt" data-k="${k}" aria-pressed="${!!sp[k]}">${esc(x.n)}</button>`).join('')}</div>${sps}`; }
// your picks as the editor works on them
const trainOf=p=>({disc:clone(discOf(p)),sports:clone(p.sports||{}),discO:p.discO||'',sportO:p.sportO||''});
// one tap in the editor
function trainTap(T,f,t,lifts){ const k=t.dataset.k, v=t.dataset.v;
  if(f==='dsc'){ if(k==='strength') return false; if(T.disc[k]) delete T.disc[k]; else T.disc[k]= DISC[k].live&&!Object.values(T.disc).includes('main')? 'main': 'some'; }
  else if(f==='dlv'){ if(!DLV[v]||(k==='strength'&&v==='demand')) return false; T.disc[k]=v; }
  else if(f==='spt'){ if(T.sports[k]) delete T.sports[k]; else T.sports[k]={s:'in',days:[]}; }
  else if(f==='sse'){ if(!T.sports[k]||!SEAS[v]) return false; T.sports[k].s=v; }
  else if(f==='sdy'){ const x=T.sports[k]; if(!x) return false; const i=+v; x.days= x.days.includes(i)? x.days.filter(y=>y!==i): x.days.concat(i).sort((a,b)=>a-b); }
  else return false;
  if(lifts&&!T.disc.strength) T.disc.strength='main';
  return true; }
// the old other-sports answer, now worked out from your in-season play days
function trainSport(T){ const on=Object.values(T.sports||{}).filter(x=>x.s==='in'), n=new Set(on.flatMap(x=>x.days||[])).size; return n>=3? 'lots': n? 'some': 'none'; }
function openTrain(){ ui.pq='train'; const T=trainOf(S.prof);
  openSheet(`<div class="shh"><h2>What you train</h2><button class="btn ghost sm" data-act="close">Done</button></div>
    <p class="note">Your main focus shapes your plan. Sprinkle in works it into your week, and On demand is there when you ask for it.</p>
    ${!Object.keys(S.prof.sports||{}).length&&S.prof.sport&&S.prof.sport!=='none'?`<p class="note">You said you play other sports ${esc(SPORTS[S.prof.sport].toLowerCase())}. Pick them below so Spotter can plan around the days you play.</p>`:''}
    ${trainEd(T,'pd',{kind:kindOf(),cardOff:S.prof.cardio==='off'? 'Cardio is off in your plan right now. Turn it back on from the Plan page and this comes in.': ''})}`); }
// a change from the Profile page: saved now, and workouts already logged stay as they were
function trainSave(T){ const today=todayISO(); for(const d in S.progress) if(d<=today&&logCount(S.progress[d])) lockDay(d,true);
  Object.assign(S.prof,{disc:T.disc,sports:T.sports,discO:T.discO,sportO:T.sportO,sport:trainSport(T)}); GENV++; persist(); }
// one line for the Profile page
function trainLine(p){ p=p||S.prof; const D=discOf(p), mains=Object.keys(D).filter(k=>D[k]==='main').map(k=>k==='other'&&p.discO? p.discO: DISC[k].n);
  const sp=sportsOn(p).map(x=>x.k==='other'&&p.sportO? p.sportO: SPORT[x.k].n);
  return [mains.length? mains.join(', '): '', sp.length? sp.join(', '): ''].filter(Boolean).join(', ')||'Strength and muscle'; }
