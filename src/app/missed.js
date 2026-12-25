/* ---------- missed days ----------
   A planned workout that didn't happen is never just dropped. Its most important moves are folded into the next
   workout day, and if two or more were missed in a row that day becomes a catch-up day covering what fell furthest behind.
   The saved weeks and workouts never change: the moves are added to that one day (S.extra), and a few sets elsewhere
   are trimmed (S.mods) so the session stays close to its usual length.
   S.missed[date] = the day its work went to ('' when kept as planned). S.fold[day] = what was changed, so it can be undone. */
const AREA={quads:'legs',hamstrings:'legs',glutes:'legs',calves:'legs',lats:'back',upper_back:'back',chest:'chest',side_delts:'shoulders',rear_delts:'shoulders',biceps:'arms',triceps:'arms',abs:'core'};
const dayName=d=>nice(d,{weekday:'long'});
const hasWork=d=>{ const p=S.progress[d]; return !!(p&&(p.fin||logCount(p)>0||Object.values(p.d||{}).some(n=>n>0))); };
// planned workout days since the last one you trained (at most a week back) that have nothing logged and haven't been handled
function missedDays(today){ let last=null; for(let k=1;k<=21;k++){ const d=addD(today,-k); if(d<S.since) break; if(hasWork(d)){ last=d; break; } }
  const out=[]; for(let k=7;k>=1;k--){ const d=addD(today,-k); if(d<S.since||(last&&d<=last)) continue;
    if(d in S.missed) continue; if(planOf(d).L&&dayStatus(d)==='missed') out.push(d); }
  // with nothing logged in three weeks this is a break (or the app isn't being used to log), so nothing piles up;
  // and a catch-up never tries to cover more than the last three missed days
  return last? out.slice(-3): []; }
// where missed work goes: today if it's a workout day you haven't started, else the next workout day within 3 days
function foldTarget(today){ for(let k=0;k<=3;k++){ const d=addD(today,k); if(planOf(d).L&&!hasWork(d)) return d; } return null; }
const nonWarm=items=>items.filter(x=>!exOf(x).warm);

function planFold(T,misses){ const kind= misses.length>1? 'catch': 'fold', base=nonWarm(itemsFor(T)), all=itemsFor(T);
  const m0=minsOf(all), budget=Math.max(m0,S.prof.mins)+(kind==='fold'? 5: 6), cap= misses.length>=3? 2: 3;
  const bv=loVol(base), soon={}; for(let k=1;k<=2;k++) for(const it of itemsFor(addD(T,k))) addVol(soon,it,1);
  // what the missed days would have given each muscle, less what today and the next two days give it anyway
  const need={}, cands=[], seen=new Set();
  for(const m of misses) for(const it of nonWarm(itemsFor(m,true))){ addVol(need,it,1); if(!seen.has(it.ex)){ seen.add(it.ex); cands.push(Object.assign({},it,{from:m})); } }
  for(const k in need){ if(!MAIN.includes(k)) delete need[k]; else need[k]=Math.max(0,need[k]-.5*(bv[k]||0)-.5*(soon[k]||0)); }
  const gainOf=(ex,sets)=>{ let g=0; for(const k in ex.m) if(need[k]>0) g+=Math.min(need[k],ex.m[k]*sets); return g; };
  const adds=[], bumps=[], maxP= kind==='fold'? 3: 4; let mins=m0;
  while(adds.length+bumps.length<maxP){ let best=null;
    for(const c of cands){ if(c.used) continue; const ex=exOf(c), inBase=base.find(x=>x.ex===c.ex), sets= inBase? Math.min(c.sets,5-inBase.sets,2): Math.min(c.sets,cap);
      if(sets<1) continue; const g=gainOf(ex,sets); if(g<(adds.length+bumps.length>=2? 3: 1.5)) continue; const it=Object.assign({},c,{sets}), mn=itemMin(it), sc=g/Math.max(.5,mn);
      if(!best||sc>best.sc) best={c,it,sets,g,mn,sc,inBase}; }
    if(!best) break; best.c.used=true; for(const k in exOf(best.it).m) if(need[k]>0) need[k]=Math.max(0,need[k]-exOf(best.it).m[k]*best.sets);
    if(best.inBase) bumps.push({id:best.inBase.id, sets:best.inBase.sets+best.sets, add:best.sets, from:best.c.from}); else adds.push(best.it);
    mins+=best.mn; }
  // keep the day near its usual length: trim a set at a time from the moves whose muscles are best covered this week
  const wv=wkPlanVol(wkStart(T)), trims={}, bumped=new Set(bumps.map(b=>b.id)), ratio=it=>{ const m=topM(it.ex); return MAIN.includes(m)? (wv[m]||0)/tgt(m): 2; };
  const pool=base.filter(x=>!bumped.has(x.id)).sort((a,b)=>ratio(b)-ratio(a));
  let guard=0; while(mins>budget&&guard++<40){ const it=pool.find(x=>(trims[x.id]!=null? trims[x.id]: x.sets)>2); if(!it) break;
    const cur= trims[it.id]!=null? trims[it.id]: it.sets; trims[it.id]=cur-1; mins-=itemMin(Object.assign({},it,{sets:1})); pool.push(pool.splice(pool.indexOf(it),1)[0]); }
  if(kind==='catch'){ const left=()=>base.filter(x=>trims[x.id]!==0).length;
    for(const it of pool.slice()){ if(mins<=budget||left()<=3) break; const m=topM(it.ex); if(need[m]>0||ratio(it)<1) continue;
      mins-=itemMin(Object.assign({},it,{sets:trims[it.id]!=null? trims[it.id]: it.sets})); trims[it.id]=0; } }
  while(mins>budget+4&&adds.length>1){ const x=adds.pop(); mins-=itemMin(x); }
  const areas=[...new Set(adds.concat(bumps.map(b=>base.find(x=>x.id===b.id))).map(x=>AREA[topM(x.ex)]).filter(Boolean))];
  return {kind, from:misses.slice(), adds, bumps, trims, m0, areas}; }

function applyFold(T,P){ const rec={kind:P.kind, from:P.from, add:[], prev:{}, m0:P.m0, areas:P.areas};
  const ex0=S.extra[T]||[], room=Math.max(0,8-ex0.length), add=P.adds.slice(0,room).map(it=>{ const o=mkItem(it); o.id=newId(); rec.add.push({id:o.id,from:it.from}); return o; });
  if(add.length) S.extra[T]=ex0.concat(add);
  const mods=S.mods[T]=S.mods[T]||{}, setMod=(id,sets)=>{ if(!(id in rec.prev)) rec.prev[id]= mods[id]? clone(mods[id]): null; mods[id]=Object.assign({},mods[id]||{},{sets}); };
  for(const b of P.bumps){ setMod(b.id,b.sets); rec.add.push({id:b.id,from:b.from,bump:b.add}); }
  for(const id in P.trims){ if(P.trims[id]===0){ if(!(id in rec.prev)) rec.prev[id]= mods[id]? clone(mods[id]): null; mods[id]={skip:1}; } else setMod(id,P.trims[id]); }
  if(!Object.keys(mods).length) delete S.mods[T];
  rec.m1=minsOf(itemsFor(T)); S.fold[T]=rec; for(const m of P.from) S.missed[m]=T; }

// take a fold back out of its day (the missed days stay handled unless told otherwise)
function removeFold(T){ const rec=S.fold[T]; if(!rec) return; const ids=new Set(rec.add.filter(a=>!a.bump).map(a=>a.id));
  if(S.extra[T]){ S.extra[T]=S.extra[T].filter(x=>!ids.has(x.id)); if(!S.extra[T].length) delete S.extra[T]; }
  if(S.mods[T]){ for(const id in rec.prev){ if(rec.prev[id]) S.mods[T][id]=rec.prev[id]; else delete S.mods[T][id]; } if(!Object.keys(S.mods[T]).length) delete S.mods[T]; }
  delete S.fold[T]; }
function keepAsPlanned(T){ const rec=S.fold[T]; if(!rec) return; removeFold(T); for(const m of rec.from) S.missed[m]=''; }

// run on render: fold any new misses into the next workout day (cheap when nothing has changed)
let foldKey='';
// (Spotter's plan picks up missed work by itself, so this only runs for your own workouts)
function autoFold(){ if(!S||!S.prof.done||AUTO()) return; const today=todayISO(), key=today+'|'+Object.keys(S.progress).length+'|'+Object.keys(S.missed).length+'|'+Object.keys(S.fold).length;
  if(key===foldKey) return; foldKey=key;
  for(const T in S.fold){ const f=S.fold[T]; if(T<today||hasWork(T)) continue; if(f.from.length&&f.from.every(hasWork)){ removeFold(T); for(const m of f.from) delete S.missed[m]; persist(); } }
  let miss=missedDays(today); if(!miss.length) return;
  // a day that already took missed work and was missed itself passes that work on too
  for(const d of miss.slice()) if(S.fold[d]){ for(const m of S.fold[d].from) if(!miss.includes(m)) miss.push(m); }
  miss=[...new Set(miss)].sort(); const T=foldTarget(today); if(!T) return;
  const ownMiss=miss.slice();
  if(S.fold[T]){ for(const m of S.fold[T].from) if(!ownMiss.includes(m)) ownMiss.push(m); removeFold(T); }
  // the work of a day that was itself folded into already lives in its extras, so it isn't counted twice
  const src=ownMiss.filter(m=>!ownMiss.some(n=>n!==m&&S.missed[m]===n)).sort();
  const P=planFold(T,src); P.from=[...new Set(ownMiss)].sort(); applyFold(T,P); persist(); foldKey=''; }

/* ---------- a missed workout and the rest day after it ----------
   When the day after a missed workout is a rest day, the whole workout moves there, so nothing gets skipped and the
   rest of the week keeps its shape. Missed again, it moves on to the next rest day, up to three days from where it
   started. A day that already has a workout takes the missed work into itself instead (folded in above for your own
   workouts; Spotter's plan spreads it over the days left).
   Spotter's plan: S.dayx[day] = {type, mv: the day it came from}. Your own workouts: S.overrides[day] = {lo, mv}.
   Kept as a rest day: {type:'rest', mvno} or {lo:null, mvno}, and the missed work goes into the next workouts. */
const dxOf=d=>(AUTO()? S.dayx: S.overrides)[d]||null;
const mvOf=d=>{ const X=dxOf(d); return X&&X.mv||null; };
const mvNo=d=>{ const X=dxOf(d); return X&&X.mvno||null; };
/* a week's workouts, each counted once. A missed workout that moved whole to another day counts there, not on both days.
   planned: this week's workouts, wherever in the week they are now. One that moved into next week still counts here, and is
   done once it's made up there. done: how many of those are done (today's counts once it's finished).
   extra: workouts done on top of the plan: a day off you trained on, or last week's workout made up this week. */
const dayWorked=d=> d<todayISO()? hasWork(d): dayStatus(d)==='done';
function weekCount(ws){ const o={planned:0,done:0,extra:0}, end=addD(ws,6), inWk=x=>x>=ws&&x<=end;
  for(const d of wkDates(ws)){ const r=planOf(d), from=mvOf(d), to=S.missed[d], went=!hasWork(d)&&to&&to!==d&&mvOf(to)? to: null, w=dayWorked(d);
    if(!r.L||r.bonus){ if(w&&!(r.L&&r.L.rec)) o.extra++; continue; }
    if(went&&inWk(went)) continue;
    if(from&&!inWk(from)){ if(w) o.extra++; continue; }
    o.planned++; if(w||(went&&dayWorked(went))) o.done++; }
  return o; }
const weekCountTxt=c=> `${c.planned? `${c.done} of ${plural(c.planned,'workout')} done`: c.extra? '': 'No workouts'}${c.extra? `${c.planned?', plus ':''}${c.extra} extra`: ''}`;
// nothing points at this day any more (its moved workout was taken back out)
const unmove=d=>{ for(const k in S.missed) if(S.missed[k]===d) delete S.missed[k]; };
let moveKey='';
// a workout's main muscles: its type's, or (your own workouts) what its moves work most
const dayMs=L=> ATYPES[L.type]? new Set(ATYPES[L.type].ms): new Set((L.items||[]).filter(x=>EX[x.ex]&&!EX[x.ex].warm).flatMap(x=>Object.keys(EX[x.ex].m).filter(m=>EX[x.ex].m[m]>=1)));
function autoMove(){ if(!S||!S.prof.done) return; const today=todayISO(), A=AUTO(), X=dxOf(today);
  // checked again after any change (a new schedule can turn today into a rest day), and only then
  const key=today+'|'+A+'|'+(S.updatedAt||0)+'|'+JSON.stringify(X||0); if(key===moveKey) return; moveKey=key;
  // only a day with nothing on it: no workout, nothing logged, and nothing you chose for it yourself
  if(hasWork(today)||(S.bonus&&S.bonus[today])||(A? X&&X.type: X)||planOf(today).L) return;
  // back to the last day that had a workout. Rest days in between are fine; a day you trained, or kept as rest, ends it
  for(let k=1;k<=3;k++){ const d=addD(today,-k); if(d<S.since||hasWork(d)||mvNo(d)) return; const r=planOf(d); if(!r.L) continue;
    if(r.bonus||dayStatus(d)!=='missed') return;
    const from=mvOf(d)||d; if(daysBetween(from,today)>3) return;
    // tomorrow already trains most of the same main muscles: moving it here would mean two of the same back to back, so
    // the week spreads those sets instead
    { const T=planOf(addD(today,1)).L; if(T&&!T.bonus){ const a=dayMs(r.L), b=dayMs(T), both=[...a].filter(m=>b.has(m)).length;
        if(a.size&&b.size&&both>=Math.min(a.size,b.size)/2) return; } }
    if(A){ if(!ATYPES[r.L.type]) return; S.dayx[today]=Object.assign({},X||{},{type:r.L.type,mv:from}); unlockDay(today); }
    else { if(!r.lo) return; S.overrides[today]={lo:r.lo,mv:from};
      // that day had taken another missed day's moves: they go into this one now
      if(S.fold[d]){ const fr=S.fold[d].from; removeFold(d); for(const m of fr) if(m!==from) delete S.missed[m]; } }
    S.missed[from]=today; S.missed[d]=today; persist(); moveKey=''; return; } }
// keep the day a rest day after all: the missed work goes into the next workouts
function keepRest(d){ const from=mvOf(d); if(!from) return null; unmove(d);
  if(AUTO()){ const X=Object.assign({},S.dayx[d]); delete X.mv; X.type='rest'; X.mvno=from; S.dayx[d]=X; unlockDay(d); }
  else S.overrides[d]={lo:null,mvno:from};
  return from; }
// changed your mind: the missed workout comes back to this day
function undoRest(d){ const X=dxOf(d); if(!X||!X.mvno) return; if(AUTO()){ const Y=Object.assign({},X); delete Y.mvno; delete Y.type; if(Object.keys(Y).length) S.dayx[d]=Y; else delete S.dayx[d]; } else delete S.overrides[d]; moveKey=''; autoMove(); }

/* ---------- what you see ---------- */
const dayTitle=d=>{ const f=S.fold[d], L=planOf(d).L; return f&&f.kind==='catch'? 'Catch-up day': L? L.name: 'Rest'; };
const foldFrom=(d,id)=>{ const f=S.fold[d]; const a=f&&f.add.find(x=>x.id===id); return a? a.from: null; };
function foldRow(d){ const f=S.fold[d]; if(!f) return null; const items=itemsFor(d), today=d===todayISO(), when= today? 'Today': dayName(d);
  const names=f.add.map(a=>{ const it=items.find(x=>x.id===a.id); return it? (a.bump? `${a.bump===1?'an extra set':`${a.bump} extra sets`} of ${exOf(it).name}`: exOf(it).name): null; }).filter(Boolean);
  const trimmed=Object.keys(f.prev).some(id=>!f.add.some(a=>a.id===id)), dropped=Object.keys(f.prev).filter(id=>((S.mods[d]||{})[id]||{}).skip).length, ar=f.areas.slice(0,3), one=ar.length===1&&!/s$/.test(ar[0]), first=f.from[0], L=planOf(first).L;
  const h= f.kind==='catch'? `Catching up on ${listJoin(f.from.map(dayName))}`: `${dayName(first)}'s ${L?L.name:'workout'}, added to this one`;
  const what= !names.length? `${when} already covers what ${f.kind==='catch'?'those days':dayName(first)} would have trained, so nothing extra is needed.`
    : f.kind==='catch'? `${when} covers what you missed most${ar.length?`: your ${listJoin(ar)}`:''}. ${cap1(plural(names.length,'exercise'))} ${names.length===1?'is':'are'} added, marked in the list below.`
    : `${cap1(listJoin(names))} ${names.length===1?'is':'are'} added from ${dayName(first)}${ar.length?`, so your ${listJoin(ar)} still ${one?'gets':'get'} worked this week`:''}.`;
  const tl= names.length? (trimmed? ` ${dropped?'A few other sets were trimmed or skipped':'A few sets elsewhere were trimmed'} to keep it about ${minsOf(items)} min.`: ` About ${minsOf(items)} min in all.`): '';
  return {tag:'Missed workout', tone:'miss', h, t:what+tl, btn:`<div class="lrow"><button class="btn ghost" data-act="unfold" data-d2="${d}">Keep ${today?'today':dayName(d)} as planned</button></div>`}; }
// on the day that was missed: where its work went
function movedRow(d){ const to=S.missed[d]; if(!to) return null; const f=S.fold[to], L=planOf(to).L, whole=mvOf(to);
  if(whole) return {tag:'Missed workout', tone:'miss', h: hasWork(to)? `Made up on ${dayName(to)}`: `Moved to ${dayName(to)}`, t: hasWork(to)? 'The whole workout moved to the rest day after it.': `${dayName(to)} was a rest day, so the whole workout moved there.`,
    btn:`<div class="lrow"><button class="btn mint" data-date="${to}">See ${dayName(to)}</button></div>`};
  return {tag:'Missed workout', tone:'miss', h:`Moved to ${dayName(to)}`, t: f&&f.kind==='catch'? `${dayName(to)} is a catch-up day that covers this workout's main exercises.`: `This workout's main exercises were added to ${dayName(to)}'s ${L?L.name:'workout'}.`,
    btn:`<div class="lrow"><button class="btn mint" data-date="${to}">See ${dayName(to)}</button></div>`}; }
// where a moved workout came from, shown on the day it moved to (in the hero, so it's seen before anything else)
function movedHere(d){ const from=mvOf(d); if(!from||hasWork(d)||d<todayISO()) return '';
  return `<div class="hmv">${ico('fwd')}<span><b>Moved here from ${esc(dayName(from))}</b><small>You missed it, and ${d===todayISO()?'today':dayName(d)} was a rest day, so nothing gets skipped.</small></span><button class="btn xs ghost" data-act="mvrest" data-d2="${d}">Rest instead</button></div>`; }
// a rest day kept after a missed workout was moved to it: where the work goes, and a way to take the workout back
function restKept(d){ const from=mvNo(d); if(!from||d<todayISO()) return '';
  return `<div class="hmv">${ico('fwd')}<span><b>${esc(dayName(from))}'s workout goes into your next ones</b><small>${AUTO()? 'Its sets are spread over the workouts left, so the week still adds up.': 'Its main exercises are added to your next workout.'}</small></span><button class="btn xs ghost" data-act="mvback" data-d2="${d}">Do it today</button></div>`; }
// a heads-up on a rest day when missed work is waiting for the next workout
function foldAhead(d){ for(let k=1;k<=3;k++){ const t=addD(d,k), f=S.fold[t]; if(!f) continue;
    return {tag:'Coming up', tone:'miss', h: f.kind==='catch'? `${dayName(t)} is a catch-up day.`: `${dayName(f.from[0])}'s workout moves to ${dayName(t)}.`,
      t: f.kind==='catch'? `It covers the main exercises from ${listJoin(f.from.map(dayName))}.`: `Its main exercises are added to ${dayName(t)}'s session, so nothing gets skipped.`}; } return null; }
