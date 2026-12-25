/* ---------- editing the plan as a draft, with what it would do shown live ----------
   Weekly Schedule & Mode, Focus & Variety, Limits, Age & Adaptive Modes and the joints list change your plan while they're open,
   but nothing about the plan is saved until you leave them: EDIT keeps what it was, and saving writes that instead (saveable, core.js). A strip
   pinned above Done compares the plan you have with the plan you'd get (planDiff, impact.js). Undo puts it back in one tap;
   Done, or tapping outside, keeps it. Anything else that happens meanwhile (a logged set) is saved as usual. */
let EDIT=null;
const EDIT_KEYS=PLAN_KEYS.concat(['loadouts','weeks','rot','weekSet','weekGear','overrides','subs','mods','extra','order','missed','fold','sore','pref']);
const editPut=was=>{ for(const k of EDIT_KEYS) if(was[k]!==undefined) S[k]=clone(was[k]); else delete S[k]; BUILD=calcBuild(S.body,false); GENV++; };
// d: the draft is about that one day (Adjust today), and the strip compares just it
function editStart(d){ if(EDIT) return; const was={}; for(const k of EDIT_KEYS) if(S[k]!==undefined) was[k]=clone(S[k]);
  // which sheet it began on: the draft ends when that one goes, not one opened from it
  EDIT={was,d:d||null,html:'',level:$('#sheet').hidden? 0: RESHEET? sheetStack.length: sheetStack.length+1};
  // or which page: that draft ends when you leave the page, not when you go one deeper from it
  if(onPage()) EDIT.pg={at:ui.nav.length,v:ui.view,sub:ui.sub}; }
function editLeft(){ const P=EDIT&&EDIT.pg; if(!P) return; const q= ui.nav.length===P.at? {v:ui.view,sub:ui.sub}: ui.nav[P.at]; if(!q||q.v!==P.v||(q.sub||0)!==(P.sub||0)) editEnd(); }
const editBase=()=>Object.assign({},S,EDIT.was);
const editChanged=()=> !!EDIT&&EDIT_KEYS.some(k=>k!=='gen'&&JSON.stringify(EDIT.was[k])!==JSON.stringify(S[k]));
function editEnd(){ if(!EDIT) return; const E=EDIT, ch=editChanged(); EDIT=null; clearTimeout(E.t);
  if(!ch){ editPut(E.was); persist(); return; }
  if(!E.d) unlockUpcoming(); persist(); render(); toast(E.d? `${E.d===todayISO()?'Today':dayName(E.d)} is updated.`: 'Plan updated.',()=>{ editPut(E.was); persist(); render(); }); }
// leaving the app with a sheet still open keeps what's on it: the phone may not bring this page back
function editPark(){ if(!EDIT) return; if(!EDIT.d) unlockUpcoming(); const E=EDIT; EDIT=null; try{ saveLocal(); }finally{ EDIT=E; } }
document.addEventListener('visibilitychange',()=>{ if(document.hidden) editPark(); }); addEventListener('pagehide',editPark);
function editUndo(){ if(!EDIT) return; editPut(EDIT.was); EDIT.html=''; weekRedraw(); if(SHFN&&!EDIT.pg) reSheet(SHFN); impactSoon(0); }
// what differs between two states, as previewPlanImpact's patch would say it, so the reasons read the same
function patchBetween(a,b){ const P={}, J=JSON.stringify; for(const k of PROF_PATCH.concat('dow')) if(J(a.prof[k])!==J(b.prof[k])) P[k]=b.prof[k]; if(J(a.gear)!==J(b.gear)) P.gear={}; if(J(a.musclePriority)!==J(b.musclePriority)) P.musclePriority=b.musclePriority; return P; }
const impIdle=()=> EDIT&&EDIT.d? `<p class="imi">${esc(dayShape(S,EDIT.d).txt)}</p>`: '<p class="imi">Change something to see what it does to your plan.</p>';
const impactBar=()=>{ impactSoon(0); return `<div class="impact"><div class="imp" role="status" aria-live="polite">${EDIT&&EDIT.html||impIdle()}</div><button class="btn mint" data-act="${onPage()?'pgback':'close'}">Done</button></div>`; };
function impactSoon(ms){ if(!EDIT) return; clearTimeout(EDIT.t); EDIT.t=setTimeout(()=>{ const el=$('#sheet .imp')||$('#main .imp'); if(!EDIT||!el) return; const b=editBase(), h=!editChanged()? impIdle(): EDIT.d? dayImpact(b,EDIT.d): impactHTML(planDiff(b,S,patchBetween(b,S)),1); EDIT.html=h; morphHTML(el,h); },ms||0); }
// one day, as it comes out in a given state
function dayShape(st,d){ return withState(st===S? S: planCopy(st),()=>{ const L=planOf(d).L, items=L? itemsFor(d): [], lift=items.filter(x=>!exOf(x).warm); return {name:L? dayTitle(d): 'Rest', min:items.length? minsOf(items): 0, sets:setsOf(lift), ex:lift.map(x=>x.ex), txt:L? `${dayTitle(d)}: ${plural(lift.length||items.length,'exercise')}, about ${minsOf(items)} min.`: 'Rest day.'}; }); }
const ipair=(a,b,u)=>`<span class="ipair"><s>${a}</s>${ico('fwd')}<b>${b}</b>${u?' '+u:''}</span>`;
function dayImpact(base,d){ const A=dayShape(base,d), B=dayShape(S,d), P=[]; if(A.name!==B.name) P.push(ipair(esc(A.name),esc(B.name),'')); if(B.name!=='Rest'&&A.name!=='Rest'){ if(A.min!==B.min) P.push(ipair(A.min,B.min,'min')); if(A.sets!==B.sets) P.push(ipair(A.sets,B.sets,'sets')); }
  const out=A.ex.filter(k=>!B.ex.includes(k)), inn=B.ex.filter(k=>!A.ex.includes(k)), pr=out.flatMap(f=>inn.map(t=>[f,t,cosSim(EX[f].m,EX[t].m)])).sort((x,y)=>y[2]-x[2])[0], n=Math.min(out.length,inn.length);
  return `<div class="ihd"><b>${d===todayISO()?'Today':esc(dayName(d))}</b>${P.join('')||`<span class="ipair">${n? 'Same length': 'Same workout'}</span>`}<button class="btn xs ghost" data-act="editundo">Undo</button></div>${pr&&A.name!=='Rest'&&B.name!=='Rest'? `<p class="isw"><s>${esc(EX[pr[0]].name)}</s>${ico('fwd')}<b>${esc(EX[pr[1]].name)}</b>${n>1? `<small>and ${plural(n-1,'more swap')}</small>`: ''}</p>`: ''}`; }
// before and after as small pairs, up to two gains and two trade-offs, and one swap by name
function impactHTML(D,undo){ const B=[];
  if(D.days.before!==D.days.after) B.push(ipair(D.days.before,D.days.after,'days')); B.push(D.minutes.delta? ipair(D.minutes.before,D.minutes.after,'min'): `<span class="ipair">${esc(D.minutesDelta)}</span>`);
  const dup=t=>/training day|rest day|min (longer|shorter) each/.test(t), up=D.gains.filter(t=>!dup(t)).slice(0,2), dn=D.tradeoffs.filter(t=>!dup(t)).slice(0,2), sw=D.swaps[0];
  return `<div class="ihd"><b>Plan impact</b>${B.join('')}${undo?`<button class="btn xs ghost" data-act="editundo">Undo</button>`:''}</div>
    ${up.length||dn.length? `<ul class="ipl">${up.map(t=>`<li class="ipu">${ico('up')}<span>${esc(t)}</span></li>`).join('')}${dn.map(t=>`<li class="ipd">${ico('down')}<span>${esc(t)}</span></li>`).join('')}</ul>`: ''}
    ${sw? `<p class="isw"><s>${esc(sw.from)}</s>${ico('fwd')}<b>${esc(sw.to)}</b><small>${D.swaps.length>1? `and ${plural(D.swaps.length-1,'more swap')}`: esc(sw.reason)}</small></p>`: ''}${!D.changed? '<p class="imi">Same workouts as before.</p>': ''}`; }
