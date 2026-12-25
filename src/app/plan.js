/* ---------- alternatives ---------- */
function alts(exId,n,skip,g,d){ const cur=EX[exId], dt=d||(typeof ui!=='undefined'&&ui.date)||todayISO(), lim=limSet(dt);
  const delta=typeof deltaGearOf==='function'&&prioritizeNewGear(dt)? deltaGearOf(dt): null, base=S.gear&&S.gear.sets[S.gear.def];
  const gBoost=k=> delta&&delta.size&&exUsesDelta(k,delta,g,base)? .35: 0;
  return Object.keys(EX).filter(k=>k!==exId&&!EX[k].warm&&!(skip&&skip.has(k))&&!lim.has(k)&&(!g||avail(k,g))&&grpOn(k)&&!(EX[k].nc&&!cur.nc)).map(k=>[k,cosSim(cur.m,EX[k].m)]).filter(x=>x[1]>.3).sort((a,b)=>(b[1]+focusBoost(b[0])+gBoost(b[0]))-(a[1]+focusBoost(a[0])+gBoost(a[0]))).slice(0,n||5); }
function diffTxt(fromId,toId){ const a=EX[fromId].m, b=EX[toId].m, more=[], less=[];
  for(const m of MKEYS){ const d=(b[m]||0)-(a[m]||0); if(d>=.5) more.push(mLow(m)); else if(d<=-.5) less.push(mLow(m)); }
  if(!more.length&&!less.length) return 'Works the same muscles';
  return cap1([less.length?`less ${listJoin(less)}`:'', more.length?`more ${listJoin(more)}`:''].filter(Boolean).join(', ')); }
function altList(fromId,btns,skip,g,d){ const dt=d||(typeof ui!=='undefined'&&ui.date)||todayISO(), a=alts(fromId,5,skip,g,dt); if(!a.length) return '<p class="note">Nothing else your equipment allows works these muscles.</p>';
  const delta=typeof deltaGearOf==='function'&&prioritizeNewGear(dt)? deltaGearOf(dt): null, base=S.gear&&S.gear.sets[S.gear.def];
  return `<ul class="alist">${a.map(([k,sim])=>{ const tn=swapTradeNote(fromId,k), tb=typeof treeBadge==='function'? treeBadge(k): '', gt=delta&&delta.size&&exUsesDelta(k,delta,g,base);
    return `<li><span class="athumb">${figSVG(k,1)}</span><div><b>${esc(EX[k].name)}</b>${gt?'<span class="gtag">Gym gear</span>':''}${tb?`<span class="tbadge">${esc(tb)}</span>`:''}<small>${Math.round(sim*100)}% match · ${esc(diffTxt(fromId,k))}</small>${tn?`<small class="tradenote">${esc(tn)}</small>`:''}</div><div class="ab"><button class="btn sm ghost" data-guide="${k}">How</button>${btns(k)}</div></li>`; }).join('')}</ul>`; }

/* ---------- starter plan builder ----------
   Picks a split from days a week, fills each workout slot with the best exercise your gear and limits allow,
   then adds exercises in priority order until the minutes run out. */
const SLOT={
  squat:['back_squat','goblet_squat','kb_goblet_squat','bulgarian_split_squat','split_squat','reverse_lunge','step_up','sumo_squat','wall_sit'],
  hinge:['bb_rdl','db_rdl','kb_swing','single_leg_rdl','kb_deadlift','leg_curl','hip_thrust','glute_bridge','single_leg_glute_bridge'],
  single:['bulgarian_split_squat','reverse_lunge','split_squat','step_up','single_leg_rdl','lateral_lunge','leg_extension'],
  glutes:['bb_hip_thrust','hip_thrust','glute_bridge','single_leg_glute_bridge','single_leg_rdl','band_lateral_walk'],
  calves:['seated_calf_raise','single_leg_calf_raise','standing_calf_raise'],
  hpush:['bb_bench_press','db_bench_press','db_floor_press','push_up','decline_push_up','db_fly','diamond_push_up'],
  hpull:['bb_row','one_arm_row','db_bent_row','cable_row','inverted_row','band_row','db_pullover','rear_delt_fly','prone_y_raise','superman'],
  vpull:['pull_up','lat_pulldown','chin_up','db_bent_row','one_arm_row','band_row','db_pullover','inverted_row','superman'],
  vpush:['bb_ohp','seated_ohp','standing_ohp','pike_push_up','band_press','decline_push_up','push_up'],
  lateral:['lateral_raise','upright_row'], rear:['rear_delt_fly','face_pull','band_pull_apart','prone_y_raise','superman'],
  biceps:['db_curl','hammer_curl','bb_curl','cable_curl','band_curl','chin_up'], triceps:['oh_tricep_ext','skull_crusher','triceps_pushdown','tricep_kickback','bench_dip','diamond_push_up','push_up'],
  core:['dead_bug','plank','lying_leg_raise','hanging_knee_raise','crunch','hollow_hold','mountain_climber'], core2:['plank','lying_leg_raise','dead_bug','crunch','bird_dog','hollow_hold']
};
const TPL={
  fullA:{name:'Full body A',warm:['arm_circles','bodyweight_squat'],slots:['squat','hpush','hpull','hinge','lateral','calves','core','biceps','triceps']},
  fullB:{name:'Full body B',warm:['leg_swings','arm_circles'],slots:['single','vpush','vpull','hinge','rear','calves','core2','triceps','biceps','glutes']},
  upA:{name:'Upper A',warm:['arm_circles'],slots:['hpush','hpull','vpush','lateral','biceps','triceps','rear','core']},
  upB:{name:'Upper B',warm:['arm_circles'],slots:['vpull','hpush','lateral','rear','triceps','biceps','vpush','core2']},
  loA:{name:'Lower A',warm:['leg_swings','bodyweight_squat'],slots:['squat','hinge','single','calves','core','glutes']},
  loB:{name:'Lower B',warm:['leg_swings','bodyweight_squat'],slots:['single','hinge','squat','calves','core2','glutes']},
  push:{name:'Push',warm:['arm_circles'],slots:['hpush','vpush','lateral','triceps','hpush','triceps','core']},
  pull:{name:'Pull',warm:['arm_circles'],slots:['vpull','hpull','rear','biceps','traps','biceps','core2']},
  legs:{name:'Legs',warm:['leg_swings','bodyweight_squat'],slots:['squat','hinge','single','glutes','calves','core']},
  chestd:{name:'Chest day',warm:['arm_circles'],slots:['hpush','hpush','hpush','triceps','core']},
  backd:{name:'Back day',warm:['arm_circles'],slots:['vpull','hpull','hpull','rear','traps','biceps']},
  shouldd:{name:'Shoulder day',warm:['arm_circles'],slots:['vpush','lateral','rear','traps','core2']},
  armsd:{name:'Arm day',warm:['arm_circles'],slots:['biceps','triceps','biceps','triceps','core']},
  sharms:{name:'Shoulders + arms',warm:['arm_circles'],slots:['vpush','lateral','biceps','triceps','rear','biceps','triceps']},
  legsd:{name:'Leg day',warm:['leg_swings','bodyweight_squat'],slots:['squat','hinge','single','glutes','calves','core']},
  dayA:{name:'Daily A',warm:['bodyweight_squat'],slots:['squat','hpush','hpull','core','lateral']},
  dayB:{name:'Daily B',warm:['leg_swings'],slots:['hinge','vpush','rear','biceps','calves']},
  dayC:{name:'Daily C',warm:['arm_circles'],slots:['single','hpush','hpull','triceps','core2','glutes']}
};
SLOT.traps=['db_shrug','upright_row'];
if(typeof SLOT_GYM!=='undefined') for(const [sk,arr] of Object.entries(SLOT_GYM)){ SLOT[sk]=SLOT[sk]||[]; for(const k of arr) if(EX[k]&&!SLOT[sk].includes(k)) SLOT[sk].push(k); }
if(typeof SLOT_SKILLS!=='undefined') for(const [sk,arr] of Object.entries(SLOT_SKILLS)){ SLOT[sk]=SLOT[sk]||[]; for(const k of arr) if(EX[k]&&!SLOT[sk].includes(k)) SLOT[sk].push(k); }
if(typeof SLOT_KB_BAND!=='undefined') for(const [sk,arr] of Object.entries(SLOT_KB_BAND)){ SLOT[sk]=SLOT[sk]||[]; for(const k of arr) if(EX[k]&&!SLOT[sk].includes(k)) SLOT[sk].push(k); }
if(typeof SLOT_CARDIO_REC!=='undefined') for(const [sk,arr] of Object.entries(SLOT_CARDIO_REC)){ SLOT[sk]=SLOT[sk]||[]; for(const k of arr) if(EX[k]&&!SLOT[sk].includes(k)) SLOT[sk].push(k); }
const SPLIT={2:[['fullA',0],['fullB',3]],3:[['fullA',0],['fullB',2],['fullA',4]],4:[['upA',0],['loA',1],['upB',3],['loB',4]],
  5:[['upA',0],['loA',1],['upB',3],['loB',4],['fullA',5]],6:[['upA',0],['loA',1],['upB',2],['loB',3],['upA',4],['loA',5]]};
const DAYMAP={1:[0],2:[0,3],3:[0,2,4],4:[0,1,3,4],5:[0,1,2,3,4],6:[0,1,2,3,4,5],7:[0,1,2,3,4,5,6]};
// which workout goes on which weekday for each way of splitting the week. Every split works for 1 to 7 days;
// STYLES[..].days lists the counts each split is built for, and the designer says so when you pick another
function splitFor(style,n){ n=Math.max(1,Math.min(7,n||3)); const D=DAYMAP[n], at=a=>a.map((tk,i)=>[tk,D[i]]);
  const pad=(a,extra)=>{ while(a.length<n) a.push(extra[(a.length)%extra.length]); return a.slice(0,n); };
  if(n===1) return [['fullA',0]];
  if(style==='full') return at(D.map((d,i)=>i%2?'fullB':'fullA'));
  if(style==='ul'){ const a=[]; for(let i=0;i<Math.floor(n/2);i++) a.push(i%2?'upB':'upA', i%2?'loB':'loA'); if(n%2) a.push('fullA'); return at(a); }
  if(style==='ppl'){ if(n===2) return at(['fullA','fullB']); const base={3:['push','pull','legs'],4:['push','pull','legs','fullA'],5:['push','pull','legs','upA','loA'],6:['push','pull','legs','push','pull','legs']}[n]||['push','pull','legs','push','pull','legs','fullA']; return at(base); }
  if(style==='bro'){ if(n<=3) return splitFor('ppl',n); const base=n===4? ['chestd','backd','legsd','sharms']: ['chestd','backd','legsd','shouldd','armsd']; return at(pad(base,['fullA','fullB'])); }
  if(style==='daily') return at(D.map((d,i)=>['dayA','dayB','dayC'][i%3]));
  if(SPLIT[n]) return SPLIT[n].map(x=>x.slice());
  return at(pad(SPLIT[6].map(x=>x[0]),['fullA'])); }
// put the workouts on the weekdays you picked, keeping their order
const placeDays=(seq,dayset)=> dayset&&dayset.length===seq.length? seq.map((x,i)=>[x[0],dayset[i]]): seq;
/* a rest day between hard sessions for the same muscles: muscles need about 48 hours to recover and grow, so two days
   in a row that train the same big muscles get a gentle note, with the nearest layout that spaces them out */
function dayLoad(P,i){ const lo=P.week[i], L=lo&&P.loadouts[lo]; const o={}; if(!L) return o; for(const it of L.items){ const ex=exOf(it); if(ex.warm) continue; for(const [k,w] of Object.entries(ex.m)) if(MAIN.includes(k)) o[k]=(o[k]||0)+w*it.sets; } return o; }
function backToBack(P){ const out=[];
  for(let i=0;i<7;i++){ const j=(i+1)%7; if(!P.week[i]||!P.week[j]) continue; const a=dayLoad(P,i), b=dayLoad(P,j), both=MAIN.filter(k=>(a[k]||0)>=2&&(b[k]||0)>=2);
    if(both.length>=3) out.push({i,j,ms:both}); }
  return out; }
function restCheck(P){ const pairs=backToBack(P); if(!pairs.length) return null;
  const days=[0,1,2,3,4,5,6].filter(i=>P.week[i]), n=days.length, seq=days.map(i=>P.week[i]); let best=null;
  const combos=(k,start,acc,out)=>{ if(acc.length===k){ out.push(acc.slice()); return; } for(let i=start;i<7;i++){ acc.push(i); combos(k,i+1,acc,out); acc.pop(); } return out; };
  for(const c of combos(n,0,[],[])){ const W=[null,null,null,null,null,null,null]; c.forEach((d,i)=>W[d]=seq[i]); const pen=backToBack({loadouts:P.loadouts,week:W}).length, keep=c.filter(d=>days.includes(d)).length;
    if(!best||pen<best.pen||(pen===best.pen&&keep>best.keep)) best={pen,keep,days:c}; }
  return {pairs, better: best&&best.pen<pairs.length? best.days: null}; }
function restNote(P,act,attrs){ const rc=restCheck(P); if(!rc) return '';
  const p=rc.pairs[0], dn=i=>DAYS[i];
  return `<div class="ins rest">${ico('moon')}<div><b>Try a rest day between ${esc(dn(p.i))} and ${esc(dn(p.j))}</b><span>Both days work ${esc(mList(p.ms.slice(0,3)))}. Muscles need about 48 hours to recover and grow between hard sessions, so the second day gets less out of each set.${rc.pairs.length>1?` ${rc.pairs.length-1} more pair${rc.pairs.length>2?'s':''} like this.`:''}</span></div>${rc.better&&act?`<button class="btn sm" data-act="${act}"${attrs||''} data-days="${rc.better.join(',')}">Use ${esc(rc.better.map(i=>DOW[i]).join(', '))}</button>`:''}</div>`; }
const GROUPS_PICK={chest:'Chest',back:'Back',shoulders:'Shoulders',arms:'Arms',legs:'Legs',glutes:'Glutes',core:'Core'};
const GROUP_SLOTS={chest:['hpush','hpush'],back:['hpull','rear','hpull'],shoulders:['vpush','lateral','rear'],arms:['biceps','triceps','biceps'],legs:['squat','hinge','single','calves'],glutes:['glutes','hinge'],core:['core','core2']};
function customTpl(groups){ const slots=[]; for(let i=0;i<4;i++) for(const g of groups){ const s2=GROUP_SLOTS[g]||[]; if(s2[i]) slots.push(s2[i]); }
  return {extra: groups.includes('core')? []: ['core'], name:groups.map(g=>GROUPS_PICK[g]).join(' + ').slice(0,24), warm: groups.some(g=>g==='legs'||g==='glutes')? ['leg_swings','bodyweight_squat']: ['arm_circles'], slots}; }
// bodyweight only: keep the benches, steps and bars the loadout has, drop every weight
const caliGear=g=>({id:'cali',name:'Bodyweight',has:Object.fromEntries(['chair','bench','step','pullup'].filter(k=>k==='chair'||g.has[k]).map(k=>[k,1])),db:[]});
/* ---------- the plan engine ----------
   Each workout gets a menu of exercises from its slots (anchors first, then accessories, then a few extras that let
   any split even out the whole body). Sets are then handed out one at a time, always to the set that adds the most
   value per minute. Value has diminishing returns for each muscle (the 5th set for a muscle is worth less than the 1st),
   so the time spreads evenly across the body for any number of days and minutes. Priorities count extra; the weekly
   ceiling (20, or 22 for a priority) and 10 sets per muscle per session are never crossed. */
const EXTRA={upA:['calves','core2'],upB:['calves','core'],loA:['lateral','biceps','triceps','rear'],loB:['lateral','triceps','biceps','rear'],
  push:['calves','core2','rear'],pull:['calves','core','lateral'],legs:['lateral','core2','biceps'],chestd:['core','calves'],backd:['core','calves'],
  shouldd:['calves','core'],armsd:['calves','core2'],sharms:['calves','core2'],legsd:['core2']};
const muscleValue=(k,x,F)=>{ const top=F.includes(k)?22:20; const wt=MAIN.includes(k)? (F.includes(k)?1.6:1): .12; return wt*8*(1-Math.exp(-Math.min(x,top)/4))-(x>top?(x-top):0); };
function allocate(P,mins,F,newer,R){ R=R||RX();
  const los=[...new Set(P.week.filter(x=>x&&P.loadouts[x]))], fq=lo=>Math.max(1,freqOf(P,lo)), v={};
  // the weekly ceiling comes from your recovery (sleep, food, age, experience); newer lifters also do at most 3 sets of one move
  const sess=(L,k)=>L.items.reduce((a,x)=>a+(exOf(x).m[k]||0)*x.sets,0), top=k=>F.includes(k)? R.topF: R.top;
  const fits=(L,it,n)=>Object.entries(exOf(it).m).every(([k,w])=>!MAIN.includes(k)||((v[k]||0)+w*n*fq(L.id)<=top(k)&&sess(L,k)+w*n<=R.sess));
  const add=(L,it,n)=>{ it.sets+=n; for(const [k,w] of Object.entries(exOf(it).m)) v[k]=(v[k]||0)+w*n*fq(L.id); };
  const cost=(it,n)=>itemMin(Object.assign({},it,{sets:n})), avg=()=>MAIN.reduce((a,k)=>a+(v[k]||0),0)/MAIN.length;
  // anchors first: the main lifts of each workout get 2 sets while time allows
  for(const lo of los){ const L=P.loadouts[lo]; for(const it of L.items.filter(x=>x._anchor)){ const a=mins<=20?1:2; if(minsOf(L.items)+cost(it,a)<=mins+1&&fits(L,it,a)) add(L,it,a); } }
  for(let g=0;g<500;g++){ let best=null;
    for(const lo of los){ const L=P.loadouts[lo], left=mins+1-minsOf(L.items);
      for(const it of L.items){ if(exOf(it).warm) continue; const n= it.sets===0? (mins<=20?1:2): 1, max= newer? 3: it._anchor? 5: 4; if(it.sets+n>max) continue;
        const dt=cost(it,n); if(dt>left||!fits(L,it,n)) continue;
        // even spread: a muscle already well ahead of the body's average gets a small penalty for more (priorities exempt)
        let gain=0; for(const [k,w] of Object.entries(exOf(it).m)){ const x=v[k]||0, d=w*n*fq(lo); gain+=muscleValue(k,x+d,F)-muscleValue(k,x,F);
          if(MAIN.includes(k)&&!F.includes(k)&&x>avg()*1.25+1) gain-=.12*d; }
        const sc=gain/dt; if(!best||sc>best.sc) best={L,it,n,sc}; } }
    if(!best||best.sc<=1e-4) break; add(best.L,best.it,best.n); }
  for(const lo of los){ const L=P.loadouts[lo]; L.items=L.items.filter(x=>x.sets>0||exOf(x).warm).sort((a,b)=>(a._o||0)-(b._o||0)); L.items.forEach(x=>{ delete x._o; delete x._anchor; }); } }
/* Leveling: after the sets are handed out, bring every main muscle up to the week's level. A muscle that is short gets
   a set from spare time in a workout, or from a move whose muscles all stay at or above the level without it; if no workout
   trains it at all, the right exercise is added to the day where it fits best. Workouts keep to their minutes, no muscle
   goes past its weekly ceiling or 10 sets in one session, and no move drops below 1 set.
   aim(k,v): the level for muscle k (the plan's own typical muscle when building; your targets when evening out a plan).
   cap(lo): the most minutes a workout may take. */
const MSLOT={chest:'hpush',lats:'vpull',upper_back:'hpull',side_delts:'lateral',rear_delts:'rear',biceps:'biceps',triceps:'triceps',abs:'core',quads:'squat',hamstrings:'hinge',glutes:'glutes',calves:'calves'};
const LEGM=['quads','hamstrings','glutes','calves'];
function levelWeek(P,o){ const los=[...new Set(P.week.filter(x=>x&&P.loadouts[x]))]; if(!los.length) return [];
  const F=o.F||[], newer=!!o.newer, g=o.g, lim=o.lim||new Set(), fq=lo=>Math.max(1,freqOf(P,lo)), log=[], tried=new Set(), R=o.R||RX();
  const top=k=> F.includes(k)? R.topF: R.top, maxSets=()=> newer? 3: 5;
  const sess=(L,k)=>L.items.reduce((a,x)=>a+(exOf(x).m[k]||0)*x.sets,0), cost=(it,n)=>itemMin(Object.assign({},it,{sets:n}));
  // how far the week is from even: the shortfall of each main muscle below its level, squared so the biggest gaps count most
  const J=v=>MAIN.reduce((a,k)=>{ const t=o.aim(k,v), s=Math.max(0,.92*t-(v[k]||0)), h=Math.max(0,(v[k]||0)-1.45*t); return a+s*s+.15*h*h; },0);
  const shift=(v,it,lo,d)=>{ const w=Object.assign({},v); for(const [k,x] of Object.entries(exOf(it).m)) w[k]=(w[k]||0)+x*d*fq(lo); return w; };
  for(let iter=0; iter<90; iter++){ const v=weekVol(P), j0=J(v); if(j0<.01) break;
    // a short muscle no move can give more to: add the right exercise to the day where it fits
    for(const m of MAIN){ if((v[m]||0)>=.92*o.aim(m,v)||tried.has(m)||!g) continue;
      const room=los.some(lo=>P.loadouts[lo].items.some(x=>!exOf(x).warm&&(exOf(x).m[m]||0)>=1&&x.sets<maxSets()&&(v[m]||0)+fq(lo)<=top(m)));
      if(room) continue; tried.add(m);
      const ids=(SLOT[MSLOT[m]]||[]).filter(k=>!lim.has(k)&&avail(k,g)&&(EX[k].m[m]||0)>=1);
      const day=los.map(lo=>{ const L=P.loadouts[lo], legs=L.items.some(x=>!exOf(x).warm&&LEGM.includes(topM(x.ex))), want= m==='abs'? 0: LEGM.includes(m)===legs? 10: 0;
        return {lo,sc:want+(o.cap(lo)-minsOf(L.items))}; }).sort((a,b)=>b.sc-a.sc)[0];
      const pick=day&&ids.find(k=>!P.loadouts[day.lo].items.some(x=>x.ex===k));
      if(pick){ const ex=EX[pick], it={id:newId(),ex:pick,sets:0,wt:ex.def.wt}; if(ex.type==='time') it.sec=ex.def.sec; else it.reps=ex.def.reps;
        const L=P.loadouts[day.lo], f=fitGear(it,g,lim,new Set(L.items.map(x=>x.ex)))||it; f.sets=0; L.items.push(f); log.push({t:'new',lo:day.lo,id:f.id,ex:f.ex,m}); } }
    // the single change that evens the week out most: more sets of one move, paid for by spare time or a set from another move
    let best=null;
    for(const lo of los){ const L=P.loadouts[lo], left=o.cap(lo)+1-minsOf(L.items);
      for(const it of L.items){ const ex=exOf(it); if(ex.warm) continue; const n=1; if(it.sets+n>maxSets()) continue;
        // the weekly ceiling holds for the muscles a move mainly trains; a helper muscle may run a little past it
        const over=(vv,dn)=>Object.entries(ex.m).some(([k,x])=>MAIN.includes(k)&&((vv[k]||0)+x*n*fq(lo)>(x>=1? top(k): LIM.max)||sess(L,k)-(dn? (exOf(dn).m[k]||0): 0)+x*n>LIM.sess));
        const dt=cost(it,n);
        if(dt<=left&&!over(v,null)){ const d=J(shift(v,it,lo,n))-j0; if(d<-.05&&(!best||d<best.d)) best={d,lo,it,n,don:null}; continue; }
        for(const dn of L.items){ if(dn===it||exOf(dn).warm||dn.sets<=1) continue; if(left+cost(dn,1)<dt) continue;
          const vb=shift(v,dn,lo,-1); if(over(vb,dn)) continue;
          const d=J(shift(vb,it,lo,n))-j0+.02; if(d<-.05&&(!best||d<best.d)) best={d,lo,it,n,don:dn}; } } }
    // nothing helps where things stand: give the shortest muscle a move on another day, then carry on
    if(!best&&g){ const m=MAIN.filter(k=>(v[k]||0)<.92*o.aim(k,v)&&!tried.has('x'+k)).sort((a,b)=>(v[a]||0)/o.aim(a,v)-(v[b]||0)/o.aim(b,v))[0];
      if(!m) break; tried.add('x'+m);
      const ids=(SLOT[MSLOT[m]]||[]).filter(k=>!lim.has(k)&&avail(k,g)&&(EX[k].m[m]||0)>=1);
      const day=los.filter(lo=>!P.loadouts[lo].items.some(x=>!exOf(x).warm&&(exOf(x).m[m]||0)>=1)).filter(lo=>!o.keepTheme||LEGM.includes(m)===P.loadouts[lo].items.some(x=>!exOf(x).warm&&LEGM.includes(topM(x.ex))))
        .map(lo=>({lo,sc:o.cap(lo)-minsOf(P.loadouts[lo].items)})).sort((a,b)=>b.sc-a.sc)[0];
      const pick=day&&ids.find(k=>!P.loadouts[day.lo].items.some(x=>x.ex===k));
      if(pick){ const ex=EX[pick], it={id:newId(),ex:pick,sets:0,wt:ex.def.wt}; if(ex.type==='time') it.sec=ex.def.sec; else it.reps=ex.def.reps;
        const L=P.loadouts[day.lo], f=fitGear(it,g,lim,new Set(L.items.map(x=>x.ex)))||it; f.sets=0; L.items.push(f); log.push({t:'new',lo:day.lo,id:f.id,ex:f.ex,m}); }
      continue; }
    if(!best) break;
    if(best.don){ best.don.sets--; log.push({t:'trim',lo:best.lo,id:best.don.id,ex:best.don.ex}); }
    best.it.sets+=best.n; log.push({t:'add',lo:best.lo,id:best.it.id,ex:best.it.ex,n:best.n}); }
  for(const lo of los){ const L=P.loadouts[lo]; L.items=L.items.filter(x=>x.sets>0||exOf(x).warm); }
  return log; }
const medianMain=(v,F)=>{ const a=MAIN.filter(m=>!(F||[]).includes(m)).map(m=>v[m]||0).filter(x=>x>=.75).sort((x,y)=>x-y); return a.length? (a[Math.floor((a.length-1)/2)]+a[Math.ceil((a.length-1)/2)])/2: 0; };
function buildPlan(prof,g,focus,opt){ opt=opt||{}; const style=opt.style||prof.split||'auto';
  const R=RX(prof), lim=limFor(prof), F=[...new Set((focus||[]).flatMap(f=>FOCUS[f]||[]).concat(R.F))];
  // the minutes left for lifting once the warm-up, cardio and cool-down have their share
  const LM=Math.max(10,(prof.mins||30)-blockMins(prof.mins||30,false,R));
  if(style==='cali') g=caliGear(g);
  let tpl=TPL, seq;
  if(style==='custom'){ tpl={}; seq=[]; for(const [d,gr] of Object.entries(opt.custom||{})){ if(!gr||!gr.length) continue; const k='c'+gr.slice().sort().join('-'); if(!tpl[k]) tpl[k]=customTpl(gr); seq.push([k,+d]); } if(!seq.length){ tpl=TPL; seq=SPLIT[3]; } }
  else seq=placeDays(splitFor(style,prof.days),opt.dayset);
  const los={}, week=[null,null,null,null,null,null,null], made={};
  const mk=(id,sets)=>{ const ex=EX[id], it={id:newId(),ex:id,sets,wt:ex.def.wt}; if(ex.type==='time') it.sec=ex.def.sec; else it.reps=ex.def.reps; return fitGear(Object.assign(it,{sets:Math.max(1,sets)}),g,new Set(),new Set())||it; };
  for(const [tk,day] of seq){
    if(!made[tk]){ const t=tpl[tk], items=[], used=new Set(); let o=0;
      // warm-ups aren't saved in the workout: each day builds its own from the muscles it trains (coach.js)
      const slots=t.slots.concat(EXTRA[tk]||t.extra||[]);
      for(const [i,sl] of slots.entries()){ const pick=(SLOT[sl]||[]).find(k=>!used.has(k)&&!lim.has(k)&&avail(k,g)); if(!pick) continue;
        const it=mk(pick,0); it.sets=0; it._o=o++; it._anchor= i<2; items.push(it); used.add(pick); }
      const id=newId(); los[id]={id,name:t.name,items}; made[tk]=id; }
    week[day]=made[tk]; }
  const P={loadouts:los,week};
  allocate(P,LM,F,prof.exp==='new',R);
  // then level it: every main muscle within reach of the plan's typical muscle (priorities a bit higher)
  const L0=medianMain(weekVol(P),F);
  if(L0>0) levelWeek(P,{F,newer:prof.exp==='new',g,lim,R,cap:()=>LM,aim:k=>L0*(F.includes(k)?1.3:1),keepTheme:['bro','custom'].includes(style)});
  return P;
}

/* ---------- planners: focus for a week, time for a day ---------- */
const FOCUS_OPTS={balanced:{n:'Balanced',m:[]},legs:{n:'Legs',m:FOCUS.legs},upper:{n:'Upper body',m:[...FOCUS.chest,...FOCUS.back,...FOCUS.shoulders,...FOCUS.arms]},
  arms:{n:'Arms',m:FOCUS.arms},chest:{n:'Chest',m:FOCUS.chest},back:{n:'Back',m:FOCUS.back},shoulders:{n:'Shoulders',m:FOCUS.shoulders},core:{n:'Abs',m:FOCUS.core}};
function wkPlanVol(ws){ const o={}; for(const d of wkDates(ws)) for(const it of itemsFor(d)) addVol(o,it,1); return o; }
function wkDoneVol(ws){ const o={}; for(const d of wkDates(ws)){ const p=S.progress[d]; if(!p) continue; if(!p.v) snapVol(d); const v=S.progress[d].v||{}; for(const m in v) o[m]=(o[m]||0)+v[m]; } return o; }
const curFocus=ws=> S.focus&&S.focus.ws===ws? S.focus.f: null;
const focusM=ws=>{ const f=curFocus(ws); return f? FOCUS_OPTS[f].m: []; };
function gapsOf(v){ return lagging(v).map(m=>({m,v:v[m]||0,zero:(v[m]||0)<.75})); }
// one line on how the week looks overall, framed by what it gives you
/* the week in one line. Spotter tracks 12 main muscle groups; each one's target is what your days and minutes can give
   every group evenly. "Short" means anything not on target, said in sets so it's concrete. */
const onT=(m,v)=>['on','above','too'].includes(tierOf(m,v[m]||0));
function shortOf(v){ return activeMain().filter(m=>!onT(m,v)).sort((a,b)=>(v[a]||0)/tgt(a)-(v[b]||0)/tgt(b)); }
function shortText(v){ const sh=shortOf(v); if(!sh.length) return ''; const gap=Math.max(...sh.map(m=>tgt(m)-(v[m]||0))), none=sh.filter(m=>(v[m]||0)<.75);
  const nm=cap1(sh.length>3? sh.slice(0,3).map(mLow).join(', ')+` and ${sh.length-3} more`: mList(sh)), be= sh.length===1? 'is': 'are';
  if(none.length===sh.length) return `${nm} ${sh.length===1?'gets':'get'} no sets yet.`;
  return `${nm} ${be} ${gap<=1.25? 'about a set': gap<=2.25? '1 to 2 sets': `up to ${Math.round(gap)} sets`} short of target.`; }
function weekSummary(v,days,mins){ const T=targets(), AM=activeMain(), totM=AM.length, on=AM.filter(m=>onT(m,v)).length, sh=shortOf(v);
  days=days||S.prof.days; mins=mins||S.prof.mins; const pri=(S.body.focus||[]).length;
  return {on, near:sh.length, short:sh, mid:T._mid, head: on===totM? `All ${totM} muscle groups on target`: `${on} of ${totM} muscle groups on target`,
    tline:`${days} ${days===1?'day':'days'} × ${mins} min gives each muscle group about ${fmt(T._mid)} hard sets a week${pri?', a little more for your priorities':''}. A hard set is one you finish with only a few good reps left. That\'s the target.`,
    stext:shortText(v), text: on===totM? 'Your time is spread evenly across your active training groups.': ''}; }
/* One picture of a calendar week, used everywhere so every screen says the same thing.
   plan: what the week's plan gives (the week template, before anything happens).
   live: how this week is actually going: days already past count what was logged (a missed day counts nothing, its
   work shows up on the day it moved to); today and the days ahead count what's planned for them, with any folded-in
   moves, equipment swaps and edits. reasons: why the two differ, in plain words. */
function weekPicture(ws){ const T=tplFor(ws), plan=tplVol(T), today=todayISO(), live={}, why={miss:[],part:[],gear:new Set(),light:0,edit:[]};
  const dflt=S.gear.sets[T.gear]||S.gear.sets[S.gear.def];
  for(const d of wkDates(ws)){ const r=planOf(d), p=S.progress[d], worked= p&&(logCount(p)>0||p.fin);
    if(d<today&&d>=S.since){ if(worked){ if(!p.v) snapVol(d); const v=S.progress[d].v||{}; for(const k in v) live[k]=(live[k]||0)+v[k];
        if(r.L&&!p.fin){ const pl=setsOf(itemsFor(d).filter(x=>!exOf(x).warm)), dn=doneSets(p); if(pl&&dn<pl*.75) why.part.push(d); } }
      else if(r.L) why.miss.push(d); continue; }
    if(d===today&&p&&p.fin){ if(!p.v) snapVol(d); const v=S.progress[d].v||{}; for(const k in v) live[k]=(live[k]||0)+v[k]; continue; }
    for(const it of itemsFor(d)) addVol(live,it,1);
    if(r.L){ const g=gearOf(d); if(g&&dflt&&g.id!==dflt.id&&itemsFor(d).some(x=>x.auto&&x.auto.why==='gear')) why.gear.add(g.name);
      if(r.light) why.light++;
      if(S.overrides[d]||(S.mods[d]&&!(S.fold&&S.fold[d]))||S.subs[d]) why.edit.push(d); } }
  const ps=weekSummary(plan), ls=weekSummary(live), differs= ps.on!==ls.on||ps.short.join()!==ls.short.join();
  const rs=[]; if(why.miss.length) rs.push(`${listJoin(why.miss.map(dayName))} ${why.miss.length===1?'was':'were'} missed`);
  if(why.part.length) rs.push(`${listJoin(why.part.map(dayName))} ${why.part.length===1?'was':'were'} cut short`);
  if(why.gear.size) rs.push(`some days use ${listJoin([...why.gear])} equipment`);
  if(why.light) rs.push(`${why.light===1?'one day is':'some days are'} a light day`);
  if(why.edit.length) rs.push(`${listJoin(why.edit.map(dayName))} ${why.edit.length===1?'was':'were'} changed`);
  const fold=Object.keys(S.fold||{}).find(d=>d>=today&&wkStart(d)===ws);
  return {ws,T,plan,live,ps,ls,differs,reasons:rs,fold}; }
// the same sentence on every screen: what the plan gives, how this week is going, and why they differ
function weekLine(W){ if(!W.differs) return W.ps.stext? `${W.ps.stext}`: W.ps.tline;
  const L=W.ls.short, gap=L.length? Math.max(...L.map(m=>tgt(m)-(W.live[m]||0))): 0, amt= gap<=1.25? 'about a set': gap<=2.25? '1 to 2 sets': `up to ${Math.round(gap)} sets`;
  const sh=L.length? `${L.length>3? L.slice(0,3).map(mLow).join(', ')+` and ${L.length-3} more`: mList(L)} ${L.length===1?'is':'are'} ${amt} short this week` : 'everything still reaches its target this week';
  const why=W.reasons.length? `${cap1(listJoin(W.reasons))}, so ${sh}.`: `${cap1(sh)}.`;
  const fx= W.fold? ` ${W.fold===todayISO()?"Today's":`${dayName(W.fold)}'s`} workout makes up part of it.`: '';
  return `${why}${fx}`; }
const wkMins=P=>P.week.reduce((a,x)=>a+(x&&P.loadouts[x]? minsOf(P.loadouts[x].items):0),0);
function gapNote(v,short){ const g=gapsOf(v); if(!g.length) return ''; const z=g.filter(x=>x.zero), lo=g.filter(x=>!x.zero);
  if(short){ const L=z.length? z: lo, nm=L.slice(0,2).map(x=>mName(x.m)), more=L.length-nm.length, names=more? nm.join(', ')+` and ${more} more`: listJoin(nm);
    return z.length? `${names}: no work this week`: `${names}: below target`; }
  return `${z.length?`<div class="ins warn">${ico('flame')}<div><b>${esc(listJoin(z.map(x=>mName(x.m))))}: no work this week</b><span>Nothing in the plan trains ${z.length>1?'these':'this'}${gapWhy(z.map(x=>x.m))}.</span></div><button class="btn sm" data-act="covm" data-m2="${z[0].m}">Add some</button></div>`:''}
    ${lo.length?`<div class="ins">${ico('spark')}<div><b>${esc(listJoin(lo.map(x=>mName(x.m))))}: below target</b><span>${esc(lo.map(x=>`${fmt(x.v)} of ${fmt(tgt(x.m))}`).join(', '))} sets this week.</span></div><button class="btn sm" data-act="covm" data-m2="${lo[0].m}">See options</button></div>`:''}`; }
// say when the gear is the reason a muscle can't be trained
function gapWhy(ms){ const g=gearOf(todayISO()), lim=limSet(); const can=ms.filter(m=>Object.keys(EX).some(k=>!EX[k].warm&&(EX[k].m[m]||0)>=1&&avail(k,g)&&!lim.has(k)));
  return can.length===ms.length? '': `, and ${esc(g.name)} has nothing for ${esc(listJoin(ms.filter(m=>!can.includes(m)).map(mLow)))} yet`; }

function focusPlan(f){
  const P=clone({loadouts:S.loadouts,week:S.week}), F=FOCUS_OPTS[f].m, before=weekVol(P), v=weekVol(P), ops=new Map(), used=[...new Set(P.week.filter(x=>x&&P.loadouts[x]))], mins0=wkMins(P);
  const items=()=>{ const r=[]; for(const lo of used){ const L=P.loadouts[lo]; for(const it of L.items) if(!exOf(it).warm) r.push([L,it]); } return r; };
  const bump=(L,it,d,why)=>{ const k=L.id+':'+it.id; let o=ops.get(k); if(!o){ o={lo:L.id,id:it.id,ex:it.ex,from:it.sets,why}; ops.set(k,o); }
    it.sets+=d; o.to=it.sets; o.why=why; const fq=freqOf(P,L.id); for(const [m,w] of Object.entries(exOf(it).m)) v[m]=(v[m]||0)+w*d*fq; if(o.to===o.from) ops.delete(k); };
  if(f==='balanced'){
    for(let n=0;n<14;n++){ const g=lagging(v); if(!g.length) break; const m=g[0];
      let best=null; for(const [L,it] of items()){ const w=exOf(it).m[m]||0; if(w<.5||it.sets>=5) continue; const sc=w*freqOf(P,L.id); if(!best||sc>best.sc) best={L,it,sc}; }
      if(!best) break; bump(best.L,best.it,1,`${mName(m)} ${vb(m,'was','were')} below target`); }
    for(const m of MAIN){ let g2=0; while((v[m]||0)>20&&!isFocus(m)&&g2++<6){ let best=null;
      for(const [L,it] of items()){ const w=exOf(it).m[m]||0; if(w<1||it.sets<=2) continue; if(!best||it.sets>best.it.sets) best={L,it}; }
      if(!best) break; bump(best.L,best.it,-1,`${mName(m)} had more than ${vb(m,'it','they')} could use`); } }
  } else {
    const tgt=m=>Math.max(16,Math.min(22,(before[m]||0)+4));
    for(let n=0;n<10;n++){ const need=F.filter(m=>(v[m]||0)<tgt(m)).sort((a,b)=>((v[a]||0)-tgt(a))-((v[b]||0)-tgt(b))); if(!need.length) break; const m=need[0];
      let best=null; for(const [L,it] of items()){ const ex=exOf(it); if((ex.m[m]||0)<1||it.sets>=5) continue; const sc=F.reduce((a,k)=>a+(ex.m[k]||0),0)*freqOf(P,L.id)-it.sets*.2; if(!best||sc>best.sc) best={L,it,sc}; }
      if(!best) break; bump(best.L,best.it,1,`${FOCUS_OPTS[f].n} focus: ${mLow(m)} works hardest here`); }
    let g3=0; while(wkMins(P)>mins0+3&&g3++<10){ let best=null;
      for(const [L,it] of items()){ const ex=exOf(it); if(it.sets<=2||Object.keys(ex.m).some(k=>F.includes(k)&&ex.m[k]>=.5)) continue; const fq=freqOf(P,L.id);
        const floor=Math.max(2,targets()._mid*.75);
        if(!Object.entries(ex.m).every(([k,w])=>!MAIN.includes(k)||(v[k]||0)-w*fq>=floor)) continue;
        const room=Math.min(...Object.entries(ex.m).filter(([k,w])=>MAIN.includes(k)&&w>=.5).map(([k])=>(v[k]||0)-floor));
        if(!best||room>best.room) best={L,it,room}; }
      if(!best) break; const top=Object.entries(exOf(best.it).m).sort((a,b)=>b[1]-a[1])[0][0];
      bump(best.L,best.it,-1,`Frees a few minutes; ${mLow(top)} ${vb(top,'keeps','keep')} plenty`); }
  }
  return {f,ops:[...ops.values()],before,after:v,mins0,mins1:wkMins(P)};
}
function applyFocusWeek(fp,ws){ const today=todayISO(); clearFocus(ws);
  for(const d of wkDates(ws)){ if(d<today) continue; const r=planOf(d); if(!r.L) continue; const m=S.mods[d]=S.mods[d]||{};
    for(const op of fp.ops) if(op.lo===r.lo){ const cur=m[op.id]; if(cur&&cur.skip) continue; m[op.id]=Object.assign({},cur||{},{sets:op.to}); }
    if(!Object.keys(m).length) delete S.mods[d]; }
  S.focus={ws,f:fp.f,ids:fp.ops.map(o=>o.id)}; }
function clearFocus(ws){ if(!S.focus||S.focus.ws!==ws) return; const today=todayISO();
  for(const d of wkDates(ws)){ if(d<today||!S.mods[d]) continue; for(const id of S.focus.ids||[]){ const md=S.mods[d][id]; if(md&&!md.skip){ delete md.sets; if(!Object.keys(md).length) delete S.mods[d][id]; } } if(!Object.keys(S.mods[d]).length) delete S.mods[d]; }
  S.focus=null; }
function applyFocusPlan(fp){ for(const op of fp.ops){ const L=S.loadouts[op.lo], it=L&&L.items.find(x=>x.id===op.id); if(it) it.sets=op.to; } }

/* fit a list of exercises to T minutes. wv: weekly sets per muscle (updated as sets move), fq: how many times a week this list runs.
   Over time: trim the least useful sets first (never below 2), then drop the least useful exercise.
   Under time: add sets where they help most, never pushing a muscle past 20 a week (22 for a priority) or 10 in one session. */
function fitItems(cur,T,wv,fq,F){
  const base={}, ops=new Map(); cur.forEach(x=>base[x.id]=x.sets);
  const live=()=>cur.filter(x=>!x.skip), mins=()=>minsOf(live());
  const pri=m=>F.includes(m)||isFocus(m);
  // what a set is worth: more for muscles with fewer sets (diminishing returns), more for priorities
  const val=it=>Object.entries(exOf(it).m).reduce((a,[m,w])=>a+(MAIN.includes(m)?w:w*.2)*(pri(m)?1.6:1)/(1+(wv[m]||0)/3)*((wv[m]||0)>20?.3:1),0);
  const sess=m=>live().reduce((a,x)=>a+(exOf(x).m[m]||0)*x.sets,0);
  const roomFor=it=>Object.entries(exOf(it).m).every(([m,w])=>!MAIN.includes(m)||((wv[m]||0)+w*fq<=(pri(m)?22:20)&&sess(m)+w<=10));
  const move=(it,d)=>{ for(const [m,w] of Object.entries(exOf(it).m)) wv[m]=(wv[m]||0)+w*d*fq; };
  const rec=(it,kind)=>{ ops.set(it.id,{id:it.id,ex:it.ex,from:base[it.id],to:it.skip?0:it.sets,kind}); };
  // an exercise is the only direct work for a muscle in this workout: keep it, even if at 1 set, so every muscle still gets hit
  const sole=it=>Object.entries(exOf(it).m).some(([m,w])=>MAIN.includes(m)&&w>=1&&!live().some(x=>x!==it&&!exOf(x).warm&&(exOf(x).m[m]||0)>=1));
  const m0=mins(); let g=0;
  if(m0>T+1){ while(mins()>T&&g++<80){ const work=live().filter(x=>!exOf(x).warm), low=a=>a.sort((p,q)=>val(p)-val(q))[0];
      let c=work.filter(x=>x.sets>2); if(c.length){ const it=low(c); it.sets--; move(it,-1); rec(it,'cut'); continue; }
      c=work.filter(x=>!sole(x)); if(c.length&&work.length>2){ const it=low(c); move(it,-it.sets); it.skip=1; rec(it,'skip'); continue; }
      c=work.filter(x=>x.sets>1); if(c.length){ const it=low(c); it.sets--; move(it,-1); rec(it,'cut'); continue; }
      if(work.length<=2) break; const it=low(work); move(it,-it.sets); it.skip=1; rec(it,'skip'); } }
  else if(m0<T-3){ while(mins()<T-2&&g++<40){ const c=live().filter(x=>!exOf(x).warm&&x.sets<5&&roomFor(x)); if(!c.length) break; const it=c.sort((a,b)=>val(b)-val(a))[0]; it.sets++; move(it,1); rec(it,'add'); } }
  const per= fq>1? 'a week': 'this week';
  const out=[...ops.values()].filter(o=>o.to!==o.from).map(o=>{ const ex=EX[o.ex], main=Object.entries(ex.m).filter(([m,w])=>MAIN.includes(m)&&w>=.5).map(([m])=>m);
    o.why= o.kind==='add'? `${cap1(mList(main))} ${F.some(m=>main.includes(m))?vb(main,'is your focus','are your focus'):vb(main,'gets the most from extra sets','get the most from extra sets')}; ${main.map(m=>`${mLow(m)} goes to ${fmt(wv[m]||0)}`).join(', ')} ${per}.`
      : o.kind==='skip'? `Least useful in the time. Other exercises here still work ${mList(main)}, now ${main.map(m=>fmt(wv[m]||0)).join(' and ')} ${per}.`
      : `Fewest lost: ${main.map(m=>`${mLow(m)} still at ${fmt(wv[m]||0)}`).join(', ')} sets ${per}.`; return o; });
  return {m0,m1:mins(),ops:out}; }
function timePlan(date,T){ const ws=wkStart(date), wv=wkPlanVol(ws), cur=itemsFor(date).map(x=>Object.assign({},x));
  const r=fitItems(cur,T,wv,1,focusM(ws)); return {T,m0:r.m0,m1:r.m1,ops:r.ops,after:wv,date}; }
// every workout in the plan fitted to T minutes
function weekTimePlan(T){ const P=clone({loadouts:S.loadouts,week:S.week}), wv=weekVol(P), F=(S.body.focus||[]).flatMap(f=>FOCUS[f]||[]), los=[...new Set(P.week.filter(x=>x&&P.loadouts[x]))], out=[];
  for(const lo of los){ const L=P.loadouts[lo], r=fitItems(L.items.map(x=>Object.assign({},x)),T,wv,freqOf(P,lo),F); r.ops.forEach(o=>o.lo=lo); out.push({lo,name:L.name,m0:r.m0,m1:r.m1,ops:r.ops}); }
  return {T,los:out,after:wv}; }
function applyWeekTime(wt){ for(const w of wt.los){ const L=S.loadouts[w.lo]; if(!L) continue;
    for(const o of w.ops){ const i=L.items.findIndex(x=>x.id===o.id); if(i<0) continue; if(o.to===0) L.items.splice(i,1); else L.items[i].sets=o.to; } }
  S.prof.mins=wt.T; }
// a list of suggested changes. With src, each line gets its own button so you can use just that one change.
function chgList(ops,withNums,outWord,src){ if(!ops.length) return '<p class="note">No changes needed.</p>';
  if(src) (ui.ops=ui.ops||{})[src]=ops;
  return `${src&&!/^wt/.test(src)?'<p class="note sm">Tap the round button on any line to use just that change.</p>':''}<ul class="chg">${ops.map((o,i)=>{ const ex=EX[o.ex], up=o.to>o.from, sym=PM(o.to===0?'x':up?1:-1);
    const lab= o.kind==='new'? `add, ${o.to} ${o.to===1?'set':'sets'}`: o.to===0? (outWord||'skip today'): `${o.from} → ${o.to} ${o.to===1?'set':'sets'}`;
    return `<li class="${o.to===0?'out':up?'up':'down'}">${src?`<button class="cs" data-act="op1" data-src="${src}" data-i="${i}" aria-label="Use just this change: ${esc(ex.name)} ${esc(lab)}">${sym}</button>`:`<span class="cs" aria-hidden="true">${sym}</span>`}<div><b>${esc(ex.name)}</b> <span class="ft">${esc(lab)}</span>${o.lo&&withNums&&S.loadouts[o.lo]?` <small class="lo">in ${esc(S.loadouts[o.lo].name)}</small>`:''}<small>${esc(o.why)}</small></div></li>`; }).join('')}</ul>`; }
// use one suggested change. Day changes go to that day only; everything else changes the plan.
function applyOp(op){
  if(op.date){ const m=S.mods[op.date]=S.mods[op.date]||{}; m[op.id]= op.to===0? {skip:1}: Object.assign({},m[op.id]&&!m[op.id].skip?m[op.id]:{},{sets:op.to}); return; }
  const L=S.loadouts[op.lo]; if(!L) return;
  if(op.kind==='new'){ if(!L.items.some(x=>x.ex===op.ex)){ const it=newItem(op.ex); it.sets=op.to; L.items.push(it); } return; }
  const i=L.items.findIndex(x=>x.id===op.id); if(i<0) return; if(op.to===0) L.items.splice(i,1); else L.items[i].sets=op.to; }
function afterLine(v){ const g=gapsOf(v), s=weekSummary(v);
  return `<div class="ins ${g.length?'':'good'}">${ico(g.length?'spark':'check')}<div><b>After this: ${esc(s.head.toLowerCase())}</b><span>${g.length? `${esc(listJoin(g.map(x=>mName(x.m))))} ${vb(g.map(x=>x.m),'stays','stay')} below target.`: esc(s.text)}</span></div></div>`; }
function timePreview(tp){ tp.ops.forEach(o=>o.date=tp.date); return `<div class="prev"><p class="pv">${tp.m0} min → about <b>${tp.m1} min</b></p>${chgList(tp.ops,false,null,'day')}${afterLine(tp.after)}
  ${tp.ops.length?`<button class="btn go" data-act="applyT">Use this for today</button>`:''}</div>`; }
function focusPreview(fp){ const nums=MAIN.filter(m=>Math.abs((fp.after[m]||0)-(fp.before[m]||0))>.2).map(m=>`<li><span>${esc(mName(m))}</span><b>${fmt(fp.before[m]||0)} → ${fmt(fp.after[m]||0)}</b></li>`).join('');
  const longer=fp.mins1-fp.mins0;
  return `<div class="prev"><p class="pv">Week: ${fp.mins0} min → about <b>${fp.mins1} min</b>${fp.f!=='balanced'&&longer>3?`. That's ${longer} min more, because the rest of your plan is already close to 10 sets per muscle, so cutting it would leave something short.`:''}</p>${chgList(fp.ops,true,null,'focus')}
    ${nums?`<ul class="nums">${nums}</ul>`:''}${afterLine(fp.after)}
    ${fp.ops.length?`<div class="lrow"><button class="btn mint" data-act="applyF" data-w="week">Just this week</button><button class="btn ghost" data-act="applyF" data-w="plan">Make it my plan</button></div>`:''}</div>`; }
function focusBlock(ws){ const cf=curFocus(ws), pick=ui.focusPick;
  return `<div class="chips" role="group" aria-label="Focus">${Object.entries(FOCUS_OPTS).map(([k,o])=>`<button class="chip" data-act="fpick" data-f="${k}" aria-pressed="${pick===k}">${o.n}${cf===k?' · on':''}</button>`).join('')}</div>
    ${cf?`<div class="inl"><span>This week's focus: <b>${FOCUS_OPTS[cf].n}</b></span><button class="btn sm ghost" data-act="unfocus">Back to normal</button></div>`:''}
    ${pick? focusPreview(focusPlan(pick)): '<p class="note">Pick one to see exactly what would change and why before anything is saved.</p>'}`; }

/* ---------- coverage: is everything getting hit? ---------- */
/* ---------- Plan tab ---------- */
// two letters for a workout badge: first letters of its words, skipping separators
const initials=n=>(n||'').split(/[\s·+]+/).filter(Boolean).map(w=>w[0].toUpperCase()).join('').slice(0,2);
const rxChips=it=>{ const ex=exOf(it), tm= it.sec>=120? `${Math.round(it.sec/60*10)/10} min`: `${it.sec}s${ex.uni?' ea':''}`; return `<span class="xc">${ex.type==='time'? (it.sets>1? `${it.sets} × ${tm}`: tm): `${it.sets} × ${it.reps}${ex.uni?' ea':''}`}</span>${it.wt!=='bw'&&it.wt!=null?`<span class="xc w">${wDisp(+it.wt)}${ex.eq==='pair'?' ea':''}</span>`:''}`; };
const exLine=it=>{ const g=exGroup(it.ex); return `<span class="gd g-${g}" title="${GRPN[g]}"></span><span class="xn2">${esc(exOf(it).name)}${g==='warm'?`<small>${({warm:'warm-up',cardio:'cardio',cool:'stretch'})[exOf(it).ph||'warm']}</small>`:''}</span><span class="xcs">${rxChips(it)}</span>`; };
const exList=items=>`<ol class="xlist">${items.map(it=>`<li>${exLine(it)}</li>`).join('')}</ol>`;
function loCard(L){
  const multi=Object.keys(S.weeks).length>1, days=Object.values(S.weeks).map(T=>{ const d=T.days.map((x,i)=>x===L.id?DOW[i]:null).filter(Boolean); return d.length? (multi?`${T.name}: ${d.join(', ')}`:d.join(' · ')): null; }).filter(Boolean), open=ui.openLo===L.id;
  const k=LOKIND(L.name);
  return `<article class="locard k-${k}${open?' open':''}"><button class="loh" data-act="lotoggle" data-lo="${L.id}" aria-expanded="${open}"><span class="kb">${esc(initials(L.name))}</span><span><b>${esc(L.name)}</b><span class="lom">${days.length? days.map(x=>`<span class="xc">${esc(x)}</span>`).join(''):'<span class="xc">Not in any week</span>'}<span class="xc">${plural(L.items.length,'exercise')}</span><span class="xc">${fullMins(L.items)} min</span></span></span><i class="chev" aria-hidden="true">›</i></button>
    ${open?`<ol class="xlist">${L.items.map(it=>`<li><button class="xrow" data-act="editex" data-lo="${L.id}" data-id="${it.id}">${exLine(it)}</button></li>`).join('')}</ol>
      <div class="lrow"><button class="btn sm mint" data-act="pick" data-lo="${L.id}">Add exercise</button><button class="btn sm ghost" data-act="rename" data-lo="${L.id}">Rename</button><button class="btn sm ghost" data-act="dup" data-lo="${L.id}">Duplicate</button><button class="btn sm ghost danger" data-act="del" data-lo="${L.id}">${ui.confirm==='del'+L.id?'Tap again to delete':'Delete'}</button></div>`:''}</article>`;
}
function openPattern(i,w){ const T=S.weeks[w]||S.weeks[S.wmain], cur=T.days[i];
  openSheet(`<div class="shh"><h2>${esc(DAYS[i])} in ${esc(T.name)}</h2><button class="btn ghost sm" data-act="close">Close</button></div>
    <div class="optl">${Object.values(S.loadouts).map(L=>`<button class="opt${cur===L.id?' on':''}" data-act="setpat" data-w="${T.id}" data-i="${i}" data-v="${L.id}"><span class="lk k-${LOKIND(L.name)}"></span><span class="rad" aria-hidden="true"></span><span><b>${esc(L.name)}</b></span></button>`).join('')}<button class="opt${!cur?' on':''}" data-act="setpat" data-w="${T.id}" data-i="${i}" data-v="rest"><span class="rad" aria-hidden="true"></span><span><b>Rest</b></span></button></div>`);
}
function findItem(lo,id){ const L=S.loadouts[lo]; if(!L) return [null,-1]; return [L,L.items.findIndex(x=>x.id===id)]; }
function wtOptions(it){ const ex=exOf(it), g=S.gear.sets[S.gear.def], own=ownW(it.ex,g), o=[];
  if(ex.eq==='bw'||(NEED[it.ex]||{}).bwOk||!own.length) o.push(['bw',ex.eq==='bw'?'Bodyweight':'No weight']);
  for(const w of own) o.push([String(w),wDisp(w)]);
  if(it.wt!=='bw'&&!o.some(x=>x[0]===it.wt)) o.push([it.wt,wDisp(+it.wt)+' (not in your usual equipment)']);
  return o; }
function openEditEx(lo,id){
  const [L,i]=findItem(lo,id); if(!L||i<0) return; const it=L.items[i], ex=exOf(it);
  const st=(f,lab,d)=>`<div class="f"><span>${lab}</span><span class="stepper"><button data-act="ed" data-lo="${lo}" data-id="${id}" data-f="${f}" data-d="${-d}" aria-label="Less">${PM(-1)}</button><output>${f==='sec'? tLen(it[f]): it[f]}</output><button data-act="ed" data-lo="${lo}" data-id="${id}" data-f="${f}" data-d="${d}" aria-label="More">${PM(1)}</button></span></div>`;
  openSheet(`<div class="shh"><h2>${esc(ex.name)}</h2><button class="btn ghost sm" data-act="close">Close</button></div>
    <p class="note">In ${esc(L.name)}. Changes save right away.</p>
    <div class="ed">${st('sets','Sets',1)}${ex.type==='time'? st('sec','Time',5): st('reps',ex.uni?'Reps each side':'Reps',1)}
      ${ex.eq==='bw'?'':`<div class="f"><span>Weight</span><select data-act="wt" data-lo="${lo}" data-id="${id}" aria-label="Weight">${wtOptions(it).map(([v,l])=>`<option value="${v}"${v===it.wt?' selected':''}>${esc(l)}</option>`).join('')}</select></div>`}</div>
    <div class="lrow"><button class="btn sm ghost" data-guide="${it.ex}">How to</button><button class="btn sm ghost" data-act="mv" data-lo="${lo}" data-id="${id}" data-d="-1">Move up</button><button class="btn sm ghost" data-act="mv" data-lo="${lo}" data-id="${id}" data-d="1">Move down</button><button class="btn sm ghost danger" data-act="rm" data-lo="${lo}" data-id="${id}">Remove</button></div>
    ${ex.warm?'':`${similarIn(L.items,it).map(([x])=>`<div class="mgbox"><p><b>${esc(exOf(x).name)}</b> is already in ${esc(L.name)} and works the same muscles. Remove ${esc(ex.name)} and move its sets there: ${esc(mergeTxt(x,mergeInto(it,x)))}</p><button class="btn sm mint" data-act="mergelo" data-lo="${lo}" data-src="${id}" data-dst="${x.id}">Move the sets</button></div>`).join('')}
    <h3 class="h3">Swap for something similar</h3>${altList(it.ex,k=>`<button class="btn sm mint" data-act="swapperm" data-lo="${lo}" data-id="${id}" data-ex="${k}">Use this</button>`,new Set(L.items.map(x=>x.ex)),S.gear.sets[S.gear.def])}`}`);
}

/* ---------- weeks: build a week once, reuse it, rotate it, and set any week of the year ---------- */
function nextWeekName(){ const used=new Set(Object.values(S.weeks).map(T=>T.name)); for(const L of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') if(!used.has('Week '+L)) return 'Week '+L; return 'Week '+(Object.keys(S.weeks).length+1); }
function newWeek(name,days,gear){ const id=newId(), n=Object.keys(S.weeks).length; S.weeks[id]={id,name:(name||nextWeekName()).slice(0,24),days:(days||S.week).slice(),gear:gear||null,c:WCOL[n%WCOL.length]}; return id; }
/* a variation week: the same workouts and muscles, with different exercises where your gear allows.
   The first main lift of each workout stays, so strength is easy to track; the rest rotate. Research finds moderate
   variation like this grows muscles at least as well and keeps training fresh (Kassiano et al. 2022, Baz-Valle et al. 2019). */
function bestAlt(it,used,g){ const ex=exOf(it); if(ex.warm) return null; const prim=Object.keys(ex.m).filter(k=>ex.m[k]>=1);
  const top=k=>Object.entries(EX[k].m).sort((a,b)=>b[1]-a[1])[0][0];
  const c=alts(it.ex,8,used,g).filter(([k])=>prim.includes(top(k))&&prim.every(m=>(EX[k].m[m]||0)>=.5)&&EX[k].type===ex.type); return c.length? c[0][0]: null; }
function makeVariation(w){ const src=S.weeks[w]||S.weeks[S.wmain], map={}, name=nextWeekName(), tag=name.replace('Week ','');
  for(const lo of new Set(src.days.filter(Boolean))){ const L=S.loadouts[lo]; if(!L) continue; const g=S.gear.sets[src.gear]||S.gear.sets[S.gear.def], used=new Set(L.items.map(x=>x.ex)); let kept=false;
    const items=L.items.map(it=>{ const copy=Object.assign({},it,{id:newId()}); if(exOf(it).warm) return copy; if(!kept){ kept=true; return copy; }
      const a=bestAlt(it,used,g); if(!a) return copy; used.add(a); return swapItem(copy,a); });
    const nl={id:newId(), name:`${L.name.replace(/ · \w+$/,'')} · ${tag}`.slice(0,24), items}; S.loadouts[nl.id]=nl; map[lo]=nl.id; }
  const id=newWeek(name,src.days.map(x=>x?map[x]:null),src.gear);
  return id; }
// how a calendar week is set: picked for that week, or from the rotation
const weekSource=ws=> S.weekSet[ws]&&S.weeks[S.weekSet[ws]]? 'set': S.rot.seq.filter(x=>S.weeks[x]).length>1? 'rotation': 'main';
