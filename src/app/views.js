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
// two more filters sit in front of the muscle families: your favorites, and the moves you've set aside (or that don't suit you
// this week). In those, each row has its own undo, and what your equipment can do doesn't hide anything
const LIBOWN={fav:()=>Object.keys((S.pref||{}).like||{}), no:()=>prefNo()};
function ownRow(id,k,g,lim){ return `<div class="ownr">${exRow(id,g,lim)}<button class="btn sm ghost" data-act="prefrm" data-k="${k}" data-ex="${id}">${k==='no'?'Bring back':'Remove'}</button></div>`; }
function libResults(){ const g=gearOf(todayISO()), lim=limSet(), own=LIBOWN[ui.libG];
  if(own){ const L=own().filter(id=>EX[id]&&libMatch(id,ui.libQ)); return L.length? `<section class="lfam"><p class="note">${ui.libG==='no'?'Spotter leaves these out of every workout.':'Spotter picks these first when they fit.'}</p><div class="lown">${L.map(id=>ownRow(id,ui.libG,g,lim)).join('')}</div></section>`
    : `<p class="empty">${ui.libQ? 'None of them match that.': ui.libG==='no'? 'Nothing is left out. When you swap an exercise out, you can ask Spotter not to pick it again.': 'No favorites yet. When you swap an exercise, or finish a workout, you can mark one to see more often.'}</p>`; }
  const preg=pregOn(S.prof), ids=Object.keys(EX).filter(id=>libMatch(id,ui.libQ)&&(!ui.libG||libFam(id)===ui.libG)&&(ui.libAll||avail(id,g))&&!(preg&&(HEATX.includes(id)||COLDX.includes(id))));
  if(!ids.length) return `<p class="empty">No exercises match${ui.libAll?'':` with ${esc(g.name)}`}.${ui.libAll?'':' <button class="btn sm ghost" data-act="liball">Show everything</button>'}</p>`;
  return LFAM.map(([f,n])=>{ const list=ids.filter(id=>libFam(id)===f); if(!list.length) return '';
    if(['warm','cardio','cool'].includes(f)) return `<section class="lfam f-${f}"><h2>${n}<small>${list.length}</small></h2><div class="lmus lph"><div class="lgrid">${list.map(id=>exRow(id,g,lim)).join('')}</div></div></section>`;
    const ms=MKEYS.filter(m=>GRP(m)===f).sort((a,b)=>mcol(b)-mcol(a));
    return `<section class="lfam f-${f}"><h2>${n}<small>${list.length}</small></h2>${ms.map(m=>{ const L=list.filter(id=>mainM(id)===m); if(!L.length) return '';
      return sect(`${esc(MUSCLES[m].name)} <small>${L.length}</small>`,`<div class="lmus" style="${mStyle(m)}"><div class="lgrid">${L.map(id=>exRow(id,g,lim)).join('')}</div></div>`,esc(splitNote(MUSCLES[m].fn).h)); }).join('')}</section>`; }).join(''); }
function viewExercises(){ const g=gearOf(todayISO()), n=k=>LIBOWN[k]().filter(id=>EX[id]).length, own=(k,lab)=>`<button class="chip" data-act="libg" data-g="${k}" aria-pressed="${ui.libG===k}">${ico(k==='fav'?'star':'minus')}${lab}${n(k)?` <small>${n(k)}</small>`:''}</button>`;
  return `<header class="phd"><h1>Exercises</h1><p class="meta">${Object.keys(EX).length} exercises. Tap one to see how it's done.</p></header>
    <div class="libbar"><input class="search" id="lq" type="search" placeholder="Search by name or muscle" aria-label="Search exercises" value="${esc(ui.libQ)}"></div>
    <div class="chips libf" role="group" aria-label="Show" data-keepx="libf"><button class="chip" data-act="libg" data-g="" aria-pressed="${!ui.libG}">All</button>${own('fav','Favorites')}${own('no','Left out')}${LFAM.map(([k,n2])=>`<button class="chip lc f-${k}" data-act="libg" data-g="${k}" aria-pressed="${ui.libG===k}">${n2}</button>`).join('')}</div>
    ${LIBOWN[ui.libG]?'':`<label class="tgl inline"><input type="checkbox" data-act="libfit"${ui.libAll?'':' checked'}><span><b>Only what I can do with ${esc(g.name)}</b></span></label>`}
    <div id="lres">${libResults()}</div>`; }

/* ---------- the full guide for one exercise ---------- */
function stepUs(id){ const an=EX[id].anim, n=(EX[id].steps||[]).length; if(an.stepU) return an.stepU.slice(0,n); if(an.loop||n===1) return [0]; return an.M? [0,.5,1]: [0,1]; }
// your history with one exercise: best set, a trend line and the last few sessions
function histHTML(id){ const t=liftTrends().find(x=>x.e===id)||null; let pts=t? t.pts: null;
  if(!pts){ for(const d of Object.keys(S.progress).sort()){ const l=S.progress[d].l; if(!l) continue; for(const k in l) for(const x of l[k]) if(x.e===id&&didSet(x)){ pts=[{d,s:strengthOf(x),x}]; break; } if(pts) break; } }
  if(!pts) return '';
  const bst=pts.reduce((p,q)=>q.s>p.s?q:p), up=pts.length>1? bst.s/pts[0].s-1: 0;
  return `<section class="hist"><h3 class="h3">Your history with this exercise</h3><div class="hsum"><div><b>${esc(bestTxt(bst.x))}</b><small>best set · ${esc(nice(bst.d,{month:'short',day:'numeric'}))}</small></div>${pts.length>1?`<div><b>${up>.005?'+'+Math.round(up*100)+'%':'Steady'}</b><small>since ${esc(nice(pts[0].d,{month:'short',day:'numeric'}))}</small></div>${spark(pts)}`:''}</div>
    <ul class="hlist">${pts.slice(-5).reverse().map(p=>`<li><span>${esc(nice(p.d,{weekday:'short',month:'short',day:'numeric'}))}</span><b>${esc(bestTxt(p.x))}</b></li>`).join('')}</ul></section>`; }
function guideLadderHTML(id){ const tm=typeof treeMeta==='function'? treeMeta(id): null; if(!tm) return '';
  const ut=treeUnlockTxt(id);
  return `<div class="tladder"><div class="tlhd"><span class="tbadge">${esc(treeBadge(id))}</span>${ut&&tm.next?`<small>Next step target: ${esc(ut)}</small>`:''}</div>
    <div class="tlbtns">${tm.prev?`<button class="tlbtn" data-guide="${tm.prev}"><span>Easier step</span><b>← ${esc(EX[tm.prev].name)}</b></button>`:''}${tm.next?`<button class="tlbtn" data-guide="${tm.next}"><span>Harder step</span><b>${esc(EX[tm.next].name)} →</b></button>`:''}</div></div>`; }
function openGuide(id){
  const ex=EX[id]; if(!ex) return; const d=todayISO(), r=planOf(d), g=gearOf(d), ok=avail(id,g), lim=limSet().has(id);
  const chips=Object.entries(ex.m).sort((a,b)=>b[1]-a[1]).map(([m,w])=>`<span class="mchip" style="${mStyle(m)}">${esc(MUSCLES[m].name)} <small>${w>=1?'main':w>=.5?'helps':'minor'}</small></span>`).join('');
  const inToday= r.L&&itemsFor(d).some(x=>x.ex===id);
  const adds= ex.warm? '': `<div class="gadd">${!ok?`<p class="note">Not possible with ${esc(g.name)}. It needs ${esc(listJoin(gearNeed(id)))}.</p>`:''}${lim?'<p class="note">You marked a limit this exercise can aggravate. Go light, and skip it if it hurts.</p>':''}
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
    ['pb3','Getting stronger','Set a personal record on 3 different exercises',Math.min(3,pbs),3,'up'],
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
    for(const id in l) for(const x of l[id]){ if(!EX[x.e]||EX[x.e].warm) continue; const s=strengthOf(x), bk=bestKey(x), b=B[bk];
      if(!b){ B[bk]={e:x.e,x,d,s,first:s,ups:0}; } else if(s>b.s+.01){ b.x=x; b.d=d; b.s=s; b.ups++; } } }
  return Object.values(B).sort((a,b)=>b.d.localeCompare(a.d)); }
const bestTxt=x=> x.lv? `Level ${x.lv} × ${x.r}`: x.s!=null? `${x.s} sec`: x.w>0? `${wDisp(x.w)} × ${x.r}`: `${x.r} reps${withTxt(x)? ` · ${withTxt(x)}`: ''}`;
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
    for(const id in l) for(const x of l[id]){ if(!EX[x.e]||EX[x.e].warm||!didSet(x)) continue; const v=strengthOf(x), k=bestKey(x);
      if(best[k]!=null&&v>best[k]+.01&&d>=a) hits.add(x.e+d); if(best[k]==null||v>best[k]) best[k]=v; } }
  return hits.size; }
// your best set each session, per exercise, for the lifts you've done at least twice
function liftTrends(){ const T={};
  for(const d of Object.keys(S.progress).sort()){ const l=S.progress[d].l; if(!l) continue; const day={};
    for(const id in l) for(const x of l[id]){ if(!EX[x.e]||EX[x.e].warm||!didSet(x)) continue; const v=strengthOf(x); if(!day[x.e]||v>day[x.e].s) day[x.e]={s:v,x}; }
    for(const e in day) (T[e]=T[e]||{e,pts:[]}).pts.push({d,s:day[e].s,x:day[e].x}); }
  // (only the sessions counted the way the last one was: a level isn't a weight, and a band isn't just reps)
  for(const t of Object.values(T)){ const k=bestKey(t.pts[t.pts.length-1].x); t.pts=t.pts.filter(q=>bestKey(q.x)===k); }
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
    <ul class="whyl"><li>${ico('chart')}<div><b>Weekly sets</b><span>${esc(base)}</span></div></li>${w.map(([i,h,t])=>`<li>${ico(i)}<div><b>${esc(h)}</b><span>${esc(t)}</span></div></li>`).join('')}</ul>
    <p class="note">Changed an answer? Rebuild to fit your plan to it. Your logged workouts stay.</p><button class="btn ghost" data-act="rebuild">Rebuild my plan</button></section>`; }
const hTxt=h=> S.unit==='kg'? Math.round(h*2.54)+' cm': `${Math.floor(h/12)} ft ${h%12} in`;
/* the top of Profile: you, at a glance, as a scoreboard */
/* Profile: every answer as one row (the question, and your answer under it), grouped the way the Exercises page groups
   moves. Tapping a row opens its choices with a line on what the answer changes. */
const PQS={
  exp:{h:'Lifting experience', s:'Newer lifters start with fewer sets and simpler exercises.', map:()=>EXPS},
  push:{h:'Push-ups in a row', s:'Good form, chest close to the floor. Picks your pressing exercises and how many reps they start at.', map:()=>PUSHES},
  pull:{h:'Pull-ups in a row', s:'From a dead hang, chin over the bar. Picks your back exercises and how many reps they start at.', map:()=>PULLS},
  jog:{h:'How long can you jog without stopping?', r:'Jogging without a stop', s:'Sets how hard your cardio gets.', map:()=>JOGS},
  hinge:{h:POS.hinge.n, s:POS.hinge.q, map:()=>POS.hinge.opt, get:()=>mobOf(null,'hinge'), mob:1},
  squat:{h:POS.squat.n, s:POS.squat.q, map:()=>POS.squat.opt, get:()=>mobOf(null,'squat'), mob:1},
  ovh:{h:POS.ovh.n, s:POS.ovh.q, map:()=>POS.ovh.opt, get:()=>mobOf(null,'ovh'), mob:1},
  focus:{h:'Muscles to bring up', s:'Each gets about 15% more sets a week.', multi:1, act:'focus-t', key:'f', cur:()=>S.body.focus||[], map:()=>FOCUS_N},
  tight:{h:'Tight spots', s:'Their stretches go into cool-downs and rest days.', multi:1, act:'ptight', key:'v', cur:()=>S.prof.tight||[], map:()=>Object.fromEntries(Object.entries(TIGHT).map(([k,v])=>[k,v.n]))},
  limits:{h:'Go easy on', s:'Exercises that load these are swapped for gentler ones.', multi:1, act:'plim', key:'v', cur:()=>S.prof.limits||[], map:()=>Object.fromEntries(Object.entries(LIMITS).map(([k,l])=>[k,l.n]))},
  sleep:{h:'Sleep on most nights', s:'Muscle is built while you sleep, so short nights mean slightly fewer sets.', map:()=>SLEEPS},
  stress:{h:'Stress lately', s:'Stress uses up the same recovery as training.', def:'mid', map:()=>STRESS},
  move:{h:'Your day', s:'Sitting a lot adds mobility work and a little cardio.', map:()=>MOVES},
  sport:{h:'Other sports or hard activity', s:'Counts toward your cardio and recovery.', def:'none', map:()=>SPORTS},
  eat:{h:'Eating right now', s:'Sets your food targets and how fast the plan expects you to change.', map:()=>EATS},
  pro:{h:'Protein at most meals', s:'The building block for muscle.', map:()=>PROS},
  cardio:{h:'Cardio', s:'Spotter sets the amount from your answers. Change it if you like.', def:'auto', map:()=>CARDS},
  stretch:{h:'Stretches to cool down', s:'A few minutes for the muscles you just worked.', map:()=>({1:'On',0:'Off'}), get:()=>String(S.prof.stretch===0?0:1)}};
const pqVal=k=>{ const q=PQS[k], m=q.map(); if(q.multi){ const c=q.cur().filter(x=>m[x]); return c.length? listJoin(c.map(x=>m[x])): 'None'; }
  const v= q.get? q.get(): (S.prof[k]||q.def); return m[v]||(q.mob?'Not checked yet':'Not set'); };
const pqRow=k=>`<button class="zrow prow" data-act="pq" data-q="${k}"><span class="zi"><b>${esc(PQS[k].r||PQS[k].h)}</b><small>${esc(pqVal(k))}</small></span><i class="chev" aria-hidden="true">›</i></button>`;
function openPQ(k){ const draft=['limits','focus'].includes(k); if(draft) editStart(); const q=PQS[k], m=q.map(), cur= q.multi? q.cur(): (q.get? q.get(): (S.prof[k]||q.def)); ui.pq=k;
  const opts=Object.entries(m).map(([v,n])=>{ const on= q.multi? cur.includes(v): String(cur)===String(v);
    const extra= k==='limits'&&on&&LIMIT_FACTS[v]? `<small>Left out: ${esc(LIMIT_FACTS[v].avoid)}. Built up: ${esc(LIMIT_FACTS[v].build)}</small>`: '';
    return `<button class="opt${on?' on':''}" ${q.multi? `data-act="${q.act}" data-${q.key}="${v}"`: `data-act="pqset" data-f="${k}" data-v="${v}"`} aria-pressed="${on}"><span><b>${esc(n)}</b>${extra}</span>${on?`<em>${ico('check')}</em>`:''}</button>`; }).join('');
  openSheet(`<div class="shh"><h2>${esc(q.h)}</h2>${draft?'':`<button class="btn ghost sm" data-act="close">${q.multi?'Done':'Close'}</button>`}</div>
    <p class="note">${esc(q.s)}${q.multi?' Pick any that fit.':''}</p><div class="optl">${opts}</div>
    ${k==='limits'?`<p class="note">${esc(PAIN_RULE)} This is general guidance, not medical advice.</p>`:''}
    ${k==='cardio'? (()=>{ const C=cardioWhy(); return `<div class="rinfo${C.fatJob?' rk':''}">${ico('heart')}<p>${C.fatJob? `<b>Cardio is doing a job for you.</b> With fat to lose, your plan has about ${C.wk} minutes a week. Less or off is fine, but fat comes off slower. If it's the effort you mind, rate a workout's cardio as too much and pick easier: steady instead of bursts.`: `<b>You're lean,</b> so cardio here is mostly for your heart. Less is fine.`}</p></div>`; })(): ''}
    ${q.mob?`<p class="note">Any answer but the first swaps the exercises that need this position for ones you can do now, adds the stretches or strength work that make it easier, and asks you to check again in three weeks.</p>`:''}${draft?impactBar():''}`,()=>openPQ(k)); }
// the three movement checks in one sheet (for anyone who set up before they existed)
function openMob(){ ui.pq='mob'; const m=S.prof.mob||{};
  openSheet(`<div class="shh"><h2>Mobility Check</h2><button class="btn ghost sm" data-act="close">Done</button></div>
    <p class="note">Try each one for a second. Spotter picks exercises you can get into today, and adds the stretches or strength work that make the rest easier.</p>
    ${Object.entries(POS).map(([k,P])=>`<p class="lbl lq">${esc(P.n)}<small>${esc(P.q)}</small></p><div class="chips stack" role="group">${Object.entries(P.opt).map(([v,n])=>`<button class="chip" data-act="pmob" data-k="${k}" data-v="${v}" aria-pressed="${m[k]===v}">${esc(n)}</button>`).join('')}</div>`).join('')}`,openMob); }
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
  if(!d||typeof d!=='object'||!d.prof||!d.progress) return bad("That isn't a Spotter backup. Download one from the Menu, in Data, Backups & Restore, in the copy that has your data.");
  const was={S, err:LOADERR, raw:readRaw(KEY), rescue:readRaw(KEY+':rescue'), build:BUILD};
  HOLDSAVE=true;
  try{ S=sanitize(d); if(S.mode==='new') migrateMode(); S.prof.done=S.prof.done||1; }
  catch(e){ HOLDSAVE=false; S=was.S; return bad("That backup couldn't be read. Download a fresh one from the copy that has your data and try again."); }
  HOLDSAVE=false; LOADERR=null; dropRescue();
  BUILD=calcBuild(S.body,false); ui.setup=null; claimUnlocks(); applyLook(); persist(); ui.date=todayISO(); go('today');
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
    if(newAge>=60&&prevAge<60) toast('Age updated. Senior Mode is on, and your workouts match it.');
    else if(newAge>=13&&newAge<=17&&!(prevAge>=13&&prevAge<=17)) toast('Age updated. Teen Mode is on: 8 to 15 reps, and food for growing.');
    else toast('Age updated. Workouts you haven\'t started are up to date.');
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
  openSheet(`<div class="shh"><h2>Coaching style</h2><button class="btn ghost sm" data-act="close">Close</button></div>
    <p class="note">Each one sets the parts around your workouts. You can still change any of them in Weekly Schedule &amp; Mode.</p>${kindOpts(kindOf(),'kindset',cardioWhy().fatJob)}`,openKind); }
function openLife(){ ui.pq='life';
  openSheet(`<div class="shh"><h2>Daily activity level</h2><button class="btn ghost sm" data-act="close">Done</button></div>
    <p class="note">How hard your body works before you train. One rough day? Use the check-in on Home instead.</p>${lifeSlider('pl',lifeOf(),S.prof.lifeT)}`,openLife); }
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
    body=`<h2>What's your main focus?</h2><p class="note">Every safe exercise for your equipment stays open. Your focus puts the best matches first.</p>
      <div class="bigopts">${Object.entries(PFOCUS).map(([k,x])=>`<button class="bopt${d.pfocus===k?' on':''}" data-act="su" data-f="pfocus" data-v="${k}" aria-pressed="${d.pfocus===k}"><b>${esc(x.n)}</b><small>${esc(x.s)}</small></button>`).join('')}</div>
      <p class="lbl">Session variety</p>
      <div class="seg sm wrap n3" role="group" aria-label="Variety dial">${Object.entries(VARIETY).map(([k,x])=>`<button data-act="su" data-f="variety" data-v="${k}" aria-pressed="${d.variety===k}">${esc(x.n)}</button>`).join('')}</div>
      <p class="note sm">${esc(VARIETY[d.variety||'balanced'].s)}</p>
      <details class="more"><summary>Play any sports or prefer stretching-only?</summary>
        <p class="lbl">Sports &amp; hobbies<small>Optional</small></p>
        <div class="chips sm spk">${Object.entries(SPORT).map(([k,x])=>`<button class="chip" data-act="suspt" data-k="${k}" aria-pressed="${!!(d.sports||{})[k]}">${esc(x.n)}</button>`).join('')}</div>
        <p class="lbl">Plan style</p>${kindOpts(d.kind,'sukind',false)}</details>`; }
  else if(step==='start'){
    body=`<h2>Fitness Baseline</h2><p class="note">Your best guess is fine. These set safe starting weights, reps, and cardio pace so the first week feels right.</p>
      <p class="lbl">Lifting experience</p>${ch('exp',EXPS)}
      <p class="lbl">Push-ups in a row, good form</p>${ch('push',PUSHES)}
      <p class="lbl">Pull-ups in a row, from a dead hang</p>${ch('pull',PULLS)}
      <p class="lbl">How long can you jog without stopping?</p>${ch('jog',JOGS)}
      <details class="more"><summary>Optional: quick movement check (hinge, squat, overhead)</summary>
        ${Object.entries(POS).map(([k,P])=>`<p class="lbl lq">${esc(P.n)}<small>${esc(P.q)}</small></p><div class="chips stack" role="group">${Object.entries(P.opt).map(([v,n])=>`<button class="chip" data-act="sumob" data-k="${k}" data-v="${v}" aria-pressed="${(d.mob||{})[k]===v}">${esc(n)}</button>`).join('')}</div>`).join('')}</details>`; }
  else if(step==='days') body=`<h2>Your training week</h2>
    <p class="lbl">Tap the days you want to train</p>${daysPicker(d,'su')}
    <p class="note">${esc(styleNote(d,U.gear))}</p>${d.style==='custom'?'':restNote(buildPlan(Object.assign({},S.prof,d),cleanGearSet(U.gear.id,U.gear),d.focus,{style:d.style,dayset:d.dayset}),'sudset')}
    <p class="lbl">Minutes per workout</p>${minsSlider('su',d.mins)}
    <p class="lbl">How physical are your days?</p>${lifeSlider('su',d.life,d.lifeT)}`;
  else if(step==='gear'){ const g=U.gear; body=`<h2>Where will you train most?</h2><p class="note">This becomes your usual equipment. Add other places (like a hotel or park) any time from the menu.</p>
    <div class="tpls">${Object.entries(GEAR_PRESETS).map(([k,x])=>`<button class="tpl${U.tpl===k?' on':''}" data-act="supre" data-v="${k}">${loIcon(x)}<span><b>${esc(x.name)}</b><small>${esc(x.note)}</small></span></button>`).join('')}</div>
    ${U.tpl?`<h3 class="h3">What's in it</h3><p class="note">Tap anything that isn't right.</p><label class="field">Name<input id="sugname" maxlength="24" value="${esc(g.name)}"></label>${eqBrowser(g,'su')}`:''}`; }
  else if(step==='body'){ const bb=Object.assign({},S.body,{hIn:U.body.hIn,lb:U.body.lb,bfm:'est',bf:0}), pp=Object.assign({},S.prof,{sex:d.sex,age:d.age,exp:d.exp}), ps=picChoices(bb,pp), wU=S.unit==='kg'?'cm':'in';
    const wVal= U.waistIn? (S.unit==='kg'? Math.round(U.waistIn*2.54): U.waistIn): '';
    body=`<h2>About you &amp; your build</h2><p class="note">Sets your calorie targets, your 3D figure and how careful to be with your joints. Everything stays on this device.</p>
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
    ${U.bfOpen? `<div class="subfx"><p class="note sm">Measure at belly-button level after a normal breath out. Your jeans size isn't the same number.</p>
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
      return `<p class="note">No workouts: your days are stretching and mobility, built fresh from your Mobility Check and what feels tight.</p>
      <div class="pat sm">${DOW.map((n,i)=>`<div class="pchip${dows.includes(i)?' on':''}"><b>${n}</b><span>${dows.includes(i)?'Stretch':'Rest'}</span></div>`).join('')}</div>
      ${sd?`<p class="note">Each one is about ${minsOf(itemsFor(sdD))} minutes: an easy walk, ${plural(sd.rx.mob.length,'mobility exercise')} and ${plural(sd.rx.str.length,'stretch')}.</p>`:''}`; }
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
  BUILD=calcBuild(S.body,false); ui.setup=null; ui.date=todayISO(); ui.active=null; persist(); go('today');
  toast(U.keep?'All set. Your plan now fits your equipment.':S.prof.kind==='stretch'&&S.mode==='auto'? 'Your stretching plan is ready.': S.mode==='auto'?"Spotter's plan is ready. Every workout is built fresh for you.":'Your plan is ready.',u); }

