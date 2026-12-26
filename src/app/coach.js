/* ---------- the coach: what your body, recovery and week call for ----------
   Everything here is worked out from what you've told Spotter and what you've logged, never from a goal you picked:
   - Recovery decides how many hard sets a week each muscle can grow from. Sleep, eating less, age and experience all
     change it (sleep under 6 hours cuts muscle growth and recovery noticeably in studies; so does a calorie deficit).
   - Your build decides priorities: an area that's small next to the rest of you gets more sets.
   - Body fat, daily movement and eating decide how much cardio is worth fitting in, and whether it should avoid jumping.
   - Every workout gets a warm-up (general, then moves for the muscles about to work), and a cool-down of stretches
     for the muscles that just worked. */
// focus areas from the build: the body regions that map onto each
const REG_FOCUS={arms:'arms',sh:'shoulders',chest:'chest',back:'back',core:'core',glutes:'legs',legs:'legs',calves:'legs'};
/* Capability-First Joint Cushion (replaces standalone BMI/weight cutoff):
   (a) Capability & experience is the primary gate — experienced/capable lifters are never downgraded by weight alone.
   (b) Body fat % / RFM drives health & fueling math.
   (c) Higher body weight combined with beginner/returning or non-jogger status quietly defaults to low-impact options
       (respectful, no stigmatizing labels, always overrideable via S.prof.impactOv). */
function jointCushion(p,B){ p=p||S.prof; B=B||bodyModel(S.body,p);
  if(p.impactOv) return false;
  const capable = p.exp==='reg' || p.jog==='twenty' || (p.jog==='ten' && ['mid','hi','top'].includes(p.push) && p.pull!=='none');
  if(capable) return false;
  const higherWt = (B.lb>=220) || (B.fat>.85);
  const uncond = (p.exp!=='reg') || (p.jog==='walk') || !p.jog;
  return !!(higherWt && uncond); }
let RXK='', RXV=null;
function RX(pp){ const p=pp||S.prof, b=S.body;
  const k=JSON.stringify([p.pfocus,p.variety,p.disc,p.sports,p.cyc,p.cycCtx,p.lact,p.bone,p.rti,p.impactOv,p.teenMode,p.seniorMode,p.seniorOff,p.adapt,p.adaptSide,lifeStage(todayISO(),p),p.kind,p.life,p.lifeT,p.exp,p.age,p.sex,p.sleep,p.move,p.eat,p.pro,p.cardio,p.stretch,p.limits,p.mins,p.days,p.push,p.pull,p.jog,p.stress,p.sport,p.tight,p.mob,fbBias(),prefNo().length,(S.pref||{}).mus,b.lb,b.hIn,b.bf,b.bfm,b.fat,b.tune,b.focus,b.waistIn,b.neckIn,b.hipIn,b.dist]);
  if(k===RXK&&RXV) return RXV; RXK=k;
  const B=bodyModel(b,p), age=p.age||0, why=[], fat=B.fat, lim=p.limits||[];
  const teen=teenOn(p), sen=seniorOn(p), senCap=seniorCapable(p), ad=adaptOf(p);
  // recovery
  let rec=1;
  if(p.sleep==='lo'){ rec*=.85; why.push(['moon','Short sleep, so fewer sets','Under 6 hours of sleep slows recovery, so each muscle gets about 15% fewer hard sets a week. More sleep is the cheapest way to grow faster.']); }
  else if(p.sleep==='mid') rec*=.94;
  if(eatLess(p)){ rec*=.9; why.push(['flame','Eating less: keep the muscle','Eating less means your body recovers a bit slower, so you get slightly fewer sets and keep the weights heavy. That tells your body to hold on to muscle while the fat comes off.']); }
  else if(p.eat==='more') rec*=1.05;
  if(age>=60) rec*=.85; else if(age>=50) rec*=.9; else if(age>=40) rec*=.95;
  // stress and other hard training draw on the same recovery as lifting
  if(p.stress==='hi'){ rec*=.9; why.push(['moon','A stressful time: fewer sets','Stress uses up some of the same recovery your muscles need, so the plan trims about 10% of the weekly sets. Sleep and food matter even more right now.']); }
  if(sportLoad(p)==='lots'){ rec*=.93; why.push(['out','Room for your other sport','You train hard 3 or more other days a week, so you get a little less lifting and cardio, to leave room to recover.']); }
  // your daily life already works your body: the harder it is, the less training on top of it you can recover from
  const LV=lifeOf(p), LT=p.lifeT||[];
  if(LV>=9){ rec*=.88; why.push(['body','Your days are hard physical work','Your job already loads your back, legs and grip, so you get about 12% fewer sets. Heavy lower-back exercises are swapped for supported ones, and cool-downs add more back stretches.']); }
  else if(LV>=7){ rec*=.93; why.push(['body','A physically demanding day job','Your days already work you hard, so you get slightly fewer sets. Exercises that load the lower back are swapped for supported ones, and cool-downs add joint care.']); }
  else if(LV>=5) { rec*=.97; why.push(['body','On your feet most of the day','Cool-downs add calf, foot and low-back relief, and leg work stays sensible so standing all day doesn\'t get harder.']); }
  if(LT.includes('sleep')) rec*=.95;
  if(teen) why.push(['spark','Teen Mode','Technique first, 8 to 15 reps, steady form before adding weight, and enough food to grow. No weight-loss targets.']);
  if(sen) why.push(['clock','Senior Mode',senCap? 'Longer warm-ups and a little balance work are built in. You keep progressing as usual.': 'A slower tempo, joint-friendly exercises, longer warm-ups and a little balance work are built in.']);
  else if(age>=40) why.push(['clock','Longer warm-ups',`At ${age}, joints and tendons like a longer warm-up and stretches held a little longer. Both are built in.`]);
  if(ad==='seated') why.push(['body','Seated / Wheelchair Mode','Workouts, warm-ups, cardio, and weekly muscle targets are tailored for seated upper-body and core training.']);
  else if(ad==='one_arm') why.push(['body',`One-Arm Mode (${p.adaptSide==='l'?'Left':'Right'})`,'Upper-body exercises and swaps are ones you can do with one arm, logged for that side. Lower body trains as usual.']);
  else if(ad==='one_leg') why.push(['body',`One-Leg Mode (${p.adaptSide==='l'?'Left':'Right'})`,'Lower-body exercises and swaps are single-leg or on a supported machine, logged for that side. Upper body trains as usual.']);
  const base= p.exp==='new'? 12: p.exp==='back'? 18: 20, top=Math.round(base*rec), topF=Math.round(base*rec*1.15+.5);
  if(p.exp==='new') why.push(['chart','A gentle start','New lifters grow well on fewer sets: up to about 12 hard sets a week for each muscle, at most 3 sets of one exercise. That leaves energy to learn good form.']);
  const sess= p.exp==='new'||(age>=55&&!senCap)||p.sleep==='lo'? 8: 10;
  // priorities from your build: an area well below the rest of you gets extra sets
  const regs=Object.keys(B.mus).filter(r=>r!=='core'), avgM=regs.reduce((a,r)=>a+B.mus[r],0)/regs.length;
  const autoF=[...new Set(regs.filter(r=>B.mus[r]<=avgM-.1).map(r=>REG_FOCUS[r]))].filter(f=>!(b.focus||[]).includes(f));
  if(autoF.length) why.push(['up',`Extra work for your ${listJoin(autoF.map(f=>FOCUS_N[f].toLowerCase()))}`,`From your build, ${autoF.length>1?'these areas are':'this area is'} smaller next to the rest of you, so ${autoF.length>1?'they get':'it gets'} about 15% more sets each week until things even out.`]);
  // a position you can reach but can't hold yet: the muscles that hold it get extra sets
  const PSTR={hinge:['hamstrings','glutes'],squat:['quads','glutes'],ovh:['side_delts','upper_back']};
  const F=[...new Set([...(b.focus||[]),...autoF].flatMap(f=>FOCUS[f]||[]).concat(Object.keys(POS).filter(k=>['weak','hard'].includes(mobOf(p,k))).flatMap(k=>PSTR[k])))];
  for(const k in POS){ const v=mobOf(p,k), P=POS[k]; if(!v||v==='ok') continue;
    const st=listJoin(P.str.map(t=>TIGHT[t].n.toLowerCase()));
    why.push(['body', v==='pain'? `${P.n}: nothing that hurts`: v==='weak'? `${P.n}: building the strength to hold it`: `${P.n}: loosening up for it`,
      v==='pain'? `Exercises that put you in that position are out for now. If it keeps hurting, a physical therapist can find out why.`
      : `${v==='hard'?'Exercises that need it are swapped for ones you can do now.':'Exercises that hold you there the whole set are swapped for supported ones, and the rest use a shorter range.'}${v==='weak'?' Extra sets for the muscles that hold the position, so it gets easier.':` Stretches for your ${st} go into every warm-up and cool-down.`} Spotter asks you to check it again in three weeks.`]); }
  // cardio: more when there's fat to lose or the day is spent sitting, less when you're lean and building
  let wk= teen? 60: fat<.25? 30: fat<.5? 60: fat<.8? 90: 120;
  if(eatLess(p)) wk+=30; if(p.eat==='more'&&fat<.5) wk=Math.min(wk,30);   // (pregnant / teen: no fat-loss boost)
  if(LV<=2) wk+=20; else if(LV>=9) wk-=50; else if(LV>=7) wk-=35; else if(LV>=5) wk-=20;
  { const sl=sportLoad(p); if(sl==='some') wk-=20; else if(sl==='lots') wk-=45; }
  // Primary Focus and any saved discipline picks shape cardio (cardio you turned off stays off)
  const DL=k=>(discOf(p)[k]||''), pf=pfocusOf(p), cMain=DL('cardio')==='main'||DL('endurance')==='main'||pf==='stamina';
  if(p.cardio!=='off'){ wk= Math.max(wk,cMain? 45: 0); wk*= (DL('cardio')==='main'||DL('endurance')==='main')? 1.5: pf==='stamina'? 1.35: DL('combat')==='main'? 1.25: DL('endurance')==='some'? 1.15: 1; if(DL('strength')==='some'&&p.kind!=='stretch'&&(DL('cardio')||DL('endurance')||DL('combat'))) wk*=1.25; }
  wk*={auto:1,more:1.5,less:.5,off:0}[p.cardio||'auto']; wk*=1+.25*fbBias().card; wk=Math.max(0,Math.round(wk/5)*5);
  // low impact: capability-first joint cushion (never a standalone weight/BMI or age cutoff for experienced lifters) + explicit joint/bone/walk signals
  const cushion=jointCushion(p,B);
  const ageLow=((age>=55||sen)&&(!senCap||!!p.seniorMode))&&!p.impactOv;
  const low= lim.includes('knee')||lim.includes('back')||!!p.bone||ageLow||p.jog==='walk'||cushion||ad==='seated'||ad==='one_leg';
  if(cushion) why.push(['heart','Low impact to start','Low-impact cardio and supported strength exercises keep your joints comfortable while you get going. Change it any time under Limits in the Menu.']);
  // (endurance as your main focus keeps it steady: long easy cardio builds the base distance needs)
  // (pregnant: a pace you can talk through, so no bursts)
  const ST=lifeStage(todayISO(),p);
  const ints= ST&&ST.s==='preg'? false: DL('endurance')==='main'&&DL('cardio')!=='main'? false: p.jog==='twenty'? !low&&(age<60||senCap): p.exp!=='new'&&!low&&(age<50||senCap)&&!cushion;
  if(p.jog==='walk') why.push(['heart','Cardio you can talk through','Walking now builds the base for more later. Brisk walks and marching count fully toward your weekly cardio.']);
  { const fb=fbBias(), no=prefNo().length;
    if(fb.vol<0) why.push(['spark','A little less work for now','Your recent ratings said workouts were too hard or too long, so each muscle gets a few fewer sets a week. It eases back as new ratings come in.']);
    else if(fb.vol>0) why.push(['spark','A little more work','Your recent ratings said workouts felt easy, so each muscle gets a few more sets a week.']);
    if(fb.card<0) why.push(['heart','Less cardio for now','You said there was too much cardio, so the cardio at the end of workouts is shorter.']);
    if(no) why.push(['swap',`${plural(no,'exercise')} left out`,'Exercises you didn\'t like, or that hurt, stay out of your plans. To bring one back, go to Train, then Exercises, then Left out.']); }
  if(p.pull==='none') why.push(['up','Working toward your first pull-up','Rows build the same back muscles for now. Once you can do one pull-up, change your answer in Fitness Profile and they join your plan.']);
  const days=Math.max(1,p.days||3), mins=p.mins||30;
  // at most about a quarter of a workout goes to cardio, so the lifting keeps its time; the rest is walking on days off
  // how much of a session cardio can take: a quarter, more when cardio, endurance, stamina, or combat is a main focus
  const csh=Math.min(.5,((DL('cardio')==='main'||DL('endurance')==='main')? .4: pf==='stamina'? .35: DL('combat')==='main'? .33: .25)+(DL('strength')==='some'&&p.kind!=='stretch'? .1: 0)), ccap= cMain||csh>.3? 30: 20;
  let per= wk? Math.max(5,Math.min(ccap,Math.round(wk/days/5)*5,Math.max(5,Math.floor(mins*csh/5)*5))): 0; if(mins<=20) per=Math.min(per,5); if(mins<=15) per=0;
  const walk=Math.max(0,wk-per*days);
  if(wk>0) why.push(['heart',`About ${wk} minutes of cardio a week`, `${fat>=.5&&!teen?'Cardio helps burn off fat and keeps your heart healthy.':'Cardio stays balanced for heart health and stamina without eating into recovery.'}${per?` Up to ${per} minutes go at the end of a workout${ints?' (short bursts take less)':''}`:''}${walk>=15?`, and an easy walk on rest days covers the rest.`:'.'}${low?' It sticks to low-impact options, easy on knees and back.':''}`]);
  else if(p.cardio==='off') why.push(['heart','No cardio','You turned cardio off. Walking more on your own still helps your heart and recovery.']);
  // warm-up and cool-down
  const gen= mins<=20? (sen? 120: 90): age>=40||sen||p.move==='sit'? 180: 120, mob= mins<=20? 1: mins<=40? 2: 3;
  const coolN= p.stretch===0? 0: mins<=20? 2: mins<=40? 3: 4, hold= age>=40||sen||p.move==='sit'? 40: 30;
  if(p.move==='sit') why.push(['body','Desk-day extras','Sitting most of the day tightens the front of your hips and rounds your upper back, so warm-ups and cool-downs lean toward opening those up.']);
  if(p.pro==='rarely') why.push(['spark','Protein is your easy win','Muscle is built from protein. Getting some at every meal (a palm-sized portion) can make as much difference as the workouts themselves.']);
  // spare the lower back: 1 on demanding days, 2 on heavy ones (or when you lift heavy things all day)
  const spare= LV>=9? 2: LV>=7||LT.includes('load')? 1: 0;
  if(p.kind==='care') why.push(['body','Body care built in','An extra mobility exercise in every warm-up, and longer cool-downs with stretches held a little longer.']);
  // what you train, in a line each: these lead the reasons, since they're your own picks
  const tw=[];
  if(p.kind!=='stretch'){
    if(pf==='health') tw.push(['leaf','Whole-body health focus','Balanced lifting paired with extra mobility in warm-ups and cool-downs.']);
    else if(pf==='stamina'&&p.cardio!=='off') tw.push(['heart','Stamina & conditioning focus','More weekly cardio and conditioning finishers alongside supportive strength work.']);
    else if(pf==='sports') tw.push(['up','Sports & athletic prep','Quick power and turning exercises before lifting. Your weekly strength targets stay the same.']);
    if(p.cardio!=='off'&&DL('cardio')==='main') tw.push(['heart','Cardio is a main focus','More cardio each week, with short hard bursts on the days you\'re fresh for them.']);
    if(p.cardio!=='off'&&DL('endurance')==='main') tw.push(['out','Endurance is a main focus','More easy, steady cardio to build your endurance. Leg strength stays in your week.']);
    if(p.cardio!=='off'&&DL('combat')==='main') tw.push(['flame','Combat training','Shadow boxing is your cardio, with a little more of it each week.']);
    if(DL('calis')==='main') tw.push(['bw','Bodyweight first','Push-ups, pull-ups, dips and split squats come before the weighted versions whenever your equipment allows.']);
    if(DL('mobility')==='main'&&p.kind!=='care') tw.push(['leaf','Mobility is a main focus','An extra mobility exercise in every warm-up, and longer cool-downs with stretches held a little longer.']);
    if(DL('strength')==='some') tw.push(['db','Lifting sprinkled in','Lifting stays in your week, and more of each session goes to your main focus.']); }
  for(const x of sportsOn(p)){ const S0=SPORT[x.k], nm=x.k==='other'&&p.sportO? p.sportO: S0.n, tr=S0.tr.filter(traitLive).map(t=>TRAIT[t].n.toLowerCase());
    if(x.k==='other') continue;
    tw.push(['out', x.s==='in'? `${nm}, in season`: `${nm}, off season`,
      (tr.length? `Workouts add ${listJoin(tr)}. `: '')+(x.s==='in'&&(x.days||[]).length? (x.days.length>=3? `The day before you play goes a little lighter on ${S0.gn}.`: `The day before you play goes easy on ${S0.gn}, and the rest of the week makes up those sets.`): x.s==='in'? 'Pick the days you play in Focus & Variety, so Spotter can keep you fresh for them.': 'No rest days around play while it\'s off season.')]); }
  why.unshift(...stageWhyLines(p),...tw);
  RXV={rec,top,topF,sess,spare,life:LV,maxSets:p.exp==='new'?3:5,F,autoF,cardio:{wk,per,low,ints,walk,sh:csh},warm:{gen,mob},cool:{n:coolN,hold},why,fat,B};
  return RXV; }
/* rest between sets, by the kind of move. Big lifts that use several large muscles need about 2 to 3 minutes to get your
   strength back; smaller moves about 60 to 90 seconds; holds a minute. Your rest setting nudges all of them up or down
   from these (60 in the setting is Spotter's own times; 0 turns the rest timer off). */
const REST_BASE={big:90, comp:90, iso:60, hold:45};
function restKind(ex){ if(ex.type!=='reps') return 'hold'; const big=Object.entries(ex.m).filter(([k,v])=>MAIN.includes(k)&&v>=.5).length;
  const heavy=['quads','hamstrings','glutes','lats','chest','upper_back'].some(k=>(ex.m[k]||0)>=1); return big>=2&&heavy? 'big': big>=2? 'comp': 'iso'; }
function restSec(ex){ if(!ex||ex.warm) return 15; if(!S.rest) return 0; return Math.max(30,Math.min(180,REST_BASE[restKind(ex)]+(S.rest-60))); }
// the same for working out how long a workout takes. With the timer off you still rest, on your own time: counted as nothing, a
// 30-minute workout filled up with five sets of everything
const restEst=ex=> S.rest||!ex||ex.warm? restSec(ex): REST_BASE[restKind(ex)];
// the rest setting in words
const restLab=()=> !S.rest? 'Off': S.rest===60? 'Standard': `${S.rest>60?'+':'−'}${Math.abs(S.rest-60)} sec`;

/* ----- the parts around the lifting, built fresh for each day ----- */
// stretches for each muscle that worked today
const STRETCH={quads:['quad_stretch','hip_flexor_stretch'],hamstrings:['hamstring_stretch'],glutes:['figure_four_stretch','knee_to_chest'],calves:['calf_stretch'],
  chest:['chest_stretch'],front_delts:['chest_stretch'],lats:['childs_pose'],upper_back:['childs_pose','cross_body_stretch'],rear_delts:['cross_body_stretch'],
  side_delts:['cross_body_stretch'],triceps:['triceps_stretch'],biceps:['chest_stretch'],abs:['cobra_stretch'],obliques:['cobra_stretch'],lower_back:['knee_to_chest','childs_pose'],adductors:['butterfly_stretch']};
// relief your daily life asks for: calves and feet when you stand all day, the lower back when you lift or bend,
// the chest and shoulders when you reach overhead, and more of all of it after a hard day (X: that day's check-in)
function lifeStretch(X){ const p=S.prof, LV=lifeOf(p), T=p.lifeT||[], o={}, add=(k,v)=>{ if(EX[k]) o[k]=(o[k]||0)+v; };
  if(LV>=5||T.includes('feet')||T.includes('floor')) add('calf_stretch',2);
  if(LV>=5||T.includes('load')||T.includes('bend')) { add('knee_to_chest',1.5); add('childs_pose',1); }
  if(LV>=9){ add('childs_pose',2); add('knee_to_chest',1.5); }
  if(T.includes('reach')){ add('chest_stretch',1.5); add('cross_body_stretch',1); }
  if(T.includes('bend')) add('hip_flexor_stretch',1);
  if(X&&X.hard){ add('calf_stretch',3); add('knee_to_chest',2.5); add('childs_pose',2); if(X.hard===2) add('hamstring_stretch',1.5); }
  return o; }
// moves that get the day's muscles moving before they work
const MOB={upper:['arm_circles','rock_back','inchworm'],lower:['leg_swings','hip_circles','bodyweight_squat'],sit:['hip_circles','rock_back']};
const UPPER=['chest','lats','upper_back','side_delts','rear_delts','biceps','triceps'], LOWER=['quads','hamstrings','glutes','calves'];
const blkItem=(pre,ex,sets,sec,o)=>Object.assign({id:pre+ex,ex,sets,sec,wt:'bw',blk:pre==='w-'?'warm':pre==='c-'?'cardio':'cool'},o||{});
// what cardio is doing for you, for anyone asking for less: with fat to lose it's part of the result, so say so
function cardioWhy(){ const R=RX(), fatJob= !pregOn(S.prof)&&!teenOn(S.prof)&&(R.fat>=.5||eatLess()); return {fatJob, wk:R.cardio.wk, per:R.cardio.per}; }
// which cardio this day gets: whatever machine you have, else something for the space you're in; for those fit enough,
// short bursts every other day, taking turns between the burst moves so it isn't the same one every time
// after a heavy leg workout (o.legs): no running and no jumping; the bike, rower or a walk is easier on tired legs
// offline 2024 Adult Compendium MET fueling for completed cardio/conditioning logged on date d
function cardioFuel(d){ const p=S.progress&&S.progress[d||todayISO()]; if(!p||!p.l) return {min:0,kcal:0,carb:0,waterL:0,waterOz:0};
  const kg=(S.body.lb||170)*KG; let sec=0, kcal=0;
  for(const id in p.l) for(const x of (p.l[id]||[])){ const ex=x&&EX[x.e]; if(!ex) continue;
    const isCardio=ex.ph==='cardio'||ex.cardio||ex.kind==='steady'||ex.kind==='int'||ex.kind==='cond';
    if(!isCardio) continue;
    const s=x.s>0? x.s: (x.r>0? x.r*3: 0); if(s<=0) continue;
    const met=ex.met||(ex.kind==='int'||ex.kind==='cond'? 8.0: 5.5);
    sec+=s; kcal+=Math.max(0,met-1)*kg*(s/3600); }
  if(!sec) return {min:0,kcal:0,carb:0,waterL:0,waterOz:0};
  const k=Math.round(kcal/5)*5, min=Math.round(sec/60), wL=Math.round(sec/3600*.55*100)/100;
  return {min, kcal:k, carb:Math.round(k*.12), waterL:wL, waterOz:Math.round(wL*33.814)}; }
// (o.not: moves already in the day. '' when nothing here fits you: the day goes without)
function cardioPick(g,R,d,role,o){ const lim=limSet(d), legs=!!(o&&o.legs), no=(o&&o.not)||new Set(), h=g&&g.has||{};
  const hiImp=k=>JUMPS.includes(k)||RUNS.includes(k)||['easy_jog','high_knees','jump_rope','burpee'].includes(k)||!!(EX[k]&&EX[k].safety&&EX[k].safety.high_impact);
  // a warm-up that opens on something other than the machine the day's cardio is on (o.near)
  const uses=k=>((NEED[k]||{}).need||[]).flat().map(baseEq), near=o&&o.near? uses(o.near): [];
  const ok=k=>EX[k]&&!no.has(k)&&!(near.length&&uses(k).some(x=>near.includes(x)))&&avail(k,g)&&!lim.has(k)&&!(R.cardio.low&&hiImp(k))&&!(legs&&hiImp(k));
  const fav=a=>a.filter(k=>liked(k)).concat(a.filter(k=>!liked(k)));
  // Seated / Wheelchair or One-Leg mode: strictly upper-body / seated-accessible cardio (SkiErg, battle ropes, shadow boxing)
  if(seatedOn()||oneLegOn()){
    const sPool=fav([h.skierg&&'skierg_z2', h.ropes&&'battle_rope_waves', 'shadow_boxing', h.skierg&&'skierg_int', 'arm_circles'].filter(Boolean));
    return sPool.find(k=>ok(k)&&k!==(role==='warm'? 'skierg_int': 'arm_circles'))||'';
  }
  const ST=lifeStage(d), meno=!!(ST&&ST.s==='meno');
  // commercial cardio machines (low-impact staples first so knee/bone/joint-cushion users always land on smooth machines)
  const commFeet=[h.treadmill&&'incline_treadmill_walk', h.elliptical&&'elliptical_cruise', h.stair_climber&&'stair_climber_steady', h.skierg&&'skierg_z2', (h.tread||h.out)&&'brisk_walk', !R.cardio.low&&(h.treadmill||h.tread)&&'treadmill_easy_run', !R.cardio.low&&(h.tread||h.out)&&'easy_jog'];
  const commSit=[h.bike&&'spin_bike_z2', h.bike&&'recumbent_bike_flush', h.rower&&'rower_z2', h.bike&&'air_bike_steady', h.bike&&'bike_ride', h.rower&&'rowing'];
  const commLow=[h.treadmill&&'incline_treadmill_walk', h.elliptical&&'elliptical_cruise', h.bike&&'spin_bike_z2', h.bike&&'recumbent_bike_flush', h.rower&&'rower_z2', h.skierg&&'skierg_z2', h.sled&&'backward_sled_drag', h.bike&&'bike_ride', h.rower&&'rowing', (h.tread||h.out)&&'brisk_walk'];
  const uniq=a=>[...new Set(a.filter(Boolean))];
  // menopause: weight-bearing cardio on your feet first; low-impact profiles lead with smooth low-impact machines
  const steady=fav(uniq(R.cardio.low? commLow.concat(commFeet,commSit): meno? commFeet.concat(commSit): commSit.concat(commFeet)));
  if(role==='warm'&&meno&&!R.cardio.low&&S.prof.exp!=='new'&&ok('jumping_jacks')) return 'jumping_jacks';
  if(role==='warm') return steady.find(k=>EX[k]&&EX[k].lo&&ok(k))||(R.cardio.low||S.prof.exp==='new'? []: ['jumping_jacks']).concat('march_in_place','shadow_boxing').find(ok)||'';
  // you asked for easier cardio: steady and low impact, never bursts
  if(fbBias().easy||(S.dayx[d]||{}).per) return steady.find(k=>ok(k))||['march_in_place','shadow_boxing'].find(ok)||'';
  // combat as a main focus: shadow boxing is the cardio (sprinkled in: every other time)
  { const cb=dLv('combat'); if(cb==='main'&&ok('shadow_boxing')&&daysBetween('2024-01-01',d)%2===0) return 'shadow_boxing'; }
  if(dLv('endurance')==='main'&&dLv('cardio')!=='main'){ const s0=steady.find(ok); if(s0) return s0; }
  const odd=(dowOf(d)%2)===1;
  const machInt=uniq([h.rower&&'rower_500m_int', h.bike&&'spin_bike_climb_int', h.bike&&'air_bike_sprint_int', h.skierg&&'skierg_int', h.stair_climber&&'stair_climber_int', h.sled&&'backward_sled_drag', h.ropes&&'battle_rope_waves', !R.cardio.low&&h.treadmill&&'treadmill_hill_int']);
  const bw0= R.cardio.low? ['shadow_boxing','march_in_place']: R.cardio.ints? ['shadow_boxing','high_knees','jump_rope','burpee']: ['shadow_boxing','high_knees','jump_rope'];
  // athletic power picked: quick feet and side shuffles lead the bursts
  const ath=dLv('athletic'), bw= ath==='main'||ath==='some'? (R.cardio.low? ['ath_lateral_shuffle']: ['ath_fast_feet','ath_lateral_shuffle']).concat(bw0): bw0;
  const bok=fav(uniq(machInt.concat(bw)).filter(ok)), turn=Math.floor(daysBetween('2024-01-01',d)/2), rot=bok.length? bok.slice(turn%bok.length).concat(bok.slice(0,turn%bok.length)): [];
  let pool=(R.cardio.ints&&odd? rot.concat(steady): steady.concat(rot)).filter(ok);
  if(dLv('combat')&&dLv('combat')!=='demand'&&rot.includes(pool[0])&&ok('shadow_boxing')) pool=['shadow_boxing'];
  return pool[0]||['march_in_place','shadow_boxing'].find(ok)||''; }
// how the last round of this burst move went: rounds planned, rounds done, and the work time
function burstLast(ex,d){ for(const k of Object.keys(S.progress).filter(x=>x<d).sort().reverse()){ const p=S.progress[k], L=p.l&&p.l['c-'+ex]; if(!L||!L.length) continue;
  const done=(p.d||{})['c-'+ex]||L.length, of=L[0].of||done, sec=L[0].ps||L[0].s||0;
  if(sec>180||(of<2&&sec>90)) return null;   // one long steady block (easier cardio) isn't rounds to build on: the rounds start over
  return {done:Math.min(done,of),of,sec,reps:L[0].pr||0}; } return null; }
/* hard bursts: a few rounds, sized to how fit you are, then one more each time you finish them all, up to about six
   minutes of work and rest. Miss rounds and it steps back to what you managed. Respects maxSec caps on high-impact/turf drills. */
function cardioItem(ex,mins,d){ const e=EX[ex], p=S.prof, fit= p.jog==='twenty'? 2: p.jog==='ten'&&p.exp!=='new'? 1: 0;
  if((e.kind==='int'||e.kind==='cond'||e.type==='reps'||ex==='jump_rope')&&!(fbBias().easy&&e.type==='time')){
    const reps=e.type==='reps', rope=ex==='jump_rope'||ex==='jump_rope_int', rest= reps? 45: fit===2? 30: 40;
    const rawMax= reps? 10: rope? 60: e.maxSec? Math.min(90,e.maxSec): 40;
    const w0= reps? [5,6,8][fit]: Math.min(rawMax, rope? [30,40,50][fit]: [20,25,30][fit]);
    let n=[4,4,5][fit], w=w0; const L=d&&burstLast(ex,d);
    if(L){ w= reps? (L.reps||w0): (L.sec||w0);
      if(L.done<L.of){ n=Math.max(3,L.done); if(L.done<=L.of/2) w=Math.max(reps?4:15,w-(reps?1:5)); }
      else { n=L.of+1; if(n>6){ n=Math.max(4,L.of-1); w=Math.min(rawMax,w+(reps?1:5)); } } }
    if(!reps&&e.maxSec) w=Math.min(w,e.maxSec);
    // about six minutes at most, and never more than the time the day has for cardio
    const cap=Math.max(3,Math.min(Math.floor(390/((reps?w*3:w)+rest)),Math.floor(mins*60/((reps?w*3:w)+rest))));
    n=Math.max(3,Math.min(n,cap,8));
    return reps? blkItem('c-',ex,n,0,{reps:w,rs:rest}): blkItem('c-',ex,n,w,{rs:rest}); }
  const sec=Math.min(TMAX, e.maxSec? Math.min(mins*60, e.maxSec): mins*60);
  return blkItem('c-',ex,1,sec); }
// one cool-down item: a hold for most stretches, or slow reps for a moving one (open book, thread the needle)
// (n: how many times over, on a stretching day with few stretches to choose from; tools, heat, cold and breathing are done once)
const coolItem=(k,hold,n)=>{ const e=EX[k], s= n>1&&!k.startsWith('rec_')? n: 1; return e.type==='reps'? blkItem('k-',k,s,0,{reps:e.def.reps}): blkItem('k-',k,s,Math.max(e.def.sec,hold)); };
const coolMost=M=>M<=12? 1: M<=15? 2: M<=20? 3: 9;
// build the warm-up, cardio and cool-down around a day's lifting (main may already hold warm-ups saved in the workout)
function dayBlocks(d,main,g,o){ o=o||{}; const R=RX(), lim=limSet(d), have=new Set(main.map(x=>x.ex)), did=o.did||{warm:[],cardio:[],cool:[]}, vol=loVol(main.filter(x=>!exOf(x).warm));
  // a recovery day built from your recent training (see recoveryPlan): loosening moves, an easy walk, then the stretches it picked
  if(o.plan){ const P=o.plan, w=[], c=[], k=[];
    for(const x of P.mob){ const e=EX[x]; if(!e||lim.has(x)||!avail(x,g)||partOf(e)!=='warm') continue; w.push(e.type==='reps'? blkItem('w-',x,1,0,{reps:e.def.reps}): blkItem('w-',x,1,e.def.sec)); }
    if(P.walk>0){ const ck=cardioPick(g,Object.assign({},R,{cardio:Object.assign({},R.cardio,{low:true,ints:false})}),d,'warm',{not:new Set(w.map(x=>x.ex))}); if(ck) c.push(blkItem('c-',ck,1,P.walk*60)); }
    for(const x of P.str) if(EX[x]&&!lim.has(x)&&avail(x,g)) k.push(coolItem(x,P.hold||R.cool.hold,P.again));
    return {warm:w,cardio:c,cool:k}; }
  const up=UPPER.reduce((a,k)=>a+(vol[k]||0),0), lo=LOWER.reduce((a,k)=>a+(vol[k]||0),0), core=(vol.abs||0)+(vol.lower_back||0), any=up+lo+core>0, light=!!o.light, rec=!!o.recover;
  // a bonus workout has its own length; everything else follows your usual minutes
  const X=S.dayx[d]||{}, sp=(S.pref||{}).str||0, M=o.mins||S.prof.mins||30, gen= M<=12? 60: M<=20? 90: R.warm.gen, mobL= S.prof.kind==='care'? '': (dLv('mobility')||(pfocusOf()==='health'?'main':'')), mob=(M<=20? 1: M<=40? 2: 3)+(M>12&&(S.prof.kind==='care'||mobL==='main')?1:0), coolN= S.prof.stretch===0? 0: M<=12? 1: Math.max(1,Math.min(5,(M<=20? 2: M<=40? 3: 4)+sp+(mobL==='main'||mobL==='some'?1:0)));
  const warm=[], cardio=[], cool=[];
  // cardio after the lifting, so your strength goes into the weights (picked first, so the warm-up opens with something else)
  const AG= typeof actGuard==='function'? actGuard(d): null;
  let per= rec? Math.max(15,Math.round(M*.5/5)*5): R.cardio.per? Math.min(R.cardio.per,Math.max(5,Math.floor(M*(R.cardio.sh||.25)/5)*5)): 0; if(M<=20&&!rec) per=0; if(light) per=Math.round(per/2/5)*5;
  // logged real-life cardio trims or drops redundant post-lift cardio (full aerobic credit >= 45 min drops it; moderate credit trims it)
  if(AG&&AG.cardioDrop>0&&!rec&&per>0){ per= AG.cardioDrop>=45? 0: Math.max(5,Math.round(per*.5/5)*5); }
  // (and after a heavy leg workout, nothing that pounds tired legs: cycling or rowing beats running there)
  const legs= lo>=6&&lo>up;
  const ck= per>0? cardioPick(g,R,d,'main',{legs,not:new Set([...have,...did.warm,...did.cool])}): ''; if(ck){ const ci=cardioItem(ck,per,d); if(legs&&!['easy_jog','high_knees','jump_rope','burpee'].includes(ck)) ci.gr='legs'; cardio.push(ci); have.add(ck); }
  // warm-up: a couple of minutes to raise your heart rate, then moves for the muscles about to work
  if(any||rec){ const gk=cardioPick(g,R,d,'warm',{not:new Set([...have,...did.cardio]),near:ck}), ge=EX[gk];
    // high-impact warm-ups (jumping jacks) stay short: past their cap, marching in place fills the time and a short burst ends it
    if(!ge){}
    else if(ge.maxSec&&gen>ge.maxSec&&EX.march_in_place&&!lim.has('march_in_place')&&!have.has('march_in_place')&&gk!=='march_in_place'){ const b= gen>=120? 45: 30;
      warm.push(blkItem('w-','march_in_place',1,gen-b)); warm.push(blkItem('w-',gk,1,b)); have.add('march_in_place'); }
    else warm.push(ge.kind==='int'? blkItem('w-',gk,1,Math.min(60,gen)): blkItem('w-',gk,1,Math.min(gen,ge.maxSec||gen)));
    if(ge) have.add(gk);
    const stored=main.filter(x=>phaseOf(x)==='warm').length;
    // a sport's warm-up move goes first (taking turns day to day when you have more than one)
    // (a main-focus discipline's warm-up moves take that spot first)
    const twm=traitWarmMain().filter(k=>EX[k]&&EX[k].warm), tw=(twm.length? twm: traitWarm()).filter(k=>EX[k]&&EX[k].warm), tw1= tw.length? [tw[daysBetween('2024-01-01',d)%tw.length]]: [];
    const tm=effTight().flatMap(t=>(TIGHT[t]||{mob:[]}).mob);
    const seatedMob=['arm_circles','band_shoulder_dislocates','wrist_ext_flex_mob','rot_seated_chair_twist'];
    const pools= seatedOn()? [...seatedMob]: [...tw1,...tm.slice(0,1),...(lo>up*.6? MOB.lower: []),...(up>lo*.6? MOB.upper: []),...tm,...(S.prof.move==='sit'? MOB.sit: []),...MOB.upper,...MOB.lower,...seatedMob];
    let n=Math.max(0,mob+(ge?0:1)-stored); for(const k of pools){ if(n<=0) break; if(have.has(k)||lim.has(k)||!avail(k,g)) continue; const e=EX[k];
      // held stretches, rolling and breathing are for the cool-down, whatever list they turn up in
      if(partOf(e)!=='warm') continue;
      warm.push(e.type==='reps'? blkItem('w-',k,1,0,{reps:e.def.reps}): blkItem('w-',k,1,e.def.sec)); have.add(k); n--; } }
  // cool-down: stretches for what worked, most-worked first
  // (a 15 or 20 minute workout stays one, however many reasons there are to stretch more)
  const n=Math.min(rec? 9: coolMost(M),(rec? Math.max(3,coolN): light? Math.max(0,coolN-1): coolN)+(X.hard&&coolN>0?1:0)+(AG&&AG.cool.length&&coolN>0?1:0));
  // pregnant or after birth: pelvic floor squeezes every workout day, even with stretching turned off (the 2025 Canadian
  // postpartum guideline asks for daily pelvic floor training)
  const STc=lifeStage(d), pfOn= !!(STc&&['preg','post'].includes(STc.s)&&EX.rec_pelvic_floor&&!lim.has('rec_pelvic_floor')&&!have.has('rec_pelvic_floor'));
  if(pfOn&&n<=0) cool.push(blkItem('k-','rec_pelvic_floor',1,EX.rec_pelvic_floor.def.sec));
  if(n>0){ const sc={}; for(const [m,v] of Object.entries(vol)) for(const k of (STRETCH[m]||[])) sc[k]=(sc[k]||0)+v*(MAIN.includes(m)?1:.5);
    if(S.prof.move==='sit') sc.hip_flexor_stretch=(sc.hip_flexor_stretch||0)+3, sc.chest_stretch=(sc.chest_stretch||0)+1.5;
    for(const [k,v] of Object.entries(lifeStretch(X))) sc[k]=(sc[k]||0)+v;
    for(const t of effTight()) for(const k of (TIGHT[t]||{str:[]}).str) sc[k]=(sc[k]||0)+2.5;
    // your sports' stretches, and on a play day (or the day before) extra care for what the sport works hardest
    for(const k of traitCool()) sc[k]=(sc[k]||0)+2.5;
    for(const k of traitCoolMain()) sc[k]=(sc[k]||0)+2;
    { const SC=sportCare(d); if(SC) for(const m of SC.ms) for(const k of (STRETCH[m]||[])) sc[k]=(sc[k]||0)+2; }
    // logged real-life activity cool-down relief (e.g., upper-back rotation, hip decompression, calf relief)
    if(AG&&AG.cool.length) for(const k of AG.cool) sc[k]=(sc[k]||0)+12;
    if(rec) for(const k of ['childs_pose','hamstring_stretch','hip_flexor_stretch','chest_stretch']) sc[k]=(sc[k]||0)+1;
    if(seatedOn()) for(const k of ['cross_body_stretch','triceps_stretch','chest_stretch','seated_neck_trap_release','rec_breath_downreg']) sc[k]=(sc[k]||0)+4;
    // period cramps: stretches that relax the belly and lower back
    if(X.per==='c') for(const k of ['childs_pose','knee_to_chest','cobra_stretch','figure_four_stretch']) sc[k]=(sc[k]||0)+3;
    // recovery you have here takes a stretch's place: rolling or massage for what worked hardest goes first, and slow
    // breathing ends the session for body care, a hard day or a very physical life (heat and cold wait for the Finish screen)
    const pf= pfOn? 'rec_pelvic_floor': null;
    const tool= n>=2? recTool(vol,g,lim,have,lifeOf(S.prof)): null, calm= n>=3&&!lim.has('rec_breath_downreg')&&(S.prof.kind==='care'||X.hard||lifeOf(S.prof)>=9);
    const pick=Object.entries(sc).filter(([k])=>['cool','warm'].includes(partOf(EX[k]))&&avail(k,g)&&!lim.has(k)&&!have.has(k)&&k!==tool&&k!==pf&&!(calm&&k==='rec_breath_downreg')).sort((a,b)=>b[1]-a[1]).slice(0,Math.max(0,n-(tool?1:0)-(calm?1:0)-(pf?1:0)));
    if(pf) cool.push(blkItem('k-',pf,1,EX[pf].def.sec));
    if(tool) cool.push(blkItem('k-',tool,1,Math.min(EX[tool].def.sec,45)));
    for(const [k] of pick) cool.push(coolItem(k,R.cool.hold+(sp>0||mobL==='main'?10:0)));
    if(calm) cool.push(blkItem('k-','rec_breath_downreg',1,120)); }
  return {warm,cardio,cool}; }
// the rolling or massage move for the area that worked hardest, with whatever tool is here (feet too, for a life on your feet)
function recTool(vol,g,lim,have,LV){ const sc=Object.assign({},vol); if(LV>=5) sc.feet=(sc.feet||0)+Math.max(2,LV-3);
  let best=null, bv=0; for(const [m,v] of Object.entries(sc)){ if(v<=bv) continue; const k=(m==='feet'? ['rec_ball_plantar']: REC_AREA[m]||[]).find(x=>EX[x]&&avail(x,g)&&!lim.has(x)&&!(have&&have.has(x)));
    if(k){ best=k; bv=v; } } return best; }
// heat or cold to finish a day without lifting: cold fits best on a day off, so a cold plunge comes first when you have one
// (on a stretching-only plan with both, heat and cold take turns day to day; pregnancy strictly locks all heat/cold via limSet)
function recTherm(g,lim,turn){ const ok=k=>EX[k]&&avail(k,g)&&!lim.has(k), cold=['rec_ice_bath','cold_plunge'].find(ok)||null, heat=['rec_sauna','sauna_session','rec_steam_room','rec_hot_bath'].find(ok)||null;
  return cold&&heat&&turn%2? heat: cold||heat; }
// a day's full session in order: warm-up, the lifting, cardio, cool-down
function withBlocks(d,out,g,r,full){
  // easy cardio you saved ahead of your lifts is there to warm you up; any other cardio goes after them, so your strength goes into the weights
  const l0=out.findIndex(x=>phaseOf(x)==='main'), own=out.map((x,i)=> i<l0&&phaseOf(x)==='cardio'&&exOf(x).lo&&!['int','cond'].includes(exOf(x).kind)? Object.assign({},x,{wu:1}): x);
  // a warm-up, cardio or stretch you've logged stays in the day as you did it, whatever changed since (equipment, a limit, your
  // minutes). It takes the place of one of the new picks, so nothing is asked for twice
  const P=S.progress[d]||{}, at0={w:'warm',c:'cardio',k:'cool'}, kept={warm:[],cardio:[],cool:[]};
  for(const id in P.l||{}){ const x=(P.l[id]||[])[0], n=(P.d||{})[id]||0; if(!n||!x||!BIDRE.test(id)||!(EX[x.e]||{}).warm||own.some(y=>y.id===id)) continue;
    kept[at0[id[0]]].push(Object.assign(blkItem(id.slice(0,2),id.slice(2),Math.max(n,x.of||0),x.s!=null? Math.max(5,x.ps||x.s||0): 0,x.s!=null? {}: {reps:x.pr||x.r||1}),{ex:x.e})); }
  const B=dayBlocks(d,own,g,{light:r&&r.light&&!full,recover:r&&r.L&&r.L.rec,mins:r&&r.L&&r.L.mins,plan:r&&r.L&&r.L.rx,did:{warm:kept.warm.map(x=>x.ex),cardio:kept.cardio.map(x=>x.ex),cool:kept.cool.map(x=>x.ex)}}), sub=S.subs[d]||{}, mod=S.mods[d]||{};
  for(const ph in kept){ const gone=kept[ph].filter(x=>!B[ph].some(y=>y.id===x.id)); if(!gone.length) continue; const done=B[ph].filter(y=>(P.d||{})[y.id]>0);
    B[ph]=gone.concat(done,ph==='cardio'? []: B[ph].filter(y=>!done.includes(y)&&!gone.some(z=>z.ex===y.ex)).slice(0,Math.max(0,B[ph].length-done.length-gone.length))); }
  const fix=a=>a.filter(it=>!(mod[it.id]&&mod[it.id].skip)).map(it=>{ let x= sub[it.id]&&EX[sub[it.id]]? swapItem(it,sub[it.id],d): it; x=Object.assign({},x,{blk:it.blk});
    const md=mod[it.id]; if(md) for(const f of ['sets','reps','sec']) if(md[f]&&f in x) x[f]=md[f]; if(it.rs!=null) x.rs=it.rs; return x; });
  // the first warm-up raises your heart rate, then your own warm-ups, the rest of Spotter's, and a balance primer; jumps and
  // other crisp power primers open the lifting. Your own cardio and stretches lead Spotter's. phaseOf says which part each
  // move is in, and inParts holds the session to warm-up, lifting, cardio, cool-down, whatever was saved or picked
  const at=ph=>own.filter(x=>phaseOf(x)===ph), pr=x=>!!(x.primer||(exOf(x).pw&&exOf(x).nc)), W=at('warm'), L=at('main');
  return inParts([].concat(fix(B.warm.slice(0,1)),W.filter(x=>!pr(x)),fix(B.warm.slice(1)),W.filter(pr),L.filter(pr),L.filter(x=>!pr(x)),at('cardio'),fix(B.cardio),at('cool'),fix(B.cool))); }
const PHN={warm:'Warm-up',main:'Workout',cardio:'Cardio',cool:'Cool-down'};
// a part of the session as the theme knows it: data-phase on an element gives it that part's colours (the --phase-* set at
// the top of theme.css, the only place those colours are written)
const PHX={warm:'warmup',main:'lifting',cardio:'cardio',cool:'cooldown',fin:'finish'}, phA=ph=>`data-phase="${PHX[ph]||'lifting'}"`;
// its name on a soft pill with a dot, for lists that run through more than one part
const phPill=(ph,extra)=>`<span class="phb" ${phA(ph)}><i aria-hidden="true"></i>${ph==='main'?'Lifting':PHN[ph]}${extra?`<em>${extra}</em>`:''}</span>`;

/* ----- train anyway: a workout for a day off, from what's rested and what the week still needs ----- */
// how worked each muscle still is: the last three days of logged sets, yesterday counting most
function freshness(d,noSore){ const fat={};
  for(let k=1;k<=3;k++){ const dt=addD(d,-k), p=S.progress[dt]; if(!p) continue; if(!p.v) snapVol(dt); const v=(S.progress[dt]&&S.progress[dt].v)||{}, w=k===1? 1: k===2? .6: .25;
    for(const m in v) fat[m]=(fat[m]||0)+v[m]*w; }
  // what you said is sore counts like a hard day for those muscles
  if(!noSore) for(const dt of [d,addD(d,-1)]) for(const m of soreMs(dt)) fat[m]=(fat[m]||0)+(dt===d? 6: 3);
  return fat; }
function suggestDay(d,mins,seed){ const R=RX(), g=gearOf(d), lim=limSet(d), F=R.F, fat=freshness(d), ws=wkStart(d), done=wkDoneVol(ws), plan={}, why=[];
  for(const dt of wkDates(ws)) if(dt>d) for(const it of itemsFor(dt)) addVol(plan,it,1);
  const am=activeMain(), need={}, ready={}; for(const m of am){ need[m]=Math.max(0,tgt(m)*(F.includes(m)?1.15:1)-(done[m]||0)-(plan[m]||0)); ready[m]=Math.max(0,1-(fat[m]||0)/6); }
  // muscles worth training today: rested, and short for the week (or simply rested when the week is already covered)
  const rank=am.map(m=>[m,(need[m]+1.2)*ready[m]*(F.includes(m)?1.3:1)]).filter(x=>x[1]>.9&&ready[x[0]]>=.5).sort((a,b)=>b[1]-a[1]);
  const tired=am.filter(m=>ready[m]<.5).sort((a,b)=>ready[a]-ready[b]);
  if(rank.length<2){ // nothing rested enough to lift hard: easy cardio and a long stretch instead
    why.push(`Most of your muscles worked hard in the last couple of days, so today is easy cardio and stretching. That moves blood through tired muscles and helps them recover.`);
    return {name:'Active recovery',items:[],why,rec:1,mins}; }
  const lift=Math.max(8,mins-blockMins(mins)), used=new Set(), items=[], hit={};
  let rot=seed||0;
  for(const [m] of rank){ if(items.length>=6) break; if((hit[m]||0)>=1.5) continue;
    const ids=(SLOT[MSLOT[m]]||[]).filter(k=>!used.has(k)&&!lim.has(k)&&avail(k,g)&&(EX[k].m[m]||0)>=1&&Object.keys(EX[k].m).every(x=>!MAIN.includes(x)||(EX[k].m[x]||0)<.5||ready[x]>=.4));
    if(!ids.length) continue; const k=ids[rot++%Math.min(ids.length,3)], P=presc(k,'comp',d,g,{phase:0,deload:false,energy:''});
    // (your own weights and reps from last time, the same as any other workout)
    const it=keepLoad(P,{id:newId(),ex:k,sets:S.prof.exp==='new'?2:3,wt:P.wt}); if(P.sec) it.sec=P.sec; else it.reps=P.reps;
    const f=fitGear(it,g,lim,used)||it; items.push(f); used.add(f.ex); for(const [x,v] of Object.entries(exOf(f).m)) hit[x]=(hit[x]||0)+v; }
  if(!items.length) return {name:'Active recovery',items:[],why:['No lifting fits your equipment and limits right now, so this is easy cardio and stretching.'],rec:1,mins};
  // fit the time: trim the extras first, or add sets to the top moves when there's room
  let guard=0; while(minsOf(items)>lift&&items.length>2&&guard++<20){ const sm=items.filter(x=>x.sets>2); if(sm.length) sm[sm.length-1].sets--; else items.pop(); }
  guard=0; while(guard++<20){ const c=items.find(x=>x.sets<R.maxSets-(S.prof.exp==='new'?0:1)&&minsOf(items)+itemMin(Object.assign({},x,{sets:1}))<=lift+1); if(!c) break; c.sets++; }
  const gs=new Set(items.map(x=>exGroup(x.ex))), label= gs.has('legs')&&(gs.has('push')||gs.has('pull'))? 'Full body': gs.has('push')&&gs.has('pull')? 'Upper body': gs.has('push')? 'Push': gs.has('pull')? 'Pull': gs.has('legs')? 'Legs': 'Core';
  const top=rank.slice(0,3).map(x=>x[0]).filter(m=>items.some(it=>(exOf(it).m[m]||0)>=1));
  if(top.length) why.push(`${cap1(mList(top))} ${top.length>1?'are':'is'} rested${top.some(m=>need[m]>=2)?' and short of ' +'this week\'s sets':''}, so ${top.length>1?'they lead':'it leads'} today.`);
  const restN=tired.filter(m=>MAIN.includes(m)).slice(0,3);
  if(restN.length) why.push(`${cap1(mList(restN))} worked hard in the last two days, so ${restN.length>1?'they sit':'it sits'} this one out.`);
  return {name:'Bonus: '+label,items,why,mins}; }
// minutes the warm-up, cardio and cool-down usually take for a session of this length
function blockMins(mins,noCardio,R){ R=R||RX(); const age=S.prof.age||0, M=mins||30;
  const mobL= S.prof.kind==='care'? '': dLv('mobility');
  const gen= M<=12? 60: M<=20? 90: R.warm.gen, mob=(M<=20? 1: M<=40? 2: 3)+(M>12&&(S.prof.kind==='care'||mobL==='main')?1:0), coolN= S.prof.stretch===0? 0: Math.min(coolMost(M),(M<=20? 2: M<=40? 3: 4)+(mobL==='main'||mobL==='some'?1:0));
  const card= noCardio||M<=20? 0: R.cardio.per? Math.min(R.cardio.per,Math.max(5,Math.floor(M*(R.cardio.sh||.25)/5)*5)): 0;
  return Math.round(gen/60+mob*.75+coolN*(R.cool.hold+20)/60*(age>=40?1.1:1)+card); }
// a workout's length warm-up to cool-down (saved workouts only hold the lifting)
const fullMins=items=>{ try{ return minsOf(withBlocks(todayISO(),items.map(x=>Object.assign({},x)),gearOf(todayISO()),null)); }catch(e){ return minsOf(items); } };

/* ----- a rest day: what your body could use, from what you've done lately and how you feel -----
   Light movement and stretching on a day off move blood through worked muscles and ease soreness better than sitting
   still; the stretches go to what worked hardest, what you said is sore, and the spots you told us are tight.
   Recovery itself happens in sleep and food, so the plan ends with those. */
function recoveryPlan(d,o){ o=o||{}; const R=RX(), g=gearOf(d), lim=limSet(d), fat=freshness(d,true), sore=soreMs(d), why=[];
  let tot=MAIN.reduce((a,m)=>a+(fat[m]||0),0), last=null, src='log';
  for(let k=1;k<=3&&!last&&!o.solo;k++){ const dt=addD(d,-k); if(planOf(dt).L) last=dt; }
  // nothing logged lately: the last planned workout stands in for what you did
  if(tot<1&&last){ src='plan'; for(const it of itemsFor(last)) if(!exOf(it).warm) for(const [m,w] of Object.entries(exOf(it).m)) fat[m]=(fat[m]||0)+w*(+it.sets||0)*.6; tot=MAIN.reduce((a,m)=>a+(fat[m]||0),0); }
  const sc={}, add=(k,v)=>{ if(EX[k]&&avail(k,g)&&!lim.has(k)) sc[k]=(sc[k]||0)+v; };
  for(const [m,v] of Object.entries(fat)) for(const k of (STRETCH[m]||[])) add(k,v*(MAIN.includes(m)?1:.5));
  for(const m of sore) for(const k of (STRETCH[m]||[])) add(k,6);
  for(const t of effTight()) for(const k of TIGHT[t].str) add(k,4);
  if(S.prof.move==='sit'){ add('hip_flexor_stretch',3); add('chest_stretch',1.5); }
  if(seatedOn()) add('seated_neck_trap_release',2);
  for(const [k,v] of Object.entries(lifeStretch(S.dayx[d]||{}))) add(k,v);
  for(const k of ['childs_pose','hamstring_stretch','hip_flexor_stretch','chest_stretch']) add(k,.5);
  // your sports' stretches, and on a play day (or the day before) extra care for what the sport works hardest
  for(const k of traitCool()) add(k,2);
  const SC=sportCare(d); if(SC) for(const m of SC.ms) for(const k of (STRETCH[m]||[])) add(k,3);
  // on its own, every stretch is in the running and the order turns a little each day, so the days don't repeat
  const n0=Math.abs(daysBetween('2020-01-06',d));
  if(o.solo){ const all=[...new Set(Object.values(STRETCH).flat())].filter(k=>EX[k]); all.forEach((k,i)=>add(k,.3+((i*7+n0*3)%all.length)/all.length*.9)); }
  // on its own (stretching and recovery only), the session grows with your minutes
  const M=o.mins||0, nStr= o.solo? (M<=15? 4: M<=25? 5: M<=40? 6: 8): sore.length||tot>20? 5: 4, nMob= o.solo? (M<=12? 1: M<=20? 2: 3): 2;
  const best=Object.entries(sc).sort((a,b)=>b[1]-a[1]).map(x=>x[0]); let str=best.slice(0,nStr);
  // two loosening moves for the half of the body that worked, and anything tight
  const lo=LOWER.reduce((a,k)=>a+(fat[k]||0),0), up=UPPER.reduce((a,k)=>a+(fat[k]||0),0);
  const rot=a=>o.solo? a.slice(n0%a.length).concat(a.slice(0,n0%a.length)): a;
  const mob=[...new Set([...effTight().flatMap(t=>TIGHT[t].mob),...rot(o.solo? [...MOB.upper,...MOB.lower]: lo>=up? MOB.lower: MOB.upper),...MOB.sit,...MOB.upper,...MOB.lower])].filter(k=>EX[k]&&k!=='bodyweight_squat'&&avail(k,g)&&!lim.has(k)).slice(0,nMob);
  // an easy walk; it also covers the cardio that doesn't fit in your workouts
  const off=Math.max(1,7-(S.prof.days||3)), wm=Math.round(R.cardio.walk/off/5)*5, walkable=!seatedOn()&&!oneLegOn()&&!!(g.has.out||g.has.tread||g.has.treadmill),
    // (on its own the walk takes about a third of your minutes; marching or shadow boxing on the spot never goes past ten)
    walk= S.prof.cardio==='off'? 0: Math.min(o.solo&&M? Math.max(5,Math.round(M*.35/5)*5): 30, walkable? 30: 10, Math.max(10,wm||15)), hold= o.solo&&M>=45? 60: R.cool.hold>=40? 45: 40;
  const top=MAIN.filter(m=>(fat[m]||0)>=2).sort((a,b)=>fat[b]-fat[a]).slice(0,3);
  if(sore.length) why.push(`You said your ${mList(sore.slice(0,4))}${sore.length>4?' and more':''} ${vb(sore,'feels','feel')} sore. Easy movement and stretching ease soreness better than staying still.`);
  if(top.length) why.push(src==='log'? `Your ${mList(top)} did the most work in the last few days, so the stretches start there.`: `Built around ${dayTitle(last)} on ${nice(last,{weekday:'long'})}: your ${mList(top)} worked hardest.`);
  if(effTight().length) why.push(`Plus the spots that feel tight: ${listJoin(effTight().map(t=>TIGHT[t].n.toLowerCase()))}.`);
  if(SC) why.push(...SC.why);
  if(!why.length) why.push('A general loosen-up: an easy walk, then stretches for the big muscles.');
  // recovery you have here: rolling or massage for what worked hardest first (two on a stretching day), then the stretches,
  // then heat or cold (a day off is the right time for cold), then slow breathing to wind down
  // (with nothing lifted lately, as on a stretching-only plan, the areas take turns day to day)
  const ar= Object.values(fat).some(v=>v>0)? fat: Object.fromEntries(['quads','upper_back','calves','glutes','lats','hamstrings'].map((m,i)=>[m,1+((i+n0)%6)/10]));
  // (a second tool goes to a different area)
  let tools=[]; const ar2=Object.assign({},ar); for(let q=0;q<(o.solo?2:1);q++){ const t=recTool(ar2,g,lim,new Set(tools),q? 0: lifeOf(S.prof)); if(!t) break; tools.push(t);
    for(const m of Object.keys(EX[t].hm||{})) ar2[m]=0; if(t==='rec_ball_plantar') ar2.calves=0; }
  let therm= !o.solo||M>=30? recTherm(g,lim,o.solo?n0:0): null, brk= o.solo&&n0%2? 'rec_box_breathing': 'rec_breath_downreg', breath= lim.has(brk)||(o.solo&&M&&M<=15)? null: brk;
  let mid=str.slice(0,Math.max(2,str.length-tools.length));
  let again=1; const plMin=(a,n)=>Math.round(mob.length*.75+walk+a.reduce((x,k)=>x+itemMin(coolItem(k,hold,n||again)),0));
  // pregnant or after birth: pelvic floor squeezes come first
  const ST=lifeStage(d), pf= ST&&['preg','post'].includes(ST.s)&&EX.rec_pelvic_floor&&!lim.has('rec_pelvic_floor')? 'rec_pelvic_floor': null;
  const all=()=>[...(pf?[pf]:[]),...tools,...mid,...(therm?[therm]:[]),...(breath?[breath]:[])];
  // a stretching day keeps to your minutes: stretches give way to the recovery you have, down to three (two in ten minutes)
  if(o.solo&&M) while(mid.length>(M<=12? 2: 3)&&plMin(all())>M+1) mid=mid.slice(0,-1);
  // still over: the second tool goes, then the heat or cold (a bath alone can take half of a short day)
  if(o.solo&&M){ if(tools.length>1&&plMin(all())>M+3) tools=tools.slice(0,1); if(therm&&plMin(all())>M+3) therm=null;
    // time left (no walk, or a long session): more stretches
    for(const k of best){ if(mid.length>=11||plMin(all())>=M-2) break; if(!mid.includes(k)) mid.push(k); }
    // and when no more of them suit you (seated, or most of your body off limits): the same ones again, up to three times each
    while(again<3&&plMin(all(),again+1)<=M) again++; }
  str=all();
  const recWhy=[]; if(tools.length) recWhy.push(`Rolling first with your ${listJoin([...new Set(tools.map(t=>REC_TOOLN[EX[t].tool].toLowerCase()))])}, then the stretches.`);
  if(therm) recWhy.push(EX[therm].cold? `${EX[therm].name} near the end: a day without lifting is the right time for cold.`: `${EX[therm].name} near the end. Drink water after.`);
  if(pf) recWhy.unshift('Pelvic floor squeezes first: doing them daily lowers the risk of leaking, in pregnancy and after birth.');
  if(ST&&ST.gentle&&o.solo) why.unshift('Recovering after birth: an easy walk, gentle stretches and pelvic floor squeezes. Skip anything that hurts. Workouts come back once your doctor or midwife says you\'re ready.');
  why.push(...recWhy); const mins=plMin(str);
  return {mob,walk,str,hold,again,why,mins,sore,top}; }
// stretching and recovery only: each of your days is a mobility and stretching session, built like a recovery day
// (A: a workout day with no exercise you can do, which becomes one too and says why)
function stretchDay(d,A){ genFresh(); const key='s'+d; if(key in GENC) return GENC[key]; GENC[key]=null;
  const X=S.dayx[d]||{}; if(X.type==='rest'||(!A&&!trainDows().includes(dowOf(d)))) return null;
  const mins=X.mins||S.prof.mins||30, P=recoveryPlan(d,{solo:1,mins});
  return GENC[key]={id:'auto',name:stageGentle(d)? 'Gentle recovery': 'Stretch and mobility',items:[],rec:1,mins:Math.max(10,P.mins),rx:{walk:P.walk,mob:P.mob,str:P.str,hold:P.hold,...(P.again>1? {again:P.again}: {})},why:A? A.why.slice(0,1).concat(P.why): P.why,auto:1}; }
function startRecovery(d,t){ const P=recoveryPlan(d), u=snapshot();
  S.bonus[d]={name:'Recovery',items:[],rec:1,mins:Math.max(10,P.mins),rx:{walk:P.walk,mob:P.mob,str:P.str,hold:P.hold}}; persist();
  ui.date=d; ui.active=null; ui.pane='watch'; ui.step=0; if(t) sesFrom(t); ui.live=d; unlockAudio(); wake(); render(); toast('Recovery added for today.',u); }

/* ----- the train-anyway sheet: see the workout first, then start it ----- */
function openSuggest(d){ const U=ui.sug&&ui.sug.d===d? ui.sug: (ui.sug={d,mins:S.prof.mins||30,seed:0});
  const res=suggestDay(d,U.mins,U.seed); U.res=res;
  const prev=withBlocks(d,res.items.map(x=>Object.assign({},x)),gearOf(d),{L:{rec:res.rec,mins:U.mins}}), parts=['warm','main','cardio','cool'];
  const row=it=>`<li><span class="sgx"><span class="gd g-${exGroup(it.ex)}"></span><b>${esc(exOf(it).name)}</b></span><span class="xcs">${rxChips(it)}</span></li>`;
  openSheet(`<div class="shh"><h2>${esc(res.name)}</h2><button class="btn ghost sm" data-act="close">Close</button></div>
    <p class="note">Built for today from what's rested and what your week still needs. Have a look, then start it.</p>
    <div class="sgwhy">${res.why.map(w=>`<div class="ins">${ico('spark')}<div><span>${esc(w)}</span></div></div>`).join('')}</div>
    <p class="lbl">How long</p><div class="chips" role="group" aria-label="How long">${[20,30,45,60].map(m=>`<button class="chip" data-act="sugmins" data-v="${m}" aria-pressed="${U.mins===m}">${m} min</button>`).join('')}</div>
    <div class="sgl">${parts.map(ph=>{ const its=prev.filter(x=>phaseOf(x)===ph); return its.length? `<section class="sgp" ${phA(ph)}><h4>${PHN[ph]}</h4><ol class="xlist">${its.map(row).join('')}</ol></section>`: ''; }).join('')}</div>
    <p class="note">About ${minsOf(prev)} min, warm-up to cool-down.</p>
    <div class="lrow"><button class="btn go" data-act="sugstart">${ico('check')}Start this workout</button>${res.rec?'':'<button class="btn ghost" data-act="sugshuf">Different exercises</button>'}</div>`); }
function startSuggest(t){ const U=ui.sug; if(!U||!U.res) return; const d=U.d, res=U.res, u=snapshot();
  S.bonus[d]={name:res.name,items:res.items.map(x=>Object.assign({},x)),rec:res.rec?1:0,mins:U.mins}; ui.sug=null; persist(); closeAll();
  ui.date=d; ui.active=null; ui.pane='watch'; ui.step=0; if(t) sesFrom(t); ui.live=d; unlockAudio(); wake(); render(); toast(`${res.name} added for today.`,u); }
