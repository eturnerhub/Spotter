/* ---------- calorie estimates, worked out on this device ----------
   kcal = MET x 3.5 x body weight in kg / 200 x active minutes. A MET is how hard a move is next to sitting still (2024 Adult
   Compendium); most cardio moves carry their own in the catalog (EX.met), lifts get one by type below. Only the time you're
   actually working counts, never the rests, so these run lower than a gym machine's screen and closer to the truth.
   Weight you're wearing counts as body weight, and a weighted rope a little on top (loadLb and loadMet, loads.js).
   Off in Preferences (prof.showCalorieEstimates), and never shown in Teen Mode. */
const calOn=p=>{ p=p||S.prof; return p.showCalorieEstimates!==0&&!teenOn(p); };
const LIFT_MET={1:6,2:5,3:3.5};   // heavy barbell lifts; other big lifts; smaller muscles and core
function metOf(k){ const ex=EX[k]; if(!ex) return 1; if(ex.met) return ex.met; const ph=partOf(ex);
  if(ph==='cardio') return ex.kind==='int'||ex.kind==='cond'? 8: 5.5;
  if(ph==='cool') return ex.rec||ex.zone==='recovery'? 1.3: 2.3;
  if(ph==='warm') return ex.type==='time'&&ex.cat!=='Stretch'? 3: 2.8;
  return ex.pw? 6: LIFT_MET[physTier({ex:k})]||4; }
// seconds of work in a logged set: the timed part, or its reps at the move's own pace, on both sides if it has two
function workSec(x){ const ex=EX[x.e]; if(!ex) return 0; const sides=isTwoSided(x.e)? 2: 1;
  if(x.s!=null) return Math.max(0,x.s)*sides; const r=xReps(x); return r>0? r*(ex.anim? repSec(ex): 3)*sides: 0; }
const kcalOf=(met,sec,lb)=> met*3.5*((lb||S.body.lb||170)*KG)/200*(sec/60);
// what a day's workout burned: in all, by part of the session, and by move. net leaves out what you'd have burned sitting still
function burnDay(d){ const p=S.progress[d], o={kcal:0,net:0,min:0,parts:{warm:0,main:0,cardio:0,cool:0},moves:{}}; if(!p||!p.l) return o; let sec=0;
  const ph={}; for(const it of (planOf(d).L? itemsFor(d): [])) ph[it.id]=phaseOf(it);
  for(const id in p.l) for(const x of p.l[id]){ if(!x||!didSet(x)||!EX[x.e]) continue; const s=workSec(x), m=metOf(x.e)*loadMet(x), lb=(S.body.lb||170)+loadLb(x), k=kcalOf(m,s,lb);
    sec+=s; o.kcal+=k; o.net+=kcalOf(Math.max(0,m-1),s,lb); const part=ph[id]||(BIDRE.test(id)? {w:'warm',c:'cardio',k:'cool'}[id[0]]: partOf(EX[x.e])); o.parts[part]+=k; o.moves[id]=(o.moves[id]||0)+k; }
  o.min=sec/60; return o; }
// the same for a workout that hasn't happened yet
const burnPlan=items=>items.reduce((a,it)=>a+kcalOf(metOf(it.ex)*loadMet(it),it.sets*workSec({e:it.ex,...(exOf(it).type==='time'? {s:it.sec}: {r:it.reps})}),(S.body.lb||170)+loadLb(it)),0);
const burnWeek=ws=>wkDates(ws).reduce((a,d)=>a+burnDay(d).kcal,0);
// an estimate is never exact, so it's never shown as if it were
const kcalTxt=k=> k<1? '0': `~${(k<100? Math.max(5,Math.round(k/5)*5): Math.round(k/10)*10).toLocaleString()}`;
/* Matching food to training (Diet, off unless you turn it on). Your daily target normally averages your training days in, so
   adding a workout's calories on top would count it twice. With this on, the average comes out and what you actually burn
   goes in on the day: less on rest days, more after a workout. Never in Teen Mode, pregnancy or while breastfeeding. */
const burnCredOn=(p,d)=>{ p=p||S.prof; const T=lifeStage(d||todayISO(),p); return !!p.burnCredit&&calOn(p)&&!(T&&T.s==='preg')&&!lactOn(p); };
