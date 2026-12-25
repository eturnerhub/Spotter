/* ---------- Loadouts: like custom classes. Pick one from the list, see what's in it, change it, equip it. ---------- */
// every move in the app, the same number the Exercises page shows: lifts, cardio, warm-ups, stretches and recovery
const CATALOG=()=>Object.keys(EX);
const unlocks=g=>CATALOG().filter(k=>avail(k,g)).length;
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
    else if(a.ex!==b.ex) ch.push(['swap',`${EX[b.ex].name} → ${EX[a.ex].name}`,`Uses what ${g.name} has.`]);
    else if(a.wt!==b.wt||withTxt(a)!==withTxt(b)){ const W=x=>withTxt(x)||(x.wt==='bw'?'no weight':wDisp(+x.wt)); ch.push(['wt',`${EX[a.ex].name}: ${W(b)} → ${W(a)}`, exOf(a).type==='reps'&&a.reps!==b.reps? `${a.reps} reps instead of ${b.reps}, so the effort stays about the same.`: `Uses what ${g.name} has.`]); } }
  return {name:r.L.name,ch}; }
/* ----- the list of equipment -----
   Every category is a header you can tap (how many of it you have, then a chevron) with its pieces under it: rows for the ones with
   something to set, which open their setup sheet (gearset.js), then plain ones two to a row, on or off with one tap. Categories
   with something picked start open, and on an empty place (nothing but room to walk or furniture) so do free weights and bands. Searching opens whatever matches (a
   category's own name finds all of it, unless some of its pieces match by themselves).
   ui.eqq: what's typed. ui.eqOpen: which categories are open at which place (never saved). */
function eqReset(){ ui.eqq=''; ui.eqOpen=null; }
const eqGear=()=> ui.setup? ui.setup.gear: S.gear.sets[ui.loSel];
const inCat=c=>Object.keys(GEAR).filter(k=>GEAR[k].c===c), catOn=(g,c)=>inCat(c).filter(k=>hasEq(g,k)).length;
// which are open, worked out once for a place, so nothing closes under your thumb when you take its last piece off
function eqState(){ const g=eqGear(), id=ui.setup? 'su'+ui.setup.tpl: g.id; if(!ui.eqOpen||ui.eqOpen.id!==id){ const bare=!Object.keys(GEAR).some(k=>hasEq(g,k)&&!['out','chair','table'].includes(k)), o={id}; for(const [c] of EQ_CATS) o[c]=catOn(g,c)>0||(bare&&(c==='free'||c==='bands')); ui.eqOpen=o; } return ui.eqOpen; }
const eqKeep=k=>{ if(GEAR[k]&&!ui.eqq) eqState()[GEAR[k].c]=true; };
// everything a piece can be found by: its name, other names, and the kinds it comes in
const EQKIND=new Set(['bands','bench','pullup','step','cable','leg_ext_curl','rope','treadmill','bike','vest']), EQHAY={}, eqHay=k=> EQHAY[k]||(EQHAY[k]=[GEAR[k].n,GEAR[k].kw||'',...(EQKIND.has(k)? (GCFG[k]||[]).flatMap(f=>[k==='bands'||k==='rope'? f.l: '',...Object.values(f.n||{})]): []),...(k==='bands'? LOOPS.map(x=>x[4]+' '+x[1]): [])].join(' ').toLowerCase());
function eqRow(g,k,P){ const on=hasEq(g,k)&&(k!=='db'||hasDb(g)), tag=on? gearTag(k,g): GEAR[k].enh||'', line=on? gearLine(g,k): '';
  return `<button class="eqr${on?' on':''}" data-act="${P==='su'?'sugear':'gear'}" data-v="${k}" aria-label="${esc(GEAR[k].n)}${on? `: ${esc(line)}. Edit`: '. Add it'}">${ico(GEAR[k].ic)}<span><b>${esc(GEAR[k].n)}</b>${line?`<small>${esc(line)}</small>`:''}${tag?`<small class="tg">${esc(tag)}</small>`:''}</span>${on? `<em>Edit<i class="chev" aria-hidden="true">›</i></em>`: '<i class="tick" aria-hidden="true"></i>'}</button>`; }
function eqSlot(g,k,P){ const on=hasEq(g,k), tag=on? gearTag(k,g): ''; return `<button class="slot${on?' on':''}" data-act="${P}tog" data-v="${k}" aria-pressed="${on}">${ico(GEAR[k].ic)}<span><b>${esc(GEAR[k].n)}</b>${tag?`<small>${esc(tag)}</small>`:''}</span><i class="tick" aria-hidden="true">${on?ico('check'):''}</i></button>`; }
// what's typed, matched to the start of words ("air" is the air bike, not a chair). Only when nothing starts that way, to any part of one ("bell")
function eqFind(T){ if(!T.length) return null; const R=T.map(t=>new RegExp('(^|[^a-z0-9.])'+t.replace(/[^a-z0-9]/g,'\\$&'))), a=Object.keys(GEAR).filter(k=>R.every(r=>r.test(eqHay(k)))); return new Set(a.length? a: Object.keys(GEAR).filter(k=>T.every(t=>eqHay(k).includes(t)))); }
function eqList(g,P){ const T=(ui.eqq||'').trim().toLowerCase().split(/\s+/).filter(Boolean), O=eqState(), F=eqFind(T);
  const out=EQ_CATS.map(([c,n])=>{ const all=inCat(c), hit=F? all.filter(k=>F.has(k)): all, L=hit.length||!T.every(t=>n.toLowerCase().includes(t))? hit: all; if(!L.length) return ''; const open=T.length>0||!!O[c], rows=L.filter(k=>GEAR[k].cfg), tog=L.filter(k=>!GEAR[k].cfg);
    return `<section class="eqc${open?' open':''}" id="eqc-${c}"><h2 class="eqh"><button data-act="eqcat" data-v="${c}" aria-expanded="${open}"><span><b>${esc(n)}</b> <em><i>· </i>${catOn(g,c)} selected</em></span><i class="chev" aria-hidden="true">›</i></button></h2>${open? `<div class="card rows eqb${ui.eqNew===c?' in':''}">${rows.map(k=>eqRow(g,k,P)).join('')}${tog.length? `<div class="slots">${tog.map(k=>eqSlot(g,k,P)).join('')}</div>`: ''}</div>`: ''}</section>`; }).join('');
  return out||`<p class="note eqno">Nothing here is called “${esc((ui.eqq||'').trim())}”. Try another name.</p>`; }
const eqDraw=()=>{ const el=$('#eqlist'); if(el) morphHTML(el,eqList(eqGear(),ui.setup?'su':'lo')); };
// search, the category chips, and the list. P: 'lo' for a saved place, 'su' during first-time setup
const eqBrowser=(g,P)=>`<div class="eqfind"><label class="eqs">${ico('search')}<input id="eqq" type="search" placeholder="Search equipment..." aria-label="Search equipment" autocomplete="off" value="${esc(ui.eqq||'')}"><button class="iconb" data-act="eqclr" aria-label="Clear search">${ico('x')}</button></label></div>
  <div class="eqjump" role="group" aria-label="Jump to a category" data-keepx="eqj">${EQ_CATS.filter(x=>x[0]!=='spa').map(([c,,s])=>`<button class="chip" data-act="eqjump" data-v="${c}">${esc(s)}</button>`).join('')}</div>
  <div id="eqlist">${eqList(g,P)}</div>`;
function eqJump(c){ ui.eqq=''; const i=$('#eqq'); if(i) i.value=''; eqState()[c]=true; render(); const h=$('#eqc-'+c); if(!h) return; const top=[$('#main .pgbar'),$('.eqjump')].reduce((a,e)=>a+(e? e.offsetHeight: 0),0); scrollTo({top:Math.max(0,h.getBoundingClientRect().top+scrollY-top-8),behavior:RM.matches?'auto':'smooth'}); }
function viewLoadouts(){
  const d=ui.date, eq=gearOf(d), sets=Object.values(S.gear.sets);
  if(!S.gear.sets[ui.loSel]) ui.loSel=eq.id; const g=S.gear.sets[ui.loSel], total=CATALOG().length, n=unlocks(g);
  const cards=sets.map(x=>`<button class="locls${x.id===g.id?' on':''}" data-act="losel" data-g="${x.id}" aria-pressed="${x.id===g.id}">${loIcon(x)}<b>${esc(x.name)}</b><small>${x.id===eq.id?'In use today':x.id===S.gear.def?'Usual':`${unlocks(x)} exercises`}</small></button>`).join('')
    +(sets.length<8?`<button class="locls add" data-act="lonew"><span class="loi">${ico('plus')}</span><b>New place</b><small>From a template</small></button>`:'');
  const pv= g.id!==eq.id? loPreview(g,d): null;
  const pvHTML= pv? `<section class="card lopv"><h3>${d===todayISO()?'Today':esc(nice(d,{weekday:'long'}))} with ${esc(g.name)}</h3>${pv.ch.length? `<ul class="chg">${pv.ch.map(([k,a,b])=>`<li class="${k==='out'?'out':k==='swap'?'up':''}"><span class="cs" aria-hidden="true">${k==='out'?PM('x'):k==='swap'?'⇄':'≈'}</span><div><b>${esc(a)}</b><small>${esc(b)}</small></div></li>`).join('')}</ul>`: `<p class="note">${esc(pv.name)} works as planned with this equipment.</p>`}</section>`: '';
  return `${pgHead(PAGE_N.loadouts)}
  <div class="lolay"><div class="loclasses" role="list">${cards}</div>
    <div class="lodet">
      <section class="card lohero">${loIcon(g,'big')}<div class="lot"><input class="loname" id="loname" value="${esc(g.name)}" maxlength="24" aria-label="Name of this place"><p class="meta">${g.id===eq.id?`<span class="pill">In use ${d===todayISO()?'today':esc(nice(d,{weekday:'short'}))}</span>`:''}${g.id===S.gear.def?'<span class="pill quiet">Usual</span>':''}</p></div>
        <div class="unl"><b>${n}<small>/${total}</small></b><span>exercises unlocked<em>lifts, cardio, warm-ups and stretches</em></span><i class="meter"><i style="width:${n/total*100}%"></i></i></div>
        ${g.id===eq.id&&g.id===S.gear.def? '': `<div class="lrow">${g.id===eq.id? '': `<button class="btn mint" data-act="loequip">Use ${d===todayISO()?'today':'on '+esc(nice(d,{weekday:'long'}))}</button>`}${g.id===S.gear.def?'':'<button class="btn ghost" data-act="lodef">Make it my usual</button>'}</div>`}</section>
      ${gearTipCard(g)}
      ${pvHTML}
      ${eqBrowser(g,'lo')}
      <p class="note">Changes save as you go.</p>
      ${['home','custom','bw'].includes(g.icon)? '': `<label class="tgl"><input type="checkbox" data-act="gearown"${gearMine(g)?' checked':''}><span><b>I choose the equipment here</b><small>Shows one idea at a time for this place</small></span></label>`}
      ${sets.length>1?`<button class="btn ghost danger" data-act="lodel">${ui.confirm==='lodel'?'Tap again to delete '+esc(g.name):'Delete this place'}</button>`:''}
    </div></div>`; }
function openNewLoadout(){
  openSheet(`<div class="shh"><h2>New place</h2><button class="btn ghost sm" data-act="close">Close</button></div>
    <p class="note">Start from a template, then change anything.</p>
    <div class="tpls">${Object.entries(GEAR_PRESETS).map(([k,x])=>`<button class="tpl" data-act="lotpl" data-v="${k}">${loIcon(x)}<span><b>${esc(x.name)}</b><small>${esc(x.note)}</small></span></button>`).join('')}
      <button class="tpl" data-act="lotpl" data-v="blank">${loIcon({icon:'custom'})}<span><b>Start empty</b><small>Add each piece yourself</small></span></button></div>`); }
function loEdit(fn){ const g=S.gear.sets[ui.loSel]; if(!g) return; const was=clone(g), before=gearOf(ui.date).id===g.id? itemsFor(ui.date): null; fn(g); S.gear.sets[g.id]=cleanGearSet(g.id,g); gearSaved(g.id,was,before,''); }
