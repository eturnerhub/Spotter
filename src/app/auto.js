/* ===================== THE SPOTTER PLAN =====================
   One living week instead of fixed workouts. Every training day is built fresh from:
   - weekly targets: hard sets per muscle for your experience, recovery and the time you have, in a 4-week wave
     (settle in, build, peak, then hold or go lighter), the way coaches periodize to keep progress coming
   - what you've actually done this week: missed work is picked up by the days that are left
   - how ready each muscle is: recent training, and any muscle you say is sore
   - the time, place and equipment you have today, and how much energy you have
   - your logged sets: weights and reps move up when you beat them (double progression), hold or back off when sets fall
     short, and a lift that stops improving is swapped for a close variation
   Custom mode keeps the weeks and workouts you build yourself. */
function AUTO(){ return !!S&&S.mode!=='custom'; }
const ATYPES={
  full:{n:'Full body',ms:['quads','chest','lats','upper_back','hamstrings','glutes','side_delts','rear_delts','biceps','triceps','calves','abs'],slots:['squat','hpush','hpull','hinge','vpull','vpush','lateral','biceps','triceps','calves','rear','core']},
  upper:{n:'Upper body',ms:['chest','lats','upper_back','side_delts','rear_delts','biceps','triceps'],slots:['hpush','vpull','vpush','hpull','lateral','rear','triceps','biceps']},
  lower:{n:'Lower body',ms:['quads','hamstrings','glutes','calves','abs'],slots:['squat','hinge','single','glutes','calves','core']},
  push:{n:'Push',ms:['chest','side_delts','triceps'],slots:['hpush','vpush','hpush','lateral','triceps','triceps']},
  pull:{n:'Pull',ms:['lats','upper_back','rear_delts','biceps','abs'],slots:['vpull','hpull','rear','biceps','hpull','biceps','core']},
  legs:{n:'Legs',ms:['quads','hamstrings','glutes','calves','abs'],slots:['squat','hinge','single','glutes','calves','core']}};
const ATYPE_G={full:'full',upper:'up',lower:'lo',push:'push',pull:'pull',legs:'lo'};
const ANCH_SLOTS=new Set(['squat','hinge','hpush','vpull','hpull','vpush']);
// near-twins: one of each family a session, so a second chest or leg move brings a new angle
const FAM={bb_bench_press:'flat',db_bench_press:'flat',db_floor_press:'flat',bb_ohp:'ohp',seated_ohp:'ohp',standing_ohp:'ohp',back_squat:'sq',goblet_squat:'sq',kb_goblet_squat:'sq',
  bb_rdl:'rdl',db_rdl:'rdl',kb_deadlift:'rdl',bb_hip_thrust:'thr',hip_thrust:'thr',glute_bridge:'thr',oh_tricep_ext:'ext',skull_crusher:'ext',db_curl:'curl',bb_curl:'curl',cable_curl:'curl'};
if(typeof FAM_GYM!=='undefined') Object.assign(FAM,FAM_GYM);
if(typeof FAM_SKILLS!=='undefined') Object.assign(FAM,FAM_SKILLS);
if(typeof FAM_KB_BAND!=='undefined') Object.assign(FAM,FAM_KB_BAND);
if(typeof FAM_CARDIO_REC!=='undefined') Object.assign(FAM,FAM_CARDIO_REC);
const hsh=s=>{ let h=7; for(const c of String(s)) h=(h*31+c.charCodeAt(0))>>>0; return h; };
const gid=(i,k)=>'g'+i.toString(36)+(hsh(k)%1679616).toString(36).padStart(4,'0');

// the weekdays you train, and what each one trains by default
function trainDows(){ const d=S.prof.dow; if(Array.isArray(d)&&d.length) return d.slice().sort((a,b)=>a-b); return DAYMAP[Math.max(1,Math.min(7,S.prof.days||3))].slice(); }
// (sp: another split than the one that's set, to see what it would make of n days)
function autoSeq(n,sp){ const st=sp||S.prof.split||'auto';
  if(seatedOn()){
    if(n<=1) return ['upper']; if(n===2) return ['upper','upper'];
    if(st==='ppl'||st==='bro') return Array.from({length:n},(_,i)=>i%2?'pull':'push');
    return n>=4? Array.from({length:n},(_,i)=>i%2?'pull':'push'): Array(n).fill('upper');
  }
  if(n<=1) return ['full']; if(n===2) return st==='ul'? ['upper','lower']: ['full','full'];
  if(st==='full') return Array(n).fill('full');
  if(st==='ul'){ const a=[]; for(let i=0;i<n;i++) a.push(i%2?'lower':'upper'); return a; }
  if(st==='ppl'||st==='bro') return ({3:['push','pull','legs'],4:['push','pull','legs','upper'],5:['push','pull','legs','upper','lower'],6:['push','pull','legs','push','pull','legs']})[n]||['push','pull','legs','push','pull','legs','full'];
  return ({3:['full','full','full'],4:['upper','lower','upper','lower'],5:['upper','lower','push','pull','legs'],6:['push','pull','legs','push','pull','legs']})[n]||['push','pull','legs','push','pull','legs','full']; }
/* Core gets days of its own. It's last on every day's list, so it was the first thing cut when time ran out: most weeks had none,
   while everything else got about 85% of its sets. Now it has a set place on two days a week (one when the week is short, three
   when it's long), with a day between them when there's room, on pull, full body or leg days first. The workout leaves room for
   it (genDay0) and Your week shows it (weekPick). It keeps away from the days a sport works your middle, and the day before one.
   ws: that week, with anything set aside for it; without: your usual week */
const COREP={pull:3,full:3,lower:2.5,legs:2.5}, CORE_MIN=12;
const abMove=k=>['abs','obliques'].includes(topM(k));   // (back extensions are core too, but not what core's days are for)
function liftMins(){ const m=S.prof.mins||30; return Math.max(8,m-blockMins(m,false,RX())); }
// (a round of golf, a day of digging: your middle has had its work)
const midWorn=G=>!!G&&G.lvl<.5&&['abs','obliques','lower_back'].some(m=>G.ms.has(m));
function coreDow(ws){ genFresh(); const K='core|'+(ws||''); if(TGTC[K]) return TGTC[K];
  const dows=trainDows(), n=dows.length, seq=autoSeq(n), lv=ws? mLevel('abs',ws): prioOf('abs')==='focus'? 2: 0, lift=liftMins(), lim=limSet(ws||todayISO()), g=gearOf(ws||todayISO());
  if(lv===-2||lift<CORE_MIN||!SLOT.core.some(k=>EX[k]&&!EX[k].warm&&!lim.has(k)&&avail(k,g))) return TGTC[K]=new Set();
  if(seatedOn()) return TGTC[K]=new Set(dows);   // (upper body and core, every time)
  const w0=ws||wkStart(todayISO()), p=i=>(COREP[seq[i]]||0)-(midWorn(sportGuard(addD(w0,dows[i])))? 8: 0), can=dows.filter((x,i)=>COREP[seq[i]]), L=n*lift, k=Math.min(n,L<50? 1: L<=130? 2: 3);
  if(lv===2&&can.length>=k) return TGTC[K]=new Set(can);
  let best=[], top=-1; const go=(a,i)=>{ if(a.length===k){ const x=a.map(j=>dows[j]), gap=k<2? 0: Math.min(...x.map((v,j)=>j? v-x[j-1]: v+7-x[k-1])), v=Math.min(gap,2)*10+gap*2+a.reduce((s,j)=>s+p(j),0); if(v>top){ top=v; best=x; } return; }
    for(let j=i;j<n;j++) go(a.concat(j),j+1); }; go([],0);
  return TGTC[K]=new Set(best); }
// a training day that didn't go to plan: missed, kept as a rest day, changed to another kind, or left with under 60% of its sets done
function dayOff(d,kind){ const X=S.dayx[d]||{}, t=todayISO(), p=S.progress[d]; if(d<S.since&&!hasWork(d)) return false; if(X.type&&!X.mv&&X.type!==kind) return true; if(d>=t) return false; if(!hasWork(d)) return true;
  const L=planOf(d).L, I=work(itemsFor(d)), n=I.reduce((a,it)=>a+it.sets,0); return !!(L&&ATYPES[L.type]&&L.type!==kind)||I.reduce((a,it)=>a+doneOf(p,it),0)<n*.6; }
// a core day that went by without any, and wasn't moved whole to another day
function coreMissed(d){ const t=todayISO(), p=S.progress[d], to=S.missed[d]; if(d>=t||d<S.since) return false; if(to&&to!==d&&(to>=t||hasWork(to))) return false;
  return !(p&&itemsFor(d).some(it=>abMove(it.ex)&&doneOf(p,it)>0)); }
function plannedType(d){ const dows=trainDows(), i=dows.indexOf(dowOf(d)); return i<0? null: autoSeq(dows.length)[i]; }

/* ----- the 4-week wave ----- */
function waveOf(ws){ const st=S.light.start||wkStart(S.since), n=Math.max(0,Math.floor(daysBetween(st,ws)/7)), blk=Math.floor(n/4), wib=n%4, four=!!S.light.every4;
  const planned= four&&wib===3, auto= !planned&&needsDeload(ws);
  return {blk,wib,deload:planned||auto,auto,mult: planned||auto? .6: [.9,1,1.08,1.08][wib]}; }
// the last two weeks: how often a lift's sets fell well short of plan, or felt too hard. A third of them or more
// means fatigue is piling up faster than you recover, so the next week goes lighter (a deload)
function needsDeload(ws){ let bad=0, all=0;
  // never right after a light week of either kind; and a light week's own sets don't count toward the next
  for(let k=1;k<=7;k++){ const G=S.gen[addD(ws,-k)]; if(G&&(G.light||G.dl)) return false; }
  for(let k=1;k<=14;k++){ const d=addD(ws,-k), p=S.progress[d]; if(!p||!p.l||(S.gen[d]&&(S.gen[d].light||S.gen[d].dl))) continue; const by={};
    for(const id in p.l) for(const x of p.l[id]) if(x&&didSet(x)&&x.pr&&EX[x.e]&&!EX[x.e].warm) (by[x.e]=by[x.e]||[]).push(x);
    for(const e in by){ all++; const short=by[e].filter(x=>xReps(x)<x.pr-2).length; if(short*2>=by[e].length||(p.f||{})[e]==='h') bad++; } }
  if(all<6||bad/all<.35) return false;
  // never two light weeks in a row
  const prev=addD(ws,-7), st=S.light.start||wkStart(S.since), n=Math.floor(daysBetween(st,prev)/7);
  return !(S.light.every4&&n%4===3); }
const WAVEN=['Easier start','More sets','Most sets','Lighter week'];

/* ----- caches: everything here is worked out again whenever your data changes ----- */
var GENV=GENV||0;   // bumped on every save (see persist), so two saves in the same millisecond still refresh
let GENK='', GENC={}, TGTC={}, HIST=null, HISTK='';
function genFresh(){ const k=(S.updatedAt||0)+'|'+todayISO()+'|'+GENV; if(k!==GENK){ GENK=k; GENC={}; TGTC={}; } }

/* ----- weekly targets: hard sets per muscle -----
   Most muscle is built on about 10 to 20 hard sets a muscle a week. New lifters need fewer; recovery (sleep, food,
   stress, age) scales the number; muscles you want to bring up get about 20% more. The week can only hold what your
   sessions have time for, so the targets shrink to fit, with your focus muscles shrinking least. */
function autoTargets(ws,plain){ genFresh(); const TK=ws+(plain?'|p':''); if(TGTC[TK]) return TGTC[TK];
  const R=RX(), p=S.prof, base={new:10,back:12,reg:14}[p.exp]||12, W=waveOf(ws), per={abs:.8,calves:.8,side_delts:.9,rear_delts:.85}, o={};
  const vb=1+.08*fbBias().vol, am=activeMain(p), amSet=new Set(am);
  // how much you asked for each muscle; a muscle skipped last week catches up this week (half of what it missed, up to 30% more)
  // (a focus adds its sets further down, once it's clear what the week has time for)
  const LM={'-1':.7}, lv=m=>mLevel(m,ws), on0=m=>amSet.has(m)&&lv(m)===0, prev=addD(ws,-7), pv= am.some(m=>mLevel(m,prev)===-2)? wkDoneVol(prev): null; o._cu={};
  for(const m of MAIN) o[m]= amSet.has(m)? base*R.rec*vb*(R.F.includes(m)?1.15:1)*(per[m]||1)*(LM[lv(m)]||1): 0;
  if(pv) for(const m of am) if(mLevel(m,prev)===-2&&lv(m)!==-2){ o[m]+=Math.min(o[m]*.3,Math.max(0,o[m]-(pv[m]||0))*.5); o._cu[m]=1; }
  // Autopilot: a muscle that trailed a little over the block gets that bit more (autopilot.js)
  o._ab={}; if(!plain&&!W.deload) for(const r of trailing(ws)) if(on0(r.m)){ o[r.m]*=1+r.add; o._ab[r.m]=r; }
  // what your training days have time for: about 2.5 minutes a working set (rest included), each set landing on about
  // 1.9 muscles' worth of work (a press works chest, and triceps at half weight)
  let cap=0; for(const i of trainDows()){ const dt=addD(ws,i), X=S.dayx[dt]||{}; if(X.type==='rest') continue; const mins=X.mins||p.mins||30; cap+=Math.max(0,mins-blockMins(mins,false,R))/2.5*1.9; }
  const on=am.filter(m=>lv(m)!==-2), sum=on.reduce((a,m)=>a+o[m],0), fit= cap>0&&sum>cap? cap/sum: 1;
  for(const m of MAIN) o[m]= (!amSet.has(m)||lv(m)===-2)? 0: Math.max(2,Math.round(o[m]*(R.F.includes(m)? Math.min(1,fit*1.15): fit)*W.mult*2)/2);
  // the smaller muscles: only a target of their own when you ask for more (otherwise other moves cover them)
  for(const m in MINOR){ const l=lv(m); if(l>0&&!(seatedOn(p)&&['adductors','lower_back'].includes(m))) o[m]=Math.round(TARGET[m][0]*1.4*W.mult*2)/2; }
  // a focus: about a third more for that muscle, at least 2 sets each day that trains it. The room comes from the smaller moves first, or from a few more minutes
  o._need=0; o._addMin=0; { const fm=on.filter(m=>lv(m)===2), tot=()=>on.reduce((a,m)=>a+o[m],0), t0=tot(); if(fm.length){ const sq=autoSeq(trainDows().length); for(const m of fm) o[m]=Math.round((o[m]+Math.min(o[m]*.5,Math.max(o[m]*.3,2*sq.filter(t=>ATYPES[t]&&ATYPES[t].ms.includes(m)).length)))*2)/2;
      const over=Math.max(0,tot()-Math.max(t0,cap>0? cap*W.mult: t0)); o._need=Math.min(12,Math.ceil(over*2.5/Math.max(1,trainDows().length)));
      if(prioTime()==='add') o._addMin=o._need;
      else { const b0=Object.assign({},o); let left=over; for(const grp of [on.filter(m=>!fm.includes(m)&&ISO_MUS.has(m)),on.filter(m=>!fm.includes(m)&&!ISO_MUS.has(m))]) for(let g=0; g<40&&left>.4; g++){ const c=grp.filter(m=>o[m]>Math.max(2,b0[m]*.7)).sort((a,b)=>o[b]/b0[b]-o[a]/b0[a])[0]; if(!c) break; o[c]-=.5; left-=.5; } } } }
  const a=on.map(m=>o[m]).sort((x,y)=>x-y), mid=a.length? (a[Math.floor((a.length-1)/2)]+a[Math.ceil((a.length-1)/2)])/2: 0;
  o._mid=mid; o._top=a.length? a[a.length-1]: 0; o._fit=fit; o._ideal=Math.round(base*R.rec);
  return TGTC[TK]=o; }

/* ----- what you've done: every logged set of every move, newest first ----- */
function exHist(){ const k=(S.updatedAt||0)+'|'+GENV; if(HIST&&HISTK===k) return HIST; HIST={}; HISTK=k;
  for(const d of Object.keys(S.progress).sort().reverse()){ const p=S.progress[d]; if(!p.l) continue; const by={};
    for(const id in p.l) for(const x of p.l[id]) if(x&&didSet(x)&&EX[x.e]&&!EX[x.e].warm) (by[x.e]=by[x.e]||[]).push(x);
    // sets planned against sets done: started a move and stopped partway means it was too much that day
    for(const e in by){ const ns=Math.max(0,...by[e].map(x=>x.ns||0)), miss= ns>by[e].length? ns-by[e].length: 0;
      (HIST[e]=HIST[e]||[]).push({d,sets:by[e],f:(p.f||{})[e]||'',miss}); } }
  return HIST; }
const lastExp=(k,d)=>(exHist()[k]||[]).find(h=>h.d<d)||null;
// the last time in pounds: sessions logged by level on a numbered stack say nothing about a weight
const lastWt=(k,d)=>(exHist()[k]||[]).find(h=>h.d<d&&!h.sets.some(x=>x.lv))||null;
// estimated best single rep (Epley); for bodyweight exercises, simply the reps (with weight added: the reps it equals without)
const e1=x=> x.lv? x.lv*(1+(x.r||0)/30): (x.w||0)>0? effW(x.e,x.w)*(1+(x.r||0)/30): x.bd? bandE(x): eqReps(x);
const bestE1=h=>Math.max(...h.sets.map(e1));
// stalled: four or more sessions in six weeks, and the last three no better than the ones before them
function stalled(k,d){ const H=(exHist()[k]||[]).filter(h=>h.d<d&&daysBetween(h.d,d)<=42); if(H.length<4) return false;
  return Math.max(...H.slice(0,3).map(bestE1))<=Math.max(...H.slice(3).map(bestE1))*1.005; }

/* ----- readiness: 1 is fresh, 0 means leave it alone today ----- */
const soreMs=d=>(S.sore[d]||[]).filter(m=>MUSCLES[m]);
function readyMap(d){ const fat=freshness(d,true), sore=new Set(soreMs(d)), o={};
  for(const m of MKEYS) o[m]= sore.has(m)? 0: Math.max(0,Math.min(1,1-(fat[m]||0)/7)); return o; }
// volume already in the bank this week before day d: logged sets for days gone by, the plan for days still to come
// (today with sets logged: what's logged, plus the sets still to come if the workout isn't finished)
function doneBefore(ws,d){ const o={}, today=todayISO();
  for(let x=ws;x<d;x=addD(x,1)){ const p=S.progress[x];
    if(x<today||(x===today&&p&&hasWork(x))){ if(!p) continue; if(!p.v||x===today) snapVol(x); for(const [m,v] of Object.entries(S.progress[x].v||{})) o[m]=(o[m]||0)+v;
      if(x===today&&!p.fin) for(const it of itemsFor(x)){ const rem=it.sets-doneOf(p,it); if(rem>0) addVol(o,Object.assign({},it,{sets:rem}),1); } }
    else for(const it of itemsFor(x)) addVol(o,it,1); }
  return o; }

/* ----- reps and weight for one move -----
   Rep ranges follow the block: a volume block (8 to 12 on the big lifts) then a strength block (6 to 8), alternating.
   Within a range, beat the top of it on every set and the weight goes up; land inside it and you aim for one more rep;
   fall well short and the weight comes down a step. How a move felt (easy, right, hard) moves this along faster or slower. */
function repRange(role,k,phase){ const m=EX[k]? topM(k): ''; let r;
  // quick power moves stay short and crisp, loaded or not
  if(EX[k]&&EX[k].pw) return [5,8];
  // Teen Mode (13–17, AAP/NSCA youth guidelines): technique before load — moderate 8–15 rep ranges, no low-rep ego maxing
  if(teenOn()){
    if(['calves','abs','obliques'].includes(m)) return [12,15];
    if(uniLower(k)||role==='anchor') return [8,12];
    if(role==='comp') return [10,14];
    return [10,15];
  }
  if(['calves','abs','obliques'].includes(m)) r=[12,20];
  // one leg at a time (lunges, split squats, step-ups): a big lift's range whatever its place in the workout
  else if(uniLower(k)) r= phase? [6,8]: [8,12];
  else if(role==='anchor') r= phase? [6,8]: [8,12];
  else if(role==='comp') r= phase? [8,10]: [10,14];
  else r= phase? [10,14]: [12,16];
  if(S.prof.exp==='new') r=[r[0]+2,r[1]+2];
  return r; }
const avgOf=a=>a.reduce((p,q)=>p+q,0)/Math.max(1,a.length);
function presc(k,role,d,g,ctx){ const ex=EX[k], H=lastWt(k,d), a=avail(k,g), [lo,hi]=repRange(role,k,ctx.phase), lowE=ctx.energy==='lo'||stageHold(d);
  const teen=teenOn(), senGentle=seniorOn()&&!seniorCapable();
  // a numbered stack: levels instead of weights (modes.js)
  if(ex.type==='reps'&&levelOn(k,g)) return levelRx(k,role,d,ctx);
  // jumps, landings and quick power moves: short, crisp sets of 5 to 8, never climbing toward 15 or 20
  if(ex.pw&&!((NEED[k]||{}).load)) return {reps:Math.max(5,Math.min(8,ex.def.reps||6)),wt:'bw',pg:['hold','crisp reps']};
  if(ex.type==='time'){ let s=ex.def.sec, pg=['new','new'];
    if(H){ const b=Math.max(...H.sets.map(x=>x.s||0)), ps=Math.max(...H.sets.map(x=>x.ps||0))||b;
      if((H.f==='h'||H.miss)&&b<ps||H.miss&&H.f==='h'){ s=Math.max(10,Math.round(Math.min(b,ps-5)/5)*5); pg=['down','shorter']; }
      else if(b>=ps&&!lowE&&!H.miss){ s=Math.min(Math.max(90,ex.def.sec*2),ps+5); pg=['up','+5 sec']; }
      else { s=ps; pg=['hold','same time']; } }
    if(ctx.deload){ s=Math.max(10,Math.round(s*.8/5)*5); pg=['down','lighter week']; }
    const ld0=(NEED[k]||{}).load, tw= ld0&&(a==='db'||LADDER[a])? String(guessW(k,d,g,ownW(k,g))): 'bw';
    const te= tw==='bw'&&ex.tree? treeEval(k,d,g,limSet(d)): {state:'stay',target:null};
    return Object.assign({sec:s,wt:tw,pg}, te.state==='up'? {treeUp:te.target}: te.state==='down'? {treeDown:te.target}: {}); }
  const ld=(NEED[k]||{}).load, weighted= ex.eq!=='band'&&ld&&(a==='db'||LADDER[a]);
  if(!weighted){ // bodyweight & bands: more reps each time, plus skill-tree step-up / step-down scaling
    // a band you've said you own, and weight on top of your own once the reps run out (loads.js)
    const LX=bandRx(k,role,d,g,ctx)||addRx(k,role,d,g,ctx); if(LX) return Object.assign({wt:'bw'},LX);
    let r, pg;
    if(H){ const rs=H.sets.map(xReps), av=Math.round(avgOf(rs)), mn=Math.min(...rs), pr=Math.max(...H.sets.map(x=>x.pr||0))||av;
      if(mn<=pr-2||H.miss){ r=Math.max(3,Math.min(pr,Math.round(avgOf(rs)))); pg= r<pr? ['down',`${r} reps`]: ['hold','same reps']; }
      else if(H.f==='h'||lowE){ r=Math.max(3,av); pg=['hold','same reps']; }
      else { const up=(H.f==='e'&&!teen&&!senGentle)? 2: 1; r=Math.min(teen? 15: 30,av+up); pg= r>av? ['more',`+${r-av} ${r-av===1?'rep':'reps'}`]: ['hold','same reps']; } }
    else { r= ex.tree&&(ex.tier||1)>1? Math.min(ex.def.reps||lo, lo): ex.def.reps; if(teen) r=Math.max(lo,Math.min(hi,r)); const rc=REPCAP[k], c=rc&&rc.c[S.prof[rc.p]]; if(c) r=Math.min(r,c); pg=['new','new']; }
    if(ctx.deload){ r=Math.max(3,Math.round(r*.7)); pg=['down','lighter week']; }
    const te= ex.tree? treeEval(k,d,g,limSet(d)): {state:'stay',target:null};
    return Object.assign({reps:r,wt:'bw',pg}, te.state==='up'? {treeUp:te.target}: te.state==='down'? {treeDown:te.target}: {}); }
  const own=ownW(k,g), up=w=>own.find(v=>v>w+.01), dn=w=>own.filter(v=>v<w-.01).pop();
  const maxR=ex.pw? 8: teen? 15: 25;
  let w, r, pg;
  if(H&&H.sets.some(x=>x.w>0)){ const w0=Math.max(...H.sets.map(x=>x.w||0)), top=H.sets.filter(x=>Math.abs((x.w||0)-w0)<.01), rs=top.map(x=>x.r||0), av=avgOf(rs), mn=Math.min(...rs), ra=Math.round(av);
    const have= own.length? (own.some(v=>Math.abs(v-w0)<.01)? w0: snapW(w0,own)): w0;
    // fell short: two or more reps under the target on a set, stopped partway through the sets, finished lighter,
    // or nothing left in the tank before the target. Good reps at a lighter weight build you faster than grinding.
    const pr0=Math.max(...top.map(x=>x.pr||0))||ra, fell= top.some(x=>(x.r||0)<=pr0-2)||H.miss>0||H.sets.slice(Math.max(0,H.sets.findIndex(x=>Math.abs((x.w||0)-w0)<.01))+1).some(x=>(x.w||0)<w0-.01)||(H.f==='h'&&mn<pr0)||mn<lo-2;
    // Teen Mode requires steady clean form across 2 consecutive sessions at the top of the rep range before bumping load
    const histAll=(exHist()[k]||[]).filter(h=>h.d<d);
    const teenReady=!teen||(mn>=hi&&histAll.length>=2&&!histAll[1].miss&&histAll[1].f!=='h'&&Math.min(...histAll[1].sets.map(x=>x.r||0))>=hi);
    const canBump=!fell&&!lowE&&(senGentle? mn>=hi: (H.f==='e'||mn>=hi))&&teenReady;
    if(canBump){ const w1=up(have);
      if(w1){ const r1=30*(effW(k,have)*(1+ra/30)/effW(k,w1)-1);
        // the next weight you own may be a big jump: then reps climb past the range first, and the jump comes once
        // you're strong enough to do at least five good reps with it (8+ in Teen Mode). Never a weight you can't do properly.
        const minOk=teen? lo: 5;
        if(r1>=lo-1||(av>=Math.min(maxR,hi+6)&&r1>=minOk)||(ex.pw&&mn>=hi)){ w=w1; r=Math.max(minOk,lo-(teen?0:2),Math.min(hi,Math.round(r1))); pg=['up',`+${wDisp(w1-have)}`]; }
        else if(ra<maxR){ w=have; r=Math.min(maxR,ra+(H.f==='e'&&!teen&&!senGentle?2:1)); pg=['more',`+${r-ra} ${r-ra===1?'rep':'reps'}`]; }
        else { w=have; r=maxR; pg=['more',ex.pw?'crisp reps':'go slow']; } }
      else { w=have; r=Math.min(maxR,ra+1); pg=['more',ex.pw?'crisp reps':'+1 rep, heaviest you have']; } }
    else if(fell&&(av>hi||(dn(have)&&effW(k,dn(have))/effW(k,have)<.7))&&mn>=lo){
      // fell short of the target but still did a full range of clean reps: keep the weight and aim a little lower, rather
      // than dropping to a much lighter dumbbell (a step down from 25 to 12 throws away half the load)
      w=have; r=Math.max(lo,mn); pg= r<pr0? ['down',`${r} reps`]: ['hold','same weight']; }
    else if(fell){ const w1=dn(have);
      // a step lighter, at reps worked out from your best set; a big drop gets slow reps so it still counts
      if(w1){ const br=Math.max(...top.map(x=>x.r||0)), big=effW(k,w1)/effW(k,have)<.75; w=w1; r=Math.max(lo,Math.min(hi,repsAt(Math.max(1,br),effW(k,have),effW(k,w1)))); pg=['down',`−${wDisp(have-w1)}${big?', go slow':''}`]; }
      else { w=have; r=Math.max(Math.max(teen?lo:3,lo-3),Math.min(pr0,mn)); pg= r<pr0? ['down',`${r} reps`]: ['hold','same weight']; } }
    else { w=have; r= H.f==='h'||lowE? ra: Math.min(hi,ra+1); pg= r>ra? ['more','+1 rep']: ['hold','same as last time']; } }
  else { w=guessW(k,d,g,own); r=lo; pg=['new','new'];
    // the lightest weight you own would be too much for a first go at this one: bodyweight first
    if(w==='bw') return {reps:Math.max(lo,teen? Math.min(hi,ex.def.reps||lo): (ex.def.reps||lo)),wt:'bw',pg}; }
  if(ctx.deload){ const w2=own.length? (snapW(w*.9,own)||w): Math.round(w*.9); if(w2<w) w=w2; r=lo; pg=['down','lighter week']; }
  if(ex.pw) r=Math.max(5,Math.min(8,Math.round(r)));
  const cal=(!H&&(ld==='stack'||ld==='mach'))? 1: 0;
  return {wt:String(w),reps:Math.max(1,Math.round(r)),pg,cal}; }
// a move you've never done: scaled from a related move you have done, else a careful guess for your experience
/* Everything is worked out as the total weight moved (two dumbbells or two kettlebells count twice), so a goblet squat
   with one 25 and a double-rack squat holding two bells compare fairly.
   - Bars start at what the empty bar weighs at this place and go up in the smallest jump its plates allow (barLoads, core.js).
     Converting from dumbbell logs to a first-time barbell/EZ/Smith compound scales conservatively (~1.15–1.22× total DB load)
     bounded safely for first exposure, starting at the low end of the rep range.
   - Kettlebells snap cleanly to 4 kg / ~8–10 lb bell steps (or user's owned bells), handle single ('one') vs pair ('pair')
     loads, and apply conservative first-exposure bounds for ballistic/skill moves (swing, clean, snatch, Turkish get-up).
   - Cables and machines vary widely by gym (1:1 vs 2:1 pulley ratios, sled/cam leverage), so unlogged cable/machine moves
     never extrapolate extreme starting loads from dumbbell logs; they start conservatively and calibrate after Set 1. */
const TOTW=(k,w)=>(EX[k].eq==='pair'? 2: 1)*w;
const LOWC=k=>EX[k]&&EX[k].type==='reps'&&!EX[k].warm&&['quads','glutes','hamstrings'].includes(topM(k))&&!!(NEED[k]||{}).load;
const uniLower=k=>LOWC(k)&&!!EX[k].uni;
const snapBar=(w,ld,g)=>Math.max(barMin(ld,g)||45, Math.round(w/5)*5);
const KB_BALLISTIC=new Set(['kb_swing','kb_single_arm_swing','kb_clean','kb_snatch','kb_turkish_get_up','kb_windmill','kb_halo']);
function guessW(k,d,g,own){ const ex=EX[k], nd=NEED[k]||{}, ld=nd.load||'', def=+ex.def.wt||0, per=ex.eq==='pair'? 2: 1;
  const isBar=!!BAR_TOP[ld], BM=isBar? barMin(ld,g): 0, isStackMach=ld==='stack'||ld==='mach', isKB=ld==='kb';
  const isKBBal=isKB&&(!!ex.pw||!!ex.kbSkill||KB_BALLISTIC.has(k));
  const p=S.prof, expF=(p.exp==='new'?.75:p.exp==='back'?.85:1)*(sexOf(p)==='f'?.65:sexOf(p)==='x'?.8:1)*((p.age||0)>=55?.85:1);
  const fit=T=>{
    if(isBar){ const b=snapBar(T,ld,g); return own.length? Math.max(BM, snapW(b,own)): b; }
    const w=T/per; if(!own.length) return Math.max(isStackMach||isKB? 10: 1, Math.round(w/5)*5||Math.round(w));
    if(own[0]>w*1.15&&nd.bwOk) return 'bw'; return snapW(w,own); };
  const ref=j=>{ const h=lastWt(j,d); if(!h) return 0; const wj=Math.max(0,...h.sets.map(x=>x.w||0)), short=h.sets.some(x=>x.pr&&(x.r||0)<=x.pr-2); return wj>0? TOTW(j,wj)*(h.miss>0||h.f==='h'||short? .85: 1): 0; };
  // kettlebell ballistic & skill moves: start conservatively on first exposure so heavy barbell/DB logs never overshoot
  if(isKBBal){
    const baseT=Math.max(10, (def||20)*per*expF);
    const capT=Math.max(baseT, (def||20)*per*1.1);
    for(const pool of Object.values(SLOT)) if(pool.includes(k)) for(const j of pool){ if(j===k||!EX[j]) continue;
      const dj=+EX[j].def.wt||0; if(!dj||!def) continue;
      const T=ref(j); if(T>0){ const est=T*TOTW(k,def)/TOTW(j,dj)*((NEED[j]||{}).load==='kb'? .95: .8);
        return fit(Math.max(10*per, Math.min(capT, est))); } }
    return fit(baseT); }
  // cables & machines: start conservatively without extrapolating wildly from small DB/BB logs (pulley & leverage ratios vary by gym)
  if(isStackMach){
    const base=Math.max(ld==='mach'? 15: 10, Math.round((def||40)*expF/5)*5);
    for(const pool of Object.values(SLOT)) if(pool.includes(k)) for(const j of pool){ if(j===k||!EX[j]) continue;
      if((NEED[j]||{}).load!==ld) continue; const dj=+EX[j].def.wt||0; if(!dj||!def) continue;
      const T=ref(j); if(T>0){ const est=T*def/dj; const loB=Math.max(ld==='mach'? 10: 5, def*.5), hiB=Math.max(loB, def*1.15);
        return fit(Math.max(loB, Math.min(hiB, est))); } }
    return fit(base); }
  // the same slot, same kind (both two-legged or both one-legged): scaled by their usual weights
  for(const pool of Object.values(SLOT)) if(pool.includes(k)) for(const j of pool){ if(j===k||!EX[j]) continue; const dj=+EX[j].def.wt||0; if(!dj||!def) continue;
    if(LOWC(k)&&LOWC(j)&&!!EX[k].uni!==!!EX[j].uni) continue;
    const T=ref(j); if(T<=0) continue;
    const jld=(NEED[j]||{}).load||'';
    // conservative DB -> Barbell / EZ-bar / Smith first-exposure scaling (~1.15–1.20x total DB weight, safely capped)
    if(isBar&&jld==='db'){
      const mult= ld==='ez'||ex.slot==='vpush'||ex.slot==='hpull'||ex.slot==='biceps'||ex.slot==='triceps'? 1.15: 1.2;
      const cap=Math.max(BM, Math.round((def||BM)*1.35/5)*5);
      return fit(Math.min(cap, T*mult)); }
    if(isKB){ const cap=Math.max(10*per, TOTW(k,def||25)*1.35); return fit(Math.min(cap, T*TOTW(k,def)/TOTW(j,dj))); }
    return fit(T*TOTW(k,def)/TOTW(j,dj)); }
  // two legs to one, or one to two, across the squat, hinge and single-leg slots
  if(LOWC(k)) for(const j of [...new Set([...SLOT.squat,...SLOT.hinge,...SLOT.single])]){ if(j===k||!LOWC(j)||!!EX[j].uni===!!ex.uni) continue;
    const T=ref(j); if(T<=0) continue;
    const est= ex.uni? T*.6: T/.6;
    if(isBar&&(NEED[j]||{}).load==='db'){ const cap=Math.max(BM, Math.round((def||BM)*1.35/5)*5); return fit(Math.min(cap, est)); }
    if(isKB){ const cap=Math.max(10*per, TOTW(k,def||25)*1.35); return fit(Math.min(cap, est)); }
    return fit(est); }
  if(isBar) return fit(Math.max(BM, (def||BM)*expF));
  if(isKB) return fit(Math.max(10*per, (def||20)*per*expF));
  return own.length? snapW(Math.max(own[0],def*expF),own): Math.max(1,Math.round(def*expF)); }

/* ----- picking moves -----
   The big lifts stay the same for a whole 4-week block so they can progress, unless one stalls; the next block
   brings a fresh variation. Smaller moves rotate between the best two or three for your equipment each session. */
function blockStart(W){ return addD(S.light.start||wkStart(S.since),W.blk*28); }
// (outgrown, or stuck, but a vest, a belt or ankle weights could still go on: it stays, and gets them)
const addNext=(k,d,g)=>{ const h=lastExp(k,d); return !!h&&!h.sets.some(x=>x.w>0||x.aw>0)&&canAdd(k,g,d); }, stuck=(k,d,g)=>stalled(k,d)&&!addNext(k,d,g);
function pickAnchor(c,slot,type,d,W,g){ const H=exHist(), vr=varietyOf(), bs= vr==='explorer'? addD(d,-14): blockStart(W), easy=k=>{ const h=lastExp(k,d); return h&&!h.sets.some(x=>x.w>0||x.aw>0)&&avgOf(h.sets.map(xReps))>=20&&!addNext(k,d,g); };
  const ok=c.filter(k=>!stuck(k,d,g)&&!easy(k)), pool=ok.length? ok: c;
  if(vr==='focused'){ const keep=c.filter(k=>(H[k]||[]).length&&!stuck(k,d,g)&&!easy(k)); return keep.length? keep[0]: pool[0]; }
  const keep=c.filter(k=>(H[k]||[]).some(h=>h.d<d&&h.d>=bs)&&!stuck(k,d,g)&&!easy(k));
  if(keep.length) return keep.sort((a,b)=>{ const x=lastExp(a,d).d, y=lastExp(b,d).d; return x<y? 1: x>y? -1: c.indexOf(a)-c.indexOf(b); })[0];
  const L=pool.slice(0,vr==='explorer'? 3: 2);
  if(vr==='explorer'){ const sr=L.map(k=>[k,lastSeen(k,d)]).sort((a,b)=>a[1]<b[1]?-1:a[1]>b[1]?1:0); return sr[0][0]; }
  return L[W.blk%L.length]; }
// one-side-at-a-time moves take twice as long, so a short session rotates through the two-sided ones
/* when a move was last done, or is already planned on an earlier day from today on: so the days ahead take turns too,
   instead of each one repeating today's picks until something is logged */
function lastSeen(k,d){ let t=(lastExp(k,d)||{}).d||''; const today=todayISO();
  for(let x=addD(d,-1); x>=today&&x>t&&x>=addD(d,-7); x=addD(x,-1)) if(!logCount(S.progress[x]||{})&&itemsFor(x).some(i=>i.ex===k)){ t=x; break; }
  return t; }
function pickRot(c,d,short,g){ const vr=varietyOf(), two=c.filter(k=>!EX[k].uni); if(short&&two.length) c=two;
  if(vr==='focused'){ const ok=c.find(k=>!stuck(k,d,g)); return ok||c[0]; }
  const span= vr==='explorer'? 5: 3, top=c.slice(0,span).map(k=>[k,lastSeen(k,d)]);
  top.sort((a,b)=>a[1]<b[1]?-1:a[1]>b[1]?1:0); return top[0][0]; }

/* ----- science-first + station-clustered workout sequencer -----
   Rule 0 (Parts First):
     The session is split by phaseOf (warm-up, lifting, cardio, cool-down) before anything else, and the parts never mix.
     Everything below orders moves inside one part. nc:1 and zone:'floor' say nothing about where a move goes.
   Rule 1 (Physiological Tier First, inside the lifting):
     Tier 0: crisp athletic/power primers (pw:1, nc:1)
     Tier 1: heavy free-weight & high-skill rack compounds (barbell/Smith/landmine squats, deadlifts, bench, OHP, rows)
     Tier 2: secondary compounds & stabilized machines (leg press, hack squat, DB compounds, pulldowns, pull-ups, dips)
     Tier 3: isolations, cable accessories & core finishers
     Tier 4: post-lift conditioning, steady cardio & cool-down mobility/recovery
   Rule 2 (Station Clustering):
     All rack lifts form one contiguous block so the user never leaves the rack and returns later.
     Within Tiers 2–3, fixed stations (machine, db, pull_dip, cable) stay grouped consecutively, ordered by physiological
     priority (minTier, then avgTier, then station order); portable:1 band/bodyweight moves act as zero-walk fillers.
   Rule 3 (Same-Station Muscle Interleaving):
     Inside any clustered station tier with 2+ competing primary-muscle moves (e.g. Barbell Bench + Barbell OHP, or
     Barbell Squat + Barbell RDL), slot a non-competing move from that same station between them when present. */
const ZONE_ORD={rack:0, machine:1, db:2, pull_dip:3, cable:4, floor:5, cardio:6, recovery:7};
const ISO_MUS=new Set(['side_delts','rear_delts','biceps','triceps','calves','forearms','traps','adductors']);
const ISO_SLOTS=new Set(['lat','rear','bi','tri','calf','abs','core']);
const ISO_EX=new Set(['pec_deck_fly','cable_fly_mid','cable_fly_high_low','cable_fly_low_high','db_fly','db_pullover',
  'straight_arm_pulldown','reverse_pec_deck','face_pull','back_ext_45','leg_extension','leg_curl','seated_leg_curl',
  'standing_leg_curl','cable_pull_through','cable_glute_kickback','mach_hip_abduction','mach_hip_adduction',
  'bb_curl','bb_shrug','band_pull_apart','band_face_pull','band_ext_rot','band_lateral_walk','band_standing_curl']);
const COMP_RANK={hpush:0, squat:1, hinge:2, hpull:3, vpush:4, vpull:5, single:6};
function isCoreMove(k){ const tm=topM(k); return tm==='abs'||tm==='obliques'||tm==='lower_back'; }
function physTier(it){ const ex=EX[it.ex]; if(!ex) return 3;
  const part=phaseOf(it); if(part==='cardio'||part==='cool') return 4;
  if(it.primer||part==='warm'||(ex.pw&&ex.nc)) return 0;
  const tm=topM(it.ex), bigMs=Object.values(ex.m||{}).filter(w=>w>=.35).length;
  const iso=isCoreMove(it.ex)||ISO_MUS.has(tm)||ISO_SLOTS.has(ex.slot)||ISO_EX.has(it.ex)||bigMs<=1;
  if(iso) return 3;
  if(ex.zone==='rack') return 1;
  return 2; }
function movesCompete(a,b){ if(!a||!b) return false;
  const ea=EX[a.ex], eb=EX[b.ex]; if(!ea||!eb) return false;
  const ta=topM(a.ex), tb=topM(b.ex); if(ta&&ta===tb) return true;
  if(ta&&tb&&GRP(ta)===GRP(tb)){
    for(const [m,w] of Object.entries(ea.m||{})) if(w>=.5&&((eb.m||{})[m]||0)>=.5) return true;
  }
  return false; }
function interleaveTier(list){
  if(list.length<=2) return list.slice();
  const rem=list.slice(), out=[];
  const bucketOf=it=>GRP(topM(it.ex))||'other';
  while(rem.length){
    const prev=out[out.length-1]||null;
    const cnt={}; for(const x of rem){ const b=bucketOf(x); cnt[b]=(cnt[b]||0)+1; }
    let bestIdx=-1, bestScore=-1e9;
    for(let i=0;i<rem.length;i++){
      const x=rem[i], comp=prev? movesCompete(prev,x): false;
      const bCnt=cnt[bucketOf(x)]||1;
      const score=(comp? -1000: 0)+bCnt*100-i;
      if(score>bestScore){ bestScore=score; bestIdx=i; }
    }
    out.push(rem.splice(bestIdx,1)[0]);
  }
  return out; }
function orderWithinStation(list){
  const byT=new Map();
  for(const it of list){
    const t=physTier(it), core=isCoreMove(it.ex)? 1: 0, key=t*2+core;
    if(!byT.has(key)) byT.set(key,[]);
    byT.get(key).push(it);
  }
  const keys=[...byT.keys()].sort((a,b)=>a-b), out=[];
  for(const k of keys){
    const grp=byT.get(k);
    grp.sort((a,b)=>{
      const ra=a.role==='anchor'?0:a.role==='comp'?1:2, rb=b.role==='anchor'?0:b.role==='comp'?1:2;
      if(ra!==rb) return ra-rb;
      const ca=COMP_RANK[EX[a.ex].slot]??9, cb=COMP_RANK[EX[b.ex].slot]??9;
      return ca-cb;
    });
    out.push(...interleaveTier(grp));
  }
  return out; }
function sequenceWorkout(items){
  if(!Array.isArray(items)||items.length<=1) return (items||[]).slice();
  const at=ph=>items.filter(it=>phaseOf(it)===ph), zone=it=>(EX[it.ex]&&EX[it.ex].zone)||'floor', cardio=at('cardio'), cool=at('cool'), rec=it=>!!(EX[it.ex]&&EX[it.ex].rec);
  // cardio in more than one block: the ones at the same station go back to back. Rolling, heat and breathing end the cool-down
  return at('warm').concat(sequenceLifts(at('main')),[...new Set(cardio.map(zone))].flatMap(z=>cardio.filter(x=>zone(x)===z)),cool.filter(x=>!rec(x)),cool.filter(rec)); }
function sequenceLifts(items){
  const band0=[], rack=[], mid=[], port=[], floorCore=[];
  for(const it of items){
    const ex=EX[it.ex]; if(!ex){ mid.push(it); continue; }
    const t=physTier(it), z=ex.zone||'floor';
    if(t===0) band0.push(it);
    else if(z==='rack') rack.push(it);
    else if(isCoreMove(it.ex)&&z==='floor') floorCore.push(it);
    else if(ex.portable&&z==='floor'&&t>=3) port.push(it);
    else mid.push(it);
  }
  const clusters=new Map();
  for(const it of mid){
    const z=(EX[it.ex]&&EX[it.ex].zone)||'floor';
    if(!clusters.has(z)) clusters.set(z,[]);
    clusters.get(z).push(it);
  }
  const cMeta=[...clusters.entries()].map(([z,arr])=>{
    const ts=arr.map(physTier);
    const minT=Math.min(...ts), avgT=ts.reduce((a,b)=>a+b,0)/ts.length;
    return {z, minT, avgT, ord:ZONE_ORD[z]??9, items:orderWithinStation(arr)};
  }).sort((a,b)=>a.minT-b.minT||a.avgT-b.avgT||a.ord-b.ord);
  return band0
    .concat(orderWithinStation(rack))
    .concat(...cMeta.map(c=>c.items))
    .concat(interleaveTier(port))
    .concat(floorCore); }

/* ----- one day ----- */
function genDay(d){ genFresh(); if(d in GENC) return GENC[d]; GENC[d]=null; let A=null; try{ A=genDay0(d); }catch(e){ console.error(e); } return GENC[d]=A; }
/* o is for a second look at the same day: alt, another kind of workout when nothing of the planned kind works with your equipment and
   limits; blk, the minutes the warm-up, cardio and cool-down really take, once the first try shows the guess was off */
function genDay0(d,o){ o=o||{}; const X=S.dayx[d]||{}, dows=trainDows(), dw=dowOf(d), on=dows.includes(dw);
  // stretching only, or the first weeks after birth: those days are stretching and recovery instead
  if(S.prof.kind==='stretch'||stageGentle(d)) return null;
  if(X.type==='rest'||(!on&&!ATYPES[X.type])) return null;
  const ws=wkStart(d), today=todayISO(), seq=autoSeq(dows.length), R=RX(), g=gearOf(d), lim=new Set([...limSet(d),...wkNo(ws)]), T=autoTargets(ws), W=waveOf(ws);
  const done=doneBefore(ws,d), ready=Object.assign({},readyMap(d)), sore=soreMs(d), why=[], notes=[], planned= on? seq[dows.indexOf(dw)]: null;
  // in season: the day you play, and the day before, go easy on what the sport works hardest (the rest of the week makes it up)
  const ready0=Object.assign({},ready), SG=sportGuard(d), AG= typeof actGuard==='function'? actGuard(d): null;
  if(SG) for(const m of SG.ms) ready[m]=Math.min(ready[m]==null?1:ready[m],SG.lvl);
  if(AG) for(const m of AG.ms) ready[m]=Math.min(ready[m]==null?1:ready[m],AG.lvl);
  const later=dows.filter(x=>x>dw).map(x=>seq[dows.indexOf(x)]).filter(t=>t);
  // (core goes by its own days, everything else by what kind of day it is)
  const CD=coreDow(ws), has=(x,m)=> m==='abs'? CD.has(x): ATYPES[seq[dows.indexOf(x)]].ms.includes(m), left=m=>dows.filter(x=>x>dw&&has(x,m)).length;
  // starting partway through a week: only the days from your first one count toward its targets
  const wk=m=>{ const all=dows.filter(x=>has(x,m)), on=all.filter(x=>addD(ws,x)>=S.since||hasWork(addD(ws,x))); return all.length? (T[m]||0)*on.length/all.length: (T[m]||0); };
  const urg=m=>Math.max(0,wk(m)-(done[m]||0))/(left(m)+1);
  const val=t=>{ const q=ATYPES[t].ms.filter(m=>m!=='abs'); return q.reduce((a,m)=>a+urg(m)*ready[m],0)/Math.sqrt(q.length); };
  // what today trains: what you asked for, else the plan, unless sore muscles or missed days make another the better use of it
  let type= ATYPES[X.type]? X.type: planned||'full';
  if(!ATYPES[X.type]&&d>=today){ const cands=[...new Set(seq)]; let best=cands.sort((a,b)=>val(b)-val(a))[0];
    // most of today's muscles are sore and the next session trains fresh ones: trade places with it
    const sh=t=>ATYPES[t].ms.filter(m=>ready[m]<.5).length/ATYPES[t].ms.length, nx=later.find(t=>t!==type);
    if(sh(type)>=.5&&nx&&sh(nx)<.25) best=nx;
    // (nothing falls behind in a week that's going to plan, however short its workouts: only sore muscles change the day then)
    if(best&&best!==type&&(sh(type)>=.5? best===nx||val(best)>val(type)*1.1: dows.some((x,i)=>x<dw&&dayOff(addD(ws,x),seq[i]))&&val(best)>val(type)*1.35+.5)){ const sm=ATYPES[type].ms.filter(m=>ready[m]<.5);
      why.push(sm.length? `${ATYPES[type].n} was planned, but your ${mList(sm.slice(0,3))} ${vb(sm.slice(0,3),'needs','need')} more rest, so today is ${ATYPES[best].n.toLowerCase()}.`
        : `${ATYPES[best].n} work fell behind this week, so today catches it up instead of ${ATYPES[type].n.toLowerCase()}.`);
      type=best; } }
  else if(ATYPES[X.type]&&X.type!==planned&&!X.mv) why.push(`${ATYPES[type].n}, as you asked.`);
  if(o.alt) type=o.alt;
  if(seatedOn()&&(type==='lower'||type==='legs'||type==='full')) type='upper';
  const STg=lifeStage(d), seated=seatedOn(), sen=seniorOn(), senCap=seniorCapable(), teen=teenOn(), ad=adaptOf();
  // core's turn: on its own days, on the day one of them moved to, or when the last one this week was missed. A kind of day you
  // picked yourself keeps to what it trains
  const base=ATYPES[type], ms0=seated? [...new Set(base.ms.filter(m=>SEATED_MAIN.includes(m)).concat('abs'))]: base.ms, slots0=seated? [...new Set(base.slots.filter(s=>!['squat','hinge','single','glutes','calves'].includes(s)).concat('core'))]: base.slots;
  const asked0=!!ATYPES[X.type]&&!X.mv, owed=on&&!asked0&&!dows.some(x=>x>=dw&&CD.has(x))&&dows.some(x=>x<dw&&CD.has(x)&&coreMissed(addD(ws,x))),
    turn= asked0? CD.size>0&&ms0.includes('abs')&&(seated||CD.has(dw)): CD.has(X.mv? dowOf(X.mv): dw)||owed, core1=(a,k)=> turn? (a.includes(k)? a: a.concat(k)): asked0? a: a.filter(x=>x!==k);
  const ms=core1(ms0,'abs'), daySlots=core1(slots0,'core');
  const cap=S.prof.exp==='new'? 6: 8, en=(X.energy==='lo'? .7: X.energy==='hi'? 1.12: 1), dose={};
  // after a hard day on your feet (or heavy leg activity like walking 18 holes) legs get less; the rest of the week picks it up
  const legE= Math.min(X.hard===2? .6: X.hard===1? .75: 1, AG&&AG.legCut? Math.max(.45,1-AG.legCut): 1);
  // a normal session's share of each muscle's week, even when the week is ahead: what's owed comes on top, up to the cap
  const slotsIn=m=>Math.max(1,dows.filter(x=>has(x,m)).length), asked=!!ATYPES[X.type];
  // and never less than a couple of sets for each muscle the day trains: short weeks still cover every main move, and time decides the rest
  for(const m of ms){ const share=(T[m]||0)/(asked? 2: slotsIn(m)), floor=(done[m]||0)>=wk(m)? 0: ['abs','calves'].includes(m)? 1.5: 2; dose[m]=Math.min(cap,Math.max(urg(m),share*.8,floor))*ready[m]*en*(LOWER.includes(m)?legE:1); }
  const mins=X.mins||(S.prof.mins||30)+(T._addMin||0), lowE=X.energy==='lo', lift=Math.max(mins<=12? 6: 8,(mins-(o.blk!=null? o.blk: blockMins(mins,false,R)))*(lowE?.8:1)*(X.hard===2?.75:X.hard===1?.85:1)*(STg&&STg.s==='post'? STg.ramp: 1)), phase=W.blk%2;   // building back after birth: applied once, here (sets follow time)
  // standing all day (or heavy calf activity) already worked your calves: skip direct calves today
  if(X.hard||(AG&&AG.legCut>=.3)) dose.calves=0;
  const rem=Object.assign({},dose), used=new Set(), items=[];
  // tired or sore muscles rule out any move they help with; a play-day or activity guard only rules out moves where they do the main work
  const loadsTired=k=>Object.entries(EX[k].m).some(([m,w])=>(w>=.5&&(ready0[m]==null?1:ready0[m])<.35)||(w>=1&&(ready[m]==null?1:ready[m])<.35));
  const gain=k=>Object.entries(EX[k].m).reduce((a,[m,w])=>a+Math.min(Math.max(0,rem[m]||0),w*3),0);
  // a first pass of a few sets each, so a short session still covers its main moves; time left adds sets after
  const perMove=Math.max(2,Math.min(R.maxSets,Math.floor(lift/2.5/Math.min(4,daySlots.length))));
  const fams=()=>new Set(items.map(x=>FAM[x.ex]).filter(Boolean));
  const HINGE_SPINE=new Set(['bb_rdl','db_rdl','bb_deadlift','kb_deadlift','single_leg_rdl','good_morning','bb_good_morning','kb_swing','bb_row','bb_pendlay_row','db_bent_row']);
  // (gear that's new at your usual place this block is treated the same way: its moves come first)
  const usual=S.gear&&S.gear.sets[S.gear.def], fp=usual&&g.id===usual.id? freshPieces(g,W): [], baseG=fp.length? lessPieces(g,fp): usual, delta=fp.length? new Set(fp): deltaGearBetween(g,baseG), useNew=delta.size>0&&!(X.newGear===0);
  const upd=[];
  const add=(slot,force)=>{ const fm=fams(), tPref=new Set(Object.values((S.pref&&S.pref.tree)||{}));
    const treeLocked=k=>{ const ex=EX[k]; if(!ex||!ex.tree||(ex.tier||1)<5||ex.eq!=='bw') return false;
      if(tPref.has(k)) return false;
      const H=exHist(); return !(H[k]&&H[k].length)&&!(ex.prereq&&H[ex.prereq]&&H[ex.prereq].length); };
    const pool=(SLOT[slot]||[]).filter(k=>EX[k]&&!EX[k].warm&&!used.has(k)&&!(FAM[k]&&fm.has(FAM[k]))&&!lim.has(k)&&!treeLocked(k)&&avail(k,g)&&!loadsTired(k)&&mLevel(topM(k),ws)!==-2);
    let c=pool.filter(k=>Object.entries(EX[k].m).some(([m,w])=>w>=.5&&(rem[m]||0)>=(force?1.5:1))&&gain(k)>=1.5); if(!c.length) return false;
    const spareK=k=>((R.spare||X.hard===2||(SG&&SG.ms.has('lower_back')&&SG.lvl<.5)||(AG&&AG.hingeSwap))&&(EX[k].m.lower_back||0)>=.5)||(AG&&AG.hingeSwap&&HINGE_SPINE.has(k));
    if(c.some(k=>!spareK(k))) c=c.filter(k=>!spareK(k));
    // Senior Mode (explicit opt-in or non-experienced): prefer senior_ok:1 moves ahead of more complex lifts
    if(sen&&(!senCap||S.prof.seniorMode)){ const sn=c.filter(k=>EX[k].inc&&EX[k].inc.senior_ok===1); if(sn.length) c=sn; }
    // never back down a ladder you've climbed: with 15 good push-ups you don't go back to the wall, or to your knees
    { const past=k=>{ const ex=EX[k]; if(!ex.tree||tPref.has(k)||avail(k,g)!=='bw'||canAdd(k,g,d)) return false;
        return (TREE_STEPS[ex.tree]||[]).some(j=>{ const up=EX[j].tier-ex.tier, h= up>0&&EX[j].type==='reps'&&lastExp(j,d); return !!h&&daysBetween(h.d,d)<=60&&avgOf(h.sets.map(eqReps))>=(up>1? 8: 15)&&!treeStruggled(j,d); }); };
      if(c.some(k=>!past(k))) c=c.filter(k=>!past(k)); }
    // bodyweight as your main focus: push-ups, pull-ups and dips before the weighted versions
    if(dLv('calis')==='main'){ const bw=c.filter(isBwMove); if(bw.length) c=bw.concat(c.filter(k=>!isBwMove(k))); }
    // newly available gym gear: prioritize deltaGear moves (barbells, cables, machines) ahead of home DB/BW defaults and history lock-in
    const dc= useNew? c.filter(k=>exUsesDelta(k,delta,g,baseG)): [];
    const bc= delta.size>0&&!useNew&&baseG? c.filter(k=>avail(k,baseG)): [];
    const isGymIso= !ANCH_SLOTS.has(slot)&&!(delta.size>0&&!useNew)&&(hasEq(g,'cable')||hasEq(g,'machines')||MACH_KEYS.some(m=>hasEq(g,m)));
    const gymIso= isGymIso? c.filter(k=>{ const ld=(NEED[k]||{}).load; return ld==='stack'||ld==='mach'; }): [];
    const treeUsesGymStation=k=>((NEED[k]&&NEED[k].need)||[]).flat().some(q=>(q==='dip_bar'||q==='rings')&&delta.has(q));
    const allowTreePin=k=>tPref.has(k)&&(!useNew||dLv('calis')==='main'||treeUsesGymStation(k));
    const rankPool=arr=>arr.filter(allowTreePin).concat(arr.filter(k=>!allowTreePin(k)&&liked(k)),arr.filter(k=>!allowTreePin(k)&&!liked(k)));
    const active= dc.length? rankPool(dc): bc.length? rankPool(bc): gymIso.length? rankPool(gymIso.concat(c.filter(k=>!gymIso.includes(k)))): rankPool(c);
    const role= ANCH_SLOTS.has(slot)? (items.filter(x=>x.role==='anchor').length<2? 'anchor': 'comp'): slot==='single'? 'comp': 'iso';
    const pinned=active.find(allowTreePin);
    let k= pinned||(role==='anchor'? pickAnchor(active,slot,type,d,W,g): pickRot(active,d,lift<35,g));
    // bodyweight auto-scaling step-down: if a non-loaded tree move struggled last session, step cleanly to its prereq tier
    if(EX[k]&&EX[k].tree&&avail(k,g)==='bw'&&treeStruggled(k,d)){
      const pv=treePrevValid(k,g,lim);
      if(pv&&!used.has(pv)){ notes.push([pv,`Stepped down from ${EX[k].name} to ${EX[pv].name} after a tough last session, so you can hit every rep with good form.`]); k=pv; }
    }
    // Autopilot: outgrown the heaviest weight here for this one, so a harder version of it takes over from this week
    { const old=pinned? null: Object.keys(S.autoKeep.ex).find(x=>(STEP_UP[x]||[]).includes(k)&&active.includes(x)); if(old) k=old; }
    const nu= pinned? null: autoUp(k,d,g,ws); if(nu&&active.includes(nu.to)){ upd.push(nu); k=nu.to; }
    const m=Object.entries(EX[k].m).filter(([x])=>dose[x]!=null).sort((a,b)=>b[1]-a[1]).map(x=>x[0])[0]||topM(k), w=EX[k].m[m]||1, mx= role==='iso'? Math.min(4,R.maxSets): R.maxSets;
    const P=presc(k,role,d,g,{phase,deload:W.deload,energy:X.energy});
    const it={id:gid(items.length,k),ex:k,sets:Math.max(2,Math.min(mx,perMove,Math.round((rem[m]||0)/w))),wt:P.wt,role,pg:P.pg};
    if(P.treeUp) it.treeUp=P.treeUp; if(P.treeDown) it.treeDown=P.treeDown; keepLoad(P,it);
    if(P.sec) it.sec=P.sec; else { it.reps=P.reps; it.pr=P.reps; }
    while(it.sets>2&&minsOf(items.concat(it))>lift) it.sets--;
    if(minsOf(items.concat(it))>lift+2&&items.length) return false;
    items.push(it); used.add(k); for(const [mm,ww] of Object.entries(EX[k].m)) rem[mm]=(rem[mm]||0)-ww*it.sets; return true; };
  // how far each muscle is toward this week's target, counting today so far
  // (had: and against what it would get in a week with all the time it needs. Short workouts shrink the targets so far that a
  //  couple of days can meet them all, and the last day of the week still has its own minutes to fill)
  const frac=m=>((done[m]||0)+(dose[m]||0)-(rem[m]||0))/Math.max(1,T[m]||1), had=m=>frac(m)*Math.min(1,T._fit||1), mOf=slot=>Object.keys(MSLOT).find(m=>MSLOT[m]===slot);
  // the day's moves in order of importance, leaving room for the main lifts' third sets; smaller moves only for muscles still short this week
  const cored=()=>items.some(x=>abMove(x.ex));
  for(const slot of daySlots){ if(items.length>=8||(items.length>=3&&minsOf(items)>=lift*.65)) break; const m0=mOf(slot); if(m0&&!ANCH_SLOTS.has(slot)&&frac(m0)>=1) continue; add(slot); }
  // core on its day: a move of its own before anything else gets more sets. When there's no room, the biggest move gives up a set,
  // and in a short workout core takes the place of the last move
  // (not after a round of golf or anything else that worked your middle today: the next core day picks it up)
  if(turn&&!midWorn(AG)&&!cored()){ const keep=rem.abs, give=(x,n)=>{ for(const [mm,ww] of Object.entries(EX[x.ex].m)) rem[mm]=(rem[mm]||0)+ww*n; }; rem.abs=Math.max(rem.abs||0,2); let ok=add('core',1); const took=[];
    for(let t=0;t<3&&!ok;t++){ const big=[...items].sort((a,b)=>b.sets-a.sets)[0]; if(!big||big.sets<=2) break; big.sets--; took.push(big); give(big,1); ok=add('core',1); }
    if(!ok&&items.length>2){ const out=items.pop(); used.delete(out.ex); give(out,out.sets); ok=add('core',1); if(!ok){ items.push(out); used.add(out.ex); give(out,-out.sets); } }
    if(!ok){ rem.abs=keep; for(const x of took){ x.sets++; give(x,-1); } } }
  // a muscle in focus gets a move of its own on every day that trains it, even when the big lifts already cover its sets
  if(!W.deload) for(const m of focusMs(ws)) if(ms.includes(m)&&MSLOT[m]&&(ready[m]==null||ready[m]>=.6)&&!items.some(x=>topM(x.ex)===m&&!ANCH_SLOTS.has(MSLOT[m]))){ const keep=rem[m]; rem[m]=Math.max(rem[m]||0,3); if(!add(MSLOT[m],1)) rem[m]=keep; }
  // (a muscle you're maintaining keeps its two sets a move: the time goes to the rest)
  const hold=new Set(MAIN.filter(m=>prioOf(m,ws)==='maintain')), foc=new Set(focusMs(ws));
  // the main lifts get a third set before the day adds more moves (with core already in, they can use all the time that's left)
  // (a lighter week keeps its lower set count: none of the time-filling below runs)
  if(!W.deload) for(const x of items) if(x.role!=='iso'&&x.sets<3&&!hold.has(topM(x.ex))&&(ready[topM(x.ex)]==null||ready[topM(x.ex)]>=.6)&&!(AG&&AG.legCut>=.3&&LOWER.includes(topM(x.ex)))){ x.sets++; if(minsOf(items)>lift-(turn?0:3)){ x.sets--; break; } for(const [mm,ww] of Object.entries(EX[x.ex].m)) rem[mm]=(rem[mm]||0)-ww; }
  // time left: a move for whatever is furthest behind today, then extra sets where the need is still open
  for(const m of ms.filter(m=>(rem[m]||0)>=2).sort((a,b)=>rem[b]-rem[a])) if(items.length<8&&minsOf(items)<lift-4) add(MSLOT[m],1);
  // still time: another move from the day's list rather than a fifth set of one (different angles grow a muscle more evenly)
  //   the muscles furthest from this week's target first, and none that are already there
  if(!W.deload){
    const order=[...new Set(daySlots)].map(slot=>({slot,m:mOf(slot)})).sort((a,b)=>(a.m?frac(a.m):1)-(b.m?frac(b.m):1));
    for(const {slot,m:m0} of order){ if(items.length>=7||minsOf(items)>=lift-4) break;
      if(items.filter(x=>(SLOT[slot]||[]).includes(x.ex)).length>=daySlots.filter(x=>x===slot).length) continue;
      if(m0&&((ready[m0]==null?1:ready[m0])<.6||had(m0)>=1)) continue;
      // a hard day or heavy leg activity leaves the legs at what they got: no extra leg moves to fill the time
      if(m0&&(X.hard||(AG&&AG.legCut>=.3))&&LOWER.includes(m0)) continue;
      const keep=rem[m0]; if(m0) rem[m0]=Math.max(rem[m0]||0,2.5); if(!add(slot)&&m0) rem[m0]=keep; } }
  let guard= W.deload? 99: 0; while(guard++<30){ const c=items.filter(x=>x.sets<(x.role==='iso'?3:4)&&!hold.has(topM(x.ex))&&(rem[topM(x.ex)]||0)>=.6).sort((a,b)=>(rem[topM(b.ex)]-b.sets*.6)-(rem[topM(a.ex)]-a.sets*.6))[0]; if(!c) break;
    c.sets++; if(minsOf(items)>lift){ c.sets--; break; } for(const [mm,ww] of Object.entries(EX[c.ex].m)) rem[mm]=(rem[mm]||0)-ww; }
  const ideal=m=>(T[m]||1)/Math.max(.4,T._fit||1), short=m=>((done[m]||0)+(dose[m]||0)-(rem[m]||0))/ideal(m);
  guard= lowE||W.deload||X.hard? 99: 0; while(guard++<30){ const c=items.filter(x=>x.sets<(x.role==='iso'?4:R.maxSets)&&!hold.has(topM(x.ex))&&ms.includes(topM(x.ex))&&topM(x.ex)!=='abs'&&ready[topM(x.ex)]>=.6).sort((a,b)=>(short(topM(a.ex))+a.sets*.12)-(short(topM(b.ex))+b.sets*.12))[0]; if(!c) break;
    c.sets++; if(minsOf(items)>lift){ c.sets--; break; } for(const [mm,ww] of Object.entries(EX[c.ex].m)) rem[mm]=(rem[mm]||0)-ww; }
  // a focus always shows: its moves get one more set, taken from a smaller move when the time is full
  if(!W.deload) for(const m of foc){ const x=items.filter(q=>topM(q.ex)===m&&(ready[m]==null||ready[m]>=.6)&&q.sets<(q.role==='iso'?4:R.maxSets)).sort((a,b)=>a.sets-b.sets)[0]; if(!x) continue; x.sets++;
    if(minsOf(items)>lift+1){ const c=items.filter(q=>q!==x&&!foc.has(topM(q.ex))&&q.sets>2).sort((a,b)=>(a.role==='iso'?0:1)-(b.role==='iso'?0:1)||b.sets-a.sets)[0]; if(c) c.sets--; else x.sets--; } }
  // one more move, if there's room for it: a set off the moves with the most makes some, and goes back when it still doesn't fit
  const squeeze=it=>{ const took=[]; while(minsOf(items.concat(it))>lift+1&&took.length<4){ const big=[...items].sort((a,b)=>b.sets-a.sets)[0]; if(!big||big.sets<=2) break; big.sets--; took.push(big); }
    if(minsOf(items.concat(it))<=lift+1){ items.push(it); used.add(it.ex); return true; } for(const x of took) x.sets++; return false; };
  // a position you can't hold yet: one move that builds the strength for it, on days that train those muscles
  if(!W.deload) for(const pk in POS){ const P=POS[pk]; if(!['weak','hard'].includes(mobOf(null,pk))||!P.days.includes(type)) continue;
    const k=P.build.find(x=>EX[x]&&!used.has(x)&&!lim.has(x)&&avail(x,g)&&!(FAM[x]&&fams().has(FAM[x]))); if(!k) continue;
    const Pz=presc(k,'iso',d,g,{phase,deload:false,energy:X.energy}), it={id:gid(items.length,k),ex:k,sets:2,wt:Pz.wt,role:'iso',pg:Pz.pg}; if(Pz.sec) it.sec=Pz.sec; else { it.reps=Pz.reps; it.pr=Pz.reps; } keepLoad(Pz,it);
    if(squeeze(it)) notes.push([k,`${EX[k].name} builds the strength to hold ${P.n.toLowerCase()}.`]); }
  // your sports (and bodyweight skills sprinkled in) add one move of their own, a different one each workout
  if(!W.deload){ const TL=traitList(d).filter(t=>TRAIT[t]&&TRAIT[t].lift&&TRAIT[t].ty.includes(type)), n0=daysBetween('2024-01-01',d);
    // done: a move added, or the trait already in today's moves, or no room. false: nothing of this trait fits today
    const tryT=t=>{ const T0=TRAIT[t];
      if(T0.lift.some(x=>used.has(x))) return true;
      const fit=x=>{ const tm=topM(x); return ['abs','obliques','lower_back'].includes(tm)||ms.includes(tm); }, L=T0.lift.slice(n0%T0.lift.length).concat(T0.lift.slice(0,n0%T0.lift.length));
      // (not a second move for a muscle that already has one today, like two calf raises)
      const k=L.find(x=>EX[x]&&!EX[x].warm&&fit(x)&&!used.has(x)&&!lim.has(x)&&avail(x,g)&&!loadsTired(x)&&!(FAM[x]&&fams().has(FAM[x]))&&(T0.d||EX[x].nc||['abs','obliques'].includes(topM(x))||!items.some(y=>topM(y.ex)===topM(x)))); if(!k) return false;
      const Pz=presc(k,'iso',d,g,{phase,deload:false,energy:X.energy}), it={id:gid(items.length,k),ex:k,sets:2,wt:Pz.wt,role:'iso',pg:Pz.pg}; if(Pz.sec) it.sec=Pz.sec; else { it.reps=Pz.reps; it.pr=Pz.reps; } keepLoad(Pz,it);
      if(squeeze(it)){ const who=traitWho(t);
        notes.push([k,T0.d? `${EX[k].name}: ${T0.msg}`: t==='calis'? `${EX[k].name}: a bodyweight skill, sprinkled in.`: who? `${EX[k].name} builds ${T0.n.toLowerCase()} for ${who}.`: `${EX[k].name} builds ${T0.n.toLowerCase()}: it helps keep you steady and upright.`]); }
      return true; };
    // a main-focus discipline gets a slot of its own; everything else takes turns in one shared slot, a different one each workout
    const mains=TL.filter(t=>TRAIT[t].d&&dLv(t)==='main'), rest=TL.filter(t=>!mains.includes(t));
    for(const t of mains) tryT(t);
    for(let j=0;j<rest.length;j++) if(tryT(rest[(n0+j)%rest.length])) break; }
  for(const m in MINOR){ const Mn=MINOR[m]; if(!(T[m]>0)||!Mn.days.includes(type)) continue; const have=loVol(items)[m]||0, need=T[m]-(done[m]||0)-have;
    if(need<1.5) continue; const k=Mn.moves.find(x=>EX[x]&&!used.has(x)&&!lim.has(x)&&avail(x,g)&&!loadsTired(x)&&!(FAM[x]&&fams().has(FAM[x]))); if(!k) continue;
    const hosts=1+later.filter(t=>Mn.days.includes(t)).length, Pz=presc(k,'iso',d,g,{phase,deload:W.deload,energy:X.energy});
    const it={id:gid(items.length,k),ex:k,sets:Math.max(2,Math.min(3,Math.round(need/hosts/(EX[k].m[m]||1)))),wt:Pz.wt,role:'iso',pg:Pz.pg}; if(Pz.sec) it.sec=Pz.sec; else { it.reps=Pz.reps; it.pr=Pz.reps; } keepLoad(Pz,it);
    if(squeeze(it)) notes.push([k,`${EX[k].name} works your ${mLow(m)} directly, as you asked.`]); }
  guard=0; while(minsOf(items)>lift+1&&items.length>1&&guard++<40){ const c=[...items].reverse().find(x=>x.sets>2); if(c){ c.sets--; continue; } let i=items.length-1; if(turn&&items.length>2&&abMove(items[i].ex)) i--; items.splice(i,1); }
  // (said only about exercises that made it in)
  why.push(...notes.filter(([k])=>items.some(x=>x.ex===k)).map(x=>x[1]));
  // Senior Mode: weave in 1 brief balance / gait stability primer (nc:1, never inflates hypertrophy set bars)
  if(sen&&!seated&&!W.deload&&items.length>=1&&!items.some(x=>x.primer)){
    const n0=daysBetween('2024-01-01',d), BAL=['bal_center_balance','yog_tree_pose','bal_foot_doming','bal_tendu_degage'];
    const rot=BAL.slice(n0%BAL.length).concat(BAL.slice(0,n0%BAL.length));
    const bk=rot.find(x=>EX[x]&&!used.has(x)&&!lim.has(x)&&avail(x,g));
    if(bk){ const e=EX[bk], it={id:gid(items.length,bk),ex:bk,sets:1,wt:'bw',role:'iso',primer:1,nc:1,pg:['hold','balance']};
      if(e.type==='time') it.sec=e.def.sec||25; else { it.reps=e.def.reps||10; it.pr=it.reps; }
      items.unshift(it); used.add(bk);
      why.push(`${e.name} comes before lifting: a short balance exercise. It doesn't count toward your weekly sets.`); } }
  // 80/20 Variety Dial: crisp, low-fatigue athletic/skill primer before lifting (nc:1 so it never inflates hypertrophy sets)
  { const vr=varietyOf(), pf=pfocusOf(), n0=daysBetween('2024-01-01',d);
    const wantPr= !W.deload&&!X.hard&&!R.cardio.low&&!seated&&lift>=22&&items.length>=2&&!items.some(x=>x.primer||(EX[x.ex]&&EX[x.ex].pw&&EX[x.ex].nc))
      &&(pf==='sports'||vr==='explorer'||(vr==='balanced'&&n0%2===0));
    if(wantPr&&['full','lower','legs'].includes(type)){
      const PR=['lnd_step_off_stick','lnd_mini_jump_stick','lnd_lateral_hop_stick','ply_lateral_skater','ath_pogo_hop','ply_broad_jump'];
      const rot=PR.slice(n0%PR.length).concat(PR.slice(0,n0%PR.length));
      const pk=rot.find(x=>EX[x]&&EX[x].nc&&!used.has(x)&&!lim.has(x)&&avail(x,g)&&!loadsTired(x));
      if(pk){ const Pz=presc(pk,'iso',d,g,{phase,deload:false,energy:X.energy});
        const it={id:gid(items.length,pk),ex:pk,sets:2,wt:'bw',role:'iso',primer:1,pg:Pz.pg,reps:Pz.reps||6,pr:Pz.reps||6};
        items.unshift(it); used.add(pk);
        why.push(`${EX[pk].name} comes before lifting: a quick exercise to wake your legs up. It doesn't count toward your weekly sets.`); } } }
  // 3-rule science-first + station-clustered sequencing (physiological tiers -> station clustering -> same-station interleaving)
  for(const it of items) stampLevel(it,g,d);
  const ordered=sequenceWorkout(items);
  items.length=0; items.push(...ordered);
  // nothing of this kind works with the equipment and limits you have: another kind of workout if one does, else the day is for
  // stretching and easy movement (planOf)
  if(!items.length){ const no=`Nothing for ${ATYPES[type].n.toLowerCase()} fits your equipment and limits today, so`;
    if(!o.alt) for(const t of new Set(later.concat(seq,Object.keys(ATYPES)))){ const A= t===type? null: genDay0(d,{alt:t}); if(A&&A.items.length){ A.why.unshift(`${no} it's ${ATYPES[A.type].n.toLowerCase()} instead.`); return A; } }
    return {type,name:ATYPES[type].n,items:[],why:[`${no} it's for stretching and easy movement.`],W,planned}; }
  // the time around the lifting was a guess. When it's a minute and a half off (bursts are short, a day with extra stretches is long),
  // the lifting is built once more for the minutes that are really left, so the workout takes as long as you asked for
  if(o.blk==null){ const B=dayBlocks(d,items,g,{mins}), blk=B.warm.concat(B.cardio,B.cool,items.filter(x=>x.primer)).reduce((a,x)=>a+itemMin(x),0); if(Math.abs(blk-blockMins(mins,false,R))>=1.5) return genDay0(d,Object.assign({},o,{blk})); }
  // why it looks like this
  const missed=dows.filter(x=>x<dw).map(x=>addD(ws,x)).filter(x=>x<today&&x>=S.since&&!hasWork(x)&&!(S.dayx[x]&&S.dayx[x].type==='rest'))
    // a day whose workout moved whole to a rest day isn't spread around: it's on that day (or already made up)
    .filter(x=>!(S.missed[x]&&(S.missed[x]>=today||hasWork(S.missed[x]))));
  if(missed.length&&d>=today) why.push(`You missed ${listJoin(missed.map(x=>nice(x,{weekday:'long'})))}, so ${missed.length>1?'their':'its'} work is spread over the days left this week.`);
  if(sore.length) why.push(`Nothing today loads your sore ${mList(sore.slice(0,4))}.`);
  // (next to nothing fits: say so, so a short day doesn't look like a mistake)
  if(!W.deload&&!X.energy&&!X.hard&&!X.per&&lift-items.reduce((a,x)=>a+itemMin(x),0)>Math.max(5,mins*.3)) why.push(`Shorter than your ${X.mins||S.prof.mins||30} minutes: this is what your equipment, limits and weekly sets leave for today.`);
  const dnIt=items.find(x=>x.pg&&x.pg[0]==='down');
  if(dnIt&&!W.deload) why.push(`${EX[dnIt.ex].name} ${/reps$/.test(dnIt.pg[1])? 'has fewer reps today': /help$/.test(dnIt.pg[1])? 'uses a stronger band today': /band$/.test(dnIt.pg[1])? 'uses a lighter band today': 'is a step lighter today'}: last time you fell short of the target. Good reps at a weight you control build you faster than struggling through bad ones${/slow/.test(dnIt.pg[1])?', and going slow keeps the lighter weight challenging':''}.`);
  for(const u of upd) if(items.some(x=>x.ex===u.to)) why.push(`${EX[u.to].name} takes over from ${EX[u.from].name}: you ${u.said}, and this one builds more strength using the same weight.`);
  const upIt=items.find(x=>x.pg&&x.pg[0]==='up');
  if(upIt&&!W.deload) why.push(upWhy(upIt));
  if(W.deload) why.push(W.auto? 'A lighter week: your sets fell short often lately, a sign fatigue is building. Fewer sets at slightly lighter weights let you recover and come back stronger.'
    : 'A lighter week: fewer sets and slightly lighter weights after three building weeks. Your body catches up and the next block starts stronger.');
  else if(W.wib===0&&W.blk>0&&d<=addD(ws,3)){ const [a,b]=repRange('anchor','',phase); why.push(`A new 4-week block starts today. Some big lifts change, and the reps move to ${a} to ${b} ${phase?'to build strength':'to build muscle'}.`); }
  if(!why.length){ const more=items.filter(x=>x.pg&&x.pg[0]==='more').length, nw=items.filter(x=>x.pg&&x.pg[0]==='new').length;
    why.push(nw>=items.length-1? 'New exercises today. Pick a weight you could lift two or three more times than asked, and the next session builds from what you log.'
      : more? `${plural(more,'exercise')} ${more===1?'is':'are'} ready for a step up today. Hit your ${more===1?'target':'targets'} to progress next session.`
      : `${ATYPES[type].n} today: the muscles it works have had the most rest and are the furthest behind on this week's sets.`); }
  if(SG) why.push(...SG.why);
  if(AG) why.push(...AG.why);
  if(X.mins) why.push(`Fitted to ${X.mins} minutes.`);
  if(X.per==='c') why.push('Cramps today: lighter sets, easy steady cardio, and stretches that relax your belly and lower back. Moving tends to ease period pain, and warmth helps too.');
  else if(X.per==='e') why.push('A low-energy day: fewer sets, and no weight increases. Showing up still counts.');
  else if(X.energy==='lo') why.push('Low energy today: fewer sets, and no weight increases. Showing up still counts.');
  if(X.hard) why.push(X.hard===2? 'A brutal day at work: lighter legs, no heavy lower-back exercises, and extra back stretches at the end.': 'A long day on your feet: lighter legs today, and extra calf and low-back stretches at the end.');
  const BI= d>=today? breakIn(d,items): null; if(BI) why.unshift(`${BI.text}.`);
  if(!fp.length&&useNew&&items.some(it=>exUsesDelta(it.ex,delta,g,baseG))) why.unshift(`Adapted for ${g.name}: today puts its ${deltaSummary(delta)} first.`);
  else if(!fp.length&&delta.size&&!useNew&&baseG) why.unshift(`Keeping your ${baseG.name} exercises at ${g.name} today so you can track your usual progression.`);
  if(seated) why.unshift('Seated / Wheelchair Mode: upper-body and core session with seated-accessible warm-up and cardio.');
  else if(ad==='one_arm') why.unshift(`One-Arm Mode (${S.prof.adaptSide==='l'?'Left':'Right'}): upper-body lifts tailored for single-arm training; lower body trains normally.`);
  else if(ad==='one_leg') why.unshift(`One-Leg Mode (${S.prof.adaptSide==='l'?'Left':'Right'}): lower-body lifts tailored for single-leg and supported machine training; upper body trains normally.`);
  if(teen) why.unshift('Teen Mode: technique first, 8 to 15 reps, and steady form before adding weight.');
  else if(sen) why.unshift(senCap? 'Senior Mode: a longer warm-up and a little balance work. You keep progressing as usual.': 'Senior Mode: joint-friendly lifts, a slower tempo, a longer warm-up and a little balance work.');
  return {type,name:dayNameFor(type,items),items,why,W,planned,mins,upd:upd.filter(u=>items.some(x=>x.ex===u.to))}; }
// the day's name follows what it actually trains: a "push" day that ended up half pulling is an upper body day
function dayNameFor(type,items){ const v=loVol(items), sm=ms=>ms.reduce((a,m)=>a+(v[m]||0),0);
  const P=sm(['chest','side_delts','triceps','front_delts']), Q=sm(['lats','upper_back','rear_delts','biceps','traps']), U=P+Q, L=sm(['quads','hamstrings','glutes','calves','adductors']), t=U+L||1;
  if(L/t>=.75) return type==='legs'? 'Legs': 'Lower body';
  if(U/t>=.75) return P>=Q*2.5? 'Push': Q>=P*2.5? 'Pull': 'Upper body';
  return 'Full body'; }

/* ----- freezing a day: once a workout starts, it stops changing ----- */
function lockDay(d,any){ if(S.gen[d]) return; const r=planOf(d); if(!r.L||r.bonus||(!any&&!r.auto)) return;
  S.gen[d]={name:r.L.name,type:r.L.type||'',mins:r.L.auto?(r.L.mins||0):0,light:r.light?1:0,dl:r.L.A&&r.L.A.W&&r.L.A.W.deload?1:0,items:r.L.items.map(x=>mkItem(x)),pg:Object.fromEntries(r.L.items.filter(x=>x.pg).map(x=>[x.id,x.pg])),why:(r.L.why||[]).slice(0,5),...(r.L.rec&&r.L.rx?{rec:1,rx:clone(r.L.rx),sd:r.L.id==='auto'||r.L.sd?1:0}:{})}; }
// a move picked early from another part of the session (queueJump) belongs to the workout it was picked in: once the day is
// rebuilt, started over or opened again with nothing done, it goes back to its own part. The order inside a part stays
const unjump=d=>{ const p=S.progress[d]; if(p) delete p.jp; };
const unlockDay=d=>{ const p=S.progress[d]; if(p&&logCount(p)) return; unjump(d); delete S.gen[d]; };
const unlockUpcoming=()=>{ const t=todayISO(); for(const d of Object.keys(S.gen||{})) if(d>=t) unlockDay(d); unlockDay(t); GENV++; };
/* Refresh unstarted exercises when switching loadouts or toggling "Prioritize new gym gear":
   - If nothing has been logged today, drop the day lock so genDay0 rebuilds cleanly.
   - If some sets are already logged, preserve every started exercise untouched and regenerate ONLY unstarted lifts. */
function refreshTodayGear(d){ const p=S.progress[d], started=!!(p&&logCount(p));
  if(!started){ unjump(d); delete S.gen[d]; GENV++; return; }
  if(!AUTO()){ GENV++; return; }
  if(!S.gen[d]) lockDay(d,true);
  const G=S.gen[d]; if(!G||!Array.isArray(G.items)){ GENV++; return; }
  const keepGen=G; delete S.gen[d]; GENV++;
  const fresh=genDay0(d);
  S.gen[d]=keepGen;
  if(!fresh||!fresh.items||!fresh.items.length){ GENV++; return; }
  const doneIds=new Set(), usedEx=new Set(), usedFams=new Set(), doneTopCounts={};
  for(const it of G.items){
    if(doneOf(p,it)>0){
      doneIds.add(it.id); usedEx.add(it.ex);
      if(FAM[it.ex]) usedFams.add(FAM[it.ex]);
      if(!exOf(it).warm){ const tm=topM(it.ex); doneTopCounts[tm]=(doneTopCounts[tm]||0)+1; }
    }
  }
  // build pool from fresh working exercises, skipping ones already started or covering an already-started primary muscle
  const pool=[];
  const skipTop=Object.assign({},doneTopCounts);
  for(const x of fresh.items){
    if(exOf(x).warm) continue;
    if(usedEx.has(x.ex)||(FAM[x.ex]&&usedFams.has(FAM[x.ex]))){ const tm=topM(x.ex); if(skipTop[tm]>0) skipTop[tm]--; continue; }
    const tm=topM(x.ex);
    if(skipTop[tm]>0){ skipTop[tm]--; continue; }
    pool.push(x);
  }
  const taken=new Set(), nextItems=[], same=new Map();
  G.pg=G.pg||{};
  // an exercise that's in both versions keeps its own slot. (Given away, its id would come back with it below, and two exercises with one id share every set you log)
  for(const it of G.items) if(!exOf(it).warm&&!doneIds.has(it.id)){ const i=pool.findIndex((x,j)=>!taken.has(j)&&x.ex===it.ex); if(i>=0){ taken.add(i); same.set(it,i); } }
  for(const it of G.items){
    if(exOf(it).warm||doneIds.has(it.id)){ nextItems.push(it); continue; }
    const m0=topM(it.ex);
    let idx=same.has(it)? same.get(it): pool.findIndex((x,i)=>!taken.has(i)&&topM(x.ex)===m0);
    if(idx<0) idx=pool.findIndex((x,i)=>!taken.has(i)&&cosSim(EX[it.ex].m,EX[x.ex].m)>=.5);
    if(idx<0) idx=pool.findIndex((x,i)=>!taken.has(i));
    if(idx<0) continue; // drop extra unstarted slot when regenerated plan has fewer lifts
    taken.add(idx);
    const cand=pool[idx];
    const nxt=mkItem(Object.assign({},cand,{id:it.id,sets:cand.sets||it.sets}));
    if(cand.pg) G.pg[it.id]=cand.pg; else delete G.pg[it.id];
    nextItems.push(nxt);
  }
  // append any additional lifts from the regenerated plan (e.g. toggling gym gear back ON)
  for(let i=0;i<pool.length;i++){
    if(taken.has(i)) continue;
    const cand=pool[i]; let id=cand.id, n=nextItems.length; while(nextItems.some(q=>q.id===id)) id=gid(++n,cand.ex);
    const nxt=mkItem(Object.assign({},cand,{id}));
    if(cand.pg) G.pg[nxt.id]=cand.pg;
    nextItems.push(nxt);
  }
  // sequence unstarted lifts by physiological tier & station while preserving already-started exercises in place
  const kept=nextItems.filter(it=>exOf(it).warm||doneIds.has(it.id));
  const unstarted=nextItems.filter(it=>!exOf(it).warm&&!doneIds.has(it.id));
  G.items=inParts(kept.concat(sequenceWorkout(unstarted)));
  G.why=(fresh.why||[]).slice(0,5);
  GENV++; }

/* ----- a moved-up line for the plan list and the workout screen ----- */
const pgTag=it=> it.pg&&it.pg[0]!=='hold'? `<em class="pg pg-${it.pg[0]}">${esc(it.pg[0]==='new'?'New':it.pg[1].replace(', heaviest you have',''))}</em>`: '';

/* ----- sore muscles, the exact ones, by family ----- */
const SOREG=[['push','Push',['chest','front_delts','side_delts','triceps']],['pull','Pull',['lats','upper_back','rear_delts','traps','biceps','forearms']],
  ['legs','Legs',['quads','hamstrings','glutes','adductors','calves']],['core','Core',['abs','obliques','lower_back']]];
function soreChips(d,act){ const cur=S.sore[d]||[];
  return `<div class="sorep">${SOREG.map(([f,n,ms])=>`<div class="sgrp f-${f}"><b>${n}</b><div class="chips sm" role="group" aria-label="${n} muscles">${ms.filter(m=>MUSCLES[m]).map(m=>`<button class="chip mc" data-act="${act||'sore'}" data-v="${m}" aria-pressed="${cur.includes(m)}">${esc(mName(m))}</button>`).join('')}</div></div>`).join('')}</div>`; }

/* ----- adjust today: time, what to train, energy, sore muscles, equipment ----- */
/* everything about one day: how you feel (the same check-in as before, now part of this), what's sore, the time you have and
   what to train. A draft with its result in the strip (edit.js). Where you train is the Equipment button beside this one on
   Home, so it's only here for other days */
function openTodayAdj(d){ editStart(d); const X=S.dayx[d]||{}, g=gearOf(d), p=S.progress[d], started=!!(p&&logCount(p)), pt=plannedType(d), now=d===todayISO(), f=feelOf(d);
  const tch=(v,n)=>`<button class="chip" data-act="dx" data-f="type" data-v="${v}" aria-pressed="${(X.type||'auto')===v}">${n}</button>`, fch=(v,n)=>`<button class="chip" data-act="feel" data-v="${v}" aria-pressed="${f===v}">${esc(n)}</button>`;
  const delta=deltaGearOf(d), useNew=prioritizeNewGear(d), baseG=S.gear.sets[S.gear.def];
  openSheet(`<div class="shh"><h2>${now?'Adjust today':nice(d,{weekday:'long',month:'long',day:'numeric'})}</h2></div>
    ${started? '<p class="note">Sets you\'ve already logged stay as they are.</p>': ''}
    <p class="lbl">${now? 'How\'s today going?': 'How will you feel?'}</p><div class="chips" role="group" aria-label="How you feel">${fch('','Normal')}${fch('hi','Great')}${roughOpts().map(([k,x])=>fch(k,x.n)).join('')}</div>${ROUGH[f]? `<p class="note sm">${esc(ROUGH[f].s)}</p>`: ''}
    <p class="lbl">Time</p>${minsSlider('dxm',X.mins||S.prof.mins||30,` data-d2="${d}"`)}
    <p class="lbl">What to train</p><div class="chips" role="group" aria-label="What to train">${tch('auto',pt?`Spotter's pick (${ATYPES[pt].n})`:"Spotter's pick")}${Object.entries(ATYPES).map(([k,t])=>tch(k,t.n)).join('')}${tch('rest','Rest')}</div>
    <p class="lbl">Anything sore? <small>Left out of this workout</small></p>${soreChips(d)}
    ${now? '': `<p class="lbl">Where you'll train</p><div class="optl">${Object.values(S.gear.sets).map(x=>`<button class="opt${x.id===g.id?' on':''}" data-act="gearday" data-d2="${d}" data-g="${x.id}">${loIcon(x,'sm')}<span><b>${esc(x.name)}</b><small>${esc(gearSum(x))}</small></span>${x.id===S.gear.def?'<em>usual</em>':''}</button>`).join('')}</div>`}
    ${delta.size?`<label class="tgl"><input type="checkbox" data-act="dxnewgear" data-d2="${d}"${useNew?' checked':''}><span><b>Use what's new here</b><small>${useNew? `Lifts you haven't started use the ${esc(deltaSummary(delta))}`: `Keeping your usual ${esc(baseG?baseG.name:'')} lifts`}</small></span></label>`:''}
    ${S.dayx[d]||S.sore[d]||S.gearDay[d]?`<div class="lrow"><button class="btn ghost" data-act="dxreset" data-d2="${d}">Back to Spotter's plan</button></div>`:''}
    ${impactBar()}`,()=>openTodayAdj(d)); }
// a day input changed: the day rebuilds unless its workout already has logged sets
function setDx(d,f,v){ const X=Object.assign({},S.dayx[d]||{});
  if(f==='type'&&(X.mv||X.mvno)){ unmove(d); if(v==='rest'&&X.mv){ X.mvno=X.mv; } else delete X.mvno; delete X.mv; moveKey=''; }
  if(v==null||v===''||(f==='type'&&v==='auto')||(f==='energy'&&v==='mid')) delete X[f]; else X[f]=v;
  if(Object.keys(X).length) S.dayx[d]=X; else delete S.dayx[d];
  if(f==='newGear') refreshTodayGear(d); else unlockDay(d);
  persist(); }

/* ----- switching between Spotter's plan and your own workouts ----- */
/* ----- how hands-on Spotter is: each choice sets the parts around the workout to a starting point ----- */
const kindOf=()=> S.mode==='custom'? 'custom': (S.prof.kind||'full');
function applyKind(k){ const p=S.prof;
  if(k==='custom'){ S.mode='custom'; return; }
  S.mode='auto'; p.kind=k;
  if(k==='full'){ p.cardio='auto'; p.stretch=1; S.pref.str=0; }
  else if(k==='lift'){ p.cardio='off'; p.stretch=1; S.pref.str=-1; }
  else if(k==='care'){ p.cardio= p.cardio==='off'? 'less': p.cardio; p.stretch=1; S.pref.str=1; }
  else if(k==='stretch'){ p.stretch=1; S.pref.str=1; } }
function setKind(k){ if(!KINDS[k]) return; const u=snapshot(), today=todayISO();
  for(const d in S.progress) if(d<=today&&logCount(S.progress[d])) lockDay(d,true);
  applyKind(k); GENV++; persist(); closeSheet(); render();
  toast(`${KINDS[k].n}.`,u, k==='lift'&&cardioWhy().fatJob? 'Cardio is off now. With fat to lose, that slows fat loss: turn it back on any time in Weekly Schedule & Mode.': k==='stretch'? 'Your days are stretching and mobility now. Workouts come back if you switch.': ''); }
function setMode(m){ const u=snapshot(), today=todayISO();
  // past and started days keep what they were, whichever plan made them
  for(const d in S.progress) if(d<=today&&logCount(S.progress[d])) lockDay(d,true);
  S.mode=m; ui.bview='home'; persist(); render(); toast(m==='custom'?'Your own workouts are on. Build and schedule them on Train.':"Spotter's plan is on. Every workout is built fresh for you.",u); }
