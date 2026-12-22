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
/* All safe exercises supported by the user's equipment remain unlocked in search and swaps (no rigid discipline lockouts).
   Primary Focus ranks top matches first instead of hiding moves. */
let NXG=null;
function nxGroups(k){ if(!NXG){ NXG={}; if(typeof EX_NEXT!=='undefined') for(const [t,x] of Object.entries(TRAIT)) for(const id of [...(x.lift||[]),...(x.warm||[]),...(x.cool||[]),...(x.card||[])]) if(EX_NEXT[id]) (NXG[id]=NXG[id]||[]).push(t); }
  return NXG[k]||null; }
function grpOn(k){ return true; }
// Primary Focus ranking boost (0..0.18) so search and swaps surface best matches first without locking others out
function focusBoost(k,p){ const ex=EX[k]; if(!ex) return 0; const pf=pfocusOf(p);
  if(pf==='strength'){ const big=Object.values(ex.m||{}).filter(v=>v>=.5).length; return (!ex.warm&&!ex.nc&&((NEED[k]||{}).load||big>=2))? .14: (!ex.warm&&!ex.nc)? .06: 0; }
  if(pf==='health'){ return (ex.ph==='cool'||ex.ph==='warm'||ex.lo||/yog_|pil_|mob_|bal_/.test(k))? .14: .04; }
  if(pf==='stamina'){ return (ex.cardio||ex.ph==='cardio'||ex.type==='time'||/ath_|ply_/.test(k))? .15: 0; }
  if(pf==='sports'){ return (ex.pw||/rot_|lnd_|ath_|ply_|mob_/.test(k))? .16: (!ex.warm&&ex.uni)? .08: 0; }
  return 0; }
// calm note if a swap trades away muscle-building stimulus (e.g., loaded compound -> bodyweight or uncounted skill move)
function swapTradeNote(fromId,toId){ const a=EX[fromId], b=EX[toId]; if(!a||!b||a.warm||b.warm) return '';
  const aLoad=!!(NEED[fromId]||{}).load, bLoad=!!(NEED[toId]||{}).load;
  const aBig=Object.values(a.m||{}).filter(v=>v>=.5).length, bBig=Object.values(b.m||{}).filter(v=>v>=.5).length;
  if(b.nc&&!a.nc) return `Skill & power focus — won't count toward weekly muscle sets like ${a.name}.`;
  if(aLoad&&!bLoad&&b.eq==='bw') return `Bodyweight swap — lighter muscle-building load than ${a.name}, great for joint ease or control.`;
  if(aBig>=2&&bBig<2&&cosSim(a.m,b.m)<.72) return `Isolates fewer muscles than ${a.name}; Spotter keeps your weekly targets balanced.`;
  return ''; }
// whose trait it is, for the reason line
function traitWho(tr){ if(tr==='calis') return 'bodyweight training'; const x=sportsOn().find(x=>SPORT[x.k].tr.includes(tr)); return x? (x.k==='other'&&S.prof.sportO? S.prof.sportO: SPORT[x.k].n).toLowerCase(): ''; }
// warm-up moves and cool-down stretches your sports ask for
const traitWarm=()=>[...new Set(traitList().flatMap(t=>(TRAIT[t]&&TRAIT[t].warm)||[]))];
const traitCool=()=>[...new Set(traitList().flatMap(t=>(TRAIT[t]&&TRAIT[t].cool)||[]))];
// pure bodyweight moves (nothing to load them with): what calisthenics as a main focus leans toward
const isBwMove=k=>{ const n=NEED[k]||{}; return !n.load&&!(n.need||[]).some(g=>g.some(x=>['cable','machines','bb','kb','bands'].includes(x))); };

/* ---------- Focus & Variety + Sports editor (used in Setup and Drawer) ---------- */
function sportFx(k,v){ const x=SPORT[k], tr=x.tr.filter(traitLive).map(t=>TRAIT[t].n.toLowerCase()), soon=x.tr.filter(t=>!traitLive(t)).map(t=>TRAIT[t].n.toLowerCase());
  if(k==='other') return 'Spotter keeps it in mind.';
  if(v.s==='pause') return 'Kept for later. Nothing changes until you set it back in season.';
  const adds= tr.length? `Workouts add ${listJoin(tr)}.`: '', later= soon.length? ` Work for ${listJoin(soon)} comes later.`: '';
  if(v.s==='off') return `${adds}${later}`.trim()||'Spotter keeps it in mind.';
  if(!(v.days||[]).length) return 'Pick the days you play, so Spotter keeps you fresh for them.';
  return `${(v.days||[]).length>=3? 'The day before you play goes a little lighter on': 'The day before you play goes easy on'} ${x.gn}. ${adds}${later}`.trim(); }
function trainEd(T,P,o){ const sp=T.sports||{}, pf=T.pfocus||'strength', vr=T.variety||'balanced';
  const pfCards=Object.entries(PFOCUS).map(([k,x])=>`<button class="bopt${pf===k?' on':''}" data-act="${P}pfc" data-v="${k}" aria-pressed="${pf===k}"><b>${esc(x.n)}</b><small>${esc(x.s)}</small></button>`).join('');
  const vrSeg=`<div class="seg sm wrap" role="group" aria-label="Variety dial">${Object.entries(VARIETY).map(([k,x])=>`<button data-act="${P}var" data-v="${k}" aria-pressed="${vr===k}">${esc(x.n)}</button>`).join('')}</div>
    <p class="note sm">${esc(VARIETY[vr].s)}</p>`;
  const sps=Object.keys(SPORT).filter(k=>sp[k]).map(k=>{ const v=sp[k], x=SPORT[k];
    return `<div class="sprow" data-anchor="sp-${k}"><b>${esc(k==='other'? (T.sportO||'Something else'): x.n)}</b>
      ${k==='other'?`<label class="field trin">What is it?<input id="${P}sportO" data-tro="${P}" data-f="sportO" maxlength="30" value="${esc(T.sportO||'')}" placeholder="Volleyball, rowing, anything"></label>`:''}
      <div class="seg sm" role="group" aria-label="Season">${Object.entries(SEAS).filter(([s])=>!(x.noSeason&&s==='off')).map(([s,n])=>`<button data-act="${P}sse" data-k="${k}" data-v="${s}" aria-pressed="${v.s===s}">${x.noSeason&&s==='in'?'Playing':n}</button>`).join('')}</div>
      ${v.s==='in'?`<div class="chips sm dpk" role="group" aria-label="Days you play">${DOW.map((n,i)=>`<button class="chip" data-act="${P}sdy" data-k="${k}" data-v="${i}" aria-pressed="${(v.days||[]).includes(i)}">${n}</button>`).join('')}</div>`:''}
      <p class="tfx">${esc(sportFx(k,v))}</p></div>`; }).join('');
  return `<p class="lbl">Primary focus</p><div class="bigopts">${pfCards}</div>
    <p class="lbl">Variety dial</p>${vrSeg}
    <p class="lbl">Sports and hobbies<small>Optional — Spotter protects play days</small></p>
    <div class="chips sm spk" data-anchor="spk">${Object.entries(SPORT).map(([k,x])=>`<button class="chip" data-act="${P}spt" data-k="${k}" aria-pressed="${!!sp[k]}">${esc(x.n)}</button>`).join('')}</div>${sps}`; }
// your picks as the editor works on them
const trainOf=p=>({pfocus:pfocusOf(p),variety:varietyOf(p),disc:clone(discOf(p)),sports:clone(p.sports||{}),discO:p.discO||'',sportO:p.sportO||''});
// one tap in the editor
function trainTap(T,f,t,lifts){ const k=t.dataset.k, v=t.dataset.v;
  if(f==='pfc'){ if(!PFOCUS[v]) return false; T.pfocus=v; }
  else if(f==='var'){ if(!VARIETY[v]) return false; T.variety=v; }
  else if(f==='dsc'){ if(k==='strength') return false; if(T.disc[k]) delete T.disc[k]; else T.disc[k]= DISC[k].live&&!Object.values(T.disc).includes('main')? 'main': 'some'; }
  else if(f==='dlv'){ if(!DLV[v]||(k==='strength'&&v==='demand')) return false; T.disc[k]=v; }
  else if(f==='spt'){ if(T.sports[k]) delete T.sports[k]; else T.sports[k]={s:'in',days:[]}; }
  else if(f==='sse'){ if(!T.sports[k]||!SEAS[v]) return false; T.sports[k].s=v; }
  else if(f==='sdy'){ const x=T.sports[k]; if(!x) return false; const i=+v; x.days= x.days.includes(i)? x.days.filter(y=>y!==i): x.days.concat(i).sort((a,b)=>a-b); }
  else return false;
  if(lifts&&T.disc&&!T.disc.strength) T.disc.strength='main';
  return true; }
// the old other-sports answer, now worked out from your in-season play days
function trainSport(T){ const on=Object.values(T.sports||{}).filter(x=>x.s==='in'), n=new Set(on.flatMap(x=>x.days||[])).size; return n>=3? 'lots': n? 'some': 'none'; }
function openTrain(){ ui.pq='train'; const T=trainOf(S.prof);
  openSheet(`<div class="shh"><h2>Focus &amp; Variety</h2><button class="btn ghost sm" data-act="close">Done</button></div>
    <p class="note">Every safe move for your equipment stays open. Your focus puts the best matches first, and the variety dial sets how much sessions rotate.</p>
    ${trainEd(T,'pd',{kind:kindOf(),cardOff:S.prof.cardio==='off'? 'Cardio is off in your plan right now. Turn it back on from Train and this comes in.': ''})}`); }
// a change from Focus & Variety: saved now, and workouts already logged stay as they were
function trainSave(T){ const today=todayISO(); for(const d in S.progress) if(d<=today&&logCount(S.progress[d])) lockDay(d,true);
  Object.assign(S.prof,{pfocus:T.pfocus||pfocusOf(),variety:T.variety||varietyOf(),disc:T.disc,sports:T.sports,discO:T.discO,sportO:T.sportO,sport:trainSport(T)}); GENV++; persist(); }
// one line for Drawer / Profile
function trainLine(p){ p=p||S.prof; const pf=PFOCUS[pfocusOf(p)].n, vr=VARIETY[varietyOf(p)].n;
  const sp=sportsOn(p).map(x=>x.k==='other'&&p.sportO? p.sportO: SPORT[x.k].n);
  return [pf, vr, sp.length? sp.join(', '): ''].filter(Boolean).join(' · '); }

/* ---------- 7 Universal Pillars ("Switch It Up / Try a Session" on Train Tab) ---------- */
const PILLARS=[
  {id:'strength', n:'1. Strength & Muscle', ic:'db', tone:'push', s:'Classic progressive lifting sessions that build muscle and strength.',
    sessions:[
      {id:'str_upper', n:'Upper Body Pump', mins:30, type:'upper', note:'Chest, back, shoulders, and arms in 30 minutes.', moves:['db_bench_press','one_arm_row','seated_ohp','lateral_raise','db_curl','oh_tricep_ext']},
      {id:'str_lower', n:'Lower Body Strength', mins:35, type:'lower', note:'Quads, glutes, hamstrings, and calves.', moves:['goblet_squat','db_rdl','reverse_lunge','hip_thrust','single_leg_calf_raise','plank']},
      {id:'str_full', n:'Full-Body Express', mins:25, type:'full', note:'Big compound lifts covering the whole body fast.', moves:['goblet_squat','db_bench_press','one_arm_row','db_rdl','plank']}]},
  {id:'bodyweight', n:'2. Bodyweight & Skills', ic:'bw', tone:'pull', s:'Zero-weight calisthenics and body-control strength.',
    sessions:[
      {id:'bw_flow', n:'Calisthenics Full Body', mins:25, type:'full', note:'Push-ups, rows or pull-ups, split squats, and hollow core.', moves:['push_up','pull_up','inverted_row','bulgarian_split_squat','glute_bridge','hollow_hold']},
      {id:'bw_pushcore', n:'Push & Core Skill Builder', mins:20, type:'upper', note:'Crisp pressing control and deep trunk stability.', moves:['push_up','pike_push_up','diamond_push_up','dead_bug','plank','hollow_hold']}]},
  {id:'cardio', n:'3. Cardio & Endurance', ic:'heart', tone:'push', s:'Steady aerobic base or crisp interval blocks — no lifting fatigue.',
    sessions:[
      {id:'car_z2', n:'Steady Zone-2 Engine', mins:30, rec:1, cardioMin:20, note:'Easy talk-through pace to build heart health and recovery.', moves:['arm_circles','leg_swings','brisk_walk','hip_flexor_stretch','calf_stretch']},
      {id:'car_int', n:'Heart-Rate Intervals', mins:20, rec:1, cardioMin:12, note:'Short crisp bursts with full recovery between rounds.', moves:['march_in_place','arm_circles','shadow_boxing','high_knees','childs_pose','hamstring_stretch']}]},
  {id:'conditioning', n:'4. Conditioning & Circuits', ic:'flame', tone:'gold', s:'Fast-paced work blocks pairing full-body stamina and core.',
    sessions:[
      {id:'con_ath', n:'Athletic Conditioning Circuit', mins:25, type:'full', cardioMin:10, note:'Quick feet, total-body strength, and a steady sweat.', moves:['bodyweight_squat','push_up','mountain_climber','ath_fast_feet','ath_lateral_shuffle','plank']},
      {id:'con_box', n:'Shadow-Box & Core Burn', mins:20, rec:1, cardioMin:12, note:'Boxing rounds paired with trunk endurance.', moves:['arm_circles','shadow_boxing','dead_bug','plank','chest_stretch','childs_pose']}]},
  {id:'mobility', n:'5. Mobility & Recovery', ic:'leaf', tone:'good', s:'Joint resets, decompression, and slow breathing — counts as active recovery.',
    sessions:[
      {id:'mob_full', n:'Full-Body Joint Reset', mins:20, rec:1, note:'Opens hips, thoracic spine, hamstrings, and shoulders.', moves:['hip_circles','mob_thoracic_open_book','mob_worlds_greatest','hip_flexor_stretch','hamstring_stretch','figure_four_stretch','rec_breath_downreg']},
      {id:'mob_desk', n:'Desk & Back Decompression', mins:15, rec:1, note:'Unwinds tight hips, rounded upper back, and stiff calves.', moves:['arm_circles','rock_back','chest_stretch','childs_pose','knee_to_chest','calf_stretch','rec_breath_downreg']}]},
  {id:'mindbody', n:'6. Mind-Body & Low-Impact', ic:'breath', tone:'legs', s:'Yoga, mat Pilates, and barre for control, balance, and quiet strength.',
    sessions:[
      {id:'mb_yoga', n:'Yoga & Mat Pilates Flow', mins:25, type:'full', note:'Breath-led mobility with mat Pilates core and hip control.', moves:['yog_cat_cow','yog_downward_dog','yog_warrior_2','pil_hundred','pil_side_lying_leg','pil_heel_slides','yog_supine_twist']},
      {id:'mb_barre', n:'Barre Strength & Balance', mins:25, type:'lower', note:'Turnout, glute-hip endurance, and single-leg stability.', moves:['bal_tendu_degage','bal_center_balance','bal_barre_plie','bal_arabesque_lift','bal_turnout_clamshell','bal_releve_pointe_prep','figure_four_stretch']}]},
  {id:'athletic', n:'7. Sports & Athletic Prep', ic:'up', tone:'ac', s:'Crisp power, rotation, and soft landings that transfer to the field or court.',
    sessions:[
      {id:'ath_rot', n:'Golf & Tennis Rotation Prep', mins:25, type:'full', note:'Upper-back turn, rotational power, and anti-rotation core.', moves:['mob_golf_hip_tspine','rot_shadow_swing','rot_band_chop','rot_half_kneel_chop','rot_band_archer','one_arm_row','dead_bug']},
      {id:'ath_court', n:'Court Agility & Soft Landings', mins:20, type:'lower', note:'Quiet deceleration, lateral control, and single-leg strength.', moves:['lnd_snap_down','lnd_mini_jump_stick','lnd_lateral_hop_stick','ply_lateral_skater','ath_lateral_shuffle','single_leg_rdl','calf_stretch']}]}
];
function findTrySession(sid){ for(const p of PILLARS){ const s=p.sessions.find(x=>x.id===sid); if(s) return {pillar:p, sess:s}; } return null; }
function buildTryItems(sess,d){ const g=gearOf(d), lim=limSet(d), used=new Set(), items=[], low=RX().cardio.low, seated=seatedOn();
  const addK=k=>{ const e=EX[k]; if(!e||used.has(k)) return; used.add(k);
    const it={id:gid(items.length,k), ex:k, sets: e.warm? 1: (e.pw? 2: 3), wt:(NEED[k]||{}).load&&avail(k,g)!=='bw'? moveWt(k,d): 'bw'};
    if(e.type==='time') it.sec= e.ph==='cardio'&&sess.cardioMin? Math.min(TMAX,sess.cardioMin*60): (e.def.sec||40);
    else it.reps= e.pw? Math.max(5,Math.min(8,e.def.reps||6)): (e.def.reps||10);
    if(e.warm) it.blk= e.ph==='cardio'? 'cardio': e.ph==='cool'? 'cool': 'warm';
    items.push(it); };
  for(const k0 of sess.moves){ if(!EX[k0]) continue; let k=k0;
    if(low&&(JUMPS.includes(k)||RUNS.includes(k))) k= EX[k].ph==='cardio'? (seated? 'shadow_boxing': 'brisk_walk'): (seated? 'arm_circles': 'bodyweight_squat');
    const ex=EX[k]; if(!ex) continue;
    if(lim.has(k)||!avail(k,g)){
      if(ex.warm){ const alt=Object.keys(EX).find(x=>x!==k&&EX[x].warm&&EX[x].ph===ex.ph&&!used.has(x)&&!lim.has(x)&&avail(x,g)&&!(low&&(JUMPS.includes(x)||RUNS.includes(x)))); if(!alt) continue; k=alt; }
      else { const alt=alts(k,8,used,g).find(([x])=>!lim.has(x)); if(!alt) continue; k=alt[0]; } }
    addK(k); }
  if(seated&&items.length<3){
    const pool= sess.rec
      ? ['arm_circles','band_shoulder_dislocates','wrist_ext_flex_mob','skierg_z2','battle_rope_waves','shadow_boxing','cross_body_stretch','triceps_stretch','chest_stretch','seated_neck_trap_release','rec_breath_downreg']
      : ['seated_shoulder_press','mach_chest_press','lat_pulldown','seated_cable_row','db_curl','band_chest_press','band_seated_row','band_lat_pulldown','band_ohp','band_pull_apart','band_bicep_curl','band_tricep_pushdown','band_pallof_press','arm_circles','shadow_boxing','rot_seated_chair_twist','cross_body_stretch'];
    for(const x of pool){ if(items.length>=4) break; if(EX[x]&&!used.has(x)&&!lim.has(x)&&avail(x,g)) addK(x); } }
  return items; }
function trySessionPlanObj(sess,d){ const items=buildTryItems(sess,d), liftItems=items.filter(x=>!exOf(x).warm);
  const rx= sess.rec||!liftItems.length? {walk:sess.cardioMin||0, mob:items.filter(x=>phaseOf(x)==='warm').map(x=>x.ex), str:items.filter(x=>phaseOf(x)==='cool').map(x=>x.ex), hold:40}: null;
  return {name:sess.n.slice(0,24), type:seatedOn()&&sess.type==='lower'? 'upper': (sess.type||'full'), mins:sess.mins||25, items:liftItems.length? liftItems: items, rec:sess.rec||!liftItems.length? 1: 0, rx, why:[`Switch-it-up session: ${sess.note} Remaining days this week rebalance automatically to protect your weekly muscle targets.`]}; }
function viewTrySession(){ const pf=PFOCUS[pfocusOf()], vr=VARIETY[varietyOf()];
  return `<header class="phd mast m-lib">${pageHead('spark','Switch it up','Try a session','gold')}<p class="meta">Pick anything across all 7 pillars. Spotter previews how it fits your living week and rebalances remaining days so weekly targets stay protected.</p></header>
    <section class="card trfoc"><div><b>${esc(pf.n)} · ${esc(vr.n)} variety</b><small>Every safe move for your equipment is open. Tap to change your default focus or variety.</small></div><button class="btn sm ghost" data-act="trainopen">Adjust</button></section>
    <div class="pilgrid">${PILLARS.map(p=>`<section class="card pilcard">${ttl(p.ic,p.n,p.tone,p.s)}
      <div class="pilsess">${p.sessions.map(s=>`<button class="zrow prow" data-act="tryopen" data-sid="${s.id}"><span class="zi"><b>${esc(s.n)}</b><small>${s.mins} min · ${esc(s.note)}</small></span><i class="chev" aria-hidden="true">›</i></button>`).join('')}</div></section>`).join('')}</div>`; }
function openTryPreview(sid){ const hit=findTrySession(sid); if(!hit) return; const d=todayISO(), {pillar,sess}=hit, obj=trySessionPlanObj(sess,d);
  const P=preview(d,()=>{ S.gen[d]={name:obj.name,type:obj.type,mins:obj.mins,light:0,dl:0,items:obj.items.map(x=>mkItem(x)),pg:{},why:obj.why,...(obj.rec&&obj.rx?{rec:1,rx:obj.rx,sd:1}:{})}; });
  const cNote= sess.cardioMin? `Adds ~${sess.cardioMin} min of cardio to this week.` : obj.rec? 'Active recovery — zero heavy lifting fatigue, keeps your week fresh.' : 'Counts every hard set into your living week and rebalances the remaining days.';
  openSheet(`<div class="shh"><h2>${esc(sess.n)}</h2><button class="btn ghost sm" data-act="close">Close</button></div>
    <p class="note">${esc(pillar.n)} · ~${sess.mins} min · ${esc(cNote)}</p>
    ${tcard({ic:pillar.ic, h:`Use "${sess.n}" today`, why:sess.note, P, applyAct:`data-act="tryapply" data-sid="${sess.id}"`, applyTxt:'Use this session today', keepAct:'data-act="close"', keepTxt:'Keep original'})}`); }
function applyTrySession(sid){ const hit=findTrySession(sid); if(!hit) return; const d=todayISO(), u=snapshot(), {sess}=hit, obj=trySessionPlanObj(sess,d);
  S.gen[d]={name:obj.name,type:obj.type,mins:obj.mins,light:0,dl:0,items:obj.items.map(x=>mkItem(x)),pg:{},why:obj.why,...(obj.rec&&obj.rx?{rec:1,rx:obj.rx,sd:1}:{})};
  GENV++; persist(); closeAll(); goDate(d); go('today');
  toast(`${sess.n} is set for today.`,u,'Remaining days this week rebalance automatically.'); }
