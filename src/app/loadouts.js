/* ---------- Loadouts: like custom classes. Pick one from the list, see what's in it, change it, equip it. ---------- */
// every move in the app, the same number the Exercises page shows: lifts, cardio, warm-ups, stretches and recovery
const CATALOG=()=>Object.keys(EX);
const unlocks=g=>CATALOG().filter(k=>avail(k,g)).length;
const SLOT_GROUPS=[
  ['Free weights & bars',['db','barbell','ez_bar','kettlebell','bands']],
  ['Racks, benches & calisthenics',['bench','rack','smith','pullup','dip_bar','landmine','rings','parallettes','sliders','chair','table','step','barre']],
  ['Cables & machines',['cable','lat_pull','chest_mach','shoulder_mach','row_mach','leg_press','leg_ext_curl','calf_mach','hip_abd','back_ext']],
  ['Cardio & turf',['out','treadmill','stair_climber','elliptical','bike','rower','skierg','sled','ropes','rope']],
  ['Recovery tools',['foam_roller','massageball','massagegun']],
  ['Spa and pool',['sauna','steam','coldplunge','tub','pool']]];
// pieces no move uses yet, read from the catalog so it can't go stale
const USED_GEAR=new Set(Object.keys(EX).flatMap(k=>[...((NEED[k]||{}).need||[]).flat(),(NEED[k]||{}).load||''])), SOON=new Set(EQUIP.map(x=>x[0]).filter(k=>!USED_GEAR.has(k)&&!REC_GEAR.includes(k)&&k!=='db'&&!EQ_ALIAS.some(a=>a.includes(k)&&a.some(z=>USED_GEAR.has(z)))));
const isOne=(g,w)=>(g.one||[]).some(o=>Math.abs(o-w)<.01);
function dbSummary(g){ if(!(g.has.db&&g.db.length)) return 'None'; const pr=g.db.filter(w=>!isOne(g,w)), on=g.db.filter(w=>isOne(g,w));
  return [pr.length? `${pr.map(w=>fmt(toU(w))).join(', ')} ${unit()} pairs`: '', on.length? `just one ${on.map(w=>fmt(toU(w))).join(', ')} ${unit()}`: ''].filter(Boolean).join(', '); }
function loIcon(g,cls){ return `<span class="loi${cls?' '+cls:''}">${ico(g.icon||'custom')}</span>`; }
// what today's workout would look like with loadout g
function loPreview(g,d){ const r=planOf(d); if(!r.L) return null; const keep=S.gearDay[d], keepGen=S.gen[d], p=S.progress[d], started=!!(p&&logCount(p));
  const before=work(itemsFor(d));
  if(g.id===S.gear.def) delete S.gearDay[d]; else S.gearDay[d]=g.id;
  if(!started) delete S.gen[d];
  GENV++; const after=work(itemsFor(d));
  if(keep) S.gearDay[d]=keep; else delete S.gearDay[d];
  if(keepGen) S.gen[d]=keepGen; else delete S.gen[d];
  GENV++;
  const ch=[], matched=new Set();
  for(let i=0;i<before.length;i++){ const b=before[i];
    let a=after.find(x=>x.id===b.id)||after.find((x,j)=>!matched.has(j)&&topM(x.ex)===topM(b.ex))||(after[i]&&!matched.has(i)? after[i]: null);
    if(a) matched.add(after.indexOf(a));
    if(!a) ch.push(['out',`${EX[b.ex].name} is skipped`,'Nothing here works the same muscles.']);
    else if(a.ex!==b.ex) ch.push(['swap',`${EX[b.ex].name} → ${EX[a.ex].name}`,`Upgraded or matched for ${g.name}.`]);
    else if(a.wt!==b.wt) ch.push(['wt',`${EX[a.ex].name}: ${b.wt==='bw'?'no weight':wDisp(+b.wt)} → ${a.wt==='bw'?'no weight':wDisp(+a.wt)}`, exOf(a).type==='reps'&&a.reps!==b.reps? `Reps adjusted to ${a.reps} so the effort stays about the same.`: 'Snapped to a weight you have.']); }
  return {name:r.L.name,ch}; }
// the pieces of a loadout as tiles; P is the action prefix ('lo' for a saved loadout, 'su' during setup)
function slotsHTML(g,P,dbOpen,cards){
  const slot=k=>{ const on=hasEq(g,k), isDb=k==='db';
    return `<button class="slot${on?' on':''}${isDb&&dbOpen?' open':''}" data-act="${P}${isDb?'db':'tog'}" data-v="${k}" aria-pressed="${on}"${isDb?` aria-expanded="${!!dbOpen}"`:''}>${ico(EQ_IC[k]||k)}<span><b>${esc(EQN[k])}</b><small>${isDb? esc(dbSummary(g)): on? (SOON.has(k)?'Have it · moves coming soon':'Have it'): 'Not here'}</small></span>${isDb?'<i class="chev" aria-hidden="true">›</i>':`<i class="tick" aria-hidden="true">${on?ico('check'):''}</i>`}</button>`; };
  const list=S.unit==='kg'? DB_KG: DB_LB, own=g.db.map(w=>toU(w)), oneU=(g.one||[]).map(w=>toU(w));
  // each weight: tap once for a pair, again if you have just one, again to take it off
  const st=w=> !own.some(o=>Math.abs(o-w)<.01)? 0: oneU.some(o=>Math.abs(o-w)<.01)? 1: 2;
  const dbEdit= dbOpen? `<div class="dbpick"><p class="lbl">Tap each dumbbell weight you have (${unit()})<small>Once for a pair, twice if you have just one</small></p>
    <div class="chips wts">${[...new Set(list.concat(own.filter(w=>!list.includes(w))))].sort((a,b)=>a-b).map(w=>{ const k=st(w); return `<button class="chip dbw${k===1?' one':''}" data-act="${P}wt" data-v="${w}" aria-pressed="${k>0}" aria-label="${fmt(w)} ${unit()}: ${k===2?'a pair':k===1?'just one':'not owned'}">${fmt(w)}${k?`<small>${k===2?'pair':'one'}</small>`:''}</button>`; }).join('')}</div>
    ${g.one&&g.one.length?`<p class="note">Moves that need a dumbbell in each hand use only your pairs. Moves with one dumbbell, like goblet squats and one-arm rows, can use every weight.</p>`:''}
    <div class="inl"><input id="${P}wnum" type="number" inputmode="decimal" placeholder="Other weight" aria-label="Add another weight"><button class="btn sm ghost" data-act="${P}wadd">Add</button>${g.db.length?`<button class="btn sm ghost" data-act="${P}wclr">None here</button>`:''}</div></div>`: '';
  return SLOT_GROUPS.map(([h,ks])=> cards? `<section class="card"><h3>${h}</h3><div class="slots">${ks.map(slot).join('')}</div>${ks.includes('db')?dbEdit:''}</section>`
    : `<p class="lbl">${h}</p><div class="slots">${ks.map(slot).join('')}</div>${ks.includes('db')?dbEdit:''}`).join(''); }
// toggling a piece or a weight on a loadout object
function slotEdit(g,a,t){ const v=t.dataset.v;
  if(a==='tog'){
    const on=!hasEq(g,v);
    if(on) g.has[v]=1; else delete g.has[v];
    for(const [k1,k2] of EQ_ALIAS) if(v===k1||v===k2){ if(on){ g.has[k1]=1; g.has[k2]=1; } else { delete g.has[k1]; delete g.has[k2]; } }
    if(MACH_KEYS.includes(v)){
      if(on) g.has.machines=1;
      else { if(g.has.machines&&!MACH_KEYS.some(m=>g.has[m])){ for(const m of MACH_KEYS) if(m!==v) g.has[m]=1; } if(!MACH_KEYS.some(m=>g.has[m])) delete g.has.machines; }
    }
  }
  else if(a==='wt'){ const lb=Math.round(fromU(+v)*100)/100, i=g.db.findIndex(w=>Math.abs(toU(w)-(+v))<.01); g.one=g.one||[]; const j=g.one.findIndex(w=>Math.abs(toU(w)-(+v))<.01);
    // not owned → a pair → just one → not owned
    if(i<0){ g.db.push(lb); g.db.sort((x,y)=>x-y); } else if(j<0) g.one.push(g.db[i]); else { g.db.splice(i,1); g.one.splice(j,1); } }
  else if(a==='wadd'){ const inp=t.parentNode.querySelector('input'), n=parseFloat(inp&&inp.value); if(n>0&&n<=(S.unit==='kg'?140:300)){ const lb=Math.round(fromU(n)*100)/100; if(!g.db.some(w=>Math.abs(w-lb)<.01)) g.db.push(lb); g.db.sort((x,y)=>x-y); } }
  else if(a==='wclr'){ g.db=[]; g.one=[]; }
  if(g.db.length) g.has.db=1; else delete g.has.db; }
function viewLoadouts(){
  const d=ui.date, eq=gearOf(d), sets=Object.values(S.gear.sets);
  if(!S.gear.sets[ui.loSel]) ui.loSel=eq.id; const g=S.gear.sets[ui.loSel], total=CATALOG().length, n=unlocks(g);
  const back=ui.loFrom&&VIEWS[ui.loFrom]? ui.loFrom: 'profile';
  const cards=sets.map(x=>`<button class="locls${x.id===g.id?' on':''}" data-act="losel" data-g="${x.id}" aria-pressed="${x.id===g.id}">${loIcon(x)}<b>${esc(x.name)}</b><small>${x.id===eq.id?'In use today':x.id===S.gear.def?'Usual':`${unlocks(x)} moves`}</small></button>`).join('')
    +(sets.length<8?`<button class="locls add" data-act="lonew"><span class="loi">${ico('plus')}</span><b>New set</b><small>From a template</small></button>`:'');
  const pv= g.id!==eq.id? loPreview(g,d): null;
  const pvHTML= pv? `<section class="card lopv"><h3>${d===todayISO()?'Today':esc(nice(d,{weekday:'long'}))} with ${esc(g.name)}</h3>${pv.ch.length? `<ul class="chg">${pv.ch.map(([k,a,b])=>`<li class="${k==='out'?'out':k==='swap'?'up':''}"><span class="cs" aria-hidden="true">${k==='out'?PM('x'):k==='swap'?'⇄':'≈'}</span><div><b>${esc(a)}</b><small>${esc(b)}</small></div></li>`).join('')}</ul>`: `<p class="note">${esc(pv.name)} works as planned with this loadout.</p>`}</section>`: '';
  return `<header class="phd lohd"><button class="backb" data-act="loback" data-v="${back}">${ico('back')}<span>${esc(cap1(back==='today'?'Today':back==='plan'?'Build':back==='exercises'?'Exercises':'Profile'))}</span></button><h1>Equipment</h1><p class="meta">One set for each place you train. Use one for a day and the workout adapts to it.</p></header>
  <div class="lolay"><div class="loclasses" role="list">${cards}</div>
    <div class="lodet">
      <section class="card lohero">${loIcon(g,'big')}<div class="lot"><input class="loname" id="loname" value="${esc(g.name)}" maxlength="24" aria-label="Equipment set name"><p class="meta">${g.id===eq.id?`<span class="pill">In use ${d===todayISO()?'today':esc(nice(d,{weekday:'short'}))}</span>`:''}${g.id===S.gear.def?'<span class="pill quiet">Usual</span>':''}</p></div>
        <div class="unl"><b>${n}<small>/${total}</small></b><span>moves unlocked<em>lifts, cardio, warm-ups and stretches</em></span><i class="meter"><i style="width:${n/total*100}%"></i></i></div>
        <div class="lrow">${g.id===eq.id? '': `<button class="btn mint" data-act="loequip">Use ${d===todayISO()?'today':'on '+esc(nice(d,{weekday:'long'}))}</button>`}${g.id===S.gear.def?'':'<button class="btn ghost" data-act="lodef">Make it my usual</button>'}</div></section>
      ${pvHTML}
      ${gearTipCard(g)}
      ${slotsHTML(g,'lo',ui.loDb,true)}
      <p class="note">${[...SOON].some(k=>g.has[k])?'':'Changes save as you go.'}</p>
      ${['home','custom','bw'].includes(g.icon)? '': `<label class="tgl"><input type="checkbox" data-act="gearown"${gearMine(g)?' checked':''}><span><b>I choose the gear here</b><small>Shows one idea at a time for this place</small></span></label>`}
      ${sets.length>1?`<button class="btn ghost danger" data-act="lodel">${ui.confirm==='lodel'?'Tap again to delete '+esc(g.name):'Delete this set'}</button>`:''}
    </div></div>`; }
function openNewLoadout(){
  openSheet(`<div class="shh"><h2>New equipment set</h2><button class="btn ghost sm" data-act="close">Close</button></div>
    <p class="note">Start from a template, then change anything.</p>
    <div class="tpls">${Object.entries(GEAR_PRESETS).map(([k,x])=>`<button class="tpl" data-act="lotpl" data-v="${k}">${loIcon(x)}<span><b>${esc(x.name)}</b><small>${esc(x.note)}</small></span></button>`).join('')}
      <button class="tpl" data-act="lotpl" data-v="blank">${loIcon({icon:'custom'})}<span><b>Start empty</b><small>Add each piece yourself</small></span></button></div>`); }
function loEdit(fn){ const g=S.gear.sets[ui.loSel]; if(!g) return; const was=clone(g), before=gearOf(ui.date).id===g.id? itemsFor(ui.date): null;
  fn(g); if(g.db.length) g.has.db=1; else delete g.has.db; S.gear.sets[g.id]=cleanGearSet(g.id,g); const R=noteNewGear(g.id,was); persist(); render();
  if(R&&!before) showReceipt(R);
  if(before){ const after=itemsFor(ui.date), ch=before.filter(b=>{ const a=after.find(x=>x.id===b.id); return !a||a.ex!==b.ex||a.wt!==b.wt; }).length; if(R) showReceipt(R,ch? `Today's workout changed ${plural(ch,'exercise')} to match.`: ''); else if(ch) toast(`Today's workout changed ${plural(ch,'exercise')} to match.`); } }
