/* ---------- Body: what your training is doing inside you, what's ahead, and what to eat for it ----------
   Everything here is built from your profile, your plan and what you've logged. Facts are kept short and sourced. */

// how far along you are
function trainCtx(){ const L=allLogs(), today=todayISO(), first=L.length? L[0].d: null, last=L.length? L[L.length-1].d: null;
  const weeks=first? Math.max(0,daysBetween(first,today)/7): 0, recent=L.filter(x=>daysBetween(x.d,today)<=28).length;
  const tr=liftTrends(), ups=tr.filter(t=>t.up>.005), strength=tr.length? tr.reduce((a,t)=>a+t.up,0)/tr.length: null;
  return {L, n:L.length, first, last, gap: last? daysBetween(last,today): null, weeks, recent, mins:L.reduce((a,x)=>a+(x.mins||0),0), tr, ups, strength, ad:adherence(28)}; }

/* ----- your build: the controls in Profile that make the figure look like you ----- */
const FAT_W=F=> F<.17? 'Very lean': F<.375? 'Lean': F<.67? 'Average': F<.96? 'Softer': F<1.25? 'Heavier': 'Very heavy';
const MUS_W=m=> m<.08? 'Light': m<.3? 'Below average': m<.55? 'About average': m<.8? 'Above average': m<1.02? 'Very muscular': 'Exceptional';
// body fat that would put this weight at a given spot on the muscle scale
function bfForM(b,p,m){ const sx=sexOf(p), [f0,f1]=FFMI_R[sx], h=b.hIn*.0254, ff=f0+m*(f1-f0), lean=(ff-6.1*(HREF[sx]-h))*h*h*2.2046; return (1-lean/b.lb)*100; }
// five bodies at your height and weight, from lean and muscular to soft: the picture you pick sets your body fat
function picChoices(b,p){ const sx=sexOf(p), lo=Math.max(BF_MIN[sx]+2,Math.min(30,bfForM(b,p,1.1))), hi=Math.min(50,Math.max(lo+12,bfForM(b,p,-.1)));
  const span=Math.min(hi-lo,sx==='f'?26:24), mid=Math.max(lo+span/2,Math.min(hi-span/2,bodyFat(b,p))), a=Math.max(lo,mid-span/2);
  return [0,1,2,3,4].map(i=>Math.round(a+span*i/4)); }
const fatPic=(b,p,bf,on,act)=>{ const B=bodyModel(b,p,{bf}); B.key=bodyKey(B);
  return `<button class="bpic${on?' on':''}" data-act="${act}" data-v="${bf}" aria-pressed="${!!on}"><span class="bpf">${standSVG(B)}</span><b>${esc(FAT_W(B.fat))}</b><small>about ${bf}%</small></button>`; };
/* The build card: the figure stays in view (front and side) with a few numbers, and tabs below it hold one kind of
   change each. Every change redraws just this card, so the body reshapes in place while you watch. In the Muscle tab
   the area you're adjusting is colored on the figure. */
const BTABS=[['fat','Body fat','chart'],['frame','Frame','user'],['where','Where fat sits','body'],['muscle','Muscle','spark']];
const BHEAT={arms:['biceps','triceps','forearms'], sh:['side_delts','front_delts','rear_delts'], chest:['chest'], back:['lats','upper_back','traps'], core:['abs','obliques'], glutes:['glutes'], legs:['quads','hamstrings','adductors'], calves:['calves']};
function buildPrev(){ const b=S.body, p=S.prof, B=calcBuild(b,false), bf=bodyFat(b,p), tab=ui.btab||'fat';
  const hot= tab==='muscle'&&ui.bsel? Object.fromEntries((BHEAT[ui.bsel]||[]).filter(k=>MUSCLES[k]).map(k=>[k,1])): null;
  return `<div class="bprev"><figure>${standSVG(B,hot)}<figcaption>Front</figcaption></figure><figure>${standSVG(B,hot,'side')}<figcaption>Side</figcaption></figure>
      <ul class="bnums"><li><b>about ${Math.round(bf)}%</b><span>body fat</span></li><li><b>${esc(MUS_W(B.m))}</b><span>muscle for height</span></li><li><b>${fmt(toU(b.lb*(1-bf/100)))} ${unit()}</b><span>lean weight</span></li></ul></div>`; }
function buildCard(){ const b=S.body, p=S.prof, m=b.bfm||'pic', bf=bodyFat(b,p), sx=sexOf(p), tab=ui.btab||'fat', ti=BTABS.findIndex(x=>x[0]===tab);
  const seg=(act,cur,map,cls)=>`<div class="seg sm wrap${cls?' '+cls:''}" role="group">${Object.entries(map).map(([k,n])=>`<button data-act="${act}" data-v="${k}" aria-pressed="${cur===k}">${esc(n)}</button>`).join('')}</div>`;
  const chips=(f,cur,list)=>`<div class="seg sm wrap" role="group">${list.map(([k,n])=>`<button data-act="bshape" data-f="${f}" data-v="${k}" aria-pressed="${String(cur)===String(k)}">${esc(n)}</button>`).join('')}</div>`;
  let panel='';
  if(tab==='fat'){ const pics=picChoices(b,p), near=pics.reduce((x,y)=>Math.abs(y-bf)<Math.abs(x-bf)?y:x);
    const tier= (m==='waist'||m==='navy')? 't2': m==='pct'? 't3': 't1';
    const wU= S.unit==='kg'? 'cm': 'in', conv=v=> v? (S.unit==='kg'? Math.round(v*2.54*2)/2: v): '';
    const wVal=conv(b.waistIn), nVal=conv(b.neckIn), hVal=conv(b.hipIn);
    const how={
      t1:'Tier 1 (zero tools): All five figures match your height and weight. Tap the silhouette closest to you.',
      t2:'Tier 2 (tape measure): Measure at belly-button level after a normal breath out—don\'t use your jeans tag.',
      t3:'Tier 3 (pro): Enter a DEXA, caliper, or manual estimate. Note: bathroom smart scales can swing 4–8% with hydration.'}[tier];
    panel=`${seg('bfm',tier==='t1'?'pic':tier==='t2'?(m==='navy'?'navy':'waist'):'pct',{pic:'1. Visual',waist:'2. Waist / Navy',pct:'3. Manual %'})}<p class="psub">${esc(how)}</p>
      ${tier==='t1'?`<div class="bpics">${pics.map(v=>fatPic(b,p,v,(b.bfm==='pic'&&Math.round(b.bf)===v)||(!b.bf&&v===near),'bfpic')).join('')}</div>`:''}
      ${tier==='t2'?`<div class="seg sm" role="group" aria-label="Tape method"><button data-act="bfm" data-v="waist" aria-pressed="${m!=='navy'}">Waist only (RFM)</button><button data-act="bfm" data-v="navy" aria-pressed="${m==='navy'}">Navy method</button></div>
        <div class="bmeas"><label class="bin">Waist (belly button)<span class="unitin"><input id="bwaist" type="number" inputmode="decimal" min="${S.unit==='kg'?50:20}" max="${S.unit==='kg'?178:70}" step=".5" value="${wVal}" placeholder="${S.unit==='kg'?'86':'34'}"><i>${wU}</i></span></label>
        ${m==='navy'?`<label class="bin">Neck<span class="unitin"><input id="bneck" type="number" inputmode="decimal" min="${S.unit==='kg'?23:9}" max="${S.unit==='kg'?76:30}" step=".25" value="${nVal}" placeholder="${S.unit==='kg'?'38':'15'}"><i>${wU}</i></span></label>
        ${sx!=='m'?`<label class="bin">Hips (widest point)<span class="unitin"><input id="bhip" type="number" inputmode="decimal" min="${S.unit==='kg'?60:24}" max="${S.unit==='kg'?190:75}" step=".5" value="${hVal}" placeholder="${S.unit==='kg'?'99':'39'}"><i>${wU}</i></span></label>`:''}`:''}</div>`:''}
      ${tier==='t3'?`<label class="bin">Body fat %<span class="unitin"><input id="bfpct" type="number" inputmode="decimal" min="3" max="60" step=".5" value="${b.bf||Math.round(bf)}"><i>%</i></span></label>`:''}
      <p class="note">Lean weight is everything that isn't fat: muscle, bone, organs and water. Compared with your height, it shows how much muscle you carry.</p>`; }
  else if(tab==='frame') panel=`<p class="psub">Your bone structure: how wide you're built at the shoulders and hips. It doesn't change with training.</p>
      <div class="frow"><span>Shoulders</span>${chips('shF',b.shF||0,[[-1,'Narrow'],[0,'Average'],[1,'Broad']])}</div>
      <div class="frow"><span>Hips</span>${chips('hpF',b.hpF||0,[[-1,'Narrow'],[0,'Average'],[1,'Wide']])}</div>`;
  else if(tab==='where') panel=`<p class="psub">Where fat shows up first on you, and leaves last. Most men carry it at the stomach and most women at the hips and thighs, but plenty of people don't.</p>
      ${chips('dist',b.dist||(figOf(b,p)==='f'?'hips':figOf(b,p)==='m'?'belly':'even'),[['belly','Stomach'],['even','All over'],['hips','Hips and thighs']])}`;
  else { const tune=b.tune||{}, tw=v=> v<=-2? 'Much smaller': v===-1? 'A bit smaller': v===0? 'Even with the rest': v===1? 'A bit bigger': 'Much bigger';
    panel=`<p class="psub">Your overall muscle comes from your body fat and weight. If an area is bigger or smaller than the rest of you, adjust it here. The area you pick lights up on the figure.</p>
      <ul class="tunes">${Object.keys(BREGS).map(r=>`<li class="${ui.bsel===r?'on':''}"><button class="tname" data-act="bsel" data-r="${r}" aria-pressed="${ui.bsel===r}">${esc(BREG_N[r])}</button><span class="stepper"><button data-act="btune" data-r="${r}" data-d="-1" aria-label="${esc(BREG_N[r])} smaller"${(tune[r]||0)<=-2?' disabled':''}>${PM(-1)}</button><output>${tw(tune[r]||0)}</output><button data-act="btune" data-r="${r}" data-d="1" aria-label="${esc(BREG_N[r])} bigger"${(tune[r]||0)>=2?' disabled':''}>${PM(1)}</button></span></li>`).join('')}</ul>
      ${Object.values(tune).some(v=>v)?'<button class="btn ghost sm" data-act="btreset">Set every area back to even</button>':''}`; }
  const next=BTABS[ti+1];
  return `<section class="card bbuild zfig">${bodyTop('build')}
    <div class="bbody">${buildPrev()}
      <div class="bctl"><div class="btabs" role="tablist" aria-label="Parts of your build">${BTABS.map(([k,n,ic])=>`<button role="tab" data-act="btab" data-v="${k}" aria-selected="${k===tab}">${ico(ic)}<span>${esc(n)}</span></button>`).join('')}</div>
        <div class="bpanel" role="tabpanel">${panel}
          ${next?`<button class="bnext" data-act="btab" data-v="${next[0]}">Next: ${esc(next[1])}<i class="chev" aria-hidden="true">›</i></button>`:'<p class="note bdone">That\'s everything. Every figure in the app now uses this build.</p>'}</div></div></div>
  </section>`; }
// redraw only the build card (or just its figures while typing), and paint the figures straight away so nothing blinks
function refreshBuild(prevOnly){ const el= prevOnly? $('.bbuild .bprev'): $('.bbuild'); if(!el){ render(); return; }
  el.outerHTML= prevOnly? buildPrev(): buildCard();
  for(const cv of $$('.bbuild .bprev canvas.figc')){ cv.dataset.q=1; paintOne(cv); }
  for(const b of $$('.bbuild .bnums b')) b.classList.add('chg'); }

/* ----- 1. where your body is: stages of the first months of training ----- */
const STAGES=[
  {id:'day1', at:0, h:'Day one', t:'Your first workouts mostly teach your brain the movements. Expect some soreness a day or two after. It fades quickly: after one or two sessions your muscles adapt and the same workout leaves you far less sore.'},
  {id:'learn', at:0, h:'Learning the moves', t:'Right now your brain is getting better at each exercise: smoother reps, better balance, the right muscles firing at the right time. Soreness peaks 1 to 3 days after a workout and gets milder every week.'},
  {id:'neural', at:2, h:'Strength jumps first', t:'Most of the strength you gain in these weeks comes from your nervous system: your brain is learning to switch on more of each muscle at once. That\'s why the weights climb fast before anything looks different.'},
  {id:'grow', at:6, h:'Muscle starts to grow', t:'Around now, muscle growth starts to show up on measurements. Each workout switches on muscle building for a day or two afterward, and those small gains are starting to add up. Clothes may fit a little differently through the shoulders and legs.'},
  {id:'visible', at:12, h:'Changes you can see', t:'Three months in, the changes are usually visible. A newer lifter training steadily and eating enough protein can add roughly 0.5 to 2 lb of muscle a month, and strength keeps climbing week to week.'},
  {id:'base', at:26, h:'Building on a base', t:'Progress is slower now than in the first months, which is normal. Small, steady increases in weight or reps, plus a fresh mix of exercises every so often, keep it moving.'}];
const STAGE_MARKS=[[0,'Start'],[2,'Week 2'],[6,'Week 6'],[12,'Month 3'],[26,'Month 6']], STAGE_AT=[0,22,45,71,100];
// where a week count sits on the timeline (early weeks get more room)
const stagePos=w=>{ const M=STAGE_MARKS.map(x=>x[0]); if(w>=26) return 100; let i=0; while(w>M[i+1]) i++; return STAGE_AT[i]+(w-M[i])/(M[i+1]-M[i])*(STAGE_AT[i+1]-STAGE_AT[i]); };
function stageOf(c){ if(!c.n) return STAGES[0]; let s=STAGES[1]; for(const x of STAGES.slice(2)) if(c.weeks>=x.at) s=x; return s; }
/* ----- where your body is headed: month by month, from your plan, how much of it you do, and how you're eating -----
   Muscle: a newer lifter can add roughly 1 to 2 lb of muscle a month (about half that for women), less the more
   muscle they already have, more when eating a little above maintenance and less in a calorie deficit. It goes to the
   areas your plan trains most. Fat: eating less takes off about 0.5% of body weight a week (until you're lean), eating
   more adds about 0.25%, and any muscle gained at a steady weight comes out of fat. Short sleep and little protein slow
   the muscle side. These are averages; real bodies vary a lot. */
const REG_W={legs:2,back:1.5,glutes:1.2,chest:1,sh:.8,arms:.8,calves:.4,core:.4};
function planStim(){ const vol={};
  // Spotter's plan: the weekly sets it aims each muscle at; your own workouts: the weeks you rotate through
  if(AUTO()){ const T=autoTargets(wkStart(todayISO())); for(const m of activeMain()) vol[m]=T[m]||0; }
  else { const T= S.rot.seq.length? S.rot.seq.map(id=>S.weeks[id]).filter(Boolean): [tplFor(wkStart(todayISO()))]; for(const t of T){ const v=tplVol(t); for(const k in v) vol[k]=(vol[k]||0)+v[k]/T.length; } }
  const st={}, seated=seatedOn(); for(const r in BREGS){ const sets=BREGS[r].reduce((a,k)=>a+(vol[k]||0),0)/BREGS[r].length; st[r]=Math.min(1.15,sets/10)**.6; }
  const actRegs=Object.keys(st).filter(r=>!seated||!['legs','glutes','calves'].includes(r));
  const avg=actRegs.reduce((a,r)=>a+st[r]*REG_W[r],0)/Math.max(1,actRegs.reduce((a,r)=>a+REG_W[r],0));
  return {st,avg,vol}; }
function projectBody(months){ const b=S.body, p=S.prof, sx=sexOf(p), ad=adherence(28), k= ad&&ad.trained? Math.max(.3,Math.min(1,ad.overall)): .8;
  const {st,avg}=planStim(), h=b.hIn*.0254, [f0,f1]=FFMI_R[sx], perM=(f1-f0)*h*h*2.2046;   // lb of lean mass per step of the muscle scale
  // typical, not best case: most people don't train and eat perfectly every week
  const R0={m:1.5,f:.75,x:1.1}[sx]*.8, ex={new:1,back:1.15,reg:.45}[p.exp]||1;
  let lb=b.lb, bf=bodyFat(b,p); const out=[{n:0,lb,bf,lean:0,fat:0,gain:{}}], gain={}; for(const r in BREGS) gain[r]=0;
  const wantLose=eatLess(p), wantGain=p.eat==='more'&&!pregOn(p), lean={m:11,f:20,x:15}[sx], pro={most:1,some:.88,rarely:.72}[p.pro]||.88, slp={lo:.85,mid:.94}[p.sleep]||1;
  let leanT=0, fatT=0;
  for(let n=1;n<=months;n++){ const B=bodyModel(b,p,{lb,bf}), m=B.m;
    // eating less keeps taking weight off until you're lean, then it levels out; eating more adds a little each month
    let dW=0; if(wantLose&&bf>lean) dW=-Math.min(lb*.005*4.35,(bf-lean)/100*lb)*k;
    else if(wantGain) dW=lb*.0025*4.35*k;
    const cal= dW<-.2? .5: dW>.2? 1: .85, room=Math.max(0,Math.min(1.3,(1.15-m)/.85))**1.5;
    const dLean=R0*ex*(p.exp==='back'&&m>.7? .45/1.15: 1)*room*cal*k*avg*pro*slp;
    let dFat=dW-dLean; const fatLb=lb*bf/100, minFat=(lb+dW)*(BF_MIN[sx]+2)/100; if(fatLb+dFat<minFat) dFat=minFat-fatLb;
    lb=lb+dLean+dFat; bf=(fatLb+dFat)/lb*100; leanT+=dLean; fatT+=dFat;
    const dm=dLean/perM; for(const r in BREGS) gain[r]+=dm*(avg>0? Math.min(2.2,st[r]/avg): 0)-dm;
    out.push({n,lb,bf,lean:leanT,fat:fatT,gain:Object.assign({},gain)}); }
  return out; }
const futureBody=q=>{ const B=bodyModel(S.body,S.prof,{lb:q.lb,bf:q.bf,gain:q.gain}); B.key=bodyKey(B); return B; };

const LIMIT_FACTS={
  shoulder:{h:'Your shoulder',avoid:'overhead presses, dips and other moves that put weight on the shoulder at the very end of its reach',build:'Rows, face pulls and rear-delt work strengthen the upper back and the small muscles around the shoulder blade, which help hold the joint in a good position.'},
  elbow:{h:'Your elbow',avoid:'skull crushers, overhead triceps extensions and dips',build:'Tendons, the tough cords that attach muscle to bone, usually heal better with steady, gentle work than with complete rest. Slow, pain-free reps for the forearms and upper arms are where physical therapists often start.'},
  wrist:{h:'Your wrist',avoid:'push-ups and other moves that bend your wrist back while it holds weight',build:'Holding dumbbells or push-up handles keeps your wrist straight. Grip work like carries and curls builds the forearm muscles that support the joint.'},
  back:{h:'Your lower back',avoid:'Romanian deadlifts, back extensions and other heavy lifts where you bend forward',build:'Exercise is one of the most recommended treatments for long-lasting lower back pain. Learning to brace your core and building stronger glutes spreads out the work that would otherwise land on your back.'},
  knee:{h:'Your knee',avoid:'deep lunges, split squats, step-ups and goblet squats',build:'Stronger quads and glutes take strain off the knee, and exercise is a first-line treatment for knee pain. Going only partway down, as far as feels fine, is a good place to start.'}};
const PAIN_RULE='A little discomfort, up to about 3 out of 10, that settles by the next day is usually fine. Sharp pain, swelling, numbness, or pain that\'s worse the next morning means stop that move and get it checked by a doctor or physical therapist.';

/* ----- 4. coming up ----- */
/* daily targets. What you burn: resting burn (Mifflin-St Jeor) times activity, where activity is your days (1 sitting most
   of the day, up to 1.7 for hard physical work), plus your training days and any sport. Protein from your lean mass (2.0 to
   2.4 g per kg of everything but fat), so a heavier frame isn't asked for protein its fat doesn't use. Floors: never under
   30 calories per kg of lean mass (below that, energy for normal body function runs short), and carbs at least 3 g per kg
   of lean mass for training (fat gives way first, then calories rise to meet it). */
// weekly weigh-in trend & gentle calorie nudge after 2+ weeks of data (NEVER overrides pregnancy, lactation, or Teen Mode)
function weighTrend(){ const W=Array.isArray(S&&S.weighIns)? S.weighIns: []; if(W.length<2) return null;
  const recent=W.slice(-8), first=recent[0], last=recent[recent.length-1], days=daysBetween(first.d,last.d);
  if(days<14) return {days, n:W.length, ready:false, first, last, perWk:0};
  const perWk=(last.lb-first.lb)/(days/7);
  return {days, n:W.length, ready:true, first, last, perWk:Math.round(perWk*100)/100}; }
function weighNudge(p){ p=p||S.prof; if(pregOn(p)||lactOn(p)||teenOn(p)) return 0;
  const tr=weighTrend(); if(!tr||!tr.ready) return 0;
  const lb=tr.last.lb||S.body.lb||170, pctWk=tr.perWk/lb;
  if(eatLess(p)){
    if(pctWk>=-0.0015) return -150;        // stalled or creeping up while trying to lose fat
    if(pctWk<-0.012) return 150; }         // dropping faster than ~1.2%/wk -> ease back slightly
  else if(p.eat==='more'){
    if(pctWk<=0.0005) return 150;          // stalled while trying to gain
    if(pctWk>0.006) return -150; }         // gaining faster than target
  return 0; }
function logWeighIn(lb){ lb=Math.round(lb*10)/10; if(!(lb>=60&&lb<=450)) return false;
  const d=todayISO(), u=snapshot(); S.weighIns=Array.isArray(S.weighIns)? S.weighIns.filter(x=>x.d!==d): [];
  S.weighIns.push({d,lb}); S.weighIns.sort((a,b)=>a.d<b.d?-1:1); S.weighIns=S.weighIns.slice(-104);
  S.body.lb=lb; BUILD=calcBuild(S.body,false); persist(); render();
  toast(`Weigh-in saved: ${fmt(toU(lb))} ${unit()}.`, u); return true; }
function foodTargets(d){ const b=S.body, p=S.prof, kg=b.lb*KG, cm=b.hIn*2.54, age=p.age||0, days=trainDows().length;
  const sexAdj= p.sex==='m'? 5: p.sex==='f'? -161: -78, bmr=10*kg+6.25*cm-5*(age||30)+sexAdj, bf=bodyFat(b,p), ffm=kg*(1-Math.max(5,Math.min(60,bf))/100);
  const sl=sportLoad(p), cred=burnCredOn(p,d), BD=cred? burnDay(d||todayISO()): null, act=Math.max(1.2,Math.min(2.2,1.2+(lifeOf(p)-1)*.055+(cred? 0: .085*days)+(sl==='lots'? .12: sl==='some'? .05: 0))), maint=bmr*act;
  const AF= typeof actFuel==='function'? actFuel(d||todayISO()): {kcal:0,carb:0,waterL:0,waterOz:0};
  const CF= typeof cardioFuel==='function'? cardioFuel(d||todayISO()): {min:0,kcal:0,carb:0,waterL:0,waterOz:0};
  // (matching food to training: the workout's own burn, cardio included, instead of an average)
  const burn=BD? Math.round(BD.net/5)*5: 0, extraKcal=AF.kcal+(cred? burn: CF.kcal), extraWaterL=AF.waterL+CF.waterL;
  // pregnant, lactating, or Teen Mode: safety fueling buffer, never an aggressive deficit
  const T=lifeStage(d||todayISO(),p), preg=!!(T&&T.s==='preg'), lact=lactOn(p), teen=teenOn(p), add=preg? pregKcal(T): 0, lactAdd=lact? 350: 0;
  const lose=eatLess(p), gain=!preg&&!lact&&p.eat==='more', wiNudge=weighNudge(p);
  const baseCal= preg? maint+add+lactAdd: lact? maint+lactAdd: lose? maint*.82: gain? maint+300: maint;
  let cal= Math.max(30*ffm, baseCal + wiNudge) + extraKcal; const r=x=>Math.round(x/10)*10;
  const pro=[Math.round(ffm*2.0/5)*5, Math.round(ffm*2.4/5)*5], pm=(pro[0]+pro[1])/2, cMin=3*ffm;
  let fat=(cal-extraKcal)*.27/9, carb=(cal-pm*4-fat*9)/4;
  if(carb<cMin){ fat=Math.max(.6*kg,(cal-pm*4-cMin*4)/9); carb=(cal-pm*4-fat*9)/4; if(carb<cMin){ carb=cMin; cal=pm*4+fat*9+carb*4; } }
  fat=Math.round(fat); carb=Math.round(carb);
  const water= Math.round(((p.sex==='f'? 2.7: 3.7) + (lact? .7: 0) + extraWaterL)*10)/10, fiber=Math.round(cal/1000*14);
  return {cal:r(cal), maint:r(maint), pro, fat, carb, water, fiber, lose, gain, preg, lact, teen, add, lactAdd, wiNudge, actKcal:AF.kcal, actCarb:AF.carb, actWaterOz:AF.waterOz, cred, burnKcal:burn, cardioKcal:cred? 0: CF.kcal, cardioMin:CF.min, cardioWaterOz:CF.waterOz, rough:!age||!p.sex}; }

/* ----- the page ----- */
// the timeline at the top of the Body page: you now, and you after 1, 3, 6 or 12 months of this plan
const BTL={1:'1 month',3:'3 months',6:'6 months',12:'1 year'};
/* the one place your figure lives: where your plan is taking you, or your build as it is now (and the controls to fit it) */
const bodyTop=m=>`${ttl('body','Your body','legs',m==='build'?'Change anything and the figure follows':'Now, and where your plan takes you')}
  <div class="seg sm bmodes" role="group" aria-label="Show"><button data-act="bmode" data-v="ahead" aria-pressed="${m==='ahead'}">Where you're headed</button><button data-act="bmode" data-v="build" aria-pressed="${m==='build'}">Your build now</button></div>`;
function bodyHero(c){ const ps=S.prof;
  if(teenOn(ps)) return `<section class="card bhero zfig">${bodyTop('ahead')}
    <p class="bproj">Teen Mode (ages 13–17) is active. Growing bodies prioritize fuel, strength, skill, and recovery — Spotter focuses on steady technique and consistency rather than weight-loss body projections.</p>
    <p class="note">Tap "Your build now" above any time if you want to adjust your figure.</p></section>`;
  const N=ui.bodyT||3, view=ui.bodyV||'front', P=projectBody(12), q=P[N], now=calcBuild(S.body,false), fut=futureBody(q), today=todayISO();
  const {st,avg}=planStim(), ad=adherence(28), k= ad&&ad.trained? Math.round(Math.max(.3,Math.min(1,ad.overall))*100): 80, seated=seatedOn(ps);
  const regs=Object.keys(BREGS).filter(r=>r!=='core'&&(!seated||!['legs','glutes','calves'].includes(r)));
  const top=regs.slice().sort((a,b)=>st[b]*REG_W[b]-st[a]*REG_W[a]), mxSt=Math.max(...regs.map(r=>st[r]||0)), even=regs.every(r=>(st[r]||0)>=.95*mxSt);
  const dW=q.lb-S.body.lb, dBF=q.bf-bodyFat(S.body,ps), when=nice(addD(today,Math.round(N*30.4)),{month:'short',year:addD(today,Math.round(N*30.4)).slice(0,4)!==today.slice(0,4)?'numeric':undefined});
  const sgn=(x,d)=> (x>0?'+':x<0?'−':'')+fmt(Math.abs(Math.round(x*(d||1))/(d||1)));
  const where= avg<.15? 'Your plan has little weekly work yet, so not much changes. Add a workout or two in Build and this updates.'
    : even? 'Your plan trains every area about evenly, so the change shows all over.'
    : `It shows most in your ${listJoin(top.slice(0,2).map(r=>BREG_N[r].toLowerCase()))}, the areas your plan trains most.`;
  const wtLine= Math.abs(dW)<.6? `Your weight stays about the same, so the muscle you add replaces some fat.`: dW<0? `You're eating less, so your weight comes down: mostly fat, while lifting holds on to your muscle.`: `You're eating more, so your weight goes up a little; lifting steers more of it into muscle.`;
  return `<section class="card bhero zfig">${bodyTop('ahead')}
    <div class="bthead"><div class="seg sm" role="group" aria-label="How far ahead">${Object.entries(BTL).map(([n,l])=>`<button data-act="bodyt" data-v="${n}" aria-pressed="${+n===N}">${l}</button>`).join('')}</div>
      <div class="seg sm" role="group" aria-label="View">${[['front','Front'],['side','Side']].map(([k2,l])=>`<button data-act="bodyv" data-v="${k2}" aria-pressed="${view===k2}">${l}</button>`).join('')}</div></div>
    <div class="bfig"><figure>${standSVG(now,null,view)}<figcaption><b>Now</b><span>${fmt(toU(S.body.lb))} ${unit()}</span></figcaption></figure>
      <span class="barr">${ico('fwd')}</span>
      <figure>${standSVG(fut,null,view)}<figcaption><b>${esc(when)}</b><span>about ${fmt(toU(Math.round(q.lb*2)/2))} ${unit()}</span></figcaption></figure></div>
    <ul class="bdelta"><li><b>${sgn(q.lean*(S.unit==='kg'?KG:1),10)} ${unit()}</b><span>muscle</span></li><li><b>${sgn(q.fat*(S.unit==='kg'?KG:1),10)} ${unit()}</b><span>fat</span></li><li><b>${Math.round(q.bf)}%</b><span>${dBF<=-.5||dBF>=.5?`body fat, now ${Math.round(q.bf-dBF)}%`:'body fat'}</span></li></ul>
    <p class="bproj">${esc(where)} ${esc(wtLine)}</p>
    <details class="more"><summary>How this is worked out</summary><p class="note">Based on doing about ${k}% of your plan${ad&&ad.trained?', like you have lately':''}, and ${ps.exp==='new'?'being newer to lifting, when muscle comes fastest':ps.exp==='back'?'coming back to lifting, when muscle returns fast':'years of lifting, when muscle comes slower'}. It's a rough picture from your height, weight and build, not a body scan. Real bodies vary, and progress is never a straight line.</p></details>
  </section>`; }
/* your lifts: the best set on each lift at the start and lately, so progress reads as real weights and reps.
   Weighted lifts show the change in estimated strength (weight and reps folded into one number); bodyweight moves show reps. */
function liftRows(){ const H=exHist(), best=hh=>hh.flatMap(x=>x.sets).filter(didSet).reduce((p,q)=>!p||(q.w>0? e1(q)>e1(p): xReps(q)>xReps(p))? q: p, null);
  return Object.keys(H).filter(k=>EX[k]&&EX[k].type==='reps'&&!EX[k].warm&&H[k].length>=2).map(k=>{ const h=H[k], a=best([h[h.length-1]]), b=best(h.slice(0,3)); if(!a||!b) return null;
    const wt=a.w>0&&b.w>0, rel= wt? e1(b)/e1(a)-1: xReps(b)/Math.max(1,xReps(a))-1; return {k,a,b,wt,rel,n:h.length}; }).filter(Boolean)
    .sort((x,y)=>y.rel-x.rel||y.n-x.n).slice(0,6); }
const setTxtS=x=> x.w>0? `${wDisp(x.w)} × ${xReps(x)}`: plural(xReps(x),'rep');
function liftsCard(){ const L=liftRows(); if(!L.length) return '';
  return `<section class="card zone">${ttl('up','Your lifts','push','Your best set on each lift, when you started and lately')}
    <ul class="zlist lifts">${L.map(x=>{ const g= x.wt? Math.round(x.rel*100): xReps(x.b)-xReps(x.a), tx= x.wt? `${g>0?'+':''}${g}%`: `${g>0?'+':''}${plural(g,'rep')}`;
      return `<li><span class="zi"><b>${esc(EX[x.k].name)}</b><small>${esc(setTxtS(x.a))} at the start, ${esc(setTxtS(x.b))} now</small></span><em class="trend ${g>0?'up':g<0?'dn':''}">${g===0?'Same':esc(tx)}</em></li>`; }).join('')}</ul>
    <p class="note">For weighted lifts the percent folds weight and reps into one strength number, so 20 lb × 6 and 15 lb × 12 compare fairly.</p></section>`; }
function healthStageCard(){ const T=lifeStage(todayISO()), p=S.prof, sub=lifeLine();
  const flags=[p.cyc&&!(T&&T.s==='preg')?'Cycle check-ins':'', p.lact?'Lactation (+350 kcal)':'', p.bone?'Bone-caution filter':'', T&&T.s==='post'&&T.clear&&!T.rti?'Return-to-impact check pending':''].filter(Boolean);
  return `<section class="card zone">${ttl('heart',"Women's health & life stage",'push',sub==='Off'?'Optional · cycle, pregnancy, postpartum, lactation & menopause':sub)}
    <p class="note">${T? (T.s==='preg'?'Pregnancy defaults active: safe positions, talk-through cardio, and no heat/cold extremes.': T.s==='post'?(T.gentle?'Gentle postpartum recovery active until cleared.':T.rti?'Postpartum return-to-impact confirmed.':'Postpartum return active; complete symptom-free check to unlock impact.'): (p.bone?'Menopause + Bone-Caution active: progressive strength & balance, loaded spinal flexion/twisting & jolts filtered.':'Menopause progressive strength and balance support active.')): 'All optional and saved only on this device. Adjusts training, impact, and fueling around your stage.'}</p>
    ${flags.length?`<div class="chips sm">${flags.map(f=>`<span class="chip" aria-pressed="true">${esc(f)}</span>`).join('')}</div>`:''}
    <div class="lrow"><button class="btn ghost sm" data-act="stageopen">Manage life stage &amp; toggles</button></div></section>`; }
function healthRecoveryCard(){ const ws=wkStart(todayISO()), st=wkStretch(ws), lv=lifeOf(), b=lifeBand(lv);
  const tight=(S.prof.tight||[]).map(k=>TIGHT[k]?TIGHT[k].n:k), lims=(S.prof.limits||[]).map(k=>LIMITS[k]?LIMITS[k].n:k);
  const posDone=Object.keys(POS).filter(k=>mobOf(null,k)).length;
  return `<section class="card zone">${ttl('leaf','Recovery & mobility','pull','How your body is holding up this week')}
    <ul class="bstats"><li><b>${Math.round(st.tot/60)}</b><span>min stretching</span></li><li><b>${lv}/10</b><span>daily life load</span></li><li><b>${posDone}/3</b><span>move checks</span></li></ul>
    <p class="note sm">${esc(b.n)}: ${esc(b.a)}${tight.length? ` Tight spots: ${esc(listJoin(tight))}.`:''}${lims.length? ` Protecting: ${esc(listJoin(lims))}.`:''}</p>
    <div class="lrow"><button class="btn ghost sm" data-act="lifeopen">Daily life</button><button class="btn ghost sm" data-act="mobopen">Movement checks</button><button class="btn ghost sm" data-act="pq" data-q="tight">Tight spots</button></div></section>`; }
function dietAndWeighCard(ft,show){ show=show||'full'; const dm= show==='light'? 'simple': show==='off'? 'off': S.prof.dietMode||'off', W=Array.isArray(S.weighIns)? S.weighIns: [], tr=weighTrend();
  const modeSeg= show!=='full'? '': `<div class="seg sm dmodes" role="group" aria-label="Diet mode">${[['off','Off'],['simple','Simple'],['full','Full macros']].map(([k,n])=>`<button data-act="dietmode" data-v="${k}" aria-pressed="${dm===k}">${n}</button>`).join('')}</div>`;
  const calSub= ft.preg? (ft.add? `about +${ft.add} kcal for this trimester`: 'maintenance, no cutting back')
    : ft.lact? `includes +${ft.lactAdd} kcal lactation buffer (no deficit)`
    : ft.teen? 'maintenance and growth fueling — growing bodies prioritize fuel, strength, and recovery'
    : ft.lose? `about ${Math.max(0,ft.maint-ft.cal+ft.actKcal+ft.burnKcal).toLocaleString()} under maintenance`
    : ft.gain? 'about +300 kcal for building': 'around maintenance';
  const extras=[ft.burnKcal? `+${ft.burnKcal} kcal from today's workout`: '', ft.actKcal? `+${ft.actKcal} kcal logged activity`: '', ft.wiNudge? `${ft.wiNudge>0?'+':''}${ft.wiNudge} kcal weigh-in trend nudge`: ''].filter(Boolean).join(' · ');
  const targetsHTML= show==='off'? '': show==='light'? `<div class="food"><div class="fcal"><b>${ft.cal.toLocaleString()}</b><span>calories a day</span><small>${esc(calSub)}</small></div><ul class="fmac"><li class="p"><b>${ft.pro[0]}–${ft.pro[1]} g</b><span>protein</span></li></ul></div>`: dm==='off'? `<p class="note">Diet tracking is off. Switch to Simple (Calories &amp; Protein) or Full Macros anytime.</p>`
    : `<div class="food"><div class="fcal"><b>${ft.cal.toLocaleString()}</b><span>calories a day</span><small>${esc(calSub)}${extras?` · ${esc(extras)}`:''}</small></div>
        <ul class="fmac"><li class="p"><b>${ft.pro[0]}–${ft.pro[1]} g</b><span>protein</span></li>${dm==='full'?`<li class="c"><b>${ft.carb} g</b><span>carbs</span></li><li class="f"><b>${ft.fat} g</b><span>fat</span></li>`:`<li class="c"><b>${S.unit==='kg'?ft.water+' L':Math.round(ft.water*33.8)+' oz'}</b><span>water</span></li><li class="f"><b>${ft.fiber} g</b><span>fiber</span></li>`}</ul></div>
      <label class="tgl"><input type="checkbox" data-act="diethome"${S.prof.dietHome!==0?' checked':''}><span><b>Show compact fueling strip on Home</b><small>One quiet line at the top of Home</small></span></label>
      ${calOn()&&!ft.preg&&!ft.lact? `<label class="tgl"><input type="checkbox" data-act="burncred"${S.prof.burnCredit?' checked':''}><span><b>Match food to your workouts</b><small>${S.prof.burnCredit? 'Less on rest days, and what you burn is added after a workout': 'Off: your training is averaged into every day, so nothing is counted twice'}</small></span></label>`: ''}
      <ul class="zlist ffl">
        <li class="t-gold"><b>Protein first</b><span>3 or 4 meals of 25 to 40 g: eggs, chicken, Greek yogurt, fish or tofu</span></li>
        ${dm==='full'?'<li class="t-push"><b>Carbs fuel the work</b><span>Rice, potatoes, oats, fruit and bread refill your muscles</span></li>':''}
        <li class="t-pull"><b>Fiber and water</b><span>About ${ft.fiber} g of fiber and ${S.unit==='kg'?ft.water+' L':Math.round(ft.water*33.8)+' oz'} of water a day</span></li></ul>`;
  const wTrendTxt= ft.teen? 'Teen Mode is active: calorie nudges stay paused so growing bodies get steady fuel for training and recovery.'
    : !W.length? 'Log once a week on the same morning. After 2+ weeks, Spotter gently nudges daily calories if your trend stalls (never overriding pregnancy or lactation).'
    : !tr||!tr.ready? `${plural(W.length,'weigh-in')} logged. Add another after 2 weeks to unlock gentle calorie trend nudges.`
    : `Trend: ${tr.perWk>0?'+':''}${fmt(toU(tr.perWk))} ${unit()}/week over ${Math.round(tr.days/7)} weeks.${ft.wiNudge?` Target nudged ${ft.wiNudge>0?'+':''}${ft.wiNudge} kcal.`:''}`;
  const wiHTML=`<div class="wbox"><p class="lbl">Weekly weigh-in<small>Optional</small></p>
    <div class="wrow"><input id="winp" type="number" inputmode="decimal" step=".2" value="${fmt(toU(S.body.lb))}" aria-label="Weight in ${unit()}"><span>${unit()}</span><button class="btn sm mint" data-act="wlog">Log today</button></div>
    <p class="note sm">${esc(wTrendTxt)}</p>
    ${W.length?`<ul class="wlist">${W.slice(-4).reverse().map(x=>`<li><span>${esc(nice(x.d,{month:'short',day:'numeric'}))}</span><b>${fmt(toU(x.lb))} ${unit()}</b><button class="btn xs ghost" data-act="wdel" data-d2="${x.d}" aria-label="Remove">×</button></li>`).join('')}</ul>`:''}</div>`;
  return `<section class="card zone">${ttl('leaf',show==='off'? 'Weekly weigh-ins': 'Diet & weekly weigh-ins','gold',show==='off'? 'Your weight trend': ft.preg?'Daily targets for pregnancy':ft.lact?'Lactation fueling active':ft.teen?'Growth-safe fueling active':dm==='off'?'Off — tap Simple or Full macros to turn on':'Daily fueling & weight trend')}
    ${modeSeg}${targetsHTML}${wiHTML}
    <p class="note sm">${ft.rough?'Add your age and sex in Body & Measurements for a closer estimate. ':''}Estimates from your height, weight, and training — not medical advice.</p></section>`; }
function healthModesCard(){ const p=S.prof, sub=inclusiveLine(p), lims=(p.limits||[]).map(k=>LIMITS[k]?LIMITS[k].n:k);
  const pills=[];
  if(teenOn(p)) pills.push('Teen Mode (13–17)');
  if(seniorOn(p)) pills.push('Senior / Longevity');
  if(adaptOf(p)!=='none') pills.push(ADAPT_N[adaptOf(p)]+(adaptOf(p)==='one_arm'||adaptOf(p)==='one_leg'?` (${p.adaptSide==='l'?'Left':'Right'})`:''));
  if(lims.length) pills.push(`Protecting: ${listJoin(lims)}`);
  return `<section class="card zone">${ttl('body','Age, adaptive & safety modes','pull',sub==='Standard'?'Teen, Senior / Longevity, Seated, One-Arm, One-Leg & joint limits':sub)}
    <p class="note">${pills.length?'Active adaptations automatically filter moves, pacing, and fueling to match your needs.':'Tailor workouts for ages 13–17, 60+ longevity, seated / wheelchair training, single-limb training, or joint limits.'}</p>
    ${pills.length?`<div class="chips sm">${pills.map(f=>`<span class="chip" aria-pressed="true">${esc(f)}</span>`).join('')}</div>`:''}
    <div class="lrow"><button class="btn ghost sm" data-act="safetyopen">Manage modes &amp; limits</button></div></section>`; }
function viewBody(){ const V=appView().progress, c=trainCtx(), st=stageOf(c), today=todayISO(), ft=foodTargets(today);
  const pos=stagePos(c.weeks);
  const stageBar=`<div class="stg"><i class="stgf" style="width:${pos}%"></i>${STAGE_MARKS.map(([w,l],i)=>`<span style="left:${STAGE_AT[i]}%"><b></b><small>${l}</small></span>`).join('')}<em style="left:${pos}%"></em></div>`;
  const stats= c.n? `<ul class="bstats"><li><b>${c.n}</b><span>${c.n===1?'workout':'workouts'}</span></li>${c.mins?`<li><b>${hmTxt(c.mins)}</b><span>training</span></li>`:`<li><b>${plural(Math.max(1,Math.ceil(c.weeks)),'week')}</b><span>training</span></li>`}<li><b>${c.strength!=null&&c.strength>.005?'+'+Math.round(c.strength*100)+'%':c.tr.length?'Steady':'–'}</b><span>${c.tr.length?'average lift strength':'strength trend'}</span></li></ul>`: '';
  return `<header class="phd mast m-body">${pageHead('body','Health','Body & wellness','good')}</header>
    <div class="cols"><div>
      ${typeof heroCard==='function'? heroCard(): ''}
      ${ui.bmode==='build'? buildCard(): bodyHero(c)}
      ${V.recovery? healthRecoveryCard(): ''}
      ${V.training? `<section class="card">${ttl('chart','Your progress','good',c.n?'Your training so far, and what to expect at this stage':'Before your first workout')}
        ${stats}
        <div class="bstage"><p class="eyebrow">${c.n?`Week ${Math.max(1,Math.ceil(c.weeks))} · ${plural(c.recent,'workout')} in the last 4 weeks`:'Before your first workout'}</p><h2>${esc(st.h)}</h2><p>${esc(st.t)}</p>
          ${S.prof.exp==='back'&&c.weeks<12?'<details class="more"><summary>Coming back after a break?</summary><p class="bnote">Muscle you built before comes back faster than it took to build. Your muscle fibers keep the extra control centers (nuclei) they gained the first time, a real kind of muscle memory, so they\'re ready to grow again.</p></details>':''}
          ${c.gap!=null&&c.gap>=14?`<p class="bnote">It's been ${plural(c.gap,'day')} since your last workout. Strength and muscle fade slowly, so picking back up now loses very little.</p>`:''}
          ${stageBar}</div>
        </section>`: ''}
      ${V.lifts? liftsCard(): ''}</div>
    <div>
      ${dietAndWeighCard(ft,V.diet)}
      ${healthModesCard()}
      ${healthStageCard()}
      <details class="card sup bsrc"><summary>Sources</summary><ul class="src">
        <li>Early strength gains are mainly neural: Škarabot et al. 2021, European Journal of Applied Physiology.</li>
        <li>Muscle growth measurable within weeks: Damas et al. 2016, Journal of Physiology.</li>
        <li>Soreness and the repeated bout effect: Hyldahl et al. 2017, Frontiers in Physiology.</li>
        <li>0.5 to 2 lb of muscle a month for newer lifters: American Council on Exercise.</li>
        <li>Muscle memory and retained myonuclei: Psilander et al. 2019, Journal of Applied Physiology.</li>
        <li>Calories: Mifflin et al. 1990, American Journal of Clinical Nutrition; Lactation +330–400 kcal: IOM DRI.</li>
        <li>Protein 1.6 to 2.2 g per kg: Morton et al. 2018, British Journal of Sports Medicine.</li>
        <li>Water and fiber: National Academies Dietary Reference Intakes, 2005.</li></ul></details></div></div>`; }
const viewHealth=viewBody;
