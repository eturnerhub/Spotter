/* ---------- what a change would do to your plan ----------
   previewPlanImpact(state, patch) answers "what happens if I change this?" before anything is saved. It never touches the
   state it's given: it builds the next 7 days with and without the change and compares them.
   patch, any mix of:  dow [0-6] or days, mins, split          the schedule
                       gear {id, add:[...], remove:[...], db:[...], one:[...]}   equipment in one place
                       pfocus, variety, sports, disc           what you train for
                       life, lifeT                             daily strain
                       limits                                  joints to look after
                       musclePriority {muscle:'focus'}, priorityTime 'cap'|'add'
   Returns {changed, minutesDelta:'+4 min/session', minutes:{before,after,delta}, swaps:[{from,to,reason,...}], added, dropped,
   gains:[...], tradeoffs:[...], undoSnapshot}. commitPlan(patch) saves the same change and hands back that undoSnapshot;
   revertPlan(undoSnapshot) puts everything back. */
const PLAN_KEYS=['prof','body','gear','gearDay','pref','light','dayx','gen','mode','appFocus','musclePriority','priorityPlan','autoKeep','loadoutInputModes','pendingNewGear'];
const PROF_PATCH=['mins','split','pfocus','variety','sports','disc','life','lifeT','limits'];
// run something as if st were your data, then put everything back however it ends
function withState(st,fn){ const keep=S; S=st; GENV++; try{ return fn(); } finally { S=keep; GENV++; } }
// a copy that's safe to build plans from: what a change can touch is copied through, the long history only at its top level
function planCopy(st){ const o=Object.assign({},st); for(const k of PLAN_KEYS) if(st[k]!==undefined) o[k]=clone(st[k]);
  o.progress={}; for(const d in st.progress) o.progress[d]=Object.assign({},st.progress[d]); return o; }
// apply a patch to a copy, cleaned the same way saved data is
function patchPlan(st,patch){ const o=planCopy(st), P=Object.assign({},patch), p=o.prof;
  for(const k of PROF_PATCH) if(P[k]!==undefined) p[k]=clone(P[k]); if(P.prof) Object.assign(p,clone(P.prof));
  if(Array.isArray(P.dow)) p.dow=P.dow.slice(); else if(P.days) p.dow=DAYMAP[Math.max(1,Math.min(7,Math.round(P.days)))].slice();
  if(P.gear){ const id=P.gear.id||o.gear.def, g=o.gear.sets[id]; if(g){ const T=v=>({dataset:{v}});
    for(const k of P.gear.add||[]) if(!hasEq(g,k)) slotEdit(g,'tog',T(k)); for(const k of P.gear.remove||[]) if(hasEq(g,k)) slotEdit(g,'tog',T(k));
    if(P.gear.db){ g.db=P.gear.db.slice().sort((a,b)=>a-b); g.has.db=1; } if(P.gear.one) g.one=P.gear.one.slice(); o.gear.sets[id]=cleanGearSet(id,g); } }
  // (your data is cleaned as a whole when it's saved; here only the parts that changed, with no history to read through)
  const c=sanitize({loadouts:{},prof:p,body:o.body,gear:o.gear,light:o.light,since:o.since}); o.prof=c.prof; o.gear=c.gear;
  if(P.musclePriority) withState(o,()=>{ if(P.resetPriority||!prioOn(wkStart(todayISO()))) resetPriority(); const E=Object.entries(P.musclePriority); for(const [m,v] of E.filter(x=>x[1]!=='focus').concat(E.filter(x=>x[1]==='focus'))) setPriority(m,v); });
  if(P.priorityTime) o.priorityPlan.time=P.priorityTime==='add'? 'add': 'cap';
  return o; }
// days to come are built fresh from the plan; anything you've already started stays as it is
const freshAhead=o=>{ const t=todayISO(); for(const d of Object.keys(o.gen||{})) if(d>=t&&!logCount((o.progress||{})[d]||{})) delete o.gen[d]; return o; };
// the next 7 days as they'd come out: each workout's moves and length, and sets a week by muscle
function planAhead(o){ return withState(o,()=>{ const t=todayISO(), days=[], vol={}; let mins=0;
  for(let i=hasWork(t)?1:0, n=0;n<7;i++,n++){ const d=addD(t,i), L=planOf(d).L; if(!L||L.rec) continue; const items=itemsFor(d), lift=items.filter(x=>partOf(exOf(x))==='main'&&!exOf(x).nc&&!x.primer); if(!items.length) continue;
    const m=minsOf(items); mins+=m; days.push({d,name:L.name,mins:m,lift:lift.map(x=>x.ex),sets:lift.reduce((a,x)=>a+x.sets,0)}); for(const x of lift) addVol(vol,x,1); }
  const ws=wkStart(t), T=AUTO()? autoTargets(ws): {}, g=gearOf(t); return {days,vol,mins:days.length? Math.round(mins/days.length): 0,cap:(o.prof.mins||30)+(T._addMin||0),lim:limSet(t),g,unl:unlocks(g),cardio:RX().cardio.wk,auto:AUTO()}; }); }
const gearPieces=(a,b)=>EQUIP.map(x=>x[0]).filter(k=>k!=='machines'&&hasEq(b,k)&&!hasEq(a,k));
const usesPiece=(ex,k)=>{ const n=NEED[ex]||{}, al=EQ_ALIAS.find(a=>a.includes(k))||[k]; return (n.need||[]).flat().concat(n.load||[]).some(q=>al.includes(q)||{bb:'barbell',ez:'ez_bar',kb:'kettlebell',stack:'cable'}[q]===k); };
// why one move replaced another, in a few words
function swapWhy(from,to,A,B,x){ const P=x.patch, low=pieceName;
  if(!avail(from,B.g)){ const k=x.lost.find(q=>usesPiece(from,q)); return k? `Needs the ${low(k)}`: x.dbCh? 'Needs a weight you don\'t have here': 'Needs gear you don\'t have here'; }
  { const k=x.got.find(q=>usesPiece(to,q)&&!avail(to,A.g)); if(k) return `Uses your ${low(k)}`; }
  if(B.lim.has(from)&&!A.lim.has(from)){ const l=x.lims.find(q=>LIMITS[q]); return l? `Easier on your ${LIMITS[l].n.toLowerCase()}`: 'Easier on your joints'; }
  if(x.focus.length&&x.focus.some(m=>(EX[to].m[m]||0)>(EX[from].m[m]||0))) return `More for your ${mLow(x.focus.find(m=>(EX[to].m[m]||0)>(EX[from].m[m]||0)))}`;
  if(P.musclePriority||P.priorityTime) return 'Makes room for your focus';
  if(P.sports||P.disc) return x.sport? `Helps with ${x.sport}`: 'Fits what you train for';
  if(P.life!=null||P.lifeT) return 'Fits the days you have';
  if(P.variety) return {explorer:'Something fresh',focused:'Sticks with what you know',balanced:'A steadier mix'}[x.st.prof.variety]||'A steadier mix';
  if(P.pfocus) return `Fits a ${PFOCUS[x.st.prof.pfocus].n.toLowerCase()} focus`;
  if(P.mins) return `Fits ${x.st.prof.mins} minutes`;
  if(P.dow||P.days||P.split) return 'Fits the new week';
  return x.got.length||x.dbCh? 'A better fit for your gear': 'Fits the new plan'; }
const previewPlanImpact=(state,patch)=> planDiff(state,patchPlan(state,patch||{}),patch||{});
// two states compared. patch says what changed between them, for the reasons
function planDiff(state,next,patch){ const st0=freshAhead(planCopy(state)), st1=freshAhead(planCopy(next)), A=planAhead(st0), B=planAhead(st1);
  const undoSnapshot=planSnap(state), nA=A.days.length, nB=B.days.length;
  // training days are the ones you've set: a missed workout made up on a rest day doesn't count as another
  const dA=A.auto? withState(st0,()=>trainDows().length): nA, dB=B.auto? withState(st1,()=>trainDows().length): nB;
  // minutes: the time you've set is what counts; how long the sessions really come out only when that moves by itself
  const capD=B.auto? B.cap-A.cap: 0, estD=B.mins-A.mins, delta=capD||(Math.abs(estD)>=4? estD: 0), after=capD||!delta? (B.auto? B.cap: B.mins): B.mins;
  const x={patch,st:st1,got:gearPieces(A.g,B.g),lost:gearPieces(B.g,A.g),dbCh:String(A.g.db)!==String(B.g.db)||String(A.g.one||'')!==String(B.g.one||''),
    lims:(st1.prof.limits||[]).filter(l=>!(state.prof.limits||[]).includes(l)), focus:withState(st1,()=>focusMs(wkStart(todayISO()))).filter(m=>!withState(st0,()=>focusMs(wkStart(todayISO()))).includes(m)),
    sport:Object.keys(st1.prof.sports||{}).filter(k=>!(state.prof.sports||{})[k]).map(k=>SPORT[k].n.toLowerCase())[0]||''};
  // on the same days, moves are matched up day by day (leaving out ones that only traded days); on different days, over the whole week
  const same=A.days.every((q,i)=>B.days[i]&&B.days[i].d===q.d), swaps=[], seen=new Set(), wA=new Set(A.days.flatMap(q=>q.lift)), wB=new Set(B.days.flatMap(q=>q.lift));
  const rows=same&&nA===nB? A.days.map((a,i)=>[a.lift,B.days[i].lift]): [[[...wA],[...wB]]];
  for(const [la,lb] of rows){
    const out=la.filter(k=>!lb.includes(k)), inn=lb.filter(k=>!la.includes(k));
    const pairs=out.flatMap(f=>inn.map(t=>[f,t,cosSim(EX[f].m,EX[t].m)])).filter(q=>q[2]>.3).sort((p,q)=>q[2]-p[2]), uf=new Set(), ut=new Set();
    for(const [f,t] of pairs){ if(uf.has(f)||ut.has(t)) continue; uf.add(f); ut.add(t); const key=f+'>'+t; if(seen.has(key)||(wB.has(f)&&wA.has(t))) continue; seen.add(key);
      swaps.push({from:EX[f].name,to:EX[t].name,reason:withState(st1,()=>swapWhy(f,t,A,B,x)),fromId:f,toId:t}); } }
  const added=[...wB].filter(k=>!wA.has(k)&&!swaps.some(q=>q.toId===k)), dropped=[...wA].filter(k=>!wB.has(k)&&!swaps.some(q=>q.fromId===k));
  // the plain pills: what you gain, what gives a little
  const gains=[], tradeoffs=[], S5=v=>Math.round(v);
  if(dB!==dA){ const n=Math.abs(dB-dA); (dB>dA? gains: tradeoffs).push(dB>dA? `${n} more training ${n===1?'day':'days'}`: `${n} fewer training ${n===1?'day':'days'}`); (dB>dA? tradeoffs: gains).push(dB>dA? `${n} fewer rest ${n===1?'day':'days'}`: `${n} more rest ${n===1?'day':'days'}`); }
  if(B.unl!==A.unl) (B.unl>A.unl? gains: tradeoffs).push(`${Math.abs(B.unl-A.unl)} ${B.unl>A.unl?'more':'fewer'} moves to pick from`);
  if(x.lims.length) gains.push(`Easier on your ${listJoin(x.lims.slice(0,2).map(l=>LIMITS[l].n.toLowerCase()))}`);
  const dv=MAIN.concat(Object.keys(MINOR)).map(m=>[m,S5((B.vol[m]||0)-(A.vol[m]||0))]).filter(([m,v])=>Math.abs(v)>=2&&(MAIN.includes(m)||x.focus.includes(m))).sort((a,b)=>(x.focus.includes(b[0])-x.focus.includes(a[0]))||Math.abs(b[1])-Math.abs(a[1]));
  for(const [m,v] of dv.filter(q=>q[1]>0).slice(0,2)) gains.push(`${v} more sets a week for ${mLow(m)}`); for(const [m,v] of dv.filter(q=>q[1]<0).slice(0,2)) tradeoffs.push(`${-v} fewer sets a week for ${mLow(m)}`);
  if(B.auto&&Math.abs(B.cardio-A.cardio)>=5) (B.cardio>A.cardio? gains: tradeoffs).push(`${Math.abs(Math.round(B.cardio-A.cardio))} min ${B.cardio>A.cardio?'more':'less'} cardio a week`);
  if(delta<0) gains.push(`${-delta} min shorter each time`); else if(delta>0) tradeoffs.push(`${delta} min longer each time`);
  return {changed:!!(delta||swaps.length||added.length||dropped.length||dA!==dB||gains.length||tradeoffs.length), minutesDelta: delta? `${delta>0?'+':'−'}${Math.abs(delta)} min/session`: `Stays at ${after} min`, minutes:{before:after-delta,after,delta}, days:{before:dA,after:dB},
    swaps, added:added.map(k=>EX[k].name), dropped:dropped.map(k=>EX[k].name), gains:gains.slice(0,4), tradeoffs:tradeoffs.slice(0,4), undoSnapshot}; }
// everything a plan change can touch, as plain data that can be kept and put back
const planSnap=st=>{ const o={}; for(const k of PLAN_KEYS) if(st[k]!==undefined) o[k]=clone(st[k]); return o; };
function commitPlan(patch){ const undo=planSnap(S), n=patchPlan(S,patch); for(const k of PLAN_KEYS) if(n[k]!==undefined) S[k]=n[k]; unlockUpcoming(); persist(); render(); return undo; }
function revertPlan(undo){ for(const k of PLAN_KEYS) if(undo&&undo[k]!==undefined) S[k]=clone(undo[k]); GENV++; persist(); render(); }
