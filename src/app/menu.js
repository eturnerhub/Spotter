/* ---------- the Menu, and its pages ----------
   Menu is the fourth tab, drawn like the other three. Everything in it opens the same way: a full page with one bar pinned to
   the top (pgHead: the way back, then the title), never a sheet. A small editor opened from one of those pages (a joints list,
   how much you sleep) becomes a page of its own too: openSheet (events.js) hands its content here instead (subPage).
   The same pages open from elsewhere, and the back button then names that place: Edit plan on Train says Train.

   ui.nav holds the pages under the one you're on, with how far down each was scrolled. Every page also adds one step to the
   browser's history, so the phone's own back swipe does what the back button does. */
const PAGE_N={loadouts:'Equipment',sched:'Weekly Schedule & Mode',focus:'Focus & Variety',profile:'Fitness Profile',safety:'Limits, Age & Adaptive Modes',looks:'Appearance & Unlocks',prefs:'Display & Coaching Preferences',data:'Data, Backups & Restore',about:'About & Wellness Disclaimer'};
const MENU_PAGES=[...Object.keys(PAGE_N),'sub'];
// what a back button calls the page it goes to
const BACK_N={today:'Home',plan:'Train',exercises:'Exercises',progress:'Health',builder:'Train',menu:'Menu',loadouts:'Equipment',sched:'Schedule',focus:'Focus',profile:'Profile',safety:'Limits',looks:'Looks',prefs:'Preferences',data:'Backups',about:'About',sub:'Back'};
const onPage=()=>MENU_PAGES.includes(ui.view)&&!ui.setup&&$('#sheet').hidden;
// editors shown as a page: what draws each one (fn), or what it said when it opened
const SUBS=new Map(); let SUBN=0, CAP=null;

/* the browser's history follows ui.nav, one step for each page open over a tab. navSync brings it in line after any change: it
   adds the steps that are missing, or goes back over the ones that are gone, and only ever over its own (NAV.p counts them), so
   it can't leave the app. Going back takes the browser a moment, so anything that changes meanwhile waits for it (NAV.busy) */
const NAV={p:0,busy:0};
const navDesc=k=>{ const a=ui.nav.map(x=>({v:x.v,sub:x.sub||0,top:x.top||0})), c= k<a.length? a[k]: {v:ui.view,sub:ui.sub||0}; return {sp:1,v:c.v,sub:c.sub,nav:a.slice(0,k)}; };
function navSync(){ if(NAV.busy) return; const n=ui.nav.length;
  try{ if(NAV.p>n){ const by=n-NAV.p; NAV.p=n; NAV.busy=setTimeout(()=>{ NAV.busy=0; navSync(); },800); history.go(by); return; }
    if(NAV.p===n) history.replaceState(navDesc(n),'','#'+ui.view);
    while(NAV.p<n){ const d=navDesc(NAV.p+1); history.pushState(d,'','#'+d.v); NAV.p++; } }
  catch(e){ NAV.p=n; } }
function openPage(v,sub){ if(v!=='sub'&&!PAGE_N[v]) return; if(!$('#sheet').hidden) closeAll(); if(HERO&&HERO.sel()) HERO.choose(null);
  if(v===ui.view&&v!=='sub'){ render(); return; }
  if(v==='loadouts'){ ui.loSel=gearOf(ui.date).id; eqReset(); }
  ui.nav.push({v:ui.view,sub:ui.sub||0,top:scrollY}); ui.view=v; ui.sub=v==='sub'? sub: 0; ui.live=null; navSync(); ui.pgIn=1; render(); scrollTo(0,0);
  const b=$('#main .backb'); b&&b.focus({preventScroll:true}); }
// back n pages (one, unless said), to where you were on that page
function pageBack(n){ n=Math.min(n||1,ui.nav.length); if(!n){ go('today'); return; } const to=ui.nav[ui.nav.length-n];
  ui.nav.length-=n; ui.view=to.v; ui.sub=to.sub||0; navSync(); render(); scrollTo(0,to.top||0); editLeft(); }
function subPage(html,fn){ const id=++SUBN; SUBS.set(id,{html,fn:fn||null}); openPage('sub',id); }
// the phone's back swipe, the browser's buttons, or an address typed by hand
addEventListener('popstate',e=>{ const st=e.state; if(NAV.busy){ clearTimeout(NAV.busy); NAV.busy=0; navSync(); return; }
  if(!st||!st.sp){ route(); return; } const nav=st.nav||[], d=nav.length; NAV.p=d;
  // something open on top (a sheet, the pulled-down list, the workout) closes first, and the page under it stays
  if(!ui.setup&&(!$('#sheet').hidden||WQ||(SES&&!$('#ses').hidden))){ if(!$('#sheet').hidden) closeSheet(); else if(WQ) wqClose(); else closeWork(); navSync(); return; }
  const was=ui.nav; if(HERO&&HERO.sel()) HERO.choose(null); ui.live=null;
  if(d<was.length){ const to=was[d]; ui.nav=was.slice(0,d); ui.view=to.v; ui.sub=to.sub||0; }
  else { ui.nav=nav.filter(x=>VIEWS[x.v]); ui.view=VIEWS[st.v]? st.v: 'today'; ui.sub=st.sub||0; }
  while(ui.view==='sub'&&!SUBS.has(ui.sub)){ const b=ui.nav.pop()||{v:'menu'}; ui.view=b.v; ui.sub=b.sub||0; }
  navSync(); render(); scrollTo(0,d<was.length? was[d].top||0: 0); editLeft(); });
try{ history.scrollRestoration='manual'; }catch(e){}

const pgHead=t=>{ const b=ui.nav[ui.nav.length-1]; return `<header class="pgbar"><button class="backb" data-act="pgback">${ico('back')}<span>${esc(BACK_N[b?b.v:'today']||'Back')}</span></button><h1>${esc(t)}</h1></header>`; };
const chevRow=(attrs,h,s)=>`<button class="zrow prow" ${attrs}><span class="zi"><b>${esc(h)}</b><small>${esc(s)}</small></span><i class="chev" aria-hidden="true">›</i></button>`;
const rowsCard=(...r)=>`<div class="card rows">${r.join('')}</div>`;
// an editor on a page: the title goes in the bar, and its own Done or Close isn't needed
function viewSub(){ const q=SUBS.get(ui.sub); if(!q) return ''; let h=q.html; if(q.fn){ const c=CAP; CAP={html:''}; try{ q.fn(); h=CAP.html; } finally{ CAP=c; } }
  const m=/^\s*<div class="shh"><h2>([\s\S]*?)<\/h2>[\s\S]*?<\/div>/.exec(h), t=document.createElement('i'); t.innerHTML=m? m[1]: ''; const body=m? h.slice(m[0].length): h, k=body.lastIndexOf('<div class="impact">');
  return `${pgHead(t.textContent)}<div class="pgb one"><div class="card pgc">${k>-1? body.slice(0,k): body}</div></div>${k>-1? body.slice(k): ''}`; }

function viewMenu(){ const g=gearOf(todayISO()), M=appView().menu, L=look(), lim=(S.prof.limits||[]).length;
  const row=(v,ic,sub)=>`<button class="zrow prow" data-act="page" data-v="${v}"><span class="pic">${ico(ic)}</span><span class="zi"><b>${esc(PAGE_N[v])}</b><small>${esc(sub)}</small></span><i class="chev" aria-hidden="true">›</i></button>`;
  const safe=[lim? 'Easy on '+plural(lim,'joint'): '',inclusiveLine()!=='Standard'? inclusiveLine(): '',lifeLine()!=='Off'? lifeLine(): ''].filter(Boolean).join(', ')||'No limits set';
  return `<header class="phd mhd"><h1>Menu</h1>${brandMark(44)}</header>
    <div class="cols mnu"><div>
      ${sect('Plan &amp; focus',rowsCard(M.training? row('loadouts','db',`${g.name}, ${plural(Object.keys(S.gear.sets).length,'place')}`): '', M.training? row('sched','cal',AUTO()? `${plural(trainDows().length,'day')} a week, ${S.prof.mins||30} min`: 'Your own workouts'): '', row('focus','spark',M.training? `${PFOCUS[pfocusOf(S.prof)].n}, ${VARIETY[varietyOf(S.prof)].n.toLowerCase()} variety`: APPFOCI[appView().focus])))}
      ${sect('Profile &amp; safety',rowsCard(row('profile','user',`${hTxt(S.body.hIn)}, ${fmt(toU(S.body.lb))} ${unit()}`), row('safety','heart',safe)))}</div>
    <div>${sect('App settings',rowsCard(row('looks','flame',`${LOOKS.theme[L.theme]}, ${Object.keys(S.appearance.earned).length} of ${Object.keys(LOOK_NEEDS).length} unlocked`), row('prefs','gear',`${S.unit==='kg'?'Kilograms':'Pounds'}, rest, sounds`), row('data','list','Save a backup, or bring one back'), row('about','leaf','General wellness, not medical advice')))}</div></div>`; }

const APPFOCUS_S={both:'Workouts and food, side by side', workout:'No food screens, just weigh-ins', diet:'Food, calories and weight', lifting_light_fuel:'Workouts, plus calories and protein on one line'}, APPFOCUS_T={diet:'Food, water and weight', lifting_light_fuel:'Workouts, plus protein and water on one line'};
/* Your week: which days you train and how they're split, picked in one place. Each day is its own button and says what it trains.
   Its dots are push, pull, legs and core, always in that order, so a row of them reads straight across the week, and the line
   below only has to count them. The first three follow the kind of day; core has days of its own (coreDow, auto.js). The split
   sits under the days, where a thumb doesn't cover what it changes. */
const DAYT={full:'Full',upper:'Upper',lower:'Lower',push:'Push',pull:'Pull',legs:'Legs'};
function weekPick(){ const dows=trainDows(), n=dows.length, seq=autoSeq(n), sit=seatedOn(), CD=coreDow(), G=['push','pull',...(sit? []: ['legs']),...(CD.size? ['core']: [])], trains=(i,g)=> g==='core'? CD.has(i): ATYPES[seq[dows.indexOf(i)]].ms.some(m=>GRP(m)===g),
    // the first weeks after birth, or stretching only: the days are all alike, and there's nothing to split (word, said aloud, hint)
    alike=stageGentle(todayISO())? ['Gentle','gentle recovery','move']: S.prof.kind==='stretch'? ['Stretch','stretching','stretch']: null, OP=sit? {auto:SPLITN.auto,ppl:'Push and pull'}: SPLITN, sp=OP[S.prof.split]? S.prof.split: S.prof.split==='bro'? 'ppl': 'auto',
    pick=!alike&&new Set(Object.keys(OP).map(k=>autoSeq(n,k).join())).size>1;
  const day=(x,i)=>{ const t=seq[dows.indexOf(i)], on=!!t; return `<button class="ywd${on?' on':''}" data-act="adow" data-v="${i}" aria-pressed="${on}" aria-label="${DAYS[i]}, ${!on? 'rest': alike? alike[1]: ATYPES[t].n.toLowerCase()+(CD.has(i)? ' and core': '')}"><b>${x}</b><span class="ywg" aria-hidden="true">${alike? ico('leaf'): G.map(g=>`<i class="g-${g}${on&&trains(i,g)?' on':''}"></i>`).join('')}</span><small>${!on? 'Rest': alike? alike[0]: DAYT[t]}</small></button>`; };
  const note= n===1&&ui.wkMin? 'Keep at least one day.': n===1&&!alike&&!sit? 'One day a week is always full body.': pick&&sp==='ppl'&&n<3? `${OP.ppl} starts at 3 days a week. Until then, both days are ${ATYPES[seq[0]].n.toLowerCase()}.`: !alike&&liftMins()<CORE_MIN? 'Workouts this short stick to the big lifts. From 20 minutes there\'s room for core.': '';
  return sect(`<span>Your week</span><i> · </i><span>${plural(n,'day')}</span>`,`<div class="card pgc yw${alike?' alike':''}"><div class="yw7" role="group" aria-label="Training days">${DOW.map(day).join('')}</div>
      ${alike? '': `<p class="ywf">${G.map(g=>`<span class="g-${g}"><i aria-hidden="true"></i>${GRPN[g]} <b>${dows.filter(i=>trains(i,g)).length}×</b></span>`).join('')}<em>a week</em></p>`}
      ${pick? `<div class="seg sm wrap n${Object.keys(OP).length}" role="group" aria-label="How to split the week">${Object.entries(OP).map(([k,x])=>`<button data-act="asplit" data-v="${k}" aria-pressed="${sp===k}">${x}</button>`).join('')}</div>`: ''}
      ${note? `<p class="note sm" role="status">${note}</p>`: ''}</div>`,`Tap a day to ${alike? alike[2]: 'train'} or rest`); }
// changing one day, or the split, can change what the others train: the ones that did slide their new word in
function weekRedraw(){ const q=()=>$$('#main .ywd small'), was=q().map(e=>e.textContent); render(); if(RM.matches) return;
  q().forEach((e,i)=>{ if(was[i]!=null&&was[i]!==e.textContent) e.animate([{opacity:0,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:260,easing:'cubic-bezier(.22,1,.36,1)'}); }); }
/* Weekly Schedule & Mode: who builds the plan, and the one place for days, minutes, split and the parts around the lifting.
   A draft until you leave (edit.js) */
function viewSched(){ editStart(); const A=AUTO(), cd=S.prof.cardio||'auto', st= S.prof.stretch===0? 'off': {'-1':'less','0':'auto','1':'more'}[String((S.pref||{}).str||0)];
  const seg=(act,cur,o,lab)=>`<div class="seg sm wrap n4" role="group" aria-label="${lab}">${Object.entries(o).map(([k,n])=>`<button data-act="${act}" data-v="${k}" aria-pressed="${cur===k}">${n}</button>`).join('')}</div>`, box=h=>`<div class="card pgc">${h}</div>`;
  const who=sect('Who builds the plan',box(`<div class="seg sm wrap n2" role="group" aria-label="Who builds the plan"><button data-act="mode" data-v="auto" aria-pressed="${A}">Spotter</button><button data-act="mode" data-v="custom" aria-pressed="${!A}">I do</button></div>
      <p class="note sm">${A?'Spotter builds each workout from your recovery, your logs and the time you have.':'You make the workouts and place them on days, on Train.'}</p>`));
  if(!A) return `${pgHead(PAGE_N.sched)}<div class="pgb one">${who}</div>${impactBar()}`;
  return `${pgHead(PAGE_N.sched)}<div class="pgb cols"><div>
    ${weekPick()}
    ${sect('Minutes per workout',box(minsSlider('amins',S.prof.mins||30)))}</div>
  <div>
    ${sect('Cardio',box(seg('cardset',cd,{off:'Off',less:'Less',auto:'Normal',more:'More'},'Cardio')+((cd==='off'||cd==='less')&&cardioWhy().fatJob? `<p class="note sm mwarn">${ico('heart')}<span>With fat to lose, less cardio means slower fat loss. Lifting still counts, and easy walks on rest days help.</span></p>`: '')))}
    ${sect('Stretching',box(seg('strset',st,{off:'Off',less:'Light',auto:'Normal',more:'More'},'Stretching')))}
    ${sect('Lighter weeks',box(`<label class="tgl"><input type="checkbox" data-act="l4"${S.light.every4?' checked':''}><span><b>Every 4th week lighter</b><small>3 building weeks, then an easier one to recover</small></span></label>`))}
    ${who}</div></div>${impactBar()}`; }
/* Focus & Variety: what you use Spotter for, what you train for, and what else shapes each workout */
function viewFocus(){ editStart(); ui.pq='train'; const M=appView().menu, T=trainOf(S.prof), F=appView().focus;
  const use=sect('What you use Spotter for',`<div class="card pgc"><div class="bigopts afoc" role="group" aria-label="What you use Spotter for">${Object.entries(APPFOCI).map(([k,n])=>`<button class="bopt${F===k?' on':''}" data-act="appfocus" data-v="${k}" aria-pressed="${F===k}"><b>${n}</b><small>${(teenOn()&&APPFOCUS_T[k])||APPFOCUS_S[k]}</small></button>`).join('')}</div>${M.training? '': '<p class="note sm">Your workouts and equipment are kept. Pick another one any time to bring them back.</p>'}</div>`);
  if(!M.training) return `${pgHead(PAGE_N.focus)}<div class="pgb one">${use}</div>${impactBar()}`;
  const E=trainEdParts(T,'pd');
  return `${pgHead(PAGE_N.focus)}<div class="pgb cols"><div>
    ${sect('Primary focus',`<div class="card pgc">${E.focus}</div>`,'Puts the best matches first. Every safe exercise stays open')}
    ${sect('Variety',`<div class="card pgc">${E.variety}</div>`)}
    ${sect('Sports and hobbies',`<div class="card pgc">${E.sports}</div>`,'Optional. Spotter protects the days you play')}</div>
  <div>
    ${sect('More plan settings',rowsCard(chevRow('data-act="pq" data-q="focus"','Muscles to focus on',pqVal('focus')), chevRow('data-act="kindopen"','Coaching style',KINDS[kindOf()].n), chevRow('data-act="lifeopen"','Daily activity level',`${lifeOf()} of 10: ${lifeBand(lifeOf()).n}`)))}
    ${use}</div></div>${impactBar()}`; }
function viewSafety(){ editStart(); const p=S.prof, age=+p.age||0, teenAuto=age>=13&&age<=17, tOn=teenOn(p), sOn=seniorOn(p), ad=adaptOf(p), side=p.adaptSide==='l'?'l':'r', box=h=>`<div class="card pgc">${h}</div>`;
  return `${pgHead(PAGE_N.safety)}<div class="pgb cols"><div>
    ${sect('Limits and life stage',rowsCard(pqRow('limits'),chevRow('data-act="stageopen"','Women\'s health and life stage',lifeLine())),'Safe swaps happen on their own')}
    ${sect('Age',box(`<label class="tgl"><input type="checkbox" data-act="teenmode"${tOn?' checked':''}${teenAuto?' disabled':''}><span><b>Teen Mode (ages 13 to 17)</b><small>${teenAuto?'On for your age. ':''}Technique first, 8 to 15 reps, and food for growing. No weight-loss targets.</small></span></label>
      <label class="tgl"><input type="checkbox" data-act="seniormode"${sOn?' checked':''}><span><b>Senior Mode (60 and up, or your choice)</b><small>Slower tempo, longer warm-ups and a little balance work. Your experience still counts.</small></span></label>`))}</div>
  <div>
    ${sect('Adaptive modes',box(`<div class="chips sm" role="group" aria-label="Adaptive mode">${Object.entries(ADAPT_N).map(([k,n])=>`<button class="chip" data-act="adaptset" data-v="${k}" aria-pressed="${ad===k}">${esc(n)}</button>`).join('')}</div>
      ${ad==='seated'?'<p class="note sm">Upper body and core from a seat. Weekly targets follow, so your legs never show as behind.</p>':''}
      ${ad==='one_arm'||ad==='one_leg'?`<div class="setl"><span>Training side<small>One-sided exercises log as a single side</small></span><div class="seg sm" role="group" aria-label="Training side"><button data-act="adaptside" data-v="l" aria-pressed="${side==='l'}">Left</button><button data-act="adaptside" data-v="r" aria-pressed="${side==='r'}">Right</button></div></div>`:''}`))}
    ${sect('Jumps and high impact',box(`<label class="tgl"><input type="checkbox" data-act="impactov"${p.impactOv?' checked':''}><span><b>Allow jumps and higher-impact cardio</b><small>Instead of the joint-friendly default. Knee, back and bone limits still apply.</small></span></label>`))}</div></div>${impactBar()}`; }
function viewPrefs(){ const box=h=>`<div class="card pgc">${h}</div>`;
  return `${pgHead(PAGE_N.prefs)}<div class="pgb cols"><div>
    ${sect('Workouts',box(`<div class="setl"><span>Units</span><div class="seg sm" role="group" aria-label="Units"><button data-act="unit" data-v="lb" aria-pressed="${S.unit==='lb'}">lb</button><button data-act="unit" data-v="kg" aria-pressed="${S.unit==='kg'}">kg</button></div></div>
      <div class="setl"><span>Rest between sets<small>Big lifts about ${restSec({m:{quads:1,glutes:1},type:'reps'})} sec, smaller exercises about ${restSec({m:{biceps:1},type:'reps'})}</small></span><span class="stepper"><button data-act="rest" data-d="-15" aria-label="Less rest">${PM(-1)}</button><output>${restLab()}</output><button data-act="rest" data-d="15" aria-label="More rest">${PM(1)}</button></span></div>
      <label class="tgl"><input type="checkbox" data-act="sound"${S.sound?' checked':''}><span><b>Sounds</b><small>Countdowns, rest and side changes</small></span></label>`))}</div>
  <div>
    ${sect(teenOn()? 'Equipment ideas': 'Calorie estimates and equipment ideas',box(`${teenOn()? '': `<label class="tgl"><input type="checkbox" data-act="calest"${S.prof.showCalorieEstimates!==0?' checked':''}><span><b>Calorie estimates</b><small>From your weight and working time</small></span></label>`}
      <label class="tgl"><input type="checkbox" data-act="geartips"${S.prof.showGearTips!==0?' checked':''}><span><b>Equipment ideas</b><small>One at a time, only when it would really help</small></span></label>`))}
    ${sect('Setup',rowsCard(chevRow('data-act="resetup"','Run setup again','Your logged workouts stay')))}</div></div>`; }
function viewData(){ const n=Object.keys(S.progress).filter(d=>logCount(S.progress[d])).length;
  return `${pgHead(PAGE_N.data)}<div class="pgb one">
    ${sect('On this device',`<div class="card pgc"><p class="pgn"><b>${n}</b><span>${n===1?'logged workout':'logged workouts'}</span></p><p class="note">${SAVEBAD? "This phone isn't letting Spotter save. Download a backup below so nothing is lost.": 'Saved on this device.'}</p><p class="note sm">Spotter has no server and no account. Save a backup file before you clear your browser or move to a new phone.</p></div>`)}
    ${sect('Backups',rowsCard(chevRow('data-act="bkdown"','Download a backup','Everything, in one file you keep'),chevRow('data-act="bkopen"','Restore a backup','From a file, or pasted text')))}</div>`; }
function viewAbout(){ const box=h=>`<div class="card pgc aboutb">${h}</div>`;
  return `${pgHead(PAGE_N.about)}<div class="pgb one"><div class="abrand">${brandMark(88)}<b>Spotter</b></div>
    ${sect('General wellness, not medical advice',box(`<p>Spotter gives general fitness coaching and food estimates based on published exercise science. It isn't medical advice, diagnosis or physical therapy.</p>
      <p>${esc(PAIN_RULE)}</p>
      <p>If you're pregnant, recovering after birth, managing bone loss or have a medical condition, check with your doctor, midwife or physical therapist before changing how you train.</p>`))}
    ${sect('Stays on this device',box(`<p>Everything you log stays in your browser, on this device. There's no server, no account and no tracking, and it works offline once it's loaded.</p>`))}</div>`; }
/* Fitness Profile: your body, your figure, where you're starting and how you recover. Nothing here has a second home */
function viewProfile(){ const p=S.prof, b=S.body, fig=BUILD.f?'f':'m', zone=(h,sub,keys)=>sect(h,`<div class="card rows">${keys.map(pqRow).join('')}</div>`,sub);
  return `${pgHead(PAGE_N.profile)}
  <div class="pgb cols"><div>
    <section class="sct">${sch('About you')}<div class="card rows"><div class="buildc pfields">
        <label class="zrow pf"><b>First name</b><input id="bname" maxlength="20" autocomplete="given-name" value="${esc(p.name||'')}" placeholder="Optional"></label>
        <label class="zrow pf"><b>Height</b>${S.unit==='kg'? `<span class="two"><input id="bcm" type="number" inputmode="numeric" value="${Math.round(b.hIn*2.54)}">cm</span>`:
          `<span class="two"><select id="bft" aria-label="Feet">${[4,5,6,7].map(n=>`<option${n===Math.floor(b.hIn/12)?' selected':''}>${n}</option>`).join('')}</select>ft<select id="bin" aria-label="Inches">${[...Array(12).keys()].map(n=>`<option${n===b.hIn%12?' selected':''}>${n}</option>`).join('')}</select>in</span>`}</label>
        <label class="zrow pf"><b>Weight</b><span class="two"><input id="blb" type="number" inputmode="decimal" value="${fmt(toU(b.lb))}">${unit()}</span></label>
        <label class="zrow pf"><b>Sex</b><select id="bsex"><option value="">Rather not say</option><option value="m"${p.sex==='m'?' selected':''}>Male</option><option value="f"${p.sex==='f'?' selected':''}>Female</option><option value="x"${p.sex==='x'?' selected':''}>Another</option></select></label>
        <label class="zrow pf"><b>Age</b><input id="bage" type="number" inputmode="numeric" value="${p.age||''}" placeholder="Optional"></label></div>
      <div class="setl"><span>3D figure<small>Here and in every exercise</small></span><div class="seg sm" role="group" aria-label="3D figure">${[['m','Male'],['f','Female']].map(([k,n])=>`<button data-act="figset" data-v="${k}" aria-pressed="${fig===k}">${n}</button>`).join('')}</div></div></div></section>
    ${sect('Your build',buildCard(),'Change anything and the figure follows')}</div>
  <div>
    ${zone('Fitness Baseline','Picks your version of each exercise',['exp','push','pull','jog'])}
    ${zone('Mobility Check','Picks exercises you can get into today',['hinge','squat','ovh','tight'])}
    ${zone('Recovery','Sets how much training you can bounce back from',['sleep','stress','eat','pro'])}
    ${AUTO()? '': coachWhyCard()}</div></div>`; }
