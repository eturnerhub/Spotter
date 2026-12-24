/* ---------- the Menu, and everything it opens ----------
   One home for each setting. Three rows open pages (Equipment, Fitness Profile, Appearance & Unlocks), three open sheets
   (Plan & Focus, Safety & Modes, App Settings). A page opened from here lights up Menu at the bottom, not a tab, and its
   back button says where it goes: Menu, or the tab you came from. */
const MENU_PAGES=['loadouts','profile','looks'], FROM_N={today:'Home',plan:'Train',exercises:'Exercises',progress:'Health',builder:'Train'};
// open one of those pages, remembering where from (menu: 1 if it was the Menu)
function openPage(v,menu){ if(!MENU_PAGES.includes(ui.view)) ui.loFrom=ui.view; ui.backMenu=menu?1:0; if(v==='loadouts'){ ui.loSel=ui.loSel&&S.gear.sets[ui.loSel]&&ui.view==='loadouts'? ui.loSel: gearOf(ui.date).id; ui.loDb=false; } go(v); }
function menuBack(){ const m=ui.backMenu; go(VIEWS[ui.loFrom]&&!MENU_PAGES.includes(ui.loFrom)? ui.loFrom: 'today'); if(m) openDrawer(); }
const menuHead=(t,sub)=>`<header class="phd lohd"><button class="backb" data-act="menuback">${ico('back')}<span>${ui.backMenu? 'Menu': FROM_N[ui.loFrom]||'Home'}</span></button><h1>${esc(t)}</h1>${sub?`<p class="meta">${sub}</p>`:''}</header>`;
const chevRow=(attrs,h,s)=>`<button class="zrow prow" ${attrs}><span class="zi"><b>${esc(h)}</b><small>${esc(s)}</small></span><i class="chev" aria-hidden="true">›</i></button>`;
function drawerHTML(){ const g=gearOf(todayISO()), M=appView().menu, L=look(), lim=(S.prof.limits||[]).length;
  const row=(r,ic,title,sub)=>`<button class="drow" data-act="drgo" data-r="${r}">${ico(ic)}<span><b>${esc(title)}</b><small>${esc(sub)}</small></span><i class="chev" aria-hidden="true">›</i></button>`;
  return `<div class="drpan" role="dialog" aria-modal="true" aria-label="Menu">
    <div class="drhd"><h2>Menu</h2><button class="iconb sm" data-act="drawer-close" aria-label="Close menu">${ico('x')}</button></div>
    <div class="drbody"><nav class="drlist" aria-label="Menu">
      ${M.training? row('gear','home','Equipment & Loadouts',`${g.name}, ${plural(Object.keys(S.gear.sets).length,'place')}`): ''}
      ${row('plan','spark','Plan & Focus',M.training? `${APPFOCI[appView().focus]}, ${plural(trainDows().length,'day')} a week`: APPFOCI[appView().focus])}
      ${row('fit','body','Fitness Profile',`${hTxt(S.body.hIn)}, ${fmt(toU(S.body.lb))} ${unit()}`)}
      ${row('safety','heart','Safety & Modes',[lim? plural(lim,'joint')+' to look after': '',inclusiveLine()!=='Standard'? inclusiveLine(): '',lifeLine()!=='Off'? lifeLine(): ''].filter(Boolean).join(', ')||'Nothing to look after')}
      ${row('looks','flame','Appearance & Unlocks',`${LOOKS.theme[L.theme]}, ${Object.keys(S.appearance.earned).length} of ${Object.keys(LOOK_NEEDS).length} open`)}
      ${row('prefs','gear','App Settings',`${S.unit==='kg'?'Kilograms':'Pounds'}, rest, sounds, backups`)}
    </nav></div></div>`; }
function openDrawer(){ const el=$('#drawer'); if(!el) return; ui.drawer=true; el.innerHTML=drawerHTML(); el.hidden=false; document.body.style.overflow='hidden'; const b=$('.menub'); if(b) b.setAttribute('aria-expanded','true'); const c=$('[data-act=drawer-close]',el); c&&c.focus({preventScroll:true}); }
function closeDrawer(){ const el=$('#drawer'); ui.drawer=false; if(!el||el.hidden) return; el.hidden=true; el.innerHTML=''; if($('#sheet').hidden) document.body.style.overflow=''; const b=$('.menub'); if(b) b.setAttribute('aria-expanded','false'); }
function openDrawerRoute(r){ const inMenu=ui.drawer; closeDrawer();
  const F={gear:()=>openPage('loadouts',inMenu), fit:()=>openPage('profile',inMenu), body:()=>openPage('profile',inMenu), looks:()=>openPage('looks',inMenu), plan:openPlanSheet, sched:openSchedSheet, focus:openTrain, safety:openSafetySheet, prefs:openAppSettings, data:openDataSheet, about:openAboutSheet}[r]; if(F) F(); }
// what Spotter is for, who builds the plan, and the way into the things that shape it
function openPlanSheet(){ const M=appView().menu, dows=trainDows();
  openSheet(`<div class="shh"><h2>Plan &amp; Focus</h2><button class="btn ghost sm" data-act="close">Done</button></div>
    <p class="lbl">What you use Spotter for</p><div class="bigopts afoc" role="group" aria-label="What you use Spotter for">${Object.entries(APPFOCI).map(([k,n])=>`<button class="bopt${appView().focus===k?' on':''}" data-act="appfocus" data-v="${k}" aria-pressed="${appView().focus===k}"><b>${n}</b><small>${APPFOCUS_S[k]}</small></button>`).join('')}</div>
    ${M.training? `<p class="lbl">Who builds the plan</p><div class="seg sm wrap" role="group" aria-label="Who builds the plan"><button data-act="mode" data-v="auto" aria-pressed="${AUTO()}">Spotter</button><button data-act="mode" data-v="custom" aria-pressed="${!AUTO()}">I do</button></div>
    <p class="note sm">${AUTO()?'Spotter builds each workout from your recovery, your logs and the time you have.':'You make the workouts and place them on days, on Train.'}</p>
    <div class="zrows">${AUTO()? chevRow('data-act="editplan"','Days, minutes and split',`${plural(dows.length,'day')}, ${S.prof.mins||30} min, ${(SPLITN[S.prof.split]||SPLITN.auto).toLowerCase()}`): ''}
      ${chevRow('data-act="trainopen"','What you train for',trainLine())}
      ${chevRow('data-act="pq" data-q="focus"','Areas to bring up',pqVal('focus'))}
      ${chevRow('data-act="kindopen"','Coaching style',KINDS[kindOf()].n)}
      ${chevRow('data-act="lifeopen"','Your daily life',`${lifeOf()} of 10: ${lifeBand(lifeOf()).n}`)}</div>`: '<p class="note">Your workouts and equipment are kept. Pick another one any time to bring them back.</p>'}`,openPlanSheet); }
const APPFOCUS_S={both:'Workouts and food, side by side', workout:'No food anywhere, just weigh-ins', diet:'Calories, macros and weight', lifting_light_fuel:'Workouts, plus calories and protein on one line'};
// the one place for days, minutes, split and the parts around the lifting. A draft until it closes (edit.js)
function openSchedSheet(){ editStart(); const dows=trainDows(), sp=S.prof.split in SPLITN? S.prof.split: 'auto', seq=autoSeq(dows.length), cd=S.prof.cardio||'auto', st= S.prof.stretch===0? 'off': {'-1':'less','0':'auto','1':'more'}[String((S.pref||{}).str||0)];
  const seg=(act,cur,o,lab)=>`<div class="seg sm wrap n4" role="group" aria-label="${lab}">${Object.entries(o).map(([k,n])=>`<button data-act="${act}" data-v="${k}" aria-pressed="${cur===k}">${n}</button>`).join('')}</div>`;
  openSheet(`<div class="shh"><h2>Edit plan</h2></div>
    <p class="lbl">Training days</p>
    <div class="dowpick sm" role="group" aria-label="Training days">${DOW.map((n,i)=>`<button data-act="adow" data-v="${i}" aria-pressed="${dows.includes(i)}">${n.slice(0,2)}</button>`).join('')}</div>
    <p class="lbl">Minutes per workout</p>${minsSlider('amins',S.prof.mins||30)}
    <p class="lbl">How to split the week</p>
    <div class="chips sm" role="group" aria-label="Split">${Object.entries(SPLITN).map(([k,n])=>`<button class="chip" data-act="asplit" data-v="${k}" aria-pressed="${sp===k}">${n}</button>`).join('')}</div>
    <p class="splt">${dows.map((x,i)=>`<span><b>${DOW[x]}</b>${esc(ATYPES[seq[i]].n)}</span>`).join('')}</p>
    <p class="lbl">Cardio</p>${seg('cardset',cd,{off:'Off',less:'Less',auto:'Normal',more:'More'},'Cardio')}${(cd==='off'||cd==='less')&&cardioWhy().fatJob? `<p class="note sm mwarn">${ico('heart')}<span>With fat to lose, less cardio means slower fat loss. Lifting still counts, and easy walks on rest days help.</span></p>`: ''}
    <p class="lbl">Stretching</p>${seg('strset',st,{off:'Off',less:'Light',auto:'Normal',more:'More'},'Stretching')}
    <label class="tgl"><input type="checkbox" data-act="l4"${S.light.every4?' checked':''}><span><b>Every 4th week lighter</b><small>3 building weeks, then an easier one to recover</small></span></label>
    ${impactBar()}`,openSchedSheet); }
function openSafetySheet(){ editStart(); const p=S.prof, age=+p.age||0, teenAuto=age>=13&&age<=17, tOn=teenOn(p), sOn=seniorOn(p), ad=adaptOf(p), side=p.adaptSide==='l'?'l':'r';
  openSheet(`<div class="shh"><h2>Safety &amp; Modes</h2></div>
    <p class="note">Tell Spotter what to look after. Safe swaps happen on their own.</p>
    <div class="zrows">${pqRow('limits')}${chevRow('data-act="stageopen"','Women\'s health and life stage',lifeLine())}</div>
    <p class="lbl">Age</p>
    <label class="tgl"><input type="checkbox" data-act="teenmode"${tOn?' checked':''}${teenAuto?' disabled':''}><span><b>Teen Mode (ages 13 to 17)</b><small>${teenAuto?'On for your age. ':''}Technique first, 8 to 15 reps, and food for growing. No weight-loss targets.</small></span></label>
    <label class="tgl"><input type="checkbox" data-act="seniormode"${sOn?' checked':''}><span><b>Senior Mode (60 and up, or your choice)</b><small>Slower tempo, longer warm-ups and a little balance work. Your experience still counts.</small></span></label>
    <p class="lbl">Adaptive training</p>
    <div class="chips sm" role="group" aria-label="Adaptive mode">${Object.entries(ADAPT_N).map(([k,n])=>`<button class="chip" data-act="adaptset" data-v="${k}" aria-pressed="${ad===k}">${esc(n)}</button>`).join('')}</div>
    ${ad==='seated'?'<p class="note sm">Upper body and core from a seat. Weekly targets follow, so your legs never show as behind.</p>':''}
    ${ad==='one_arm'||ad==='one_leg'?`<div class="setl"><span>Training side<small>One-sided moves log as a single side</small></span><div class="seg sm" role="group" aria-label="Training side"><button data-act="adaptside" data-v="l" aria-pressed="${side==='l'}">Left</button><button data-act="adaptside" data-v="r" aria-pressed="${side==='r'}">Right</button></div></div>`:''}
    <label class="tgl"><input type="checkbox" data-act="impactov"${p.impactOv?' checked':''}><span><b>Allow jumps and higher-impact cardio</b><small>Instead of the joint-friendly default. Knee, back and bone limits still apply.</small></span></label>
    ${impactBar()}`,openSafetySheet); }
function openAppSettings(){
  openSheet(`<div class="shh"><h2>App Settings</h2><button class="btn ghost sm" data-act="close">Done</button></div>
    <div class="setl"><span>Units</span><div class="seg sm" role="group" aria-label="Units"><button data-act="unit" data-v="lb" aria-pressed="${S.unit==='lb'}">lb</button><button data-act="unit" data-v="kg" aria-pressed="${S.unit==='kg'}">kg</button></div></div>
    <div class="setl"><span>Rest between sets<small>Big lifts about ${restSec({m:{quads:1,glutes:1},type:'reps'})} sec, smaller moves about ${restSec({m:{biceps:1},type:'reps'})}</small></span><span class="stepper"><button data-act="rest" data-d="-15" aria-label="Less rest">${PM(-1)}</button><output>${restLab()}</output><button data-act="rest" data-d="15" aria-label="More rest">${PM(1)}</button></span></div>
    <label class="tgl"><input type="checkbox" data-act="sound"${S.sound?' checked':''}><span><b>Sounds</b><small>Countdowns, rest, side changes and moving between moves</small></span></label>
    ${teenOn()? '': `<label class="tgl"><input type="checkbox" data-act="calest"${S.prof.showCalorieEstimates!==0?' checked':''}><span><b>Calorie estimates</b><small>From your weight and the time you spend working, rests left out</small></span></label>`}
    <label class="tgl"><input type="checkbox" data-act="geartips"${S.prof.showGearTips!==0?' checked':''}><span><b>Gear ideas</b><small>One at a time on the Equipment page, when something would really help</small></span></label>
    <div class="zrows">${chevRow('data-act="drgo" data-r="data"','Backups','Save everything to a file, or bring it back')}${chevRow('data-act="drgo" data-r="about"','About and wellness','Works offline. General wellness, not medical advice')}</div>
    <div class="lrow"><button class="btn ghost" data-act="resetup">Run setup again</button></div>`,openAppSettings); }
function openDataSheet(){ const n=Object.keys(S.progress).filter(d=>logCount(S.progress[d])).length;
  openSheet(`<div class="shh"><h2>Backups</h2><button class="btn ghost sm" data-act="close">Done</button></div>
    <p class="note">${esc(syncMsg)} You have ${plural(n,'logged workout')} on this device.</p>
    <p class="note sm">Spotter has no server and no account. Save a backup file before you clear your browser or move to a new phone.</p>
    <div class="lrow"><button class="btn mint" data-act="bkdown">Download a backup</button><button class="btn ghost" data-act="bkopen">Restore a backup</button></div>`); }
function openAboutSheet(){
  openSheet(`<div class="shh"><h2>About and wellness</h2><button class="btn ghost sm" data-act="close">Close</button></div>
    <div class="aboutb">
      <h4>Stays on this device</h4>
      <p>Everything you log stays in your browser, on this device. There's no server, no account and no tracking, and it works offline once it's loaded.</p>
      <h4>General wellness, not medical advice</h4>
      <p>Spotter gives general fitness coaching and food estimates based on published exercise science. It isn't medical advice, diagnosis or physical therapy.</p>
      <p>${esc(PAIN_RULE)}</p>
      <p>If you're pregnant, recovering after birth, managing bone loss or have a medical condition, check with your doctor, midwife or physical therapist before changing how you train.</p>
    </div>`); }
/* Fitness Profile: your body, your figure, where you're starting and how you recover. Nothing here has a second home */
function viewProfile(){ const p=S.prof, b=S.body, fig=BUILD.f?'f':'m', zone=(ic,h,sub,keys)=>`<section class="card zone">${ttl(ic,h,'ac',sub)}<div class="zrows">${keys.map(pqRow).join('')}</div></section>`;
  return `${menuHead('Fitness Profile','Every answer here changes your plan. It all stays on this device.')}
  <div class="cols"><div>
    <section class="card zone">${ttl('user','About you','ac','For your food targets, your figures and how weights start')}
      <div class="zrows buildc pfields">
        <label class="zrow pf"><b>First name</b><input id="bname" maxlength="20" autocomplete="given-name" value="${esc(p.name||'')}" placeholder="So the coach can greet you"></label>
        <label class="zrow pf"><b>Height</b>${S.unit==='kg'? `<span class="two"><input id="bcm" type="number" inputmode="numeric" min="137" max="229" value="${Math.round(b.hIn*2.54)}">cm</span>`:
          `<span class="two"><select id="bft" aria-label="Feet">${[4,5,6,7].map(n=>`<option${n===Math.floor(b.hIn/12)?' selected':''}>${n}</option>`).join('')}</select>ft<select id="bin" aria-label="Inches">${[...Array(12).keys()].map(n=>`<option${n===b.hIn%12?' selected':''}>${n}</option>`).join('')}</select>in</span>`}</label>
        <label class="zrow pf"><b>Weight</b><span class="two"><input id="blb" type="number" inputmode="decimal" value="${fmt(toU(b.lb))}">${unit()}</span></label>
        <label class="zrow pf"><b>Sex</b><select id="bsex"><option value="">Rather not say</option><option value="m"${p.sex==='m'?' selected':''}>Male</option><option value="f"${p.sex==='f'?' selected':''}>Female</option><option value="x"${p.sex==='x'?' selected':''}>Another</option></select></label>
        <label class="zrow pf"><b>Age</b><input id="bage" type="number" inputmode="numeric" min="13" max="100" value="${p.age||''}" placeholder="Optional"></label></div>
      <div class="setl"><span>3D figure<small>Here and in every exercise</small></span><div class="seg sm" role="group" aria-label="3D figure">${[['m','Male'],['f','Female']].map(([k,n])=>`<button data-act="figset" data-v="${k}" aria-pressed="${fig===k}">${n}</button>`).join('')}</div></div></section>
    ${buildCard()}</div>
  <div>
    ${zone('up','Where you\'re starting','Picks which version of each move you get, and where the reps start',['exp','push','pull','jog'])}
    ${zone('body','How you move','Picks moves your body can get into today, and works on the rest',['hinge','squat','ovh','tight'])}
    ${zone('moon','Recovery','How much training your body can bounce back from',['sleep','stress','eat','pro'])}
    ${AUTO()? '': coachWhyCard()}</div></div>`; }
