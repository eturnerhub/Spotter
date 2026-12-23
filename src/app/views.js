/* ---------- Exercises: the catalogue ---------- */
const GROUPS=[['chest','Chest',['chest']],['back','Back',['lats','upper_back','traps','lower_back']],['shoulders','Shoulders',['front_delts','side_delts','rear_delts']],
  ['arms','Arms',['biceps','triceps','forearms']],['legs','Legs',['quads','hamstrings','glutes','adductors','calves']],['core','Core',['abs','obliques']],['warm','Warm-ups',[]],['cardio','Cardio',[]],['cool','Stretches',[]]];
const mainM=id=>Object.entries(EX[id].m).sort((a,b)=>b[1]-a[1])[0]?.[0];
const groupOf=id=> EX[id].warm? (EX[id].ph==='cardio'? 'cardio': EX[id].ph==='cool'? 'cool': 'warm'): (GROUPS.find(g=>g[2].includes(mainM(id)))||GROUPS[0])[0];
function worksTxt(ex){ const pr=Object.keys(ex.m).filter(k=>ex.m[k]>=1).map(k=>MUSCLES[k].name), se=Object.keys(ex.m).filter(k=>ex.m[k]<1&&ex.m[k]>=.5).map(k=>MUSCLES[k].name);
  return pr.length? pr.join(', ')+(se.length?' · helps '+se.join(', ').toLowerCase():''): ex.wk? (ex.ph==='cool'?'Stretches ':'')+ex.wk.join(', ').replace(/^./,c=>ex.ph==='cool'?c.toLowerCase():c): 'Warm-up'; }
/* the library is sorted by muscle. Each muscle takes the colour of its family (push, pull, legs, core), stronger the
   more it drives that family's movements; each move sits under the muscle it works most, with the
   muscles that help listed beside it */
const LFAM=[['push','Push'],['pull','Pull'],['legs','Legs'],['core','Core'],['warm','Warm-ups'],['cardio','Cardio'],['cool','Stretches']];
// how much each muscle drives its family's movements: the prime movers (and the biggest muscles) count most
const MCOL={chest:1,triceps:.8,front_delts:.7,side_delts:.45, lats:1,upper_back:.9,biceps:.65,rear_delts:.55,traps:.45,forearms:.35,
  quads:1,glutes:1,hamstrings:.85,adductors:.5,calves:.45, abs:1,obliques:.7,lower_back:.6};
const mcol=m=>MCOL[m]||.5;
const libFam=id=> EX[id].warm? groupOf(id): GRP(mainM(id));
const mStyle=m=>{ const i=mcol(m); return `--fc:var(--g-${GRP(m)});--mb:${Math.round(22+i*48)}%;--mh:${Math.round(6+i*22)}%;--mt:${Math.round(40+i*60)}%`; };
function libMatch(id,q){ if(!q) return true; const ex=EX[id]; q=q.trim().toLowerCase();
  return ex.name.toLowerCase().includes(q)||Object.keys(ex.m).some(k=>MUSCLES[k].name.toLowerCase().includes(q))||LFAM.find(g=>g[0]===libFam(id))[1].toLowerCase().includes(q); }
function exRow(id,g,lim){ const ex=EX[id], ok=avail(id,g), lm=lim.has(id), main=mainM(id), help=Object.entries(ex.m).filter(([k,w])=>k!==main&&w>=.5).sort((a,b)=>b[1]-a[1]).map(x=>x[0]);
  const tb=typeof treeBadge==='function'? treeBadge(id): '';
  return `<button class="excard" data-guide="${id}"><span class="athumb">${figSVG(id,1)}</span><span class="exi"><b>${esc(ex.name)}</b>
    ${tb?`<span class="tbadge">${esc(tb)}</span>`:''}
    ${help.length?`<span class="helps">${help.map(k=>`<i style="${mStyle(k)}">${esc(MUSCLES[k].name)}</i>`).join('')}</span>`:ex.warm&&ex.wk?`<small>${esc(ex.wk.join(', '))}</small>`:''}
    <small class="eq">${esc(gearText(id))}${gearOpt(id)?', weights optional':''}</small>${!ok?`<em>Not with ${esc(g.name)}</em>`:lm?'<em>Not in your plan for now</em>':''}</span></button>`; }
function libResults(){ const g=gearOf(todayISO()), lim=limSet(), preg=pregOn(S.prof), ids=Object.keys(EX).filter(id=>libMatch(id,ui.libQ)&&(!ui.libG||libFam(id)===ui.libG)&&(ui.libAll||avail(id,g))&&!(preg&&(HEATX.includes(id)||COLDX.includes(id))));
  if(!ids.length) return `<p class="empty">No exercises match${ui.libAll?'':` with ${esc(g.name)}`}.${ui.libAll?'':' <button class="btn sm ghost" data-act="liball">Show everything</button>'}</p>`;
  return LFAM.map(([f,n])=>{ const list=ids.filter(id=>libFam(id)===f); if(!list.length) return '';
    if(['warm','cardio','cool'].includes(f)) return `<section class="lfam f-${f}"><h2>${n}<small>${list.length}</small></h2><div class="lmus lph"><div class="lgrid">${list.map(id=>exRow(id,g,lim)).join('')}</div></div></section>`;
    const ms=MKEYS.filter(m=>GRP(m)===f).sort((a,b)=>mcol(b)-mcol(a));
    return `<section class="lfam f-${f}"><h2>${n}<small>${list.length}</small></h2>${ms.map(m=>{ const L=list.filter(id=>mainM(id)===m); if(!L.length) return '';
      return `<section class="lmus" style="${mStyle(m)}"><h3><i></i>${esc(MUSCLES[m].name)}<small>${L.length}</small></h3><p class="mfn">${esc(MUSCLES[m].fn)}</p><div class="lgrid">${L.map(id=>exRow(id,g,lim)).join('')}</div></section>`; }).join('')}</section>`; }).join(''); }
function viewExercises(){ const g=gearOf(todayISO());
  return `<header class="phd mast m-lib">${pageHead('list','Library','Exercises','gold')}<p class="meta">${Object.keys(EX).length} moves, sorted by the muscle each one works most. Tap any one to see how it's done.</p></header>
    <div class="libbar"><input class="search" id="lq" type="search" placeholder="Search by name or muscle" aria-label="Search exercises" value="${esc(ui.libQ)}"></div>
    <div class="chips" role="group" aria-label="Show"><button class="chip" data-act="libg" data-g="" aria-pressed="${!ui.libG}">All</button>${LFAM.map(([k,n])=>`<button class="chip lc f-${k}" data-act="libg" data-g="${k}" aria-pressed="${ui.libG===k}">${n}</button>`).join('')}</div>
    <label class="tgl inline"><input type="checkbox" data-act="libfit"${ui.libAll?'':' checked'}><span><b>Only what I can do with ${esc(g.name)}</b></span></label>
    <div id="lres">${libResults()}</div>`; }

/* ---------- the full guide for one exercise ---------- */
function stepUs(id){ const an=EX[id].anim, n=(EX[id].steps||[]).length; if(an.stepU) return an.stepU.slice(0,n); if(an.loop||n===1) return [0]; return an.M? [0,.5,1]: [0,1]; }
// your history with one exercise: best set, a trend line and the last few sessions
function histHTML(id){ const t=liftTrends().find(x=>x.e===id)||null; let pts=t? t.pts: null;
  if(!pts){ for(const d of Object.keys(S.progress).sort()){ const l=S.progress[d].l; if(!l) continue; for(const k in l) for(const x of l[k]) if(x.e===id&&didSet(x)){ pts=[{d,s:strengthOf(x),x}]; break; } if(pts) break; } }
  if(!pts) return '';
  const bst=pts.reduce((p,q)=>q.s>p.s?q:p), up=pts.length>1? bst.s/pts[0].s-1: 0;
  return `<section class="hist"><h3 class="h3">Your history with this move</h3><div class="hsum"><div><b>${esc(bestTxt(bst.x))}</b><small>best set · ${esc(nice(bst.d,{month:'short',day:'numeric'}))}</small></div>${pts.length>1?`<div><b>${up>.005?'+'+Math.round(up*100)+'%':'Steady'}</b><small>since ${esc(nice(pts[0].d,{month:'short',day:'numeric'}))}</small></div>${spark(pts)}`:''}</div>
    <ul class="hlist">${pts.slice(-5).reverse().map(p=>`<li><span>${esc(nice(p.d,{weekday:'short',month:'short',day:'numeric'}))}</span><b>${esc(bestTxt(p.x))}</b></li>`).join('')}</ul></section>`; }
function guideLadderHTML(id){ const tm=typeof treeMeta==='function'? treeMeta(id): null; if(!tm) return '';
  const ut=treeUnlockTxt(id);
  return `<div class="tladder"><div class="tlhd"><span class="tbadge">${esc(treeBadge(id))}</span>${ut&&tm.next?`<small>Next step target: ${esc(ut)}</small>`:''}</div>
    <div class="tlbtns">${tm.prev?`<button class="tlbtn" data-guide="${tm.prev}"><span>Easier step</span><b>← ${esc(EX[tm.prev].name)}</b></button>`:''}${tm.next?`<button class="tlbtn" data-guide="${tm.next}"><span>Harder step</span><b>${esc(EX[tm.next].name)} →</b></button>`:''}</div></div>`; }
function openGuide(id){
  const ex=EX[id]; if(!ex) return; const d=todayISO(), r=planOf(d), g=gearOf(d), ok=avail(id,g), lim=limSet().has(id);
  const chips=Object.entries(ex.m).sort((a,b)=>b[1]-a[1]).map(([m,w])=>`<span class="mchip" style="${mStyle(m)}">${esc(MUSCLES[m].name)} <small>${w>=1?'main':w>=.5?'helps':'minor'}</small></span>`).join('');
  const inToday= r.L&&itemsFor(d).some(x=>x.ex===id);
  const adds= ex.warm? '': `<div class="gadd">${!ok?`<p class="note">Not possible with ${esc(g.name)}. It needs ${esc(listJoin(gearNeed(id)))}.</p>`:''}${lim?'<p class="note">You marked a limit this move can aggravate. Go light, and skip it if it hurts.</p>':''}
    <div class="lrow">${r.L&&ok?(inToday?'<span class="pill">In today\'s workout</span>':`<button class="btn mint" data-act="addtoday" data-ex="${id}">Add to today</button>`):''}${AUTO()&&!Object.keys(S.loadouts).length? '': `<button class="btn ghost" data-act="addto" data-ex="${id}">Add to a workout</button>`}</div></div>`;
  openSheet(`<div class="gw f-${libFam(id)}"><div class="shh"><h2>${esc(ex.name)}</h2><button class="btn ghost sm" data-act="close">${sheetStack.length?'Back':'Close'}</button></div>
  ${noPose(id)? `<div class="fbox big rec">${figSVG(id)}</div>`: `<div class="fbox big" data-anim="${id}">${figSVG(id,0,'','both')}<span class="phase"></span><button class="btn sm pp" data-act="pp">Pause</button></div>`}
  <div class="mchips">${chips}</div>
  ${guideLadderHTML(id)}
  <dl class="gfacts"><div><dt>Equipment</dt><dd>${gearNeed(id).length? esc(cap1(listJoin(gearNeed(id)))): 'None needed'}${gearOpt(id)? `<small>${ok==='db'?'Hold dumbbells to make it harder.':'Hold dumbbells to make it harder, if you have them.'}</small>`:''}</dd></div><div><dt>${ex.rec?'How':'Tempo'}</dt><dd>${esc(ex.tempo)}</dd></div></dl>${adds}
  ${histHTML(id)}
  <h3 class="h3">Step by step</h3>
  ${noPose(id)? `<ol class="steps rec">${(ex.steps||[]).map((t,i)=>`<li><p><b>${i+1}</b>${esc(t)}</p></li>`).join('')}</ol>`
    : `<ol class="steps">${stepUs(id).map((u,i)=>`<li><div class="fbox">${figSVG(id,u,'','both')}</div><p><b>${i+1}</b>${esc((ex.steps||[])[i]||'')}</p></li>`).join('')}</ol>`}
  <div class="gcols"><section><h3>Set up</h3><ol>${ex.setup.map(s=>`<li>${esc(s)}</li>`).join('')}</ol></section>
  <section><h3>Do it</h3><ol>${ex.cues.map(s=>`<li>${esc(s)}</li>`).join('')}</ol></section>
  <section><h3>Where you should feel it</h3><p>${esc(ex.feel)}</p></section>
  <section><h3>Avoid</h3><ul>${ex.avoid.map(s=>`<li>${esc(s)}</li>`).join('')}</ul></section></div></div>`);
}
function openAddTo(exId){
  openSheet(`<div class="shh"><h2>Add ${esc(EX[exId].name)}</h2><button class="btn ghost sm" data-act="close">Back</button></div>
    <p class="note">Pick a workout. It goes at the end; you can move it after.</p>
    <div class="optl">${Object.values(S.loadouts).map(L=>{ const has=L.items.some(x=>x.ex===exId);
      return `<button class="opt" data-act="addlo" data-lo="${L.id}" data-ex="${exId}"${has?' disabled':''}><span class="rad" aria-hidden="true"></span><span><b>${esc(L.name)}</b><small>${has?'Already in this workout':`${daysUsing(S,L.id).join(', ')||'Not in your week'} · ${plural(L.items.length,'exercise')}`}</small></span></button>`; }).join('')}</div>`); }
// pick an exercise to add to a workout (from the Plan tab)
function pickList(){ const g=S.gear.sets[S.gear.def], L=S.loadouts[ui.pickLo], inL=new Set(L? L.items.map(x=>x.ex): []);
  return Object.keys(EX).filter(id=>libMatch(id,ui.libQ)&&!inL.has(id)).sort((a,b)=>(avail(b,g)?1:0)-(avail(a,g)?1:0)).map(id=>{ const ex=EX[id], ok=avail(id,g);
    return `<li><span class="athumb">${figSVG(id,1)}</span><div><b>${esc(ex.name)}</b><small>${esc(worksTxt(ex))}${ok?'':` · not with ${esc(g.name)}`}</small></div><div class="ab"><button class="btn sm ghost" data-guide="${id}">How</button><button class="btn sm mint" data-act="padd" data-ex="${id}"${ok?'':' disabled'}>Add</button></div></li>`; }).join('')||'<li class="empty">No exercises match.</li>'; }
function openPicker(lo){ ui.pickLo=lo; ui.libQ='';
  openSheet(`<div class="shh"><h2>Add to ${esc(S.loadouts[lo].name)}</h2><button class="btn ghost sm" data-act="close">Close</button></div>
    <input class="search" id="pq" type="search" placeholder="Search by name or muscle" aria-label="Search exercises"><ul class="alist" id="plist">${pickList()}</ul>`); }

/* ---------- Progress ---------- */
// past days are frozen once over, so changing your plan later never rewrites your history
function freezeDay(d){ const p=S.progress[d]; if(!p) return; const r=planOf(d); if(!r.L) return; if(!p.v) snapVol(d);
  const items=itemsFor(d); p.n=r.L.name; p.t=setsOf(work(items)); p.l=p.l||{};
  for(const it of items){ const n=doneOf(p,it); if(!n) continue; const L=p.l[it.id]=p.l[it.id]||[]; for(let k=0;k<n;k++) if(!L[k]) L[k]=logOf({d:{[it.id]:n}},it,k); } }
function freezePast(){ const t=todayISO(); let ch=0; for(const d in S.progress) if(d<t&&!S.progress[d].n){ freezeDay(d); ch++; } if(ch) persist(); }
const logCount=p=>p&&p.l? Object.values(p.l).reduce((a,x)=>a+x.filter(didSet).length,0): 0;
function dayLog(d){ const p=S.progress[d]; if(!p) return null;
  if(p.n){ const any=logCount(p); if(!any) return null; const done=doneSets(p)||any, v=p.v||{};
    return {d,name:p.n,done,tot:p.t||done,full:p.fin||done>=(p.t||done),mins:p.s&&(p.fin||p.e)? Math.max(1,workMins(p)): null,top:Object.entries(v).filter(([m])=>MAIN.includes(m)).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([m])=>m),v,end:p.fin||p.e}; }
  const r=planOf(d); if(!r.L) return null; const items=work(itemsFor(d)), done=items.reduce((a,it)=>a+doneOf(p,it),0); if(!done) return null;
  if(!p.v) snapVol(d); const v=S.progress[d].v||{}, tot=setsOf(items);
  return {d,name:r.L.name,done,tot,full:!!p.fin||done>=tot,mins:p.s&&(p.fin||p.e)? Math.max(1,workMins(p)): null,top:Object.entries(v).filter(([m])=>MAIN.includes(m)).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([m])=>m),v,end:p.fin||p.e}; }
const allLogs=()=>Object.keys(S.progress).sort().map(dayLog).filter(Boolean);
function monthOf(m){ const d=parseD(m); return [iso(new Date(d.getFullYear(),d.getMonth(),1,12)), iso(new Date(d.getFullYear(),d.getMonth()+1,0,12))]; }
function perfectWeek(w){ const ds=wkDates(w).filter(d=>planOf(d).L&&d>=S.since); return ds.length>0&&ds.every(d=>{ const s=dayStatus(d); return s==='done'||(s==='moved'&&dayStatus(S.missed[d])==='done'); }); }
function streaks(){ const cw=wkStart(todayISO()); let best=0,run=0;
  for(let w=wkStart(S.since); w<=cw; w=addD(w,7)){ if(perfectWeek(w)){ run++; best=Math.max(best,run); } else if(w<cw) run=0; }
  return {cur:run,best}; }
function badgeList(){ const L=allLogs(), sets=L.reduce((a,x)=>a+x.done,0), st=streaks(), legsN=['quads','hamstrings','glutes','calves','adductors'];
  const legs=L.filter(x=>{ const t=Object.values(x.v).reduce((a,b)=>a+b,0)||1; return legsN.reduce((a,m)=>a+(x.v[m]||0),0)/t>.5; }).length;
  const byMonth={}; for(const x of L) byMonth[x.d.slice(0,7)]=(byMonth[x.d.slice(0,7)]||0)+1; const bestMonth=Math.max(0,...Object.values(byMonth));
  let allHit=false; for(let w=wkStart(S.since); w<=wkStart(todayISO()); w=addD(w,7)){ const v=wkDoneVol(w); if(MAIN.every(m=>(v[m]||0)>=10)){ allHit=true; break; } }
  let comeback=false; for(let i=1;i<L.length;i++) if(daysBetween(L[i-1].d,L[i].d)>=8) comeback=true;
  const pbs=bestLifts().filter(b=>b.ups>0).length;
  const B=[
    ['first','Day one','Log your first workout',Math.min(1,L.length),1,'star'],
    ['full','Cleared','Finish every set of a workout',Math.min(1,L.filter(x=>x.full).length),1,'check'],
    ['perfect','Perfect week','Every planned workout in one week',Math.min(1,st.best),1,'cal'],
    ['streak3','Three in a row','3 perfect weeks back to back',Math.min(3,st.best),3,'flame'],
    ['pb3','Getting stronger','Beat your best on 3 different exercises',Math.min(3,pbs),3,'up'],
    ['s100','100 sets','100 sets logged',Math.min(100,sets),100,'bell'],
    ['s500','500 sets','500 sets logged',Math.min(500,sets),500,'bell'],
    ['legs5','Leg day loyal','5 leg-focused workouts',Math.min(5,legs),5,'leg'],
    ['nomiss','Nothing missed','A week where every main muscle got 10 or more sets',allHit?1:0,1,'body'],
    ['m12','12 in a month','12 workouts in one calendar month',Math.min(12,bestMonth),12,'cal'],
    ['back','Comeback','Train again after a week or more off',comeback?1:0,1,'flame']];
  return B.map(([id,n,d,have,need,ic])=>({id,n,d,have,need,ic,got:have>=need})); }
const ICON={star:'M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.5 6.7 19.4l1.2-6L3.4 9.3l6-.7z',check:'M6 12.5l4 4 8-9',cal:'M5 7h14v12H5zM5 10.5h14M9 4.5v4M15 4.5v4',flame:'M12 3c1 3.5 5 5 5 10a5 5 0 0 1-10 0c0-2.5 1.5-3.5 2-5.5C10.5 9 11.5 7 12 3z',
  bell:'M4 10h3v4H4zM17 10h3v4h-3zM7 11h10v2H7z',leg:'M10 3v8l-2 9h4l2-8V3z',body:'M12 4a2 2 0 1 1 0 4 2 2 0 0 1 0-4zM8 9h8l-1 6h-2l-.5 5h-1L11 15H9z',up:'M5 17l5-5 3 3 6-7M14 8h5v5'};
const badgeSVG=b=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[b.ic]}" fill="${/check|cal|bell|body|up/.test(b.ic)?'none':'currentColor'}" stroke="currentColor" stroke-width="${/check|cal|up/.test(b.ic)?2:1.2}" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
// your best set on each exercise, by estimated strength (Epley) or most reps or seconds
function bestLifts(){ const B={};
  for(const d of Object.keys(S.progress).sort()){ const l=S.progress[d].l; if(!l) continue;
    for(const id in l) for(const x of l[id]){ if(!EX[x.e]||EX[x.e].warm) continue; const s=strengthOf(x), bk=x.e+(x.lv?'|lv':''), b=B[bk];
      if(!b){ B[bk]={e:x.e,x,d,s,first:s,ups:0}; } else if(s>b.s+.01){ b.x=x; b.d=d; b.s=s; b.ups++; } } }
  return Object.values(B).sort((a,b)=>b.d.localeCompare(a.d)); }
const bestTxt=x=> x.lv? `Level ${x.lv} × ${x.r}`: x.s!=null? `${x.s} sec`: x.w>0? `${wDisp(x.w)} × ${x.r}`: `${x.r} reps`;
/* ---------- Progress: how consistent you've been, and whether you're getting stronger ---------- */
// each week of the month: one square per planned workout (done, missed, today or still to come), plus any extra workouts
function monthWeeks(a,b,L){ const today=todayISO(), out=[];
  for(let w=wkStart(a); w<=b; w=addD(w,7)){ const days=wkDates(w).filter(d=>d>=a&&d<=b); if(!days.length) continue;
    const cells=days.map(d=>{ const lg=L.some(x=>x.d===d), pl=!!planOf(d).L&&d>=S.since; return lg? 'done': !pl? null: d>today? 'next': d===today? 'today': S.missed[d]? 'moved': 'miss'; }).filter(Boolean);
    out.push({w, from:days[0], to:days[days.length-1], cells, done:cells.filter(c=>c==='done').length, plan:cells.filter(c=>c!=='moved').length}); }
  return out; }
// new personal bests set during a month (one per exercise per day)
function monthBests(a,b){ const best={}, hits=new Set();
  for(const d of Object.keys(S.progress).sort()){ if(d>b) break; const l=S.progress[d].l; if(!l) continue;
    for(const id in l) for(const x of l[id]){ if(!EX[x.e]||EX[x.e].warm||!didSet(x)) continue; const v=strengthOf(x);
      if(best[x.e]!=null&&v>best[x.e]+.01&&d>=a) hits.add(x.e+d); if(best[x.e]==null||v>best[x.e]) best[x.e]=v; } }
  return hits.size; }
// your best set each session, per exercise, for the lifts you've done at least twice
function liftTrends(){ const T={};
  for(const d of Object.keys(S.progress).sort()){ const l=S.progress[d].l; if(!l) continue; const day={};
    for(const id in l) for(const x of l[id]){ if(!EX[x.e]||EX[x.e].warm||!didSet(x)) continue; const v=strengthOf(x); if(!day[x.e]||v>day[x.e].s) day[x.e]={s:v,x}; }
    for(const e in day) (T[e]=T[e]||{e,pts:[]}).pts.push({d,s:day[e].s,x:day[e].x}); }
  return Object.values(T).filter(t=>t.pts.length>=2).map(t=>{ const f=t.pts[0], bst=t.pts.reduce((p,q)=>q.s>p.s?q:p); return Object.assign(t,{first:f,best:bst,up:bst.s/f.s-1}); })
    .sort((p,q)=>(q.up>.005)-(p.up>.005)||q.pts.length-p.pts.length||q.up-p.up); }
const spark=pts=>{ const vs=pts.slice(-10).map(p=>p.s), lo=Math.min(...vs), hi=Math.max(...vs), r=hi-lo||1, n=vs.length;
  const xy=vs.map((v,i)=>[n<2?40:i/(n-1)*76+2, 22-(v-lo)/r*18]); return `<svg viewBox="0 0 80 26" class="spark" aria-hidden="true"><polyline points="${xy.map(p=>p.map(q=>q.toFixed(1)).join(',')).join(' ')}"/><circle cx="${xy[n-1][0].toFixed(1)}" cy="${xy[n-1][1].toFixed(1)}" r="2.4"/></svg>`; };
const hmTxt=m=> m>=60? `${Math.floor(m/60)} h${m%60?` ${m%60} min`:''}`: `${m} min`;
function openLogDay(d){ const x=dayLog(d), p=S.progress[d]; if(!x) return; const rows=[];
  for(const id in (p.l||{})){ const l=p.l[id]; if(l.length) rows.push(`<li><b>${esc(EX[l[0].e].name)}</b><span>${esc(logTxt(null,l))}</span></li>`); }
  openSheet(`<div class="shh"><h2>${esc(x.name)}</h2><button class="btn ghost sm" data-act="close">Close</button></div>
    <p class="note">${esc(nice(d,{weekday:'long',month:'long',day:'numeric'}))} · ${x.done}${x.full?'':` of ${x.tot}`} sets${x.mins?` · ${x.mins} min`:''}</p>
    ${rows.length?`<ul class="flog">${rows.join('')}</ul>`:''}
    ${x.top.length?`<p class="note">Worked most: ${esc(mList(x.top))}.</p>`:''}
    ${d>=addD(todayISO(),-7)?`<button class="btn ghost" data-act="openday" data-d2="${d}">Open in Today</button>`:''}`); }

/* ---------- Profile ---------- */
// the coach explains itself: what it read from your answers, and what it did about it
function coachWhyCard(){ const R=RX(), w=R.why.slice(0,6);
  const base=`Up to about ${R.top} hard sets a week for each muscle${R.F.length?`, ${R.topF} for your priorities`:''}. That's what your recovery supports right now.`;
  return `<section class="card cwhy">${ttl('spark','How your plan is set up','good','Worked out from your answers and your build')}
    <ul class="whyl"><li>${ico('chart')}<div><b>Weekly volume</b><span>${esc(base)}</span></div></li>${w.map(([i,h,t])=>`<li>${ico(i)}<div><b>${esc(h)}</b><span>${esc(t)}</span></div></li>`).join('')}</ul>
    <p class="note">Changed an answer? Rebuild to fit your plan to it. Your logged workouts stay.</p><button class="btn ghost" data-act="rebuild">Rebuild my plan</button></section>`; }
const hTxt=h=> S.unit==='kg'? Math.round(h*2.54)+' cm': `${Math.floor(h/12)} ft ${h%12} in`;
function gearCard(g){ const eq=gearOf(todayISO()).id===g.id;
  return `<li><button class="gcard" data-act="golo" data-g="${g.id}">${loIcon(g)}<span><b>${esc(g.name)}${eq?' <em class="gnow">In use today</em>':g.id===S.gear.def?' <em class="gnow q">Usual</em>':''}</b><small>${esc(gearSum(g))}</small></span><i class="chev" aria-hidden="true">›</i></button></li>`; }
/* the top of Profile: you, at a glance, as a scoreboard */
function profCard(got,all){ const b=S.body||{}, kg=S.unit==='kg', h=b.hIn||0, lb=b.lb||0;
  const ht= !h? '–': kg? `${Math.round(h*2.54)}<i>cm</i>`: `${Math.floor(h/12)}<i>′</i>${Math.round(h%12)}<i>″</i>`;
  const wt= !lb? '–': kg? `${Math.round(lb*.4536)}<i>kg</i>`: `${Math.round(lb)}<i>lb</i>`;
  return `<div class="pcard"><div><b>${ht}</b><span>height</span></div><div><b>${wt}</b><span>weight</span></div><div><b>${S.prof.days||'–'}<i>days</i></b><span>a week</span></div><div><b>${got}<i>/${all}</i></b><span>badges</span></div></div>`; }
/* Profile: every answer as one row (the question, and your answer under it), grouped the way the Exercises page groups
   moves. Tapping a row opens its choices with a line on what the answer changes. */
const PQS={
  exp:{h:'Lifting experience', s:'Newer lifters start with fewer sets and simpler moves.', map:()=>EXPS},
  push:{h:'Push-ups in a row', s:'Good form, chest close to the floor. Picks your pressing moves and where their reps start.', map:()=>PUSHES},
  pull:{h:'Pull-ups in a row', s:'From a dead hang, chin over the bar. Picks your back moves and where their reps start.', map:()=>PULLS},
  jog:{h:'How long can you jog without stopping?', s:'Sets how hard your cardio gets.', map:()=>JOGS},
  hinge:{h:POS.hinge.n, s:POS.hinge.q, map:()=>POS.hinge.opt, get:()=>mobOf(null,'hinge'), mob:1},
  squat:{h:POS.squat.n, s:POS.squat.q, map:()=>POS.squat.opt, get:()=>mobOf(null,'squat'), mob:1},
  ovh:{h:POS.ovh.n, s:POS.ovh.q, map:()=>POS.ovh.opt, get:()=>mobOf(null,'ovh'), mob:1},
  focus:{h:'Muscles to bring up', s:'Each gets about 15% more sets a week.', multi:1, act:'focus-t', key:'f', cur:()=>S.body.focus||[], map:()=>FOCUS_N},
  tight:{h:'Tight spots', s:'Their stretches go into cool-downs and rest days.', multi:1, act:'ptight', key:'v', cur:()=>S.prof.tight||[], map:()=>Object.fromEntries(Object.entries(TIGHT).map(([k,v])=>[k,v.n]))},
  limits:{h:'Go easy on', s:'Moves that load these are swapped for gentler ones.', multi:1, act:'plim', key:'v', cur:()=>S.prof.limits||[], map:()=>Object.fromEntries(Object.entries(LIMITS).map(([k,l])=>[k,l.n]))},
  sleep:{h:'Sleep on most nights', s:'Muscle is built while you sleep, so short nights mean a little less volume.', map:()=>SLEEPS},
  stress:{h:'Stress lately', s:'Stress uses up the same recovery as training.', def:'mid', map:()=>STRESS},
  move:{h:'Your day', s:'Sitting a lot adds mobility work and a little cardio.', map:()=>MOVES},
  sport:{h:'Other sports or hard activity', s:'Counts toward your cardio and recovery.', def:'none', map:()=>SPORTS},
  eat:{h:'Eating right now', s:'Sets your food targets and how fast the plan expects you to change.', map:()=>EATS},
  pro:{h:'Protein at most meals', s:'The building block for muscle.', map:()=>PROS},
  cardio:{h:'Cardio', s:'Spotter sets the amount from your answers. Change it if you like.', def:'auto', map:()=>CARDS},
  stretch:{h:'Stretches to cool down', s:'A few minutes for the muscles you just worked.', map:()=>({1:'On',0:'Off'}), get:()=>String(S.prof.stretch===0?0:1)}};
const pqVal=k=>{ const q=PQS[k], m=q.map(); if(q.multi){ const c=q.cur().filter(x=>m[x]); return c.length? listJoin(c.map(x=>m[x])): 'None'; }
  const v= q.get? q.get(): (S.prof[k]||q.def); return m[v]||(q.mob?'Not checked yet':'Not set'); };
const pqRow=k=>`<button class="zrow prow" data-act="pq" data-q="${k}"><span class="zi"><b>${esc(PQS[k].h)}</b><small>${esc(pqVal(k))}</small></span><i class="chev" aria-hidden="true">›</i></button>`;
function openPQ(k){ const q=PQS[k], m=q.map(), cur= q.multi? q.cur(): (q.get? q.get(): (S.prof[k]||q.def)); ui.pq=k;
  const opts=Object.entries(m).map(([v,n])=>{ const on= q.multi? cur.includes(v): String(cur)===String(v);
    const extra= k==='limits'&&on&&LIMIT_FACTS[v]? `<small>Left out: ${esc(LIMIT_FACTS[v].avoid)}. Built up: ${esc(LIMIT_FACTS[v].build)}</small>`: '';
    return `<button class="opt${on?' on':''}" ${q.multi? `data-act="${q.act}" data-${q.key}="${v}"`: `data-act="pqset" data-f="${k}" data-v="${v}"`} aria-pressed="${on}"><span><b>${esc(n)}</b>${extra}</span>${on?`<em>${ico('check')}</em>`:''}</button>`; }).join('');
  openSheet(`<div class="shh"><h2>${esc(q.h)}</h2><button class="btn ghost sm" data-act="close">${q.multi?'Done':'Close'}</button></div>
    <p class="note">${esc(q.s)}${q.multi?' Pick any that fit.':''}</p><div class="optl">${opts}</div>
    ${k==='limits'?`<p class="note">${esc(PAIN_RULE)} This is general guidance, not medical advice.</p>`:''}
    ${k==='cardio'? (()=>{ const C=cardioWhy(); return `<div class="rinfo${C.fatJob?' rk':''}">${ico('heart')}<p>${C.fatJob? `<b>Cardio is doing a job for you.</b> With fat to lose, your plan has about ${C.wk} minutes a week. Less or off is fine, but fat comes off slower. If it's the effort you mind, rate a workout's cardio as too much and pick easier: steady instead of bursts.`: `<b>You're lean,</b> so cardio here is mostly for your heart. Less is fine.`}</p></div>`; })(): ''}
    ${q.mob?`<p class="note">Any answer but the first swaps the moves that need this position for ones you can do now, adds the stretches or strength work that make it easier, and asks you to check again in three weeks.</p>`:''}`); }
// the three movement checks in one sheet (for anyone who set up before they existed)
function openMob(){ ui.pq='mob'; const m=S.prof.mob||{};
  openSheet(`<div class="shh"><h2>How you move</h2><button class="btn ghost sm" data-act="close">Done</button></div>
    <p class="note">Try each one for a second. Spotter picks moves you can get into today, and adds the stretches or strength work that make the rest easier.</p>
    ${Object.entries(POS).map(([k,P])=>`<p class="lbl lq">${esc(P.n)}<small>${esc(P.q)}</small></p><div class="chips stack" role="group">${Object.entries(P.opt).map(([v,n])=>`<button class="chip" data-act="pmob" data-k="${k}" data-v="${v}" aria-pressed="${m[k]===v}">${esc(n)}</button>`).join('')}</div>`).join('')}`); }
// the moves you set aside, and your favorites: each one can come back (or stop being a favorite) here
function openPrefs(kind){ ui.pq='pref'+kind; const no=kind==='no', ks=Object.keys(no? S.pref.no: S.pref.like).filter(k=>EX[k]), why={dis:"You didn't like it",hurt:'It hurt',pos:"Couldn't get into position"};
  openSheet(`<div class="shh"><h2>${no?'Moves set aside':'Favorite moves'}</h2><button class="btn ghost sm" data-act="close">Done</button></div>
    <p class="note">${no? 'Spotter leaves these out of your plans. Bring one back and it can show up again.': 'Spotter picks these more often when they fit the day. Add one by liking it at the end of a workout.'}</p>
    ${ks.length? `<ul class="alist">${ks.map(k=>`<li><span class="athumb">${figSVG(k,1)}</span><div><b>${esc(EX[k].name)}</b><small>${no? esc(why[S.pref.no[k]]||''): esc(mList(Object.keys(EX[k].m).filter(m=>EX[k].m[m]>=1&&MUSCLES[m]).slice(0,2)))}</small></div><div class="ab"><button class="btn sm ghost" data-act="prefrm" data-k="${kind}" data-ex="${k}">${no?'Bring back':'Remove'}</button></div></li>`).join('')}</ul>`: `<p class="note">${no?'None right now.':'None yet.'}</p>`}`); }
function viewProfile(){ const p=S.prof, b=S.body, B=badgeList(), got=B.filter(x=>x.got), next=B.filter(x=>!x.got).sort((x,y)=>y.have/y.need-x.have/x.need);
  const zone=(ic,h,tone,sub,keys)=>`<section class="card zone">${ttl(ic,h,tone,sub)}<div class="zrows">${keys.map(pqRow).join('')}</div></section>`;
  return `<header class="phd mast m-prof">${pageHead('user','Your profile',S.prof.name?esc(S.prof.name):'Profile','ac')}<p class="meta">Everything Spotter knows about you. Every answer here changes your plan.</p>${profCard(got.length,B.length)}</header>
  <div class="cols"><div>
    <section class="card zone">${ttl('user','About you','ac','Sets your food targets, figures and progress estimates')}
      <div class="zrows buildc pfields">
        <label class="zrow pf"><b>First name</b><input id="bname" maxlength="20" autocomplete="given-name" value="${esc(p.name||'')}" placeholder="So the coach can greet you"></label>
        <label class="zrow pf"><b>Height</b>${S.unit==='kg'? `<span class="two"><input id="bcm" type="number" inputmode="numeric" min="137" max="229" value="${Math.round(b.hIn*2.54)}">cm</span>`:
          `<span class="two"><select id="bft" aria-label="Feet">${[4,5,6,7].map(n=>`<option${n===Math.floor(b.hIn/12)?' selected':''}>${n}</option>`).join('')}</select>ft<select id="bin" aria-label="Inches">${[...Array(12).keys()].map(n=>`<option${n===b.hIn%12?' selected':''}>${n}</option>`).join('')}</select>in</span>`}</label>
        <label class="zrow pf"><b>Weight</b><span class="two"><input id="blb" type="number" inputmode="decimal" value="${fmt(toU(b.lb))}">${unit()}</span></label>
        <label class="zrow pf"><b>Sex</b><select id="bsex"><option value="">Rather not say</option><option value="m"${p.sex==='m'?' selected':''}>Male</option><option value="f"${p.sex==='f'?' selected':''}>Female</option><option value="x"${p.sex==='x'?' selected':''}>Another</option></select></label>
        <label class="zrow pf"><b>Age</b><input id="bage" type="number" inputmode="numeric" min="13" max="100" value="${p.age||''}" placeholder="Optional"></label></div>
      <p class="note">Body fat, frame and muscle live with your figure on the Body page.</p></section>
    <section class="card zone">${ttl('spark','How Spotter works for you','ac','Your starting point, and how hard your days already are')}<div class="zrows">
      <button class="zrow prow" data-act="kindopen"><span class="zi"><b>How hands-on</b><small>${esc(KINDS[kindOf()].n)}</small></span><i class="chev" aria-hidden="true">›</i></button>
      <button class="zrow prow" data-act="trainopen"><span class="zi"><b>What you train</b><small>${esc(trainLine())}</small></span><i class="chev" aria-hidden="true">›</i></button>
      <button class="zrow prow" data-act="stageopen"><span class="zi"><b>Cycle and life stage</b><small>${esc(lifeLine())}</small></span><i class="chev" aria-hidden="true">›</i></button>
      <button class="zrow prow" data-act="safetyopen"><span class="zi"><b>Age, adaptive &amp; safety modes</b><small>${esc(inclusiveLine())}</small></span><i class="chev" aria-hidden="true">›</i></button>
      <button class="zrow prow" data-act="lifeopen"><span class="zi"><b>Your daily life</b><small><i class="lfdot" style="--lc:${lifeBand(lifeOf()).c}"></i>${lifeOf()} of 10: ${esc(lifeBand(lifeOf()).n)}${(S.prof.lifeT||[]).length?`, ${esc(listJoin(S.prof.lifeT.map(t=>LIFE_T[t].toLowerCase())))}`:''}</small></span><i class="chev" aria-hidden="true">›</i></button></div></section>
    ${zone('up','Where you\'re starting','push','Picks which version of each move you get, and where the reps start',['exp','push','pull','jog'])}
    ${zone('body','How you move','gold','Picks moves your body can get into today, and works on the rest',['hinge','squat','ovh'])}
    ${zone('body','What to work on','legs','Where your sets and stretches go',['focus','tight','limits'])}
    <section class="card zone">${ttl('heart','Your moves','push','What you liked, and what you set aside')}<div class="zrows">
      <button class="zrow prow" data-act="prefs" data-k="like"><span class="zi"><b>Favorites</b><small>${(n=>n?plural(n,'move'):'Like moves at the end of a workout')(Object.keys(S.pref.like).length)}</small></span><i class="chev" aria-hidden="true">›</i></button>
      <button class="zrow prow" data-act="prefs" data-k="no"><span class="zi"><b>Set aside</b><small>${(n=>n?plural(n,'move'):'None')(Object.keys(S.pref.no).length)}</small></span><i class="chev" aria-hidden="true">›</i></button></div></section>
    ${zone('moon','Recovery','pull','How much training your body can bounce back from',['sleep','stress','eat','pro'])}
    ${zone('heart','Around every workout','gold','A warm-up always comes first',['cardio','stretch'])}</div>
  <div>
    ${AUTO()? '': coachWhyCard()}
    <section class="card zone">${ttl('home','Equipment','plain','One set for each place you train')}
      <ul class="glist">${Object.values(S.gear.sets).map(gearCard).join('')}</ul><button class="btn ghost" data-act="golo">Manage equipment</button></section>
    <section class="card zone">${ttl('flame','Badges','gold',`${got.length} of ${B.length} earned`)}
      <div class="badges">${got.map(x=>`<div class="bdg got">${badgeSVG(x)}<b>${esc(x.n)}</b><small>${esc(x.d)}</small></div>`).join('')}
      ${next.map(x=>`<div class="bdg"><span class="bpr" style="--p:${x.have/x.need}">${badgeSVG(x)}</span><b>${esc(x.n)}</b><small>${esc(x.d)}${x.need>1?`, ${x.have} of ${x.need}`:''}</small></div>`).join('')}</div></section>
    <section class="card zone">${ttl('gear','Settings','plain')}
      <div class="setl"><span>Units</span><div class="seg sm" role="group" aria-label="Units"><button data-act="unit" data-v="lb" aria-pressed="${S.unit==='lb'}">lb</button><button data-act="unit" data-v="kg" aria-pressed="${S.unit==='kg'}">kg</button></div></div>
      <div class="setl"><span>Rest between sets<small>Big lifts about ${restSec({m:{quads:1,glutes:1},type:'reps'})} sec, smaller moves about ${restSec({m:{biceps:1},type:'reps'})}</small></span><span class="stepper"><button data-act="rest" data-d="-15" aria-label="Less rest">${PM(-1)}</button><output>${restLab()}</output><button data-act="rest" data-d="15" aria-label="More rest">${PM(1)}</button></span></div>
      <label class="tgl"><input type="checkbox" data-act="sound"${S.sound?' checked':''}><span><b>Sounds</b><small>Countdowns, rest, side changes and moving between moves</small></span></label>
      <p class="note">${esc(syncMsg)}</p>
      <div class="lrow"><button class="btn ghost" data-act="bkdown">Download a backup</button><button class="btn ghost" data-act="bkopen">Restore a backup</button></div>
      <button class="btn ghost" data-act="resetup">Run setup again</button></section></div></div>`; }
/* backups: everything Spotter knows, as one file you keep. Moving to a new device or a new copy of the app is a
   download here and a restore there. */
function backupText(){ return JSON.stringify(Object.assign(clone(S),{app:'spotter',savedAt:new Date().toISOString()})); }
// inside Claude a page can't download on its own: the platform's save does it. Anywhere else, a normal download.
async function downloadBackup(raw){ const txt=raw||backupText(), name=`spotter-backup-${todayISO()}.json`, n=raw? 0: Object.keys(S.progress).filter(d=>logCount(S.progress[d])).length;
  const more= raw? 'Your saved data, exactly as it was. Restore it once Spotter is updated.': `${plural(n,'workout')} in it. Restore it in any copy of Spotter.`;
  try{ navigator.clipboard&&navigator.clipboard.writeText(txt).catch(()=>{}); }catch(e){}
  let dl=null; try{ dl= window.claude&&typeof window.claude.use==='function'? await window.claude.use('downloads'): null; }catch(e){ dl=null; }
  if(dl){ try{ await dl.save({filename:name, data:txt}); toast('Backup saved.', null, more); }
    catch(e){ const c=e&&e.code; if(c==='declined') toast('Backup not saved.'); else if(c==='rate_limited') toast('One moment, then try again.'); else showBackupText(txt); }
    return; }
  try{ const url=URL.createObjectURL(new Blob([txt],{type:'application/json'})), a=document.createElement('a'); a.href=url; a.download=name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(url),4000); toast('Backup saved as a file.', null, more); }
  catch(e){ showBackupText(txt); } }
// when no file can be saved: the backup as text to copy by hand
function showBackupText(txt){ openSheet(`<div class="shh"><h2>Your backup</h2><button class="btn ghost sm" data-act="close">Close</button></div>
    <p class="note">This view can't save files, so here it is as text. Select it all, copy it, and paste it into Restore a backup in the other copy of Spotter.</p>
    <textarea class="bktxt" rows="8" readonly aria-label="Backup text">${esc(txt)}</textarea>`); }
function openBackup(){ openSheet(`<div class="shh"><h2>Restore a backup</h2><button class="btn ghost sm" data-act="close">Close</button></div>
    <p class="note">Pick the backup file you downloaded, or paste its text. It replaces what's on this device, and you can undo it right after.</p>
    <label class="btn ghost bkfile">Choose a backup file<input type="file" accept=".json,application/json" data-act="bkfile" hidden></label>
    <p class="lbl">Or paste it</p><textarea id="bktxt" class="bktxt" rows="5" placeholder="Paste the backup text here" aria-label="Backup text"></textarea>
    <div class="lrow"><button class="btn go" data-act="bkpaste">Restore</button></div><p class="note" id="bkerr" hidden></p>`); }
/* restoring a backup: it's read, cleaned (sanitize) and brought up to date with saving held. Only then is the lock lifted
   (LOADERR, set when saved data couldn't be opened) and the copy kept safe dropped, so the restore is what gets saved and
   it's still there after a reload. Undo puts back exactly what was stored before: the saved text, the copy kept safe, the lock. */
function restoreBackup(txt){ let d=null; try{ d=JSON.parse(String(txt||'').trim()); }catch(e){}
  const err=$('#bkerr'), bad=m=>{ if(err){ err.hidden=false; err.textContent=m; } };
  if(!d||typeof d!=='object'||!d.prof||!d.progress) return bad("That isn't a Spotter backup. Download one from Profile, Settings in the copy that has your data.");
  const was={S, err:LOADERR, raw:readRaw(KEY), rescue:readRaw(KEY+':rescue'), build:BUILD};
  HOLDSAVE=true;
  try{ S=sanitize(d); if(S.mode==='new') migrateMode(); S.prof.done=S.prof.done||1; }
  catch(e){ HOLDSAVE=false; S=was.S; return bad("That backup couldn't be read. Download a fresh one from the copy that has your data and try again."); }
  HOLDSAVE=false; LOADERR=null; dropRescue();
  BUILD=calcBuild(S.body,false); ui.setup=null; claimUnlocks(); applyLook(); persist(); closeSheet(); ui.view='today'; ui.date=todayISO(); render();
  toast(`Restored. ${plural(Object.keys(S.progress).filter(x=>logCount(S.progress[x])).length,'workout')} and your profile are back.`, ()=>{
    S=was.S; LOADERR=was.err; BUILD=was.build; GENV++;
    try{ if(was.raw!=null) localStorage.setItem(KEY,was.raw); else localStorage.removeItem(KEY); if(was.rescue!=null) localStorage.setItem(KEY+':rescue',was.rescue); }catch(e){}
    render(); }); }
function saveBody(){ const b=S.body, g=id=>$('#'+id), p=S.prof, prevAge=+p.age||0;
  if(g('bcm')){ const cm=+g('bcm').value; if(cm>=137&&cm<=229) b.hIn=Math.round(cm/2.54); } else if(g('bft')&&g('bin')) b.hIn=Math.min(90,Math.max(54,(+g('bft').value)*12+(+g('bin').value)));
  if(g('blb')){ const lb=fromU(parseFloat(g('blb').value)); if(lb>=80&&lb<=450){ b.lb=Math.round(lb*10)/10; b.goal=b.lb; } }
  if(g('bname')) p.name=(g('bname').value||'').trim().slice(0,20);
  if(g('bsex')) p.sex=g('bsex').value;
  if(g('bage')){ const age=Math.round(+g('bage').value); p.age= age>=13&&age<=100? age: 0; }
  const newAge=+p.age||0;
  if(newAge!==prevAge){
    if(newAge>=60&&prevAge<60) p.seniorOff=0;
    if(typeof unlockUpcoming==='function') unlockUpcoming(); else { unlockDay(todayISO()); GENV++; }
  }
  BUILD=calcBuild(b,false); persist(); render();
  if(newAge!==prevAge){
    if(!$('#sheet').hidden&&$('#bage')) reSheet(openBodySheet);
    if(newAge>=60&&prevAge<60) toast('Age updated — Senior / Longevity Mode active. Workouts refreshed.');
    else if(newAge>=13&&newAge<=17&&!(prevAge>=13&&prevAge<=17)) toast('Age updated — Teen Mode active (8–15 reps & growth-safe fueling).');
    else toast('Age updated. Unstarted workouts refreshed.');
  } }
/* rebuild: show the new plan first, then replace on request */
function openRebuild(days){ const g=S.gear.sets[S.gear.def], prof= days? Object.assign({},S.prof,{days}): S.prof, P=buildPlan(prof,g,S.body.focus), v=weekVol(P), los=[...new Set(P.week.filter(Boolean))];
  ui.rebuilt=P; ui.rebuiltDays=days||null;
  openSheet(`<div class="shh"><h2>Your new plan</h2><button class="btn ghost sm" data-act="close">Close</button></div>
    <p class="note">${plural(prof.days,'workout')} a week · about ${prof.mins} min, warm-up to cool-down · ${esc(g.name)}</p>
    <div class="pat sm">${DOW.map((n,i)=>`<div class="pchip${P.week[i]?' on':''}"><b>${n}</b><span>${esc(P.week[i]?P.loadouts[P.week[i]].name:'Rest')}</span></div>`).join('')}</div>
    ${los.map(id=>{ const L=P.loadouts[id], k=LOKIND(L.name); return `<details class="lod k-${k}" open><summary><span class="kb">${esc(initials(L.name))}</span><b>${esc(L.name)}</b><span class="lom"><span class="xc">${fullMins(L.items)} min</span></span><i class="chev" aria-hidden="true">›</i></summary>${exList(L.items)}</details>`; }).join('')}
    ${(()=>{ const k=TGTO; TGTO=targetsFor(P,S.body.focus); try{ return readyLine(v,prof); } finally{ TGTO=k; } })()}
    <p class="note">This replaces your workouts and weekly pattern. Your logged history stays.</p>
    <div class="lrow"><button class="btn mint" data-act="userebuild">Use this plan</button><button class="btn ghost" data-act="close">Keep my current plan</button></div>`); }
function useBuilt(P){ const t=todayISO(); for(const d in S.progress) if(d<=t&&!S.progress[d].n) freezeDay(d);
  // the new workouts replace the main week; other weeks keep theirs, and unused workouts are cleared away
  for(const id in P.loadouts) S.loadouts[id]=P.loadouts[id]; setDays(S.wmain,P.week);
  const inUse=new Set(Object.values(S.weeks).flatMap(T=>T.days).filter(Boolean)); for(const id in S.loadouts) if(!inUse.has(id)) delete S.loadouts[id];
  for(const k of ['overrides','subs','mods','extra','fold']) for(const d in S[k]) if(d>=t&&!(S.progress[d]&&logCount(S.progress[d]))) delete S[k][d];
  for(const m in S.missed) if(S.missed[m]&&!S.fold[S.missed[m]]) delete S.missed[m];
  S.focus=null; ui.active=null; }

/* ---------- first run ---------- */
// what a plan leaves short, said plainly and without alarm
function readyLine(v,d){ const g=gapsOf(v), s=weekSummary(v,d.days,d.mins), z=g.filter(x=>x.zero), lo=g.filter(x=>!x.zero);
  return `<div class="ins good">${ico('check')}<div><b>${esc(s.head)}</b><span>${esc(s.tline)}${d.exp==='new'?' Newer lifters grow well on fewer sets, so this is a great start.':''}</span></div></div>
    ${z.length?`<div class="ins">${ico('spark')}<div><b>${esc(listJoin(z.map(x=>mName(x.m))))}: no work yet</b><span>${(d.limits||[]).length?'Your equipment or limits leave no option for now.':'More time or another day would make room.'}</span></div></div>`:''}
    ${lo.length?`<div class="ins">${ico('spark')}<div><b>${esc(listJoin(lo.map(x=>mName(x.m))))}: below target</b><span>Build can even this out any time.</span></div></div>`:''}`; }
// 7-screen streamlined onboarding: welcome, focus & variety, capability, schedule, gear, body & safety, ready
const SETUP=['welcome','train','start','days','gear','body','ready'];
// steps a starting point doesn't need: stretching only skips lifting capability checks
const suHidden=(st,d)=> d.kind==='stretch'&&st==='start';
function suStep(U,dir){ let i=U.i+dir; while(i>0&&i<SETUP.length-1&&suHidden(SETUP[i],U.d)) i+=dir; U.i=Math.max(0,Math.min(SETUP.length-1,i)); }
/* the parts of every session each starting point turns on: warm-up, workout, cardio, cool-down */
const KPARTS={full:['on','on','on','on'],lift:['on','on','off','short'],care:['plus','on','short','plus'],stretch:['on','off','walk','plus'],custom:['you','you','you','you']};
function kindOpts(cur,act,fat){ const nm=['Warm-up','Workout','Cardio','Cool-down'], ph=['warm','main','cardio','cool'];
  return `<div class="bigopts kinds">${Object.entries(KINDS).map(([k,x])=>`<button class="bopt kopt${cur===k?' on':''}" data-act="${act}" data-v="${k}" aria-pressed="${cur===k}"><b>${esc(x.n)}${x.tag?`<em class="ktag">${esc(x.tag)}</em>`:''}</b><small>${esc(x.s)}</small>
    <span class="kparts" aria-hidden="true">${KPARTS[k].map((v,i)=>`<i class="kp k-${v}" ${phA(ph[i])}>${nm[i]}</i>`).join('')}</span>${k==='lift'&&fat?`<small class="kwarn">${ico('heart')}Turns cardio off. With fat to lose, that slows fat loss.</small>`:''}</button>`).join('')}</div>`; }
/* how physical your days are, 1 to 10: drag and the card shows what Spotter changes, in that band's color */
function lifeCard(v){ const b=lifeBand(v); return `<div class="lifec" style="--lc:${b.c}"><b class="lfn">${v}</b><span><b>${esc(b.n)}</b><small>${esc(b.ex)}</small><em>${esc(b.a)}</em></span></div>`; }
function lifeSlider(P,v,tags){ v=+v||4; const b=lifeBand(v);
  return `<div class="lifes">${lifeCard(v)}
    <input type="range" class="lifer" min="1" max="10" step="1" value="${v}" data-life="${P}" aria-label="How physical your days are, from 1 to 10" style="--p:${(v-1)/9*100}%;--lc:${b.c}">
    <div class="lfs" aria-hidden="true"><span>Seated</span><span>On your feet</span><span>Heavy work</span></div>
    ${v>=5?`<p class="lbl">Any of these?<small>Pick any that fit</small></p><div class="chips">${Object.entries(LIFE_T).map(([k,n])=>`<button class="chip" data-act="${P}lt" data-v="${k}" aria-pressed="${(tags||[]).includes(k)}">${esc(n)}</button>`).join('')}</div>`:''}</div>`; }
function openKind(){ ui.pq='kind';
  openSheet(`<div class="shh"><h2>How hands-on Spotter is</h2><button class="btn ghost sm" data-act="close">Close</button></div>
    <p class="note">Each one sets the parts around your workouts. You can still change any of them on Train.</p>${kindOpts(kindOf(),'kindset',cardioWhy().fatJob)}`); }
function openLife(){ ui.pq='life';
  openSheet(`<div class="shh"><h2>Your daily life</h2><button class="btn ghost sm" data-act="close">Done</button></div>
    <p class="note">How hard your body works before you train. One rough day? Use the check-in on Home instead.</p>${lifeSlider('pl',lifeOf(),S.prof.lifeT)}`); }
function startSetup(){ const p=S.prof, g=S.gear.sets[S.gear.def];
  ui.setup={i:0, legacy:!!p.legacy&&Object.keys(S.loadouts).length>0, keep:!!p.legacy&&Object.keys(S.loadouts).length>0,
    d:{kind:kindOf(),pfocus:pfocusOf(p),variety:varietyOf(p),life:lifeOf(p),lifeT:(p.lifeT||[]).slice(),sleep:p.sleep||'ok',move:p.move||'mix',eat:p.eat||'same',push:p.push||'',pull:p.pull||'',jog:p.jog||'',stress:p.stress||'mid',sport:p.sport||'none',tight:(p.tight||[]).slice(),mob:Object.assign({},p.mob),exp:p.exp,days:p.days,mins:p.mins,style:p.split&&p.split!=='custom'?p.split:'auto',custom:null,dayset:null,limits:p.limits.slice(),sex:p.sex,age:p.age,name:p.name||'',focus:(S.body.focus||[]).slice(),
      disc:p.disc&&Object.keys(p.disc).length? clone(p.disc): null, sports:clone(p.sports||{}), discO:p.discO||'', sportO:p.sportO||''},
    gear:Object.assign(clone(g),{id:g.id}), tpl: S.prof.done||S.prof.legacy? 'mine': '', dbOpen:false, bfOpen:false, bfMode:'pic', bf:S.body.bf||0, waistIn:S.body.waistIn||0, body:{hIn:S.body.hIn,lb:S.body.lb}}; render(); }
function viewSetup(){ const U=ui.setup, step=SETUP[U.i]||'start', d=U.d, n=SETUP.length;
  const pick=(f,map,sub)=>`<div class="bigopts">${Object.entries(map).map(([k,v])=>`<button class="bopt${d[f]===k?' on':''}" data-act="su" data-f="${f}" data-v="${k}"><b>${esc(v)}</b>${sub&&sub[k]?`<small>${esc(sub[k])}</small>`:''}</button>`).join('')}</div>`;
  const ch=(f,map)=>`<div class="chips big" role="group">${Object.entries(map).map(([k,v])=>`<button class="chip" data-act="su" data-f="${f}" data-v="${k}" aria-pressed="${d[f]===k}">${esc(v)}</button>`).join('')}</div>`;
  let body='';
  if(step==='welcome') body=loadFailCard()+`<div class="hello"><div class="hart">${scene()}<span class="mark" aria-hidden="true">${LOGO}</span></div><h1>Welcome to Spotter</h1>
    <p>Tell Spotter your focus, where you train, and how much time you've got. It builds each session fresh and coaches you through every rep.</p>
    ${U.legacy?'<p class="note">Your plan and every workout you\'ve logged are safe. A few quick questions help Spotter fit them to where you train.</p>':'<p class="note">About a minute, completely offline on this device. Change any answer later.</p><div class="lrow"><button class="btn ghost sm" data-act="suquick">Quick start with defaults</button><button class="btn ghost sm" data-act="bkopen">Restore a backup</button></div>'}</div>`;
  else if(step==='train'){
    body=`<h2>What's your main focus?</h2><p class="note">All safe moves for your equipment stay open. Your focus simply puts the best matches first.</p>
      <div class="bigopts">${Object.entries(PFOCUS).map(([k,x])=>`<button class="bopt${d.pfocus===k?' on':''}" data-act="su" data-f="pfocus" data-v="${k}" aria-pressed="${d.pfocus===k}"><b>${esc(x.n)}</b><small>${esc(x.s)}</small></button>`).join('')}</div>
      <p class="lbl">Session variety</p>
      <div class="seg sm wrap" role="group" aria-label="Variety dial">${Object.entries(VARIETY).map(([k,x])=>`<button data-act="su" data-f="variety" data-v="${k}" aria-pressed="${d.variety===k}">${esc(x.n)}</button>`).join('')}</div>
      <p class="note sm">${esc(VARIETY[d.variety||'balanced'].s)}</p>
      <details class="more"><summary>Play any sports or prefer stretching-only?</summary>
        <p class="lbl">Sports &amp; hobbies<small>Optional</small></p>
        <div class="chips sm spk">${Object.entries(SPORT).map(([k,x])=>`<button class="chip" data-act="suspt" data-k="${k}" aria-pressed="${!!(d.sports||{})[k]}">${esc(x.n)}</button>`).join('')}</div>
        <p class="lbl">Plan style</p>${kindOpts(d.kind,'sukind',false)}</details>`; }
  else if(step==='start'){
    body=`<h2>Where are you starting from?</h2><p class="note">Your best guess is fine. These set safe starting weights, reps, and cardio pace so the first week feels right.</p>
      <p class="lbl">Lifting experience</p>${ch('exp',EXPS)}
      <p class="lbl">Push-ups in a row, good form</p>${ch('push',PUSHES)}
      <p class="lbl">Pull-ups in a row, from a dead hang</p>${ch('pull',PULLS)}
      <p class="lbl">How long can you jog without stopping?</p>${ch('jog',JOGS)}
      <details class="more"><summary>Optional: quick movement check (hinge, squat, overhead)</summary>
        ${Object.entries(POS).map(([k,P])=>`<p class="lbl lq">${esc(P.n)}<small>${esc(P.q)}</small></p><div class="chips stack" role="group">${Object.entries(P.opt).map(([v,n])=>`<button class="chip" data-act="sumob" data-k="${k}" data-v="${v}" aria-pressed="${(d.mob||{})[k]===v}">${esc(n)}</button>`).join('')}</div>`).join('')}</details>`; }
  else if(step==='days') body=`<h2>Your weekly rhythm</h2>
    <p class="lbl">Tap the days you want to train</p>${daysPicker(d,'su')}
    <p class="note">${esc(styleNote(d,U.gear))}</p>${d.style==='custom'?'':restNote(buildPlan(Object.assign({},S.prof,d),cleanGearSet(U.gear.id,U.gear),d.focus,{style:d.style,dayset:d.dayset}),'sudset')}
    <p class="lbl">Minutes per workout</p>${minsSlider('su',d.mins)}
    <p class="lbl">How physical are your days?</p>${lifeSlider('su',d.life,d.lifeT)}`;
  else if(step==='gear'){ const g=U.gear; body=`<h2>Where will you train most?</h2><p class="note">This becomes your usual equipment. Add other places (like a hotel or park) any time from the menu.</p>
    <div class="tpls">${Object.entries(GEAR_PRESETS).map(([k,x])=>`<button class="tpl${U.tpl===k?' on':''}" data-act="supre" data-v="${k}">${loIcon(x)}<span><b>${esc(x.name)}</b><small>${esc(x.note)}</small></span></button>`).join('')}</div>
    ${U.tpl?`<h3 class="h3">What's in it</h3><p class="note">Tap anything that isn't right.</p><label class="field">Name<input id="sugname" maxlength="24" value="${esc(g.name)}"></label>${slotsHTML(g,'su',U.dbOpen,false)}`:''}`; }
  else if(step==='body'){ const bb=Object.assign({},S.body,{hIn:U.body.hIn,lb:U.body.lb,bfm:'est',bf:0}), pp=Object.assign({},S.prof,{sex:d.sex,age:d.age,exp:d.exp}), ps=picChoices(bb,pp), wU=S.unit==='kg'?'cm':'in';
    const wVal= U.waistIn? (S.unit==='kg'? Math.round(U.waistIn*2.54): U.waistIn): '';
    body=`<h2>About you &amp; your build</h2><p class="note">Helps size fueling targets, figures, and joint protection. Everything stays on this device.</p>
    <div class="bgrid sub">
      <label class="wide">First name<input id="suname" maxlength="20" autocomplete="given-name" value="${esc(d.name||'')}" placeholder="Optional, so the coach can greet you"></label>
      <label>Height${S.unit==='kg'? `<input id="subcm" type="number" inputmode="numeric" value="${Math.round(U.body.hIn*2.54)}">`:`<span class="two"><select id="suft" aria-label="Feet">${[4,5,6,7].map(n=>`<option${n===Math.floor(U.body.hIn/12)?' selected':''}>${n}</option>`).join('')}</select>ft<select id="suin" aria-label="Inches">${[...Array(12).keys()].map(n=>`<option${n===U.body.hIn%12?' selected':''}>${n}</option>`).join('')}</select>in</span>`}</label>
      <label>Weight (${unit()})<input id="sulb" type="number" inputmode="decimal" value="${fmt(toU(U.body.lb))}"></label>
      <label>Sex<select id="susex"><option value="">Rather not say</option><option value="m"${d.sex==='m'?' selected':''}>Male</option><option value="f"${d.sex==='f'?' selected':''}>Female</option><option value="x"${d.sex==='x'?' selected':''}>Another</option></select></label>
      <label>Age<input id="suage" type="number" inputmode="numeric" value="${d.age||''}" placeholder="Optional"></label></div>
    <div class="setl"><span>Units</span><div class="seg sm" role="group" aria-label="Units"><button data-act="unit" data-v="lb" aria-pressed="${S.unit==='lb'}">lb</button><button data-act="unit" data-v="kg" aria-pressed="${S.unit==='kg'}">kg</button></div></div>
    <p class="lbl">Which looks most like you?<small>Visual silhouette, no tools needed</small></p>
    <div class="bpics su">${ps.map(v=>fatPic(bb,pp,v,U.bfMode==='pic'&&U.bf===v,'subf')).join('')}</div>
    <button class="btn ghost sm" data-act="suexpbf">${U.bfOpen?'Hide waist &amp; manual %':'Prefer Waist measurement or manual %?'}</button>
    ${U.bfOpen? `<div class="subfx"><p class="note sm">Measure at belly-button level after a normal breath out—don't use your jeans tag.</p>
      <div class="bgrid"><label>Waist (${wU})<input id="suwaist" type="number" inputmode="decimal" step=".5" value="${wVal}" placeholder="${S.unit==='kg'?'86':'34'}"></label>
      <label>Or Body Fat %<input id="subfpct" type="number" inputmode="decimal" min="3" max="60" step=".5" value="${U.bfMode==='pct'&&U.bf?U.bf:''}" placeholder="Optional"></label></div></div>`:''}
    <p class="lbl">Anything to go easy on?<small>Optional</small></p>
    <div class="chips">${Object.entries(LIMITS).map(([k,l])=>`<button class="chip" data-act="sulim" data-v="${k}" aria-pressed="${d.limits.includes(k)}">${l.n}</button>`).join('')}</div>
    ${d.sex==='m'?'':`<details class="more"><summary>Cycle and life stage (optional)</summary>${lifeEd(d.life2||(d.life2=lifeDraft(S.prof)),'su')}</details>`}`; }
  else if(step==='ready'){ const g=cleanGearSet(U.gear.id,U.gear), P=buildPlan(Object.assign({},S.prof,d),g,d.focus,{style:d.style,custom:d.custom,dayset:d.dayset}), los=[...new Set(P.week.filter(Boolean))], v=weekVol(U.keep? S: P);
    ui.rebuilt=P;
    body=`<h2>${U.keep?'Your plan, fitted to your equipment':"Here's your plan"}</h2>
    <p class="note"><b>${esc(PFOCUS[d.pfocus||'strength'].n)}</b> · ${esc(VARIETY[d.variety||'balanced'].n)} variety</p>
    ${U.legacy?`<div class="bigopts two"><button class="bopt${U.keep?' on':''}" data-act="sukeep" data-v="1"><b>Keep my current plan</b><small>${esc(Object.values(S.loadouts).map(L=>L.name).join(', '))}, with weights fitted to your equipment</small></button><button class="bopt${U.keep?'':' on'}" data-act="sukeep" data-v="0"><b>Build me a new one</b><small>${esc(los.map(id=>P.loadouts[id].name).join(', '))}, based on your answers</small></button></div>`:''}
    ${U.keep?'':d.style!=='custom'? autoPreview(d,g): `<div class="pat sm">${DOW.map((n,i)=>`<div class="pchip${P.week[i]?' on':''}"><b>${n}</b><span>${esc(P.week[i]?P.loadouts[P.week[i]].name:'Rest')}</span></div>`).join('')}</div>
    ${d.style!=='custom'?'':los.map(id=>{ const L=P.loadouts[id], k=LOKIND(L.name); return `<details class="lod k-${k}"><summary><span class="kb">${esc(initials(L.name))}</span><b>${esc(L.name)}</b><span class="lom"><span class="xc">${plural(L.items.length,'exercise')}</span><span class="xc">${fullMins(L.items)} min</span></span><i class="chev" aria-hidden="true">›</i></summary>${exList(L.items)}</details>`; }).join('')}`}
    ${d.kind==='stretch'?'':(()=>{ const k=TGTO; TGTO=targetsFor(P,d.focus); try{ return readyLine(v,d); } finally{ TGTO=k; } })()}${coachCard(["I'll check in before each workout with what matters that day, and react to your sets as you log them."],1)}`; }
  const last=U.i===n-1, vis=SETUP.filter(s=>!suHidden(s,d)), vi=Math.max(0,vis.indexOf(step));
  return `<div class="setup"><div class="sutop">${U.i>0?`<button class="btn ghost sm" data-act="suback">Back</button>`:'<span></span>'}<span class="sustep">${U.i>0?`${vi} of ${vis.length-1}`:''}</span>${S.prof.done||U.legacy?'<button class="btn ghost sm" data-act="suskip">Skip</button>':'<span></span>'}</div>
    <div class="subody">${body}</div>
    <div class="sufoot"><button class="btn go" data-act="${last?'sudone':'sunext'}">${U.i===0?"Let's get started":last?'Start training':'Continue'}</button></div></div>`; }
// the end of setup: your answers tried out for real. The plan, and the first workout, are built with them in place
function autoPreview(d,g){ const keep={prof:S.prof,gear:S.gear,body:S.body,mode:S.mode};   // (your life stage from this step counts too: d.life2)
  try{ S.prof=Object.assign({},S.prof,{kind:d.kind==='custom'?'full':d.kind,pfocus:d.pfocus||'strength',variety:d.variety||'balanced',life:d.life,lifeT:(d.lifeT||[]).slice(),exp:d.exp,days:d.days,mins:d.mins,split:d.style,limits:d.limits,sex:d.sex,age:d.age,sleep:d.sleep,move:d.move,eat:d.eat,push:d.push||'',pull:d.pull||'',jog:d.jog||'',stress:d.stress||'mid',sport:trainSport(d),disc:clone(d.disc||discOf({kind:d.kind})),sports:clone(d.sports||{}),tight:(d.tight||[]).slice(),mob:Object.assign({},d.mob),mobAt:Object.keys(d.mob||{}).length?todayISO():S.prof.mobAt,dow:(d.dayset&&d.dayset.length? d.dayset: defaultDays(d)).slice()});
    if(d.life2&&d.sex!=='m') Object.assign(S.prof,lifeDraft(d.life2));
    S.gear={sets:Object.assign({},S.gear.sets,{[g.id]:g}),def:g.id}; S.body=Object.assign({},S.body,{focus:d.focus||[]}); S.mode='auto'; GENV++;
    const dows=trainDows(), seq=autoSeq(dows.length), t=todayISO(); let first=null; for(let k=0;k<8&&!first;k++){ const x=addD(t,k); if(genDay(x)) first=x; }
    if(d.kind==='stretch'){ let sd=null, sdD=''; for(let k=0;k<8&&!sd;k++){ sdD=addD(t,k); sd=stretchDay(sdD); }
      return `<p class="note">No workouts: your days are stretching and mobility, built fresh from how you move and what feels tight.</p>
      <div class="pat sm">${DOW.map((n,i)=>`<div class="pchip${dows.includes(i)?' on':''}"><b>${n}</b><span>${dows.includes(i)?'Stretch':'Rest'}</span></div>`).join('')}</div>
      ${sd?`<p class="note">Each one is about ${minsOf(itemsFor(sdD))} minutes: an easy walk, ${plural(sd.rx.mob.length,'mobility move')} and ${plural(sd.rx.str.length,'stretch')}.</p>`:''}`; }
    const A=first&&genDay(first), items=A? A.items: [];
    return `<p class="note">No fixed workouts. Spotter builds each one fresh from your sets, your recovery and the time and equipment you have that day.</p>
      <div class="pat sm">${DOW.map((n,i)=>{ const j=dows.indexOf(i); return `<div class="pchip${j>-1?' on':''}"><b>${n}</b><span>${j>-1?esc(ATYPES[seq[j]].n):'Rest'}</span></div>`; }).join('')}</div>
      ${A?`<details class="lod k-${ATYPE_G[A.type]}" open><summary><span class="kb">${esc(initials(A.name))}</span><b>${esc(first===t?'Today':nice(first,{weekday:'long'}))}: ${esc(A.name)}</b><span class="lom"><span class="xc">${plural(items.length,'exercise')}</span><span class="xc">${minsOf(withBlocks(first,items.map(x=>Object.assign({},x)),gearOf(first),null))} min</span></span><i class="chev" aria-hidden="true">›</i></summary>${exList(items)}</details>`:''}`; }
  catch(e){ console.error(e); return ''; }
  finally{ Object.assign(S,keep); GENV++; } }
function setupRead(){ const U=ui.setup; if(!U) return; const g=id=>$('#'+id);
  if(g('sugname')) U.gear.name=g('sugname').value.slice(0,24);
  if(g('sulb')){ const lb=fromU(parseFloat(g('sulb').value)); if(lb>=80&&lb<=450) U.body.lb=Math.round(lb*10)/10;
    if(g('subcm')){ const cm=+g('subcm').value; if(cm>=137&&cm<=229) U.body.hIn=Math.round(cm/2.54); } else U.body.hIn=(+g('suft').value)*12+(+g('suin').value);
    U.d.name=(g('suname')?g('suname').value:'').trim().slice(0,20); U.d.sex=g('susex').value; const a=Math.round(+g('suage').value); U.d.age= a>=13&&a<=100? a: 0; }
  if(g('suwaist')){ let w=parseFloat(g('suwaist').value); if(S.unit==='kg') w/=2.54; if(w>=20&&w<=70){ U.waistIn=Math.round(w*4)/4; U.bfMode='waist'; } }
  if(g('subfpct')){ const p=parseFloat(g('subfpct').value); if(p>=3&&p<=60){ U.bf=Math.round(p*10)/10; U.bfMode='pct'; } } }
function finishSetup(){ const U=ui.setup, d=U.d, u=snapshot();
  S.prof=Object.assign({},S.prof,{pfocus:d.pfocus||'strength',variety:d.variety||'balanced',life:d.life,lifeT:(d.lifeT||[]).slice(),sleep:d.sleep,move:moveOfLife(d.life||lifeOf(d)),eat:d.eat,push:d.push||'',pull:d.pull||'',jog:d.jog||'',stress:d.stress||'mid',sport:trainSport(d),disc:clone(d.disc||discOf({kind:d.kind})),sports:clone(d.sports||{}),discO:(d.discO||'').trim(),sportO:(d.sportO||'').trim(),...(d.life2&&d.sex!=='m'? lifeDraft(d.life2): {}),tight:(d.tight||[]).slice(),mob:Object.assign({},d.mob),mobAt:Object.keys(d.mob||{}).length?todayISO():S.prof.mobAt,exp:d.exp,days:d.days,mins:d.mins,split:d.style,limits:d.limits,sex:d.sex,age:d.age,name:d.name||'',done:1,
    dow:(d.dayset&&d.dayset.length? d.dayset: defaultDays(d)).slice()}); delete S.prof.legacy; S.mode= d.style==='custom'||U.keep? 'custom': 'auto';
  S.body.focus=d.focus; S.body.hIn=U.body.hIn;
  if(U.bfMode==='waist'&&U.waistIn){ S.body.bfm='waist'; S.body.waistIn=U.waistIn; }
  else if(U.bfMode==='pct'&&U.bf){ S.body.bfm='pct'; S.body.bf=U.bf; }
  else if(U.bf){ S.body.bfm='pic'; S.body.bf=U.bf; }
  if(Math.abs(U.body.lb-S.body.lb)>.01){ S.body.lb=U.body.lb; S.body.goal=U.body.lb; }
  const gid=S.gear.sets[U.gear.id]? U.gear.id: newId(); S.gear.sets[gid]=cleanGearSet(gid,U.gear); S.gear.def=gid;
  if(!Object.values(S.gear.sets).some(x=>!x.has.db&&!x.has.bench&&x.id!==gid)&&Object.keys(S.gear.sets).length<8){ const b=cleanGearSet('bwonly',GEAR_PRESETS.bw); if(!S.gear.sets.bwonly) S.gear.sets.bwonly=b; }
  // the kind of plan first (it sets cardio and stretching), so the plan is built from it
  if(!U.keep) applyKind(d.kind||'full');
  if(!U.keep) useBuilt(buildPlan(S.prof,S.gear.sets[gid],S.body.focus,{style:d.style,custom:d.custom,dayset:d.dayset}));
  BUILD=calcBuild(S.body,false); ui.setup=null; ui.view='today'; ui.date=todayISO(); ui.active=null; persist(); render(); window.scrollTo(0,0);
  toast(U.keep?'All set. Your plan now fits your equipment.':S.prof.kind==='stretch'&&S.mode==='auto'? 'Your stretching plan is ready.': S.mode==='auto'?"Spotter's plan is ready. Every workout is built fresh for you.":'Your plan is ready.',u); }

/* ---------- Top-Left Side Drawer (8 rows in 3 groups) ---------- */
function drawerHTML(){ const g=gearOf(todayISO()), pf=PFOCUS[pfocusOf()], vr=VARIETY[varietyOf()], dows=trainDows();
  const row=(r,ic,title,sub)=>`<button class="drow" data-act="drgo" data-r="${r}">${ico(ic)}<span><b>${esc(title)}</b><small>${esc(sub)}</small></span><i class="chev" aria-hidden="true">›</i></button>`;
  return `<div class="drpan" role="dialog" aria-modal="true" aria-label="Menu">
    <div class="drhd"><div class="brand">${LOGO}Spotter</div><button class="iconb sm" data-act="drawer-close" aria-label="Close menu">${ico('x')}</button></div>
    <div class="drbody">
      ${appView().menu.training? `<section class="drgrp"><h4>Training Setup</h4>
        ${row('gear','home','Equipment & Loadouts',`${g.name} · ${plural(Object.keys(S.gear.sets).length,'setup')}`)}
        ${row('focus','spark','Focus & Variety',`${pf.n} · ${vr.n}`)}
        ${row('sched','cal','Weekly Schedule & Mode',`${plural(dows.length,'day')} · ${S.prof.mins||30} min · ${AUTO()?"Spotter's plan":'Build my own'}`)}
      </section>`: ''}
      <section class="drgrp"><h4>Body &amp; Safety</h4>
        ${row('body','body','Body & Measurements',`${hTxt(S.body.hIn)} · ${fmt(toU(S.body.lb))} ${unit()}`)}
        ${row('safety','heart','Limits, Age & Adaptive Modes',`${(S.prof.limits||[]).length? plural(S.prof.limits.length,'limit'): 'No joint limits'} · ${inclusiveLine()!=='Standard'? inclusiveLine(): lifeLine()}`)}
      </section>
      <section class="drgrp"><h4>App Settings</h4>
        ${row('prefs','gear','Display & Coaching Preferences',`${S.unit} · Rest ${restLab().toLowerCase()}`)}
        ${row('data','list','Data, Backups & Restore','Stored locally on this device')}
        ${row('about','leaf','About & Wellness Disclaimer','Offline-first · General wellness')}
      </section>
    </div></div>`; }
function openDrawer(){ const el=$('#drawer'); if(!el) return; ui.drawer=true; el.innerHTML=drawerHTML(); el.hidden=false; document.body.style.overflow='hidden'; const b=$('.menub'); if(b) b.setAttribute('aria-expanded','true'); const c=$('[data-act=drawer-close]',el); c&&c.focus({preventScroll:true}); }
function closeDrawer(){ const el=$('#drawer'); ui.drawer=false; if(!el||el.hidden) return; el.hidden=true; el.innerHTML=''; if($('#sheet').hidden) document.body.style.overflow=''; const b=$('.menub'); if(b) b.setAttribute('aria-expanded','false'); }
function openDrawerRoute(r){ closeDrawer();
  if(r==='gear'){ ui.loSel=gearOf(ui.date).id; ui.loFrom=ui.view==='loadouts'?ui.loFrom:ui.view; ui.loDb=false; go('loadouts'); }
  else if(r==='focus'){ openTrain(); }
  else if(r==='sched'){ openSchedSheet(); }
  else if(r==='body'){ openBodySheet(); }
  else if(r==='safety'){ openSafetySheet(); }
  else if(r==='prefs'){ openDisplayPrefs(); }
  else if(r==='data'){ openDataSheet(); }
  else if(r==='about'){ openAboutSheet(); } }
function openSchedSheet(){ const dows=trainDows(), sp=S.prof.split in SPLITN? S.prof.split: 'auto';
  openSheet(`<div class="shh"><h2>Weekly Schedule &amp; Mode</h2><button class="btn ghost sm" data-act="close">Done</button></div>
    <p class="lbl">Plan mode</p>
    <div class="seg sm wrap" role="group" aria-label="Plan mode"><button data-act="mode" data-v="auto" aria-pressed="${AUTO()}">Spotter's plan</button><button data-act="mode" data-v="custom" aria-pressed="${!AUTO()}">Build my own</button></div>
    <p class="note sm">${AUTO()?'Spotter builds each session fresh from your recovery, logs, and time.':'You build named workouts and place them on days of the week.'}</p>
    <p class="lbl">Training days</p>
    <div class="dowpick sm" role="group" aria-label="Training days">${DOW.map((n,i)=>`<button data-act="adow" data-v="${i}" aria-pressed="${dows.includes(i)}">${n.slice(0,2)}</button>`).join('')}</div>
    <p class="lbl">Minutes per workout</p>${minsSlider('amins',S.prof.mins||30)}
    <p class="lbl">How to split the week</p>
    <div class="chips sm" role="group" aria-label="Split">${Object.entries(SPLITN).map(([k,n])=>`<button class="chip" data-act="asplit" data-v="${k}" aria-pressed="${sp===k}">${n}</button>`).join('')}</div>
    <label class="tgl"><input type="checkbox" data-act="l4"${S.light.every4?' checked':''}><span><b>Every 4th week lighter</b><small>3 building weeks, then 1 recovery week</small></span></label>
    <p class="lbl">Your daily life</p>${lifeSlider('pl',lifeOf(),S.prof.lifeT)}`); }
function openBodySheet(){ const p=S.prof, b=S.body;
  openSheet(`<div class="shh"><h2>Body &amp; Measurements</h2><button class="btn ghost sm" data-act="close">Done</button></div>
    <p class="note">Sets your figures, fueling targets, and progress estimates. Everything stays on this device.</p>
    <div class="zrows buildc pfields">
      <label class="zrow pf"><b>First name</b><input id="bname" maxlength="20" autocomplete="given-name" value="${esc(p.name||'')}" placeholder="So the coach can greet you"></label>
      <label class="zrow pf"><b>Height</b>${S.unit==='kg'? `<span class="two"><input id="bcm" type="number" inputmode="numeric" min="137" max="229" value="${Math.round(b.hIn*2.54)}">cm</span>`:
        `<span class="two"><select id="bft" aria-label="Feet">${[4,5,6,7].map(n=>`<option${n===Math.floor(b.hIn/12)?' selected':''}>${n}</option>`).join('')}</select>ft<select id="bin" aria-label="Inches">${[...Array(12).keys()].map(n=>`<option${n===b.hIn%12?' selected':''}>${n}</option>`).join('')}</select>in</span>`}</label>
      <label class="zrow pf"><b>Weight</b><span class="two"><input id="blb" type="number" inputmode="decimal" value="${fmt(toU(b.lb))}">${unit()}</span></label>
      <label class="zrow pf"><b>Sex</b><select id="bsex"><option value="">Rather not say</option><option value="m"${p.sex==='m'?' selected':''}>Male</option><option value="f"${p.sex==='f'?' selected':''}>Female</option><option value="x"${p.sex==='x'?' selected':''}>Another</option></select></label>
      <label class="zrow pf"><b>Age</b><input id="bage" type="number" inputmode="numeric" min="13" max="100" value="${p.age||''}" placeholder="Optional"></label></div>
    <div class="zrows"><button class="zrow prow" data-act="safetyopen"><span class="zi"><b>Senior, Teen &amp; Adaptive Modes</b><small>${esc(inclusiveLine(p))} · Tap to customize modes or joint limits</small></span><i class="chev" aria-hidden="true">›</i></button></div>
    <div class="lrow"><button class="btn mint" data-act="gohealthbuild">Edit body fat &amp; build on Health</button></div>`); }
function openSafetySheet(){ const p=S.prof, age=+p.age||0, teenAuto=age>=13&&age<=17, tOn=teenOn(p), sOn=seniorOn(p), ad=adaptOf(p), side=p.adaptSide==='l'?'l':'r';
  openSheet(`<div class="shh"><h2>Limits, Age &amp; Adaptive Modes</h2><button class="btn ghost sm" data-act="close">Done</button></div>
    <p class="note">Tell Spotter what to protect or adapt. Safe swaps happen automatically.</p>
    <div class="zrows">
      ${pqRow('limits')}
      ${pqRow('tight')}
      <button class="zrow prow" data-act="mobopen"><span class="zi"><b>How you move</b><small>Hinge, squat and overhead checks</small></span><i class="chev" aria-hidden="true">›</i></button>
      <button class="zrow prow" data-act="stageopen"><span class="zi"><b>Women's health &amp; life stage</b><small>${esc(lifeLine())}</small></span><i class="chev" aria-hidden="true">›</i></button>
    </div>
    <p class="lbl">Age &amp; longevity modes</p>
    <label class="tgl"><input type="checkbox" data-act="teenmode"${tOn?' checked':''}${teenAuto?' disabled':''}><span><b>Teen Mode (ages 13–17)</b><small>${teenAuto?'Auto-active for ages 13–17: controlled rep ranges (8–15), technique-first progression, and growth-safe fueling.':'Controlled rep ranges (8–15), technique-first progression, and growth-safe fueling (no weight-loss deficits).'}</small></span></label>
    <label class="tgl"><input type="checkbox" data-act="seniormode"${sOn?' checked':''}><span><b>Senior / Longevity Mode (60+ or opt-in)</b><small>${age>=60?'Suggested for 60+: controlled tempo, longer joint warm-ups, and a brief balance primer. Respects your training experience.':'Controlled tempo, longer warm-ups, and a brief balance primer while respecting your experience level.'}</small></span></label>
    <p class="lbl">Adaptive training mode</p>
    <div class="chips sm" role="group" aria-label="Adaptive mode">${Object.entries(ADAPT_N).map(([k,n])=>`<button class="chip" data-act="adaptset" data-v="${k}" aria-pressed="${ad===k}">${esc(n)}</button>`).join('')}</div>
    ${ad==='seated'?'<p class="note sm">Upper-body &amp; core training from a seated position. Weekly targets focus on upper body and core so lower-body muscles never show false warnings.</p>':''}
    ${ad==='one_arm'||ad==='one_leg'?`<div class="setl"><span>Training side<small>${ad==='one_arm'?'Unilateral upper-body moves log cleanly as single-side':'Unilateral lower-body moves log cleanly as single-side'}</small></span><div class="seg sm" role="group" aria-label="Training side"><button data-act="adaptside" data-v="l" aria-pressed="${side==='l'}">Left</button><button data-act="adaptside" data-v="r" aria-pressed="${side==='r'}">Right</button></div></div>`:''}
    <label class="tgl"><input type="checkbox" data-act="impactov"${p.impactOv?' checked':''}><span><b>Allow higher-impact cardio &amp; jumps</b><small>Overrides the automatic joint-friendly low-impact default (respects knee/back limits and Bone-Caution)</small></span></label>
    <p class="note sm">${esc(PAIN_RULE)}</p>`); }
function openDisplayPrefs(){
  openSheet(`<div class="shh"><h2>Display &amp; Coaching Preferences</h2><button class="btn ghost sm" data-act="close">Done</button></div>
    <p class="lbl">What you use Spotter for</p><div class="chips sm" role="group" aria-label="What you use Spotter for">${Object.entries(APPFOCI).map(([k,n])=>`<button class="chip" data-act="appfocus" data-v="${k}" aria-pressed="${(S.appFocus||'both')===k}">${n}</button>`).join('')}</div>
    <div class="setl"><span>Units</span><div class="seg sm" role="group" aria-label="Units"><button data-act="unit" data-v="lb" aria-pressed="${S.unit==='lb'}">lb</button><button data-act="unit" data-v="kg" aria-pressed="${S.unit==='kg'}">kg</button></div></div>
    <div class="setl"><span>Rest between sets<small>Big lifts ~${restSec({m:{quads:1,glutes:1},type:'reps'})}s, smaller moves ~${restSec({m:{biceps:1},type:'reps'})}s</small></span><span class="stepper"><button data-act="rest" data-d="-15" aria-label="Less rest">${PM(-1)}</button><output>${restLab()}</output><button data-act="rest" data-d="15" aria-label="More rest">${PM(1)}</button></span></div>
    <label class="tgl"><input type="checkbox" data-act="sound"${S.sound?' checked':''}><span><b>Sounds</b><small>Countdowns, rest, side changes and moving between moves</small></span></label>
    ${teenOn()? '': `<label class="tgl"><input type="checkbox" data-act="calest"${S.prof.showCalorieEstimates!==0?' checked':''}><span><b>Calorie estimates</b><small>From your weight and the time you spend working, rests left out</small></span></label>`}
    <label class="tgl"><input type="checkbox" data-act="geartips"${S.prof.showGearTips!==0?' checked':''}><span><b>Gear ideas</b><small>One at a time on the Equipment page, when something would really help</small></span></label>
    <div class="zrows">
      <button class="zrow prow" data-act="kindopen"><span class="zi"><b>Coaching style</b><small>${esc(KINDS[kindOf()].n)}</small></span><i class="chev" aria-hidden="true">›</i></button>
      ${pqRow('exp')}${pqRow('push')}${pqRow('pull')}${pqRow('jog')}
      ${pqRow('sleep')}${pqRow('stress')}${pqRow('eat')}${pqRow('pro')}
      <button class="zrow prow" data-act="prefs" data-k="like"><span class="zi"><b>Favorite moves</b><small>${(n=>n?plural(n,'move'):'None yet')(Object.keys(S.pref.like).length)}</small></span><i class="chev" aria-hidden="true">›</i></button>
      <button class="zrow prow" data-act="prefs" data-k="no"><span class="zi"><b>Moves set aside</b><small>${(n=>n?plural(n,'move'):'None')(Object.keys(S.pref.no).length)}</small></span><i class="chev" aria-hidden="true">›</i></button>
    </div>
    <div class="lrow"><button class="btn ghost" data-act="resetup">Run setup again</button></div>`); }
function openDataSheet(){ const n=Object.keys(S.progress).filter(d=>logCount(S.progress[d])).length;
  openSheet(`<div class="shh"><h2>Data, Backups &amp; Restore</h2><button class="btn ghost sm" data-act="close">Done</button></div>
    <p class="note">${esc(syncMsg)} You have ${plural(n,'logged workout')} saved on this device.</p>
    <p class="note sm">Spotter has no server and no account. Download a backup file before clearing browser storage or moving to a new phone.</p>
    <div class="lrow"><button class="btn mint" data-act="bkdown">Download a backup</button><button class="btn ghost" data-act="bkopen">Restore a backup</button></div>`); }
function openAboutSheet(){
  openSheet(`<div class="shh"><h2>About &amp; Wellness Disclaimer</h2><button class="btn ghost sm" data-act="close">Close</button></div>
    <div class="aboutb">
      <h4>100% local &amp; offline</h4>
      <p>Everything you log in Spotter stays in your browser on this device. There is no server, no account, and no tracking. It works completely offline once loaded.</p>
      <h4>General wellness, not medical advice</h4>
      <p>Spotter offers general fitness coaching and nutrition estimates based on published exercise science. It is not medical advice, diagnosis, or physical therapy.</p>
      <p>${esc(PAIN_RULE)}</p>
      <p>If you are pregnant, recovering after birth, managing bone loss, or have a medical condition, check with your doctor, midwife, or physical therapist before changing how you train.</p>
    </div>`); }
