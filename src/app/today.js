/* ---------- Today ---------- */
function gearSum(g){ const eq=Object.keys(GEAR).filter(k=>k!=='db'&&hasEq(g,k)).map(pieceName);
  const db=g.has.db&&g.db.length? `dumbbells ${g.db.length>6? `${fmt(toU(g.db[0]))}–${fmt(toU(g.db[g.db.length-1]))} ${unit()}`: dbSummary(g)}`: '';
  const shown=eq.slice(0,5), extra=eq.length-shown.length;
  const all=[db,...shown,extra>0?`+${extra} more`:''].filter(Boolean); return all.length? cap1(all.join(' · ')): 'No equipment'; }
function greet(d){ if(d!==todayISO()) return esc(nice(d,{weekday:'long',month:'long',day:'numeric'}));
  const h=new Date().getHours(), w= h<5? 'Up late': h<12? 'Good morning': h<17? 'Good afternoon': 'Good evening';
  return esc(w+(S.prof.name? ', '+S.prof.name: '')); }
function weekStrip(d){ const ws=wkStart(d), today=todayISO();
  const chips=[0,1,2,3,4,5,6].map(i=>{ const dt=addD(ws,i), rr=planOf(dt), st=dayStatus(dt);
    return `<button class="dchip${dt===d?' on':''}${dt===today?' tdy':''}" data-date="${dt}" aria-pressed="${dt===d}" aria-label="${nice(dt,{weekday:'long',month:'long',day:'numeric'})}, ${esc(rr.L?dayTitle(dt):'Rest')}${st==='moved'?`, moved to ${dayName(S.missed[dt])}`:''}"><b>${DOW[i]}</b><span>${parseD(dt).getDate()}</span>${dotI(dt)}</button>`; }).join('');
  // the month and year always show, so it's clear where the week sits; a week across two months names both
  const e=addD(ws,6), a=parseD(ws), b=parseD(e), mo=dateTxt, lab= a.getMonth()===b.getMonth()? mo(a,{month:'long',year:'numeric'}): a.getFullYear()===b.getFullYear()? `${mo(a,{month:'short'})} to ${mo(b,{month:'short'})} ${b.getFullYear()}`: `${mo(a,{month:'short',year:'numeric'})} to ${mo(b,{month:'short',year:'numeric'})}`;
  return `<p class="wkmo"><b>${esc(lab)}</b>${ws!==wkStart(today)?`<button class="btn xs ghost" data-date="${today}">Back to today</button>`:''}</p><div class="wkrow"><button class="iconb" data-act="wk" data-d="-7" aria-label="Previous week">${ico('back')}</button><div class="days" role="group" aria-label="Day">${chips}</div><button class="iconb" data-act="wk" data-d="7" aria-label="Next week">${ico('fwd')}</button></div>`; }

/* ---------- the coach: short notes built from your plan, loadout and history ---------- */
function lastSession(exId,before){ let best=null; for(const k of Object.keys(S.progress).sort()){ if(k>=before) break; const l=S.progress[k].l; if(!l) continue;
  const sets=[]; for(const id in l) for(const x of l[id]) if(x.e===exId) sets.push(x); if(sets.length) best={d:k,sets}; } return best; }
function nextWeight(w,g,exId){ const own=exId? ownW(exId,g): (g.db||[]).slice().sort((a,b)=>a-b); return own.find(x=>x>w+.01)||null; }
function coachNotes(d){
  const r=planOf(d), items=itemsFor(d), g=gearOf(d), L=allLogs(), notes=[], today=todayISO();
  if(!r.L){
    return notes; }
  const past=L.filter(x=>x.d<d);
  if(!past.length) notes.push('First workout. Pick weights you could lift a few more times than asked. I\'ll help you adjust from there.');
  else { const gap=daysBetween(past[past.length-1].d,d); if(gap>=6) notes.push(`It has been ${gap} days. Keep the weights where they were and focus on good form. Your strength comes back quickly.`); }
  if(r.light) notes.push('Light day: 2 sets each. Easier days are part of the plan, not a step back.');
  const sw=items.filter(x=>x.auto&&x.auto.why==='gear');
  if(sw.length) notes.push(`You're on ${g.name}, so I swapped ${EX[sw[0].auto.from].name} for ${EX[sw[0].ex].name}${sw.length>1?` and ${sw.length-1} more`:''}.`);
  // ready to progress: every planned rep done last time at today's weight
  if(!r.L.auto) for(const it of items){ if(exOf(it).warm||exOf(it).type!=='reps') continue; const ls=lastSession(it.ex,d); if(!ls) continue;
    const w= it.wt==='bw'? 0: +it.wt; if(ls.sets.length>=it.sets&&ls.sets.every(x=>x.r>=it.reps&&Math.abs((x.w||0)-w)<.01)){
      const up=nextLoad(it,g,d); if(up){ notes.push(`You got every rep on ${exOf(it).name} last time. ${up}`); break; }
      const nw= w>0? nextWeight(w,g,it.ex): null;
      notes.push(nw? `You got every rep on ${exOf(it).name} last time. Try ${wDisp(nw)} today, or stay at ${wDisp(w)} and add a rep or two.`: `You got every rep on ${exOf(it).name} last time. Aim for one or two more reps per set today.`); break; } }
  if(d===today&&new Date().getHours()>=20&&notes.length<2) notes.push('Training late? Do the whole warm-up first, then lift as planned.');
  return notes; }
// coaching notes as tiles: the first sentence is the headline, the rest a short line under it
const coachCard=(notes,n)=>`<section class="notes">${notes.slice(0,n||2).map((t,i)=>{ const k=t.indexOf('. '), cut=k>0&&k<96, h=cut? t.slice(0,k+1): t, r=cut? t.slice(k+2): '';
  return `<div class="ins${i?'':' lead'}">${ico(/best|every rep|progress|done|real/i.test(t)?'up':/day|rest|recover|sleep/i.test(t)?'moon':'spark')}<div><b>${esc(h)}</b>${r?`<span>${esc(r)}</span>`:''}</div></div>`; }).join('')}</section>`;

const splitNote=n=>{ const k=n.indexOf('. '), cut=k>0&&k<96; return cut? {h:n.slice(0,k+1), t:n.slice(k+2)}: {h:n, t:''}; };
// everything the coach has to say about a day, grouped cleanly (when compact=true, plain "why" moves to coachWhisper so Home stays visual)
function coachPanel(d,compact){ const r=planOf(d), today=todayISO(), rows=[], p=S.progress[d], done=p&&logCount(p)>0;
  const mv= d<today&&S.missed[d]&&!done? movedRow(d): foldRow(d); if(mv) rows.push(mv);
  if(!r.L){ const fa=foldAhead(d); if(fa) rows.push(fa); return rows.length? notesCard(rows): ''; }
  if(!compact&&r.L.auto&&(r.L.why||[]).length){ const w=r.L.why; rows.push({tag:'', tone:'today', h:w[0], t:w.slice(1).join(' ')}); }
  { const T=lifeStage(d); if(T&&T.s==='preg') rows.push({tag:'', tone:'today', h:'When to stop', t:PREG_STOP}); }
  if(!compact) for(const n of coachNotes(d).slice(0,r.L.auto?1:2)) rows.push(Object.assign({tag:'', tone:'today'},splitNote(n)));
  return rows.length? notesCard(rows, r.L.auto&&!rows.some(x=>x.go)? 'Why this workout': 'Coach notes'): ''; }
// the coach in one line, with the rest a tap away. Leaves out what the new-gear banner above it already says
function coachWhisper(d,said){ const r=planOf(d); if(!r.L) return '';
  const all=[...(r.L.auto&&r.L.why? r.L.why: []), ...coachNotes(d)].filter(t=>t&&!(said&&t.startsWith('Breaking in'))); if(!all.length) return '';
  const h=`${ico('spark')}<b>${esc(all[0])}</b>`, rest=all.slice(1,3); return rest.length? `<details class="cwhisp"><summary>${h}<i class="chev" aria-hidden="true">›</i></summary>${rest.map(t=>`<p>${esc(t)}</p>`).join('')}</details>`: `<div class="cwhisp">${h}</div>`; }
// things to tell Spotter before the workout: a slim row above it, so they're seen without pushing the workout down
function checkIns(d){ const today=todayISO(), p=S.progress[d], rows=[]; if(d!==today||(p&&logCount(p))) return '';
  if(S.prof.done&&!Object.keys(S.prof.mob||{}).length) rows.push(['body','Do your Mobility Check','Three quick questions','data-act="mobopen"']);
  else if(mobDue()){ const k=Object.keys(POS).find(x=>['tight','weak','hard'].includes(mobOf(null,x))); rows.push(['body',`Recheck ${POS[k].n.toLowerCase()}`,'Three weeks in. Easier now?',`data-act="pq" data-q="${k}"`]); }
  const T=tmpOn(d); if(T) rows.push([S.gear.sets[T.g].icon||'custom',`${S.gear.sets[T.g].name} ${T.to===d?'today':'through '+nice(T.to,{weekday:'long'})}`,`Then back to ${S.gear.sets[S.gear.def].name}. Tap to change or end it`,'data-act="gearpick"']);
  return rows.map(([ic,h,t,go])=>`<button class="ckin" ${go}>${ico(ic)}<span><b>${esc(h)}</b><small>${esc(t)}</small></span><i class="chev" aria-hidden="true">›</i></button>`).join(''); }
/* the buttons under Start: where you're training, everything about today (how you feel, time, soreness, what to train), and
   anything you did outside the plan. Each says what it's set to, so nothing else on Home has to */
const hAct=(attrs,ic,lab,sub,on)=>`<button class="hbtn${on?' on':''}" ${attrs}>${ico(ic)}<b>${esc(lab)}</b><small>${esc(sub)}</small></button>`;
const hActivity=d=>{ const n=actsFor(d).length; return hAct(`data-act="actopen" data-d2="${d}"`,'out','Log activity',n? `${n} logged`: 'Golf, a hike',n); };
function hAdjust(d){ const f=feelOf(d), so=(S.sore[d]||[]).length, X=S.dayx[d]||{}, sub= f? FEELN[f]||ROUGH[f].n: so? `${so} sore`: X.mins? `${X.mins} min`: AUTO()? 'Energy, time': 'Time, workout';
  return hAct(`data-act="wday" data-d2="${d}"`,'edit',d===todayISO()?'Adjust today':'Adjust day',sub,!!(f||so||X.mins||X.type)); }
// (always the dumbbell, whatever is in use: a bodyweight set's own icon is a figure, too close to the one on Log activity)
const hGear=d=>{ const g=gearOf(d); return `<button class="hbtn" data-act="gearpick" aria-label="Equipment: ${esc(g.name)}. Tap to change">${ico('db')}<b>Equipment</b><small>${esc(g.name)}</small></button>`; };
const hRow=(...b)=>`<div class="hacts n${b.filter(Boolean).length}">${b.join('')}</div>`;
// food in one line, only with Lifting + light fuel. With both on, Diet is one swipe away on the card above, so it isn't said twice
function fuelStrip(d){ if(!appView().home.fuel) return ''; const ft=foodTargets(d), col=(v,l)=>`<span><b>${v}</b><small>${l}</small></span>`;
  return `<button class="fuelst" data-act="gofuel" aria-label="Food today">${ico('leaf')}${calFood()? col(numTxt(ft.cal),'kcal'): ''}${col(`${ft.pro[0]} to ${ft.pro[1]} g`,'protein')}${calFood()? '': col(S.unit==='kg'? `${ft.water} L`: `${Math.round(ft.water*33.8)} oz`,'water')}<i class="chev" aria-hidden="true">›</i></button>`; }
// this week on Home: the seven days, how far each part of the body is, and cardio
function homeWeekSummary(d){ const wkK=calOn()? burnWeek(wkStart(d)): 0, ws=wkStart(d), today=todayISO(), T= AUTO()? autoTargets(ws): targets(), doneV=wkDoneVol(ws);
  const dots=wkDates(ws).map((x,i)=>`<span class="hwd${x===today?' tdy':''}" role="img" aria-label="${DAYS[i]}, ${DOTN[dayDot(x)]}"><b>${DOW[i][0]}</b>${dotI(x)}</span>`).join('');
  const bar=(n,v,pct,c)=>`<li><span>${n}</span><i class="lbar"><b style="width:${pct}%${c?`;background:${c}`:''}"></b></i><small>${v}</small></li>`, AM=activeMain();
  const grps=[['push','Push'],['pull','Pull'],...(seatedOn()?[]:[['legs','Legs']]),['core','Core']].map(([g,n])=>{ const ms=AM.filter(m=>GRP(m)===g), v=ms.reduce((a,m)=>a+(doneV[m]||0),0), tg=ms.reduce((a,m)=>a+(T[m]||0),0)||1;
    return bar(n,`${Math.round(v)} of ${Math.round(tg)} sets`,Math.min(100,Math.round(v/tg*100)),heat(Math.min(1,v/tg))); }).join('');
  const cTgt=RX().cardio.wk||0, act=weekActCardio(ws), tot=Math.round(cardioWeek(ws)/60)+act, out=actWorkedNote(ws);
  return `<section class="hweek"><button class="hwh" data-go="plan"><span><b>This week</b><small>${weekCountTxt(weekCount(ws))}${wkK>=5?`, ${kcalTxt(wkK)} kcal est.`:''}</small></span><i class="chev" aria-hidden="true">›</i></button>
    <div class="hw7" role="group" aria-label="Days this week">${dots}</div>
    <ul class="hwl">${grps}${bar('Cardio',`${tot}${cTgt?` of ${cTgt}`:''} min`,cTgt? Math.min(100,Math.round(tot/cTgt*100)): tot? 100: 0,'var(--ph-cardio)')}</ul>
    ${out?`<p class="actnote">${esc(out)}</p>`:''}</section>`; }
function notesCard(rows,title){
  return `<section class="card cnotes">${ttl('spark',title||'Coach notes','ac')}<ul class="crows">${rows.map(x=>{ const body=`${x.tag?`<span class="ctag c-${x.tone}">${esc(x.tag)}</span>`:''}<b>${esc(x.h)}</b>${x.viz||''}${x.t?`<p>${esc(x.t)}</p>`:''}`;
    return `<li class="crow k-${x.tone}">${x.go? `<button class="crowb" ${x.go}><span>${body}</span><i class="chev" aria-hidden="true">›</i></button>`: body+(x.btn||'')}</li>`; }).join('')}</ul></section>`; }
// the phone won't save: say so before anything is lost, with the way to keep it
const saveFailCard=()=> SAVEBAD&&!LOADERR? `<section class="card loadfail"><h3>Spotter can't save right now</h3><p>This phone's storage is full, or the browser is blocking it. What you log could be lost when you close Spotter, so save a backup file now.</p><div class="lrow"><button class="btn mint" data-act="bkdown">Save a backup file</button></div></section>`: '';
// saved data that couldn't be opened: say so, and offer it as a backup file (it's never written over)
const loadFailCard=()=> LOADERR? `<section class="card loadfail"><h3>Your saved data couldn't be opened</h3><p>It's kept safe on this device, and nothing will be saved over it. Save it as a backup file now, then restore it after Spotter updates.</p><div class="lrow"><button class="btn mint" data-act="rescuedl">Save it as a backup file</button><button class="btn ghost" data-act="bkopen">Restore a backup</button></div></section>`: '';
// fixed-height swipeable Hero Window on Home: Workout | Diet (both panes share one CSS Grid row so height never shifts on swipe)
function homeHeroDeck(d,woHTML){ const V=Object.assign({},appView().home), p=S.progress[d]||{};
  // food only, with a workout already under way: it's still here to finish
  if(woHTML&&!V.hero.includes('workout')&&logCount(p)&&!p.fin) V.hero=['workout',...V.hero];
  // only one side in use: that pane on its own, with no tabs to swipe between
  if(V.hero.length<2) return `<section class="hdeck solo" data-tab="${V.hero[0]}"><div class="hpane">${V.hero[0]==='diet'? dietHeroPane(d): woHTML}</div></section>`;
  const tab= ui.homeTab==='diet'? 'diet': 'workout', isD=tab==='diet';
  const tot=foodTotals(d), dietHTML=dietHeroPane(d);
  return `<section class="hdeck" data-tab="${tab}">
    <div class="hdeck-tabs" role="tablist" aria-label="Today focus">
      <button role="tab" class="hdt${!isD?' on':''}" data-act="htab" data-v="workout" aria-selected="${!isD}">${ico('db')}<span>Workout</span></button>
      <button role="tab" class="hdt d${isD?' on':''}" data-act="htab" data-v="diet" aria-selected="${isD}">${ico('leaf')}<span>Diet</span>${tot.n?`<em>${calFood()? numTxt(tot.cal): `${tot.p} g`}</em>`:''}</button>
      <i class="hdt-ind" aria-hidden="true"></i>
    </div>
    <div class="hdeck-vp" data-hdeck="1">
      <div class="hdeck-track" style="transform:translate3d(${isD?-100:0}%,0,0)">
        <div class="hpane${isD?' peek':''}"${isD?' aria-hidden="true"':''}>${woHTML}</div>
        <div class="hpane${!isD?' peek':''}"${!isD?' aria-hidden="true"':''}>${dietHTML}</div>
      </div>
    </div>
  </section>`; }
// the numbers under a hero's title, in one line
const heroStats=a=>`<ul class="hst">${a.filter(Boolean).map(([v,l])=>`<li><b>${v}</b><span>${l}</span></li>`).join('')}</ul>`;
// Home, a part at a time: it stops between them while the app is opening (src/boot.js), and is drawn in one go every other time
function viewToday(){ const g=todaySteps(); let r; do r=g.next(); while(!r.done); return r.value; }
function* inTurn(...F){ let h=''; for(const f of F){ if(BOOT.due()) yield; h+=f(); } return h; }
function* todaySteps(){
  const d=ui.date, r=planOf(d), items=itemsFor(d), p=S.progress[d]||{d:{}}, today=todayISO(), g=gearOf(d), V=appView().home;
  const total=setsOf(work(items)), done=work(items).reduce((a,it)=>a+doneOf(p,it),0);
  if(BOOT.due()) yield; const strip=`<header class="thd">${weekStrip(d)}</header>`+loadFailCard()+saveFailCard(), actBanner=actDayBanner(d); if(BOOT.due()) yield;
  // food only: no workout cards, unless one is already underway
  if(!V.hero.includes('workout')&&!(logCount(p)&&!p.fin)&&ui.live!==d){ SES=null; return strip+`<div class="tview">${homeHeroDeck(d,'')}${actBanner}</div>`; }
  // rest day: what's next, a way to train anyway, and a short recovery session
  if(!r.L){ let nx=null; for(let k=1;k<8;k++){ const dt=addD(d,k); if(planOf(dt).L){ nx=dt; break; } }
    const wo=`<section class="hero rest hhero">${scene('night')}<p class="hgr">${greet(d)}</p><h1>Rest day</h1><p class="meta">${nx?`Next up: ${esc(dayTitle(nx))}, ${esc(nice(nx,{weekday:'long'}))}`:'Nothing planned this week'}</p>${restKept(d)}
        ${hRow(hAct(AUTO()? `data-act="dayadj" data-d2="${d}"`: 'data-act="sugopen"','spark','Train today','Your call'),nx?hAct(`data-date="${nx}"`,'cal','See next',nice(nx,{weekday:'long'})):'',hActivity(d))}</section>`;
    return strip+`<div class="tview">${yield* inTurn(()=>homeHeroDeck(d,wo)+actBanner+fuelStrip(d),()=>recoveryCard(d),()=>homeWeekSummary(d),()=>coachPanel(d))}</div>`; }
  // your own workout, and none of it can be done here (Spotter's warm-up or cardio alone isn't a workout), or it's still empty
  if(!items.length||(!AUTO()&&!r.L.rec&&!r.L.sd&&!items.some(x=>!x.blk)&&!hasWork(d))){
    const wo=`<section class="hero hhero">${scene()}<p class="hgr">${greet(d)}</p><h1>${esc(r.L.name)}</h1><p class="meta">${r.L.items.length? `Nothing in this workout works with ${esc(g.name)}.`: 'This workout has no exercises yet. Add some on Train.'}</p>${hRow(hGear(d),hAct('data-act="goplan"','edit','Adjust day','Pick another'),hActivity(d))}</section>`;
    return strip+`<div class="tview">${homeHeroDeck(d,wo)}</div>`; }
  if(p.n&&d<today&&!p.fin&&!items.some(x=>p.l&&p.l[x.id]&&p.l[x.id].length)) return strip+`<div class="tview">${loggedCard(d)}</div>`;
  SES= sesLive(d)? d: null;   // the workout itself opens on its own layer (sessionView) over this page
  if(p.fin){ const s=daySummary(d), mins=p.s? Math.max(1,workMins(p)): 0, kc=calOn()? burnDay(d).kcal: 0;
    const line= s.bests.length? `New personal record on ${listJoin(s.bests.slice(0,2).map(b=>exLow(b.it.ex)))}. That's real progress.`: s.sets>=s.total? 'Every set done. Recovery starts now: eat well and sleep.': `${s.sets} of ${s.total} sets. Showing up is the part that counts most.`;
    const wo=`<section class="hero done hhero">${scene('done')}<p class="hgr ok">${ico('check')}Done</p><h1>${esc(dayTitle(d))}</h1>${heroStats([[s.sets,'sets'],s.lbs?[numTxt(Math.round(toU(s.lbs))),unit()]:[s.reps,'reps'],mins?[mins,'min']:0,kc>=5?[kcalTxt(kc),'kcal est.']:0])}<p class="hline">${esc(line)}</p>
        ${hRow(hAct('data-act="golive"','list','Open it','Every set'),hAct('data-act="reopen"','restart','Reopen','Add more'),hActivity(d))}</section>`;
    return strip+`<div class="tview">${homeHeroDeck(d,wo)}${actBanner}${fuelStrip(d)}
      ${(x=>x?`<section class="card">${x}</section>`:'')(rateCard(items,p,d))}${homeWeekSummary(d)}
      <section class="card">${ttl('check','What you did','good')}<ul class="flog">${s.rows.map(x=>`<li><b>${esc(EX[x.logs[0].e].name)}</b><span>${esc(logTxt(null,x.logs))}</span></li>`).join('')}</ul></section></div>`; }
  // ready to start
  const v=loVol(items), top=Object.entries(v).filter(([m])=>MAIN.includes(m)).sort((a,b)=>b[1]-a[1]).slice(0,4), rec=!!r.L.rec, nEx=items.filter(x=>!exOf(x).warm).length, kc=calOn()? burnPlan(items): 0, easy=r.light||(r.L.A&&r.L.A.W&&r.L.A.W.deload);
  const st= rec? [[minsOf(items),'min'],[items.length,'exercises']]: [[minsOf(items),'min'],[total,'sets'],[nEx,nEx===1?'exercise':'exercises']]; if(kc>=5) st.push([kcalTxt(kc),'kcal est.']);
  const wo=`<section class="hero lit hhero"><p class="hgr">${greet(d)}${easy?', a lighter week':''}</p><h1>${esc(dayTitle(d))}</h1>${heroStats(st)}
      ${movedHere(d)}
      ${top.length?`<div class="hmap"><div class="hbody tmb">${bodySVG(v,5)}</div><ul class="hmus">${top.map(([m,val])=>`<li><button class="hmb" data-act="mus" data-m="${m}"><i style="background:${heat(Math.min(1,val/5))}"></i><span>${esc(mName(m))}</span><small>${fmt(val)} ${fmt(val)==='1'?'set':'sets'}</small></button></li>`).join('')}</ul></div>`:''}
      <div class="hgo"><button class="btn go" data-act="start">${rec?(r.L.id==='auto'||r.L.sd?'Start stretching':'Start recovery'):done>0?`Continue, ${done} of ${total} sets`:'Start workout'}</button>
      ${hRow(hGear(d),r.bonus? hAct('data-act="bonusdel"','x','Not today','Remove it'): hAdjust(d),hActivity(d))}</div></section>`;
  const NG=breakIn(d,items), ban=NG&&!NG.seen? `<div class="ngl">${ico('spark')}<span>${esc(NG.text)}</span><button class="iconb sm" data-act="ngseen" aria-label="Got it">${ico('x')}</button></div>`: '';
  return strip+`<div class="tview">${yield* inTurn(()=>homeHeroDeck(d,wo)+ban+actBanner,()=>checkIns(d)+fuelStrip(d),()=>coachWhisper(d,!!ban),()=>coachPanel(d,true),()=>planList(d,items),()=>homeWeekSummary(d))}</div>`; }
/* a rest day's recovery: a quick check-in on how you feel, then a short session built from your last few days */
function recoveryCard(d){ const P=recoveryPlan(d), B=dayBlocks(d,[],gearOf(d),{plan:P}), items=[...B.warm,...B.cardio,...B.cool], past=d<todayISO(), ft=foodTargets();
  const basics= S.prof.sleep==='lo'? `Most repair happens while you sleep, so tonight's the night for 7 hours or more. Aim for ${ft.pro[0]} to ${ft.pro[1]} g of protein today too.`
    : `The repair itself happens in sleep and food: 7 hours or more tonight, and ${ft.pro[0]} to ${ft.pro[1]} g of protein today.`;
  return `<section class="card zone z-rec">${ttl('leaf','Recovery','good',`About ${P.mins} minutes, built from your last few days`)}
    ${past?'':`<p class="lbl">Anything sore today? <small>Tap the exact muscles</small></p>${soreChips(d)}`}
    <ol class="rlist">${items.map(it=>{ const ph=phaseOf(it); return `<li class="g-${ph}"><button class="rrow" data-guide="${it.ex}"><span class="athumb">${figThumb(it.ex)}</span><span class="exm"><b>${esc(exOf(it).name)}</b><span class="rxl">${rxLine(it)}</span><small>${ph==='cardio'?'Easy pace, you can talk':ph==='warm'?'Loosen up':'Stretch, breathe slowly'}</small></span></button></li>`; }).join('')}</ol>
    <ul class="rwhy">${P.why.map(w=>`<li>${esc(w)}</li>`).join('')}<li>${esc(basics)}</li></ul>
    ${past?'':`<button class="btn go" data-act="recstart">${ico('check')}Start recovery</button>`}</section>`; }
/* the plan for a day, in its parts: visual exercise cards with interactive phase tabs instead of a long dull list */
function rxLine(it){ const ex=exOf(it), n=x=>`<b>${x}</b>`, side=isTwoSided(it)?' each side':isSingleSideAdapt(it.ex)?(S.prof.adaptSide==='l'?' (left side)':' (right side)'):'', wx=withTxt(it), wd=it.lv? `level ${it.lv}`: +it.wt>0&&!ex.warm&&!wx? esc(loadTxt(it.ex,+it.wt)): '', w= wx? ` · ${rangeHtml(it.bd? bandTxt(it.bd): wx)}`: !wd? (it.dl? `, dial ${it.dl}`: ''): ex.eq==='pair'&&!isSingleSideAdapt(it.ex)? ` at ${wd} each`: ex.eq==='one'? ` with one ${wd}`: ` at ${wd}`;
  const unitN= cardioIt(it)&&it.sets>1? ['round','rounds']: ['set','sets'];
  const amt= ex.type==='time'? (it.sec>=120? `${n(Math.round(it.sec/60*10)/10)} min`: `${n(it.sec)} sec`): `${n(it.reps)} ${it.reps===1?'rep':'reps'}`;
  return it.sets>1? `${n(it.sets)} ${unitN[1]} <i>×</i> ${amt}${side}${w}`: `${amt}${side}${w}`; }
// compact card prescription badge: "3 × 6 · 15 lb" or "45 sec"
function rxChip(it){ const ex=exOf(it), wx=withTxt(it), wd=wx? (it.bd? bandTxt(it.bd): wx): it.lv? `Level ${it.lv}`: it.dl? `Dial ${it.dl}`: +it.wt>0&&!ex.warm? loadTxt(it.ex,+it.wt): '';
  const amt= ex.type==='time'? (it.sec>=120? `${Math.round(it.sec/60*10)/10} min`: `${it.sec}s`): `${it.reps}`;
  const base= it.sets>1? `${it.sets} × ${amt}`: amt;
  return base + (wd? ` · ${wd}`: !ex.warm&&ex.eq==='bw'? ' · BW': ''); }
// calm, non-pushy skill level-up banner when a bodyweight ladder tier's mastery target was cleanly met
function skillReadyCards(d,items){ const g=gearOf(d), lim=limSet(d), p=S.progress[d]||{d:{}}, out=[];
  for(const it of items){ const ex=exOf(it); if(!ex||!ex.tree||it.wt!=='bw'||it.ad||doneOf(p,it)>0) continue;
    if(ui.treeDismiss&&ui.treeDismiss[it.ex]===d) continue;
    const ev= it.treeUp? {state:'up',target:it.treeUp}: treeEval(it.ex,d,g,lim);
    if(ev.state==='up'&&ev.target&&EX[ev.target]&&!items.some(x=>x.ex===ev.target)){
      out.push(`<div class="tupcard"><div class="tupt"><span class="tbadge">${esc(treeBadge(ev.target))}</span><b>Ready for next step: ${esc(EX[ev.target].name)}</b><small>You hit every rep of your ${esc(ex.name)} target. Move up whenever you feel ready.</small></div><div class="tupb"><button class="btn mint sm" data-act="skillgo" data-id="${it.id}" data-ex="${ev.target}" data-d2="${d}">Try ${esc(EX[ev.target].name)}</button><button class="btn ghost sm" data-act="skillstay" data-ex="${it.ex}" data-d2="${d}">Stay here</button></div></div>`); }
  }
  return out.join(''); }
// Today's Workout visual showcase: phase flow tabs (defaulting to Lifting so key moves lead) + 2-column muscle-tinted exercise cards
function planList(d,items){ const NG=breakIn(d,items), parts=[]; for(const it of items){ const ph=phaseOf(it); if(!parts.length||parts[parts.length-1].ph!==ph) parts.push({ph,its:[]}); parts[parts.length-1].its.push(it); }
  if(!parts.length) return '';
  const defPh= parts.some(x=>x.ph==='main')? 'main': parts[0].ph, curPh= parts.some(x=>x.ph===ui.wph)? ui.wph: defPh, at=parts.findIndex(x=>x.ph===curPh);
  const lab=ph=> ph==='main'? 'Lifting': PHN[ph], met=(ph,its)=> ph==='main'? `${its.reduce((a,x)=>a+(+x.sets||0),0)} sets`: `${Math.max(1,Math.round(minsOf(its)))} min`;
  const tabs=parts.map(({ph,its})=>`<button class="wtab${ph===curPh?' on':''}" ${phA(ph)} data-act="wph" data-v="${ph}" role="tab" aria-selected="${ph===curPh}"><b>${lab(ph)}</b><small>${met(ph,its)}</small></button>`).join('');
  // one line for each move: its place, its name, what to do, and the family it trains
  const rows=(ph,its)=>its.map((it,i)=>{ const ex=exOf(it), g=exGroup(it.ex), up=ph==='main'&&p0(d)? pgTag(it): '', side=isTwoSided(it)?'each side':isSingleSideAdapt(it.ex)?(S.prof.adaptSide==='l'?'left side':'right side'):+it.wt>0&&ex.eq==='pair'&&!ex.warm?'each hand':'';
    const ff=foldFrom(d,it.id), why=it.auto? 'swapped for your equipment': ff? `${S.fold[d].add.find(a=>a.id===it.id).bump?'extra set from':'from'} ${dayName(ff)}`: '';
    const tag= NG&&NG.first===it.id? '<em class="pg ngb">New gear</em>': up||(ph==='main'? `<span class="wgrp g-${g}">${({push:'Push',pull:'Pull',legs:'Legs',core:'Core'})[g]||''}</span>`: '');
    return `<li><button class="mvr" data-guide="${it.ex}"><span class="wnum">${i+1}</span><span class="wcx"><b class="wname">${esc(ex.name)}</b><small class="wrx">${rangeHtml(rxChip(it))}${side?`, ${side}`:''}${why?`, ${esc(why)}`:''}</small></span>${tag}<i class="chev" aria-hidden="true">›</i></button></li>`; }).join('');
  // every part side by side in one track, so they all share the height of the tallest: moving between them moves nothing below.
  // A part with more than five moves shows five and scrolls inside
  const many=parts.some(x=>x.its.length>5);
  return skillReadyCards(d,items)+`<section class="wdeck" aria-label="Today's exercises"><div class="wdeck-h"><h3>${d===todayISO()?"Today's":esc(nice(d,{weekday:'long'}))+"'s"} lineup</h3><span class="wdeck-n">${plural(items.length,'exercise')}</span></div>
    <div class="wflow" role="tablist" aria-label="Workout phases">${tabs}</div>
    <div class="lvp"><div class="ltrack${many?' many':''}" data-n="${parts.length}" data-at="${at}" style="transform:translate3d(${-100*at}%,0,0)">${parts.map(({ph,its},i)=>`<div class="lpane${its.length>5?' more':''}" data-ph="${ph}"${i===at?'':' inert'}><ol class="lineup" ${phA(ph)}>${rows(ph,its)}</ol></div>`).join('')}</div></div></section>`; }
// to another part of the lineup: its pill lights up at once and the rows slide over (.ltrack, screens.css)
function lineTo(ph){ const w=$('#main .wdeck'), tr=w&&$('.ltrack',w), ps=tr? $$('.lpane',tr): [], i=ps.findIndex(x=>x.dataset.ph===ph); if(i<0) return; ui.wph=ph;
  for(const b of $$('.wtab',w)){ const on=b.dataset.v===ph; b.classList.toggle('on',on); b.setAttribute('aria-selected',String(on)); }
  ps.forEach((x,k)=>x.toggleAttribute('inert',k!==i)); tr.dataset.at=i; tr.classList.remove('drag'); tr.style.transform=`translate3d(${-100*i}%,0,0)`; }
const p0=d=>{ const p=S.progress[d]; return !(p&&p.fin); };
/* ---------- the workout session: its own full-screen layer ----------
   Header (leave, workout, sets done, equipment), a thin progress bar, the exercises in order, then the exercise:
   name, a big moving figure, and the target for this set in large type. The footer is pinned to the bottom of the
   screen, so the set button (or the timer and rest controls) is always in reach, on any phone. */
let SES=null;
// is the workout layer open for day d? Only after Start or Continue on Home was pressed. Opening the app, coming back to Home or
// changing something in the Menu never opens it by itself
function sesLive(d){
  return ui.live===d; }
function sessionView(d){ const r=planOf(d), items=itemsFor(d), p=S.progress[d]||{d:{}}, g=gearOf(d), today=todayISO();
  const total=setsOf(work(items)), done=work(items).reduce((a,x)=>a+doneOf(p,x),0), mins=workMins(p);
  const past= p.n&&d<today&&!items.some(x=>p.l&&p.l[x.id]&&p.l[x.id].length), it= past? null: sesCur(d,items,p), fin=!it, sc= past? {ph:'fin',lab:dayTitle(d),n:''}: secOf(it,items);
  // the top line says where you are in the workout (Warm-up, 3 of 3), in that section's colour; the workout's name moves under it
  const head=`<header class="s-band">${past?'':`<button class="s-grab" data-act="wqopen" aria-haspopup="dialog" aria-label="Today's exercises. Tap, or pull down, to see them all"><i aria-hidden="true"></i></button>`}<div class="s-head"><button class="iconb s-x" data-act="overview" aria-label="Close the workout for now. Your sets are kept">${ico('x')}</button>
      <button class="s-tt" data-sec="${PHX[sc.ph]}"${past?' disabled':' data-act="wqopen"'}><b class="s-sec" id="ssec" data-k="${esc(sc.lab)}">${secHTML(sc)}</b><small>${esc(past?'':dayTitle(d)+' · ')}${done} of ${total} sets${mins?` · ${mins} min`:''}${r.light?' · light day':''}${d!==today?` · ${esc(nice(d,{weekday:'short',month:'short',day:'numeric'}))}`:''}</small></button>
      <button class="s-gear" data-act="gearpick" aria-label="Equipment: ${esc(g.name)}. Tap to change">${ico(g.icon||'custom')}<span>${esc(g.name)}</span></button></div>
    <div class="s-prog" role="progressbar" aria-label="Sets done" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${done}"><i style="width:${total?done/total*100:0}%"></i></div>`;
  if(past) return head+`</header><section class="win" id="win"><div class="pane">${loggedCard(d)}<button class="btn ghost" data-act="overview">Close</button></div></section>`;
  // the exercises in order: the one you're on is the title, the ones either side sit smaller beside it (placed by carLay)
  // the moves in order, as pills: a big one for the move you're on, and a small copy of each that sits beside it, a little higher
  let wn=0; const PHI={warm:'flame',cardio:'heart',cool:'leaf'}, ci= it? items.indexOf(it): items.length;
  // a lifting move keeps its place in the lifting (the 2 of "Lifting 2 of 3"), done or not. Done is a green tick on the pill's
  // corner, the same whether you're on it or not (.ok in theme.css), so nothing inside the pill moves when a move is finished
  const icon=ph=> ph==='main'? String(++wn): ico(PHI[ph]||'flame');
  const rows=items.map((x,i)=>{ const full=doneOf(p,x)>=x.sets, ph=phaseOf(x); return {id:x.id, i, full, ph, on: i===ci, name:exOf(x).name, ic:icon(ph), lab:(ph==='main'?'Lifting':PHN[ph])+': '+exOf(x).name, note:noteFor(x,d)}; })
    .concat([{id:'fin', i:items.length, full:!!p.fin, ph:'fin', on:fin, name:'Finish', ic:'⚑', lab:'Finish'}]);
  const car=rows.map(r=>`<button class="xt${r.on?' on':''}${r.full?' ok':''}${r.id==='fin'?' fint':''}" role="tab" ${phA(r.ph)} aria-selected="${r.on}" data-act="tab" data-id="${r.id}" aria-label="${esc(r.lab)}${r.full?', done':''}${r.note?'. '+esc(r.note.text):''}"><span class="xn" aria-hidden="true">${r.ic}</span><span class="xl">${nwh(r.name)}</span>${r.note?`<span class="xbg k-${r.note.k}" aria-hidden="true">${ico(NOTEIC[r.note.k])}</span>`:''}</button>`).join('')
    +rows.map(r=>`<button class="xsp${r.full?' ok':''}${r.i===ci-1?' pv':r.i===ci+1?' nx':''}" ${phA(r.ph)} data-act="tab" data-id="${r.id}" tabindex="-1" aria-label="${r.i<ci?'Back to':'On to'} ${esc(r.name)}"><span class="xl">${nwh(r.name)}</span>${r.note?'<i class="xdt" aria-hidden="true"></i>':''}</button>`).join('');
  return head+`<div class="xcar" role="tablist" aria-label="Exercises in order. Swipe the card to move between them">${car}</div>${it? subLine(it,d): '<div class="xsub"></div>'}</header>
    <section class="win" id="win"><div class="pane" role="tabpanel">${it? paneFor(it,items,p,d): finPane(items,p,d)}</div></section>`; }
const nwh=t=> esc(t).replace(/(\S+-\S+)/g,'<span class="nw">$1</span>');
// which section the move belongs to, and where it falls in that section
function secOf(it,items){ if(!it) return {ph:'fin',lab:'Finish',n:''}; const ph=phaseOf(it), inPh=items.filter(x=>phaseOf(x)===ph);
  return {ph, lab: ph==='main'? 'Lifting': PHN[ph], n: inPh.length>1? `${inPh.indexOf(it)+1} of ${inPh.length}`: ''}; }
const secHTML=sc=>`<span>${esc(sc.lab)}</span>${sc.n?`<em>${sc.n}</em>`:''}`;
/* the colours go with the move, not after it. The instant a move is picked (a swipe let go past the line, or a tap on a pill,
   Next or the list) the whole screen takes that move's part and state, and the header says so. The card is still sliding;
   everything drawn in a phase colour crosses over in the same 220 ms (--ph-ease, theme.css). render() then finds it done. */
function phaseTo(id){ const ses=$('#ses'); if(!ses||ses.hidden||!SES) return; const d=ui.date, items=itemsFor(d), p=S.progress[d]||{d:{}}, it=items.find(x=>x.id===id)||null, sc=secOf(it,items);
  ses.dataset.phase=PHX[sc.ph]; ses.dataset.state=flowOf(it,d,p);
  const t=$('.s-tt',ses), b=$('#ssec',ses); if(t) t.dataset.sec=PHX[sc.ph]; if(!b) return; const was=b.dataset.k; b.dataset.k=sc.lab; b.innerHTML=secHTML(sc); if(was!==sc.lab) secIn(b); }
// the section line changes: the new one rises into place
function secIn(b){ SES_SEC=b.dataset.k; if(!RM.matches) b.animate([{opacity:0,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:220,easing:'cubic-bezier(.22,1,.36,1)'}); }
// what's different about today's version of a move: added, swapped, changed, or set to the weight you have.
// Shown as a small badge on the title (its symbol says which); tapping the title reads the whole note.
const NOTEIC={add:'plus',swap:'swap',edit:'edit',wt:'edit'};
function noteFor(it,d){ const subbed=!!(S.subs[d]||{})[it.id], md=(S.mods[d]||{})[it.id], added=(S.extra[d]||[]).some(x=>x.id===it.id), n=[]; let k='';
  if(added){ k=k||'add'; n.push('Added to today'); }
  if(subbed){ k=k||'swap'; n.push('Swapped in today'); } else if(it.auto){ k=k||'swap'; n.push(cap1(autoWhy(it))); }
  if(md){ const what=[md.sets&&'sets',md.reps&&'reps',md.sec&&'time',md.wt&&'weight'].filter(Boolean), w=what.length===1&&what[0]==='weight';
    k=k||(w?'wt':'edit'); n.push(what.length? cap1(what.length>1? what.slice(0,-1).join(', ')+' and '+what[what.length-1]: what[0])+' changed for today': 'Changed for today'); }
  if(it.wtFrom&&it.wtFrom!=='bw'){ k=k||'wt'; n.push(`Weight set to what you have (was ${wDisp(+it.wtFrom)})`); }
  return n.length? {k, text:n.join('. ')+'.'}: null; }
// under the name: what it works, and Swap (always one row; notes about today's version live on the title's badge)
function subLine(it,d){ const ex=exOf(it), timing=T&&T.id===it.id&&T.date===d;
  const ms=Object.entries(ex.hm||ex.m||{}).filter(([m,w])=>MUSCLES[m]&&w>=.35).sort((a,b)=>b[1]-a[1]).slice(0,3);
  const NG=breakIn(d), works=`<p class="sxw-m">${NG&&NG.first===it.id? '<i class="ngb">New gear</i>': ''}${ex.wk? ex.wk.slice(0,3).map((w,q)=>`<i class="${q?'h':''}">${esc(w)}</i>`).join(''): ms.slice(0,NG&&NG.first===it.id? 1: 3).map(([m,w])=>`<i class="${w<1?'h':''} g-${GRP(m)}">${esc(mName(m))}</i>`).join('')}</p>`;
  return `<div class="xsub">${works}${timing?'':`<button class="s-swap" data-act="swap" data-id="${it.id}" aria-label="Swap ${esc(ex.name)} for something else">${ico('swap')}<span>Swap</span></button>`}</div>`; }
// the move on screen: the one being timed; in the last five seconds of a rest, the one you're about to do; else the current one
/* ---------- the workout's three states ----------
   ready: a move you haven't started. Its sets, reps, weight and tip are up, and the big button at the bottom says Start.
     Nothing starts by itself. (After a move for the same main muscle, or before cardio, a quiet line under the button
     counts how long you've rested.)
   work: under way. Start turns it on, for reps and timed moves alike, and the exercise clock starts in the card's corner.
     The button is now Log set (or Pause and Done while a timer runs). Sets after the first never need Start again.
   rest: the countdown between sets of a move, or between rounds of cardio.
   (done: a finished move you came back to; fin: the finish card.) */
function flowOf(it,d,p){ if(!it) return 'fin';
  if(T&&T.date===d&&T.id===it.id) return 'work';
  if(R&&R.date===d&&!R.up&&!(T&&T.date===d)) return R.go? 'work': 'rest';
  if(doneOf(p,it)>=it.sets) return 'done';
  return exOf(it).type!=='time'&&going(it,p)? 'work': 'ready'; }
// has this move been started today? You tapped Start on it, or some of its sets are done (as this same move: one swapped
// in halfway through is a new move, so it waits for Start)
function going(it,p){ const X=p&&p.xt, n=doneOf(p,it); return !!X&&(X.c===it.id||X.t[it.id]!=null)||n>0&&(logOf(p,it,n-1)||{}).e===it.ex; }
/* the exercise clock: how long you've been on this move, counted from the time of day (so it's right after the phone locks
   or the page reloads). It runs on one move at a time; going to another starts that one at 0:00, and coming back to a move
   you left halfway carries on from where it was. Saved with the day (S.progress[d].xt). */
const xSecs=(p,id)=>{ const X=p&&p.xt; return !X? null: X.c===id? Math.max(0,Math.floor((Date.now()-X.at)/1000)): X.t[id]!=null? X.t[id]: null; };
function xStart(d,id){ const p=prog(d), X=p.xt||(p.xt={c:'',at:0,t:{}}); if(X.c===id) return; xStop(d); X.c=id; X.at=Date.now()-(X.t[id]||0)*1000; xRun(); }
function xStop(d){ const p=S.progress[d], X=p&&p.xt; if(X&&X.c){ X.t[X.c]=xSecs(p,X.c); X.c=''; X.at=0; } }
// as if it was never started (cancelled before the first set, or a different move took its place)
function xDrop(d,id){ const X=(S.progress[d]||{}).xt; if(!X) return; if(X.c===id){ X.c=''; X.at=0; } delete X.t[id]; }
let XTM=0;
// one look a second, just after the second changes
// putting the app away: remember when, so the stopwatch picks up from there and not from however long it was closed
const xPark=()=>{ const X=SES&&(S.progress[SES]||{}).xt; if(X&&X.c){ X.sn=Date.now(); saveLocal(); } };
document.addEventListener('visibilitychange',()=>{ if(document.hidden) xPark(); }); addEventListener('pagehide',xPark);
function xRun(){ clearTimeout(XTM); XTM=0; const p=SES&&S.progress[SES], X=p&&p.xt; if(!X||!X.c||HOLD.on) return; xDraw(); XTM=setTimeout(xRun,1010-(Date.now()-X.at)%1000); }
function xDraw(){ const p=S.progress[SES]; for(const e of document.querySelectorAll('#ses .xclk b')){ const v=xSecs(p,e.dataset.x), t=v==null? '': fmtT(v); if(t&&e.textContent!==t) e.textContent=t; } }
/* tap Start: the move is under way. Reps: straight to working. A timed one counts you in first (five seconds to get set) */
function beginMove(id){ const d=ui.date; lockDay(d); const it=itemsFor(d).find(x=>x.id===id); if(!it) return; if(R) stopRest(true);
  ui.edit=null; ui.logv=null; ui.rested=null; ui.active=id; xStart(d,id); persist(); buzz(30);
  if(exOf(it).type==='time') startTimed(id); else { sfx('next'); wake(); render(); } }
function sesCur(d,items,p){ if(T&&T.date===d) return items.find(x=>x.id===T.id)||curItem(items,p);
  if(ui.cele&&ui.cele.d===d){ const c=items.find(x=>x.id===ui.cele.id); if(c) return c; }
  if(R&&R.date===d&&!(ui.edit&&!ui.edit.auto)&&(R.go||R.end-Date.now()<=5000)){ const nx=items.find(x=>x.id===R.nid); if(nx) return nx; } return curItem(items,p); }
let SES_A=null, PPT=0, SES_SEC='', SES_DOCK='', CARD_RO=null;
function renderSes(){ const el=$('#ses'); if(!el) return; const d= ui.view==='today'&&SES&&!el.classList.contains('leave')? SES: null;
  if(!d){ if(!el.classList.contains('leave')){ if(HOLD.on) holdSes(false); el.hidden=true; el.innerHTML=''; el.className='ses'; document.body.classList.remove('ses-on'); SES_A=null; CAR.pos=null; } return; }
  // something is on top of the workout (Swap, or the pulled-down list): it holds still, and catches up in one go after
  if(HOLD.on&&!el.hidden&&SES_A){ HOLD.dirty=true; wqDraw(); return; }
  HOLD.dirty=false;
  const items=itemsFor(d), p=S.progress[d]||{d:{}}, cur=sesCur(d,items,p), aid= cur? cur.id: 'fin';
  // back on a move you left halfway: its clock picks up where it was
  if(cur&&p.xt&&p.xt.c!==cur.id&&!T&&!R&&flowOf(cur,d,p)==='work') xStart(d,cur.id);
  // already open: change only what changed, so the figure keeps moving and nothing flashes
  const wasCele=!!$('.pane:not(.peek) .sx3.cele',el), had=!el.hidden&&!!$('.pane',el), prev=SES_A, oldP=had&&$('.pane:not(.peek) .sxl-p',el), oldPH= oldP&&oldP.children.length? oldP.innerHTML: '';
  // a different move: its section colours go straight on (the card that slid in already showed them), no easing from the old one
  const moved=had&&prev!==aid; if(moved) el.classList.add('notr');
  if(had) morphHTML(el,sessionView(d)); else el.innerHTML=sessionView(d);
  if(moved){ void el.offsetWidth; requestAnimationFrame(()=>requestAnimationFrame(()=>el.classList.remove('notr'))); }
  const st=$('.s-tt',el); el.dataset.phase= st? st.dataset.sec: 'lifting';
  // the flow state of the move on screen (ready, work, rest, done or fin): the theme turns it into the calm or locked-in
  // look of the screen
  el.dataset.state= cur? flowOf(cur,d,p): 'fin';
  el.hidden=false; document.body.classList.add('ses-on'); SES_A=aid;
  const pn=$('.pane',el), rm=RM.matches;
  // a new figure is drawn straight away, not a frame later
  const now=performance.now(); for(const a of $$('[data-anim]',el)) if(!a.dataset.t0) paintAnim(a,now); animRun();
  subFit(); carMeasure(); carGo(had&&!rm); cueFit($('.pane:not(.peek)',el)||el);
  if(wasCele&&!$('.pane:not(.peek) .sx3.cele',el)&&!rm){ const st=$('.pane:not(.peek) .sxt-s',el); if(st) st.animate([{boxShadow:'inset 0 0 0 200px rgba(67,222,154,.85)'},{boxShadow:'inset 0 0 0 200px rgba(67,222,154,0)'}],{duration:650,easing:'ease-out'}); }
  const sec=$('#ssec',el), sk= sec? sec.dataset.k: ''; if(had&&sec&&sk!==SES_SEC) secIn(sec); SES_SEC=sk;
  // the set panel closing: it fades out over the figure instead of vanishing
  const np=$('.pane:not(.peek) .sxl-p',el); if(oldPH&&np&&!np.children.length&&prev===aid&&!rm){ const g=document.createElement('div'); g.className='sxl-p ghost'; g.setAttribute('aria-hidden','true'); g.inert=true; g.innerHTML=oldPH; np.after(g);
    g.animate([{opacity:1},{opacity:0,transform:'scale(.98)'}],{duration:320,easing:'ease'}).onfinish=()=>g.remove(); }
  // the buttons at the bottom change job (set, timer, rest): the new ones fade in
  const da=$('.pane:not(.peek) .s-act',el), dk= da? da.dataset.k||'': ''; if(had&&da&&dk!==SES_DOCK&&prev===aid&&!rm){
    // (Start is the same button all along: its colour eases over and only its words change)
    const w= SES_DOCK==='s'&&dk==='g'&&$('.s-go>span',da); if(w) w.animate([{opacity:0,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:320,easing:'cubic-bezier(.2,.8,.25,1)'});
    else da.animate([{opacity:0,transform:'scale(.97)'},{opacity:1,transform:'none'}],{duration:260,easing:'ease-out'}); } SES_DOCK=dk;
  // the card's border is the timer: it needs the card's size
  const card=$('.pane:not(.peek) .sxc',el); if(card){ cardFit(card); if(!CARD_RO&&'ResizeObserver' in window) CARD_RO=new ResizeObserver(es=>{ for(const e of es) cardFit(e.target); }); if(CARD_RO&&!card._ro){ card._ro=1; CARD_RO.observe(card); } }
  // moving to another exercise: start at the top, and slide the new card in from the side it came from
  if(had&&pn&&prev&&prev!==aid){ pn.scrollTop=0;
    if(!ui.noSlide&&!rm){ const ids=items.map(x=>x.id).concat('fin'), dir=ui.slideDir||Math.sign(ids.indexOf(aid)-ids.indexOf(prev));
      // the card slides in; what's on it fades up, but the button at the bottom stays at full strength (it only slides)
      if(dir){ const ez={duration:300,easing:'cubic-bezier(.2,.8,.25,1)'}; pn.animate([{transform:`translate3d(${dir*40}px,0,0)`},{transform:'none'}],ez);
        for(const c of $$(':scope > * > *:not(.s-dock):not(.s-act)',pn)) c.animate([{opacity:.25},{opacity:1}],ez); } } }
  ui.noSlide=0; ui.slideDir=0; xRun();
  // a set editor that just opened (or grew) slides fully into view
  if(ui.editScroll){ ui.editScroll=0; requestAnimationFrame(()=>{ const q=$('.pane:not(.peek) .sxl-p .qedit, .pane:not(.peek) .sxl-p',el); if(q) q.scrollTop=0; }); }
  // get the neighbouring cards ready while nothing is happening, so a swipe starts without a hitch
  clearTimeout(PPT); PPT=setTimeout(()=>(window.requestIdleCallback||(f=>f()))(()=>prepPeeks(),{timeout:600}),250);
  if(ui.sesIn){ ui.sesIn=0; sesAnim(el,'enter'); } }
/* ---------- the exercise names: the one you're on is the title, the ones either side wait above it ----------
   The previous move sits small at the top left, the next at the top right, each whole. Moving on, the next name grows and
   drops into the title's place while the title shrinks up into the corner (and the reverse going back), following your
   finger while you swipe the card. CAR.pos is where the row is (a fractional index); CAR.drag is a swipe in progress. */
const CAR={pos:null,drag:0,raf:0,a:0,b:0,t0:0,dur:0};
// measure the pills: the big one fits a little over half the width (smaller type first, then two lines); each small one
// gets the room left beside its neighbours' big pills, on up to three lines, with smaller type if a word is still too long
const CGAP=W=> W<340? 5: 8;
function carMeasure(){ const el=$('#ses .xcar'); if(!el) return; const W=el.clientWidth, big=$$('.xt',el), sm=$$('.xsp',el), gap=CGAP(W), pad= W<340? 2: 4; if(!W) return;
  // on a narrow phone the title gives a little width back, so the names beside it keep readable type
  const maxB=Math.round(W*(W<340? .5: .54)), maxW=Math.round(W*(W<340? .55: .6));
  // the row's room: from just under the progress bar to just over the muscle line. No name may be taller than that.
  const cr=el.getBoundingClientRect(), pg=$('#ses .s-prog'), sb=$('#ses .xsub'), sbr=sb&&sb.firstElementChild? sb.getBoundingClientRect(): null;
  CAR.top= pg? Math.round(pg.getBoundingClientRect().bottom-cr.top+4): -4; CAR.bot= sbr&&sbr.height? Math.round(sbr.top-cr.top-4): Math.round(cr.height+4);
  const tall=Math.max(30,CAR.bot-CAR.top);
  // a name measured once at this width is set from memory after that, so changing moves doesn't measure every pill again
  const put=(b,l,m)=>{ b.classList.toggle('wrap',!!m.wr); l.style.fontSize=m.f||''; b.style.maxWidth=m.mw||''; b._w=m.w; b._h=m.h; },
    keep=(k,b,l)=>{ const m={wr:b.classList.contains('wrap'),f:l.style.fontSize,mw:b.style.maxWidth,w:b.offsetWidth,h:b.offsetHeight}; CMEM.set(k,m); if(CMEM.size>400) CMEM.delete(CMEM.keys().next().value); b._w=m.w; b._h=m.h; };
  for(const b of big){ const l=$('.xl',b), key='b|'+W+'|'+tall+'|'+l.textContent, m=CMEM.get(key); if(m){ put(b,l,m); continue; }
    b.classList.remove('wrap'); l.style.fontSize=''; b.style.maxWidth=''; let f=parseFloat(getComputedStyle(l).fontSize);
    // one line if it fits at 14px or more; otherwise two balanced lines, a little wider
    while(b.offsetWidth>maxB&&f>14){ f-=.5; l.style.fontSize=f+'px'; }
    if(b.offsetWidth>maxB){ b.classList.add('wrap'); b.style.maxWidth=maxW+'px'; f=15; l.style.fontSize=f+'px'; while((l.offsetHeight>f*1.15*2+2||b.offsetHeight>tall)&&f>12){ f-=.5; l.style.fontSize=f+'px'; } snug(b,l); }
    keep(key,b,l); }
  sm.forEach((b,i)=>{ const nb=[big[i-1],big[i+1]].filter(Boolean).map(x=>x._w), room=Math.max(40,Math.floor((W-Math.max(...nb,0))/2-gap-pad));
    const l=$('.xl',b), key='s|'+W+'|'+room+'|'+tall+'|'+l.textContent, m=CMEM.get(key); if(m){ put(b,l,m); return; }
    l.style.fontSize=''; b.style.maxWidth=room+'px'; let f=parseFloat(getComputedStyle(l).fontSize);
    // a word wider than the pill, or more than three lines: step the type down (not below 10px)
    const tooBig=()=> l.scrollWidth>l.clientWidth+1||l.offsetHeight>f*1.2*3+2||b.offsetHeight>tall; while(tooBig()&&f>10){ f-=.5; l.style.fontSize=f+'px'; }
    // still too tall at the smallest type: let it be a little wider (it's scaled to fit beside the title), never taller than the row
    let mw=room; while(b.offsetHeight>tall&&mw<room*1.7){ mw+=6; b.style.maxWidth=mw+'px'; }
    snug(b,l); keep(key,b,l); }); }
const CMEM=new Map(); if(document.fonts&&document.fonts.addEventListener) document.fonts.addEventListener('loadingdone',()=>{ CMEM.clear(); carMeasure(); carLay(); });
// a pill whose name wraps keeps the width it was given; this pulls it in to its longest line
// (measured on screen, then divided by however much the pill is scaled right now, so a pill measured while it's
// small beside the title still gets its full-size width)
function snug(b,l){ const r=document.createRange(); r.selectNodeContents(l); const ln={}; for(const q of r.getClientRects()){ const k=Math.round(q.top); ln[k]=[Math.min((ln[k]||[1e9])[0],q.left),Math.max((ln[k]||[0,-1e9])[1],q.right)]; }
  const bw=b.getBoundingClientRect().width, sc= b.offsetWidth&&bw? bw/b.offsetWidth: 1;
  const tw=Math.max(0,...Object.values(ln).map(([a,z])=>z-a))/(sc||1); if(tw>0){ const extra=b.offsetWidth-l.offsetWidth; b.style.maxWidth=Math.ceil(tw+extra+1)+'px'; } }
function carLay(){ const el=$('#ses .xcar'); if(!el||CAR.pos==null) return; const big=$$('.xt',el), sm=$$('.xsp',el), W=el.clientWidth, H=el.clientHeight, pos=CAR.pos+CAR.drag, gap=CGAP(W), lift=7; if(!W) return;
  const n=big.length, k=Math.max(0,Math.min(n-1,Math.floor(pos))), f=pos-k, lerp=(a,b,t)=>a+(b-a)*t, cw=lerp(big[k]._w||0,(big[k+1]||big[k])._w||0,f), yc=H/2+lift/2;
  const T0=CAR.top!=null? CAR.top: -4, T1=CAR.bot!=null? CAR.bot: H+4;
  // kept inside the row: never up into the progress bar or down over the muscle line
  const put=(b,x,y,sc,op)=>{ const hh=b._h*sc/2; y= hh*2>=T1-T0? (T0+T1)/2: Math.max(T0+hh,Math.min(T1-hh,y));
    b.style.transform=`translate3d(${(x-b._w/2).toFixed(1)}px,${(y-b._h/2).toFixed(1)}px,0) scale(${sc.toFixed(3)})`; b.style.opacity=op.toFixed(3); b.style.visibility= op<.01? 'hidden': ''; };
  for(let i=0;i<n;i++){ const d=i-pos, ad=Math.abs(d), sg=Math.sign(d)||1, B=big[i], Sm=sm[i];
    // beside the big pill and a little higher (scaled down if the room beside it is short); further out it slides off the edge
    // (one further out leaves quickly, so the title sliding toward its place never meets it)
    const fit=Math.min(1,Math.max(.5,((W-cw)/2-gap-2)/Sm._w)), sw=Sm._w*fit, xs=W/2+sg*(cw/2+gap+sw/2), xo=sg>0? W+Sm._w/2+6: -Sm._w/2-6, x= ad<=1? lerp(W/2,xs,ad): lerp(xs,xo,Math.min(1,(ad-1)/.5)), y= yc-lift*Math.min(1,ad);
    // the big pill shrinks toward the small one's size as it leaves, and is gone before the small one shows,
    // so two names are never drawn over each other; the small one grows no taller than the title it replaces
    put(B,x,y,lerp(1,Math.min(1,sw/B._w),Math.min(1,ad)),ad<=.3? 1: Math.max(0,1-(ad-.3)/.2));
    put(Sm,x,y, ad<1? lerp(Math.min(1.5,B._w/Sm._w,B._h/Sm._h),fit,ad): fit, ad<.5? 0: ad<.7? (ad-.5)/.2: ad<=1? 1: Math.max(0,1-(ad-1)/.35));
    Sm.style.pointerEvents= ad>.6&&ad<1.4? '': 'none'; B.style.pointerEvents= ad<.4? '': 'none'; B.tabIndex= ad<.4? 0: -1; } }
function carIdx(){ const el=$('#ses .xcar'); if(!el) return -1; return $$('.xt',el).findIndex(b=>b.classList.contains('on')); }
// ease the row to the exercise that's on (or straight there, when the session first opens)
function carGo(anim,dur){ const k=carIdx(); if(k<0) return; if(CAR.pos==null||!anim){ cancelAnimationFrame(CAR.raf); CAR.raf=0; CAR.pos=k; CAR.drag=0; carLay(); return; }
  const from=CAR.pos+CAR.drag; if(Math.abs(from-k)<.001){ CAR.pos=k; CAR.drag=0; carLay(); return; }
  CAR.a=from; CAR.b=k; CAR.drag=0; CAR.t0=performance.now(); CAR.dur=dur||420; cancelAnimationFrame(CAR.raf);
  const step=t=>{ const u=Math.min(1,(t-CAR.t0)/CAR.dur), e=1-Math.pow(1-u,3); CAR.pos=CAR.a+(CAR.b-CAR.a)*e; carLay(); CAR.raf= u<1? requestAnimationFrame(step): 0; };
  CAR.raf=requestAnimationFrame(step); }
addEventListener('resize',()=>{ subFit(); carMeasure(); carLay(); });
// the card's border: a rounded rectangle that starts at the top middle and runs clockwise
let CWH=[360,480], CPW=0; const CR=26;
// the card's border, as the timer: it leaves the time pill's right edge, runs clockwise round the card and comes back
// into the pill's left edge (pw is the pill's width; tucked a few pixels under it so the line looks joined on)
function bdPath(w,h,pw){ const i=3, r=CR-i, half= pw? pw/2-4: 0, a=Math.min(w-i-r,w/2+half), z=Math.max(i+r,w/2-half);
  return `M${a} ${i}H${w-i-r}A${r} ${r} 0 0 1 ${w-i} ${i+r}V${h-i-r}A${r} ${r} 0 0 1 ${w-i-r} ${h-i}H${i+r}A${r} ${r} 0 0 1 ${i} ${h-i-r}V${i+r}A${r} ${r} 0 0 1 ${i+r} ${i}H${z}`; }
function cardFit(card){ const w=Math.round(card.offsetWidth), h=Math.round(card.offsetHeight); if(!w||!h) return; const pl=$('.tpill',card); CWH=[w,h]; if(pl) CPW=Math.round(pl.offsetWidth);
  const sv=$('.tbd',card); if(!sv) return; sv.setAttribute('viewBox',`0 0 ${w} ${h}`); const dd=bdPath(w,h,CPW); for(const q of $$('path',sv)) if(q.getAttribute('d')!==dd) q.setAttribute('d',dd); }
// the figure: one big view by default on a phone, both side and front on wider screens, or a 360° turn
const sesView=id=> ui.sview==='orbit'&&GLOK()? 'orbit': 'both';
// the reps you got in the set just done: the target is picked already, so a full set costs no taps and a short one costs one
function repPick(it,p,E,d,bare){ const L=logOf(p,it,E.k)||{}, dp=L.dp||[], P=dp[dp.length-1], lg= P? {pr:P.pr||P.r, r:P.r, w:P.w}: L, t=lg.pr||it.reps, r=lg.r||0, act= P? 'rpickp': 'rpick';
  const ch=[t,t-1,t-2,t-3,t-4].filter(x=>x>0), other=!ch.includes(r);
  const last= E.picked&&xReps(lg)<=t-2&&doneOf(p,it)>=it.sets&&lg.w>0? '<small>Next time starts a step lighter.</small>': '';
  return `<div class="rpick">${bare&&!last? '': `<span>Reps${isTwoSided(it)?'<small>Each side</small>':''}${last}</span>`}<div class="chips sm" role="group" aria-label="Reps you got in set ${E.k+1}">${ch.map(x=>`<button class="chip" data-act="${act}" data-r="${x}" aria-pressed="${!other&&r===x}" aria-label="${x} reps">${x}</button>`).join('')}<button class="chip" data-act="qopen" aria-pressed="${other}">${other? r: 'Other'}</button></div></div>${dp.length<3? finCard(it,lg,E): ''}`; }
// fell short of the target: finish the set at a lighter weight, for about the work that was left
// (the reps left, scaled up for the lighter weight so it is still as hard), then the sets to come move down with it
function finCard(it,b,E){ const F=E.fin; if(!F) return ''; const t=b.pr||it.reps;
  return `<div class="sfin" role="group" aria-label="Finish the set lighter"><p><b>${b.r} of ${t}.</b> Finish set ${E.k+1} lighter: <b>${F.r} more at ${esc(wDisp(F.w))}</b>. The rest waits until you're done.</p>
    <div class="gb"><button class="btn sm ghost" data-act="keepw">That's all</button><button class="btn sm mint" data-act="fin2" data-w="${F.w}" data-r="${F.r}">Finish at ${esc(wDisp(F.w))}</button></div></div>`; }
// after the rest of a set is finished lighter (or that's put off), the rest starts again, as after any set
function restAfter(d,it){ const items=itemsFor(d), p=prog(d), done=doneOf(p,it), itemDone=done>=it.sets, allDone=work(items).every(x=>doneOf(p,x)>=x.sets);
  const nx=items.slice(items.indexOf(it)+1).find(x=>doneOf(p,x)<x.sets)||items.find(x=>doneOf(p,x)<x.sets);
  if(!allDone&&S.rest>0&&(nx||!itemDone)) startRest(itemDone? nx: it, itemDone? doneOf(p,nx)+1: done+1, !itemDone, it); }
const finOn=(it,d)=> ui.fins&&ui.fins.id===it.id&&ui.fins.d===d? ui.fins: null;
// what to finish with: a lighter weight you own, and the reps that cover what was left of the set
function finOf(it,lg,d){ const t=lg.pr||it.reps, left=t-(lg.r||0); if(left<=0||!(lg.w>0)) return null;
  const own=ownW(it.ex,gearOf(d)).filter(v=>v<lg.w-.01); if(!own.length) return null; const w=liteW(it,lg,d)||own[own.length-1];
  return {w, r:Math.max(left,Math.min(left*2,Math.round(left*effW(it.ex,lg.w)/effW(it.ex,w))))}; }
// the sets still to come at a lighter weight: reps worked out from the set just done, so they ask for the same effort
// (about two reps left in the tank), between the plan's reps and six more than that, never over 20
function litePlan(it,lg,w2){ const t=lg.pr||it.reps, est=effW(it.ex,lg.w)*(1+((lg.r||0)+1)/30), r=Math.round(30*(est/effW(it.ex,w2)-1)-2);
  return Math.max(t,Math.min(t+6,20,r)); }
// a lighter weight you own that should get you back to the target reps (the heaviest one that does, else the lightest)
function liteW(it,lg,d){ if(!(lg.w>0)) return 0; const own=ownW(it.ex,gearOf(d)).filter(v=>v<lg.w-.01); if(!own.length) return 0;
  const fit=own.filter(v=>repsAt(Math.max(1,lg.r||0),effW(it.ex,lg.w),effW(it.ex,v))>=it.reps); return fit.length? fit[fit.length-1]: own[own.length-1]; }
const tLab=()=> T.phase==='lead'? 'Get ready': T.paused? 'Paused': T.sw===1? 'Switch sides': T.sw? 'Other side': T.half? 'First side': '';
const effChips=(it,fv)=>`<div class="seff"><span>Reps you had left</span><div class="chips sm" role="group" aria-label="Reps you had left at the end of ${esc(exOf(it).name)}">${[['e','4 or more'],['r','1 to 3'],['h','None']].map(([k,n])=>`<button class="chip" data-act="effort" data-ex="${it.ex}" data-v="${k}" aria-pressed="${fv===k}">${n}</button>`).join('')}</div></div>`;
/* ---------- the timer: the number at the top middle of the card, and the card's border filling clockwise ----------
   Yellow while a timed set runs. Rest is blue: the move fades and the set you just did comes up to check; five seconds
   out the border turns slowly to green and the next set comes back; at zero, Go. */
function tmState(it,d){ const now=Date.now();
  // the line held full for a moment at the end of a lead-in (Go) or a timed set (Done), so it visibly reaches the pill
  if(T&&T.date===d&&T.id===it.id&&T.hold) return T.hold.k==='go'? {cls:'tm-lead tm-go', lab:'', dig:'Go', pr:100}: {cls:'tm-work tm-done', lab:'', dig:'Done', pr:100};
  if(T&&T.date===d&&T.id===it.id){ const lead=T.phase==='lead', left= T.paused? T.paused/1000: (T.end-now)/1000, wl= lead? left: tWorkLeft(now);
    return {cls: lead? 'tm-lead': T.sw===1? 'tm-sw': 'tm-work', lab:tLab(), dig: lead? String(Math.max(1,Math.ceil(left))): T.sw===1? String(Math.max(1,Math.ceil(left-wl))): fmtT(wl), pr: linePr(now)}; }
  if(R&&R.date===d&&!(T&&T.date===d)&&!R.up){ if(R.go) return {cls:'tm-rest tm-fin tm-go', lab:'', dig:'Go', pr:100};
    const left=Math.max(0,(R.paused||R.end-now)/1000); return {cls: left<=5? 'tm-rest tm-fin': 'tm-rest', lab: R.paused? 'Paused': 'Rest', dig:fmtT(left), pr:linePr(now)}; }
  // ready, or a set of reps under way: no clock at the top, nothing between you and the set
  return flowOf(it,d,S.progress[d]||{d:{}})==='done'? TM_END: null; }
// every set of the move done: the pill says Done and the line runs all the way round, both green, and they stay
const TM_END={cls:'tm-done tm-end', lab:'', dig:'Done', pr:100};
// the top of the card: which set (tap to see or fix the ones you've done) on the left, the target on the right
// a set bar nobody sees, so a row of tiles is the same height whether or not it has a bar of sets
const SXD0='<span class="sxd sxd0" aria-hidden="true"><i></i></span>';
function statRow(it,p,d){ const F=finOn(it,d), twoS=isTwoSided(it); if(F) return `<div class="sxs fin" style="--n:3"><div class="sxt sxt-s"><small>Finish set</small><b>${F.k+1}<span>of ${it.sets}</span></b>${SXD0}</div><div class="sxt hi"><small>${twoS?'Reps each side':'Reps left'}</small><b>${F.r}</b></div><div class="sxt hi"><small>Lighter</small><b>${String(wDisp(F.w)).split(' ')[0]}<span>${String(wDisp(F.w)).split(' ')[1]||''}</span></b></div></div>`;
  const X=exOf(it), done=doneOf(p,it), timing=T&&T.id===it.id&&T.date===d, end=done>=it.sets&&!timing, time=X.type==='time', long=time&&it.sec>=120;
  const rwd= cardioIt(it)&&it.sets>1? 'Round': 'Set', sn= timing? T.set: Math.min(done+1,it.sets), tile=(lab,val,cls)=>`<div class="sxt${cls?' '+cls:''}"><small>${lab}</small><b>${val}</b></div>`;
  // the set: which one you're on, and a bar of all of them (tap it to see or fix the ones done)
  const segs= it.sets>1&&it.sets<=10? `<span class="sxd" aria-hidden="true">${Array.from({length:it.sets},(_,q)=>`<i class="${q<done?'d':q===done&&!end?'c':''}"></i>`).join('')}</span>`: SXD0;
  const cele=celeOn(it,d), sv= cele? `<span class="sxv"><b class="was">${it.sets>1?`${it.sets}<span>of ${it.sets}</span>`:'1'}</b><b class="ok now"><i class="okw">Complete</i></b></span>`: end? `<b class="ok"><i class="okw">Complete</i></b>`: it.sets>1? `<b>${sn}<span>of ${it.sets}</span></b>`: `<b>1</b>`;
  const setT= done>0? `<button class="sxt sxt-s${end&&!cele?' all':''}" data-act="logv" data-id="${it.id}" aria-label="${rwd}${end?'s all done':` ${sn} of ${it.sets}`}. Tap to see or change the ${done===1?'one':done} you've done"><small>${it.sets>1?rwd:'Sets'}<em>Edit</em></small>${sv}${segs}</button>`
    : `<div class="sxt sxt-s"><small>${it.sets>1?rwd:'Sets'}</small>${sv}${segs}</div>`;
  // the target: reps (or time), and the weight
  const amt= time? tile(twoS? 'Each side': X.ph==='cool'&&!X.rec? 'Hold': 'Time', `${long? Math.round(it.sec/60*10)/10: it.sec}<span>${long?'min':'sec'}</span>`)
    : tile(twoS? 'Reps each side': 'Reps', String(it.reps));
  // the weight, level or dial: tap it to change it, or to say how this machine counts
  const pl=+it.wt>0&&!X.warm&&platesOn(it.ex,d), w= +it.wt>0&&!X.warm? (pl? wDisp(plateSide(it.ex,+it.wt)): wDisp(+it.wt)).split(' '): null, many=!end&&!cele&&modesFor(it.ex).length>1;
  // two buttons in one tile: the label switches how this machine counts, the number opens it to change
  const nxm=many? modeNext(it.ex,gearOf(d)): '', mtile=(lab,val)=> many? `<div class="sxt sxt-m"><button class="mdsw" data-act="modecyc" data-id="${it.id}" aria-label="Counting by ${lab}. Tap to use ${nxm==='bw'?'time only':IMODES[nxm]}">${lab}${ico('swap')}</button><button class="mdv" data-act="modeopen" data-id="${it.id}" aria-label="${lab} ${String(val).replace(/<[^>]+>/g,' ')}. Tap to change it"><b>${val}</b></button></div>`: tile(lab,val);
  // a band, or what's added to your own weight: tap it to use another
  const ldc=!end&&!cele&&loadable(it,gearOf(d),d), ldb=(lab,val,cls)=> ldc? `<button class="sxt sxt-l${cls?' '+cls:''}" data-act="loadopen" data-id="${it.id}" aria-label="${lab}: ${esc(withTxt(it)||'just you')}. Tap to change it"><small>${lab}<em>Change</em></small><b>${val}</b></button>`: tile(lab,val,cls), ldt=loadTile(it,ldb,ldc&&!X.warm);
  const wt= ldt&&+it.wt>0? ldt: it.lv? mtile('Pin / Level',String(it.lv)): it.dl? mtile('Dial + Time',String(it.dl)): w&&many? mtile(pl?'Plates/side':'Weight',`${w[0]}<span>${w[1]}</span>`): w? tile(X.eq==='pair'&&!isSingleSideAdapt(it.ex)? 'Each hand': 'Weight', `${w[0]}<span>${w[1]}</span>`): ldt? ldt: !X.warm&&X.eq==='band'? tile('Load','Band','w'): !X.warm&&X.eq!=='bw'&&!time? tile('Load','BW','w'): X.warm&&many? mtile('Time only','–'): '';
  return `<div class="sxs" style="--n:${wt?3:2}">${setT}${amt}${wt}</div>`; }
// the set you just did, to check while you rest: reps one tap away, the weight, and (after the last set) how it felt
function setDone(it,p,E,d){ const lg=logOf(p,it,E.k); if(!lg) return ''; const X=exOf(it), reps=lg.s==null&&!X.warm, ask=doneOf(p,it)>=it.sets&&!X.warm, fv=((S.progress[d]||{}).f||{})[it.ex]||'';
  const nx= E.adv&&E.adv!=='fin'? itemsFor(d).find(x=>x.id===E.adv): null;
  const P=(lg.dp||[]).slice(-1)[0], head=(nx? `<p class="sdnx"><small>Next up</small><b>${esc(exOf(nx).name)}</b></p>`: '')
    +`<div class="sdh"><p><b>${it.sets>1? `${cardioIt(it)?'Round':'Set'} ${E.k+1} done`: 'Done'}</b>${reps? `<span>${P? `How many at ${esc(wDisp(P.w))}?`: `How many ${isTwoSided(it)?'reps each side':'reps'}?`}</span>`: ''}</p><button class="btn sm mint sdok" data-act="sdok">Confirm</button></div>`
    +(P? `<p class="sparts">${lg.r} at ${esc(wDisp(lg.w))}${lg.dp.map(y=>`, then ${y.r} at ${esc(wDisp(y.w))}`).join('')}</p>`: '');
  const wt= lg.lv? `Level ${lg.lv}`: lg.w>0? esc(loadTxt(it.ex,lg.w,d))+(lg.dp&&lg.dp.length? lg.dp.map(y=>`, then ${y.r} at ${esc(wDisp(y.w))}`).join(''): ''): '';
  const ld=lg.bd||lg.ad? loadTile(Object.assign({ex:it.ex},lg),(lab,val)=>`<span>${lab}</span><b>${val.replace('<span>',' ').replace('</span>','')}</b>`): '';
  const body= reps? repPick(it,p,E,d,true)+(ld? `<p class="sdw">${ld}<button class="btn xs" data-act="qopen">Change</button></p>`: '')+(wt&&!P? `<p class="sdw"><span>${lg.lv?'Machine':'Weight'}</span><b>${wt}</b><button class="btn xs" data-act="qopen">Change</button></p>`: P? `<p class="sdw"><span>Weights</span><b>${[lg.w].concat(lg.dp.map(y=>y.w)).map(w=>esc(wDisp(w))).join(', ')}</b><button class="btn xs" data-act="qopen">Change</button></p>`: '')
    : `<p class="sdw"><span>Time</span><b>${lg.s!=null? lg.s+' sec': esc(setTxt(lg))}</b><button class="btn xs" data-act="qopen">Change</button></p>`;
  return `<div class="sdone">${head}${body}${ask? effChips(it,fv): ''}</div>`; }
// between rounds of cardio: the same calm panel as a rest between sets, with what's next (the round is logged as timed;
// Edit on the round tile changes one)
function roundCard(it,p){ const n=doneOf(p,it), X=exOf(it), amt= X.type==='time'? `${it.sec>=120? Math.round(it.sec/60*10)/10+' min': it.sec+' sec'}`: `${it.reps} reps`;
  return `<div class="sdone rnd"><p class="sdh"><b>Round ${n} done</b></p><div class="rndb" aria-hidden="true"><i></i><i></i></div><p class="rndt">Slow, easy breaths.</p><p class="sdnx"><small>Next</small><b>Round ${n+1} of ${it.sets}, ${amt}</b></p></div>`; }
// every set done so far, to fix one that was missed
function logList(it,p,d){ const n=doneOf(p,it), X=exOf(it), fv=((S.progress[d]||{}).f||{})[it.ex]||'';
  const rows=Array.from({length:n},(_,q)=>{ const lg=logOf(p,it,q)||{}, short= lg.s==null&&lg.pr&&xReps(lg)<lg.pr;
    const what= lg.s!=null? `<b>${lg.s}</b><i>sec</i>${lg.dl?`<i class="at">dial ${lg.dl}</i>`:''}${lg.dm?`<i class="at">${distTxt(lg.dm)}</i>`:''}`: `<b>${lg.r||0}</b><i>${(lg.r||0)===1?'rep':'reps'}</i>${lg.lv?`<i class="at">level ${lg.lv}</i>`:lg.w>0?`<i class="at">${esc(loadTxt(it.ex,lg.w,d))}</i>`:withTxt(lg)?`<i class="at">${esc(withTxt(lg))}</i>`:''}${(lg.dp||[]).map(y=>`<i class="then">then ${y.r} at ${esc(wDisp(y.w))}</i>`).join('')}`;
    return `<button class="slg${short?' short':''}" data-act="sedit" data-id="${it.id}" data-k="${q}" aria-label="${cardioIt(it)?'Round':'Set'} ${q+1}: ${esc(lg.s!=null? lg.s+' seconds': setTxt(lg))}. Tap to change"><span>${cardioIt(it)?'Round':'Set'} ${q+1}</span><span class="slv">${what}</span><em>Change</em></button>`; }).join('');
  return `<div class="sdone"><p class="sdh"><b>Your sets</b><span class="sdb"><button class="btn xs ghost" data-act="sclear" data-id="${it.id}">Clear all</button><button class="btn xs" data-act="logv" data-id="${it.id}">Done</button></span></p><div class="slgs">${rows}</div>${n>=it.sets&&!X.warm? effChips(it,fv): ''}</div>`; }
// the main action at the bottom: the set button, Next when the sets are done, or what a running timer needs
function actFor(it,items,p,d){ const ex=exOf(it), done=doneOf(p,it), full=done>=it.sets;
  const sm=(act,lab,x)=>`<button class="btn s-sm" data-act="${act}"${x||''}>${lab}</button>`, ctl=(k,h)=>`<div class="s-ctl" data-k="${k}">${h}</div>`;
  // finishing a set lighter: one button for when it's done (Cancel goes back to the rest)
  const F=finOn(it,d); if(F) return ctl('fin two',sm('fincancel','Cancel')+`<button class="btn go s-go" data-act="finpart">${ico('check')}Set ${F.k+1} finished</button>`);
  // the moment: the button you pressed fills green from the bottom
  if(celeOn(it,d)) return ctl('cele',`<button class="btn go s-go s-cele" data-act="cele" aria-disabled="true">${ico('check')}${exOf(it).name.length>22?'Complete':`${esc(exOf(it).name)} complete`}</button>`);
  if(T&&T.id===it.id&&T.date===d){
    if(T.phase==='lead') return ctl('lead two',sm('tcancel','Cancel')+`<button class="btn go s-go" data-act="tskip">Start now</button>`);
    if(T.paused) return ctl('paused',sm('tcancel','Cancel')+`<button class="btn go s-go" data-act="tpause">Resume</button>`+sm('tdone','Done',' aria-label="Done now, and log the time so far"'));
    return ctl('work',sm('tadj','+15s',' data-d="15" aria-label="15 seconds more"')+`<button class="btn s-go s-pause" data-act="tpause">Pause</button>`+sm('tdone','Done',' aria-label="Done now, and log the time so far"')); }
  if(R&&R.date===d&&!(T&&T.date===d)&&!R.up){ const more=sm('radd','+15s',' data-d="15" aria-label="15 seconds more rest"'), nx=items.find(x=>x.id===R.nid);
    // the rest pauses (Pause, or Resume to go on); a rest before a timed set has Pause in place of −15s, since that set starts by itself
    if(R.paused) return ctl('rest paused',sm('rskip','Skip',' aria-label="Skip rest"')+`<button class="btn go s-go" data-act="rpause">Resume</button>`+more);
    return ctl('rest'+(R.go?' going':''),(nx&&exOf(nx).type==='time'? sm('rpause','Pause',' aria-label="Pause the rest"'): sm('radd','−15s',' data-d="-15" aria-label="15 seconds less rest"'))+`<button class="btn s-go s-rest" data-act="rskip">Skip rest</button>`+more); }
  if(full){ const nx=items[items.indexOf(it)+1]; return ctl('next',`<button class="btn go s-go" data-act="tab" data-id="${(nx||{id:'fin'}).id}">${nx?'Next exercise':'Finish the workout'}<span aria-hidden="true">›</span></button>`); }
  // not started yet: Start, whatever kind of move it is
  if(flowOf(it,d,p)==='ready') return ctl('start',`<button class="btn go s-go s-start" data-act="begin" data-id="${it.id}" aria-label="Start ${esc(ex.name)}${it.sets>1?`, ${cardioIt(it)?'round':'set'} ${done+1} of ${it.sets}`:''}">${PLAYI}<span>Start</span></button>`);
  return ctl('set',`<button class="btn go s-go" data-act="set" data-id="${it.id}"${it.sets>1?` aria-label="Log ${cardioIt(it)?'round':'set'} ${done+1} of ${it.sets}"`:''}>${ico('check')}<span>${ex.warm&&it.sets<2? 'Done': cardioIt(it)? 'Log round': 'Log set'}</span></button>`); }
const PLAYI='<svg viewBox="0 0 24 24" class="ic plyi" aria-hidden="true"><path d="M8 5.2v13.6L19 12z"/></svg>';
// a move's name stays on one line: long names step the type down to fit (and only wrap if even that isn't enough)
// the tip under the figure sits in a box three lines tall on every card, so the figure is the same size from move to move;
// a tip that needs more than three lines steps its type down (not below 12px) to fit
// the line under the title (what it works, and Swap) is always one row, so the header never grows: muscles at the
// end that don't fit are left off (the main one always shows), and if even that won't fit the type steps down a little
function subFit(){ const x=$('#ses .xsub'), m=x&&$('.sxw-m',x); if(!m) return; const ch=[...m.children];
  for(const i of ch) i.style.display=''; m.style.fontSize=''; for(const i of ch) i.style.fontSize='';
  const over=()=> x.scrollWidth>x.clientWidth+1||m.scrollWidth>m.clientWidth+1||x.offsetHeight>SUBH(x);
  for(let k=ch.length-1;k>0&&over();k--) ch[k].style.display='none';
  let f=12.5; while(over()&&f>10.5){ f-=.5; for(const i of ch) i.style.fontSize=f+'px'; } }
const SUBH=x=>{ const s=$('.s-swap',x); return Math.max(32,(s?s.offsetHeight:28)+4); };
const CUEM=new Map();
function cueFit(root){ for(const c of $$('.sxf .cue, .s-dock .cue',root)){ const sp=c.querySelector('span'); if(!sp) continue; const w=c.clientWidth; if(!w) continue;
  const k=w+'|'+sp.textContent, m=CUEM.get(k); if(m!=null){ sp.style.fontSize=m; continue; }
  sp.style.fontSize=''; const box=parseFloat(getComputedStyle(c).minHeight)||0; let f=parseFloat(getComputedStyle(sp).fontSize);
  while(box&&sp.offsetHeight>box+1&&f>12){ f-=.5; sp.style.fontSize=f+'px'; }
  CUEM.set(k,sp.style.fontSize); if(CUEM.size>300) CUEM.delete(CUEM.keys().next().value); } }
// the day's main lift: the working exercise with the most sets, favoring weighted moves that use several big muscles
function heroItem(d){ const its=itemsFor(d).filter(x=>!exOf(x).warm); if(!its.length) return null;
  const sc=x=>{ const e=exOf(x), big=Object.values(e.m||{}).filter(v=>v>=.5).length; return x.sets*(1+.2*big)*(+x.wt>0?1.3:1)*(e.type==='time'?.5:1); };
  return its.reduce((a,b)=>sc(b)>sc(a)? b: a); }
// open and close the session with a little motion: it grows out of the button you tapped, and shrinks back
function sesAnim(el,kind,after){ const r=ui.sesFrom, rm=RM.matches;
  el.style.setProperty('--ox',(r? r[0]: innerWidth/2)+'px'); el.style.setProperty('--oy',(r? r[1]: innerHeight*.8)+'px');
  el.classList.remove('enter','leave'); void el.offsetWidth; el.classList.add(kind);
  let burst=null; if(kind==='enter'&&!rm){ const x=r? r[0]: innerWidth/2, y=r? r[1]: innerHeight*.8, far=Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y));
    $$('.sesburst').forEach(b=>b.remove()); burst=document.createElement('div'); burst.className='sesburst'; burst.setAttribute('aria-hidden','true');
    { const f=SES&&itemsFor(SES).find(x=>x.id===ui.active)||(SES&&itemsFor(SES)[0]); if(f) burst.dataset.phase=PHX[phaseOf(f)]; }
    const d=SES, hero=d&&heroItem(d), hid=hero&&hero.ex, mode=hid&&bestView(hid);
    burst.style.cssText=`--ox:${x}px;--oy:${y}px;--s:${Math.ceil(far/20)+1}`;
    burst.innerHTML=`<i></i><div class="bx">${hid? (GLOK()? '<canvas class="bfig"></canvas>': figSVG(hid,.5,'bfig',mode)): ''}<b>Let's go</b>${d?`<small>${esc(dayTitle(d))}${hero?` · main lift: ${esc(exOf(hero).name)}`:''}</small>`:''}</div>`;
    document.body.appendChild(burst);
    // tap to skip
    burst.addEventListener('click',()=>{ for(const a of burst.getAnimations({subtree:true}).concat(el.getAnimations({subtree:true}))) if(!a.effect||a.effect.getComputedTiming().endTime!==Infinity) a.finish(); });
    // the day's main lift, one full rep: down and back up (or up and back down), timed to the burst
    const cv=$('canvas.bfig',burst); if(cv&&hid){ const t0=performance.now(), ez=q=>q<.5? 2*q*q: 1-2*(1-q)*(1-q);
      const step=now=>{ if(!burst.isConnected) return; const t=(now-t0)/1000;
        const u= t<.7? 0: t<1.45? ez((t-.7)/.75): t<1.6? 1: t<2.25? 1-ez((t-1.6)/.65): 0;
        if(!GL.up) need3D(); else try{ GL.paint(cv,hid,Math.round(u*50)/50,mode,BUILD); }catch(e){ return; } if(t<2.9) requestAnimationFrame(step); };
      requestAnimationFrame(step); } }
  // done when every animation in it has finished (with a timer as a backstop)
  let fired=false; const end=()=>{ if(fired) return; fired=true; clearTimeout(sesAnim.t); el.classList.remove(kind); if(burst) burst.remove(); if(after) after(); };
  clearTimeout(sesAnim.t); sesAnim.t=setTimeout(end, rm? 180: kind==='enter'? 3600: 460);
  // (endless ones, like the Ready bar's slow breathing, are left out: they never finish; leaving only waits on #ses itself)
  const an= (el.getAnimations? el.getAnimations(kind==='leave'? undefined: {subtree:true}).concat(burst? burst.getAnimations({subtree:true}): []): []).filter(a=>!a.effect||a.effect.getComputedTiming().endTime!==Infinity); if(an.length) Promise.all(an.map(a=>a.finished.catch(()=>{}))).then(end); else setTimeout(end,rm?160:400); }
function leaveSes(after){ const el=$('#ses'); if(!el||el.hidden){ after(); return; } sesAnim(el,'leave',()=>{ after(); renderSes(); }); }
function loggedCard(d){ const x=dayLog(d), p=S.progress[d], rows=[]; for(const id in (p.l||{})){ const l=p.l[id]; if(l.length) rows.push(`<li><b>${esc(EX[l[0].e].name)}</b><span>${esc(logTxt(null,l))}</span></li>`); }
  return `<section class="card"><h2>Logged: ${esc(p.n)}</h2><p class="note">${x?`${x.done} sets${x.mins?` · ${x.mins} min`:''}. `:''}Your plan has changed since, so this shows what you did that day.</p><ul class="flog">${rows.join('')}</ul></section>`; }
// pressing Start: a workout with nothing done yet opens on its first move. Before, it opened on whatever you last looked at,
// so peeking ahead at the stretches and closing meant the next Start began with one. A workout under way goes to the move
// you're part way through, or the first one left. A running timer or rest keeps its place
function fromTop(d){ if((T&&T.date===d)||(R&&R.date===d)) return; const p=S.progress[d]||{d:{}}, it=d===ui.date&&itemsFor(d).find(x=>x.id===ui.active), n=it? doneOf(p,it): 0;
  if(!hasWork(d)) unjump(d); else if(n>0&&n<it.sets) return;
  if(d===ui.date){ ui.active=null; ui.pane='watch'; ui.step=0; } }
function curItem(items,p){ if(ui.active==='fin') return null; let it=items.find(x=>x.id===ui.active); if(!it) it=items.find(x=>doneOf(p,x)<x.sets); return it||null; }
/* one exercise fills the screen without scrolling: what to do at the top, the stage in the middle (the moving figure,
   or a big timer while a timed set or a rest runs, or the set editor), and the sets with the main button at the bottom */
const CAL_CUE='Weights feel different on every machine. Pick one you could lift about 2 more times than asked. Spotter uses it from your first set on.';
function calNote(it,p,d){ const ld=(NEED[it.ex]||{}).load; if((ld!=='stack'&&ld!=='mach')||it.lv) return '';
  if(doneOf(p,it)>0) return ''; return lastExp(it.ex,d)? '': CAL_CUE; }
function skillCue(it,p,d){ const ex=exOf(it); if(!ex||!ex.tree||it.wt!=='bw'||it.ad||doneOf(p,it)>0) return '';
  const ev= it.treeUp? {state:'up',target:it.treeUp}: treeEval(it.ex,d,gearOf(d),limSet(d));
  if(ev.state==='up'&&ev.target&&EX[ev.target]) return `Ready for next step: ${EX[ev.target].name}. Open Swap anytime to try it.`;
  if(ev.state==='down'&&ev.target&&EX[ev.target]) return `Last session felt tough. ${EX[ev.target].name} is an easier step: open Swap to use it.`;
  return ''; }
function paneFor(it,items,p,d){
  const ex=exOf(it), timing=T&&T.id===it.id&&T.date===d, pane=ui.pane==='swap'? 'watch': ui.pane||'watch';
  const slow= it.pg&&/slow/.test(it.pg[1]||'')? (it.pg[0]==='down'? 'Much lighter today, so lower it slowly, about 3 seconds down. Slow reps keep it challenging.': 'Lower it slowly, about 3 seconds down. That keeps it hard until the next weight up is in reach.'): '';
  const st=ex.steps||[], cue= posNote(it.ex)||riskNote(it.ex,d)||dampNote(d,it)||calNote(it,p,d)||skillCue(it,p,d)||slow||gearCue(it,p,d)||(it.gr==='legs'? `Easy on your legs after today's leg work, so ${ex.name.toLowerCase()} instead of running or jumping.`: '')||(st.length>1? st[1]: st[0]||'');
  const E=ui.edit&&ui.edit.id===it.id? ui.edit: null, edOpen=!!E&&!E.auto, rest=!!R&&R.date===d&&!R.go&&!(T&&T.date===d)&&!R.up&&(R.paused||R.end-Date.now())>5000;
  // what takes the figure's place: the set editor, the set just done (while resting), or the list of sets done
  const fins=finOn(it,d), cele=celeOn(it,d), panel= cele||fins? '': edOpen? qEditor(it,p,E): rest&&E&&E.auto? setDone(it,p,E,d): rest&&R.same&&R.nid===it.id&&cardioIt(it)&&ui.logv!==it.id? roundCard(it,p): ui.logv===it.id&&doneOf(p,it)? logList(it,p,d): '';
  const tm= fins? null: cele? TM_END: tmState(it,d), v=noPose(it.ex)? 'both': sesView(it.ex), spin= pane==='watch'&&v==='orbit', cur= pane==='steps'? 'steps': spin? 'orbit': 'both';
  // a recovery item has its card in place of the figure, and no 360° view
  const opts= noPose(it.ex)? [['both','Picture'],['steps','Steps']]: [['both','Two views']].concat(GLOK()?[['orbit','360°']]:[]).concat([['steps','Steps']]);
  const seg=`<div class="vseg" role="group" aria-label="How to show the exercise">${opts.map(([k,l])=>`<button data-act="sview" data-v="${k}" aria-pressed="${cur===k}">${l}</button>`).join('')}</div>`;
  const fig= pane==='steps'? stepsStage(it.ex,1)
    : noPose(it.ex)? `<div class="fbox stage rec">${figSVG(it.ex)}<span class="phase">${esc(ex.tempo||'')}</span></div>`
    : `<div class="fbox stage${spin?' orbit':''}" data-anim="${it.ex}"${spin?` data-yaw="${ui.yaw}" data-auto="1"`:''}>${figSVG(it.ex,0,'',v)}<span class="phase"></span>${spin?'<span class="spinhint">Drag to turn</span>':''}</div>`;
  const [cw,ch]=CWH, dd=bdPath(cw,ch,CPW), pr= tm? tm.pr.toFixed(2): 0;
  // which running clock this card shows (T a timed set, R a rest or the count-up between moves), so every card showing it
  // ticks, the ones on either side too: a card swiped in never shows a stale time
  const clk= !tm||cele||tm===TM_END? '': T&&T.date===d&&T.id===it.id? 'T': R&&R.date===d&&!(T&&T.date===d)? 'R': '';
  // how long you've been on this move, in the card's corner, from Start to its last set
  const xs= cele||doneOf(p,it)<it.sets? xSecs(p,it.id): null, clkX= xs!=null&&(cele||flowOf(it,d,p)!=='ready'||(p.xt||{}).c===it.id)? `<span class="xclk" role="timer" aria-live="off" aria-label="Time on this exercise">${ico('clock')}<b data-x="${it.id}">${fmtT(xs)}</b></span>`: '';
  // cardio: what it burns, worked out as you go (the clock's tick keeps it moving), or what the whole of it comes to
  const kx= cardioIt(it)&&calOn()? `<span class="xkc" data-kc="${it.id}">${kcalLine(it,d)}</span>`: '';
  // resting before a move you haven't started: a quiet count under Start (nothing waits for it)
  const upN= R&&R.date===d&&R.up&&R.nid===it.id&&!(T&&T.date===d)? `<span class="s-rested">Resting <b class="rstd" data-clk="R">${fmtT(Math.floor(Math.max(0,(Date.now()-R.st)/1000)))}</b> of ${fmtT(R.mark)}</span>`
    : ui.rested&&ui.rested.id===it.id&&ui.rested.d===d&&flowOf(it,d,p)==='ready'? `<span class="s-rested ok">${ico('check')}Rested</span>`: '';
  const skipBtn=canSkipStation(it,items,p,d)? `<button class="s-skip" data-act="skipstation" data-id="${it.id}">Station taken? Do the next one</button>`: '';
  return `<div class="sx3${panel?' m-log':''}${tm?' '+tm.cls:''}${timing&&T.paused||!timing&&R&&R.date===d&&!R.up&&R.paused?' paused':''}${cele?' cele'+(ui.cele.lite?' lite':''):''}${fins?' m-fin':''}" ${phA(phaseOf(it))}>
  <section class="sxc s-fig"><i class="sxh" aria-hidden="true"></i><svg class="tbd" viewBox="0 0 ${cw} ${ch}" preserveAspectRatio="none" aria-hidden="true"><path class="tbd-t" d="${dd}"/><path class="tbd-g" data-clk="${clk}" d="${dd}" pathLength="100" stroke-dasharray="${pr} 100"/><path class="tbd-p" data-clk="${clk}" d="${dd}" pathLength="100" stroke-dasharray="${pr} 100"/></svg>
    ${clkX}${kx}<div class="tpill${tm?'':' off'}" role="timer" aria-live="off"><small>${tm? esc(tm.lab): ''}</small><b class="tdig" data-clk="${clk}">${tm? tm.dig: ''}</b></div>
    ${statRow(it,p,d)}
    <div class="sxl"><div class="sxl-f">${fig}</div><div class="sxl-p">${panel}</div></div>
    <div class="sxf">${pane==='steps'? stepCap(it.ex): pane==='watch'? (cue?`<p class="cue">${ico('spark')}<span>${esc(cue)}</span></p>`:'<p class="cue" aria-hidden="true"></p>'):''}${seg}</div></section>
  <div class="s-dock">${pane==='steps'? stepCap(it.ex).replace('class="cue stc"','class="cue stc dk"'): ''}<div class="s-act" data-k="${actKey(it,p,d)}">${actFor(it,items,p,d)}</div><div class="s-subact">${upN}${skipBtn}</div></div></div>`;
}
function canSkipStation(it,items,p,d){ if(!it) return false;
  const ex=exOf(it); if(!ex||ex.warm) return false;
  if(doneOf(p,it)>0) return false;
  if((T&&T.id===it.id&&T.date===d)||celeOn(it,d)||finOn(it,d)) return false;
  const ph=phaseOf(it);
  return items.some(x=>x.id!==it.id&&phaseOf(x)===ph&&doneOf(p,x)===0); }
function skipStation(id,d){ d=d||ui.date; const items=itemsFor(d), p=S.progress[d]||{d:{}}, cur=items.find(x=>x.id===id);
  if(!canSkipStation(cur,items,p,d)) return false;
  const u=snapshot(), prevAct=ui.active, ph=phaseOf(cur);
  lockDay(d);
  const list=itemsFor(d).filter(x=>phaseOf(x)===ph), ci=list.findIndex(x=>x.id===id);
  if(ci<0||list.length<2) return false;
  const curZ=(EX[cur.ex]&&EX[cur.ex].zone)||'floor';
  const after=list.slice(ci+1).concat(list.slice(0,ci));
  const pick=after.find(x=>doneOf(p,x)===0&&((EX[x.ex]&&EX[x.ex].zone)||'floor')!==curZ)
    ||after.find(x=>doneOf(p,x)===0);
  if(!pick) return false;
  const next=list.filter(x=>x.id!==cur.id);
  const pi0=next.findIndex(x=>x.id===pick.id);
  if(pi0!==ci){ next.splice(pi0,1); next.splice(ci,0,pick); }
  const pickZ=(EX[pick.ex]&&EX[pick.ex].zone)||'floor';
  let ins=ci+1;
  while(ins<next.length&&((EX[next[ins].ex]&&EX[next[ins].ex].zone)||'floor')===pickZ&&doneOf(p,next[ins])===0) ins++;
  next.splice(ins,0,cur);
  S.order=S.order||{};
  // (only this section's moves trade places; anything you moved between sections stays where you put it)
  { const ids=new Set(next.map(x=>x.id)); let q=0; S.order[d]=itemsFor(d).map(x=> ids.has(x.id)? next[q++].id: x.id); }
  if(R&&R.date===d&&R.nid===cur.id){ R.nid=pick.id; R.next=EX[pick.ex].name; }
  ui.active=pick.id; ui.pane='watch'; ui.step=0; ui.edit=null; ui.logv=null; xDrop(d,cur.id);
  persist();
  sfx('next');
  render();
  toast(`${EX[cur.ex].name} moved later. ${EX[pick.ex].name} is next.`,()=>{ u(); ui.active=prevAct; if(R&&R.date===d&&R.nid===pick.id){ R.nid=cur.id; R.next=EX[cur.ex].name; } render(); });
  return true; }
const actKey=(it,p,d)=> finOn(it,d)? 'f': celeOn(it,d)? 'g': T&&T.id===it.id&&T.date===d? 't'+T.phase+(T.paused?'p':''): R&&R.date===d&&!R.up? 'r'+(R.paused?'p':''): doneOf(p,it)>=it.sets? 'n': flowOf(it,d,p)==='ready'? 's': 'g';
// why a move was swapped on its own: your equipment, a move you set aside, a position that's out of reach for now, or a limit
function autoWhy(it){ const f=it.auto.from, n=EX[f].name, no=(S.pref.no||{})[f];
  return it.auto.why==='gear'? `swapped for your equipment (was ${n})`: no? `swapped: you ${no==='hurt'?'said it hurt':'left it out'} (was ${n})`
    : posFor(f)&&posLim(S.prof).includes(f)? `swapped for an easier position for now (was ${n})`: `swapped for your limits (was ${n})`; }
/* quick edit for one logged set: reps and weight (or seconds), right above the button */
function wSteps(it,d){ const g=gearOf(d), own=ownW(it.ex,g), ex=exOf(it), o=[];
  if(ex.eq==='bw'||!NEED[it.ex].load) return [0]; if((NEED[it.ex]||{}).bwOk||!own.length) o.push(0); return o.concat(own); }
// a short coaching reaction to what was logged
function repNote(it,lg,E){ if(E.auto) return 'Logged as planned'; const g=gearOf(ui.date);
  if(lg.dp&&lg.dp.length) return xReps(lg)>=it.reps? `Going lighter let you finish all ${it.reps}.`: 'Logged. Dropping the weight still counts.';
  if(lg.s!=null){ return lg.s>=it.sec+10? 'Strong hold. Try a little longer next time.': lg.s<it.sec-10? 'Good effort. Build toward the full time.': 'Logged'; }
  if(lg.r>=it.reps+3){ const nw= lg.w>0? nextWeight(lg.w,g,it.ex): null; return nw? `Strong. Try ${wDisp(nw)} next time.`: 'Strong. Add reps next time.'; }
  if(lg.r>0&&lg.r<=it.reps-3) return `That's fine. Stay here until you hit ${it.reps}.`;
  if(lg.r===0) return 'No reps counted';
  return 'Logged'; }
function qEditor(it,p,E){ const lg=logOf(p,it,E.k)||{}, timed=lg.s!=null, ws=wSteps(it,ui.date), hasW=!lg.lv&&(ws.length>1||ws[0]>0), dp=lg.dp||[], rl=isTwoSided(it)?'Reps each side':'Reps', ldRow=!hasW&&loadSteps(it,lg,ui.date).length>1;
  const row=(lab,f,d,val,more,less,pi)=>{ const pa= pi!=null? ` data-p="${pi}"`: ''; return `<div class="qrow"><span>${lab}</span><span class="stepper"><button data-act="qadj" data-f="${f}" data-d="${-d}"${pa} aria-label="${less}">${PM(-1)}</button><output>${val}</output><button data-act="qadj" data-f="${f}" data-d="${d}"${pa} aria-label="${more}">${PM(1)}</button></span></div>`; };
  const wv=x=> x>0? loadTxt(it.ex,x,ui.date): 'None', rw=(o,pi)=> row(rl,'r',1,o.r,'One rep more','One rep less',pi)+(hasW? row('Weight','w',1,wv(o.w),'Heavier','Lighter',pi): '');
  const main= timed? row('Time','s',5,tLen(lg.s),'More time','Less time')+(lg.dl? row('Dial','dl',1,lg.dl,'Higher','Lower')+row('Distance','dm',100,lg.dm? distTxt(lg.dm): 'Add','Further','Less far'): ''): rw(lg)+(lg.lv? row('Level','lv',1,lg.lv,'A level higher','A level lower'): '')+(ldRow? row(lg.bd? 'Band': 'Added','ld',1,lg.bd? esc((bandOf(lg.bd)||{}).n||'Band'): lg.ad&&lg.aw>0? esc(`${AD_N[lg.ad]} ${wS(lg.aw)}`): 'Just you',lg.bd? 'Next band up': 'More weight',lg.bd? 'Next band down': 'Less weight'): '');
  const parts= timed||!hasW? '': dp.map((x,q)=>`<div class="qpt dp"><p class="qpl"><b>Then, lighter${dp.length>1?` (${q+2})`:''}</b><button class="btn xs ghost" data-act="qpdel" data-p="${q}">Remove</button></p>${rw(x,q)}</div>`).join('')
    + (dp.length<3? `<button class="qadd" data-act="qpadd">${PM(1)}<span>${dp.length?'Switched weights again? Add another part':'Switched weights mid-set? Add the rest of the set'}</span></button>`: '');
  return `<div class="qedit" role="group" aria-label="${cardioIt(it)?'Round':'Set'} ${E.k+1}"><div class="qh"><p><b>${cardioIt(it)?'Round':'Set'} ${E.k+1}</b><small>${esc(repNote(it,lg,E))}</small></p><button class="btn xs ghost qnd" data-act="qdel">Not done</button></div>
    <div class="qpt">${dp.length?'<p class="qpl"><b>Started with</b></p>':''}${main}</div>${parts}
    <button class="btn go qsave" data-act="qok">${E.adv?(E.adv==='fin'?'Save and finish':'Save, next exercise'):'Save'}</button></div>`; }
function setLog(date,it,k,patch){ const p=prog(date); p.l=p.l||{}; const L=p.l[it.id]=p.l[it.id]||[];
  for(let q=L.length;q<=k;q++) L[q]=logOf({d:{[it.id]:q+1}},it,q)||{e:it.ex};
  L[k]=Object.assign({},L[k],patch,{e:it.ex}); }
// the step's words, for the workout card: they sit in the same three-line box as the tip, under the figure
function stepCap(id){ const ex=EX[id], n=stepUs(id).length, q=Math.max(0,Math.min(n-1,ui.step));
  return `<p class="cue stc"><b>${q+1}</b><span>${esc((ex.steps||[])[q]||'')}${n>1?` <small>Step ${q+1} of ${n}</small>`:''}</span></p>`; }
function stepsStage(id,bare){ const ex=EX[id], us=stepUs(id), n=us.length, q=Math.max(0,Math.min(n-1,ui.step)), dir=ui.stepDir||0; ui.stepDir=0;
  return `<div class="stage steps"><div class="fbox stswipe${dir>0?' from-r':dir<0?' from-l':''}">${figSVG(id,us[q],'','both')}${n>1?`<span class="stdots" aria-hidden="true">${us.map((_,k)=>`<i class="${k===q?'on':''}"></i>`).join('')}</span>`:''}
    ${n>1?`<button class="sarr l" data-act="step" data-d="-1"${q>0?'':' disabled'} aria-label="Previous step">‹</button><button class="sarr r" data-act="step" data-d="1"${q<n-1?'':' disabled'} aria-label="Next step">›</button>`:''}</div>
    ${bare?'':`<div class="cap"><b>${q+1}</b><p>${esc((ex.steps||[])[q]||'')}${n>1?` <small>Step ${q+1} of ${n}</small>`:''}</p></div>`}
    <button class="btn sm ghost guideb" data-guide="${id}">Full guide: where to feel it and mistakes to avoid</button></div>`; }
function swapStage(it,items,d){
  const base=(planOf(d).L.items.concat(S.extra[d]||[]).find(x=>x.id===it.id)||it), cur=it.ex, subbed=!!(S.subs[d]||{})[it.id], raw=itemsFor(d,true), rit=raw.find(x=>x.id===it.id)||it;
  const sim=similarIn(raw,rit), inW=new Set(items.map(x=>x.ex)), g=gearOf(d);
  const merges=sim.map(([x])=>{ const o=mergeInto(rit,x);
    return `<li class="mg"><div><b>${esc(exOf(x).name)}</b> is already in this workout and works the same muscles.<small>Skip ${esc(EX[cur].name)} and move its sets there: ${esc(mergeTxt(x,o))}</small></div>
      <div class="ab"><button class="btn sm ghost" data-act="merge" data-src="${it.id}" data-dst="${x.id}" data-w="day">Today only</button><button class="btn sm mint" data-act="merge" data-src="${it.id}" data-dst="${x.id}" data-w="always">Always</button></div></li>`; }).join('');
  return `<div class="stage swap">
    ${subbed?`<button class="btn mint" data-act="unsub" data-id="${it.id}">Go back to ${esc(EX[base.ex].name)}</button>`:''}
    ${merges?`<h4>Move the work instead</h4><ul class="alist mgl">${merges}</ul>`:''}
    <h4>Swap ${esc(EX[cur].name)} for</h4><p class="note">Ranked by how closely each one works the same muscles. Only exercises you can do with ${esc(g.name)}, and nothing already in this workout.</p>
    ${altList(cur,k=>`<button class="btn sm ghost" data-act="subday" data-id="${it.id}" data-ex="${k}">Today only</button><button class="btn sm mint" data-act="subalways" data-id="${it.id}" data-ex="${k}">Always</button>`,inW,g)}</div>`; }

/* ---------- swapping a move mid-workout ----------
   Swap opens straight on the moves to use instead. Telling Spotter why is optional (a button under the list): the answer
   decides what comes next and what Spotter learns. A position you can't get into
   updates your profile (so every plan after today fits it); a move that hurts or that you don't like is set aside until
   you bring it back in Exercises. Too hard or too easy is about today: a weight change comes first, then other moves. */
const SWR={pos:"Can't get into the position",hurt:'It hurts',hard:'Too hard right now',easy:'Too easy',dis:"I don't like it",gear:"I don't have what it needs"};
const SWC={tight:'Feels too tight, like a stretch',weak:"I get there, but can't hold it",hard:"I can't get there at all",unsure:'Not sure'};
function openSwap(id){ ui.sw={id,why:'',cause:''}; openSheet(swapSheet()); }
// what the swap would change about your profile and plans, before you pick: the alternatives already reflect it
function swapPlan(it){ const W=ui.sw, pk=posFor(it.ex), o={};
  if(W.why==='pos'&&pk&&W.cause){ const lv= W.cause==='unsure'? 'tight': W.cause, cur=mobOf(null,pk); o.mob=[pk, ['hard','pain'].includes(cur)? cur: cur===lv&&lv!=='hard'? 'hard': lv]; }
  if(W.why==='hurt'||W.why==='dis'||(W.why==='pos'&&!pk)) o.no=W.why==='pos'? 'pos': W.why;
  // a move that would still fit the new answer (a shorter range of it) is the one you couldn't do: it waits too
  if(o.mob&&!posLim(Object.assign({},S.prof,{mob:Object.assign({},S.prof.mob,{[o.mob[0]]:o.mob[1]})})).includes(it.ex)) o.no='pos';
  return o; }
function swapSheet(){ const d=ui.date, W=ui.sw, items=itemsFor(d), it=W&&items.find(x=>x.id===W.id); if(!it) return '';
  const ex=exOf(it), pk=posFor(it.ex), subbed=!!(S.subs[d]||{})[it.id], g=gearOf(d), base=planOf(d).L.items.concat(S.extra[d]||[]).find(x=>x.id===it.id);
  const head=`<div class="shh"><h2>Swap ${esc(ex.name)}</h2><button class="btn ghost sm" data-act="close">Close</button></div>`;
  const back= subbed&&base? `<button class="btn ghost swback" data-act="unsub" data-id="${it.id}">Go back to ${esc(EX[base.ex].name)}</button>`: '';
  const opt=(act,k,n,on)=>`<button class="opt${on?' on':''}" data-act="${act}" data-v="${k}" aria-pressed="${!!on}"><span><b>${esc(n)}</b></span>${on?`<em>${ico('check')}</em>`:''}</button>`;
  if(!W.why&&W.ask) return head+back+`<p class="note">What isn't working? Your answer shapes what Spotter picks from now on.</p><div class="optl">${Object.entries(SWR).map(([k,n])=>opt('swwhy',k,n)).join('')}</div>`;
  const chosen= W.why? `<div class="swsel"><span>${esc(SWR[W.why])}</span><button class="btn xs" data-act="swwhy" data-v="">Change</button></div>`: back;
  // a position: what stops you, first
  if(W.why==='pos'&&pk&&!W.cause) return head+chosen+`<h4 class="swh">What stops you?</h4><p class="note">${esc(POS[pk].n)} is the position here. Knowing why tells Spotter whether stretching or strength gets you there.</p><div class="optl">${Object.entries(SWC).map(([k,n])=>opt('swcause',k,n)).join('')}</div>`;
  const P=swapPlan(it), prof=P.mob? Object.assign({},S.prof,{mob:Object.assign({},S.prof.mob,{[P.mob[0]]:P.mob[1]})}): S.prof;
  const skip=new Set([...items.map(x=>x.ex),...posLim(prof),...(P.no?[it.ex]:[])]);
  let lead='';
  if(P.mob){ const Pz=POS[P.mob[0]], lv=P.mob[1];
    lead=`<div class="swnote"><b>From now on</b><ul><li>${lv==='hard'? `Exercises that need ${esc(Pz.n.toLowerCase())} are swapped for ones you can do now.`: 'Exercises that hold you there are swapped for supported ones, and the rest use a shorter range.'}</li>
      ${lv!=='weak'? `<li>Stretches for your ${esc(listJoin(Pz.str.map(t=>TIGHT[t].n.toLowerCase())))} go into every warm-up and cool-down.</li>`: ''}${['weak','hard'].includes(lv)? `<li>An exercise that builds the strength to hold it joins your ${esc(Pz.days.includes('full')?'workouts':'leg days')}.</li>`: ''}
      <li>In three weeks Spotter asks you to check it again, and exercises come back as it gets easier.</li></ul></div>`; }
  else if(P.no==='hurt') lead=`<div class="swnote"><b>Stop any exercise that hurts.</b> Spotter keeps ${esc(ex.name)} out of your plans. To bring it back, go to Train, then Exercises, then Left out. If the pain sticks around, add the spot under Go easy on, and see someone who can check it.</div>`;
  else if(P.no) lead=`<div class="swnote">${esc(ex.name)} stays out of your plans from now on. To bring it back, go to Train, then Exercises, then Left out.</div>`;
  // too hard or too easy: the weight is the first answer
  const ws=wSteps(it,d), w=+it.wt||0, lt=ws.filter(v=>v>0&&v<w-.01).pop(), hv=ws.find(v=>v>w+.01);
  if(W.why==='hard'||W.why==='easy'){ const nw= W.why==='hard'? lt: hv;
    lead= nw? `<div class="swnote"><b>${W.why==='hard'?'Go lighter instead?':'Go heavier instead?'}</b> ${W.why==='hard'?'Same exercise, better form. Hard is fine while your form holds.':'Same exercise, more challenge.'}<div class="lrow"><button class="btn mint" data-act="swwt" data-w="${nw}">Use ${esc(wDisp(nw))} today</button></div></div>`
      : `<div class="swnote">${W.why==='hard'? 'Hard is fine while your form holds. If it breaks down, a different exercise is the better choice.': 'Your logged reps already move this up next time. For today, a harder exercise:'}</div>`; }
  if(W.why==='gear') lead=`<div class="swnote">Only exercises your equipment allows. Training somewhere else today? <button class="btn xs" data-act="gearpick">Change equipment</button></div>`;
  const cust=!AUTO();
  const btns=k=>cust? `<button class="btn sm ghost" data-act="swuse" data-ex="${k}">Today</button><button class="btn sm mint" data-act="swuse" data-ex="${k}" data-al="1">Always</button>`: `<button class="btn sm mint" data-act="swuse" data-ex="${k}">Use this</button>`;
  // a warm-up, cardio or cool-down move swaps for another of its kind
  // (a cool-down move also lists the recovery you have here: rolling, massage, breathing, heat and cold)
  // (low-impact cardio for you, from your knees, back, age or weight: no jumping or jogging in the list either)
  const lowC=RX().cardio.low, lim=limSet(d), wl0= ex.warm? Object.keys(EX).filter(k=>k!==it.ex&&!skip.has(k)&&!lim.has(k)&&!(lowC&&(JUMPS.includes(k)||RUNS.includes(k)))&&avail(k,g)&&(partOf(EX[k])===phaseOf(it)||(phaseOf(it)==='cardio'&&k==='march_in_place'))): null;
  const wl= wl0&&wl0.filter(k=>!EX[k].rec).slice(0,5), wr= wl0? wl0.filter(k=>EX[k].rec).sort((a,b)=>recOrd(a)-recOrd(b)): [];
  // you picked something cold on a lifting day: say why that's a poor time, what to do today instead, and when it fits
  if(W.cold&&EX[W.cold]) return head+chosen+coldGuard(it,W.cold,d);
  const sub=k=>{ const e=EX[k]; return e.rec? (e.cold&&!e.mild&&liftDay(d)? 'Best on a rest day': e.tempo||''): e.lo?'Easy on the joints':e.kind==='int'?'Short bursts':'Steady pace'; };
  const rows=ks=>`<ul class="alist">${ks.map(k=>`<li${EX[k].cold&&!EX[k].mild&&liftDay(d)?' class="later"':''}><span class="athumb${noPose(k)?' rc':''}">${figThumb(k)}</span><div><b>${esc(EX[k].name)}</b><small>${esc(sub(k))}</small></div><div class="ab"><button class="btn sm ghost" data-guide="${k}">How</button>${btns(k)}</div></li>`).join('')}</ul>`;
  const list= wl? (wl.length||wr.length? (wl.length? rows(wl): '')+(wr.length? `<h4 class="swh">Recovery you have here</h4>${rows(wr)}`: ''): '<p class="note">Nothing else fits here with your equipment.</p>'): altList(it.ex,btns,skip,g,d);
  const tm= !ex.warm&&typeof treeMeta==='function'? treeMeta(it.ex): null;
  const pv= tm? treePrevValid(it.ex,g,lim): null, nx= tm? treeNextValid(it.ex,g,lim): null;
  const lad= tm&&(pv||nx)? `<div class="tladder"><div class="tlhd"><span class="tbadge">${esc(treeBadge(it.ex))}</span></div><div class="tlbtns">${pv&&!skip.has(pv)?`<button class="tlbtn" data-act="swuse" data-ex="${pv}"><span>Easier step</span><b>← ${esc(EX[pv].name)}</b></button>`:''}${nx&&!skip.has(nx)?`<button class="tlbtn" data-act="swuse" data-ex="${nx}"><span>Harder step</span><b>${esc(EX[nx].name)} →</b></button>`:''}</div></div>`: '';
  return head+chosen+lad+lead+`<h4 class="swh">${lead&&(W.why==='hard'||W.why==='easy')?'Or a different exercise':'Do this instead'}</h4>${list}`
    +(W.why? '': `<div class="swask"><button class="btn ghost sm" data-act="swask">Tell Spotter what's wrong</button></div>`); }
// the moves swapped out of a day's workout, for the review at the end
function noteSwap(d,from){ if(!from||(!S.progress[d]&&SES!==d)) return; const p=prog(d); p.sw=[...new Set([...(p.sw||[]).filter(k=>k!==from),from])].slice(-12); }
// make the swap: today's move changes, and whatever the answer taught Spotter is kept
function doSwap(id,k,always){ const d=ui.date, items=itemsFor(d), it=items.find(x=>x.id===id); if(!it) return; const u=snapshot(), P=swapPlan(it), from=it.ex;
  // the day's plan is kept as it is first, so a swap made before the first set still fits it after the changes below
  lockDay(d);
  if(P.mob){ S.prof.mob=Object.assign({},S.prof.mob,{[P.mob[0]]:P.mob[1]}); S.prof.mobAt=todayISO(); }
  if(P.no){ S.pref.no[from]=P.no; delete S.pref.like[from]; } noteSwap(d,from);
  // a warm-up, cardio or cool-down slot is rebuilt once its move is set aside: the pick goes on whatever now fills that slot
  let key=id; if(P.no&&it.blk){ S.updatedAt=Date.now(); genFresh(); const after=itemsFor(d);
    if(!after.some(x=>x.id===id)){ const nw=after.find(x=>x.blk===it.blk&&!items.some(y=>y.id===x.id)); if(nw) key=nw.id; } }
  const L=planOf(d).L, i= always? L.items.findIndex(x=>x.id===id): -1;
  if(i>=0){ L.items[i]=swapItem(L.items[i],k,d); if(S.subs[d]) delete S.subs[d][id]; } else (S.subs[d]=S.subs[d]||{})[key]=k; always= i>=0;
  if(key!==id&&S.order&&S.order[d]) S.order[d]=S.order[d].map(x=> x===id? key: x);
  xDrop(d,id); xDrop(d,key); if(R&&R.date===d&&!R.up&&R.nid===id) R.calm=1;
  ui.sw=null; ui.pane='watch'; if(ui.active===id) ui.active=key; persist(); closeAll(); render();
  toast(`${EX[k].name} ${always?'is now part of this workout':'today'}.${P.mob?' Your plan now fits that position.':P.no?` ${EX[from].name} is left out from now on.`:''}`,u); }

// recovery in the swap list: rolling and massage first, then breathing, heat, and cold last
const recOrd=k=>({roll:0,ball:1,gun:2,breath:3,heat:4,cold:5,contrast:6})[EX[k].rec]??9;
// a day with lifting in it (not just warm-ups, cardio and stretching)
const liftDay=d=> itemsFor(d).some(x=>!exOf(x).warm);
// the next day cold fits: a rest day, or a day with no lifting
function nextColdDay(d){ for(let k=1;k<=7;k++){ const dt=addD(d,k); if(!planOf(dt).L||!liftDay(dt)) return dt; } return null; }
// the guardrail for cold after lifting: what's wrong with now, what to do today instead, when it fits, and your choice
function coldGuard(it,k,d){ const g=gearOf(d), lim=limSet(d), heat=['rec_sauna','sauna_session','rec_steam_room','rec_hot_bath'].find(x=>EX[x]&&avail(x,g)&&!lim.has(x)), nd=nextColdDay(d), nm=EX[k].name, lc=s=>s.charAt(0).toLowerCase()+s.slice(1);
  const when= nd? `${cap1(lc(nm))} fits ${nd===addD(d,1)? 'tomorrow': nice(nd,{weekday:'long'})} (${planOf(nd).L? 'no lifting that day': 'your rest day'}). How long to wait after lifting isn't known yet, so a day without lifting is the safe bet.`: `Save it for a day without lifting. How long to wait after lifting isn't known yet.`;
  const today= heat? `For today, ${lc(EX[heat].name)} is fine right after lifting and helps you relax.`: `For today, keep ${lc(exOf(it).name)}.`;
  return `<div class="swnote guard"><span class="gi" aria-hidden="true">${ico('coldplunge')}</span><div><b>Cold right after lifting can blunt muscle growth</b><p>${esc(today)}</p><p>${esc(when)}</p></div></div>
    <div class="lrow gch">${heat? `<button class="btn mint" data-act="swuse" data-ex="${heat}">Use ${esc(lc(EX[heat].name))} instead</button>`: `<button class="btn mint" data-act="close">Keep ${esc(lc(exOf(it).name))}</button>`}<button class="btn ghost" data-act="swuse" data-ex="${k}" data-ok="1">Keep ${esc(lc(nm))}</button></div>`; }

/* ---------- finishing a workout: summary and personal bests ---------- */
// (a level isn't a weight: bests on a numbered stack are only ever compared with each other)
const logKind=x=> x.s!=null? 's': x.lv? 'l': x.w>0? 'w': x.bd? 'b': 'r';
// (weight added to your own counts as the reps the set equals without it, so a vest is progress and never a step back)
const strengthOf=x=> x.s!=null? x.s: x.lv||x.w>0||x.bd||x.ad? e1(x): x.r;
function bestBefore(exId,date,kd){ let b=0; for(const k in S.progress){ if(k>=date) continue; const l=S.progress[k].l; if(!l) continue; for(const id in l) for(const x of l[id]) if(x.e===exId&&(!kd||(logKind(x)==='l')===(kd==='l')&&(logKind(x)==='b')===(kd==='b'))) b=Math.max(b,strengthOf(x)); } return b; }
function daySummary(d){ const items=itemsFor(d), p=S.progress[d]||{d:{}}; let sets=0, reps=0, lbs=0; const rows=[], bests=[];
  for(const it of items){ const n=doneOf(p,it); if(!n) continue; const logs=[]; for(let k=0;k<n;k++) logs.push(logOf(p,it,k));
    if(!exOf(it).warm||!work(items).some(x=>!exOf(x).warm)) sets+=n; for(const x of logs){ reps+=xReps(x); lbs+=xLoad(x)*(exOf(it).eq==='pair'?2:1); }
    if(!exOf(it).warm){ const top=logs.reduce((a,x)=>strengthOf(x)>strengthOf(a)?x:a,logs[0]), prev=bestBefore(it.ex,d,logKind(top));
      if(prev>0&&strengthOf(top)>prev+.01) bests.push({it,top,up:Math.round((strengthOf(top)/prev-1)*100)}); }
    rows.push({it,logs}); }
  return {items,p,sets,reps,lbs,rows,bests,total:setsOf(work(items))}; }
const logTxt=(it,logs)=> logs[0].s!=null? logs.map(x=>x.s+' sec').join(', ')+(withTxt(logs[0])? ` · ${withTxt(logs[0])}`: ''): logs.some(x=>(x.dp&&x.dp.length)||x.lv)||new Set(logs.map(withTxt)).size>1? logs.map(setTxt).join(', '): withTxt(logs[0])? `${logs.map(x=>x.r).join(', ')} reps · ${withTxt(logs[0])}`: (()=>{ const ws=[...new Set(logs.map(x=>x.w))]; return ws.length===1? `${logs.map(x=>x.r).join(', ')} reps${ws[0]>0?' at '+wDisp(ws[0]):''}`: logs.map(x=>x.w>0? `${wDisp(x.w)} × ${x.r}`: `${x.r} reps`).join(', '); })();
/* the end of a workout, as a receipt: what you lifted, the numbers, each part of the session and what it burned, the bests
   you set, and the muscles it worked. Then the button, and everything you did below it to fix or rate. */
function receipt(items,p,d){ const B=calOn()? burnDay(d): null, s=daySummary(d), mins=p.s? Math.max(1,workMins(p)): 0, v=p.v||loVol(items.filter(x=>doneOf(p,x))), top=Object.entries(v).filter(([m,x])=>MUSCLES[m]&&x>=.75).sort((a,b)=>b[1]-a[1]).slice(0,3);
  const line=(l,r,c)=>`<li${c?` class="${c}"`:''}><span>${l}</span><i aria-hidden="true"></i><b>${r}</b></li>`, amt=x=>x.s!=null? `${x.s} sec`: x.lv||withTxt(x)? setTxt(x): `${x.w>0? `${wDisp(x.w)} × `:''}${x.r}${x.w>0?'':' reps'}`;
  const parts=['warm','main','cardio','cool'].map(ph=>{ const L=items.filter(x=>phaseOf(x)===ph); if(!L.length) return ''; const m=ph==='main', n=m? setsOf(L): L.length, k=m? L.reduce((a,x)=>a+Math.min(x.sets,doneOf(p,x)),0): L.filter(x=>doneOf(p,x)>=x.sets).length, kc=B? B.parts[ph]: 0;
    return `<li ${phA(ph)}><span><u aria-hidden="true"></u>${m?'Lifting':PHN[ph]}</span><i aria-hidden="true"></i><b>${k>=n? (m? plural(n,'set'): 'Done'): `${k} of ${n}${m?' sets':''}`}${kc>=5? `, ${kcalTxt(kc)} kcal`: ''}</b></li>`; }).join('');
  return `<section class="rcp"><header><div><h2>${esc(dayTitle(d))}</h2><p>${esc(nice(d,{weekday:'short',month:'short',day:'numeric'}))}${mins? `, ${hmTxt(mins)}`: ''}</p></div>${top.length? `<span class="rcb" aria-hidden="true">${bodySVG(v,5)}</span>`: ''}</header>
    <p class="rct"><b>${s.lbs? numTxt(Math.round(toU(s.lbs))): s.reps}</b> ${s.lbs? `${unit()} lifted`: 'reps'}</p>
    ${heroStats([[`${s.sets}<small>/${s.total}</small>`,'sets'],s.lbs?[s.reps,'reps']:0,[s.bests.length,s.bests.length===1?'personal record':'personal records'],B&&B.kcal>=5?[kcalTxt(B.kcal),'kcal est.']:0])}
    <ul class="rcl2 fph" aria-label="What you did in each part">${parts}</ul>
    ${s.bests.length? `<ul class="rcl2 bests" aria-label="Personal records">${s.bests.map(b=>line(`${ico('star')}${esc(exOf(b.it).name)}`,`${esc(amt(b.top))}${b.top.w>0? ` <em>+${b.up}%</em>`: ''}`)).join('')}</ul>`: ''}
    ${top.length? `<ul class="rcl2 rcm" aria-label="Muscles worked most">${top.map(([m,x])=>line(`<u aria-hidden="true" style="background:${heat(Math.min(1,x/5))}"></u>${esc(mName(m))}`,plural(Math.round(x*2)/2,'set'))).join('')}</ul>`: ''}</section>`; }
function finPane(items,p,d){ const s=daySummary(d), left=s.total-s.sets, rows=finRows(items,p,d);
  if(p.fin) return `<div class="fin"><p class="finh ok">${ico('check')}Workout logged</p>${receipt(items,p,d)}${rateCard(items,p,d)}<div class="s-act">${finFoot(items,p,d)}</div>${rows}</div>${resetCard(p,d)}`;
  const cl= left>0? `${plural(left,'set')} not done yet. Finish now and ${left===1?'it\'s':'they\'re'} marked as skipped. Everything you logged is kept.`: s.bests.length? `New personal record on ${listJoin(s.bests.slice(0,2).map(b=>exLow(b.it.ex)))}. That's real progress.`: 'Every set done. That\'s a full session.';
  return `<div class="fin"><p class="finh">${esc(cl)}</p>${receipt(items,p,d)}<div class="s-act">${finFoot(items,p,d)}</div>${recAfter(items,d)}${rows}</div>${resetCard(p,d)}`; }
/* after the workout, if where you trained has a sauna, steam room, bath or cold plunge: what fits now, and what to save.
   Heat is fine right after lifting as far as research shows (drink water after); a cold plunge right after lifting can blunt muscle growth,
   and no study has shown how long a gap is enough, so it waits for a day without lifting. */
function recAfter(items,d){ const g=gearOf(d), lim=limSet(d), lift=items.some(x=>!exOf(x).warm), have=new Set(items.map(x=>x.ex)), rows=[];
  // (through your limits for the day: pregnant, no sauna, steam room, hot bath or cold plunge)
  const heat=['rec_sauna','sauna_session','rec_steam_room','rec_hot_bath'].find(k=>EX[k]&&avail(k,g)&&!have.has(k)&&!lim.has(k)), cold=['rec_ice_bath','cold_plunge'].find(k=>EX[k]&&avail(k,g)&&!have.has(k)&&!lim.has(k));
  if(heat) rows.push([EX[heat].tool||'sauna',`${EX[heat].name}: ${EX[heat].tempo.toLowerCase()}`,'Good after a workout. Drink water after.']);
  if(cold&&lift){ const nd=nextColdDay(d); rows.push(['coldplunge','Save the cold plunge',`Right after lifting it can blunt muscle growth. It fits ${nd? (nd===addD(d,1)?'tomorrow':nice(nd,{weekday:'long'})): 'a rest day'}, a day without lifting.`]); }
  else if(cold) rows.push(['coldplunge',`Cold plunge: ${EX[cold].tempo.toLowerCase()}`,'No lifting today, so it fits.']);
  return rows.length? `<div class="recaft"><h4>After this, if you have time</h4>${rows.map(([ic,t,n])=>`<div class="ra"><span class="rai ${ic==='coldplunge'?'cold':'warm'}" aria-hidden="true">${ico(ic)}</span><div><b>${esc(t)}</b><small>${esc(n)}</small></div></div>`).join('')}</div>`: ''; }
// each exercise in the finish list: what you logged, and (tap Edit) its sets to change and other moves to swap to
function finRows(items,p,d){ let lastPh=''; const work=items.filter(x=>!exOf(x).warm||doneOf(p,x));
  return `<h4 class="fxh4">What you did</h4><ul class="fxl">${work.map(it=>{ const ex=exOf(it), n=doneOf(p,it), logs=Array.from({length:n},(_,q)=>logOf(p,it,q)).filter(Boolean), open=ui.fx===it.id;
    const kc=n&&cardioIt(it)&&calOn()? burnDay(d).moves[it.id]||0: 0, sum= n? logTxt(it,logs.map(l=>Object.assign({e:it.ex},l)))+(kc>=5? `, ${kcalTxt(kc)} kcal`: ''): 'Not done';
    const body= open? `<div class="fxb">${n?`<div class="s-sets"><span class="slab">Sets<small>Tap one to change it</small></span><div class="setrow">${logs.map((lg,q)=>`<button class="sdot on${ui.edit&&ui.edit.id===it.id&&ui.edit.k===q?' cur':''}" data-act="sedit" data-id="${it.id}" data-k="${q}" aria-label="Set ${q+1}. Tap to change">${lg.s!=null?lg.s+'s':lg.r}</button>`).join('')}</div></div>`:''}
      ${ui.edit&&ui.edit.id===it.id? qEditor(it,p,ui.edit): ''}
      ${!n&&!p.fin?`<button class="btn sm ghost" data-act="tab" data-id="${it.id}">Do it now</button>`:''}
      ${ui.fxSwap===it.id? swapStage(it,items,d): `<button class="btn sm ghost fxsw" data-act="fxswap" data-id="${it.id}"><span aria-hidden="true">⇄</span> Swap for something else</button>`}</div>`: '';
    const ph=phaseOf(it), head= ph!==lastPh? phPill(ph): ''; lastPh=ph;
    return `<li class="${open?'open':''}${n?'':' skip'}">${head}<div class="fxr"><span class="xn" aria-hidden="true">${n>=it.sets?'✓':n?n:'–'}</span><div><b>${esc(ex.name)}</b><small>${esc(sum)}</small></div><button class="btn sm ghost" data-act="fxopen" data-id="${it.id}" aria-expanded="${open}">${open?'Done':'Edit'}</button></div>${body}</li>`; }).join('')}</ul>`; }
/* the review at the end: the moves you did (and the ones you swapped out), each with a thumbs up or down, all of it optional.
   Up: Spotter picks it more often. Down: it's left out from now on (bring it back in Exercises). One optional row for how hard
   the whole thing was nudges how much work the next weeks hold. */
const effOf=R=> !R? '': R.why.includes('hard')? 'hard': R.why.includes('easy')? 'easy': 'ok';
function rateCard(items,p,d){ const R=S.wfb[d]||null, cur=effOf(R), seen=new Set(), rows=[];
  for(const x of items) if(doneOf(p,x)&&(!exOf(x).warm||phaseOf(x)==='cardio')&&!seen.has(x.ex)){ seen.add(x.ex); rows.push([x.ex,'']); }
  for(const k of (p.sw||[])) if(EX[k]&&!seen.has(k)){ seen.add(k); rows.push([k,'Swapped out']); }
  if(!rows.length) return '';
  const li=([k,sub])=>{ const n=esc(EX[k].name);
    return `<li><span class="rvn"><b>${n}</b>${sub?`<small>${sub}</small>`:''}</span><span class="rvb"><button class="rv up" data-act="wfav" data-ex="${k}" aria-pressed="${!!liked(k)}" aria-label="Like ${n}">${ico('thumb')}</button><button class="rv dn" data-act="wno" data-ex="${k}" aria-pressed="${!!(S.pref.no||{})[k]}" aria-label="Leave out ${n} from now on">${ico('thumb','flip')}</button></span></li>`; };
  const eff=[['easy','Too easy'],['ok','About right'],['hard','Too hard']];
  return `<section class="rate" aria-label="Rate your exercises"><h4>Rate your exercises</h4><p class="rq">Optional. Thumbs up and you'll see an exercise more often. Thumbs down leaves it out from now on.</p>
    <ul class="rvl">${rows.map(li).join('')}</ul>
    <div class="reff"><span>How hard was it?</span><div class="chips sm" role="group" aria-label="How hard was it">${eff.map(([v,n])=>`<button class="chip" data-act="weff" data-v="${v}" aria-pressed="${cur===v}">${n}</button>`).join('')}</div></div>
    ${cur==='hard'||cur==='easy'? `<p class="rnote">${cur==='hard'?'A little less':'A little more'} work each week from here. It eases back as your next workouts come in.</p>`: ''}</section>`; }
function resetCard(p,d){ const n=itemsFor(d).reduce((a,x)=>a+doneOf(p,x),0); if(!p.s&&!n) return '';
  return ui.resetAsk===d? `<section class="sreset ask" aria-live="polite"><span class="ri" aria-hidden="true">${ico('restart')}</span><div><b>Clear ${n? plural(n,'logged set'): 'today\'s workout'} and the clock?</b><small>Everything goes back to the start. You can undo it right after.</small></div><div class="rb"><button class="btn sm ghost" data-act="sresetno">Keep them</button><button class="btn sm danger" data-act="sresetok">Start over</button></div></section>`
    : `<section class="sreset"><span class="ri" aria-hidden="true">${ico('restart')}</span><div><b>Start this workout over</b><small>Clears today's logged sets and resets the clock. Swaps and changes you made stay.</small></div><div class="rb"><button class="btn sm ghost" data-act="sreset">Start over</button></div></section>`; }
function finFoot(items,p,d){ return p.fin? `<div class="tbtns two"><button class="btn ghost" data-act="reopen">Reopen</button><button class="btn mint" data-act="overview">Close</button></div>`
  : `<button class="btn go s-go" data-act="finish">${ico('check')}Finish workout</button>`; }

/* ---------- logging a set ---------- */
/* ---------- finishing a move that matters most today ----------
   The moves that count most: the lifting and the cardio. On a day with neither (a stretch or mobility day) it's the last
   move of the session, so everyone gets the moment at least once. Finishing one: the button fills green from the bottom,
   a wave of green rises up the card into the set tile, the tile fills and turns to Done, and the card glows. Then the
   panel for checking the set comes up as usual. */
const keyMove=(it,items)=>{ const ph=phaseOf(it); return ph==='main'||ph==='cardio'||it===items[items.length-1]; };
const CELE=1500;
const celeOn=(it,d)=> !!ui.cele&&ui.cele.id===it.id&&ui.cele.d===d;
/* tired from a move (reps came up two or more short, you rated it hard, or you moved on with sets left): the lifts still
   to come today that work the same main muscle come down a step, the next lighter weight you own or two fewer reps.
   Once each, with a quiet line on the card (damp holds the muscle). */
function damp(d,src){ if(!src||SES!==d||d!==todayISO()) return 0; const e0=exOf(src); if(e0.warm) return 0;
  const ms=Object.keys(e0.m).filter(m=>e0.m[m]>=1); if(!ms.length) return 0;
  const p=S.progress[d], g=gearOf(d), mods=S.mods[d]=S.mods[d]||{}; let n=0;
  for(const it of itemsFor(d)){ const e=exOf(it), m0=Object.assign({},mods[it.id]||{}), hit=ms.find(m=>(e.m[m]||0)>=1);
    if(it.id===src.id||e.warm||it.blk||e.type!=='reps'||doneOf(p,it)>0||m0.damp||m0.skip||!hit) continue;
    const w=+it.wt, lo=w>0? ownW(it.ex,g).filter(v=>v<w-.01).pop(): null;
    if(lo) m0.wt=String(lo); else if(it.reps>4) m0.reps=it.reps-2; else continue;
    m0.damp=hit; mods[it.id]=m0; n++; }
  return n; }
const dampNote=(d,it)=>{ const m=((S.mods[d]||{})[it.id]||{}).damp; return m&&MUSCLES[m]? `A step lighter than planned: your ${MUSCLES[m].name.toLowerCase()} worked hard on the last exercise.`: ''; };
function completeSet(id,secs,quiet){ ui.logv=null; ui.rested=null;
  lockDay(ui.date); const d=ui.date, items=itemsFor(d), it=items.find(x=>x.id===id); if(!it) return;
  const p=prog(d), now=Date.now(); if(!p.s) p.s=now; delete p.fin;
  // back after a long break: the break beyond 15 minutes doesn't count as training time
  if(p.la&&now-p.la>IDLE) p.s=Math.min(now,p.s+(now-p.la-IDLE)); p.la=now;
  const k=doneOf(p,it), ex=exOf(it);
  // a two-sided hold is timed for both sides; the log (and its target) is one side's seconds
  if(secs&&isTwoSided(it)&&ex.type==='time') secs=Math.round(secs/2);
  // moving on with sets left on an earlier lift counts as tired too
  if(!ex.warm&&!it.blk&&k===0) for(const x of items) if(x.id!==id&&!exOf(x).warm&&!x.blk){ const n=doneOf(p,x); if(n>0&&n<x.sets) damp(d,x); }
  // what was planned goes in too (reps, sets, rounds), so the next session can tell a short set or a stopped move from a full one
  const of= cardioIt(it)? {of:it.sets}: {};
  setLog(d,it,k, ex.type==='time'? Object.assign({s:Math.round(secs!=null?secs:it.sec), ps:it.sec},it.dl?{dl:it.dl}:{},loadOf(it),of): Object.assign({r:it.reps, w:it.wt==='bw'?0:+it.wt, pr:it.reps, ns:it.sets},it.lv?{lv:it.lv}:{},loadOf(it),of));
  p.d[id]=k+1;
  if(!p.xt||p.xt.c!==id) xStart(d,id);
  const itemDone=p.d[id]>=it.sets, allDone=work(items).every(x=>doneOf(p,x)>=x.sets);
  if(allDone) p.e=Date.now(); if(itemDone) xStop(d);
  snapVol(d); persist(); wake();
  $('#live').textContent= itemDone? `${ex.name} done.`: `Set ${p.d[id]} of ${it.sets} done.`;
  const nx= items.slice(items.indexOf(it)+1).find(x=>doneOf(p,x)<x.sets)||items.find(x=>doneOf(p,x)<x.sets);
  // between sets of a move: its rest. Between rounds of cardio: always a rest, even with the rest timer off or with the
  // lifting all done (that rest is part of the intervals)
  const cd=cardioIt(it), rOn= cd? true: ex.warm? !!it.rs: S.rest>0;
  // on to a different move: nothing starts by itself. After lifting (or before cardio) a quiet count of how long you've rested
  const cdNext= itemDone&&nx&&cardioIt(nx)&&phaseOf(it)!=='warm'&&(cd||S.rest>0);
  if(!itemDone&&rOn) startRest(it,p.d[id]+1,true,it); else if(itemDone&&nx&&(cdNext||(!allDone&&!ex.warm&&S.rest>0))) startRest(nx,doneOf(p,nx)+1,false,it); else stopRest(true);
  // a timed move with sets still to go and no rest between them: the next set counts itself in (start once, it runs through)
  const autoT= !rOn&&!itemDone&&ex.type==='time'&&SES===d&&ui.date===d;
  // between sets: the set you just did, to adjust while you rest. A finished move: no panel, the next move comes up
  // straight after its moment. No rest between sets of reps (rest timer off): straight back to work on the next one.
  if(ex.warm||itemDone){ ui.edit=null; } else { ui.edit={id,k,auto:1,adv:null}; ui.editScroll=1; }
  // (unless you've gone to another move in the meantime; nothing left at all: the finish card)
  const was=ui.active, goNext=()=>{ if(!itemDone||SES!==d||ui.active!==was) return;
    if(nx){ ui.active=nx.id; ui.pane= ui.pane==='steps'? 'steps': 'watch'; ui.step=0; } else ui.active='fin'; };
  // the moment for a key move: the rest waits for it (so no rest time is lost), and it ends by itself
  if(itemDone&&SES===d&&ui.view==='today'){ const key=keyMove(it,items), ms=RM.matches?600:key?CELE:850; ui.cele={id,d,lite:key?0:1}; if(R){ if(R.up) R.st+=ms; else R.end+=ms; }
    if(key){ sfx('cele'); buzz([40,50,40,50,60,320,140]); } else if(!quiet) sfx('done');
    clearTimeout(ui.celeT); ui.celeF=goNext; ui.celeT=setTimeout(()=>{ ui.cele=null; ui.celeF=null; goNext(); render(); },ms); }   // (celeF: what the timer is about to do, so the tests can jump ahead)
  else{ goNext(); if(allDone){ if(!quiet) sfx('done'); buzz([80,60,80,60,200]); } else if(!quiet) sfx('set'); }
  render(); if(autoT) startTimed(id);
}
function closeEdit(go){ const E=ui.edit; ui.edit=null; if(E&&E.adv&&go!==false){ ui.active=E.adv; ui.pane='watch'; ui.step=0; } render(); }
// on to the next move while the rest runs (Confirm, or halfway through the rest)
function nextUp(){ const E=ui.edit; if(!E||!E.adv||E.adv==='fin') return; const nx=itemsFor(ui.date).find(x=>x.id===E.adv); ui.logv=null; sfx('next'); closeEdit(true);
  if(nx) $('#live').textContent=`Next up: ${exOf(nx).name}.`; }

/* ---------- loadout for today ---------- */
/* change today's equipment: pick what you have, see every swap, and choose a different similar move for any of them */
function openEquip(d){ const L=planOf(d).L; if(!L){ toast('Rest day: nothing to adjust.'); return; }
  const curNG=(S.dayx[d]&&S.dayx[d].newGear===0)? 0: 1;
  if(!ui.eq||ui.eq.d!==d){ const T=tmpOn(d); ui.eq={d,g:gearOf(d).id,subs:{},to:T?T.to:d,newGear:curNG}; } const E2=ui.eq, g=S.gear.sets[E2.g];
  const baseG=S.gear.sets[S.gear.def], delta=deltaGearBetween(g,baseG), p=S.progress[d], started=!!(p&&logCount(p));
  // preview: the day's workout regenerated with that equipment, toggle state, and swaps picked so far
  const kG=S.gearDay[d], kS=S.subs[d], kGen=S.gen[d], kDx=S.dayx[d]? Object.assign({},S.dayx[d]): undefined;
  if(E2.g===S.gear.def) delete S.gearDay[d]; else S.gearDay[d]=E2.g;
  S.subs[d]=Object.assign({},kS||{},E2.subs);
  if(delta.size&&E2.newGear===0) S.dayx[d]=Object.assign({},kDx||{},{newGear:0}); else if(S.dayx[d]) delete S.dayx[d].newGear;
  if(!started) delete S.gen[d];
  GENV++; const out=work(itemsFor(d));
  if(kG===undefined) delete S.gearDay[d]; else S.gearDay[d]=kG;
  if(kS===undefined) delete S.subs[d]; else S.subs[d]=kS;
  if(kGen===undefined) delete S.gen[d]; else S.gen[d]=kGen;
  if(kDx===undefined) delete S.dayx[d]; else S.dayx[d]=kDx;
  GENV++;
  const used=new Set(out.map(x=>x.ex)), baseWork=L.items.filter(it=>!exOf(it).warm), matched=new Set();
  let nsw=0;
  const rows=baseWork.map((it,idx)=>{
    let o=out.find(x=>x.id===it.id)||out.find((x,j)=>!matched.has(j)&&topM(x.ex)===topM(it.ex))||(out[idx]&&!matched.has(idx)? out[idx]: null);
    if(o) matched.add(out.indexOf(o));
    const al=closeAlts(it.ex,g,new Set([...used].filter(k=>k!==(o&&o.ex))),4).filter(k=>k!==(o&&o.ex));
    const state= !o? 'gone': o.ex!==it.ex? 'swap': 'same';
    if(state!=='same') nsw++;
    return `<li class="eq ${state}"><div class="vl1"><span class="gd g-${exGroup(it.ex)}"></span>${state==='swap'?`<s>${esc(EX[it.ex].name)}</s>${ico('fwd')}<b>${esc(EX[o.ex].name)}</b>`: state==='gone'?`<s>${esc(EX[it.ex].name)}</s><small>nothing here works the same muscles</small>`:`<b>${esc(EX[it.ex].name)}</b><small>${o.wt!==it.wt?`${it.wt==='bw'?'bodyweight':wDisp(+it.wt)} → ${o.wt==='bw'?'bodyweight':wDisp(+o.wt)}`:'no change'}</small>`}</div>
      ${state!=='same'&&al.length?`<div class="chips">${al.map(k=>`<button class="chip sm" data-act="eqalt" data-id="${it.id}" data-v="${k}">${esc(EX[k].name)}</button>`).join('')}</div>`:''}</li>`; }).join('');
  const hasComm=Object.values(S.gear.sets).some(x=>hasEq(x,'barbell')&&hasEq(x,'cable')&&hasEq(x,'leg_press'));
  const hasTravel=Object.values(S.gear.sets).some(x=>hasEq(x,'bands')&&!hasEq(x,'db')&&!hasEq(x,'barbell'));
  openSheet(`<div class="shh"><h2>Equipment ${d===todayISO()?'today':'on '+esc(nice(d,{weekday:'long'}))}</h2><button class="btn ghost sm" data-act="close">Close</button></div>
    <div class="eqopts">${Object.values(S.gear.sets).map(x=>`<button class="eqo${x.id===E2.g?' on':''}" data-act="eqpick" data-g="${x.id}">${loIcon(x,'sm')}<span><b>${esc(x.name)}</b><small>${esc(gearSum(x))}</small></span></button>`).join('')}${!hasComm&&Object.keys(S.gear.sets).length<8?`<button class="eqo" data-act="eqgym">${loIcon(GEAR_PRESETS.gym,'sm')}<span><b>+ Commercial Gym</b><small>Barbells, cables and machines</small></span></button>`:''}${!hasTravel&&Object.keys(S.gear.sets).length<8?`<button class="eqo" data-act="eqtravel">${loIcon(GEAR_PRESETS.travel,'sm')}<span><b>+ Travel / Bands Only</b><small>Bands and your own body weight</small></span></button>`:''}</div>
    ${delta.size?`<label class="tgl"><input type="checkbox" data-act="eqnewgear"${E2.newGear!==0?' checked':''}><span><b>Use the new equipment first</b><small>${E2.newGear!==0? `Lifts you haven't started use its ${esc(deltaSummary(delta))}`: `Today keeps your usual ${esc(baseG?baseG.name:'')} lifts`}</small></span></label>`:''}
    <div class="ins ${nsw?'':'good'}">${ico(nsw?'spark':'check')}<div><b>${nsw? `${plural(nsw,'exercise')} ${nsw===1?'changes':'change'} with ${esc(g.name)}`: `Everything works with ${esc(g.name)}`}</b><span>${nsw?(delta.size&&E2.newGear!==0?`Its ${esc(deltaSummary(delta))} come first today.`:'Spotter picked the closest match for the same muscles. Tap another option to use it instead.'):'Weights round to what this equipment has.'}</span></div></div>
    <ul class="vlist eqlist">${rows}</ul>
    ${(()=>{ const away=E2.g!==S.gear.def&&d>=todayISO(), R=tmpRange(d), to= away&&E2.to? E2.to: d, more= away&&to>d? tmpDays(g,addD(d,1),to): [], T=S.gearTmp&&S.gear.sets[S.gearTmp.g]? S.gearTmp: null;
      return `${away?`<p class="lbl">For how long?</p><div class="chips" role="group" aria-label="For how long">${R.map(([x,n])=>`<button class="chip" data-act="eqto" data-v="${x}" aria-pressed="${to===x}">${esc(n)}</button>`).join('')}</div>
        ${more.length?`<div class="tcg sm">${more.map(([x,n])=>`<span><b>${esc(nice(x,{weekday:'short'}))}</b>${n? plural(n,'change'): 'no changes'}</span>`).join('')}</div>`:''}
        <p class="note sm">Then back to ${esc(S.gear.sets[S.gear.def].name)} on its own. Your usual equipment doesn't change.</p>`:`<p class="note sm">Only this day changes. Your weeks stay exactly as they are.</p>`}
      <div class="tca"><button class="btn go" data-act="equse">Use ${esc(g.name)} ${to>d? 'through '+esc(nice(to,{weekday:'long'})): d===todayISO()?'today':'that day'}</button><button class="btn ghost" data-act="close">Keep original</button></div>
      ${T&&d<=T.to?`<div class="lrow"><button class="btn ghost" data-act="gtend">End ${esc(S.gear.sets[T.g].name)} now</button></div>`:''}`; })()}`); }
function setGearDay(gid,day){ const d=day||ui.date, before=work(itemsFor(d)), u=snapshot();
  if(gid===S.gear.def){ delete S.gearDay[d]; if(S.dayx[d]&&S.dayx[d].newGear!==undefined){ delete S.dayx[d].newGear; if(!Object.keys(S.dayx[d]).length) delete S.dayx[d]; } }
  else S.gearDay[d]=gid;
  refreshTodayGear(d);
  const after=work(itemsFor(d)), ch=[], matched=new Set();
  for(let i=0;i<before.length;i++){ const b=before[i];
    let a=after.find(x=>x.id===b.id)||after.find((x,j)=>!matched.has(j)&&topM(x.ex)===topM(b.ex))||(after[i]&&!matched.has(i)? after[i]: null);
    if(a) matched.add(after.indexOf(a));
    if(!a) ch.push(`${EX[b.ex].name} skipped (nothing here works the same muscles)`); else if(a.ex!==b.ex) ch.push(`${EX[b.ex].name} → ${EX[a.ex].name}`); else if(a.wt!==b.wt) ch.push(`${EX[a.ex].name} ${b.wt==='bw'?'no weight':wDisp(+b.wt)} → ${a.wt==='bw'?'no weight':wDisp(+a.wt)}`); }
  persist(); if(day&&!$('#sheet').hidden){ render(); reSheet(()=>ui.adjD===d&&AUTO()? openTodayAdj(d): openDay(d)); } else closeAll(); if(ui.view==='loadouts'&&ui.nav.length===1&&ui.nav[0].v==='today') pageBack(); render(); toast(`${gearOf(d).name} equipped${ui.eqTxt||(d===todayISO()?' for today':'')}.`,u,ch.length? ch.slice(0,4).join('. ')+(ch.length>4?` and ${ch.length-4} more.`:'.'): 'Nothing needed to change.'); }

/* ---------- timers ---------- */
let T=null, R=null, tick=null;
/* something is on top of the workout (Swap or another sheet, or the pulled-down list): the workout under it holds still.
   No redraws, no moving figure, no clock digits written; the clocks themselves run on the time of day, so they're right the
   moment you're back. (on, since when, whether something changed meanwhile, and a timed set whose rest ran out) */
const HOLD={on:false,at:0,dirty:false,late:null};
function holdSes(on){ const el=$('#ses'); if(on===HOLD.on||(on&&(!SES||el.hidden))) return; HOLD.on=on; el.classList.toggle('held',on);
  if(on){ HOLD.at=performance.now(); HOLD.late=null; clearTimeout(XTM); return; }
  // the figure carries on from the pose it stopped in
  const gone=performance.now()-HOLD.at; for(const a of $$('[data-anim]',el)) for(const k of ['t0','lt']) if(a.dataset[k]) a.dataset[k]=+a.dataset[k]+gone;
  animRun(); if(T||R){ onTick(); lineRun(); } xRun();
  // anything that changed underneath is drawn once (whatever closed the layer may be about to do that itself)
  queueMicrotask(()=>{ if(HOLD.on) return; const L=HOLD.late; HOLD.late=null; if(HOLD.dirty) renderSes();
    if(L&&!T&&!R&&SES===L.d&&ui.active===L.id){ const it=itemsFor(L.d).find(x=>x.id===L.id); if(it&&it.ex===L.ex&&doneOf(S.progress[L.d],it)<it.sets) startTimed(L.id); } }); }
document.addEventListener('visibilitychange',()=>{ if(document.visibilityState==='visible'&&(T||R)) wake(); });
function ensureTick(){ if(!tick) tick=setInterval(onTick,200); lineRun(); }
// how far round the border the line is (0 to 100), or null with no timer. It starts at 0 and arrives a quarter of a second early,
// so the line meets the pill's left edge first, and then the pill says Go or Done.
const LEAD=.25;
function linePr(now){ const pc=(tot,left)=> Math.max(0,Math.min(100,(tot-left)/Math.max(.5,tot-LEAD)*100));
  if(T){ if(T.hold) return 100; if(T.phase==='lead') return pc(T.total, T.paused? T.paused/1000: (T.end-now)/1000); return pc(T.total, Math.max(0,tWorkLeft(now))); }
  if(R&&R.up) return R.mark? Math.min(100,Math.max(0,(now-R.st)/1000)/R.mark*100): 0;
  if(R){ return R.go? 100: pc(R.total, Math.max(0,(R.paused||R.end-now)/1000)); } return null; }
// the line is drawn every frame (smooth, and never behind the clock); the clock's own checks still run on the tick
let LRAF=0;
function lineRun(){ if(LRAF||HOLD.on) return; const f=()=>{ LRAF=0; if((!T&&!R)||HOLD.on) return; const now=Date.now(), v=linePr(now);
    if(v!=null) for(const e of document.querySelectorAll(`#ses .tbd-p[data-clk="${T?'T':'R'}"],#ses .tbd-g[data-clk="${T?'T':'R'}"]`)) e.style.strokeDasharray=`${v.toFixed(2)} 100`;
    // the moment the clock reaches zero, act on it now rather than at the next tick
    if((T&&!T.hold&&!T.paused&&T.end<=now)||(R&&!R.up&&!R.go&&!R.paused&&R.end<=now)) onTick();
    LRAF=requestAnimationFrame(f); };
  LRAF=requestAnimationFrame(f); }
function maybeStopTick(){ if(!T&&!R&&tick){ clearInterval(tick); tick=null; } }
function startTimed(id){ lockDay(ui.date); const it=itemsFor(ui.date).find(x=>x.id===id); if(!it) return; stopRest(true); ui.edit=null;
  T={id,date:ui.date,phase:'lead',end:Date.now()+5000,total:5,paused:0,set:doneOf(S.progress[ui.date],it)+1,last:6}; renderTm(); ensureTick(); wake(); }
// a timed set runs inside the session: the figure keeps moving above the countdown
function renderTm(){ if(T&&!itemsFor(T.date).find(x=>x.id===T.id)) T=null; if(T) ui.active=T.id; render(); onTick(); }
/* Between sets of the same move (and between rounds of cardio): a countdown, then Go, and a timed set starts by itself.
   Between one move and the next nothing starts by itself: the next move waits behind Start. If it works the same main
   muscle as the one just finished, or it's cardio (time to catch your breath or change machines), a quiet line under
   Start counts how long you've rested, up to the usual rest for it (R.up, R.mark); then it says Rested and stops. */
function startRest(nextIt,setN,same,from){ ui.rested=null;
  const rs= same&&cardioIt(nextIt)? roundRest(nextIt): nextIt&&nextIt.rs!=null? nextIt.rs: restSec(exOf(nextIt));
  if(!same){ const a=from? exOf(from).m: {}, b=exOf(nextIt).m, cd=cardioIt(nextIt), shared=Object.keys(a).some(m=>a[m]>=1&&(b[m]||0)>=1);
    if(!shared&&!cd){ stopRest(true); return; }
    R={date:ui.date,up:1,st:Date.now(),mark:cd? 60: Math.max(60,Math.min(90,rs||60)),grn:0,total:0,paused:0,nid:nextIt.id,next:exOf(nextIt).name,same:false,go:false};
    ensureTick(); return; }
  R={date:ui.date,end:Date.now()+rs*1000,total:rs,paused:0,nid:nextIt.id,next:`${cardioIt(nextIt)?'round':'set'} ${setN} of ${nextIt.sets}`,same:true,go:false,last:4};
  ensureTick();
}
// zero: Go takes the place of the time for about a second, then the next set is up
function restGo(){ if(!R||R.go) return; R.go=true; R.goAt=Date.now(); R.goEnd=R.goAt+(RM.matches?700:1100); R.last=0; sfx('go'); buzz([120,60,120]); render(); }
// Skip rest: a timed move still gets its five second count in (that's its lead-in); a set of reps goes straight to Go
// picking a different move during a countdown: it becomes the count-up between moves, counted from when the rest began
// (nothing starts by itself)
function restToUp(nid){ if(!R||R.up) return; const items=itemsFor(R.date), from=items.find(x=>x.id===R.nid), to=items.find(x=>x.id===nid); if(!to) return;
  const st=Math.min(Date.now(),(R.end||Date.now())-(R.total||0)*1000); startRest(to,0,false,from); if(R) R.st=st; }
function restSkip(){ if(!R||R.go||R.up) return; if(R.calm){ stopRest(true); ui.edit=null; render(); return; } if(R.paused){ R.end=Date.now()+R.paused; R.paused=0; } const nx=itemsFor(R.date).find(x=>x.id===R.nid), left=(R.end-Date.now())/1000;
  if(nx&&exOf(nx).type==='time'&&left>5.2){ R.end=Date.now()+5000; R.total=Math.max(R.total,5); R.last=4; onTick(); } else restGo(); }
// the rest is over: on to the next set. A timed one starts its clock at Go (the last five seconds were its lead-in);
// for reps, the next set is on screen and its button is ready. Anything you're in the middle of changing stays put.
function restDone(){ restDone0(); }
function restDone0(){ const r=R; if(!r) return; stopRest(true); const E=ui.edit; if(E&&!E.auto){ render(); return; } ui.edit=null; ui.logv=null;
  const d=r.date, p=S.progress[d]||{d:{}}, nx=itemsFor(d).find(x=>x.id===r.nid), live= SES===d&&ui.view==='today'&&ui.date===d;
  if(nx&&live){ ui.active=nx.id; ui.pane= ui.pane==='steps'? 'steps': 'watch'; ui.step=0;
    // (a move swapped in during the rest is a new one: it waits for Start)
    if(exOf(nx).type==='time'&&doneOf(p,nx)<nx.sets&&going(nx,p)){ startWork(nx.id,r.goAt); return; } }
  render(); }
// a timed set with no lead-in, for when the rest's handoff already counted you in
function startWork(id,t0){ lockDay(ui.date); const it=itemsFor(ui.date).find(x=>x.id===id); if(!it) return; ui.edit=null;
  const now=Date.now(), st= t0&&now-t0<4000? t0: now, twoS=isTwoSided(it), tot=it.sec*(twoS?2:1);
  T={id,date:ui.date,phase:'work',end:st+tot*1000,total:tot,start:st,paused:0,set:doneOf(S.progress[ui.date],it)+1,last:4,half:twoS?it.sec:0};
  if(st===now){ sfx('go'); buzz(120); } renderTm(); ensureTick(); wake(); }
// seconds of work left: while changing sides the clock waits at the halfway mark
// the number at the top of the card
// a card showing a finished move's Done keeps it: the clock (a rest running behind the celebration) doesn't write over it
// (a card showing Done, or a different clock, isn't marked with this one, so it's left alone)
function setTm(txt,k){ if(HOLD.on) return; for(const dg of document.querySelectorAll(`#ses .tdig[data-clk="${k}"],#ses .rstd[data-clk="${k}"]`)) if(dg.textContent!==txt) dg.textContent=txt; }
function tWorkLeft(now){ const left= T.paused? T.paused/1000: (T.end-now)/1000; return T.sw===1? left-(T.paused? (T.swP||0): T.swEnd-now)/1000: left; }
function stopRest(quiet){ const had=!!R; R=null; maybeStopTick(); if(had&&!quiet&&SES) render(); }
// calories on a cardio card: so far (rounds logged, plus the one under way), or the plan's total before it starts
function kcalLine(it,d){ const m=metOf(it.ex), on=T&&T.id===it.id&&T.date===d&&T.phase==='work', had=burnDay(d).moves[it.id]||0, k=had+(on? kcalOf(m,T.hold&&T.hold.k==='done'? T.total: Math.max(0,T.total-tWorkLeft(Date.now()))): 0);
  return `${kcalTxt(had||on? k: burnPlan([it]))} kcal est.`; }
function kcalTick(){ if(HOLD.on||!T||T.phase!=='work') return; for(const e of document.querySelectorAll(`#ses [data-kc="${T.id}"]`)){ const it=itemsFor(T.date).find(x=>x.id===T.id), t=it? kcalLine(it,T.date): ''; if(t&&e.textContent!==t) e.textContent=t; } }
function onTick(){ kcalTick();
  const now=Date.now();
  // a held moment: the line stays full round to the pill, then the set finishes (Done) or the clock shows (Go)
  if(T&&T.hold){ if(now<T.hold.until) setTm(T.hold.k==='go'?'Go':'Done','T');
    else { const k=T.hold.k; T.hold=null; if(k==='done'){ const id=T.id, sec=T.total; T=null; renderTm(); completeSet(id,sec,true); } else renderTm(); } }
  if(T&&!T.hold){ const lead=T.phase==='lead', sw=T.sw===1, left= T.paused? T.paused/1000: (T.end-now)/1000, wl= lead? left: tWorkLeft(now), swl= sw? left-wl: 0;
    setTm(lead? String(Math.max(1,Math.ceil(left))): sw? String(Math.max(1,Math.ceil(swl))): fmtT(wl),'T');
    // the last three seconds of the lead-in, of a side change and of the set count down out loud
    const whole=Math.ceil(sw? swl: left); if(!T.paused&&whole<T.last&&whole<=3&&whole>0){ T.last=whole; sfx('tick',whole); }
    // one side done: five seconds to change sides, then the clock picks up where it stopped
    if(T.phase==='work'&&T.half&&!T.paused&&!T.sw&&left<=T.half){ T.sw=1; T.swEnd=now+5000; T.end+=5000; T.last=4; sfx('switch'); buzz([100,60,100]); renderTm(); }
    else if(sw&&!T.paused&&now>=T.swEnd){ T.sw=2; T.last=4; sfx('go'); buzz(120); renderTm(); }
    else if(!T.paused&&left<=0){
      if(lead){ const it=itemsFor(T.date).find(x=>x.id===T.id), twoS=isTwoSided(it), tot=it.sec*(twoS?2:1); T={id:T.id,date:T.date,phase:'work',end:now+tot*1000,total:tot,start:now,paused:0,set:T.set,last:4,half:twoS?it.sec:0,hold:{k:'go',until:now+(RM.matches?300:750)}}; sfx('go'); buzz(120); renderTm(); onTick(); }
      else { T.hold={k:'done',until:now+(RM.matches?400:950)}; sfx('done'); buzz([150,80,150]); renderTm(); onTick(); } } }
  if(R&&R.up){ const el=Math.max(0,(now-R.st)/1000); setTm(fmtT(Math.floor(el)),'R');
    // rested: the count stops there, quietly (no sound, nothing starts)
    if(el>=R.mark){ ui.rested={id:R.nid,d:R.date}; stopRest(); const lv=$('#live'); if(lv) lv.textContent='Rested. Start when you like.'; } }
  else if(R&&R.paused&&!R.go) setTm(fmtT(R.paused/1000),'R');
  else if(R){ const left=(R.end-now)/1000;
    // the rest ran out for a timed set (or a move just swapped in) while Swap or the list is up: don't start it out of
    // sight. It counts itself in when you're back (see holdSes), or waits for Start if it's a different move
    const nt=itemsFor(R.date).find(x=>x.id===R.nid), wait=nt&&(R.calm||(HOLD.on&&exOf(nt).type==='time'));
    if(wait&&!R.go&&left<=0){ const c=R.calm; if(HOLD.on&&!c) HOLD.late={id:nt.id,ex:nt.ex,d:R.date}; ui.edit= ui.edit&&ui.edit.auto? null: ui.edit; stopRest(true); render(); }
    else if(!R.go){ const fin=left<=5;
      // five seconds out: the set panel steps aside, the next set comes back, and the border turns slowly from blue to green
      if(fin!==!!R.fin){ R.fin=fin?1:0; if(fin&&left>4&&!wait) sfx('soon'); render(); }
      setTm(fmtT(Math.max(0,left)),'R');
      const whole=Math.ceil(left); if(whole<R.last&&whole<=3&&whole>0&&!wait){ R.last=whole; sfx('tick',whole); }
      if(left<=0) restGo(); }
    else if(now>=R.goEnd) restDone(); }
  maybeStopTick();
}
