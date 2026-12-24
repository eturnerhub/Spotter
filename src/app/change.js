/* ---------- changes Spotter suggests, shown the same way every time ----------
   Every suggested change shows three things before anything happens:
   1. what changes today, and why;
   2. where lighter or moved sets go, so you can see the week still adds up;
   3. a clear choice: apply it, or keep the original.
   The preview is the real engine run with the change in place, then put back. */

// working sets planned for each day from d to the end of its week, and how much each muscle gets
function weekSets(d){ const ws=wkStart(d), o={}, v={};
  for(let i=0;i<7;i++){ const x=addD(ws,i); if(x<d) continue; const r=planOf(x), its= r.L&&!r.L.rec? itemsFor(x).filter(it=>!exOf(it).warm&&!it.blk): [];
    o[x]=its.reduce((a,it)=>a+(+it.sets||0),0); v[x]={}; for(const it of its) addVol(v[x],it,1); }
  return {o,v}; }
// what each muscle already got this week before d (logged days count as they are)
function logVol(d){ const ws=wkStart(d), o={};
  for(let x=ws;x<d&&x<todayISO();x=addD(x,1)){ const p=S.progress[x]; if(!p) continue; if(!p.v) snapVol(x); for(const [m,v] of Object.entries(p.v||{})) o[m]=(o[m]||0)+v; }
  return o; }
// run the plan with a change in place, then put everything back
function preview(d,apply){ const keep={dayx:clone(S.dayx),gearDay:clone(S.gearDay),gen:clone(S.gen),subs:clone(S.subs),acts:clone(S.acts||{})};
  const B=weekSets(d), itemsB=itemsFor(d); let A, itemsA;
  try{ apply(); GENV++; A=weekSets(d); itemsA=itemsFor(d); }
  finally{ S.dayx=keep.dayx; S.gearDay=keep.gearDay; S.gen=keep.gen; S.subs=keep.subs; S.acts=keep.acts; GENV++; }
  return {d,before:B.o,after:A.o,vB:B.v,vA:A.v,itemsB,itemsA}; }
// what changed today, one line each: swaps, fewer or more sets, moves dropped, stretches added
function diffRows(P){ const rows=[], B=P.itemsB, A=P.itemsA;
  const seen=new Set();
  for(const b of B){ if(exOf(b).warm&&!b.blk) continue; const a=A.find(x=>x.id===b.id&&!seen.has(x))||A.find(x=>x.ex===b.ex&&!x.blk&&!seen.has(x)); if(a) seen.add(a);
    if(b.blk){ continue; }
    if(!a) rows.push(['out',EX[b.ex].name,'left out today']);
    else if(a.ex!==b.ex) rows.push(['swap',EX[b.ex].name,EX[a.ex].name]);
    else if(+a.sets!==+b.sets) rows.push([+a.sets<+b.sets?'down':'up',EX[a.ex].name,`${b.sets} → ${a.sets} sets`]); }
  for(const a of A){ if(exOf(a).warm||a.blk||seen.has(a)) continue; rows.push(['new',EX[a.ex].name,`${a.sets} sets, new today`]); }
  const had=new Set(B.filter(x=>x.blk==='cool').map(x=>x.ex));
  const add=A.filter(x=>x.blk==='cool'&&!had.has(x.ex)).map(x=>EX[x.ex].name);
  if(add.length) rows.push(['add','Cool-down',`+ ${listJoin(add.map(n=>n.toLowerCase()))}`]);
  return rows; }
/* the card. o: {ic, h, why, P (a preview), applyAct, applyTxt, keepAct, keepTxt, noWeek} */
function tcard(o){ const P=o.P, d=P.d, rows=diffRows(P), later=Object.keys(P.after).filter(x=>x>d);
  const tB=P.before[d]||0, tA=P.after[d]||0;
  // the muscles today drops, where they come back later in the week, and how much of their week is kept
  const vb=P.vB[d]||{}, va=P.vA[d]||{}, drop=Object.keys(vb).filter(m=>MUSCLES[m]&&(vb[m]-(va[m]||0))>=.75);
  const grp=[...new Set(drop.map(m=>MUSCLES[m].grp))], gn=grp.length===1? ({Legs:'leg',Push:'push',Pull:'pull',Core:'core'})[grp[0]]||grp[0].toLowerCase(): 'muscle';
  const gain=x=>Math.round(drop.reduce((a,m)=>a+Math.max(0,((P.vA[x]||{})[m]||0)-((P.vB[x]||{})[m]||0)),0));
  const go=later.map(x=>[x,gain(x)]).filter(x=>x[1]>0), lost=Math.round(drop.reduce((a,m)=>a+vb[m]-(va[m]||0),0)), moved=go.reduce((a,x)=>a+x[1],0);
  const logged=logVol(d), wk=(V)=>drop.reduce((a,m)=>a+(logged[m]||0)+Object.values(V).reduce((b,day)=>b+(day[m]||0),0),0);
  const pct= drop.length&&wk(P.vB)? Math.min(100,Math.round(wk(P.vA)/wk(P.vB)*100)): 100;
  const ico2={out:'x',swap:'fwd',down:'down',up:'up',add:'plus',new:'plus'};
  return `<section class="tcard">
    <div class="tch">${ico(o.ic||'spark')}<div><b>${esc(o.h)}</b>${o.why?`<small>${esc(o.why)}</small>`:''}</div></div>
    ${tB?`<div class="tcn"><span><b>${tB}</b><small>sets planned</small></span>${ico('fwd')}<span class="now"><b>${tA}</b><small>today with this</small></span></div>`:''}
    ${rows.length?`<ul class="tcl">${rows.slice(0,6).map(([k,a,b])=>`<li class="r-${k}">${ico(ico2[k]||'spark')}<span><b>${esc(a)}</b><small>${esc(b)}</small></span></li>`).join('')}${rows.length>6?`<li class="more"><small>and ${rows.length-6} more</small></li>`:''}</ul>`:''}
    ${o.noWeek||!lost? '': `<p class="lbl">Where today's ${esc(gn)} sets go</p>${go.length?`<div class="tcg">${go.map(([x,n])=>`<span><b>${esc(nice(x,{weekday:'short'}))}</b>+${n}</span>`).join('')}</div>`:`<p class="note sm">${later.some(x=>P.before[x])?'Later days are already full, so these sets are let go.':'No more workouts this week, so these sets are let go.'} One lighter day doesn't undo anything.</p>`}
      <div class="tcm"><span class="tbar"><i style="width:${pct}%"></i></span><small>${pct>=99?`You still get all of this week's ${esc(gn)} work`:`About ${pct}% of this week's ${esc(gn)} work`}${moved?`: ${moved} of ${lost} sets move to later days`:''}</small></div>`}
    <div class="tca"><button class="btn go" ${o.applyAct}>${esc(o.applyTxt||'Apply')}</button><button class="btn ghost" ${o.keepAct||'data-act="close"'}>${esc(o.keepTxt||'Keep original')}</button></div></section>`; }

/* ---------- a hard day: the quick check-in on Today ----------
   Low energy trims the whole day; a long day on your feet lightens the legs; a brutal day does both, spares the
   lower back and adds decompression. The rest of the week picks up what it can. */
const ROUGH={lo:{n:'Low on energy',s:'Fewer sets today and no weight jumps.',x:{energy:'lo'},h:'A lighter day',why:'Tired days still count. Fewer sets today, and the rest of the week picks some of them up.'},
  feet:{n:'Long day on my feet',s:'Lighter legs, extra calf and low-back stretches.',x:{hard:1},h:'Lighter legs today',why:'Your legs already worked all day, so their sets come down and the cool-down adds relief.'},
  hard:{n:'Physically brutal day',s:'Lighter all round, back spared, more decompression.',x:{energy:'lo',hard:2},h:'A recovery-minded day',why:'Your body already did hard work today. Less of everything, nothing heavy on your lower back, and more decompression.'}};
// with period check-ins on: two more choices
Object.assign(ROUGH,{pe:{n:'Period: low energy',s:'Fewer sets today and no weight jumps.',x:{energy:'lo',per:'e'},h:'A lighter day',why:'Some period days are harder. Fewer sets today, and the rest of the week picks some of them up.',cyc:1},
  pc:{n:'Period: cramps',s:'Lighter, easy cardio, stretches for your belly and back.',x:{energy:'lo',per:'c'},h:'Easier on cramps',why:'Moving tends to ease period pain, and warmth helps too. Lighter sets, easy steady cardio, and stretches that relax your belly and lower back.',cyc:1}});
const roughOpts=()=>Object.entries(ROUGH).filter(([k,x])=>!x.cyc||(S.prof.cyc&&S.prof.stage!=='preg'));
const roughOf=d=>{ const X=S.dayx[d]||{}; return X.per==='c'? 'pc': X.per==='e'? 'pe': X.hard===2? 'hard': X.hard===1? 'feet': X.energy==='lo'? 'lo': ''; };
function roughSet(d,v){ const Y=Object.assign({},S.dayx[d]||{}); delete Y.hard; delete Y.energy; delete Y.per; if(v) Object.assign(Y,ROUGH[v].x);
  if(Object.keys(Y).length) S.dayx[d]=Y; else delete S.dayx[d]; delete S.gen[d]; }
// how the day feels, as one answer: the choices above, plus Great (energy up) and Normal
const FEELN={hi:'Feeling great'}, feelOf=d=>roughOf(d)||((S.dayx[d]||{}).energy==='hi'? 'hi': '');
function feelSet(d,v){ roughSet(d,ROUGH[v]? v: ''); if(v==='hi') S.dayx[d]=Object.assign({},S.dayx[d]||{},{energy:'hi'}); unlockDay(d); }
function openRough(d){ const U= ui.rough&&ui.rough.d===d? ui.rough: (ui.rough={d,v:''}), cur=roughOf(d), v=U.v||cur;
  const card= U.v&&U.v!==cur? tcard({ic:'body',h:ROUGH[U.v].h,why:ROUGH[U.v].why,P:preview(d,()=>roughSet(d,U.v)),applyAct:`data-act="roughok" data-d2="${d}"`,applyTxt:'Apply to today',keepAct:'data-act="roughno"'}): '';
  openSheet(`<div class="shh"><h2>How's today going?</h2><button class="btn ghost sm" data-act="close">Close</button></div>
    <p class="note">Pick what fits and see exactly what changes before anything does.</p>
    <div class="bigopts">${roughOpts().map(([k,x])=>`<button class="bopt${v===k?' on':''}" data-act="roughv" data-v="${k}" aria-pressed="${v===k}"><b>${esc(x.n)}</b><small>${esc(x.s)}</small></button>`).join('')}</div>
    ${card}${cur&&!U.v?`<p class="note">Today is set to “${esc(ROUGH[cur].n.toLowerCase())}”.</p><div class="lrow"><button class="btn ghost" data-act="roughclr" data-d2="${d}">Back to the normal plan</button></div>`:''}`); }

/* ---------- equipment somewhere else for a few days ----------
   A hotel weekend or a week at family: that set for each day in the range, then back to your usual one on its own.
   Your permanent equipment never changes. */
function tmpRange(d){ const ws=wkStart(d), sun=addD(ws,6), o=[[d,'Just today'],[addD(d,1),'Through tomorrow']];
  if(sun>addD(d,1)) o.push([sun,`Through ${nice(sun,{weekday:'long'})}`]); o.push([addD(d,6),'For a week']); return o; }
// the days in a range that have a workout, and how many of its moves change with that equipment
function tmpDays(g,from,to){ const out=[]; for(let x=from;x<=to;x=addD(x,1)){ const P=loPreview(g,x); if(P) out.push([x,P.ch.length]); } return out; }
function tmpOn(d){ const T=S.gearTmp; return T&&S.gear.sets[T.g]&&d<=T.to&&S.gearDay[d]===T.g? T: null; }
function tmpEnd(){ const T=S.gearTmp; if(!T) return; const t=todayISO(), p=S.progress[t], from= p&&logCount(p)? addD(t,1): t;
  for(let x=from;x<=T.to;x=addD(x,1)) if(S.gearDay[x]===T.g){ delete S.gearDay[x]; unlockDay(x); }
  delete S.gearTmp; }
