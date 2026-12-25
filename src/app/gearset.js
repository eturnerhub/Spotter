/* ---------- setup sheets: what each piece at a place is like ----------
   openGear(k) opens the sheet for one piece. What it asks comes from GCFG and its one-tap sets from GPRE (data_equip.js); dumbbells,
   kettlebells and bands have parts of their own. Every tap is saved as you go (gearEdit), and what it changed is said once, when the
   sheet closes (gearDone). This is a sheet even though Equipment is one of the Menu's pages, so you never lose your place in the list.
   ui.gs   k the piece, su during first-time setup, id the place, was the place as it was, before today's exercises as they were
   gearLine(g,k) is the same setup in a few words, for the row on the Equipment page. gearTag(k) is what the piece does for you. */
const gsGear=()=> !ui.gs? null: ui.gs.su? ui.setup&&ui.setup.gear: S.gear.sets[ui.gs.id];
const nearW=(a,b)=>Math.abs(a-b)<.06, inLb=v=> S.unit==='kg'? Math.round(v/KG*100)/100: v;   // the lists are in the units you use, what's saved is pounds
const numW=lb=>wS(lb).split(' ')[0];
// "5, 10, 15 lb", or "5–50 lb" once a list is long or evenly spaced
function listW(a){ const L=a.map(w=>+numW(w)), n=L.length, st=n>1? L[1]-L[0]: 0; return `${n>6||(n>3&&L.every((v,i)=>!i||Math.abs(v-L[i-1]-st)<.01))? `${L[0]}–${L[n-1]}`: L.join(', ')} ${unit()}`; }
const hasDb=g=>!!(g.has&&g.has.db&&(g.db||[]).length);
function gearLine(g,k){ const c=cfgOf(g,k), N=(f)=>barNum(k,f,c[f]), F=(f,v)=>{ const x=GCFG[k].find(y=>y.k===f); return x&&x.n&&x.n[v]!=null? x.n[v]: String(v); }, J=a=>a.filter(Boolean).join(' · ');
  if(k==='db'){ const one=g.db.filter(w=>isOne(g,w)), pr=g.db.filter(w=>!isOne(g,w)); return J([pr.length? `${listW(pr)} pairs`: '',one.length? `${pr.length?'one ':'single '}${listW(one)}`: '']); }
  if(k==='kettlebell'){ const a=g.kb||[], pr=kbPairs(g), one=a.filter(w=>!pr.includes(w)); return a.length? J([one.length? listW(one): '',pr.length? `${listW(pr)} ${pr.length>1?'pairs':'pair'}`: '']): 'Any weight'; }
  if(!GCFG[k]) return ''; if(!c) return ['plates','club','ankle_wt','med_ball','slam_ball','sandbag'].includes(k)? 'Any weight': 'Any kind';
  if(k==='barbell') return J([`${wS(N('bar'))} bar`,c.max? `up to ${wS(N('max'))}`: 'no cap',c.step&&!nearW(N('step'),inLb(S.unit==='kg'?2.5:5))? `${wS(N('step'))} jumps`: '']);
  if(k==='ez_bar'||k==='trap_bar') return J([`${wS(N('bar'))} bar`,+c.max>0? `up to ${wS(N('max'))}`: hasEq(g,'barbell')? 'shares barbell plates': '']);
  if(k==='ankle_wt') return `${listW(c.w)} ${c.w.length>1?'pairs':'pair'}`;
  if(k==='vest') return c.adj? `Adjustable to ${wS(c.w)}`: `${wS(c.w)} vest`;
  if(k==='dip_belt') return c.src==='max'? `Up to ${wS(c.max||90)}`: F('src',c.src);
  if(k==='step') return c.k.map(x=>({low:'Low step',med:'Medium box',full:'Full plyo box'})[x]).join(', ');
  if(k==='bike') return c.k.map(x=>F('k',x)).join(', ');
  if(k==='rope') return J([...(c.k||[]).map(x=>({std:'Speed rope',cordless:'Cordless'})[x]),(c.w||[]).length? `${listW(c.w)} weighted`: '']);
  if(k==='cable') return J([F('t',c.t),(c.att||[]).map(x=>F('att',x)).join(', ')]);
  if(k==='bands'){ const L=bandList(g,'loop'), T=c.tube||[], M=c.mini||[], lo=Math.min(...L.map(x=>x.lo)), hi=Math.max(...L.map(x=>x.hi));
    return J([L.length===1? `${bandOf(L[0].id).full} (${rangeTxt(lo,hi)})`: L.length? `${L.length} loop bands (${rangeTxt(lo,hi)})`: '',T.length? (T.length>1? `${T.length} tubes (${listW(T)})`: `${listW(T)} tube`): '',c.door? 'door anchor': '',M.length? (M.length>1? `${M.length} mini loops`: `${MINIS.find(x=>x[0]===M[0])[1]} mini loop`): '']); }
  if(c.t) return F('t',c.t); if((c.w||[]).length) return listW(c.w); return ''; }
/* what a piece does for you, worked out from the exercises themselves: it unlocks some (an exercise needs it), enhances ones you
   have (enh: weight on top, or a reminder on the exercise), or it's in the catalog ready for exercises still to come */
{ const n={}; for(const k in EX) for(const q of new Set(((NEED[k]||{}).need||[]).flat().map(baseEq).concat({db:'db',bb:'barbell',ez:'ez_bar',trap:'trap_bar',smith:'smith',kb:'kettlebell'}[(NEED[k]||{}).load]||[]))) n[q]=(n[q]||0)+1;
  for(const k in GEAR) Object.assign(GEAR[k],{unlocksMoves:n[k]||0,enhancesMoves:!!GEAR[k].enh,catalogReady:!n[k]&&!GEAR[k].enh}); }
const gearTag=(k,g)=> GEAR[k].catalogReady? 'Saved to loadout · More moves coming': GEAR[k].enh? GEAR[k].enh: k==='rope'&&((cfgOf(g,'rope')||{}).w||[]).length? 'Enhances bodyweight & cardio moves': '';

/* ----- the sheet ----- */
const drawGear=()=>openSheet(gearSheet(),drawGear,1);
// put a piece at a place, or take it off (the older names and the "any weight machine" switch follow along)
function gearPut(g,k,on){ if(on===hasEq(g,k)&&k!=='db') return; if(k==='db'){ if(!on){ g.db=[]; g.one=[]; delete g.has.db; } return; }
  if(on) g.has[k]=1; else { delete g.has[k]; if(k==='kettlebell'){ g.kb=[]; g.kbOne=[]; } if(g.gearConfig) delete g.gearConfig[k]; }
  for(const [a,b] of EQ_ALIAS) if(a===k||b===k){ if(on) g.has[a]=g.has[b]=1; else { delete g.has[a]; delete g.has[b]; } }
  if(MACH_KEYS.includes(k)){ if(on) g.has.machines=1; else { if(g.has.machines&&!MACH_KEYS.some(m=>g.has[m])) for(const m of MACH_KEYS) if(m!==k) g.has[m]=1; if(!MACH_KEYS.some(m=>g.has[m])) delete g.has.machines; } }
  if(on&&GCFG[k]&&!cfgOf(g,k)){ const c=cfgStart(k,S.unit==='kg'); if(c){ if(k==='dip_belt'&&!hasEq(g,'plates')&&!hasEq(g,'barbell')&&hasDb(g)) c.src='db'; (g.gearConfig=g.gearConfig||{})[k]=c; } } }
function openGear(k,su){ const g=su? ui.setup.gear: S.gear.sets[ui.loSel]; if(!g||!GEAR[k]) return; g.gv=2;
  // (a place that only says "weight machines": name them, so one can be set up)
  if(MACH_KEYS.includes(k)&&hasEq(g,k)&&!g.has[k]) for(const m of MACH_KEYS) g.has[m]=1;
  const up=ui.gs&&!$('#sheet').hidden;   // (another piece picked with a setup sheet already up takes its place, never a second one on top)
  ui.gs={k,su:su?1:0,id:g.id,was:clone(g),before:!su&&gearOf(ui.date).id===g.id? itemsFor(ui.date): null,pend:!su&&S.pendingNewGear[g.id]? clone(S.pendingNewGear[g.id]): null}; if(!hasEq(g,k)) gearPut(g,k,true); gearTidy(); if(up) reSheet(drawGear); else drawGear(); }
// checked and saved the way it will be read back
function gearTidy(){ const G=ui.gs, g=gsGear(), c=cleanGearSet(g.id,g); if(G.su){ for(const x in g) delete g[x]; Object.assign(g,c); } else { S.gear.sets[c.id]=c; noteNewGear(c.id,G.was,G.pend); persist(); } }
function gearEdit(fn){ const g=gsGear(); if(!g) return; const all=g.gearConfig||(g.gearConfig={}), k=ui.gs.k; fn(g,all[k]||(GCFG[k]? all[k]={}: {}),all); gearTidy(); reSheet(drawGear); }
const gearSame=(a,b)=>['has','db','one','kb','kbOne','gearConfig'].every(x=>JSON.stringify(a[x]||null)===JSON.stringify(b[x]||null));
// closing the sheet, however it's closed: the page behind catches up, and one line says what changed
function gearDone(){ const G=ui.gs; ui.gs=null; if(!G) return; const g=S.gear.sets[G.id]; if(G.su||!g||gearSame(G.was,g)){ render(); return; } gearSaved(G.id,G.was,G.before,GEAR[G.k].n); }
/* after a place changed: a receipt for anything new there, or the exercises it opened, and whether today's workout moved to match.
   With an undo, name is the whole line to show (a piece was taken off) */
function gearSaved(id,was,before,name,undo){ const R=noteNewGear(id,was), g=S.gear.sets[id]; persist(); render(); const after=before? itemsFor(ui.date): [], ch=before? before.filter(b=>{ const a=after.find(x=>x.id===b.id); return !a||a.ex!==b.ex||a.wt!==b.wt||a.bd!==b.bd||(a.aw||0)!==(b.aw||0); }).length: 0, td= ch? `Today's workout changed ${plural(ch,'exercise')} to match.`: '';
  if(undo){ toast(name,undo,td||undefined); return; } if(R){ showReceipt(R,td); return; } if(!name){ if(td) toast(td); return; } const n=Object.keys(EX).filter(k=>avail(k,g)&&!avail(k,was)).length; toast(`${name} saved.`,null,[n? `${plural(n,'more exercise')} you can do here.`: '',td].filter(Boolean).join(' ')||undefined); }

// a weight or another number of your own, under the choices
const gsOwn=(f,lab)=>`<div class="inl gso"><input type="number" inputmode="decimal" step="any" min="0" placeholder="Other (${unit()})" aria-label="${esc(lab)}, your own number in ${unit()}"><button class="btn sm ghost" data-act="gsadd" data-f="${f}">Add</button></div>`;
const gsPre=k=>{ const L=GPRE[k]||[], kg=S.unit==='kg'; return L.length? `<div class="chips gsp" role="group" aria-label="Common setups">${L.map((p,i)=>`<button class="chip" data-act="gspre" data-v="${i}" aria-pressed="${gsPreOn(k,kg? p[3]: p[1])}">${esc(kg? p[2]: p[0])}</button>`).join('')}</div>`: ''; };
const WF=new Set(['w','tube','bar','max','step']);
const preLb=o=>Object.fromEntries(Object.entries(o).map(([f,v])=>[f,WF.has(f)? (Array.isArray(v)? v.map(inLb): v? inLb(v): v): v]));
function gsPreOn(k,o){ const g=gsGear(), q=preLb(o), same=(a,b)=>(a||[]).length===b.length&&b.every(x=>(a||[]).some(y=> typeof x==='number'? nearW(x,y): x===y)); if(k==='db') return hasDb(g)&&same(g.db,q.w)&&!(g.one||[]).length;
  if(k==='kettlebell') return q.any? hasEq(g,k)&&!(g.kb||[]).length: same(g.kb,q.w); const c=cfgOf(g,k); if(!c) return false; const shown=f=>{ const F=(GCFG[k]||[]).find(x=>x.k===f); return !F||!F.if||F.if(q); }, each=k==='bands'? Object.keys(q): [...new Set([...Object.keys(q),...Object.keys(c)])].filter(shown);
  return each.every(f=> Array.isArray(q[f])||Array.isArray(c[f])? same(c[f],q[f]||[]): typeof q[f]==='number'&&typeof c[f]==='number'? nearW(q[f],barNum(k,f,c[f])): (q[f]||0)===(c[f]||0)); }
// one question of a sheet: chips to pick one or many, a number of your own where that helps
function gsField(k,f,c){ if(f.if&&!f.if(c)) return ''; const kg=S.unit==='kg', O=f.w&&f.kg&&kg? f.o&&f.o.some(x=>typeof x==='string')? f.o: f.kg: f.o||[], lb=v=> typeof v==='number'&&f.w? inLb(v): v, cur= typeof c[f.k]==='number'? barNum(k,f.k,c[f.k]): c[f.k], lab=typeof f.l==='function'? f.l(c): f.l;
  const txt=v=>{ const n=f.n||{}; return kg&&n['kg'+v]? n['kg'+v]: n[v]!=null&&!(kg&&f.w&&typeof v==='number'&&v>0)? n[v]: f.w? wS(lb(v)): String(v); }, on=v=>{ const x=lb(v); return f.t==='many'? (cur||[]).some(y=> typeof x==='number'? nearW(x,y): x===y): typeof x==='number'&&typeof cur==='number'? (x===0||cur===0? x===cur: nearW(x,cur)): x===cur; };
  // your own numbers join the choices they were added to
  const mine=(f.t==='many'? cur||[]: [cur]).filter(x=>typeof x==='number'&&x>0&&f.w&&!O.some(v=>typeof v==='number'&&nearW(lb(v),x))), act=f.t==='many'? 'gsmany': 'gson', V=O.map(v=>({v:lb(v),t:txt(v),x:(f.x||{})[v],on:on(v)})).concat(mine.map(v=>({v,t:wS(v),on:true})));
  if(f.w&&f.t==='many') V.sort((a,b)=>a.v-b.v);
  return `<p class="lbl">${esc(lab)}${f.s?`<small>${esc(f.s)}</small>`:''}</p>${f.t==='num'? '': f.x? `<div class="optl gsx" role="group" aria-label="${esc(lab)}">${V.map(q=>`<button class="opt${q.on?' on':''}" data-act="${act}" data-f="${f.k}" data-v="${q.v}" aria-pressed="${q.on}"><span><b>${esc(q.t)}</b>${q.x?`<small>${esc(q.x)}</small>`:''}</span><i class="tick" aria-hidden="true">${q.on?ico('check'):''}</i></button>`).join('')}</div>`
    : `<div class="chips${f.w&&f.t==='many'?' wts':''}" role="group" aria-label="${esc(lab)}">${V.map(q=>`<button class="chip" data-act="${act}" data-f="${f.k}" data-v="${q.v}" aria-pressed="${q.on}">${esc(q.t)}</button>`).join('')}</div>`}${f.t==='num'&&cur? `<div class="chips"><span class="chip" aria-hidden="true">${esc(wS(cur))}</span></div>`: ''}${f.own? gsOwn(f.k,lab): ''}`; }
// dumbbells and kettlebells: a grid of weights. Dumbbells start as a pair (tap again for a single), kettlebells as a single (again for a pair)
function gsWeights(g,k){ const kb=k==='kettlebell', kg=S.unit==='kg', own=(kb? g.kb: g.db)||[], one=(kb? g.kbOne: g.one)||[], L=(kb? KBL[kg?'kg':'lb']: kg? DB_KG: DB_LB).map(inLb), all=L.concat(own.filter(w=>!L.some(v=>nearW(v,w)))).sort((a,b)=>a-b);
  return `<p class="lbl">${kb? 'Kettlebells': 'Dumbbells'} you have (${unit()})<small>${kb? 'Tap once for one, twice for a pair': 'Tap once for a pair, twice if you have just one'}</small></p>
    <div class="chips wts" role="group" aria-label="Weights you have">${all.map(w=>{ const have=own.some(v=>nearW(v,w)), s=one.some(v=>nearW(v,w)), t=!have? 'not owned': s? (kb?'one':'just one'): 'a pair'; return `<button class="chip dbw${have&&s?' one':''}" data-act="gswt" data-v="${w}" aria-pressed="${have}" aria-label="${wS(w)}: ${t}">${numW(w)}${have?`<small>${s?'one':'pair'}</small>`:''}</button>`; }).join('')}</div>
    ${gsOwn('wt',kb? 'Kettlebell': 'Dumbbell')}${kb&&!own.length&&hasEq(g,k)? '<p class="note">No weights picked, so Spotter uses any weight, as on a gym rack.</p>': ''}
    ${one.length&&own.length? `<p class="note">Exercises that take one in each hand use only your pairs.</p>`: ''}`; }
function gsBands(g){ const c=cfgOf(g,'bands')||{}, F=f=>GCFG.bands.find(x=>x.k===f), own=c.loopC||[];
  const row=(act,v,sw,n,s,on)=>`<button class="slot bnr${on?' on':''}" data-act="${act}" data-f="loop" data-v="${v}" aria-pressed="${on}"><i class="bsw" style="--sw:${sw}" aria-hidden="true"></i><span><b>${esc(n)}</b><small>${esc(s)}</small></span><i class="tick" aria-hidden="true">${on?ico('check'):''}</i></button>`;
  return `<p class="lbl">${esc(F('loop').l)}</p><div class="slots bnl">${LOOPS.map(x=>row('gsmany',x[0],x[5],x[1],`${rangeTxt(x[2],x[3])} · ${x[4]}`,(c.loop||[]).includes(x[0]))).join('')}${own.map(x=>row('gsbandx',x.i,'transparent',x.n,rangeTxt(x.a,x.b),true)).join('')}</div>
    ${ui.gs.cust? `<div class="gsc"><label>Name or color<input id="gscn" maxlength="16" placeholder="Orange"></label><label>From (${unit()})<input id="gsca" type="number" inputmode="decimal" min="0" placeholder="${S.unit==='kg'?'10':'20'}"></label><label>To (${unit()})<input id="gscb" type="number" inputmode="decimal" min="0" placeholder="${S.unit==='kg'?'25':'55'}"></label><button class="btn sm mint" data-act="gsband">Add band</button></div>`: `<button class="btn sm ghost" data-act="gscust">+ Custom band</button>`}
    ${gsField('bands',F('tube'),c)}${(c.tube||[]).length>1? '<p class="note">These clip together, so Spotter can ask for two at once.</p>': ''}
    <label class="tgl gsd"><input type="checkbox" data-act="gsflag" data-f="door"${c.door?' checked':''}><span><b>Door anchor</b><small>For pulldowns, face pulls and chest presses</small></span></label>
    <p class="lbl">${esc(F('mini').l)}<small>For side walks, bridges and hip work</small></p><div class="chips" role="group" aria-label="Mini loops">${MINIS.map(([k,n])=>`<button class="chip" data-act="gsmany" data-f="mini" data-v="${k}" aria-pressed="${(c.mini||[]).includes(k)}">${n}</button>`).join('')}</div>`; }
function gearSheet(){ const G=ui.gs, k=G.k, g=gsGear(), X=GEAR[k], c=cfgOf(g,k)||{}, on=k==='db'? hasDb(g): hasEq(g,k), tag=gearTag(k,g);
  const body= k==='db'||k==='kettlebell'? gsWeights(g,k): k==='bands'? gsBands(g): (GCFG[k]||[]).map(f=>gsField(k,f,c)).join('');
  return `<div class="shh"><h2>${esc(X.n)}</h2>${on? `<button class="btn ghost sm gsoff" data-act="gsoff">Remove</button>`: ''}</div>
    <div class="gsb">${tag? `<p class="gsg">${ico(X.catalogReady?'check':'up')}<span>${esc(tag)}</span></p>`: ''}${gsPre(k)}${body}${X.note? `<p class="note">${esc(X.note)}</p>`: ''}</div>
    <div class="impact"><button class="btn mint" data-act="close">Done</button></div>`; }

/* ----- what a tap in the sheet does (events.js hands these over) ----- */
function gearAct(a,t){ const G=ui.gs; if(!G) return; const k=G.k, f=t.dataset.f, F=(GCFG[k]||[]).find(x=>x.k===f), v0=t.dataset.v, v= F&&F.w&&v0!==''&&!isNaN(+v0)? +v0: F&&F.o&&typeof F.o[0]==='number'? +v0: v0;
  const flip=(L,x)=>{ const i=L.findIndex(y=> typeof x==='number'? nearW(x,y): x===y); if(i>-1) L.splice(i,1); else L.push(x); return L; };
  // a number typed under the choices, in the units you use
  const typed=()=>{ const i=t.parentNode.querySelector('input'), n=parseFloat(i&&i.value); if(!(n>0)){ i&&i.focus(); return 0; } i.value=''; i.blur(); return Math.round(fromU(n)*100)/100; };
  if(a==='gson') gearEdit((g,c)=>{ c[f]=v; });
  else if(a==='gsmany') gearEdit((g,c)=>{ c[f]=flip((c[f]||[]).slice(),v); });
  else if(a==='gsflag') gearEdit((g,c)=>{ if(t.checked) c[f]=1; else delete c[f]; });
  else if(a==='gswt'){ const w=+v0, kb=k==='kettlebell'; gearEdit(g=>{ const A=kb?'kb':'db', B=kb?'kbOne':'one', L=g[A]=(g[A]||[]).slice(), O=g[B]=(g[B]||[]).slice(), i=L.findIndex(x=>nearW(x,w)), j=O.findIndex(x=>nearW(x,w));
    // dumbbells: a pair, then just one, then none. Kettlebells: one, then a pair, then none
    if(i<0){ L.push(w); if(kb) O.push(w); } else if(kb? j>-1: j<0){ if(kb) O.splice(j,1); else O.push(L[i]); } else { L.splice(i,1); if(j>-1) O.splice(j,1); } if(!kb&&L.length) g.has.db=1; }); }
  else if(a==='gsadd'){ const w=typed(); if(!w) return; if(f==='wt') gearEdit(g=>{ const kb=k==='kettlebell', A=kb?'kb':'db'; if((g[A]||[]).some(x=>nearW(x,w))) return; g[A]=(g[A]||[]).concat(w); if(kb) g.kbOne=(g.kbOne||[]).concat(w); else g.has.db=1; });
    else gearEdit((g,c)=>{ if(F.t==='many'){ if(!(c[f]||[]).some(x=>nearW(x,w))) c[f]=(c[f]||[]).concat(w); } else c[f]=w; }); }
  else if(a==='gspre'){ const p=(GPRE[k]||[])[+v0]; if(!p) return; const q=preLb(S.unit==='kg'? p[3]: p[1]); gearEdit((g,c,all)=>{ if(k==='db'){ g.db=q.w.slice(); g.one=[]; g.has.db=1; } else if(k==='kettlebell'){ g.kb=q.any? []: q.w.slice(); g.kbOne=q.any? []: q.w.slice(); } else all[k]=k==='bands'? Object.assign({},c,q): clone(q); }); }
  else if(a==='gscust'){ G.cust=1; reSheet(drawGear); const i=$('#gscn'); i&&i.focus({preventScroll:false}); }
  else if(a==='gsband'){ const a0=fromU(parseFloat(($('#gsca')||{}).value)||0), b0=fromU(parseFloat(($('#gscb')||{}).value)||0), n=(($('#gscn')||{}).value||'').trim(); if(!(b0>0)){ const i=$('#gscb'); i&&i.focus(); return; } G.cust=0; gearEdit((g,c)=>{ c.loopC=(c.loopC||[]).concat({n:n||'My',a:Math.min(a0,b0),b:Math.max(a0,b0)}); }); }
  else if(a==='gsbandx') gearEdit((g,c)=>{ c.loopC=(c.loopC||[]).filter(x=>x.i!==v0); });
  else if(a==='gsoff'){ const u=snapshot(), n=GEAR[k].n, su=G.su, id=G.id; gearPut(gsGear(),k,false); gearTidy(); const was=G.was, before=G.before; ui.gs=null; closeSheet(); if(su){ render(); return; } gearSaved(id,was,before,`${n} removed from ${S.gear.sets[id].name}.`,u); } }
