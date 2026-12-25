/* ---------- how a machine counts ----------
   Not every machine shows pounds. A pin stack can be numbered 1 to 10, a plate loaded machine is easiest as plates each side,
   and an older rower or fan bike has a dial. Each move has a sensible default, and what you pick is kept for that one place
   (S.loadoutInputModes[place][move]), because the same machine is marked differently at another gym.
   weight           pounds or kilos, the default for bars, dumbbells, cables and machines
   plates_per_side  the same weight underneath (whole load, bar included), shown as what goes on each side
   level            a number on the stack. Logged as x.lv with no weight, so it never adds to pounds lifted; you move up a level
                    where you'd have added weight (levelRx)
   dial_time        cardio machines: the dial (it.dl), the time, and the distance if you log it. Never sets of pounds: you go
                    longer or further, and the dial stays where you like it
   band, bw         nothing to set */
const ERG=new Set(['rowing','rower_z2','rower_500m_int','skierg_z2','skierg_int']);
const HASDIAL=k=>!!(EX[k]&&EX[k].warm)&&partOf(EX[k])==='cardio'&&((NEED[k]||{}).need||[]).flat().some(x=>['rower','skierg','bike','elliptical','stair_climber'].includes(baseEq(x)));
function modesFor(k){ const ex=EX[k], ld=(NEED[k]||{}).load; if(!ex) return ['bw'];
  if(ex.warm) return ERG.has(k)? ['dial_time','bw']: HASDIAL(k)? ['bw','dial_time']: ['bw'];
  if(ex.eq==='band') return ['band'];
  if(ld==='mach') return ['weight','level','plates_per_side']; if(ld==='stack') return ['weight','level'];
  if(BAR_TOP[ld]) return ['weight','plates_per_side']; return ld? ['weight']: ['bw']; }
function modeOf(k,g){ const M=modesFor(k), v=g&&g.id&&((S.loadoutInputModes||{})[g.id]||{})[k]; return M.includes(v)? v: M[0]; }
const levelOn=(k,g)=>modeOf(k,g)==='level';
function setInputMode(gid,k,m){ const A=S.loadoutInputModes=S.loadoutInputModes||{}, M=modesFor(k); if(!S.gear.sets[gid]||!M.includes(m)) return false;
  const o=A[gid]=A[gid]||{}; if(m===M[0]) delete o[k]; else o[k]=m; if(!Object.keys(o).length) delete A[gid]; return true; }
/* the level and reps for a numbered stack, from what you logged on it before: reps climb through the range, and clearing the
   top of it on every set (or calling it easy) is one level up. Falling well short is one level down. */
function levelRx(k,role,d,ctx){ const [lo,hi]=repRange(role||'comp',k,ctx.phase), teen=teenOn(), gentle=seniorOn()&&!seniorCapable(), lowE=ctx.energy==='lo'||stageHold(d);
  const H=(exHist()[k]||[]).filter(h=>h.d<d&&h.sets.some(x=>x.lv)), h=H[0], out=(lv,r,pg)=>({wt:'bw',lv:Math.max(1,Math.min(LV_MAX,lv)),reps:Math.max(1,Math.round(r)),pg});
  if(!h) return Object.assign(out(S.prof.exp==='new'? 3: 4,lo,['new','new']),{cal:1});
  const l0=Math.max(...h.sets.map(x=>x.lv||0)), top=h.sets.filter(x=>x.lv===l0), rs=top.map(x=>x.r||0), mn=Math.min(...rs), ra=Math.round(avgOf(rs)), pr=Math.max(...top.map(x=>x.pr||0))||ra;
  if(ctx.deload) return out(l0>1? l0-1: l0,lo,['down','lighter week']);
  const twice=!teen||(H.length>1&&!H[1].miss&&H[1].f!=='h'&&Math.min(...H[1].sets.map(x=>x.r||0))>=hi);
  if(mn<=pr-2||h.miss>0||(h.f==='h'&&mn<pr)) return mn<lo&&l0>1? out(l0-1,lo,['down',`level ${l0-1}`]): out(l0,Math.max(lo,mn),['hold','same level']);
  if(!lowE&&l0<LV_MAX&&(mn>=hi||(h.f==='e'&&!gentle))&&twice) return out(l0+1,lo,['up',`level ${l0+1}`]);
  const r=h.f==='h'||lowE? ra: Math.min(l0>=LV_MAX? hi+5: hi,ra+1); return out(l0,r,r>ra? ['more','+1 rep']: ['hold','same as last time']); }
// a move in today's workout, set up for how its machine counts here (switching mid workout works too: the plan's reps stay)
function stampLevel(x,g,d){ if(levelOn(x.ex,g)&&exOf(x).type==='reps'){ if(!x.lv){ const q=levelRx(x.ex,x.role,d,{phase:waveOf(wkStart(d)).blk%2}); x.lv=q.lv; if(!q.cal) x.reps=q.reps; } x.wt='bw'; }
  else if(x.lv){ delete x.lv; if((NEED[x.ex]||{}).load) x.wt=moveWt(x.ex,d); }
  return x; }
// the dial: where you had it last time on this machine, else the middle
function lastDial(k,d){ for(const x of Object.keys(S.progress).filter(y=>y<d).sort().reverse()){ const l=S.progress[x].l; for(const id in l||{}) for(const z of l[id]) if(z.e===k&&z.dl) return z.dl; } return 5; }
function lastDist(k,d,sec){ for(const x of Object.keys(S.progress).filter(y=>y<d).sort().reverse()){ const l=S.progress[x].l; for(const id in l||{}) for(const z of l[id]) if(z.e===k&&z.dm&&(!sec||Math.abs((z.s||0)-sec)<=sec*.2)) return {dm:z.dm,s:z.s,d:x}; } return null; }
function stampDial(x,g,d){ if(exOf(x).warm&&modeOf(x.ex,g)==='dial_time') x.dl=x.dl||lastDial(x.ex,d); else delete x.dl; return x; }
// in words
const barOf=(k,d)=>{ const ld=(NEED[k]||{}).load; return BAR_TOP[ld]? barMin(ld,gearOf(d||ui.date||todayISO())): 0; };
const plateSide=(k,w,d)=>Math.max(0,(w-barOf(k,d))/2);
const platesOn=(k,d)=>modeOf(k,gearOf(d||ui.date||todayISO()))==='plates_per_side';
function plateTxt(k,w){ const s=plateSide(k,w); return s>0? `${wDisp(s)} a side`: barOf(k)? 'just the bar': 'no plates'; }
// a weight as this place shows it: "90 lb", or "45 lb a side"
const loadTxt=(k,w,d)=> platesOn(k,d)? plateTxt(k,w): wDisp(w);
const distTxt=m=> S.unit==='kg'||m<1609*3? `${Math.round(m).toLocaleString()} m`: `${(m/1609.34).toFixed(1)} mi`;
const MODE_WHY={weight:'You pick a weight in pounds or kilos.',plates_per_side:'You load plates. Spotter shows what goes on each side.',level:'The stack has numbers instead of weights. You move up a level when the reps get easy.',
  dial_time:'Set the dial, then go by time. Add the distance after if you want to beat it.',bw:'Just time.'};
// change how a move counts at the place you're at. The new way brings its own number, so one set by hand today is dropped
function modeSet(id,v){ const d=ui.date, it=itemsFor(d).find(x=>x.id===id), g=gearOf(d); if(!it||v===modeOf(it.ex,g)||!setInputMode(g.id,it.ex,v)) return false;
  const m=S.mods[d]&&S.mods[d][it.id]; if(m){ delete m.wt; delete m.lv; delete m.dl; if(!Object.keys(m).length) delete S.mods[d][it.id]; } persist(); render(); return true; }
const modeNext=(k,g)=>{ const M=modesFor(k); return M[(M.indexOf(modeOf(k,g))+1)%M.length]; };
function modeCycle(id){ const it=itemsFor(ui.date).find(x=>x.id===id); if(!it) return; const g=gearOf(ui.date), v=modeNext(it.ex,g); if(modeSet(id,v)) toast(`${({weight:'Weight',plates_per_side:'Plates on each side',level:'The number on the stack',dial_time:'Dial and time',bw:'Time only'})[v]||IMODES[v]}, for this exercise at ${g.name}.`); }
/* the sheet behind the Weight, Level or Dial tile in a workout: how this machine counts here, and where to set it */
function openMode(id){ const d=ui.date, it=itemsFor(d).find(x=>x.id===id); if(!it) return; const g=gearOf(d), M=modesFor(it.ex), m=modeOf(it.ex,g), ex=exOf(it); ui.modeId=id;
  const val= m==='level'? it.lv: m==='dial_time'? it.dl: +it.wt||0, lab= m==='level'? 'Level': m==='dial_time'? 'Dial': 'Weight', show= m==='level'||m==='dial_time'? String(val): val>0? esc(loadTxt(it.ex,val,d)): 'None';
  const last= m==='dial_time'? lastDist(it.ex,d,it.sec): null;
  openSheet(`<div class="shh"><h2>${esc(ex.name)}</h2><button class="btn ghost sm" data-act="close">Done</button></div>
    ${M.length>1? `<p class="lbl">How this machine counts</p><div class="chips" role="group" aria-label="How this machine counts">${M.map(x=>`<button class="chip" data-act="modeset" data-v="${x}" aria-pressed="${x===m}">${x==='bw'? 'Time only': x==='weight'? (S.unit==='kg'?'Kilos':'Pounds'): IMODES[x]}</button>`).join('')}</div><p class="note">${MODE_WHY[m]||''} Saved for ${esc(g.name)}.</p>`: ''}
    ${m==='bw'? '': `<div class="qrow modev"><span>${lab}</span><span class="stepper"><button data-act="modeadj" data-d="-1" aria-label="Lower">${PM(-1)}</button><output>${show}</output><button data-act="modeadj" data-d="1" aria-label="Higher">${PM(1)}</button></span></div>`}
    ${last? `<p class="note">Last time: ${distTxt(last.dm)} in ${tLen(last.s)}. Go a little further today.</p>`: ''}`); }
function modeStep(id,dd){ const d=ui.date, it=itemsFor(d).find(x=>x.id===id); if(!it) return; const g=gearOf(d), m=modeOf(it.ex,g), M=S.mods[d]=S.mods[d]||{}, set=o=>{ M[id]=Object.assign({},M[id],o); };
  if(m==='level') set({lv:Math.max(1,Math.min(LV_MAX,(it.lv||1)+dd))}); else if(m==='dial_time') set({dl:Math.max(1,Math.min(DIAL_MAX,(it.dl||5)+dd))});
  else { const ws=wSteps(it,d).filter(w=>w>0), w=+it.wt||0; const n= dd>0? ws.find(v=>v>w+.01): ws.filter(v=>v<w-.01).pop(); if(n) set({wt:String(n)}); } }
