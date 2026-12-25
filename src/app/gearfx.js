/* ---------- the gear advisor, and breaking in something new ----------
   ADVISOR  getGearSuggestion(profile, history, loadout) gives one idea at most for a place you kit out yourself, or null:
     ceiling  you've outgrown your heaviest dumbbell, kettlebell or band, or plain bodyweight: every rep, over two weeks or more
     gap      a big step between two weights you own, where one in the middle makes moving up gentler
     unlock   the piece, or the better kind of one you have (an adjustable bench, a door anchor for your bands), that opens the
              most exercises for what you train for, at a sensible price
   item names it: a piece ('bench'), a kind of one ('bench:inc', 'bands:m'), or a weight ('db:35', 'kb:44'). ADVCFG says how each is
   set up when you say you have it now (gearHave), which then opens its setup sheet to check.
   Only moves you'd really be given count: your focus, joints, age and adaptive modes and sports all apply first. Anything
   costly waits until the basics are covered (free weights, bands, a bench, a pull-up bar), and says what it costs and takes
   up. "Not now" hides an idea for 60 days (S.gearSnooze); prof.showGearTips turns the whole thing off.
   NEW GEAR  Adding gear to a place you've trained at saves a one-time S.pendingNewGear entry: a receipt right away, a line on
   the next workout that uses it, a New gear badge on the first move that does, and then it's cleared. gear.newAt remembers
   when a bigger piece arrived, so the plan uses it for the rest of the 4-week block. */
const TIERS={low:['Under $40',1], moderate:['About $40 to $150',1.35], high:['About $150 to $600',2.2], commercial:['$600 or more',3.5]};
// price tier and the space it takes. up: only makes sense with these too. adv: takes some lifting experience. hi: hard on the joints. for: only for these focuses
const GEARI={bands:{t:'low',s:'Fits in a drawer'}, 'bands:loop':{t:'low',s:'Fits in a drawer',n:'A set of loop bands',when:g=>{ const c=cfgOf(g,'bands'); return !!c&&!hasLoop(c)&&!hasTube(c); }}, 'bands:door':{t:'low',s:'Fits in a drawer',n:'A door anchor for your bands',when:g=>{ const c=cfgOf(g,'bands'); return !!c&&(hasLoop(c)||hasTube(c))&&!c.door; }}, ab_wheel:{t:'low',s:'Fits in a closet'}, med_ball:{t:'low',s:'Sits in a corner'}, slam_ball:{t:'moderate',s:'Sits in a corner'}, 'bench:inc':{t:'moderate',s:'Takes the place of your flat bench',n:'An adjustable bench',when:g=>(cfgOf(g,'bench')||{}).t==='flat'}, preacher:{t:'moderate',s:'About 3 by 3 feet',up:['ez_bar']}, trap_bar:{t:'moderate',s:'About 5 by 2 feet',up:['barbell'],adv:1}, sliders:{t:'low',s:'Fits in a drawer'}, rope:{t:'low',s:'Fits in a drawer',hi:1}, pullup:{t:'low',s:'Hangs in a doorway'}, parallettes:{t:'low',s:'Slides under a bed'}, rings:{t:'low',s:'Needs a beam or bar to hang from'}, foam_roller:{t:'low',s:'Stands in a corner',for:['health']},
  step:{t:'moderate',s:'Slides under a bed'}, bench:{t:'moderate',s:'About 4 by 2 feet, and many fold'}, kettlebell:{t:'moderate',s:'Sits in a corner'}, db:{t:'moderate',s:'Sits in a corner'}, dip_bar:{t:'moderate',s:'About 3 by 2 feet'}, barre:{t:'moderate',s:'About 4 feet of wall',for:['health']}, ez_bar:{t:'moderate',s:'About 4 feet long, plus plates',up:['bench']}, landmine:{t:'moderate',s:'A corner and room to swing the bar',up:['barbell']}, ropes:{t:'moderate',s:'About 25 feet of floor'},
  barbell:{t:'high',s:'A 7 foot bar, plus plates',adv:1}, rack:{t:'high',s:'About 4 by 4 feet, with 7 feet of height',up:['barbell'],adv:1}, bike:{t:'high',s:'About 4 by 2 feet'}, rower:{t:'high',s:'About 8 by 2 feet, and many stand up'}, sled:{t:'high',s:'A long strip of floor or grass'}, back_ext:{t:'high',s:'About 4 by 3 feet'},
  cable:{t:'commercial',s:'About 6 by 5 feet, and very heavy'}, treadmill:{t:'commercial',s:'About 6 by 3 feet'}, elliptical:{t:'commercial',s:'About 6 by 3 feet'}, stair_climber:{t:'commercial',s:'About 5 by 3 feet, with a high ceiling'}, skierg:{t:'commercial',s:'About 4 by 2 feet, 7 feet tall'}, smith:{t:'commercial',s:'About 7 by 5 feet'}, lat_pull:{t:'commercial',s:'About 6 by 4 feet'}, row_mach:{t:'commercial',s:'About 6 by 4 feet'}, chest_mach:{t:'commercial',s:'About 5 by 5 feet'}, shoulder_mach:{t:'commercial',s:'About 5 by 5 feet'}, leg_press:{t:'commercial',s:'About 7 by 5 feet'}, leg_ext_curl:{t:'commercial',s:'About 5 by 4 feet'}, calf_mach:{t:'commercial',s:'About 5 by 3 feet'}, hip_abd:{t:'commercial',s:'About 6 by 3 feet'}};
// how each one would be set up: the usual one people buy, and what its setup sheet starts from
const ADVCFG={bands:{loop:LOOP5},'bands:loop':{loop:LOOP5},'bands:door':{door:1},bench:{t:'inc'},'bench:inc':{t:'inc'},pullup:{t:'door'},step:{k:['med']},cable:{t:'dual'},rope:{k:['std']},'rope:w':{w:[1]},vest:{adj:1,w:20,step:5},ankle_wt:{w:[5]},slam_ball:{w:[20]},med_ball:{w:[10]}};
// a move's name in the middle of a sentence: names of people and places, and initials, keep their capitals
const exLow=k=>EX[k].name.split(' ').map(w=>/^(Romanian|Bulgarian|Turkish|Nordic|Pallof|Pendlay|Meadows|Cossack|Copenhagen|Arnold|Smith|Bayesian|EZ|JM|SkiErg)/.test(w)||/^[A-Z0-9]{2,}/.test(w)? w: w.toLowerCase()).join(' ');
// a piece's plain name, in the middle of a sentence
const pieceName=k=>{ const q=GEAR[baseEq(k)], n=q? q.s||q.n: EQN[k]||k; return /^(SkiErg|EZ|BOSU|Smith|Pilates)/.test(n)? n: n.toLowerCase(); };
const GEAR_BASICS=['db','bands','bench','pullup'], COSTLY=t=>t==='high'||t==='commercial';
// places you choose the gear for: home and your own setups; anywhere else only if you say so (gear.own)
const gearMine=g=> g.own!=null? !!g.own: ['home','custom','bw'].includes(g.icon);
const snoozed=k=>{ const d=(S.gearSnooze||{})[k]; return !!d&&daysBetween(d,todayISO())<60; };
// what one more move is worth to this person: 0 if it would never be in their plan
function moveWorth(k,o){ const ex=EX[k], ph=partOf(ex), pf=o.pf; if(o.lim.has(k)||(o.low&&(ex.safety&&ex.safety.high_impact||JUMPS.includes(k)))) return 0;
  const soft=/^(bal|yog|pil|mob|rot)_/.test(k), ath=/^(ath|ply|lnd)_/.test(k); let v=0;
  if(pf==='strength') v= ph==='main'&&!ex.nc&&!soft&&!ath? 1: 0;
  else if(pf==='health') v= ph==='main'? (ath? 0: .8): ph==='cardio'? (ex.lo? .8: 0): .5;
  else if(pf==='stamina') v= ph==='cardio'? 3: ath? 1: ph==='main'&&!soft? .3: 0;
  else v= ph==='main'&&!soft? (ath? 1.2: .8): ph==='cardio'? .6: ath? 1: 0;
  return v+(o.sport.has(k)? 1.5: 0); }
const withPiece=(g,k)=>{ const o=clone(g), b=baseEq(k); if(!hasEq(o,b)) gearPut(o,b,true); if(k==='db'){ o.db=[10,15,20,25]; o.has.db=1; } if(ADVCFG[k]) (o.gearConfig=o.gearConfig||{})[b]=Object.assign({},k===b? {}: cfgOf(o,b),clone(ADVCFG[k])); return cleanGearSet(g.id,o); };
function getGearSuggestion(profile,history,loadout){ const st=Object.assign({},S,{prof:profile||S.prof,progress:history||S.progress});
  return withState(st,()=>{ const g=loadout||gearOf(todayISO()), p=S.prof; if(!g||p.showGearTips===0||!gearMine(g)) return null; const t=todayISO(), hold=stageHold(t)||stageGentle(t);
    const mk=(kind,item,o)=>{ const [price]=TIERS[o.tier]; return Object.assign({kind,item,loadoutId:g.id,price,costly:COSTLY(o.tier),footprint:'',moves:[],unlocks:0},o); };
    const top=k=>repRange(['squat','hinge','hpush','hpull','vpush','vpull'].some(s=>SLOT[s].includes(k))? 'anchor': 'iso',k,0)[1], dbT=(w,two)=>{ const c=w*(two?2:1)*1.8; return c<40? 'low': c<=150? 'moderate': 'high'; };
    const W=w=>fmt(toU(w)), LIST=(S.unit==='kg'? DB_KG.map(v=>Math.round(v/KG*100)/100): DB_LB);
    // 1. outgrown the heaviest pair (or the heaviest single one)
    if(!hold&&(g.db||[]).length){ const done=[]; for(const k in exHist()){ if((NEED[k]||{}).load!=='db'||EX[k].type!=='reps'||EX[k].pw||!avail(k,g)) continue; const own=ownW(k,g), w=own[own.length-1]; if(!w) continue;
        const C=exHist()[k].filter(h=>h.d<=t&&h.sets.some(x=>Math.abs((x.w||0)-w)<.01)&&sesClean(h,top(k))); if(C.length>=2&&daysBetween(C[0].d,t)<=35&&daysBetween(C[C.length-1].d,C[0].d)>=7) done.push({k,w,two:EX[k].eq==='pair'}); }
      if(done.length){ const w=Math.max(...done.map(x=>x.w)), L=done.filter(x=>x.w===w), nx=LIST.find(v=>v>=w*1.1&&v>w+2), two=L.some(x=>x.two), key='db:'+nx;
        if(nx&&!snoozed(key)) return mk('ceiling',key,{w:nx,one:two?0:1,tier:dbT(nx,two),footprint:'Sits in a corner',moves:L.map(x=>x.k).slice(0,3),title:`You've outgrown your ${W(w)} ${unit()} dumbbells!`,
          text:`You hit every rep ${L.length>1? `on ${plural(L.length,'exercise')}`: `of ${exLow(L[0].k)}`} with them, week after week. ${two? `A pair of ${W(nx)} ${unit()} ones keeps`: `One at ${W(nx)} ${unit()} keeps`} you getting stronger.`}); } }
    // (the same for the heaviest kettlebell, the heaviest band, and exercises with nothing but you to lift)
    const weeks=(C)=>C.length>=2&&daysBetween(C[0].d,t)<=35&&daysBetween(C[C.length-1].d,C[0].d)>=7, H0=k=>(exHist()[k]||[]).filter(h=>h.d<=t), good=(h,n)=>!h.miss&&h.f!=='h'&&h.sets.length>=2&&h.sets.every(x=>xReps(x)>=Math.max(n,x.pr||0));
    if(!hold&&(g.kb||[]).length){ const done=[]; for(const k in exHist()){ if((NEED[k]||{}).load!=='kb'||EX[k].type!=='reps'||EX[k].pw||!avail(k,g)) continue; const own=ownW(k,g), w=own[own.length-1]; if(w&&weeks(H0(k).filter(h=>h.sets.some(x=>nearW(x.w||0,w))&&sesClean(h,top(k))))) done.push({k,w,two:EX[k].eq==='pair'}); }
      if(done.length){ const w=Math.max(...done.map(x=>x.w)), L=done.filter(x=>x.w===w), nx=KBL[S.unit==='kg'?'kg':'lb'].map(inLb).find(v=>v>=w*1.12), two=L.some(x=>x.two), key='kb:'+nx;
        if(nx&&!snoozed(key)) return mk('ceiling',key,{w:nx,one:two?0:1,tier:dbT(nx*1.1,two),footprint:'Sits in a corner',moves:L.map(x=>x.k).slice(0,3),title:`You've outgrown your ${W(w)} ${unit()} kettlebell!`,text:`You hit every rep of ${exLow(L[0].k)} with it, week after week. A ${W(nx)} ${unit()} ${two?'pair':'one'} keeps you getting stronger.`}); } }
    const BC=hasEq(g,'bands')&&cfgOf(g,'bands'); if(!hold&&BC){ const done=[]; for(const k in exHist()){ if(!bandKind(k)||bandKind(k)==='hip'||BAND_HELP.has(k)||BAND_SOFT.has(k)||EX[k].type!=='reps'||!avail(k,g)) continue; const H=H0(k), lb=H.length? H[0].sets.map(x=>x.bd).filter(Boolean).pop(): '', L=lb? bandsFor(k,g,bandSty(lb)): [], hv=L[L.length-1]; if(!hv||lb!==hv.id) continue;
        if(weeks(H.filter(h=>h.sets.every(x=>x.bd===hv.id)&&good(h,Math.max(15,repRange('comp',k,0)[1]))))) done.push({k,b:hv}); }
      if(done.length){ const b=done.map(x=>x.b).sort((x,y)=>y.mid-x.mid)[0], L=done.filter(x=>x.b.id===b.id), sty=bandSty(b.id), nl=LOOPS.find(x=>(x[2]+x[3])/2>b.mid*1.1&&!(BC.loop||[]).includes(x[0])), hvT=Math.max(0,...(BC.tube||[])), nt=[10,20,30,40,50].map(v=>S.unit==='kg'? inLb(v/2): v).find(v=>v>hvT+2), tube=sty==='tube'&&nt, key= tube? 'bands:t'+nt: nl? 'bands:'+nl[0]: '';
        if(key&&!snoozed(key)) return mk('ceiling',key,{tier:'low',footprint:'Fits in a drawer',moves:L.map(x=>x.k).slice(0,3),title:`You've outgrown your ${bandShort(b.id).replace(/^[A-Z](?=[a-z]* loop)/,z=>z.toLowerCase())}!`,
          text:`You hit every rep of ${exLow(L[0].k)} with it, week after week. ${tube? `A ${wS(nt)} tube is the next step up.`: `The next loop up is ${nl[1]} (${rangeTxt(nl[2],nl[3])} · ${nl[4]}).`}`}); } }
    if(!hold){ const L=limSet(t), done=Object.keys(ADDS).filter(k=>exHist()[k]&&avail(k,g)&&!L.has(k)&&!addOpts(k,g,t).length&&weeks(H0(k).filter(h=>h.sets.every(x=>!x.ad&&!x.w)&&good(h,bwTop(k,repRange('comp',k,0)[1])+2))));
      const K=[['dip_belt','belt','low','Hangs on a hook','A dip belt'],['vest','vest','moderate','Hangs on a hook','A weighted vest'],['ankle_wt','ankle','low','Fits in a drawer','Ankle weights']].filter(([k,a])=>!snoozed(k)&&!hasEq(g,k)&&addOk(a,t)&&(k!=='dip_belt'||hasEq(g,'plates')||hasEq(g,'barbell')||(g.db||[]).length)).map(x=>({x,L:done.filter(k=>ADDS[k].includes(x[1]))})).filter(x=>x.L.length).sort((a,b)=>b.L.length-a.L.length)[0];
      if(K){ const [k,,tier,fp,n]=K.x, m=K.L.slice(0,2).map(q=>exLow(q)+'s'); return mk('ceiling',k,{tier,footprint:fp,moves:K.L.slice(0,3),title:`You've outgrown plain ${listJoin(m)}`,text:`You hit every rep, week after week. ${n} ${k==='ankle_wt'?'make':'makes'} them harder again, so you build strength instead of adding more reps.`}); } }
    // 2. a big step in the rack
    if((g.db||[]).length>1){ const used=new Set(); for(const k in exHist()) if((NEED[k]||{}).load==='db') for(const h of exHist()[k]) if(daysBetween(h.d,t)<=42) for(const x of h.sets) used.add(x.w);
      const L=g.db.slice().sort((a,b)=>a-b), G=[]; for(let i=1;i<L.length;i++){ const a=L[i-1], b=L[i]; if(a>=5&&b/a>=1.5&&b-a>=7.5&&(!used.size||used.has(a)||used.has(b))) G.push([a,b]); }
      for(const [a,b] of G.sort((x,y)=>y[1]/y[0]-x[1]/x[0])){ const off=v=>Math.round(Math.abs(Math.log(v*v/(a*b)))*100), mid=LIST.filter(v=>v>a+2&&v<b-2).sort((x,y)=>off(x)-off(y)||x-y)[0], key='db:'+mid; if(!mid||snoozed(key)) continue;
        return mk('gap',key,{w:mid,one:0,tier:dbT(mid,true),footprint:'Sits in a corner',title:`A step between ${W(a)} and ${W(b)}`,text:`Going from ${W(a)} to ${W(b)} ${unit()} is a big jump. A ${W(mid)} ${unit()} pair in between is easier on your joints and lets you move up sooner.`}); } }
    if((g.kb||[]).length>1){ const L=g.kb.slice().sort((a,b)=>a-b), KL=KBL[S.unit==='kg'?'kg':'lb'].map(inLb), G=[]; for(let i=1;i<L.length;i++){ const a=L[i-1], b=L[i]; if(b/a>=1.6&&b-a>=14) G.push([a,b]); }
      for(const [a,b] of G.sort((x,y)=>y[1]/y[0]-x[1]/x[0])){ const off=v=>Math.abs(Math.log(v*v/(a*b))), mid=KL.filter(v=>v>a*1.12&&v<b/1.12).sort((x,y)=>off(x)-off(y))[0], key='kb:'+mid; if(!mid||snoozed(key)) continue;
        return mk('gap',key,{w:mid,one:1,tier:dbT(mid*1.1,false),footprint:'Sits in a corner',title:`A kettlebell between ${W(a)} and ${W(b)}`,text:`Going from ${W(a)} to ${W(b)} ${unit()} is a big jump. One at ${W(mid)} ${unit()} in the middle lets you move up sooner.`}); } }
    // 3. the piece that opens the most for you
    const lim=limSet(t), pf=pfocusOf(p), low=RX().cardio.low, o={pf,lim,low,sport:new Set(traitList(t).filter(x=>TRAIT[x]).flatMap(x=>TRAIT[x].lift||[]))}, now=new Set(Object.keys(EX).filter(k=>avail(k,g)));
    const newbie=p.exp==='new'||teenOn()||(seniorOn()&&!seniorCapable()), A=['squat','hinge','hpush','vpull','hpull','vpush'], fills=gx=>A.filter(s=>SLOT[s].some(k=>EX[k]&&!lim.has(k)&&(NEED[k]||{}).load&&avail(k,gx)&&avail(k,gx)!=='bw'||s==='vpull'&&!lim.has(k)&&/pull_up|chin_up|pulldown/.test(k)&&avail(k,gx))), f0=fills(g).length;
    const C=[]; for(const k in GEARI){ const I=GEARI[k]; if((I.when? !I.when(g): hasEq(g,k))||(k==='db'&&g.has.db)||(I.for&&!I.for.includes(pf))||(I.hi&&(low||(p.limits||[]).some(l=>['knee','back'].includes(l))))||(I.adv&&newbie)||(I.up&&!I.up.every(q=>hasEq(g,q)))) continue;
      const gx=withPiece(g,k), W0=Object.keys(EX).filter(x=>!now.has(x)&&avail(x,gx)).map(x=>[x,moveWorth(x,o)]).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]); if(!W0.length) continue;
      // (one or two stray moves aren't a reason to buy anything)
      const raw=W0.reduce((a,x)=>a+x[1],0)+(pf==='stamina'? 0: 5*Math.max(0,fills(gx).length-f0)); if(raw<2) continue; C.push({k,I,raw,sc:raw/TIERS[I.t][1],mv:W0.map(x=>x[0])}); }
    const basic=k=> k==='db'? g.has.db||hasEq(g,'kettlebell')||hasEq(g,'barbell'): hasEq(g,k), short=GEAR_BASICS.filter(k=>!basic(k)&&C.some(c=>c.k===k&&c.raw>=1));
    // cheap and small first; a costly piece only when nothing smaller would add much
    const small=C.filter(c=>!COSTLY(c.I.t)), pool= small.length||short.length? C.filter(c=>!COSTLY(c.I.t)): C;
    const best=pool.filter(c=>!snoozed(c.k)).sort((a,b)=>(short.includes(b.k)-short.includes(a.k))||b.sc-a.sc)[0];
    // nothing to open: a jump rope you use a lot has a heavier version
    if(!best){ const n=(cardH().jump_rope||[]).filter(h=>daysBetween(h.d,t)<=60).length; if(n<6||!hasEq(g,'rope')||((cfgOf(g,'rope')||{}).w||[]).length||snoozed('rope:w')||hold||low||pf==='health'||(p.limits||[]).some(l=>['knee','back','shoulder'].includes(l))||teenOn()) return null;
      return mk('ceiling','rope:w',{tier:'low',footprint:'Fits in a drawer',moves:['jump_rope'],title:'A weighted rope is a good next step',text:`You've jumped rope ${n} times in two months. A ${wS(inLb(S.unit==='kg'?.5:1))} rope works your arms and shoulders harder in the same minutes.`}); }
    const nm=pieceName(best.k), n=best.mv.length, ex=best.mv.slice(0,3), costly=COSTLY(best.I.t), many=/[^s]s$/.test(nm), lab=best.I.n||(many? cap1(nm): `${/^[aeiou]/i.test(nm)?'An':'A'} ${nm}`);
    return mk('unlock',best.k,{tier:best.I.t,footprint:best.I.s,moves:ex,unlocks:n,title:`${lab} would open ${n===1?'a new exercise':`${n} new exercises`}`,
      text:`${n===1?'That\'s':'Like'} ${listJoin(ex.map(exLow))}. ${costly? `It's a big purchase and takes up real space. You have the basics covered, so there's no rush.`: ''}`.trim()}); }); }
const snoozeGear=k=>{ S.gearSnooze[k]=todayISO(); };
// "I have it now": it goes on the place's list the way it's usually set up, and its setup sheet opens to check
function gearHave(item,one){ const g=S.gear.sets[ui.loSel]; if(!g) return; const [k0,v]=item.split(':'), k=k0==='kb'? 'kettlebell': baseEq(k0), wt=(k0==='db'||k0==='kb')&&+v>0? +v: 0; eqKeep(k);
  const fill=q=>{ const all=q.gearConfig||(q.gearConfig={}), c=cfgOf(q,k)||{}; if(wt){ const A=k==='db'? 'db': 'kb', B=k==='db'? 'one': 'kbOne'; if(!(q[A]||[]).some(x=>nearW(x,wt))) q[A]=(q[A]||[]).concat(wt).sort((x,y)=>x-y); if(one) q[B]=(q[B]||[]).concat(wt); if(k==='db') q.has.db=1; }
    else if(k==='db') q.db=[10,15,20,25]; else { gearPut(q,k,true); const lp=/^(xl|l|m|h|xh|xxh)$/.test(v||'')? v: '', tb=/^t[\d.]+$/.test(v||'')? +v.slice(1): 0; if(k==='bands'&&lp) all.bands=Object.assign({},c,{loop:(c.loop||[]).concat(lp)}); else if(k==='bands'&&tb) all.bands=Object.assign({},c,{tube:(c.tube||[]).concat(tb)}); else if(ADVCFG[item]) all[k]=Object.assign({},v? c: {},S.unit==='kg'? kgCfg(k,ADVCFG[item]): clone(ADVCFG[item])); } };
  if(!GEAR[k].cfg){ loEdit(fill); return; } const was=clone(g), before=gearOf(ui.date).id===g.id? itemsFor(ui.date): null; fill(g); if(k==='db') g.has.db=1; S.gear.sets[g.id]=cleanGearSet(g.id,g); openGear(k,0); if(ui.gs){ ui.gs.was=was; ui.gs.before=before; gearTidy(); render(); } }
function gearTipCard(g){ const T=getGearSuggestion(null,null,g); if(!T) return ''; const db=/^(db|kb):/.test(T.item);
  return `<section class="card gtip k-${T.kind}"><span class="gti" aria-hidden="true">${ico(T.kind==='ceiling'? 'up': EQ_IC[baseEq(T.item)==='kettlebell'? 'kettlebell': T.item.split(':')[0]]||'db')}</span><div><h3>${esc(T.title)}</h3><p>${esc(T.text)}</p><p class="gtc"><span>${esc(T.price)}</span><span>${esc(T.footprint)}</span></p>
    <div class="lrow"><button class="btn sm" data-act="gearadd" data-v="${T.item}" data-one="${T.one||0}">I have ${db&&!T.one? 'them': 'it'} now</button><button class="btn sm ghost" data-act="gearnot" data-v="${T.item}">Not now</button></div></div></section>`; }

/* ----- new gear ----- */
const gearName=x=> x.w!=null? `${fmt(toU(x.w))} ${unit()} ${x.one?'dumbbell':'dumbbells'}`: pieceName(x.k);
const sameGear=(a,b)=>a.k===b.k&&(a.w==null||Math.abs(a.w-b.w)<.01);
const trainedAt=id=>Object.keys(S.progress).some(d=>logCount(S.progress[d])&&gearOf(d).id===id);
const newGear=id=>((S.pendingNewGear||{})[id]||{}).items||[];
// what's in b that wasn't in a: pieces, and each dumbbell weight
function gearAdded(a,b){ const out=EQUIP.map(x=>x[0]).filter(k=>k!=='db'&&k!=='machines'&&!ALIAS[k]&&hasEq(b,k)&&!hasEq(a,k)).map(k=>({k}));
  for(const w of (b.db||[])) if(!(a.db||[]).some(v=>Math.abs(v-w)<.01)) out.push(Object.assign({k:'db',w},isOne(b,w)?{one:1}:{})); return out; }
// what to say about something that opens no exercises of its own: it goes on ones you have, it helps with them, or it waits for new ones
const GEAR_SAY={vest:'It goes on push-ups, squats and walks once you outgrow them.',dip_belt:'It goes on pull-ups and dips once you outgrow them.',ankle_wt:'They go on leg raises and hip exercises once you outgrow them.'};
const gearSay=k=> GEAR_SAY[k]||(GEAR_CUES.some(x=>x[0]===k)? 'Spotter reminds you on the exercises it helps with.': GEAR[k]&&GEAR[k].catalogReady? 'It\'s saved to this place. No exercises use it yet.': '');
// something a workout can use up as "new": it opens exercises, or it's weight that goes on them
const canUse=x=> x.w!=null||!!(GEAR[x.k]&&GEAR[x.k].unlocksMoves)||Object.values(ADD_KEY).includes(x.k);
/* call after a place's gear changed, with how it was. Keeps the one-time list in step (gear taken off again leaves it) and
   gives back the receipt to show, or null when nothing was added or the place is still being set up. was0: that list as it was
   when a setup sheet opened, so taking a weight off and putting it back in one visit leaves it as new as it was */
function noteNewGear(id,before,was0){ const g=S.gear.sets[id]; if(!g) return null; const W0=was0||S.pendingNewGear[id], old=(W0||{}).items||[], add=gearAdded(before,g), keep=old.filter(x=>x.w!=null? (g.db||[]).some(w=>Math.abs(w-x.w)<.01): hasEq(g,x.k)).map(x=> x.w!=null? Object.assign({k:'db',w:x.w},isOne(g,x.w)?{one:1}:{}): x);
  const on=trainedAt(id)&&add.length>0, items=keep.concat(on? add.filter(x=>canUse(x)&&!keep.some(y=>sameGear(x,y))): []).slice(-12);
  if(items.length) S.pendingNewGear[id]=Object.assign({at:on? todayISO(): W0.at,items},!on&&W0.seen? {seen:1}: {}); else delete S.pendingNewGear[id];
  g.newAt=Object.fromEntries(Object.entries(g.newAt||{}).filter(([k])=>hasEq(g,k))); if(on) for(const x of add) if(x.w==null&&UPGRADE_GEAR.includes(x.k)) g.newAt[x.k]=todayISO(); if(!Object.keys(g.newAt).length) delete g.newAt;
  if(!on) return null; GENV++; const moves=Object.keys(EX).filter(k=>avail(k,g)&&!avail(k,before)), L=(before.db||[]).slice().sort((a,b)=>a-b), W=w=>fmt(toU(w)), w=(add.find(x=>x.w!=null)||{}).w, lo=L.filter(v=>v<w).pop(), hi=L.find(v=>v>w);
  const good=moves.filter(k=>!limSet(todayISO()).has(k)).sort((a,b)=>(partOf(EX[a])==='main'?0:1)-(partOf(EX[b])==='main'?0:1)), txt= moves.length? `${plural(moves.length,'new exercise')}, like ${listJoin((good.length? good: moves).slice(0,2).map(exLow))}.`: w!=null? (lo!=null&&hi!=null? `A gentler step from ${W(lo)} to ${W(hi)}.`: lo!=null? `Room to keep moving up from ${W(lo)}.`: hi!=null? 'A lighter choice for the smaller muscles.': 'Your first dumbbells.'): gearSay(add[0].k)||'More ways to do the exercises you have.';
  return {loadoutId:id,items:add,names:add.map(gearName),moves,unlocked:moves.length,title:`${cap1(listJoin(add.map(gearName)))} added`,text:txt}; }
const showReceipt=(R,more)=>{ if(R) toast(`${R.title}.`,null,R.text+(more? ' '+more: '')); };
// the new things a day's workout uses, and the first move to use one
const itUses=(it,x)=> x.w!=null? (NEED[it.ex]||{}).load==='db'&&Math.abs(+it.wt-x.w)<.01: usesPiece(it.ex,x.k)||(!!it.ad&&ADD_KEY[it.ad]===x.k);
function breakIn(d,items){ const id=gearOf(d).id, N=newGear(id); if(!N.length||(S.progress[d]||{}).fin||d<todayISO()) return null; const w=(items||itemsFor(d)).filter(it=>!exOf(it).warm), use=N.filter(x=>w.some(it=>itUses(it,x))); if(!use.length) return null;
  return {items:use,seen:!!S.pendingNewGear[id].seen,first:w.find(it=>use.some(x=>itUses(it,x))).id,text:`Breaking in your new ${listJoin(use.slice(0,2).map(gearName))} ${d===todayISO()?'today':'in this one'}`}; }
// the workout is finished: what it used isn't new any more
function brokenIn(d){ const id=gearOf(d).id, P=S.pendingNewGear[id], p=S.progress[d]; if(!P||!p) return; const did=itemsFor(d).filter(it=>doneOf(p,it)>0), used=x=>did.some(it=>itUses(it,x)||(x.w!=null&&((p.l||{})[it.id]||[]).some(l=>Math.abs((l.w||0)-x.w)<.01&&(NEED[l.e]||{}).load==='db')));
  P.items=P.items.filter(x=>!used(x)); if(!P.items.length) delete S.pendingNewGear[id]; }
// pieces that arrived during this 4-week block: the plan leans on them, the way it does on a visit to a bigger gym
const freshPieces=(g,W)=>Object.keys(g.newAt||{}).filter(k=>g.newAt[k]>=blockStart(W)&&hasEq(g,k));
const lessPieces=(g,ks)=>Object.assign({},g,{id:g.id+'_',has:Object.fromEntries(Object.entries(g.has).filter(([k])=>!ks.includes(k)&&!EQ_ALIAS.some(a=>a.includes(k)&&a.some(z=>ks.includes(z)))))});
