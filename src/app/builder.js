/* ---------- plan builder: pick how you like to split the week; Spotter fills in the rest and shows the science ---------- */
const STYLES={
  auto:{n:'Let Spotter choose',d:'Full body for 2 or 3 days a week, upper and lower for 4 or more.',days:[2,3,4,5,6]},
  full:{n:'Full body',d:'Every muscle, every session.',days:[2,3,4,5]},
  ul:{n:'Upper / Lower',d:'Alternate upper body days and lower body days.',days:[2,4,6]},
  ppl:{n:'Push / Pull / Legs',d:'Pushing muscles, pulling muscles, then legs.',days:[3,4,5,6]},
  bro:{n:'Body-part split',d:'One area a day: chest, back, legs, shoulders, arms.',days:[4,5]},
  daily:{n:'Full body every day',d:'Short sessions most days, each touching a few muscles.',days:[5,6,7]},
  cali:{n:'Calisthenics',d:'Bodyweight exercises only, whatever equipment you have.',days:[2,3,4,5,6]},
  custom:{n:'Pick muscles per day',d:'Choose what each day trains. Spotter fills in the exercises.',days:[1,2,3,4,5,6,7]}
  // (yoga isn't a style here: pick it under what you train in Profile, and its moves come into your warm-ups, cool-downs and workouts)
};
const weekDays=W=>[0,1,2,3,4,5,6].filter(i=>W[i]);
const defaultDays=B=>splitFor(B.style,B.days).map(x=>x[1]).sort((a,b)=>a-b);
function startBuilder(){ const p=S.prof, cd=weekDays(S.week); ui.bld={style:p.split==='custom'?'auto':(p.split||'auto'), days:cd.length||p.days, dayset:cd.length?cd:null, mins:p.mins, focus:(S.body.focus||[]).slice(), gear:S.gear.def, custom:null}; fixBld(); }
function fixBld(B){ B=B||ui.bld; const st=STYLES[B.style];
  if(B.style==='custom'){ if(!B.custom){ B.custom={}; const plan=[['chest','back'],['legs','glutes','core'],['shoulders','arms']]; DAYMAP[Math.min(6,Math.max(2,B.days))].forEach((d,i)=>B.custom[d]=plan[i%3].slice()); }
    B.days=Object.values(B.custom).filter(x=>x.length).length; return; }
  // any number of days works; the picked weekdays set the count
  if(B.dayset&&B.dayset.length) B.days=B.dayset.length; B.days=Math.max(1,Math.min(7,B.days||3)); }
// what the science says about the chosen split, in plain words
function styleNote(B,g){ const n=B.days;
  return ({auto:`For ${n} days a week that means ${n<=3?'full body sessions':'upper and lower days'}, so every muscle gets trained at least twice a week.`,
    full:`Each session trains everything, so every muscle gets hit as often as you train. Ideal at 2 to 3 days; at ${n>3?n:'4 or more'} days the sessions get repetitive and recovery matters more.`,
    ul: n===2? 'At 2 days each muscle is trained once a week. Full body at 2 days would hit everything twice, which tends to build more.': 'Each muscle gets trained twice a week. Studies find that builds a bit more than once a week with the same total sets.',
    ppl: n===3? 'At 3 days each muscle is trained once a week. The same weekly sets can work, but twice a week tends to build more. At 6 days you run it twice.': n===6? 'Each muscle gets two sessions a week. Plenty of work, so watch your recovery and sleep.': 'Push, pull and legs plus extra days, so most muscles get trained twice.',
    bro:'Each muscle gets one big session a week. Studies lean toward twice a week for the same sets, and one workout can only make good use of about 10 sets per muscle, so this limits how much each muscle can grow. If faster progress is the goal, Upper / Lower or Push / Pull / Legs at 6 days hits everything twice.',
    daily:'Short sessions most days. Total weekly sets matter most, and spreading them thin keeps each day easy to recover from and easy to fit in.',
    cali:`Bodyweight only. Push-ups, dips, split squats and core work cover most of the body.${g.has.pullup?' Your pull-up bar adds pull-ups and chin-ups for your back and biceps.':' Back work is limited without pulling exercises, so the plan will show your back as short.'}`,
    custom:'You choose the muscles; Spotter fills the exercises and checks the week. Giving each muscle two days beats one.'})[B.style]||''; }
// how often each main muscle gets a real session in a plan
function freqMap(P){ const f={}; for(const lo of P.week){ const L=lo&&P.loadouts[lo]; if(!L) continue; const s={}; for(const it of L.items){ if(exOf(it).warm) continue; for(const [k,w] of Object.entries(exOf(it).m)) s[k]=(s[k]||0)+w*it.sets; } for(const k in s) if(s[k]>=1) f[k]=(f[k]||0)+1; } return f; }
// workout types get their own colour, so a week reads at a glance
const LOKIND=n=>{ n=(n||'').toLowerCase(); if(/rest/.test(n)) return 'rest'; const pu=/push|chest|shoulder|arm|tricep/.test(n), pl=/pull|back|bicep/.test(n), lg=/lower|leg|glute|quad|ham|calf/.test(n), up=/upper/.test(n);
  if(/full|daily|day [abc]/.test(n)||(lg&&(pu||pl||up))) return 'full'; if(lg) return 'lo'; if(up||(pu&&pl)) return 'up'; if(pu) return 'push'; if(pl) return 'pull'; return 'full'; };
const short=n=>{ const w=n.replace('Full body','Full').split(/[ +]/)[0]; return ({Shoulders:'Delts',Custom:'Mixed'})[w]||w.slice(0,6); };
function weekStripHTML(week,los,big){ return `<div class="wkstrip${big?' big':''}">${DOW.map((d,i)=>{ const L=week[i]&&los[week[i]];
    return `<span class="wk k-${L?LOKIND(L.name):'rest'}"><b>${d.slice(0,1)}</b><small>${L?esc(short(L.name)):'Rest'}</small></span>`; }).join('')}</div>`; }
// a tiny picture of a split: one dot per day, coloured by what that day trains
function styleDots(k,days){ if(STYLES[k].soon) return '<span class="sdots"></span>'; let seq; try{ seq= k==='custom'? [[ 'c',0],['c',2],['c',4]]: splitFor(k,STYLES[k].days.includes(days)?days:STYLES[k].days[0]); }catch(e){ seq=[]; }
  const at={}; for(const [tk,d] of seq) at[d]=tk; return `<span class="sdots">${DOW.map((x,i)=>{ const tk=at[i]; const n= tk? ((TPL[tk]||{}).name||'Custom'): 'Rest'; return `<i class="k-${tk?LOKIND(n):'rest'}"></i>`; }).join('')}</span>`; }
const sameSet=(a,b)=>a.length===b.length&&a.every(x=>b.includes(x));
// split tiles and the day picker are shared by the plan designer ('b' actions) and first-run setup ('su' actions)
function styleTiles(B,act){ return Object.entries(STYLES).map(([k,x])=>`<button class="stile${B.style===k?' on':''}${x.soon?' soon':''}" data-act="${act}" data-v="${k}"${x.soon?' aria-disabled="true"':''}>${styleDots(k,B.days)}<b>${esc(x.n)}</b><small>${x.soon?'Coming soon':esc(x.d)}</small></button>`).join(''); }
function daysPicker(B,pre){ const st=STYLES[B.style], A= pre==='b'? {day:'bcday',grp:'bcgrp',n:'data-act="bdays"'}: {day:'sucday',grp:'sucgrp',n:'data-act="su" data-f="days"'};
  if(B.style==='custom') return `<div class="cdays">${DOW.map((n,i)=>{ const on=!!(B.custom[i]&&B.custom[i].length);
      return `<div class="cday${on?' on':''}"><button class="cdh" data-act="${A.day}" data-d="${i}" aria-pressed="${on}"><b>${n}</b><span>${on?esc(B.custom[i].map(x=>GROUPS_PICK[x]).join(', ')):'Rest'}</span></button>
        ${on?`<div class="chips">${Object.entries(GROUPS_PICK).map(([gk,gn])=>`<button class="chip" data-act="${A.grp}" data-d="${i}" data-g="${gk}" aria-pressed="${B.custom[i].includes(gk)}">${gn}</button>`).join('')}</div>`:''}</div>`; }).join('')}</div>`;
  const cur=B.dayset&&B.dayset.length? B.dayset: defaultDays(B), dow= pre==='b'? 'bdow': 'sudow';
  return `<div class="dowpick">${DOW.map((n,i)=>`<button data-act="${dow}" data-d="${i}" aria-pressed="${cur.includes(i)}" aria-label="${DAYS[i]}"><b>${n.slice(0,1)}</b><small>${n}</small></button>`).join('')}</div>
    <p class="dcount"><b>${cur.length}</b> ${cur.length===1?'day':'days'} a week${st.days.includes(cur.length)?'':` <em>${esc(st.n)} is built for ${esc(listJoin(st.days.map(String)))} days</em>`}</p>`; }
// the preview is judged by its own schedule: its targets come from the draft's days, minutes, split and gear
function designerHTML(where){ const B=ui.bld||(startBuilder(),ui.bld); const keep=S.body.focus, keepT=TGTO; S.body.focus=B.focus; try{ return designerInner(B,where); } finally { S.body.focus=keep; TGTO=keepT; } }
function designerInner(B,where){ const st=STYLES[B.style], g=S.gear.sets[B.gear]||S.gear.sets[S.gear.def];
  const prof=Object.assign({},S.prof,{days:B.days,mins:B.mins}), P=buildPlan(prof,g,B.focus,{style:B.style,custom:B.custom,dayset:B.dayset}), v=weekVol(P), fq=freqMap(P), los=[...new Set(P.week.filter(Boolean))];
  ui.built=P; TGTO=targetsFor(P,B.focus); const T=TGTO;
  const cur=weekVol({loadouts:S.loadouts,week:S.week});
  const curDays=weekDays(S.week), dsame=sameSet(B.dayset||defaultDays(B),curDays);
  const same=B.style===(S.prof.split||'auto')&&B.days===S.prof.days&&B.mins===S.prof.mins&&sameSet(B.focus,S.body.focus||[])&&B.gear===S.gear.def&&B.style!=='custom'&&dsame;
  const onlyTime=B.style===(S.prof.split||'auto')&&B.days===S.prof.days&&B.mins!==S.prof.mins&&sameSet(B.focus,S.body.focus||[])&&B.gear===S.gear.def&&B.style!=='custom'&&dsame;
  const cov=MAIN.filter(m=>(v[m]||0)>=.75).length, sets=Math.round(los.reduce((a,id)=>a+setsOf(P.loadouts[id].items.filter(x=>!exOf(x).warm))*freqOf(P,id),0));
  const mins=los.length? Math.round(los.reduce((a,id)=>a+fullMins(P.loadouts[id].items),0)/los.length): 0;
  // controls
  const tiles=styleTiles(B,'bst');
  const days=daysPicker(B,'b');
  const step=(n,t,sub,body)=>`<div class="dstep" data-anchor="ds-${where}-${n}"><div class="dsh"><span class="dn">${n}</span><div><b>${t}</b>${sub?`<small>${sub}</small>`:''}</div></div>${body}</div>`;
  const ctl=`<div class="dctl">
    ${step(1,'Split','How the week is divided',`<div class="stiles" data-keepx="st-${where}">${tiles}</div>`)}
    ${step(2,B.style==='custom'?'Your days':'Which days',B.style==='custom'?'Tap a day, then pick its muscles':'Tap the days you want to train',days)}
    ${step(3,'Minutes per workout','Warm-up to cool-down, up to 2 hours',minsSlider('bld',B.mins))}
    ${step(4,'Priorities','Optional: more sets for what you pick',`<div class="chips">${Object.keys(FOCUS).map(f=>`<button class="chip mg-${f}" data-act="bfoc" data-v="${f}" aria-pressed="${B.focus.includes(f)}">${FOCUS_N[f]}</button>`).join('')}</div>`)}
    ${step(5,'Gear','',`<div class="chips">${Object.values(S.gear.sets).map(x=>`<button class="chip ico" data-act="bgear" data-v="${x.id}" aria-pressed="${x.id===g.id}">${ico(x.icon||'custom')}${esc(x.name)}</button>`).join('')}</div>`)}
  </div>`;
  // preview
  const sc=Math.min(30,Math.max(4,T._top*2.2,...MAIN.map(m=>(v[m]||0)*1.08)));
  const bar=m=>{ const a=v[m]||0, b=cur[m]||0, t=tierOf(m,a), dl=a-b;
    return `<li class="g-${GRP(m)}"><span class="mn"><span class="gd g-${GRP(m)}"></span>${esc(mName(m))}${(fq[m]||0)>1?`<small>${fq[m]}×</small>`:''}</span><span class="tbar">${!same&&Math.abs(dl)>.2?`<i class="ghost" style="left:${Math.min(100,b/sc*100)}%"></i>`:''}<i class="fill" style="width:${Math.min(100,a/sc*100)}%"></i><i class="tick" style="left:${Math.min(100,tgt(m)/sc*100)}%"></i></span><b>${fmt(a)}</b><span class="st">${statusTag(t)}</span></li>`; };
  const lag=lagging(v), zero=lag.filter(m=>(v[m]||0)<.75), light=lag.filter(m=>!zero.includes(m)), hv=heavyM(v), sum=weekSummary(v,B.days,B.mins);
  const ins=[`<div class="ins good">${ico('check')}<div><b>${esc(sum.head)}</b><span>${esc(sum.tline)} ${esc(sum.text)}</span></div></div>`,
    zero.length? `<div class="ins">${ico('spark')}<div><b>${esc(listJoin(zero.map(mName)))}: not trained</b><span>${B.style==='cali'?'Back and biceps need something to pull on. A pull-up bar or a band covers them.':B.style==='custom'?'Add them to a day above to bring them in.':B.mins<30?'More minutes per workout would bring them in.':'Your equipment has no exercises for them yet.'}</span></div></div>`: '',
    light.length? `<div class="ins">${ico('spark')}<div><b>${esc(listJoin(light.slice(0,3).map(mName)))}: below target</b><span>${B.mins<30||B.days<3?'More minutes or another day would even it out.':'You can add sets to it any time from Build.'}</span></div></div>`: '',
    hv.length? `<div class="ins">${ico('spark')}<div><b>${esc(listJoin(hv.map(mName)))}: above target</b><span>${vb(hv,'It rides','They ride')} along with other lifts.</span></div></div>`: '',
    los.length&&mins<B.mins-6? `<div class="ins good">${ico('up')}<div><b>Done in about ${mins} minutes</b><span>Every muscle is already near the top of the useful range, so more sets wouldn't add growth. Spare time is great for a longer warm-up, cardio or mobility.</span></div></div>`: '',
    B.style!=='custom'&&!st.days.includes(B.days)? `<div class="ins">${ico('spark')}<div><b>${esc(st.n)} at ${B.days} ${B.days===1?'day':'days'}</b><span>It's built for ${esc(listJoin(st.days.map(String)))} days a week. At ${B.days}, Spotter fills the gaps so every muscle is still covered.</span></div></div>`: '',
    restNote(P,'bdset'),
    `<details class="why"><summary>Why this split works</summary><p>${esc(styleNote(B,g))}</p></details>`].join('');
  const pv=`<div class="dprev">
    <div class="dph"><b>${same?'Your plan':'Your new plan'}</b>${same?'<em class="pill quiet">current settings</em>':'<em class="pill">preview</em>'}</div>
    ${weekStripHTML(P.week,P.loadouts,true)}
    <ul class="kpis"><li><b>${los.length? P.week.filter(Boolean).length: 0}</b><span>workouts a week</span></li><li><b>${mins}<small> min</small></b><span>each, about</span></li><li><b>${sets}</b><span>sets a week</span></li><li><b>${sum.on}<small>/12</small></b><span>on target</span></li></ul>
    ${ins}
    <div class="dmus"><div class="dmap">${bodySVG(v,20,null,(m,val)=>heatFor(val,MAIN.includes(m)?tgt(m):T._mid))}</div><ul class="tbars">${MAIN.map(bar).join('')}</ul></div>
    <p class="note sm">The tick on each bar is the target for this schedule.${!same?' The faint line is your current plan.':''} Colours: <span class="gl g-push">Push</span> <span class="gl g-pull">Pull</span> <span class="gl g-legs">Legs</span> <span class="gl g-core">Core</span></p>
    <h4 class="sec"><span class="role r3">The workouts</span><small>tap one to see what's in it</small></h4>
    ${los.map(id=>{ const L=P.loadouts[id], k=LOKIND(L.name); return `<details class="lod k-${k}"><summary><span class="kb">${esc(initials(L.name))}</span><b>${esc(L.name)}</b><span class="lom"><span class="xc">${plural(L.items.filter(x=>!exOf(x).warm).length,'exercise')}</span><span class="xc">${fullMins(L.items)} min</span></span><i class="chev" aria-hidden="true">›</i></summary>${exList(L.items)}</details>`; }).join('')}
    <div class="dact">${where==='build'? `${onlyTime?`<button class="btn go" data-act="dkeep">Keep ${esc(S.weeks[S.wmain].name)}'s exercises, fit ${B.mins} min</button>`:''}<button class="btn ${onlyTime?'ghost':'go'}" data-act="busenew">Save as a new week</button><button class="btn ghost" data-act="buse">Replace ${esc(S.weeks[S.wmain].name)} with it</button><button class="btn ghost sm" data-act="breset">Reset</button><p class="note sm">Saving as a new week keeps everything you have; add it to the rotation or set it for any week after. Replacing changes ${esc(S.weeks[S.wmain].name)}'s workouts; your logged history stays, and you can undo.</p>`
      : same? `<button class="btn ghost" data-act="buse">Rebuild with these settings</button><p class="note sm">Starts fresh from your settings. Your logged history stays.</p>`
      : `${onlyTime?`<button class="btn go" data-act="dkeep">Keep my exercises, fit ${B.mins} min</button><button class="btn ghost" data-act="buse">Build a fresh ${B.mins}-minute plan</button>`:`<button class="btn go" data-act="buse">Use this plan</button>`}<button class="btn ghost sm" data-act="breset">Reset</button><p class="note sm">${onlyTime?'Keeping your exercises trims or adds sets to fit the time.':`Replaces ${Object.keys(S.weeks).length>1?esc(S.weeks[S.wmain].name)+'. Your other weeks stay as they are; make a fresh variation in Calendar after':'your workouts and weekly pattern'}. Your logged history stays, and you can undo.`}</p>`}</div>
  </div>`;
  return `<section class="designer" id="designer">${where==='build'?'':`<div class="dhead">${ttl('spark','Design your plan','gold','Pick a split, days and time. Spotter spreads every set evenly across your body and shows the result before anything changes.','h2')}</div>`}<div class="dgrid">${ctl}${pv}</div></section>`; }
function viewBuilder(){ return `<header class="phd lohd"><button class="backb" data-act="loback" data-v="plan">${ico('back')}<span>Plan</span></button><h1>Plan designer</h1></header>${designerHTML('page')}`; }
