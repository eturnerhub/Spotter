/* ---------- Build: make workouts and weeks in one place, then lay them out on your calendar ----------
   Home lists your weeks, your workouts and the calendar. Each week and workout has its own page.
   "Build a week" and "Build a workout" each offer three ways: a Spotter variation, a fresh one from Spotter, or blank. */
const bBack=`<button class="backb" data-act="bhome">${ico('back')}<span>Build</span></button>`;
// only while a workout is under way: starting one belongs to Home
function trainTodayBar(){ const d=todayISO(), p=S.progress[d]; if(!p||p.fin||!logCount(p)) return ''; const items=work(itemsFor(d)), total=setsOf(items), done=items.reduce((a,it)=>a+doneOf(p,it),0); if(!total||done>=total) return '';
  return `<button class="trbar" data-act="trainstart"><span><b>${esc(dayTitle(d))}</b> ${done} of ${total} sets done</span><em>Continue</em></button>`; }
function viewTrain(){ if((ui.bview||'home')!=='home') return viewBuild();
  const tab=ui.trainTab||'plan', T=(v,n)=>`<button role="tab" data-act="traintab" data-v="${v}" aria-selected="${tab===v}" aria-pressed="${tab===v}">${n}</button>`;
  return `${tab==='plan'&&AUTO()? '': trainTodayBar()}<div class="trnav"><div class="seg sm wrap" role="tablist" aria-label="Train sections">${T('plan','Weekly plan')}${T('try','Switch it up')}${T('lib','Exercises')}</div></div>${tab==='lib'? viewExercises(): tab==='try'? viewTrySession(): viewBuild()}`; }
function viewBuild(){ const v=ui.bview||'home';
  if(v==='week'&&S.weeks[ui.btpl]) return buildWeek(S.weeks[ui.btpl]);
  if(v==='workout'&&S.loadouts[ui.bwo]) return buildWorkout(S.loadouts[ui.bwo]);
  if(v==='wiz'&&ui.wiz) return buildWizard(ui.wiz);
  ui.bview='home'; return AUTO()? autoHome(): buildHome(); }
const onTarget=v=>activeMain().filter(m=>onT(m,v)).length;
const usedIn=lo=>Object.values(S.weeks).map(T=>{ const d=T.days.map((x,i)=>x===lo?DOW[i]:null).filter(Boolean); return d.length? {T,d}: null; }).filter(Boolean);
// the muscle families a workout trains, as coloured dots
const famDots=items=>{ const v=loVol(items.filter(x=>!exOf(x).warm)), f={}; for(const m of MAIN) if((v[m]||0)>=1) f[GRP(m)]=1; return `<span class="fdots">${['push','pull','legs','core'].filter(g=>f[g]).map(g=>`<i class="g-${g}" title="${GRPN[g]}"></i>`).join('')}</span>`; };
function calendarCard(){ const today=todayISO(), w0=wkStart(today), seq=S.rot.seq.filter(x=>S.weeks[x]), Ws=Object.values(S.weeks), multi=Ws.length>1;
  const wn=id=>`<span class="wname2 c-${S.weeks[id].c}"><i></i>${esc(S.weeks[id].name)}</span>`;
  const rotLine= seq.length>1? `<p class="rotl">Your weeks take turns: ${seq.map(wn).join('<span class="rarr">then</span>')}, then back to the start.</p>`
    : `<p class="rotl">${wn(seq[0]||S.wmain)} runs every week.${multi?'':' Build a second week and the two can take turns, for variety without losing balance.'}</p>`;
  const rotEdit= multi? `<details class="more"><summary>Change the order</summary>
      <ul class="rotx">${seq.map((id,i)=>`<li>${wn(id)}${seq.length>1?`<button class="btn xs ghost" data-act="rotdel" data-i="${i}">Remove</button>`:''}</li>`).join('')}</ul>
      <div class="chips">${Ws.map(T=>`<button class="chip sm ico" data-act="rotadd" data-w="${T.id}">${ico('plus')}${esc(T.name)}</button>`).join('')}</div>
      ${seq.length>1?`<button class="btn sm ghost" data-act="rotstart">Start the turns from this week</button>`:''}</details>`: '';
  const row=k=>{ const ws=addD(w0,7*k), T=tplFor(ws), src=weekSource(ws), gid=S.weekGear[ws]||T.gear, gn=gid&&gid!==S.gear.def&&S.gear.sets[gid]? S.gear.sets[gid].name: '', light=wkDates(ws).some(d=>planOf(d).light);
    return `<li><button class="yrow c-${T.c}${k===0?' now':''}" data-act="wkcal" data-ws="${ws}"><span class="yd">${esc(nice(ws,{month:'short',day:'numeric'}))}<small>${k===0?'this week':k===1?'next week':`in ${k} weeks`}</small></span><span class="yt"><i></i>${esc(T.name)}</span><span class="ym">${src==='set'?'<span class="xc set">set</span>':''}${gn?`<span class="xc">${ico('home')}${esc(gn)}</span>`:''}${light?'<span class="xc">light</span>':''}</span></button></li>`; };
  let yr='', lastM=-1;
  for(let k=4;k<52;k++){ const ws=addD(w0,7*k), mo=parseD(ws).getMonth(); if(mo!==lastM){ yr+=`${lastM>-1?'</ul>':''}<h4 class="mon">${MONTHS[mo]} ${parseD(ws).getFullYear()!==parseD(today).getFullYear()?parseD(ws).getFullYear():''}</h4><ul class="yr">`; lastM=mo; } yr+=row(k); }
  return sect('Calendar',`<div class="card">${rotLine}${rotEdit}
    <p class="lbl">Coming up</p><ul class="yr">${[0,1,2,3].map(row).join('')}</ul>
    <details class="more"><summary>The rest of the year</summary><div class="year">${yr}</ul></div></details>
    <label class="tgl"><input type="checkbox" data-act="l4"${S.light.every4?' checked':''}><span><b>Every 4th week light</b><small>3 normal weeks, then 1 easier week to recover</small></span></label></div>`,'Tap any week to change it'); }
// workouts no week uses, with one tap to clear them out
function unusedRow(){ const un=Object.values(S.loadouts).filter(L=>!usedIn(L.id).length&&!Object.values(S.overrides).some(o=>o.lo===L.id)); if(!un.length) return '';
  return `<div class="unused"><span>${plural(un.length,'workout')} ${un.length===1?'isn\'t':'aren\'t'} in any week</span><button class="btn sm ${ui.confirm==='delun'?'danger':'ghost'}" data-act="delun">${ui.confirm==='delun'?`Tap again to delete ${un.length}`:'Delete them'}</button></div>`; }
/* ----- Spotter's plan: the living week -----
   This week day by day, the training days and session length you give it, the sets each muscle gets, the lifts that are
   moving up, and how the plan decides. Building your own workouts is one switch away. */
const SPLITN={auto:'Spotter picks',full:'Full body',ul:'Upper and lower',ppl:'Push, pull, legs'};
// what each week of a block is for, in plain words
const WAVET=['Sets start a little lower while any new lifts settle in.','Sets go up a little from last week.','The most sets of the block.','Same sets as last week, then a new block starts.'];
/* ---------- Plan, in Spotter's hands ----------
   This week first (what's coming, one tap to open a day right there), then the panel that shapes the plan: your
   schedule, the body, every muscle with a dial, cardio and stretching. Then the block, and how the plan is built. */
// the muscle groups a day trains, biggest first: short words, each in its group's color
const DAYG={chest:['Chest','push'],front_delts:['Shoulders','push'],side_delts:['Shoulders','push'],rear_delts:['Shoulders','push'],triceps:['Arms','push'],biceps:['Arms','pull'],forearms:['Arms','pull'],
  lats:['Back','pull'],upper_back:['Back','pull'],traps:['Back','pull'],quads:['Legs','legs'],hamstrings:['Legs','legs'],adductors:['Legs','legs'],calves:['Legs','legs'],glutes:['Glutes','legs'],abs:['Core','core'],obliques:['Core','core'],lower_back:['Core','core']};
function dayGroups(v){ const o={}; for(const m in v) if(DAYG[m]){ const [n,g]=DAYG[m]; o[n]=o[n]||{n,g,v:0}; o[n].v+=v[m]; } return Object.values(o).filter(x=>x.v>=1.5).sort((a,b)=>b.v-a.v); }
const MSHOW=['chest','front_delts','side_delts','triceps','lats','upper_back','rear_delts','traps','biceps','forearms','glutes','quads','hamstrings','adductors','calves','abs','obliques','lower_back'];
// stretching this week, by muscle (seconds held) and by tight spot
// (tot: every stretch once, whether or not it's on a tight-spot list; area: by tight spot, where one stretch can help two.
//  Rolling, massage, breathing and pelvic floor work in the cool-down aren't stretches.)
function wkStretch(ws){ const m={}, area={}, today=todayISO(); let tot=0;
  for(const d of wkDates(ws)){ if(d<today&&!hasWork(d)) continue; for(const it of itemsFor(d)){ if(phaseOf(it)!=='cool') continue; const e=exOf(it); if(e.rec) continue; const sec=(it.sec||30)*(it.sets||1)*(isTwoSided(it)?2:1);
    tot+=sec; for(const k in (e.hm||{})) m[k]=(m[k]||0)+sec*e.hm[k]; for(const t in TIGHT) if(TIGHT[t].str.includes(it.ex)) area[t]=(area[t]||0)+sec; } }
  return {m,area,tot}; }
function cardioWeek(ws){ let sec=0; const today=todayISO();
  for(const d of wkDates(ws)){
    const p=S.progress[d]; let logged=0;
    if(p&&p.l) for(const id in p.l) for(const x of (p.l[id]||[])){ const ex=x&&EX[x.e]; if(!ex) continue;
      if(ex.ph==='cardio'||ex.cardio||ex.kind==='steady'||ex.kind==='int'||ex.kind==='cond') logged+=(x.s>0? x.s: (x.r>0? x.r*3: 0)); }
    if(logged>0){ sec+=logged; continue; }
    if(d<today&&!hasWork(d)) continue;
    for(const it of itemsFor(d)) if(phaseOf(it)==='cardio') sec+=(it.sec||0)*it.sets+(it.rs||0)*Math.max(0,it.sets-1)+(it.reps? it.reps*3*it.sets: 0); }
  return sec; }

/* this week, a card a day. What kind of day it is reads from the card itself: today shines and has its Start button, done days
   are tinted green, a missed one is a single line with where its work went, a day still to come is plain, and a rest day is one
   thin line. Tap a day to open it in place. */
function weekCard(ws,days){ const today=todayISO(), c=weekCount(ws), end=addD(ws,6), mon=d=>nice(d,{month:'short',day:'numeric'});
  const next=d=>days.filter(x=>x.d>d&&x.d>=today&&x.r.L&&x.st!=='done').map(x=>DOW[dowOf(x.d)]);
  const head=['This week',`${mon(ws)}–${parseD(ws).getMonth()===parseD(end).getMonth()? parseD(end).getDate(): mon(end)}`, c.planned? `${c.done} of ${c.planned} done${c.extra? `, plus ${c.extra} extra`: ''}`: weekCountTxt(c)];
  const pill=(k,t)=>`<span class="dpill p-${k}">${t}</span>`;
  const card=({d,r,st})=>{ const dl=`<span class="ddt"><b>${DOW[dowOf(d)]}</b><small>${parseD(d).getDate()}</small></span>`, now=d===today;
    if(st==='rest') return `<div class="dcd st-rest${now?' tdy':''}"><span><b>${DOW[dowOf(d)]} ${parseD(d).getDate()}</b> · Rest</span>${now? pill('now','Today'): ''}</div>`;
    const its=r.L? itemsFor(d): [], p=S.progress[d], open=ui.wkOpen===d, v= st==='done'&&p&&p.v? p.v: loVol(work(its)), gs=dayGroups(v).slice(0,4), from=mvOf(d), nm=esc(r.L? r.L.name: 'Workout');
    const chips=gs.length&&st!=='missed'? `<span class="dgs">${gs.map(x=>`<i class="g-${x.g}">${x.n}</i>`).join('')}</span>`: '', sets=setsOf(work(its)), done=now&&p? work(its).reduce((a,it)=>a+doneOf(p,it),0): 0;
    // a missed workout that moved whole to a rest day says which one; otherwise its work is spread over the days left
    const to= st==='missed'&&S.missed[d]&&mvOf(S.missed[d])? S.missed[d]: null, nx=next(d), went= to? DOW[dowOf(to)]: nx.length? nx.slice(0,2).join(', '): 'next week';
    const tag= st==='done'? pill('done',`${ico('check')}Done`): st==='now'? pill('now','Today'): st==='missed'? pill('moved',`Moved → ${esc(went)}`): `<span class="dmin">~${minsOf(its)} min</span>`;
    const why= st==='missed'? (to? (hasWork(to)? `Missed. Made up on ${dayName(to)}.`: `Missed. Moved to ${dayName(to)}, a rest day.`): `Missed. Its work moved ${nx.length?'to the days left':'into next week'}.`): '';
    return `<article class="dcd st-${st}${open?' open':''}"><button class="dhd" data-act="wkopen" data-d="${d}" aria-expanded="${open}">${dl}<span class="dmn"><b>${nm}</b>${chips}${from&&st!=='done'? `<small>Moved here from ${dayName(from)}</small>`: ''}</span>${tag}</button>
      ${st==='now'? `<div class="dft"><span>${done? `${done} of ${sets} sets done`: `${minsOf(its)} min · ${plural(sets,'set')}`}</span><button class="btn go" data-act="trainstart">${done? 'Continue': 'Start'}</button></div>`: ''}${open? `${why? `<p class="dwhy">${why}</p>`: ''}${wkBody(d,its,st)}`: ''}</article>`; };
  return `<section class="sct wkc">${sch(head.map(t=>`<span>${t}</span>`).join('<i> · </i>'))}<div class="dcds">${days.map(card).join('')}</div></section>`; }
// a day opened in place: every move in order, or what was logged
function wkBody(d,its,st){ const today=todayISO();
  if(st==='done'){ const s=daySummary(d); return `<div class="wbody"><ul class="wlog">${s.rows.map(x=>`<li><b>${esc(EX[x.logs[0].e].name)}</b><span>${esc(logTxt(null,x.logs))}</span></li>`).join('')}</ul><div class="lrow"><button class="btn sm ghost" data-date="${d}">Open the day</button></div></div>`; }
  const parts=[]; for(const it of its){ const ph=phaseOf(it); if(!parts.length||parts[parts.length-1].ph!==ph) parts.push({ph,its:[]}); parts[parts.length-1].its.push(it); }
  return `<div class="wbody">${parts.map(({ph,its:a})=>`<p class="wbh" ${phA(ph)}>${ph==='main'?'Lifting':PHN[ph]}</p><ul class="wbl">${a.map(it=>`<li><span class="athumb xs">${figSVG(it.ex,1)}</span><span><b>${esc(exOf(it).name)}</b><small>${rxLine(it)}</small></span></li>`).join('')}</ul>`).join('')}
    <div class="lrow"><button class="btn sm ghost" data-date="${d}">Open in Today</button>${d>=today?`<button class="btn sm ghost" data-act="wday" data-d2="${d}">${ico('edit')}Adjust</button>`:''}</div></div>`; }

// the 4-week block: where this week sits, and what that means
function blockCard(ws,W){ const nx=(W.blk+1)%2, [na,nb]=repRange('anchor','',nx), [a,b]=repRange('anchor','',W.blk%2);
  const cap= W.deload? (W.auto? 'A lighter week to recover: your sets fell short often lately.': 'A planned lighter week before the next block.')
    : WAVET[W.wib]+(W.wib===3? ` Next week the big lifts move to ${na} to ${nb} reps.`: '');
  const wave=[0,1,2,3].map(i=>{ const h= i===3&&(S.light.every4||(W.deload&&W.wib===3))? .6: [.9,1,1.08,1.08][i]; return `<li class="${i===W.wib?'on':''}${i===3&&h<1?' lt':''}"><i style="--h:${h}"></i><span>${(i===W.wib&&W.deload)||(i===3&&h<1)?'Lighter week':i===3?'Holding strong':WAVEN[i]}</span></li>`; }).join('');
  return sect('This block',`<div class="card"><ol class="wave" aria-label="This 4-week block">${wave}</ol><p class="note">${esc(cap)}</p></div>`,`Week ${W.wib+1} of 4. Big lifts at ${a} to ${b} reps ${W.blk%2?'for strength':'for size'}`); }

/* how the plan is built, behind the ? on Weekly plan: one tile per decision, a big number on each, and what decided it. Tap
   a tile for the longer story. Then the four rules every lift follows. */
function openHow(){ const ws=wkStart(todayISO()), T=autoTargets(ws), W=waveOf(ws), R=RX(), dows=trainDows(), seq=autoSeq(dows.length), p=S.prof, C=cardioWhy(), [a,b]=repRange('anchor','',W.blk%2), pos=Object.keys(POS).filter(k=>mobOf(null,k)&&mobOf(null,k)!=='ok').length, swapped=posLim(p).length;
  const adj=prioMs(ws).length+prefNo().length+Object.keys((S.pref||{}).like||{}).length;
  const ch=xs=>xs.filter(Boolean).map(x=>`<i>${esc(x)}</i>`).join('');
  const tiles=[
    ['cal',dows.length,dows.length===1?'day':'days',`${ATYPES[seq[0]]?[...new Set(seq.map(t=>ATYPES[t].n))].join(' and '):''}`,ch([`${p.mins||30} min each`,SPLITN[p.split]||'Spotter picks']),'Your days and minutes set the shape: fewer days means each workout covers more of the body. More days lets each one focus.'],
    ['chart',T._ideal,'sets','per muscle, every week',ch([EXPS[p.exp],p.sleep==='lo'&&'Short sleep',p.stress==='hi'&&'High stress',(p.age||0)>=40&&`Age ${p.age}`,R.F.length&&'Focus areas']),'Muscle grows best on about 10 to 20 hard sets a week. Your experience, sleep, stress and age set where you start; recovery that runs short trims it.'],
    ['up',`${a}–${b}`,'reps',W.blk%2?'on the big lifts, for strength':'on the big lifts, for size',ch([`Week ${W.wib+1} of 4`,'Changes every block']),'Blocks alternate: four weeks of moderate reps to build size, then four of heavier, lower reps to build strength. Switching keeps you improving.'],
    ['heart',C.wk,'min',`cardio a week`,ch([C.fatJob?'Fat to lose':'Heart health',p.move==='sit'&&'Desk days',p.cardio&&p.cardio!=='auto'&&`Set to ${CARDS[p.cardio].toLowerCase()}`]),C.fatJob?'With fat to lose, cardio burns energy your lifting doesn\'t. Short bursts or steady work at the end of a workout, and easy walks on rest days.':'You\'re lean, so cardio stays short: enough for your heart without eating into the energy that builds muscle.'],
    ['moon',`${Math.round(R.rec*100)}%`,'','recovery',ch([SLEEPS[p.sleep],STRESS[p.stress]&&`${STRESS[p.stress]} stress`]),'Muscle is built while you recover. Sleep and stress set how much training your body can bounce back from, and the sets follow.'],
    ['body',pos?swapped:'All',pos?'moves':'',pos?'swapped for positions you can reach':'positions open',ch(Object.keys(POS).filter(k=>mobOf(null,k)&&mobOf(null,k)!=='ok').map(k=>`${POS[k].n}: ${mobOf(null,k)}`)),pos?'Moves that need a position you can\'t get into yet wait, and stretches or strength work build toward it. Spotter asks you to check again every three weeks.':'You can get into every position, so every move is open. Check How you move in Profile if that changes.'],
    ['swap',adj,adj===1?'change':'changes','you made',ch([prioMs(ws).length&&'Muscle focus',prefNo().length&&'Moves set aside',Object.keys((S.pref||{}).like||{}).length&&'Favorites']),'Your focus, favorites and set-aside moves go into every workout Spotter builds.']];
  const tile=([ic,big,unit,lab,chips,more])=>`<details class="ht"><summary><span class="hti">${ico(ic)}</span><span class="htv"><b>${esc(String(big))}</b>${unit?`<span>${esc(unit)}</span>`:''}</span><span class="htl">${esc(lab)}</span>${chips?`<span class="htc">${chips}</span>`:''}</summary><p>${esc(more)}</p></details>`;
  const rules=[['up','Top of the range','Heavier next time'],['check','Inside the range','One more rep'],['down','Fell short','A step lighter'],['restart','Stuck three times','A fresh variation']];
  openSheet(`<div class="shh"><h2>How your plan works</h2><button class="btn ghost sm" data-act="close">Close</button></div>
    <p class="note">Spotter builds each workout fresh from your logged sets, your recovery, your time and your equipment. Tap a tile for the story behind it.</p>
    <div class="howc"><div class="htg">${tiles.map(tile).join('')}</div><h4 class="hrh">Every lift, every session</h4><ul class="hrules">${rules.map(([ic,a2,b2])=>`<li><span class="hti">${ico(ic)}</span><b>${a2}</b><span>${b2}</span></li>`).join('')}</ul></div>`); }

/* one muscle's week, drawn: how far along it is, which days it works, which moves do it, and a dial for more or less.
   The target comes from your recovery and the time you have; asking for more takes a little from the muscles that are
   ahead, so your sessions keep their length. */
function musWeek(m){ const ws=wkStart(todayISO()), today=todayISO(), days=[], mv={};
  for(const d of wkDates(ws)){ const p=S.progress[d], did=hasWork(d), its= did||d>=today? itemsFor(d).filter(x=>!exOf(x).warm&&!exOf(x).nc&&(exOf(x).m[m]||0)>0): [];
    // (today under way: the sets done count as done, the ones still to come as planned)
    const open= did&&d===today&&!(p||{}).fin;
    let dn=0, pl=0; for(const it of its){ const w=exOf(it).m[m], n= did? doneOf(p,it): it.sets, left= open? Math.max(0,it.sets-n): 0; if(!n&&!left) continue; if(did) dn+=n*w; else pl+=n*w; pl+=left*w;
      const r=mv[it.ex]=mv[it.ex]||{ex:it.ex,w,done:0,plan:0,days:[]}; if(did) r.done+=n; else r.plan+=n; r.plan+=left; if(!r.days.includes(d)) r.days.push(d); }
    days.push({d,dn,pl,today:d===today,past:d<today&&!did}); }
  return {ws,days,moves:Object.values(mv).sort((a,b)=>b.w-a.w||(b.done+b.plan)-(a.done+a.plan)),done:days.reduce((a,x)=>a+x.dn,0),plan:days.reduce((a,x)=>a+x.pl,0)}; }
function autoHome(){ const today=todayISO(), ws=wkStart(today), W=waveOf(ws), dows=trainDows();
  const left=d=>{ const p=S.progress[d]; if(!p||p.fin) return 0; return work(itemsFor(d)).reduce((a,it)=>a+Math.max(0,it.sets-doneOf(p,it)),0); };   // (today, started and not finished, is still today)
  const days=wkDates(ws).map(d=>{ const r=planOf(d), st= hasWork(d)&&!(d===today&&r.L&&left(d))? 'done': d===today? (r.L?'now':'rest'): d<today? (r.L&&d>=S.since?'missed':'rest'): r.L? 'next': 'rest'; return {d,r,st}; });
  const P=S.pref||{}, changed=prioMs(ws).length||Object.keys(P.skip||{}).length||P.str||(S.prof.cardio&&S.prof.cardio!=='auto')||S.prof.stretch===0||(P.wkno&&P.wkno.ex.length), out=actWorkedNote(ws);
  return `<header class="phd planh"><h1>Your plan</h1><p class="meta">${plural(dows.length,'day')} a week, about ${S.prof.mins||30} min</p>
      <div class="plact"><button class="btn mint" data-act="editplan">${ico('edit')}Edit plan</button><button class="iconb" data-act="howopen" aria-label="How your plan works">?</button></div></header>
    <div class="cols"><div>${weekCard(ws,days)}${out?`<p class="note actnote">${esc(out)}</p>`:''}</div>
    <div>${blockCard(ws,W)}${changed?`<button class="btn ghost sugg" data-act="sugreset">${ico('restart')}Go back to Spotter's suggestion</button>`:''}</div></div>`; }

/* Build: this week up top, then every week as its own coloured zone holding its workouts in day order (the way the
   library holds exercises under each muscle), then the calendar. Workouts no week uses wait in a quiet zone at the end. */
function woRow(L,days){ const n=L.items.filter(x=>!exOf(x).warm).length;
  return `<button class="zrow" data-act="bwo" data-lo="${L.id}">${days?`<span class="zday">${esc(days)}</span>`:''}<span class="zi"><b>${esc(L.name)}</b><small>${plural(n,'exercise')}, about ${fullMins(L.items)} min</small></span>${famDots(L.items)}<i class="chev" aria-hidden="true">›</i></button>`; }
function weekZone(T){ const v=tplVol(T), on=onTarget(v), seq=S.rot.seq.filter(x=>S.weeks[x]), setN=Object.values(S.weekSet).filter(x=>x===T.id).length;
  const byLo=[]; T.days.forEach((id,i)=>{ if(!id||!S.loadouts[id]) return; const r=byLo.find(x=>x.id===id); if(r) r.d.push(DOW[i]); else byLo.push({id,d:[DOW[i]]}); });
  const tags=[T.id===S.wmain?'main week':'', seq.includes(T.id)&&seq.length>1?'in rotation':'', setN?`set for ${plural(setN,'week')}`:''].filter(Boolean);
  return `<section class="zs c-${T.c}"><button class="zsh" data-act="bweek" data-w="${T.id}"><span><b>${esc(T.name)}</b><small>${tags.map(t=>`<em>${t}</em>`).join('')}<em class="${on>=10?'ok':''}">${on} of 12 on target</em></small></span><span class="zedit">Edit week<i class="chev" aria-hidden="true">›</i></span></button>
    ${byLo.length?byLo.map(x=>woRow(S.loadouts[x.id],x.d.join(', '))).join(''):'<p class="note">No workouts yet. Tap Edit week to add some.</p>'}</section>`; }
function buildHome(){ const today=todayISO(), now=wkStart(today), T0=tplFor(now), T1=tplFor(addD(now,7));
  const days=DOW.map((n,i)=>{ const dt=addD(now,i), L=planOf(dt).L; return `<button class="tday k-${L?LOKIND(L.name):'rest'}${dt===today?' tdy':''}" data-date="${dt}"><b>${n}</b><span>${esc(L?L.name:'Rest')}</span></button>`; }).join('');
  const seq=S.rot.seq.filter(x=>S.weeks[x]), Ws=[...seq.map(id=>S.weeks[id]),...Object.values(S.weeks).filter(T=>!seq.includes(T.id))], all=ui.ballwk, vis= all? Ws: Ws.slice(0,Math.max(2,seq.length));
  const free=Object.values(S.loadouts).filter(L=>!usedIn(L.id).length);
  return `<header class="phd"><h1>Your program</h1><p class="meta">Your weeks, your workouts, and when each one runs.</p></header>
    <section class="card zone sback">${ttl('spark',"Let Spotter plan it",'gold','Every workout built fresh from your logs, recovery, time and equipment')}<button class="btn mint" data-act="mode" data-v="auto">Use Spotter's plan</button></section>
    ${tipsCard(adhereTips(adherence(28)))}
    <div class="cols"><div>
      ${sect('This week',`<div class="card"><div class="tdays">${days}</div></div>`,`${esc(T0.name)}${T1.id!==T0.id?`, then ${esc(T1.name)} next week`:''}. Tap a day to see it`)}
      <h2 class="zh">Your weeks<small>${Ws.length}</small></h2>
      ${vis.map(weekZone).join('')}
      ${Ws.length>vis.length||all?`<button class="morebtn" data-act="ball" data-k="wk">${all?'Show fewer':`Show all ${Ws.length} weeks`}</button>`:''}
      ${free.length?(ui.ballwo? `<section class="zs z-free"><div class="zsh"><span><b>Not in a week</b><small><em>${plural(free.length,'workout')}</em></small></span></div>${free.map(L=>woRow(L)).join('')}${unusedRow()}</section>`
        : `<button class="morebtn" data-act="ball" data-k="wo">${plural(free.length,'workout')} not in a week</button>`):''}
      <div class="lrow"><button class="btn mint" data-act="bnew" data-k="week">${ico('plus')}Build a week</button><button class="btn ghost" data-act="bnew" data-k="wo">${ico('plus')}Build a workout</button></div></div>
    <div>${calendarCard()}</div></div>`; }
/* three ways to build: a variation, a fresh one from Spotter, or blank */
function openBuildChoice(k){ const W=k==='week';
  const opt=(kind,icon,t,d,tone)=>`<button class="bway t-${tone}" data-act="bwiz" data-k="${kind}"><span class="ti">${ico(icon)}</span><span><b>${t}</b><small>${d}</small></span><i class="chev" aria-hidden="true">›</i></button>`;
  openSheet(`<div class="shh"><h2>${W?'Build a week':'Build a workout'}</h2><button class="btn ghost sm" data-act="close">Close</button></div>
    <div class="bways">${opt(W?'weekvar':'wovar','spark','Spotter variation',W?'Pick a week. Spotter swaps in different exercises for the same muscles and shows you it all still adds up.':'Pick a workout. Spotter swaps in different exercises for the same muscles.','gold')}
    ${opt(W?'weekfresh':'wofresh','up',W?'Spotter builds a new week':'Spotter builds a new workout',W?'Choose a split, days and time. Spotter picks the exercises and balances the whole body.':'Choose the muscles and the time. Spotter picks the exercises.','ac')}
    ${opt(W?'weekblank':'woblank','edit','Build it yourself',W?'Start with an empty week and pick a workout for each day.':'Start empty and add the exercises you want.','legs')}</div>`); }

/* ---------- one week ---------- */
function buildWeek(T){ ui.btpl=T.id; const seq=S.rot.seq.filter(x=>S.weeks[x]), setN=Object.values(S.weekSet).filter(x=>x===T.id).length, multi=Object.keys(S.weeks).length>1;
  const days=DOW.map((n,i)=>{ const L=T.days[i]&&S.loadouts[T.days[i]]; return `<button class="tday k-${L?LOKIND(L.name):'rest'}" data-act="pattern" data-w="${T.id}" data-i="${i}"><b>${n}</b><span>${esc(L?L.name:'Rest')}</span></button>`; }).join('');
  const mine=[...new Set(T.days.filter(x=>x&&S.loadouts[x]))];
  return `<header class="phd bhd">${bBack}<div class="wname c-${T.c}"><i></i><input class="tname" data-act="tplname" data-w="${T.id}" value="${esc(T.name)}" maxlength="24" aria-label="Week name"></div>
      <div class="lom">${T.id===S.wmain?'<span class="xc">main week</span>':''}${seq.includes(T.id)&&seq.length>1?'<span class="xc">in rotation</span>':''}${setN?`<span class="xc">set for ${plural(setN,'week')}</span>`:''}</div></header>
    <div class="cols"><div>
      <section class="card">${ttl('cal','Days','ac','Tap a day to pick its workout')}<div class="tdays">${days}</div>
        ${restNote({loadouts:S.loadouts,week:T.days},'wkdset',` data-w="${T.id}"`)}
        <p class="lbl">Equipment for this week</p><div class="chips">${Object.values(S.gear.sets).map(x=>{ const def=x.id===S.gear.def; return `<button class="chip ico" data-act="tplgear" data-w="${T.id}" data-g="${def?'':x.id}" aria-pressed="${def?!T.gear||T.gear===x.id:T.gear===x.id}">${ico(x.icon||'custom')}${esc(x.name)}${def?'<small>usual</small>':''}</button>`; }).join('')}</div>
        <p class="note sm">Workouts adjust to the equipment on their own. Handy for a hotel or vacation week.</p></section>
      <section class="card">${ttl('db','Workouts in this week','legs','Tap one to see and change it')}<div class="zrows">${mine.map(id=>woRow(S.loadouts[id],T.days.map((x,i)=>x===id?DOW[i]:null).filter(Boolean).join(', '))).join('')||'<p class="note">No workouts yet. Tap a day above to add one.</p>'}</div></section>
      <section class="card">${ttl('spark','More','gold')}<div class="bacts">
        <button class="bact" data-act="bwiz" data-k="weekvar" data-w="${T.id}">${ico('spark')}<span><b>Make a variation</b><small>Same muscles, different exercises</small></span></button>
        ${multi?`<button class="bact" data-act="bcmp" data-w="${T.id}">${ico('chart')}<span><b>Compare</b><small>Side by side with another week</small></span></button>`:''}
        <button class="bact" data-act="tpldup" data-w="${T.id}">${ico('list')}<span><b>Copy</b><small>A starting point for a new week</small></span></button>
        ${multi&&T.id!==S.wmain?`<button class="bact danger" data-act="tpldel" data-w="${T.id}">${PM('x')}<span><b>${ui.confirm==='tpl'+T.id?'Tap again to delete':'Delete'}</b><small>Your workouts stay</small></span></button>`:''}</div></section></div>
    <div>${coverageCard(T)}</div></div>`; }

/* ---------- one workout ---------- */
function buildWorkout(L){ ui.bwo=L.id; const u=usedIn(L.id), v=loVol(L.items.filter(x=>!exOf(x).warm)), k=LOKIND(L.name);
  const ms=MAIN.filter(m=>(v[m]||0)>=.5).sort((a,b)=>(v[b]||0)-(v[a]||0)), mx=Math.max(4,...ms.map(m=>v[m]||0));
  return `<header class="phd bhd">${bBack}<div class="wname k-${k}"><span class="kb">${esc(initials(L.name))}</span><input class="tname" data-act="woname" data-lo="${L.id}" value="${esc(L.name)}" maxlength="24" aria-label="Workout name"></div>
      <div class="lom"><span class="xc">${plural(L.items.filter(x=>!exOf(x).warm).length,'exercise')}</span><span class="xc">about ${fullMins(L.items)} min</span>${u.map(x=>`<span class="xc">${esc(x.T.name)}: ${x.d.join(', ')}</span>`).join('')||'<span class="xc set">not in a week yet</span>'}</div></header>
    <div class="cols"><div>
      <section class="card">${ttl('list','Exercises','plain','Tap one to change sets, reps, weight or the move')}
        ${L.items.length?`<ol class="xlist">${L.items.map(it=>`<li><button class="xrow" data-act="editex" data-lo="${L.id}" data-id="${it.id}">${exLine(it)}</button></li>`).join('')}</ol>`:'<p class="note">Empty so far.</p>'}
        <p class="note blkn">${ico('heart')}<span>Each day also gets a warm-up before these, and cardio and a cool-down after, picked for the muscles it works and for you.</span></p>
        <div class="lrow"><button class="btn go" data-act="pick" data-lo="${L.id}">${ico('plus')}Add exercise</button></div></section>
      <section class="card">${ttl('spark','More','gold')}<div class="bacts">
        <button class="bact" data-act="bwiz" data-k="wovar" data-lo="${L.id}">${ico('spark')}<span><b>Make a variation</b><small>Same muscles, different exercises</small></span></button>
        <button class="bact" data-act="dup" data-lo="${L.id}">${ico('list')}<span><b>Copy</b><small>A starting point for a new workout</small></span></button>
        <button class="bact danger" data-act="del" data-lo="${L.id}">${PM('x')}<span><b>${ui.confirm==='del'+L.id?'Tap again to delete':'Delete'}</b><small>${u.length?'Its days become rest days':'Not used in any week'}</small></span></button></div></section></div>
    <div><section class="card">${ttl('chart','Muscles it works','good','Sets per muscle in one session')}
      ${ms.length?`<ul class="tbars">${ms.map(m=>`<li class="g-${GRP(m)}"><span class="mn"><span class="gd g-${GRP(m)}"></span>${esc(mName(m))}</span><span class="tbar"><i class="fill" style="width:${Math.min(100,(v[m]||0)/mx*100)}%"></i></span><b>${fmt(v[m]||0)}</b><span></span></li>`).join('')}</ul>`:'<p class="note">Add exercises to see what it works.</p>'}
      <div class="fam">${bodySVG(v,6)}<div class="dleg"><span>Light</span><i></i><span>Most work</span></div></div></section></div></div>`; }

/* ---------- variations: same muscles, different exercises ---------- */
// moves that can stand in for an exercise: its main muscle leads, and every main muscle still gets real work
function altsFor(it,g){ const ex=exOf(it); if(ex.warm) return []; const prim=Object.keys(ex.m).filter(k=>ex.m[k]>=1), top=k=>Object.entries(EX[k].m).sort((a,b)=>b[1]-a[1])[0][0];
  return alts(it.ex,10,null,g).filter(([k])=>prim.includes(top(k))&&prim.every(m=>(EX[k].m[m]||0)>=.5)&&EX[k].type===ex.type).map(x=>x[0]).slice(0,4); }
// a workout's swaps for a mix level: little (two accessories), some (all but the main lift), lots (everything that has a match)
function varyRows(L,mix,picks,g){ const used=new Set(L.items.map(x=>x.ex)), rows=[]; let first=true, swapped=0;
  for(const it of L.items){ const ex=exOf(it); if(ex.warm){ rows.push({it,out:it,alts:[],warm:1}); continue; }
    const main=first; first=false; const al=altsFor(it,g), key=L.id+':'+it.id; let pick;
    if(key in picks) pick=picks[key]||null;
    else if(main&&mix!=='lots') pick=null;
    else if(mix==='little'&&swapped>=2) pick=null;
    else pick=al.find(k=>!used.has(k))||null;
    if(pick){ used.add(pick); swapped++; }
    rows.push({it,out:pick? swapItem(Object.assign({},it),pick): it,alts:al,key,main,pick}); }
  return rows; }
const MIXES={little:['A little','Swap two exercises per workout'],some:['Some','Keep each workout\'s main lift, swap the rest'],lots:['A lot','Swap everything that has a match']};
function swapList(L,rows){ const R=rows.filter(r=>!r.warm), sw=R.filter(r=>r.pick), kept=R.filter(r=>!r.pick), op=ui.wizOpen, nm=k=>esc(EX[k].name);
  const chips=r=>`<div class="chips">${r.alts.filter(k=>k!==r.pick).map(k=>`<button class="chip sm" data-act="wizpick" data-key="${r.key}" data-v="${k}">${nm(k)}</button>`).join('')}${r.pick?`<button class="chip sm keep" data-act="wizpick" data-key="${r.key}" data-v="">Keep ${nm(r.it.ex)}</button>`:''}</div>`;
  return `<div class="vwo"><div class="vwh"><span class="kb k-${LOKIND(L.name)}">${esc(initials(L.name))}</span><b>${esc(L.name)}</b><small>${sw.length?`${sw.length} new`:'no changes'}</small></div>
  ${sw.length?`<ol class="vlist">${sw.map(r=>`<li class="sw"><div class="vl1"><span class="gd g-${exGroup(r.it.ex)}"></span><s>${nm(r.it.ex)}</s>${ico('fwd')}<b>${nm(r.pick)}</b></div>${chips(r)}</li>`).join('')}</ol>`:''}
  ${kept.length?`<div class="vkept"><small>Staying the same${kept.some(r=>r.alts.length)?'. Tap one to swap it':''}</small><div class="chips">${kept.map(r=> r.alts.length? `<button class="chip sm ico${op===r.key?' on':''}" data-act="wizopen" data-key="${r.key}" aria-expanded="${op===r.key}">${nm(r.it.ex)}${ico('swap')}</button>`: `<span class="chip sm flat">${nm(r.it.ex)}</span>`).join('')}</div>
    ${kept.filter(r=>r.key===op).map(r=>`<div class="vopen"><small>Swap ${nm(r.it.ex)} for</small>${chips(r)}</div>`).join('')}</div>`:''}</div>`; }
// two weeks (or workouts) side by side, muscle by muscle
function compareCard(a,b,la,lb){ const ms=MAIN, sc=Math.max(4,...ms.map(m=>Math.max(a[m]||0,b[m]||0)))*1.05, close=ms.filter(m=>Math.abs((a[m]||0)-(b[m]||0))<=Math.max(1.5,(a[m]||0)*.25)).length;
  return `<div class="cmp"><div class="ins ${close>=11?'good':''}">${ico(close>=11?'check':'spark')}<div><b>${close} of 12 muscles get about the same work</b><span>${close>=11?'Different exercises, same coverage.':'Swap a move back, or pick a different one, to bring the rest closer.'}</span></div></div>
    <div class="cleg"><span class="ca">${esc(la)}</span><span class="cb">${esc(lb)}</span></div>
    <ul class="cbars">${ms.map(m=>`<li class="g-${GRP(m)}"><span class="mn"><span class="gd g-${GRP(m)}"></span>${esc(mName(m))}</span><span class="cbx"><i class="a" style="width:${Math.min(100,(a[m]||0)/sc*100)}%"></i><i class="b" style="width:${Math.min(100,(b[m]||0)/sc*100)}%"></i></span><b>${fmt(a[m]||0)}<small>${fmt(b[m]||0)}</small></b></li>`).join('')}</ul></div>`; }

/* ---------- the guided builders ---------- */
function buildWizard(W){ const step=(n,t,sub,body)=>`<div class="dstep"><div class="dsh"><span class="dn">${n}</span><div><b>${t}</b>${sub?`<small>${sub}</small>`:''}</div></div>${body}</div>`;
  const head=(t,s)=>`<header class="phd bhd">${bBack}${ttl('spark',t,'gold',s,'h1')}</header>`;
  const mixPick=step(2,'How much to change','',`<div class="mixes">${Object.entries(MIXES).map(([k,[n,d]])=>`<button class="mix${W.mix===k?' on':''}" data-act="wizset" data-f="mix" data-v="${k}"><b>${n}</b><small>${d}</small></button>`).join('')}</div>`);
  if(W.kind==='weekvar'){ const T=S.weeks[W.src]||S.weeks[S.wmain]; W.src=T.id; const g=S.gear.sets[T.gear]||S.gear.sets[S.gear.def];
    const los=[...new Set(T.days.filter(x=>x&&S.loadouts[x]))], drafts=los.map(lo=>({L:S.loadouts[lo],rows:varyRows(S.loadouts[lo],W.mix,W.picks,g)}));
    const draftLo={}; for(const d of drafts) draftLo[d.L.id]={items:d.rows.map(r=>r.out)};
    const a=tplVol(T), b=weekVol({loadouts:draftLo,week:T.days}), name=W.name||nextWeekName(), n=drafts.reduce((x,d)=>x+d.rows.filter(r=>r.pick).length,0);
    return `${head('A variation week','Same muscles, a fresh mix of exercises')}<div class="cols"><div class="card wizc">
      ${step(1,'Week to vary','',`<div class="chips">${Object.values(S.weeks).map(X=>`<button class="chip wtn c-${X.c}" data-act="wizset" data-f="src" data-v="${X.id}" aria-pressed="${X.id===T.id}"><i></i>${esc(X.name)}</button>`).join('')}</div>`)}
      ${mixPick}
      ${step(3,'The swaps',`${n} exercises change. Tap another option to use it instead`,drafts.map(d=>swapList(d.L,d.rows)).join(''))}</div>
      <div><div class="card wizc wizside">${step(4,'Does it still add up?',`${esc(T.name)} next to the new week`,compareCard(a,b,T.name,name))}
        ${step(5,'Save it','',`<label class="field">Name<input id="wizname" maxlength="24" value="${esc(name)}"></label>
          <label class="tgl"><input type="checkbox" data-act="wizrot"${W.rot!==false?' checked':''}><span><b>Add it to the rotation</b><small>Right after ${esc(T.name)}, so they alternate</small></span></label>
          <button class="btn go" data-act="wizsave">Save the new week</button>`)}</div></div></div>`; }
  if(W.kind==='wovar'){ const L=S.loadouts[W.src]||Object.values(S.loadouts)[0]; if(!L) return head('A variation workout','')+'<p class="note">Build a workout first.</p>'; W.src=L.id;
    const rows=varyRows(L,W.mix,W.picks,S.gear.sets[S.gear.def]), name=W.name||varName(L.name);
    return `${head('A variation workout','Same muscles, different exercises')}<div class="cols"><div class="card wizc">
      ${step(1,'Workout to vary','',`<div class="chips">${Object.values(S.loadouts).map(X=>`<button class="chip" data-act="wizset" data-f="src" data-v="${X.id}" aria-pressed="${X.id===L.id}"><span class="lk k-${LOKIND(X.name)}"></span>${esc(X.name)}</button>`).join('')}</div>`)}
      ${mixPick}${step(3,'The swaps','Tap another option, or Keep',swapList(L,rows))}</div>
      <div><div class="card wizc wizside">${step(4,'Does it still add up?','One session, side by side',compareCard(loVol(L.items.filter(x=>!exOf(x).warm)),loVol(rows.map(r=>r.out).filter(x=>!exOf(x).warm)),L.name,name))}
        ${step(5,'Save it','',`<label class="field">Name<input id="wizname" maxlength="24" value="${esc(name)}"></label><button class="btn go" data-act="wizsave">Save the new workout</button><p class="note sm">Then put it on any day from a week's page.</p>`)}</div></div></div>`; }
  if(W.kind==='weekfresh') return `${head('A new week from Spotter','Pick a split, days and time; Spotter balances the whole body')}${designerHTML('build')}`;
  if(W.kind==='wofresh'){ const g=S.gear.sets[W.gear]||S.gear.sets[S.gear.def]; W.gear=g.id; W.groups=W.groups||['chest','back']; W.mins=W.mins||S.prof.mins||30;
    const P=buildPlan(Object.assign({},S.prof,{days:1,mins:W.mins}),g,[],{style:'custom',custom:{0:W.groups}}), L=P.loadouts[P.week[0]]||{items:[]}; ui.wofresh=L;
    const v=loVol(L.items.filter(x=>!exOf(x).warm)), ms=MAIN.filter(m=>(v[m]||0)>=.5), mx=Math.max(4,...ms.map(m=>v[m]||0)), name=W.name||L.name||'New workout';
    return `${head('A new workout from Spotter','Pick the muscles and the time')}<div class="cols"><div class="card wizc">
      ${step(1,'Muscles','Pick one or more',`<div class="chips">${Object.entries(GROUPS_PICK).map(([k,n])=>`<button class="chip" data-act="wizgrp" data-v="${k}" aria-pressed="${W.groups.includes(k)}">${n}</button>`).join('')}</div>`)}
      ${step(2,'Minutes','',minsSlider('wo',W.mins))}
      ${step(3,'Equipment','',`<div class="chips">${Object.values(S.gear.sets).map(x=>`<button class="chip ico" data-act="wizset" data-f="gear" data-v="${x.id}" aria-pressed="${x.id===g.id}">${ico(x.icon||'custom')}${esc(x.name)}</button>`).join('')}</div>`)}</div>
      <div><div class="card wizc wizside">${step(4,'Your workout',`${plural(L.items.filter(x=>!exOf(x).warm).length,'exercise')} · about ${fullMins(L.items)} min`,`${exList(L.items)}${ms.length?`<ul class="tbars">${ms.map(m=>`<li class="g-${GRP(m)}"><span class="mn"><span class="gd g-${GRP(m)}"></span>${esc(mName(m))}</span><span class="tbar"><i class="fill" style="width:${Math.min(100,(v[m]||0)/mx*100)}%"></i></span><b>${fmt(v[m]||0)}</b><span></span></li>`).join('')}</ul>`:''}`)}
        ${step(5,'Save it','',`<label class="field">Name<input id="wizname" maxlength="24" value="${esc(name)}"></label><button class="btn go" data-act="wizsave">Save the new workout</button><p class="note sm">Then put it on any day from a week's page.</p>`)}</div></div></div>`; }
  ui.bview='home'; return AUTO()? autoHome(): buildHome(); }
// names for new workouts: a variation of Upper A is Upper A2, of Push is Push 2; a name already in use gets a number
function loNames(){ return new Set(Object.values(S.loadouts).map(L=>L.name)); }
function uniqLo(name){ const ns=loNames(); if(!ns.has(name)) return name; for(let n=2;n<99;n++){ const x=`${name.slice(0,21)} ${n}`; if(!ns.has(x)) return x; } return name; }
function varName(base){ base=base.replace(/ · \w+$/,'').replace(/( [A-Z])\d+$/,'$1').replace(/ \d+$/,'').trim(); const ns=loNames(), sep=/ [A-Z]$/.test(base)?'':' ';
  for(let n=2;n<99;n++){ const x=`${base.slice(0,21)}${sep}${n}`; if(!ns.has(x)) return x; } return base; }
function wizSave(){ const W=ui.wiz, nm=(($('#wizname')||{}).value||'').trim().slice(0,24), u=snapshot();
  if(W.kind==='weekvar'){ const T=S.weeks[W.src], g=S.gear.sets[T.gear]||S.gear.sets[S.gear.def], map={}, name=nm||nextWeekName();
    freezePast();
    for(const lo of new Set(T.days.filter(Boolean))){ const L=S.loadouts[lo]; if(!L) continue; const rows=varyRows(L,W.mix,W.picks,g);
      const nl={id:newId(),name:varName(L.name),items:rows.map(r=>Object.assign({},r.out,{id:newId()}))}; S.loadouts[nl.id]=nl; map[lo]=nl.id; }
    const id=newWeek(name,T.days.map(x=>x?map[x]:null),T.gear), seq=S.rot.seq.filter(x=>S.weeks[x]);
    if(W.rot!==false){ if(seq.length<=1){ S.rot.seq=[T.id,id]; S.rot.start=wkStart(todayISO()); } else S.rot.seq.splice(seq.indexOf(T.id)+1,0,id); }
    persist(); ui.wiz=null; ui.bview='week'; ui.btpl=id; render(); scrollTo(0,0);
    toast(`${name} saved: the same muscles, a fresh mix of exercises.`,u,W.rot!==false?`Rotation: ${S.rot.seq.map(x=>S.weeks[x].name).join(', ')}.`:'Set it for any week from the calendar.'); return; }
  if(W.kind==='wovar'||W.kind==='wofresh'){ let items;
    if(W.kind==='wovar'){ const L=S.loadouts[W.src]; items=varyRows(L,W.mix,W.picks,S.gear.sets[S.gear.def]).map(r=>Object.assign({},r.out,{id:newId()})); }
    else items=(ui.wofresh?ui.wofresh.items:[]).map(it=>Object.assign({},it,{id:newId()}));
    const id=newId(); S.loadouts[id]={id,name:nm||'New workout',items}; persist(); ui.wiz=null; ui.bview='workout'; ui.bwo=id; render(); scrollTo(0,0);
    toast(`${S.loadouts[id].name} saved.`,u,'Put it on a day from any week\'s page.'); } }
// compare one week with another
function openCompare(a,b){ const A=S.weeks[a], others=Object.values(S.weeks).filter(x=>x.id!==a), B=S.weeks[b]||others[0]; if(!B) return;
  openSheet(`<div class="shh"><h2>Compare ${esc(A.name)}</h2><button class="btn ghost sm" data-act="close">Close</button></div>
    <div class="chips">${others.map(X=>`<button class="chip wtn c-${X.c}" data-act="bcmp" data-w="${a}" data-v="${X.id}" aria-pressed="${X.id===B.id}"><i></i>${esc(X.name)}</button>`).join('')}</div>
    ${compareCard(tplVol(A),tplVol(B),A.name,B.name)}`); }
