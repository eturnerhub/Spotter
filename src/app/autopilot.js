/* ---------- what you want more of, and what Spotter changes by itself ----------
   MUSCLE FOCUS  S.musclePriority says focus or maintain (nothing saved = auto) for the 4-week block it was picked in, two in
   focus at most; after that everything is back on auto by itself. autoTargets (auto.js) turns it into sets: about a third
   more for a focus, 30% fewer to maintain. When the week is already full the room comes from the smaller moves (priorityPlan.time
   'cap') or from a few more minutes ('add').
   AUTOPILOT     Nothing here is saved: it's read from what you logged, so it can't drift from it. Each new week can bring
   a harder version of a lift you've outgrown (autoUp) and a little more for a muscle that trailed (trailing).
   autopilotReceipt(week) lists it all; keepPreviousExercise(move) turns one down for good, no questions asked. */
const prioTime=()=> S.priorityPlan&&S.priorityPlan.time==='add'? 'add': 'cap';
const focusMs=ws=>[...MAIN,...Object.keys(MINOR)].filter(m=>prioOf(m,ws)==='focus');
const prioMs=ws=>[...MAIN,...Object.keys(MINOR)].filter(m=>prioOf(m,ws)!=='auto');
const prioEnds=()=> S.priorityPlan&&S.priorityPlan.blk? addD(S.priorityPlan.blk,27): '';
// false when it can't be: a third focus
function setPriority(m,v){ if(!PRIOS[v]||!(MAIN.includes(m)||(MINOR[m]&&v!=='maintain'))) return false; const ws=wkStart(todayISO());
  if(v==='focus'&&prioOf(m,ws)!=='focus'&&focusMs(ws).length>=PRIO_MAX) return false;
  // left over from an earlier block: start clean
  if(!prioOn(ws)) S.musclePriority={};
  if(v==='auto') delete S.musclePriority[m]; else S.musclePriority[m]=v;
  S.priorityPlan={blk:Object.keys(S.musclePriority).length? blockStart(waveOf(ws)): '', time:prioTime()}; GENV++; return true; }
function resetPriority(){ S.musclePriority={}; S.priorityPlan={blk:'',time:prioTime()}; GENV++; }
// minutes a session would need to keep everything and still bring the focus up
const prioMin=ws=>(autoTargets(ws||wkStart(todayISO()))._need)||0;

/* ----- outgrown a lift -----
   The heaviest weight you have for a move, every set at the top of its reps or past it (15 or more), nothing missed and not
   marked hard. More reps still work, but a harder version of the same lift gets more from the same weight. In Teen Mode it
   takes two sessions like that in a row; joint-friendly senior plans stay with the moves they know. Bodyweight skills climb
   their own ladder (treeEval, core.js). Decided by what was logged before the week starts, so a week never changes midway. */
const STEP_UP={goblet_squat:['kb_double_front_squat','bulgarian_split_squat','reverse_lunge'], kb_goblet_squat:['kb_double_front_squat','kb_rack_split_squat','bulgarian_split_squat'], heel_elev_squat:['bulgarian_split_squat','reverse_lunge'], sumo_squat:['bulgarian_split_squat','reverse_lunge'],
  split_squat:['bulgarian_split_squat'], reverse_lunge:['bulgarian_split_squat'], step_up:['bulgarian_split_squat'], kb_reverse_lunge:['kb_rack_split_squat','bulgarian_split_squat'],
  db_rdl:['single_leg_rdl'], kb_deadlift:['kb_rdl','kb_single_leg_rdl','single_leg_rdl'], kb_rdl:['kb_single_leg_rdl','single_leg_rdl'],
  standing_calf_raise:['single_leg_calf_raise'], seated_calf_raise:['single_leg_calf_raise'],
  db_curl:['incline_db_curl','concentration_curl'], hammer_curl:['incline_db_curl','concentration_curl'], lateral_raise:['db_leaning_lat_raise'], db_floor_press:['db_bench_press']};
// one session's sets of a move: all of them on the heaviest weight, clean, at or past n reps
const sesClean=(h,n)=> !!h&&!h.miss&&h.f!=='h'&&h.sets.length>=2&&h.sets.every(x=>(x.r||0)>=Math.max(n,x.pr||0)&&Math.abs((x.w||0)-h.sets[0].w)<.01);
function maxedOut(k,ws,g){ const ex=EX[k], ld=(NEED[k]||{}).load; if(!ex||ex.type!=='reps'||!ld||ex.pw||levelOn(k,g)) return null;
  const own=ownW(k,g), H=(exHist()[k]||[]).filter(h=>h.d<ws&&h.sets.some(x=>x.w>0)), h=H[0]; if(!own.length||!h||daysBetween(h.d,ws)>42) return null;
  const n=Math.max(15,repRange('anchor',k,0)[1]), top=h.sets[0].w; if(own.some(w=>w>top+.01)||!sesClean(h,teenOn()? 15: n)) return null;
  if(teenOn()&&!sesClean(H[1],15)) return null;
  return {w:top, r:Math.min(...h.sets.map(x=>x.r)), d:h.d, n:H.filter(x=>sesClean(x,n)).length}; }
function autoUp(k,d,g,ws){ if(!STEP_UP[k]||(S.autoKeep.ex||{})[k]||(seniorOn()&&!seniorCapable())) return null; ws=ws||wkStart(d);
  const m=maxedOut(k,ws,g); if(!m) return null; const lim=limSet(d);
  const to=STEP_UP[k].find(x=>{ if(!EX[x]||lim.has(x)||!avail(x,g)||avail(x,g)==='bw') return false;
    // tried and too much last time: stay with the one you had for a few weeks
    const h=lastExp(x,ws); return !(h&&(h.f==='h'||h.miss)&&daysBetween(h.d,ws)<=21); });
  return to? {from:k,to,did:`${wDisp(m.w)} × ${m.r}`,d:m.d}: null; }

/* ----- a muscle that trails -----
   Over the finished weeks of this block (or the last one, early in a new block): a muscle that got 60 to 90% of its sets
   while the rest of the body got theirs. Weeks with missed workouts don't count, since then everything is behind. */
function trailing(ws){ if(!AUTO()) return []; const W=waveOf(ws), b0=blockStart(W), now=wkStart(todayISO());
  const wks=(from,n)=>Array.from({length:n},(_,i)=>addD(from,i*7)).filter(w=>w<ws&&w>=wkStart(S.since)&&(w<now||(w===now&&weekDone(w)))&&weekFull(w));
  let use=wks(b0,W.wib); if(use.length<2&&W.wib<2) use=wks(addD(b0,-28),4); if(use.length<2) return [];
  const got={}, asked={}; for(const w of use){ const T=autoTargets(w,1), v=wkDoneVol(w); for(const m of MAIN) if(T[m]>0){ got[m]=(got[m]||0)+Math.min(v[m]||0,T[m]*1.3); asked[m]=(asked[m]||0)+T[m]; } }
  const f=Object.keys(asked).map(m=>({m,f:got[m]/asked[m]})), mid=f.map(x=>x.f).sort((a,b)=>a-b)[Math.floor(f.length/2)]||0;
  if(mid<.8) return [];
  return f.filter(x=>x.f>=.6&&x.f<.9&&x.f<mid-.08&&!(S.autoKeep.mus||{})[x.m]).sort((a,b)=>a.f-b.f).slice(0,3)
    .map(x=>({m:x.m, f:Math.round(x.f*100)/100, add:Math.round(Math.min(.2,Math.max(.08,.95-x.f))*100)/100, weeks:use.length})); }
// (counted from your training days, without building any past workouts: those would ask for their own targets, and so on back)
const weekFull=w=> wkDates(w).filter(hasWork).length>=.75*trainDows().length;
const weekDone=w=>{ const t=todayISO(); return !trainDows().some(i=>addD(w,i)>=t&&!hasWork(addD(w,i))); };

/* ----- the receipt -----
   What changed by itself for a week: next week by default once this one is underway. autoUpgrades holds new versions of a lift
   (kind 'move') and heavier weights ('weight'); autoRebalances the muscles that got a bit more, in sets a week. */
function autopilotReceipt(ws){ const now=wkStart(todayISO()); ws=ws||addD(now,7); const R={ws, autoUpgrades:[], autoRebalances:[]}; if(!AUTO()) return R; const seen=new Set();
  for(const d of wkDates(ws)){ if(hasWork(d)) continue; const L=planOf(d).L; if(!L||!L.auto||L.rec) continue; const g=gearOf(d);
    for(const u of ((L.A||{}).upd||[])) if(!seen.has(u.from)){ seen.add(u.from); R.autoUpgrades.push({kind:'move',d,from:u.from,to:u.to,fromName:EX[u.from].name,toName:EX[u.to].name,did:u.did,keep:u.from,
      why:`You did ${u.did} cleanly. ${EX[u.to].name} makes the same weight count for more.`}); }
    for(const it of L.items){ if(!it.pg||it.pg[0]!=='up'||seen.has(it.ex)) continue; seen.add(it.ex); const h=lastExp(it.ex,d), lv=it.lv!=null, w0=h? Math.max(...h.sets.map(x=>lv? x.lv||0: x.w||0)): 0; if(!(w0>0)) continue;
      const a=lv? `level ${w0}`: wDisp(w0), b=lv? `level ${it.lv}`: wDisp(+it.wt); if(a===b) continue;
      R.autoUpgrades.push({kind:'weight',d,ex:it.ex,from:a,to:b,fromName:a,toName:b,name:EX[it.ex].name,did:`${a} × ${Math.min(...h.sets.map(x=>x.r||0))}`,keep:null,why:`You hit every rep at ${a}.`}); } }
  const T=autoTargets(ws), P=autoTargets(ws,1); for(const m in (T._ab||{})) if(T[m]>P[m]) R.autoRebalances.push({muscle:m,name:mName(m),from:P[m],to:T[m],add:Math.round((T[m]-P[m])*2)/2,weeks:T._ab[m].weeks,keep:m,why:`Got about ${Math.round(T._ab[m].f*100)}% of its sets over the last ${plural(T._ab[m].weeks,'week')}.`});
  return R; }
// turn an automatic change down: the lift stays as it was, or the muscle keeps its usual sets. Undone the same way
function keepPreviousExercise(k,on){ const f=EX[k]? 'ex': 'mus'; if(on===false) delete S.autoKeep[f][k]; else S.autoKeep[f][k]=todayISO(); unlockUpcoming(); GENV++; }
// the choice a focus brings when the week is already full, and what's in focus right now
function prioTimeHTML(ws){ const T=autoTargets(ws), n=T._need||0, t=prioTime(), min=S.prof.mins||30; if(!n) return `<p class="note sm">It fits in your ${min} minutes.</p>`;
  return `<div class="ptime" role="group" aria-label="How to make room"><button data-act="priotime" data-v="cap" aria-pressed="${t==='cap'}"><b>Keep ${min} minutes</b><small>Smaller moves give up a few sets</small></button><button data-act="priotime" data-v="add" aria-pressed="${t==='add'}"><b>Add ${n} min</b><small>Everything stays</small></button></div>`; }
function prioLine(ws){ const f=focusMs(ws), k=prioMs(ws).filter(m=>prioOf(m,ws)==='maintain'); if(!f.length&&!k.length) return '';
  return `<div class="prl"><p>${f.length? `<b>In focus:</b> ${esc(mList(f))}. `: ''}${k.length? `<b>Maintaining:</b> ${esc(mList(k))}. `: ''}Until ${esc(nice(prioEnds(),{month:'short',day:'numeric'}))}.</p><button class="btn xs ghost" data-act="prioreset">Back to Auto</button></div>`; }
// one quiet card on the Train page: this week's changes and what's lined up, or nothing at all
function autopilotCard(){ if(!AUTO()) return ''; const now=wkStart(todayISO()), A=autopilotReceipt(now), B=autopilotReceipt(addD(now,7)), key=u=>(u.keep||u.ex)+u.kind+u.to, had=new Set(A.autoUpgrades.map(key)), hadM=new Set(A.autoRebalances.map(r=>r.muscle));
  const up=u=>`<li><span class="athumb sm">${figSVG(u.kind==='move'? u.to: u.ex,1)}</span><div><b>${esc(u.kind==='move'? u.toName: u.name)}</b><small>${u.kind==='move'? `Instead of ${esc(u.fromName)}. ${esc(u.why)}`: `${esc(u.from)} to ${esc(u.to)}. ${esc(u.why)}`}</small></div>${u.keep? `<button class="btn xs ghost" data-act="apkeep" data-v="${u.keep}">Keep old</button>`: ''}</li>`;
  const rb=r=>`<li><span class="apd g-${GRP(r.muscle)}" aria-hidden="true">${ico('up')}</span><div><b>${esc(r.name)}, ${fmt(r.add)} more ${r.add===1?'set':'sets'}</b><small>${esc(r.why)}</small></div><button class="btn xs ghost" data-act="apkeep" data-v="${r.muscle}">Leave as is</button></li>`;
  const sec=(h,R,f)=>{ const L=[...R.autoUpgrades.filter(f[0]).sort((a,b)=>(a.kind==='move'? 0: 1)-(b.kind==='move'? 0: 1)).slice(0,4).map(up),...R.autoRebalances.filter(f[1]).map(rb)]; return L.length? `<h4 class="msec">${h}</h4><ul class="mmoves apl">${L.join('')}</ul>`: ''; };
  const all=()=>true, body=sec('This week',A,[all,all])+sec('Lined up for next week',B,[u=>!had.has(key(u)),r=>!hadM.has(r.muscle)]);
  const kept=Object.keys(S.autoKeep.ex).length+Object.keys(S.autoKeep.mus).length;
  return body||kept? `<section class="card zone apcard">${ttl('spark','Moving up on its own','good','From what you logged. Nothing to tap.')}${body}${kept? `<button class="btn ghost sm" data-act="apreset">Let Spotter change ${plural(kept,'thing')} you kept</button>`: ''}</section>`: ''; }
