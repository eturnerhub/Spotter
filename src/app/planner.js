/* ---------- Plan: the week is where you change things; the month is the overview ---------- */
// limits, in sets: weekly growth range 10 to 20, a ceiling past which recovery suffers, and a per-session ceiling
const LIM={hi:20, max:26, cap:30, sess:10, sessCap:12, exCap:6};
const OTHER=MKEYS.filter(m=>!MAIN.includes(m));
/* where an item lives: a workout in the plan, or an extra added for one day */
function locate(id){ for(const L of Object.values(S.loadouts)){ const it=L.items.find(x=>x.id===id); if(it) return {lo:L.id,item:it}; }
  for(const d in S.extra){ const it=S.extra[d].find(x=>x.id===id); if(it) return {extra:d,item:it}; } return {}; }
// one muscle across a week: total, days trained, the heaviest session, and which exercises it comes from
function muscleWeek(m,T){ const per=[], src=new Map();
  for(let i=0;i<7;i++){ let s=0; const L=T.days[i]&&S.loadouts[T.days[i]];
    for(const it of (L?L.items:[])){ const ex=exOf(it), w=ex.m[m]||0; if(!w||ex.warm||ex.nc) continue; s+=w*it.sets;
      let r=src.get(it.id); if(!r){ r={id:it.id,ex:it.ex,w,lo:L.id,item:it,days:[],tot:0}; src.set(it.id,r); }
      r.days.push(DOW[i]); r.tot+=w*it.sets; }
    per.push({d:i,s}); }
  const mx=per.reduce((a,x)=>x.s>a.s?x:a,{s:0,d:null});
  // sources stay in the order they happen in the week, so changing a number never moves a row
  return {week:per.reduce((a,x)=>a+x.s,0), days:per.filter(x=>x.s>=.99).length, maxS:mx.s, maxD:mx.d, src:[...src.values()]}; }
function muscleVerdict(m,st,v){ const x=st.week, t=tierOf(m,x), T=tgt(m), out=[];
  if(!MAIN.includes(m)) out.push(['good',`${fmt(x)} sets this week. ${mName(m)} mostly work as helpers in bigger lifts, so there's no target here.`]);
  else if(t==='none') out.push(['soft',`No ${mLow(m)} work this week yet. Your target is about ${fmt(T)} sets; add an exercise below if you'd like to train ${vb(m,'it','them')}.`]);
  else if(t==='light'||t==='close'){ const gap=Math.max(1,Math.round(T-x)); out.push(['soft',`${fmt(x)} of about ${fmt(T)} sets for your schedule. ${gap===1?'One more set':`About ${gap} more sets`} a week would get ${vb(m,'it','them')} there.`]); }
  else if(t==='on') out.push(['good',`${fmt(x)} sets: on target for ${S.prof.days} days × ${S.prof.mins} min.${T<10?' More days or minutes raise the target, and every set you do still builds muscle.':' That\'s right where studies see the most muscle growth.'}`]);
  else if(t==='above'){ const helps=[...new Set(st.src.flatMap(r=>Object.entries(EX[r.ex].m).filter(([k,w])=>k!==m&&MAIN.includes(k)&&w>=1).map(([k])=>k)))].slice(0,2);
    out.push(['good',`${fmt(x)} sets, above your ${fmt(T)}-set target. ${isFocus(m)?'Fine for a priority.': helps.length? `That's normal: most come from lifts that also train your ${mList(helps)}, so they cost no extra time.`: 'Fine to keep.'}`]); return out; }
  else out.push(['warn',`${fmt(x)} sets a week is more than most people recover from. Moving a few sets elsewhere gets more out of the same time.`]);
  if(MAIN.includes(m)&&x>=2&&st.src.length){ const free=st.src.filter(r=>Object.entries(EX[r.ex].m).some(([k,w])=>k!==m&&MAIN.includes(k)&&w>=1)).reduce((a,r)=>a+r.tot,0);
    if(free/x>=.6&&t!=='too') out.push(['good',`Most of these come with lifts that also train ${mList([...new Set(st.src.flatMap(r=>Object.entries(EX[r.ex].m).filter(([k,w])=>k!==m&&MAIN.includes(k)&&w>=1).map(([k])=>k)))].slice(0,2))}, so they cost no extra time.`]); }
  if(MAIN.includes(m)&&st.maxS>LIM.sess) out.push(['soft',`${fmt(st.maxS)} sets on ${DAYS[st.maxD]}. After about 10 sets in one workout, extra sets mostly just tire the muscle out. Moving a couple to another day makes each one count more.`]);
  if(MAIN.includes(m)&&x>=6&&st.days===1) out.push(['soft','All on one day. Splitting the same sets over two days tends to build a bit more.']);
  return out; }
function balanceNotes(v){ const out=[], B=((v.lats||0)+(v.upper_back||0))/2, c=v.chest||0, q=v.quads||0, h=v.hamstrings||0;
  if(c>=8&&c>1.5*B) out.push({t:`More pushing than pulling`,d:`Chest ${fmt(c)} sets, back about ${fmt(B)}. Doing at least as much pulling as pushing keeps your shoulders healthy.`,m:'lats'});
  if(q>=8&&q>2*h) out.push({t:`Quads well ahead of hamstrings`,d:`${fmt(q)} vs ${fmt(h)} sets. Closer numbers lower the risk of hamstring strains.`,m:'hamstrings'});
  const big=MAIN.filter(m=>(v[m]||0)>LIM.max); if(big.length) out.push({t:`${listJoin(big.map(mName))}: more than you can recover from`,d:`Past ${LIM.max} sets a week, extra sets stop helping.`,m:big[0]});
  return out; }
// what adding sets of an exercise to a workout would do; blocks what would clearly be too much
function addEffect(exId,lo,add,v){ const L=S.loadouts[lo], fq=Math.max(1,freqOf({week:wkTpl().days},lo)); let block=null, warn=null; const gains=[];
  for(const [m,w] of Object.entries(EX[exId].m)){ if(!MAIN.includes(m)) continue; const nw=(v[m]||0)+w*add*fq, sess=L.items.reduce((a,x)=>a+(exOf(x).m[m]||0)*x.sets,0)+w*add;
    if(w>=1) gains.push([m,nw]);
    if(nw>LIM.cap) block=`${mName(m)} would reach ${fmt(nw)} sets a week. Past ${LIM.cap}, recovery can't keep up and growth stops improving, so Spotter stops here.`;
    else if(sess>LIM.sessCap&&!block) block=`That's ${fmt(sess)} sets for ${mLow(m)} in one ${L.name} session. After about 10 in one workout, extra sets mostly just tire you out. Another day works better.`;
    else if(nw>topT(m)&&!warn) warn=`${mName(m)} would be at ${fmt(nw)} a week, well above its ${fmt(tgt(m))}-set target.`; }
  return {block,warn,fq,gains}; }

/* ---------- the coach's read on a change, and its suggested fix for one muscle ---------- */
// compare weekly sets before and after a change and say plainly whether it's a good idea
function judge(b,a){ const ch=MAIN.filter(k=>Math.abs((a[k]||0)-(b[k]||0))>.2); if(!ch.length) return '';
  const txt=k=>`${mLow(k)} ${fmt(b[k]||0)} → ${fmt(a[k]||0)}`, up=k=>(a[k]||0)>(b[k]||0), lagB=lagging(b), lagA=lagging(a);
  const over=ch.filter(k=>(a[k]||0)>LIM.max&&up(k)), dropped=ch.filter(k=>(a[k]||0)<.75&&(b[k]||0)>=.75), lag=ch.filter(k=>lagA.includes(k)&&!lagB.includes(k)), high=ch.filter(k=>(a[k]||0)>topT(k)&&up(k));
  const hit=ch.filter(k=>['on','above'].includes(tierOf(k,a[k]||0))&&!['on','above'].includes(tierOf(k,b[k]||0))), closer=ch.filter(k=>Math.abs((a[k]||0)-tgt(k))<Math.abs((b[k]||0)-tgt(k))-.2);
  if(over.length) return `That's a lot: ${listJoin(over.map(txt))}. Past ${LIM.max} a week, recovery can't keep up.`;
  if(dropped.length) return `${cap1(listJoin(dropped.map(txt)))}. Fine if that's on purpose; the add buttons bring it back.`;
  if(lag.length) return `${cap1(listJoin(lag.map(txt)))}, now below target. Fine if that's on purpose.`;
  if(hit.length) return `Nice: ${listJoin(hit.map(txt))}, now on target.`;
  if(high.length) return `${cap1(listJoin(high.map(txt)))}, above target. Good for a priority push.`;
  if(closer.length) return `Good: ${listJoin(closer.slice(0,3).map(txt))}, closer to target.`;
  return `Fine: ${listJoin(ch.slice(0,3).map(txt))}. ${cap1(TIERN[tierOf(ch[0],a[ch[0]]||0)].toLowerCase())}.`; }
// worth trimming: far above its target, or past about 20 a week even as a priority
const trimWorthy=(m,v)=> MAIN.includes(m)&&(heavyM(v).includes(m)||(v[m]||0)>Math.max(topT(m),isFocus(m)?22:20));
/* bring one muscle back into range and say where the time goes:
   too much: trim the sets that cost the least elsewhere, then spend the freed minutes on muscles under target;
   too little: add sets where they help most, and if a workout runs long, trim muscles that have sets to spare */
function rebalancePlan(m){
  const P=clone({loadouts:S.loadouts,week:wkTpl().days}), v=weekVol(P), before=clone(v), los=[...new Set(P.week.filter(x=>x&&P.loadouts[x]))];
  if(!los.length) return null;
  // your own recovery limits (RX): weekly sets for each muscle (more for a focus), and sets for one muscle in one workout
  const RR=RX(), F=(S.body.focus||[]).flatMap(f=>FOCUS[f]||[]), pri=k=>F.includes(k)||isFocus(k), top=k=>pri(k)? RR.topF: RR.top, fq=lo=>Math.max(1,freqOf(P,lo));
  // keep other muscles from dropping well below the plan's typical muscle
  const mid0=targets()._mid, flo=Math.max(2,mid0*.75), lowK=k=>(v[k]||0)<flo;
  const gd=S.gear.sets[S.gear.def], lim=limSet(), ops=new Map(), m0={}; for(const lo of los) m0[lo]=minsOf(P.loadouts[lo].items);
  const items=()=>los.flatMap(lo=>P.loadouts[lo].items.filter(x=>!exOf(x).warm&&!x._rm).map(it=>({lo,it})));
  const move=(lo,it,d)=>{ for(const [k,w] of Object.entries(exOf(it).m)) v[k]=(v[k]||0)+w*d*fq(lo); };
  const sess=(lo,k)=>P.loadouts[lo].items.filter(x=>!x._rm).reduce((a,x)=>a+(exOf(x).m[k]||0)*x.sets,0);
  const room=(lo,it,n)=>Object.entries(exOf(it).m).every(([k,w])=>!MAIN.includes(k)||((v[k]||0)+w*n*fq(lo)<=top(k)&&sess(lo,k)+w*n<=RR.sess));
  const rec=(lo,it,kind)=>{ const key=lo+':'+it.id; let o=ops.get(key); if(!o){ o={lo,id:it.id,ex:it.ex,from:it._new?0:it.sets,kind}; ops.set(key,o); } return o; };
  const fin=(o,it)=>{ o.to=it._rm?0:it.sets; if(it._new){ o.kind='new'; o.from=0; } };
  const cut=(lo,it)=>{ const o=rec(lo,it,'cut'); if(it.sets>1){ it.sets--; move(lo,it,-1); } else { move(lo,it,-1); it.sets=0; it._rm=1; } fin(o,it); };
  const add=(lo,it)=>{ const o=rec(lo,it,'add'); it.sets++; move(lo,it,1); fin(o,it); };
  const hard=(lo,it,n)=>Object.entries(exOf(it).m).every(([k,w])=>!MAIN.includes(k)||((v[k]||0)+w*n*fq(lo)<=LIM.cap&&sess(lo,k)+w*n<=LIM.sessCap));
  const best=(k,lo,avoid)=>Object.keys(EX).filter(x=>!EX[x].warm&&grpOn(x)&&!EX[x].nc&&(EX[x].m[k]||0)>=1&&!lim.has(x)&&avail(x,gd)&&!P.loadouts[lo].items.some(y=>y.ex===x&&!y._rm)&&(!avoid||(EX[x].m[avoid]||0)<=.25))
    .map(x=>[x,(EX[x].m[k]||0)-.15*Object.entries(EX[x].m).reduce((a,[mm,w])=>a+(mm===k?0:w),0)]).sort((a,b)=>b[1]-a[1]).map(x=>x[0])[0];
  // spend minutes in one workout on the muscles furthest under target (never on m itself)
  const spend=(lo,budget)=>{ let g=0; while(budget>1.2&&g++<20){ const need=MAIN.filter(k=>k!==m&&(v[k]||0)<top(k)-2).sort((p,q)=>(v[p]||0)-(v[q]||0)).slice(0,4); if(!need.length) break; let done=false;
      for(const k of need){ const c=P.loadouts[lo].items.filter(x=>!x._rm&&!exOf(x).warm&&(exOf(x).m[k]||0)>=1&&(exOf(x).m[m]||0)<=.25&&x.sets<5&&room(lo,x,1));
        if(c.length){ const it=c.sort((p,q)=>(exOf(q).m[k]||0)-(exOf(p).m[k]||0))[0]; add(lo,it); budget-=itemMin(Object.assign({},it,{sets:1})); done=true; break; }
        const ex=best(k,lo,m); if(ex){ const it=newItem(ex); it.sets=0; it._new=1; if(!room(lo,Object.assign({},it),2)) continue; P.loadouts[lo].items.push(it); add(lo,it); add(lo,it); budget-=itemMin(Object.assign({},it,{sets:2})); done=true; break; } }
      if(!done) break; } };
  const trim=(mm,target,keep)=>{ let g=0; while((v[mm]||0)>target&&g++<30){
      const c=items().filter(({lo,it})=>(exOf(it).m[mm]||0)>=.5&&!(keep&&(exOf(it).m[keep]||0)>=.5)&&Object.entries(exOf(it).m).every(([k,w])=>k===mm||!MAIN.includes(k)||w<.5||(v[k]||0)-w*fq(lo)>=flo))
        .map(({lo,it})=>({lo,it,sc:(exOf(it).m[mm]||0)*fq(lo)-(it.sets<=1?1.5:0)-(it.sets<=2?.3:0)})).sort((a,b)=>b.sc-a.sc);
      if(!c.length) break; cut(c[0].lo,c[0].it); } };
  const val=v[m]||0; let mode;
  if(trimWorthy(m,v)||(MAIN.includes(m)&&tierOf(m,val)==='above')){ mode='down'; const target= Math.min(pri(m)?20:18, Math.max(tgt(m)+2,tgt(m)*1.3)); let g=0;
    while((v[m]||0)>target&&g++<30){
      // never trim something that would leave another muscle short (that would only move the problem)
      const c=items().filter(({lo,it})=>(exOf(it).m[m]||0)>=.5&&Object.entries(exOf(it).m).every(([k,w])=>k===m||!MAIN.includes(k)||w<.5||(v[k]||0)-w*fq(lo)>=flo)).map(({lo,it})=>{ const f=fq(lo); let cost=0;
          for(const [k,w] of Object.entries(exOf(it).m)){ if(k===m||!MAIN.includes(k)) continue; const nv=(v[k]||0)-w*f; cost+= nv<flo? w*4: nv<mid0? w*2: (v[k]||0)>top(k)? -w*.6: w*.4; }
          return {lo,it,sc:(exOf(it).m[m]||0)*f-cost-(it.sets<=1?1.5:0)-(it.sets<=2?.3:0)}; }).sort((a,b)=>b.sc-a.sc);
      // once it's back under the ceiling, only keep trimming where it costs the rest of the body nothing
      if(!c.length||(c[0].sc<=0&&(v[m]||0)<=top(m))) break; cut(c[0].lo,c[0].it); }
    for(const lo of los){ const freed=m0[lo]-minsOf(P.loadouts[lo].items.filter(x=>!x._rm)); if(freed>1) spend(lo,freed); } }
  else if(lagging(v).includes(m)||tierOf(m,val)==='close'){ mode='up'; const target=Math.min(top(m),tgt(m)), hi0={}; for(const k of MAIN) hi0[k]=v[k]||0; let g=0;
    while((v[m]||0)<target&&g++<20){
      // prefer sets that don't push anything past its ceiling; allow it if the ceiling can be pulled back after
      // spread it out: up to 3 sets per exercise first, and give a workout with none of it its own exercise before going to 4 or 5
      const cap=n=>({lo,it})=>(exOf(it).m[m]||0)>=1&&it.sets<n;
      let c=items().filter(x=>cap(3)(x)&&room(x.lo,x.it,1));
      if(!c.length){ const lo=los.filter(l=>sess(l,m)<.99).sort((a,b)=>fq(b)-fq(a))[0], ex=lo&&best(m,lo); if(ex){ const it=newItem(ex); it.sets=0; it._new=1; if(hard(lo,it,2)){ P.loadouts[lo].items.push(it); add(lo,it); add(lo,it); continue; } } }
      if(!c.length) c=items().filter(x=>cap(5)(x)&&room(x.lo,x.it,1));
      if(!c.length) c=items().filter(x=>cap(5)(x)&&hard(x.lo,x.it,1));
      if(c.length){ const pk=c.sort((a,b)=>fq(b.lo)*(exOf(b.it).m[m]||0)-fq(a.lo)*(exOf(a.it).m[m]||0)||a.it.sets-b.it.sets)[0]; add(pk.lo,pk.it); continue; }
      const lo=los.slice().sort((a,b)=>sess(a,m)-sess(b,m))[0], ex=best(m,lo); if(!ex) break; const it=newItem(ex); it.sets=0; it._new=1; P.loadouts[lo].items.push(it); add(lo,it); add(lo,it); }
    // anything this pushed past its ceiling gets trimmed back from its other sources
    for(const k of MAIN) if(k!==m&&(v[k]||0)>top(k)&&(v[k]||0)>hi0[k]-.01) trim(k,Math.max(top(k)-2,hi0[k]>top(k)?(pri(k)?18:16):top(k)),m);
    // keep each workout about as long as it was: trim muscles with sets to spare
    for(const lo of los){ let g2=0; while(minsOf(P.loadouts[lo].items.filter(x=>!x._rm))>m0[lo]+3&&g2++<12){
        const c=P.loadouts[lo].items.filter(x=>!x._rm&&!exOf(x).warm&&x.sets>2&&(exOf(x).m[m]||0)<.5&&Object.entries(exOf(x).m).every(([k,w])=>!MAIN.includes(k)||w<.5||(v[k]||0)-w*fq(lo)>=Math.max(flo,tgt(k)+1)));
        if(!c.length) break; cut(lo,c.sort((p,q)=>q.sets-p.sets)[0]); } } }
  else return {m,mode:'ok',ops:[],before,after:v};
  const out=[...ops.values()].filter(o=>o.to!==o.from).map(o=>{ const ex=EX[o.ex], main=Object.entries(ex.m).filter(([k,w])=>MAIN.includes(k)&&w>=.5).map(([k])=>k);
    o.why= o.to<o.from? (main.includes(m)&&mode==='down'? `Trims ${mLow(m)}${main.length>1?`; ${mList(main.filter(k=>k!==m))} ${vb(main.filter(k=>k!==m),'stays','stay')} at ${main.filter(k=>k!==m).map(k=>fmt(v[k]||0)).join(' and ')}`:''}.`: `Frees time; ${mList(main)} still ${main.map(k=>fmt(v[k]||0)).join(' and ')} a week.`)
      : `Puts the time toward ${mList(main.filter(k=>k===m||lagging(before).includes(k)).length? main.filter(k=>k===m||lagging(before).includes(k)): main)}, now ${main.map(k=>`${fmt(v[k]||0)}`).join(' and ')} a week.`;
    return o; });
  const mins={}; for(const lo of los) mins[lo]=[m0[lo],minsOf(P.loadouts[lo].items.filter(x=>!x._rm))];
  return {m,mode,ops:out,before,after:v,mins}; }
const tierTag=(k,x)=>{ const t=tierOf(k,x); return `<em class="tier t-${t}">${TIERN[t]}</em>`; };
function rebalanceBox(m){ const rb=rebalancePlan(m); if(!rb) return '';
  const val=rb.before[m]||0;
  // a muscle somewhat over target (glutes from squats and deadlifts, say) is fine as it is: no box
  if(rb.mode==='ok'||(rb.mode==='down'&&!trimWorthy(m,rb.before))) return '';
  if(!rb.ops.length) return rb.mode==='down'&&!trimWorthy(m,rb.before)? '': `<div class="ins">${ico('spark')}<div><b>${rb.mode==='down'?'Every set here does double duty':'No easy room right now'}</b><span>${rb.mode==='down'?`These sets also train other muscles, so trimming would just move the gap. Lower one a set at a time below and watch the numbers.`:`Adding ${mLow(m)} would overload something else. A longer workout or one more day would make room.`}</span></div></div>`;
  const ch=MAIN.filter(k=>Math.abs((rb.after[k]||0)-(rb.before[k]||0))>.2).sort((a,b)=>a===m?-1:b===m?1:0);
  const res=ch.map(k=>`<li><span>${esc(mName(k))}</span><b>${fmt(rb.before[k]||0)} → ${fmt(rb.after[k]||0)}</b>${tierTag(k,rb.after[k]||0)}</li>`).join('');
  const tm=Object.entries(rb.mins).filter(([,x])=>Math.abs(x[1]-x[0])>=1).map(([lo,x])=>`${S.loadouts[lo].name} ${x[0]} → ${x[1]} min`);
  const opt=rb.mode==='down'&&!trimWorthy(m,rb.before);
  return `<div class="fix ${rb.mode}"><div class="fixh">${ico(rb.mode==='down'?'spark':'up')}<div><b>${rb.mode==='down'? (opt?'Want a more even week?':`A better use of ${mLow(m)} time`): `An easy way to give ${mLow(m)} more`}</b><span>${rb.mode==='down'? (opt?`Optional. These moves shift a few ${mLow(m)} sets to muscles below target:`:`${mName(m)} ${vb(m,'gets','get')} far more than ${vb(m,'its','their')} ${fmt(tgt(m))}-set target. Same minutes, spread wider:`): `Here's the easiest way there:`}</span></div></div>
    ${chgList(rb.ops,true,'remove','bal')}<ul class="nums res">${res}</ul><p class="note">${tm.length? esc(tm.join(' · ')): 'Workouts stay about the same length.'}</p>
    <button class="btn sm go" data-act="balall" data-m2="${m}">Use all of these</button></div>`; }
// a word on each source: is it a good place to trim or add?
function srcTag(m,r,v){ if(!r.item||!r.lo||!MAIN.includes(m)) return ''; const f=Math.max(1,freqOf({week:wkTpl().days},r.lo)), ex=EX[r.ex], val=v[m]||0;
  const flo=Math.max(2,targets()._mid*.75);
  if(trimWorthy(m,v)){ const hurts=Object.entries(ex.m).filter(([k,w])=>k!==m&&MAIN.includes(k)&&w>=.5&&(v[k]||0)-w*f<flo).map(([k])=>k);
    return hurts.length? `<small class="stag warn">Also your ${esc(mList(hurts))} work</small>`: `<small class="stag ok">Good place to trim</small>`; }
  if(lagging(v).includes(m)||tierOf(m,val)==='close'){ const pushes=Object.entries(ex.m).filter(([k,w])=>k!==m&&MAIN.includes(k)&&w>=.5&&(v[k]||0)+w*f>topT(k)).map(([k])=>k);
    return pushes.length? `<small class="stag warn">Also pushes ${esc(mList(pushes))} well above target</small>`: (ex.m[m]||0)>=1? `<small class="stag ok">Good place to add a set</small>`: ''; }
  return ''; }

/* even out the week being looked at: the same leveling a new plan gets, aimed at your targets. Workouts keep their
   length (or your usual minutes, if that's longer), and only sets move, plus an exercise for a muscle nothing trains */
let EVC={k:'',v:null};
function evenPlan(){ const Tw=wkTpl(), los=[...new Set(Tw.days.filter(x=>x&&S.loadouts[x]))]; if(!los.length) return null;
  const k=JSON.stringify([Tw.days,los.map(lo=>S.loadouts[lo].items),TGTK,S.body.focus,S.prof.exp,S.gear.def]); if(EVC.k===k) return EVC.v;
  const P={loadouts:clone(Object.fromEntries(los.map(lo=>[lo,S.loadouts[lo]]))),week:Tw.days.slice()}, before=weekVol(P), m0={}; for(const lo of los) m0[lo]=minsOf(P.loadouts[lo].items);
  const g=S.gear.sets[Tw.gear]||S.gear.sets[S.gear.def], F=(S.body.focus||[]).flatMap(f=>FOCUS[f]||[]);
  const log=levelWeek(P,{F,newer:S.prof.exp==='new',g,lim:limSet(),cap:lo=>Math.max(S.prof.mins-blockMins(S.prof.mins),m0[lo]),aim:m=>tgt(m),keepTheme:['bro','custom'].includes(S.prof.split)});
  const after=weekVol(P), fixed=MAIN.filter(m=>!onT(m,before)&&onT(m,after)), mins={}; for(const lo of los) mins[lo]=[m0[lo],minsOf(P.loadouts[lo].items)];
  const changed=new Set(log.map(x=>x.lo+x.ex)).size;
  return EVC={k,v:{P,los,log,before,after,fixed,still:shortOf(after),changed,mins}}, EVC.v; }
/* the headline over the planner: what the week gives you against your targets, and one clear next step when something's short */
function weekInsights(v){ const s=weekSummary(v), Tw=wkTpl(), cw=wkStart(todayISO()), W= tplFor(cw).id===Tw.id? weekPicture(cw): null;
  // this calendar week, when it uses this plan and isn't going exactly to plan: what the missed or changed days do to the targets
  const live= W&&W.differs? `<div class="ins live">${ico('cal')}<div><b>How this week is going: ${W.ls.on===12?'all 12 muscle groups still reach their weekly target':`${W.ls.on} of 12 muscle groups reach their weekly target`}</b><span>${esc(weekLine(W))}</span></div></div>`: '';
  const head=`<div class="ins ${s.short.length?'':'good '}big">${ico(s.short.length?'spark':'check')}<div><b>Your plan: ${esc(s.head.charAt(0).toLowerCase()+s.head.slice(1))}</b><span>${esc(s.tline)}</span></div></div>`+live;
  if(!s.short.length) return head;
  const ev=evenPlan();
  if(ev&&ev.fixed.length){ const lo=Object.values(ev.mins).some(([a,b])=>b>a+1);
    return head+`<div class="ins">${ico('spark')}<div><b>${esc(s.stext)}</b><span>Spotter can even out ${esc(Tw.name)} so ${ev.fixed.length===s.short.length? (s.short.length===1?'it reaches':'they all reach'): `${mList(ev.fixed)} ${ev.fixed.length===1?'reaches':'reach'}`} target, by moving a few sets from muscles with extra.${lo?'':` Workouts stay about the same length.`}</span></div><button class="btn sm go" data-act="evenout">Even it out</button></div>`; }
  const z=s.short.filter(m=>(v[m]||0)<.75), why= z.length? gapWhy(z): '';
  return head+`<div class="ins">${ico('spark')}<div><b>${esc(s.stext)}</b><span>${why? `Nothing in your plan trains ${esc(mList(z))}${why}.`: `Your ${S.prof.days} ${S.prof.days===1?'day':'days'} × ${S.prof.mins} min ${S.prof.days===1?'is':'are'} already spread as evenly as ${S.prof.days===1?'it':'they'} can be. A few more minutes per workout, or another day, would cover ${s.short.length===1?'it':'them'}.`}</span></div><button class="btn sm" data-act="covm" data-m2="${s.short[0]}">See options</button></div>`; }
// muscles grouped the way people think about training them
const MGROUPS=[['push','Push',['chest','side_delts','triceps']],['pull','Pull',['lats','upper_back','rear_delts','biceps']],['legs','Legs',['quads','hamstrings','glutes','calves']],['core','Core',['abs']]];
// warm colour for a muscle, scaled to its own target so a short week still reads as full when it's on target
const heatFor=(val,t)=> val<.75? 'var(--mbase)': heat(Math.min(1,val/Math.max(2,t*1.6)));
/* the planner: a summary card, then one card per muscle group. Tap a muscle to change its sets, reps and weight, or add an exercise */
function coverageCard(Tw){ const plan=true, v=tplVol(Tw), prev=ui.covPrev, T=targets();
  const scale=Math.min(30,Math.max(4,T._top*2.2,...MAIN.map(m=>(v[m]||0)*1.08)));
  const row=m=>{ const main=MAIN.includes(m), val=v[m]||0, tt= main? tgt(m): 0, was=prev? (prev[m]||0): val, dl=val-was, t= main? tierOf(m,val): 'helper';
    return `<li class="srow t-${t}" id="cv-${m}" data-anchor="cv-${m}"><button class="srb" data-act="covm" data-m2="${m}">
      <span class="sr1"><b>${esc(mName(m))}</b>${isFocus(m)?'<small class="pri">priority</small>':''}<span class="sv">${fmt(val)}${main?`<small> / ${fmt(tt)}</small>`:'<small> sets</small>'}${Math.abs(dl)>.2?`<em class="dlt ${dl>0?'up':'down'}">${dl>0?'+':''}${fmt(dl)}</em>`:''}</span>${main? statusTag(t): ''}<i class="chev" aria-hidden="true">›</i></span>
      <span class="sbar"><i class="fill${Math.abs(dl)>.2?' anim':''}" style="--w:${Math.min(100,val/scale*100)}%;--w0:${Math.min(100,was/scale*100)}%;width:${Math.min(100,val/scale*100)}%"></i>${main?`<i class="tick" style="left:${Math.min(100,tt/scale*100)}%"></i>`:''}</span>
      </button></li>`; };
  const done=MAIN.filter(m=>(v[m]||0)>=.75).length, dsets=Math.round(MAIN.reduce((a,m)=>a+(v[m]||0),0));
  const sum=`<section class="card covsum" id="cov"><div class="covh">${ttl('chart','Is everything getting hit?','ac',`Every muscle across ${esc(Tw.name)}`)}</div>
    <div class="covg"><div class="smap${ui.covSel?' picked':''}">${bodySVG(v,20,ui.covSel,(m,val)=> ui.covSel&&m!==ui.covSel? 'var(--mbase)': heatFor(val,MAIN.includes(m)?tgt(m):T._mid))}<div class="dleg"><span>None</span><i></i><span>On target</span></div></div>
      <div class="covs">${ui.covSel? selPanel(ui.covSel,v): ''}${plan? weekInsights(v): `<div class="ins good big">${ico('up')}<div><b>${done} of 12 muscles trained so far</b><span>${dsets} sets logged this week, counted from the reps you entered.</span></div></div>`}
      <p class="note sm">${plan?'Tap a muscle below, or on the body, to change its sets, reps and weight, or to add an exercise.':'Switch to Planned to change anything.'}</p></div></div></section>`;
  const grp=MGROUPS.map(([k,n,ms])=>{ const on=ms.filter(m=>['on','above'].includes(tierOf(m,v[m]||0))).length, tot=ms.reduce((a,m)=>a+(v[m]||0),0);
    return `<section class="card mgrp g-${k}"><div class="mgh"><span class="gbadge">${n}</span><small>${fmt(tot)} sets · ${on} of ${ms.length} on target</small></div><ul class="slist">${ms.map(row).join('')}</ul></section>`; }).join('');
  return `${sum}<div class="mgroups">${grp}</div>
    <section class="card more"><details class="smaller"><summary>Smaller muscles</summary><ul class="slist">${OTHER.map(row).join('')}</ul></details>
    <details class="sup"><summary>How targets work</summary>
      <p>Spotter tracks <b>12 main muscle groups</b>: chest, lats, upper back, side delts, rear delts, biceps, triceps, abs, quads, hamstrings, glutes and calves. Smaller muscles like your forearms and traps (between your neck and shoulders) get worked along the way. Delts are the shoulder muscles, and the lats are the wide muscles down the sides of your back.</p>
      <p>Your <b>target</b> is what an evenly spread plan for your schedule gives each one. Right now: ${S.prof.days} days × ${S.prof.mins} min, about ${fmt(T._mid)} sets per muscle a week${(S.body.focus||[]).length?', a bit more for priorities':''}. Change days or minutes and the targets follow.</p>
      <p>Think of sets as the dose. Studies show muscle growth keeps going up with each hard set you do per week, until somewhere around 10 to 20 sets, where it levels off. A shorter week has a smaller target, and every set still builds muscle. Splitting a muscle's sets over two days builds a bit more than doing them all at once, and after about 10 sets in one workout, extra sets mostly just tire the muscle out.</p>
      <p>A set counts when it's hard: you finish it with only 0 to 3 good reps left. The muscle doing the main work gets 1 set. A muscle that only helps, like your triceps on a bench press, gets half a set.</p>
      <p class="srcs">Sources: Schoenfeld, Ogborn and Krieger 2017, weekly volume dose-response (Journal of Sports Sciences). Pelland et al. 2024, volume and frequency meta-regression (SportRxiv). Schoenfeld et al. 2016, training frequency meta-analysis (Sports Medicine).</p></details></section>`; }
// the muscle you tapped on the body: what it is, how it's doing, and a way in
function selPanel(m,v){ const main=MAIN.includes(m), val=v[m]||0, T=main?tgt(m):0, t=main?tierOf(m,val):'helper', g=GRP(m), sc=Math.max(4,T*2,val*1.1);
  return `<div class="selp g-${g}"><div class="selh"><span class="gbadge">${GRPN[g]}</span><b>${esc(mName(m))}</b>${main?statusTag(t):''}<button class="iconb sm" data-act="covclr" aria-label="Clear selection">${PM('x')}</button></div>
    <p class="selv"><b>${fmt(val)}</b>${main?` of ${fmt(T)} target sets a week`:' sets a week, as a helper'}</p>
    <span class="sbar"><i class="fill" style="width:${Math.min(100,val/sc*100)}%"></i>${main?`<i class="tick" style="left:${Math.min(100,T/sc*100)}%"></i>`:''}</span>
    <button class="btn sm" data-act="covm" data-m2="${m}">See and change ${esc(mLow(m))}</button></div>`; }
// on target shows a quiet check; everything else gets a labelled pill, so the exceptions are what stand out
const statusTag=t=> t==='on'? `<span class="okmark" title="On target">${ico('check')}</span>`: `<em class="tier t-${t}">${TIERN[t]}</em>`;
/* one muscle in a sheet: where its sets come from (direct work first, then helpers), change any of them, or add an exercise */
function openMuscle(m){ ui.msheet=m; ui.covOpen=m; ui.covSel=m; const shin=$('#sheet .shin'); if(!$('#sheet').hidden&&shin&&$('.msheet',shin)){ morphHTML(shin,muscleSheet(m)); shin.scrollTop=0; return; } openSheet(muscleSheet(m)); }
function muscleSheet(m){ const Tw=wkTpl(), v=tplVol(Tw), st=muscleWeek(m,Tw), gd=S.gear.sets[S.gear.def], lim=limSet(), main=MAIN.includes(m), g=GRP(m);
  const val=st.week, T=main? tgt(m): 0, t=main? tierOf(m,val): 'helper', done=0, sc=Math.max(4,T*2,val*1.1);
  const head=`<div class="mh1"><span class="gbadge">${GRPN[g]}</span><h2>${esc(mName(m))}</h2><button class="btn ghost sm" data-act="close">Done</button></div>
    <div class="mhead"><div class="mmap">${bodySVG({},20,m,k=> k===m? 'var(--gc)': 'var(--mbase)')}</div><div class="mstat">
    <div class="mh2"><b class="big">${fmt(val)}</b><span>${main?`of ${fmt(T)} target sets a week`:'sets a week, as a helper'}</span>${main?`<em class="tier t-${t}">${TIERN[t]}</em>`:''}</div>
    <span class="sbar"><i class="fill" style="width:${Math.min(100,val/sc*100)}%"></i>${main?`<i class="tick" style="left:${Math.min(100,T/sc*100)}%"></i>`:''}</span>
    <ul class="mchips"><li>${ico('clock')}${plural(st.days,'day')}</li><li>${ico('flame')}up to ${fmt(st.maxS)} in one session</li>${done?`<li>${ico('check')}${fmt(done)} done so far</li>`:''}</ul></div></div>`;
  const notes=muscleVerdict(m,st,v).map(([k,x])=>`<div class="ins ${k==='good'?'good':k==='warn'?'warn':''}">${ico(k==='good'?'check':k==='warn'?'flame':'spark')}<div><span class="lone">${esc(x)}</span></div></div>`).join('');
  const step=(act,id,val2,lab,dn,up)=>`<span class="stp"><button data-act="${act}" data-id="${id}" data-d="-1" aria-label="${dn}">${PM(-1)}</button><output>${val2}</output><button data-act="${act}" data-id="${id}" data-d="1" aria-label="${up}">${PM(1)}</button><small>${lab}</small></span>`;
  const srcRow=r=>{ const it=r.item, ex=EX[r.ex], L=r.lo&&S.loadouts[r.lo], wt= it&&it.wt!=='bw'? fmt(toU(+it.wt)): it&&wtOptions(it).length>1? 'BW': null;
    return `<li class="src" data-anchor="src-${m}-${r.id}"><div class="srh"><span class="athumb sm">${figSVG(r.ex,1)}</span><div><b>${esc(ex.name)}</b>
        <span class="srm">${L?`<span class="wkp k-${LOKIND(L.name)}">${esc(L.name)}</span>`:`<span class="wkp">Extra</span>`}<span>${esc(r.days.join(', '))}</span><span class="cnt">${fmt(r.tot)} a week</span></span>${srcTag(m,r,v)}</div></div>
      ${it?`<div class="eds">${step('covset',r.id,it.sets,'sets',it.sets<=1?'Remove':'One set less','One set more').replace(`data-d="-1" aria-label="Remove">${PM(-1)}`,`data-d="-1" aria-label="Remove">${PM('x')}`)}${ex.type==='time'? step('covrep',r.id,tLen(it.sec),'time','Less time','More time'): step('covrep',r.id,it.reps,'reps','One rep less','One rep more')}${wt!=null? step('covwt',r.id,wt,unit(),'Lighter','Heavier'): ''}</div>`:''}</li>`; };
  const direct=st.src.filter(r=>r.w>=1), helps=st.src.filter(r=>r.w<1);
  const srcs= st.src.length? `${direct.length?`<h4 class="sec"><span class="role r1">Works it directly</span><small>${fmt(direct.reduce((a,r)=>a+r.tot,0))} sets</small></h4><ul class="msrc">${direct.map(srcRow).join('')}</ul>`:''}
      ${helps.length?`<h4 class="sec"><span class="role r2">Also helps</span><small>${fmt(helps.reduce((a,r)=>a+r.tot,0))} sets, counted at half</small></h4><ul class="msrc">${helps.map(srcRow).join('')}</ul>`:''}`
    : `<p class="note">Nothing in this week's plan trains ${esc(mLow(m))} yet.</p>`;
  const cands= main? Object.keys(EX).filter(k=>!EX[k].warm&&grpOn(k)&&!EX[k].nc&&(EX[k].m[m]||0)>=1&&!lim.has(k)&&avail(k,gd))
      .map(k=>[k,(EX[k].m[m]||0)-.15*Object.entries(EX[k].m).reduce((a,[mm,w])=>a+(mm===m?0:w),0)]).sort((a,b)=>b[1]-a[1]).slice(0,4).map(x=>x[0]): [];
  const los=[...new Set(wkTpl().days.filter(x=>x&&S.loadouts[x]))], base= S.prof.exp==='new'? 2: 3;
  const addList= cands.length? `<ul class="madd">${cands.map(k=>{
      const btns=los.map(lo=>{ const L=S.loadouts[lo], has=L.items.find(x=>x.ex===k), n= has? 1: base, e=addEffect(k,lo,n,v);
        return `<button class="chip sm${e.block?' blocked':''}" data-act="covadd" data-ex="${k}" data-lo="${lo}"${e.block?` data-why="${esc(e.block)}"`:''}><span class="lk k-${LOKIND(L.name)}"></span>${esc(L.name)}<small>+${n}</small>${e.warn&&!e.block?'<i class="wdot" title="Pushes something above target"></i>':''}</button>`; }).join('');
      return `<li data-anchor="add-${m}-${k}"><span class="athumb sm">${figSVG(k,1)}</span><div><b>${esc(EX[k].name)}</b><small>${esc(worksTxt(EX[k]))}</small><div class="chips">${btns||'<span class="note">Add a workout to your week first.</span>'}</div></div></li>`; }).join('')}</ul>`
    : main? `<p class="note">Nothing you can do with ${esc(gd.name)} works this muscle directly yet.</p>`: '';
  const needs= main&&['none','light','close'].includes(t);
  const add= !addList? '': needs? `<h4 class="sec"><span class="role r3">Add an exercise</span><small>tap a workout to add it there</small></h4>${addList}`
    : `<details class="addmore"><summary>${ico('plus')}Add another exercise</summary>${addList}</details>`;
  return `<div class="msheet g-${g}">${head}${notes}${rebalanceBox(m)}${srcs}${add}</div>`; }
/* the coach looks at how training is actually going and suggests changes */
// sets per workout the current plan asks for (so advice follows the plan as it is now, not as it was)
function planSetsPerWorkout(){ const ids=S.week.filter(x=>x&&S.loadouts[x]); if(!ids.length) return 0; return ids.reduce((a,x)=>a+setsOf(S.loadouts[x].items.filter(it=>!exOf(it).warm)),0)/ids.length; }
function adhereTips(ad){ const out=[], cur=S.prof.mins, ask=planSetsPerWorkout(), r5=x=>Math.round(x/5)*5;
  if(!ad||ad.trained<3||!ask) return out;
  const ratio=ad.perSession/ask, pct=Math.round(Math.min(1,ratio)*100);
  if(ratio<.8){ const T=Math.max(MINS.min,Math.min(cur-5,r5(cur*ratio)));
    if(T) out.push({h:'A plan that fits your sessions',t:`You're getting through about ${Math.round(ad.perSession)} sets a workout${ad.mins?` in ${ad.mins} minutes`:''}. A ${T}-minute plan covers every muscle in that time.`, w:'When a plan runs long, the last exercises get cut and those muscles miss out. A plan that fits lets you take every rep slowly and finish strong; one good rep beats a few rushed ones. Add sets any day you feel great.', b:`See a ${T}-minute plan`, k:'time', v:T}); }
  else if(ratio>=.97&&ad.setRate>=.95&&(ad.repRate==null||ad.repRate>=1)&&cur<90){ const T=Math.min(MINS.max,cur+15);
    out.push({h:"You're crushing it",t:`${pct}% of your sets done${ad.repRate?` and ${Math.round(ad.repRate*100)}% of your reps`:''}. A ${T}-minute plan would add sets where they help most.`, w:'More weekly sets build more muscle, up to about 20 per muscle. Going up a weight step works too.', b:`See a ${T}-minute plan`, k:'time', v:T}); }
  if(ad.repRate!=null&&ad.repRate<.85) out.push({h:'Reps running short',t:`About ${Math.round(ad.repRate*100)}% of the planned reps. One weight step lighter keeps every rep clean.`, w:'Sets count for growth when they end close to failure with good form. A lighter weight you can control for the full range does more than a heavy one you fight.'});
  if(ad.missed>=2&&ad.trained/ad.days<.7&&S.prof.days>2) out.push({h:'A week that fits your schedule',t:`${ad.trained} of ${ad.days} planned days done lately. A ${S.prof.days-1}-day plan covers the whole body on fewer days.`, b:`See a ${S.prof.days-1}-day plan`, k:'days', v:S.prof.days-1});
  return out; }
const tipsCard=tips=> tips.length? `<section class="tips">${tips.map(x=>`<div class="ins tip">${ico(x.k==='time'?'clock':x.k==='days'?'sun':'flame')}<div><b>${esc(x.h||'')}</b><span>${esc(x.t)}</span>${x.w?`<details class="why"><summary>Why</summary><p>${esc(x.w)}</p></details>`:''}</div>${x.b?`<button class="btn sm go" data-act="tip" data-k="${x.k}" data-v="${x.v}">${esc(x.b)}</button>`:''}</div>`).join('')}</section>`: '';

/* ---------- Muscles and Days ---------- */

const wchip=(T,ws)=>{ const src=ws? weekSource(ws): '', g=ws&&(S.weekGear[ws]||T.gear), gn=g&&g!==S.gear.def&&S.gear.sets[g]? S.gear.sets[g].name: '';
  return `<span class="wchip c-${T.c}"><i></i>${esc(T.name)}${src==='set'?'<small>set for this week</small>':src==='rotation'?'<small>from your rotation</small>':''}${gn?`<small>${ico('home')}${esc(gn)}</small>`:''}</span>`; };

/* where you stand: what you actually did over the last four weeks, against the plan (shown in Progress) */
function standCard(){ const today=todayISO(), w0=wkStart(today), ad=adherence(28);
  const past=[1,2,3,4].map(i=>addD(w0,-7*i)).filter(ws=>addD(ws,6)>=S.since), act={};
  for(const m of MKEYS) act[m]= past.length? past.reduce((a,ws)=>a+(wkDoneVol(ws)[m]||0),0)/past.length: 0;
  const ranked=MAIN.slice().sort((x,y)=>(act[y]||0)-(act[x]||0)), most=ranked.slice(0,3), least=ranked.slice(-3).reverse().filter(m=>(act[m]||0)<(act[most[2]]||0)*.6);
  const stand= ad&&ad.trained? `
      <div class="stmap"><div class="stbody">${bodySVG(act,Math.max(6,...MAIN.map(m=>act[m]||0)))}<div class="dleg"><span>Less</span><i></i><span>More</span></div></div>
        <div class="stl"><p><b>Worked the most</b>${esc(cap1(listJoin(most.map(mLow))))}</p>${least.length?`<p><b>Worked the least</b>${esc(cap1(listJoin(least.map(mLow))))}</p>`:'<p><b>Nicely even</b>Every main muscle got a fair share.</p>'}</div></div>
      <p class="note">${Math.round(ad.overall*100)>=90?`You're doing what the plan asks, so you get everything it's built for.`:`You're getting through about ${Math.round(ad.overall*100)}% of the plan, and every bit counts. A plan that fits what you actually do keeps every muscle covered.`}</p>`
    : '<p class="note">Log a few workouts and this fills in with which muscles are getting the most work, and which could use more.</p>';
  return `<section class="card">${ttl('chart','Muscle balance','good','What you trained over the last four weeks')}${stand}</section>`; }
/* ---------- Month: the overview ---------- */
function weekStrip7(days){ return `<span class="w7">${DOW.map((n,i)=>{ const L=days[i]&&S.loadouts[days[i]]; return `<i class="k-${L?LOKIND(L.name):'rest'}" title="${esc(DAYS[i])}: ${esc(L?L.name:'Rest')}"><b>${n[0]}</b></i>`; }).join('')}</span>`; }

/* one calendar week: which of your weeks it uses, and what equipment */
function openWeek(ws){ const T=tplFor(ws), src=weekSource(ws), seq=S.rot.seq.filter(x=>S.weeks[x]), rotT=(()=>{ const k=S.weekSet[ws]; delete S.weekSet[ws]; const r=tplFor(ws); if(k) S.weekSet[ws]=k; return r; })(), wg=S.weekGear[ws]||'';
  openSheet(`<div class="shh"><h2>Week of ${esc(nice(ws,{month:'long',day:'numeric'}))}</h2><button class="btn ghost sm" data-act="close">Close</button></div>
    <p class="lbl">Which week</p><div class="optl">
      <button class="opt${src!=='set'?' on':''}" data-act="wkset" data-ws="${ws}" data-w=""><span class="rad" aria-hidden="true"></span><span><b>${seq.length>1?'Follow the rotation':'Your main week'}</b><small>${esc(rotT.name)}</small></span></button>
      ${Object.values(S.weeks).map(W=>`<button class="opt${src==='set'&&T.id===W.id?' on':''}" data-act="wkset" data-ws="${ws}" data-w="${W.id}"><span class="rad" aria-hidden="true"></span><span><b class="wtn c-${W.c}"><i></i>${esc(W.name)}</b>${weekStrip7(W.days)}</span></button>`).join('')}</div>
    <p class="lbl">Equipment this week</p><div class="chips">
      <button class="chip" data-act="wkgear" data-ws="${ws}" data-g="" aria-pressed="${!wg}">${T.gear&&S.gear.sets[T.gear]?`${esc(S.gear.sets[T.gear].name)} (from ${esc(T.name)})`:`Your default (${esc(S.gear.sets[S.gear.def].name)})`}</button>
      ${Object.values(S.gear.sets).map(x=>`<button class="chip ico" data-act="wkgear" data-ws="${ws}" data-g="${x.id}" aria-pressed="${wg===x.id}">${ico(x.icon||'custom')}${esc(x.name)}</button>`).join('')}</div>
    <p class="note">Only this week changes, and workouts adjust to the equipment on their own. On any day, Today can still switch equipment.</p>
    <div class="lrow"><button class="btn ghost" data-act="tplopen" data-w="${T.id}">Edit ${esc(T.name)}</button><button class="btn ghost" data-act="tpldupfor" data-w="${T.id}" data-ws="${ws}">Copy ${esc(T.name)} just for this week</button></div>`); }
/* one of your weeks: its days, its equipment, and copies */

/* ---------- one day: workout, time, exercises and loadout for that day only ---------- */
function openDay(dt){
  const r=planOf(dt), items=itemsFor(dt), def=tplFor(wkStart(dt)).days[dowOf(dt)], sel=S.overrides[dt]? (S.overrides[dt].lo||'rest'): '', g=gearOf(dt), mod=S.mods[dt]||{};
  const opt=(v,lab,sub)=>`<button class="opt${sel===v?' on':''}" data-act="setday" data-d2="${dt}" data-v="${v}"><span class="rad" aria-hidden="true"></span><span><b>${esc(lab)}</b>${sub?`<small>${esc(sub)}</small>`:''}</span></button>`;
  const skipped= r.L? r.L.items.filter(it=>mod[it.id]&&mod[it.id].skip): [];
  const changed= S.mods[dt]||S.subs[dt]||S.extra[dt]||S.gearDay[dt]||S.overrides[dt];
  openSheet(`<div class="shh"><h2>${nice(dt,{weekday:'long',month:'long',day:'numeric'})}</h2><button class="btn ghost sm" data-act="close">Close</button></div>
    ${dt===todayISO()&&r.L? `<div class="zrows">${chevRow('data-act="rough"','How\'s today going?',roughOf(dt)? ROUGH[roughOf(dt)].n: 'Low on energy, a long shift')}</div>`: ''}<p class="lbl">Workout</p><div class="optl">${opt('','Usual plan',def?S.loadouts[def].name:'Rest')}${Object.values(S.loadouts).map(L=>opt(L.id,L.name,'')).join('')}${opt('rest','Rest','')}</div>
    ${r.L?`<label class="tgl"><input type="checkbox" data-act="daylight" data-d2="${dt}"${r.light?' checked':''}><span><b>Light day</b><small>2 sets per exercise</small></span></label>
      <p class="lbl">Time this day <small>about ${minsOf(items)} min now</small></p>${minsSlider('day',ui.dayT||minsOf(items),` data-d2="${dt}"`)}
      ${ui.dayT? timePreview(timePlan(dt,ui.dayT)).replace('data-act="applyT"',`data-act="applyT" data-d2="${dt}"`).replace('Use this for today','Use this for this day'): ''}
      <p class="lbl">Exercises</p><ol class="tlist">${items.map(it=>`<li><span><b>${esc(exOf(it).name)}</b><small>${esc(rxTxt(it))}${it.auto?' · swapped for your equipment':''}</small></span>${exOf(it).warm?'':`<button class="btn sm ghost" data-act="skipday" data-d2="${dt}" data-id="${it.id}">Skip</button>`}</li>`).join('')}</ol>
      ${skipped.length?`<p class="note">Skipped this day: ${skipped.map(it=>`${esc(exOf(it).name)} <button class="btn xs ghost" data-act="unskip" data-d2="${dt}" data-id="${it.id}">Bring back</button>`).join(' ')}</p>`:''}
      <p class="lbl">Equipment</p><div class="optl">${Object.values(S.gear.sets).map(x=>`<button class="opt${x.id===g.id?' on':''}" data-act="gearday" data-d2="${dt}" data-g="${x.id}">${loIcon(x,'sm')}<span><b>${esc(x.name)}</b><small>${esc(gearSum(x))}</small></span>${x.id===S.gear.def?'<em>default</em>':''}</button>`).join('')}</div>
      <div class="lrow"><button class="btn go" data-act="openday" data-d2="${dt}">Open this workout</button></div>`:'<p class="note">Rest day. Pick a workout above to train anyway.</p>'}
    ${changed?`<div class="lrow"><button class="btn ghost danger" data-act="reset" data-d2="${dt}">${ui.confirm==='reset'+dt?'Tap again to reset this day':'Reset this day to the plan'}</button></div>`:''}`);
}
