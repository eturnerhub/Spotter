/* ---------- helpers ---------- */
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clone=o=>JSON.parse(JSON.stringify(o));
const newId=()=>Math.random().toString(36).slice(2,10);
const fmt=n=>String(Math.round(n*2)/2);
const fmtT=s=>{ s=Math.max(0,Math.ceil(s)); return Math.floor(s/60)+':'+String(s%60).padStart(2,'0'); };
// a length on a stepper: seconds under a minute, then minutes and seconds
const tLen=s=>{ s=Math.round(+s||0); return s<60? s+'s': fmtT(s); };
const plural=(n,w)=>`${n} ${w}${n===1?'':'s'}`;
// minutes spent training: the clock runs from the first set, and a gap of more than 15 minutes between sets
// (the app left open, a long break) only counts as 15
const IDLE=15*60000;
function workMins(p){ if(!p||!p.s) return 0; const end=Math.min(p.fin||p.e||Date.now(),(p.la||p.s)+IDLE); return Math.max(0,Math.round((end-p.s)/60000)); }
const listJoin=a=>a.length<2? a.join(''): a.slice(0,-1).join(', ')+' and '+a[a.length-1];
/* update live markup to match new markup, touching only what changed. Moving figures keep running, painted pictures
   stay painted, scroll positions, focus and CSS transitions carry on, instead of everything being rebuilt each tap */
// set by the page while it runs (or by a tap, like an opened tile), so a redraw leaves them alone
const RUNTIME_ATTR=/^(data-(t0|fid|lt|done|q|paused|yaw|end)|open)$/;
function nodeKey(n){ if(n.nodeType!==1) return '#'+n.nodeType; if(n.id) return '#'+n.id;
  return n.nodeName+'.'+(n.getAttribute('class')||'').split(' ')[0]+(n.dataset.anim!=null?'|'+n.dataset.anim:'')+(n.dataset.id!=null&&n.nodeName==='LI'?'|'+n.dataset.id:''); }
const sameAttrs=(a,b,ks)=>ks.every(k=>a.getAttribute(k)===b.getAttribute(k));
function syncAttrs(a,b){ for(const at of [...a.attributes]) if(!b.hasAttribute(at.name)&&!RUNTIME_ATTR.test(at.name)) a.removeAttribute(at.name);
  for(const at of b.attributes) if(a.getAttribute(at.name)!==at.value) a.setAttribute(at.name,at.value); }
function morph(a,b){
  if(a.nodeType!==b.nodeType||a.nodeName!==b.nodeName){ a.replaceWith(b); return b; }
  if(a.nodeType!==1){ if(a.nodeValue!==b.nodeValue) a.nodeValue=b.nodeValue; return a; }
  // a painted picture is kept as long as it shows the same thing
  if(a.nodeName==='CANVAS'){ if(sameAttrs(a,b,['class','data-fig','data-u','data-mode','style','data-bld','data-m'])) return a; a.replaceWith(b); return b; }
  // a moving figure keeps running from where it is
  if(a.dataset.anim!=null){ const ca=a.querySelector('canvas,svg'), cb=b.querySelector('canvas,svg');
    if(a.dataset.anim===b.dataset.anim&&a.className===b.className&&ca&&cb&&ca.nodeName===cb.nodeName&&sameAttrs(ca,cb,['data-mode','style'])) return a; }
  syncAttrs(a,b);
  // a control's live state follows the new markup (unless you're typing in it)
  if(a.nodeName==='INPUT'){ if(a.type==='checkbox'||a.type==='radio') a.checked=b.hasAttribute('checked'); else if(b.hasAttribute('value')&&document.activeElement!==a&&a.value!==b.getAttribute('value')) a.value=b.getAttribute('value'); }
  morphKids(a,b); return a; }
function morphKids(a,b){ const pool=new Map();
  for(const o of a.childNodes){ const k=nodeKey(o); if(!pool.has(k)) pool.set(k,[]); pool.get(k).push(o); }
  const news=[...b.childNodes]; let i=0;
  for(const nb of news){ const l=pool.get(nodeKey(nb)), node= l&&l.length? morph(l.shift(),nb): nb, at=a.childNodes[i];
    if(at!==node) a.insertBefore(node,at||null); i++; }
  while(a.childNodes.length>i) a.removeChild(a.lastChild); }
function morphHTML(el,html){ const t=document.createElement('template'); t.innerHTML=html; const b=document.createElement(el.nodeName); b.append(t.content); morphKids(el,b); }
const cap1=t=>t.charAt(0).toUpperCase()+t.slice(1);
const KEY='ethan-workout-v1';
const TMAX=3600;   // the longest timed set or log, in seconds (60 minutes: long cardio, sauna and other recovery)
/* one tap of + or − on a length of time: 5 seconds under a minute, 15 up to 5 minutes, a minute up to 15, then 5 minutes, so 30
   to 60 minutes is a few taps away. Steps land on whole marks (from 0:52, + goes to 0:55), and the bands meet cleanly
   (5:00 − 15 s is 4:45, 15:00 + is 20:00). */
function tStep(cur,dir,lo,hi){ cur=Math.round(+cur||0); const band=x=> x<60? 5: x<300? 15: x<900? 60: 300;
  const n= dir>0? (Math.floor(cur/band(cur))+1)*band(cur): (Math.ceil(cur/band(cur-1))-1)*band(cur-1);
  return Math.max(lo==null?0:lo,Math.min(hi==null?TMAX:hi,n)); }
const RM=matchMedia('(prefers-reduced-motion: reduce)');
const IDRE=/^[a-z0-9]{4,12}$/, DATERE=/^\d{4}-\d{2}-\d{2}$/;
// warm-up, cardio and cool-down moves are named by their part of the session: w-, c-, k-
const BIDRE=/^[wck]-[a-z0-9_]{2,40}$/, okId=id=>IDRE.test(id)||BIDRE.test(id);
const GLOK=()=>typeof GL!=='undefined'&&GL.ok;

/* ---------- dates ---------- */
const DOW=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
const MONTHS=['January','February','March','April','May','June','July','August','September','October','November','December'];
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const parseD=s=>{ const [y,m,d]=s.split('-').map(Number); return new Date(y,m-1,d,12); };
const addD=(s,n)=>{ const d=parseD(s); d.setDate(d.getDate()+n); return iso(d); };
// a day as a number, counting from 1970: two of them can be taken from each other, with no clock or time zone in the way
const dayNo=s=>Date.UTC(+s.slice(0,4),s.slice(5,7)-1,+s.slice(8,10))/864e5;
const dowOf=s=>((dayNo(s)+3)%7+7)%7;
const todayISO=()=>iso(new Date());
const wkStart=s=>addD(s,-dowOf(s));
const daysBetween=(a,b)=>dayNo(b)-dayNo(a);
/* dates and numbers in words, the way this phone writes them. Having the browser set up a wording takes longer than all the rest of Home,
   so the American one is put together here (the same words, letter for letter), and any other is set up once and kept */
const US=navigator.language==='en-US', DATEFMT=new Map();
function dateTxt(x,o){ if(US&&!(o.day&&o.year)){ const w=(x.getDay()+6)%7, m=MONTHS[x.getMonth()], md=[o.month==='long'? m: o.month? m.slice(0,3): '',o.day? x.getDate(): '',o.year? x.getFullYear(): ''].filter(Boolean).join(' ');
    return [o.weekday==='long'? DAYS[w]: o.weekday? DOW[w]: '',md].filter(Boolean).join(', '); }
  const k=Object.entries(o).join(); let f=DATEFMT.get(k); if(!f) DATEFMT.set(k,f=new Intl.DateTimeFormat(undefined,o)); return f.format(x); }
const numTxt=n=> US&&Number.isInteger(n)? String(n).replace(/\B(?=(\d{3})+$)/g,','): n.toLocaleString();
const nice=(s,o)=>dateTxt(parseD(s),o||{weekday:'short',month:'short',day:'numeric'});
const wkDates=ws=>[0,1,2,3,4,5,6].map(i=>addD(ws,i));

/* ---------- science: which muscles get verdicts ---------- */
const MAIN=['chest','lats','upper_back','side_delts','rear_delts','biceps','triceps','abs','quads','hamstrings','glutes','calves'];
// colour families: every muscle, exercise and workout belongs to one, so the same colour means the same thing everywhere
const GRP=m=>((MUSCLES[m]||{}).grp||'Core').toLowerCase();
const GRPN={push:'Push',pull:'Pull',legs:'Legs',core:'Core',warm:'Warm-up'};
function exGroup(id){ const ex=EX[id]; if(!ex||ex.warm) return 'warm'; let b=null,bw=-1; for(const [k,w] of Object.entries(ex.m)) if(w>bw||(w===bw&&MAIN.includes(k))){ bw=w; b=k; } return GRP(b); }
const FOCUS={legs:['quads','hamstrings','glutes','calves'], arms:['biceps','triceps'], chest:['chest'], back:['lats','upper_back'], shoulders:['side_delts','rear_delts'], core:['abs']};
const FOCUS_N={legs:'Legs',arms:'Arms',chest:'Chest',back:'Back',shoulders:'Shoulders',core:'Abs'};
const mName=m=>MUSCLES[m].name, mLow=m=>mName(m).toLowerCase(), mList=ms=>listJoin(ms.map(mLow));
// verb agreement for muscle names: "glutes are", "chest is"
const isPl=ms=>(Array.isArray(ms)? ms: [ms]).length>1||!['chest','upper_back','lower_back'].includes(Array.isArray(ms)? ms[0]: ms);
const vb=(ms,one,many)=> isPl(ms)? many: one;

/* ---------- gear ----------
   A gear set is what you can use in one place. Every exercise lists what it needs:
   need = groups where any one item will do; load = what adds weight; bwOk = still works with no weight. */
// the pieces themselves are in data_equip.js. Old saves use some shorter names, which still work both ways
const EQ_ALIAS=[['barbell','bb'],['kettlebell','kb'],['treadmill','tread'],['foam_roller','foam']], ALIAS=Object.fromEntries(EQ_ALIAS.map(([a,b])=>[b,a]));
const MACH_KEYS=['lat_pull','chest_mach','shoulder_mach','row_mach','leg_press','leg_ext_curl','calf_mach','hip_abd','back_ext','assist_mach','belt_squat','hip_thrust_mach','preacher','rev_hyper'];
const EQUIP=[...Object.keys(GEAR).map(k=>[k,GEAR[k].n]),...EQ_ALIAS.map(([a,b])=>[b,GEAR[a].n]),['machines','Weight machines']];
const EQ_IC=Object.fromEntries([...Object.keys(GEAR).map(k=>[k,GEAR[k].ic]),...EQ_ALIAS.map(([a,b])=>[b,GEAR[a].ic]),['machines','machines']]);
// recovery tools and extras (the cool-down and rest days use them; they don't make a place a gym)
const REC_GEAR=[...Object.keys(GEAR).filter(k=>GEAR[k].c==='recovery'||GEAR[k].c==='spa'),'foam'];
// a need names a piece, or a kind of one: 'bench', 'bench:inc'
const baseEq=k=>{ const i=k.indexOf(':'), b=i>0? k.slice(0,i): k; return ALIAS[b]||b; };
// how a piece is set up at a place (loadout.gearConfig), or null when it was never said: then it counts as any kind of it
const cfgOf=(g,k)=>(g&&g.gearConfig&&g.gearConfig[k])||null;
const EQN=Object.fromEntries(EQUIP);
const NEED={
  db_bench_press:{need:[['bench']],load:'db'}, push_up:{}, decline_push_up:{need:[['bench','chair','step']]},
  db_pullover:{need:[['bench']],load:'db'}, one_arm_row:{need:[['bench','chair']],load:'db'}, db_bent_row:{load:'db'}, rear_delt_fly:{load:'db'},
  seated_ohp:{need:[['bench','chair']],load:'db'}, standing_ohp:{load:'db'}, lateral_raise:{load:'db'}, db_shrug:{load:'db'}, db_curl:{load:'db'}, hammer_curl:{load:'db'},
  oh_tricep_ext:{need:[['bench','chair']],load:'db'}, skull_crusher:{need:[['bench']],load:'db'}, bench_dip:{need:[['bench','chair']]},
  goblet_squat:{load:'db'}, bulgarian_split_squat:{need:[['bench','chair']],load:'db',bwOk:1}, db_rdl:{load:'db'},
  step_up:{need:[['bench','step']],load:'db',bwOk:1}, reverse_lunge:{load:'db',bwOk:1}, hip_thrust:{need:[['bench']],load:'db',bwOk:1},
  glute_bridge:{}, single_leg_rdl:{load:'db',bwOk:1}, single_leg_calf_raise:{load:'db',bwOk:1}, seated_calf_raise:{need:[['bench','chair']],load:'db'},
  wall_sit:{}, lying_leg_raise:{need:[['bench']]}, plank:{}, dead_bug:{}, superman:{}, arm_circles:{}, leg_swings:{}, bodyweight_squat:{}
};
Object.assign(NEED,NEED_MORE);
const DB_LB=[5,8,10,12,15,20,25,30,35,40,45,50,55,60,70,80,90,100,110,120], DB_KG=[2,3,4,5,6,8,10,12,14,16,18,20,22,24,26,28,30,35,40,45,50];
// weights for gear nobody has described piece by piece: bars from empty up in 5 lb steps, kettlebells, cables and machines
const rng=(a,b,st)=>{ const o=[]; for(let v=a;v<=b+1e-9;v+=st) o.push(Math.round(v*10)/10); return o; };
const BAR_MIN={bb:45, ez:20, trap:45, smith:25}, BAR_KG={bb:20, ez:10, trap:20, smith:10}, BAR_TOP={bb:405, ez:205, trap:405, smith:365}, BAR_KEY={bb:'barbell', ez:'ez_bar', trap:'trap_bar'};
const LADDER={
  bb:{lb:rng(45,405,5), kg:rng(20,180,2.5)},
  ez:{lb:rng(20,205,5), kg:rng(10,90,2.5)},
  trap:{lb:rng(45,405,5), kg:rng(20,180,2.5)},
  belt:{lb:rng(5,90,5), kg:rng(2.5,40,2.5)},
  smith:{lb:rng(25,365,5), kg:rng(10,165,2.5)},
  kb:{lb:[10,15,20,25,35,45,53,62,70,80,88], kg:[4,8,12,16,20,24,28,32,36,40]},
  stack:{lb:rng(5,100,5).concat(rng(110,300,10)), kg:rng(2.5,50,2.5).concat(rng(55,140,5))},
  mach:{lb:rng(10,100,5).concat(rng(110,500,10)), kg:rng(5,50,2.5).concat(rng(55,230,5))}};
const ladder=ld=>{ const L=LADDER[ld]; if(!L) return []; return S.unit==='kg'? L.kg.map(v=>Math.round(v/KG*100)/100): L.lb.slice(); };
// the weights this person can pick for an exercise: their own dumbbells/kettlebells, or the standard steps for barbells, kettlebells, cables or machines
const pairOnly=exId=>EX[exId]&&EX[exId].eq==='pair';
const dbPairs=g=>(g&&g.db||[]).filter(w=>!(g.one||[]).some(o=>Math.abs(o-w)<.01));
const kbPairs=g=>(g&&g.kb||[]).filter(w=>!(g.kbOne||[]).some(o=>Math.abs(o-w)<.01));
// the same list in pounds, worked out in the units you use so the steps are round ones there
const inU=(lo,hi,st)=> S.unit==='kg'? rng(lo,hi,st).map(v=>Math.round(v/KG*100)/100): rng(lo,hi,st);
const rU=(lb,q)=>Math.round(toU(lb)/q)*q;
// what the empty bar weighs here, and every weight it goes to: up in the smallest jump your plates allow, to the most they reach
/* a number from a setup sheet as it's sold in the units you use: a 45 lb bar is a 20 kg bar, and 5 lb jumps are 2.5 kg ones. Bars go by
   that whenever they're read (barNum), so changing units never leaves you with a 20.4 kg bar. Anything else you own keeps its real weight */
const twinW=(k,f,v,kg)=>{ const F=(GCFG[k]||[]).find(x=>x.k===f); if(!F||!F.kg||!(v>0)) return v; const lb=x=>Math.round(x/KG*100)/100, i= kg? F.o.indexOf(v): F.kg.findIndex(x=>x>0&&Math.abs(lb(x)-v)<.02); return i<0||!((kg? F.kg: F.o)[i]>0)? v: kg? lb(F.kg[i]): F.o[i]; };
const barNum=(k,f,v)=> k==='barbell'||k==='ez_bar'||k==='trap_bar'? twinW(k,f,v,S.unit==='kg'): v;
const barMin=(ld,g)=>{ const c=cfgOf(g,BAR_KEY[ld]); return c&&c.bar? barNum(BAR_KEY[ld],'bar',c.bar): S.unit==='kg'&&BAR_KG[ld]? Math.round(BAR_KG[ld]/KG*100)/100: BAR_MIN[ld]||0; };
function barLoads(ld,g){ const B=cfgOf(g,'barbell'), c=cfgOf(g,BAR_KEY[ld])||{}, kg=S.unit==='kg', q=kg?.5:1, bar=rU(barMin(ld,g),q), st=ld!=='smith'&&B&&B.step? Math.max(kg?.25:.5,rU(barNum('barbell','step',B.step),kg?.25:.5)): kg? 2.5: 5, N=(k,f,v)=>+v>0? barNum(k,f,+v): 0;
  // the EZ-bar and trap bar take the barbell's plates unless you gave them a limit of their own
  const top=B? N('barbell','max',B.max): 0, plates= top? top-barMin('bb',g): 0, max= ld==='bb'? top: +c.max>0? N(BAR_KEY[ld],'max',c.max): ld!=='smith'&&plates>0? barMin(ld,g)+plates: 0;
  return inU(bar,Math.max(bar,max? Math.floor(toU(max)+.01): Math.round(toU(BAR_TOP[ld]))),st); }
// weight that adds to your own: what a vest, a dip belt, ankle weights or a plate can be set to at this place, lightest first
function addLoads(k,g){ const c=cfgOf(g,k)||{}, kg=S.unit==='kg', up=a=>[...new Set(a.map(v=>Math.round(v*100)/100))].sort((x,y)=>x-y);
  if(!hasEq(g,k)) return [];
  if(k==='vest') return c.adj? inU(Math.max(kg?.5:1,rU(c.step||5,kg?.5:.5)),Math.max(1,toU(c.w||20)),Math.max(kg?.5:1,rU(c.step||5,kg?.5:.5))): c.w? [c.w]: inU(kg?5:10,kg?10:20,kg?2.5:5);
  if(k==='ankle_wt') return (c.w||[]).length? up(c.w): inU(kg?1:2,kg?2.5:5,kg?1.5:3);
  if(k==='plates') return (c.w||[]).length? up(c.w): inU(kg?5:10,kg?20:45,kg?5:10);
  if(k==='dip_belt'){ if(c.src==='db'&&(g.db||[]).length) return up(g.db); if(c.src==='max'&&c.max) return inU(kg?2.5:5,Math.max(kg?2.5:5,toU(c.max)),kg?2.5:5);
    // one plate or a few on the chain: every weight your sizes make, up to two of each
    const P=(cfgOf(g,'plates')||{}).w||[]; if(P.length){ let L=[0]; for(const w of P) L=L.flatMap(x=>[x,x+w,x+2*w]); return up(L.filter(x=>x>0&&x<=180)).slice(0,40); }
    const B=cfgOf(g,'barbell')||{}, st=kg? Math.max(1.25,rU((B.step||5.5)/2,.25)): Math.max(2.5,(B.step||10)/2); return inU(st,Math.min(kg?60:135,B.max? Math.max(st,toU(B.max-(B.bar||45))): kg?40:90),st); }
  return []; }
// the two exercises made for a dip belt take their weight from it when you have one
const BELTED=new Set(['weighted_pull_up','weighted_chest_dip']), onBelt=(id,g)=>BELTED.has(id)&&hasEq(g,'dip_belt');
function ownW(exId,g){ const ld=(NEED[exId]||{}).load;
  if(onBelt(exId,g)) return addLoads('dip_belt',g);
  if(ld==='db') return (pairOnly(exId)? dbPairs(g): (g&&g.db||[])).slice().sort((a,b)=>a-b);
  if(ld==='kb'&&Array.isArray(g&&g.kb)&&g.kb.length){ const a=pairOnly(exId)? kbPairs(g): g.kb; return (a.length? a: g.kb).slice().sort((a,b)=>a-b); }
  // plates go on in pairs, so a plate loaded machine steps by 5 a side
  if(ld==='mach'&&g&&g.id&&modeOf(exId,g)==='plates_per_side') return S.unit==='kg'? rng(5,250,5).map(v=>Math.round(v/KG*100)/100): rng(10,600,10);
  if(BAR_TOP[ld]) return barLoads(ld,g);
  return ladder(ld); }
// the templates a new place starts from. gv: 2 says its pieces are named one by one (older saves are brought up to date in cleanGearSet)
const FULL_BAR={bar:45,max:0,step:5}, GYM_CFG={barbell:FULL_BAR,ez_bar:{bar:20,max:'share'},trap_bar:{bar:45,max:'share'},bench:{t:'dec'},pullup:{t:'full'},step:{k:['low','med','full']},cable:{t:'dual'},leg_ext_curl:{t:'both'},treadmill:{t:'std'},bike:{k:['up','rec','air']}};
const GEAR_PRESETS={
  home:{gv:2,name:'Home',icon:'home',has:{db:1,bench:1,out:1},db:[10,15,20,25],gearConfig:{bench:{t:'inc'}},note:'A few pairs of dumbbells and an adjustable bench'},
  apt:{gv:2,name:'Apartment gym',icon:'apt',has:{db:1,bench:1,step:1,cable:1,treadmill:1,tread:1,bike:1},db:[5,10,15,20,25,30,35,40,45,50],gearConfig:{bench:{t:'inc'},step:{k:['med']},cable:{t:'single'},treadmill:{t:'std'},bike:{k:['up']}},note:'Dumbbells, a bench, a cable machine, a treadmill and a bike'},
  hotel:{gv:2,name:'Hotel gym',icon:'hotel',has:{db:1,bench:1,treadmill:1,tread:1,bike:1},db:[5,10,15,20,25,30,35,40,45,50],gearConfig:{bench:{t:'inc'},treadmill:{t:'std'},bike:{k:['up']}},note:'Dumbbells, a bench, a treadmill and a bike'},
  gym:{gv:2,name:'Commercial Gym',icon:'gym',
    has:{db:1,bench:1,step:1,barbell:1,bb:1,ez_bar:1,trap_bar:1,plates:1,rack:1,smith:1,kettlebell:1,kb:1,pullup:1,dip_bar:1,landmine:1,bands:1,ab_wheel:1,med_ball:1,slam_ball:1,
      cable:1,lat_pull:1,chest_mach:1,shoulder_mach:1,row_mach:1,assist_mach:1,leg_press:1,leg_ext_curl:1,calf_mach:1,hip_abd:1,hip_thrust_mach:1,back_ext:1,preacher:1,machines:1,
      treadmill:1,tread:1,stair_climber:1,elliptical:1,bike:1,rower:1,skierg:1,sled:1,ropes:1,mat:1,foam_roller:1,foam:1},
    db:[5,10,15,20,25,30,35,40,45,50,55,60,65,70,75,80,85,90,95,100,110,120], gearConfig:GYM_CFG,
    note:'Every dumbbell, barbells, cables, machines and cardio'},
  travel:{gv:2,name:'Travel / Bands Only',icon:'hotel',has:{bands:1,out:1},db:[],gearConfig:{bands:{loop:LOOP5,door:1}},note:'A set of loop bands, bodyweight and room to walk or run'},
  park:{gv:2,name:'Park',icon:'park',has:{pullup:1,bench:1,step:1,out:1},db:[],gearConfig:{pullup:{t:'full'},bench:{t:'flat'},step:{k:['med']}},note:'A pull-up bar, a bench, steps and room to run'},
  bw:{gv:2,name:'Bodyweight',icon:'bw',has:{chair:1,table:1,out:1},db:[],note:'Just you, a sturdy chair and a table'}
};
// equipment in plain words: what a move needs, and whether dumbbells are an optional extra
const EQA=Object.fromEntries([...Object.keys(GEAR).map(k=>[k,GEAR[k].a]),...EQ_ALIAS.map(([a,b])=>[b,GEAR[a].a]),['machines','a weight machine'],...Object.entries(GEAR_ISA)]);
const orList=a=> a.length<2? a[0]: a.slice(0,-1).join(', ')+' or '+a[a.length-1];
// one group of a need in words. Several kinds of the same piece ("a cable machine with a bar, or with a rope") are just the piece
const needTxt=g=>{ const by={}; for(const k of g) (by[baseEq(k)]=by[baseEq(k)]||[]).push(k); return orList([...new Set(Object.values(by).map(L=>L.length>1||!EQA[L[0]]? EQA[baseEq(L[0])]: EQA[L[0]]))]); };
function gearNeed(id){ const n=NEED[id]||{}, parts=(n.need||[]).map(needTxt); if(n.load==='db'&&!n.bwOk) parts.unshift('dumbbells'); return parts; }
const gearOpt=id=>{ const n=NEED[id]||{}; return n.load==='db'&&!!n.bwOk; };
function gearText(id){ const p=gearNeed(id); return p.length? cap1(listJoin(p)): 'No equipment'; }
// figures leave the dumbbells out when the day's equipment has none and the move works without them
function figMap(id){ const ex=EX[id], n=NEED[id]; if(!ex||!n||!gearOpt(id)||!ex.anim||!ex.anim.db||ex.anim.db==='none') return id;
  let g=null; try{ g=gearOf((typeof ui!=='undefined'&&ui.date)||todayISO()); }catch(e){ return id; } return g&&avail(id,g)==='bw'? bwVar(id): id; }
// check whether gear set g satisfies equipment key k (handles legacy aliases & umbrella `machines`)
// ("machines" on its own is an old save's answer, any weight machine. Once a place lists its machines one by one, only those
// count: a seated row machine doesn't mean there's a leg extension)
// 'bench:inc' asks for a kind of a piece (GEAR_IS). A piece whose kind was never said counts as any of them
function hasEq(g,k){ if(!g||!g.has) return false; const i=k.indexOf(':');
  if(i>0){ const b=ALIAS[k.slice(0,i)]||k.slice(0,i), c=cfgOf(g,b), is=(GEAR_IS[b]||{})[k.slice(i+1)]; return hasEq(g,b)&&(!c||!is||!!is(c,g)); }
  if(k==='machines') return !!g.has.machines&&!MACH_KEYS.some(m=>g.has[m]); if(g.has[k]) return true;
  for(const [a,b] of EQ_ALIAS) if((k===a&&g.has[b])||(k===b&&g.has[a])) return true;
  // legacy gym profiles saved with `machines:1` before granular machine keys existed still unlock machine moves
  if(MACH_KEYS.includes(k)&&g.has.machines&&!MACH_KEYS.some(m=>g.has[m])) return true;
  return false; }
// what this gear set can do with an exercise: 'db', 'bb', 'ez', 'trap', 'smith', 'kb', 'stack', 'mach', 'belt', 'bw' or false
function avail(id,g){ const n=NEED[id]||{}; if(!g) return 'bw';
  for(const grp of (n.need||[])) if(!grp.some(k=>hasEq(g,k))) return false;
  if(n.soft&&!softOk(id,g)) return false;
  if(onBelt(id,g)&&addLoads('dip_belt',g).length) return 'belt';
  // two kettlebells at once needs a pair (a gym's rack, with no weights listed, has them)
  if(n.load==='kb'&&(g.kb||[]).length&&pairOnly(id)&&!kbPairs(g).length) return false;
  if(n.load==='db'){ if(g.has.db&&(pairOnly(id)? dbPairs(g): (g.db||[])).length) return 'db'; return n.bwOk? 'bw': false; }
  if(LADDER[n.load]) return n.load;
  return 'bw'; }
/* ---------- upgraded / newly available gym gear detection ----------
   Compares today's effective loadout against the user's saved default loadout. When visiting a gym (or equipping
   a richer temporary loadout), deltaGear holds the newly available barbells, cables, machines, and stations. */
const UPGRADE_GEAR=['barbell','bb','ez_bar','trap_bar','rack','smith','kettlebell','kb','dip_bar','dip_belt','landmine','pullup','rings','sliders','ab_wheel','cable',...MACH_KEYS,'machines'];
function deltaGearBetween(g,base){ const out=new Set();
  if(!g||!base||g.id===base.id) return out;
  for(const k of UPGRADE_GEAR) if(hasEq(g,k)&&!hasEq(base,k)) out.add(k);
  return out; }
function deltaGearOf(d){ const g=gearOf(d), base=S.gear&&S.gear.sets[S.gear.def]; return deltaGearBetween(g,base); }
function deltaSummary(delta){ const cats=[];
  if(['barbell','bb','ez_bar','trap_bar','rack','smith','landmine'].some(k=>delta.has(k))) cats.push('barbells');
  if(['cable','lat_pull'].some(k=>delta.has(k))) cats.push('cables');
  if([...MACH_KEYS.filter(k=>k!=='lat_pull'),'machines'].some(k=>delta.has(k))) cats.push('machines');
  if(!cats.length&&['dip_bar','pullup','rings','kettlebell','kb'].some(k=>delta.has(k))) cats.push('gym stations');
  return cats.length? listJoin(cats): 'gym equipment'; }
function exUsesDelta(exId,delta,g,base){ if(!delta||!delta.size||!EX[exId]||EX[exId].warm) return false;
  if(g&&!avail(exId,g)) return false;
  const n=NEED[exId]||{};
  // genuine upgrade: at least one required equipment group uses newly available gear not already in the user's base loadout
  for(const grp of (n.need||[])){
    const hasDelta=grp.some(k=>delta.has(k)||delta.has(baseEq(k)));
    const hadBase=base&&grp.some(k=>hasEq(base,k));
    if(hasDelta&&!hadBase) return true;
  }
  const ld=n.load||'';
  if(BAR_TOP[ld]&&['barbell','bb','ez_bar','trap_bar','smith'].some(k=>delta.has(k))) return !base||!avail(exId,base);
  if((ld==='stack'||ld==='mach')&&(delta.has('cable')||delta.has('machines')||MACH_KEYS.some(k=>delta.has(k)))) return !base||!avail(exId,base);
  return false; }
// default ON whenever newly available upgraded gear is active today; user can toggle OFF in Edit Today's Workout
function prioritizeNewGear(d){ const dt=d||todayISO(); if(!deltaGearOf(dt).size) return false;
  const X=S.dayx&&S.dayx[dt]; return !(X&&X.newGear===0); }
const LIMITS={
  shoulder:{n:'Shoulder',ex:['seated_ohp','bench_dip','db_pullover','oh_tricep_ext','decline_push_up','standing_ohp','pike_push_up','bb_ohp','band_press','upright_row','db_fly','pull_up','ath_db_push_press','yog_downward_dog','yog_warrior_1']},
  elbow:{n:'Elbow',ex:['skull_crusher','oh_tricep_ext','bench_dip','diamond_push_up']},
  wrist:{n:'Wrist',ex:['push_up','decline_push_up','bench_dip','pike_push_up','diamond_push_up','mountain_climber','bird_dog','inchworm','burpee','yog_downward_dog']},
  back:{n:'Lower back',ex:['db_rdl','single_leg_rdl','superman','lying_leg_raise','bb_deadlift','bb_rdl','bb_row','back_squat','kb_swing','good_morning',
    // newer library: hard landings, legs-up core work and loaded twisting (gentler twists and band work stay, with a note)
    'ply_squat_jump','ply_broad_jump','lnd_step_off_stick','lnd_mini_jump_stick','pil_hundred','rot_db_chop','rot_db_lift','rot_step_pivot_drive','rot_half_kneel_chop']},
  knee:{n:'Knee',ex:['bulgarian_split_squat','reverse_lunge','step_up','goblet_squat','wall_sit','split_squat','lateral_lunge','back_squat','kb_goblet_squat','sumo_squat','leg_extension','ath_lateral_shuffle',
    // newer library: jumps, landings and deep knee bends (gentle kneeling stretches stay, with a "pad your knees" note)
    'ply_squat_jump','ply_broad_jump','ply_lateral_skater','ply_box_jump','ath_pogo_hop','ath_fast_feet','ath_explosive_step_up','lnd_snap_down','lnd_single_leg_snap','lnd_step_off_stick','lnd_mini_jump_stick','lnd_broad_hop_stick','lnd_lateral_hop_stick','lnd_single_leg_hop_stick','lnd_quarter_turn_stick','bal_barre_plie','bal_barre_squat_pulse','mob_worlds_greatest','rot_step_pivot_drive']}
};
/* ---------- unified exercise catalog normalizer ----------
   Standardizes every exercise in EX across all data packs with:
   - pillar: one of the 7 Batch 2 Universal Pillars
   - safety: {limits, supine_late_preg, prone_preg, high_impact, bone_caution}
   - inc:    {seated_ok, one_arm_ok, one_leg_ok, senior_ok, teen_ok} (Batch 3 ready)
   - anim:   safe timing-only stub {np:1,...} when no 3D pose exists yet
   And dynamically merges explicit safety flags into LIMITS, SUPINE, PRONE, JUMPS and BONE_FLEX. */
const PILLAR_IDS=['strength','bodyweight','cardio','conditioning','mobility','mindbody','sports'];
const ZONES=['rack','db','cable','machine','pull_dip','floor','cardio','recovery'];
const EX_KINDS=['steady','int','cond','mob','rec'];
(function normCatalog(){
  const addU=(arr,k)=>{ if(Array.isArray(arr)&&!arr.includes(k)) arr.push(k); };
  const hasAny=(arr,k)=>Array.isArray(arr)&&arr.includes(k);
  const inferPillar=(k,ex)=>{
    if(PILLAR_IDS.includes(ex.pillar)) return ex.pillar;
    if(ex.rec||ex.ph==='cool'||ex.cat==='Stretch') return 'mobility';
    if(ex.ph==='cardio'||ex.cardio) return ex.kind==='int'||ex.kind==='cond'? 'conditioning': 'cardio';
    if(/^(yog_|pil_|bal_)/.test(k)) return 'mindbody';
    if(/^(ply_|ath_|lnd_|rot_)/.test(k)||ex.pw) return 'sports';
    if(/^(mob_)/.test(k)||ex.ph==='warm') return 'mobility';
    const n=NEED[k]||{};
    if(!n.load&&!(n.need||[]).some(g=>g.some(x=>['barbell','ez_bar','trap_bar','smith','cable','machines','kettlebell',...MACH_KEYS].includes(baseEq(x))))) return 'bodyweight';
    return 'strength';
  };
  for(const [k,ex] of Object.entries(EX)){
    ex.pillar=inferPillar(k,ex);
    if(ex.zone&&!ZONES.includes(ex.zone)) delete ex.zone;
    if(ex.portable!=null) ex.portable=ex.portable? 1: 0;
    if(ex.kind&&!EX_KINDS.includes(ex.kind)) delete ex.kind;
    if(ex.met!=null){ const mv=+ex.met; if(mv>0&&mv<=20) ex.met=Math.round(mv*10)/10; else delete ex.met; }
    // safety flags: merge existing table membership with explicit ex.safety tags
    const s=ex.safety&&typeof ex.safety==='object'? ex.safety: {};
    const lims=new Set(Array.isArray(s.limits)? s.limits: []);
    for(const [lk,lo] of Object.entries(LIMITS)) if(lo.ex.includes(k)) lims.add(lk);
    const sup= s.supine_late_preg!=null? (s.supine_late_preg?1:0): (hasAny(SUPINE,k)?1:0);
    const prn= s.prone_preg!=null? (s.prone_preg?1:0): (hasAny(PRONE,k)?1:0);
    const imp= s.high_impact!=null? (s.high_impact?1:0): (hasAny(JUMPS,k)?1:0);
    const bone= s.bone_caution!=null? (s.bone_caution?1:0): (hasAny(BONE_FLEX,k)?1:0);
    if(imp&&ex.ph!=='warm') lims.add('knee');
    ex.safety={limits:[...lims], supine_late_preg:sup, prone_preg:prn, high_impact:imp, bone_caution:bone};
    // push back into runtime limit tables so every filter/swap respects single-source tagging
    for(const lk of ex.safety.limits) if(LIMITS[lk]) addU(LIMITS[lk].ex, k);
    if(sup) addU(SUPINE, k);
    if(prn) addU(PRONE, k);
    if(imp) addU(JUMPS, k);
    if(bone) addU(BONE_FLEX, k);
    if(ex.heat) addU(HEATX, k);
    if(ex.cold) addU(COLDX, k);
    // Batch 3 inclusive metadata defaults (preserved if explicitly tagged)
    const inc=ex.inc&&typeof ex.inc==='object'? ex.inc: {};
    const upperOnly=!ex.warm&&Object.keys(ex.m||{}).length>0&&Object.keys(ex.m).every(m=>!['quads','hamstrings','glutes','calves','adductors'].includes(m));
    ex.inc={
      seated_ok: inc.seated_ok!=null? (inc.seated_ok?1:0): (upperOnly&&!imp&&!/pull_up|chin_up|push_up|dip|plank|burpee|mountain|inchworm|barbell_row|bb_row|pendlay/.test(k)? 1: 0),
      one_arm_ok: inc.one_arm_ok!=null? (inc.one_arm_ok?1:0): ((upperOnly&&(ex.uni||ex.eq==='one'||ex.eq==='pair'||ex.eq==='cable'))? 1: 0),
      one_leg_ok: inc.one_leg_ok!=null? (inc.one_leg_ok?1:0): ((!upperOnly&&!ex.warm&&!!ex.uni)? 1: 0),
      senior_ok: inc.senior_ok!=null? (inc.senior_ok?1:0): (!imp&&!bone&&!ex.pw? 1: 0),
      teen_ok: inc.teen_ok!=null? (inc.teen_ok?1:0): (!/good_morning|nordic/.test(k)? 1: 0)
    };
    if(ex.tree){ ex.inc.tree=ex.tree; ex.inc.tier=ex.tier; ex.inc.prereq=ex.prereq||null; }
    else if(inc.tree){ ex.tree=inc.tree; ex.tier=inc.tier; ex.prereq=inc.prereq||null; }
    // guaranteed clean no-animation fallback stub for any pose-less exercise
    if(!ex.rec&&!('anim' in ex)) ex.anim={np:1, db:'none', props:[], tAB:ex.pw?.6:1.2, tBA:ex.pw?1.4:1.6, stepU:(ex.steps||[]).map((_,i)=>i)};
  }
})();
/* ---------- bodyweight skill trees & progression ladders (Pack B) ----------
   Every ladder chains Tier 1 -> Tier N via prereq and unlock mastery targets ({sets,reps} or {sets,sec}).
   Equipment-aware bridging skips tiers needing gear you don't have (e.g. rings/bands) cleanly. */
const TREES={
  push_h:{n:'Push-Up Ladder'}, push_v:{n:'Handstand Push-Up Ladder'}, dip:{n:'Dip Ladder'},
  pull_v:{n:'Pull-Up Ladder'}, pull_h:{n:'Inverted Row Ladder'},
  squat_uni:{n:'Pistol Squat Ladder'}, hinge_bw:{n:'Glute & Hamstring Ladder'},
  core_lsit:{n:'Core & L-Sit Ladder'}, balance:{n:'Core Balance Ladder'}
};
const TREE_STEPS={};
for(const [k,ex] of Object.entries(EX)) if(ex.tree&&TREES[ex.tree]){ (TREE_STEPS[ex.tree]=TREE_STEPS[ex.tree]||[]).push(k); }
for(const tr in TREE_STEPS) TREE_STEPS[tr].sort((a,b)=>(EX[a].tier||0)-(EX[b].tier||0));
function treeMeta(id){ const ex=EX[id]; if(!ex||!ex.tree||!TREES[ex.tree]) return null;
  const steps=TREE_STEPS[ex.tree]||[], idx=steps.indexOf(id);
  return {tree:ex.tree, name:TREES[ex.tree].n, tier:ex.tier||(idx+1), total:steps.length, steps, prev:ex.prereq||(idx>0? steps[idx-1]: null), next:idx>=0&&idx+1<steps.length? steps[idx+1]: null, unlock:ex.unlock||null}; }
function treeBadge(id){ const m=treeMeta(id); return m? `Step ${m.tier} of ${m.total} · ${m.name}`: ''; }
function treeUnlockTxt(id){ const ex=EX[id], u=ex&&ex.unlock; if(!u) return '';
  return u.sec? `${u.sets||3} × ${u.sec}s`: `${u.sets||3} × ${u.reps}${ex.uni?' each side':''}`; }
// equipment- & safety-aware bridging up or down a ladder
function treeNextValid(id,g,lim){ const m=treeMeta(id); if(!m) return null; const i=m.steps.indexOf(id);
  for(let j=i+1;j<m.steps.length;j++){ const k=m.steps[j]; if((!g||avail(k,g))&&!(lim&&lim.has(k))) return k; } return null; }
function treePrevValid(id,g,lim){ const m=treeMeta(id); if(!m) return null;
  let cur=EX[id]&&EX[id].prereq; const seen=new Set([id]);
  while(cur&&EX[cur]&&!seen.has(cur)){ seen.add(cur); if((!g||avail(cur,g))&&!(lim&&lim.has(cur))) return cur; cur=EX[cur].prereq; }
  const i=m.steps.indexOf(id);
  for(let j=i-1;j>=0;j--){ const k=m.steps[j]; if((!g||avail(k,g))&&!(lim&&lim.has(k))) return k; } return null; }
// did the user meet this tier's mastery target cleanly (never rated Hard, zero missed sets),
// confirmed across 2 clean sessions OR 1 clearly Easy (f === 'e') session?
function treeMastered(id,d){ const ex=EX[id], u=ex&&ex.unlock; if(!u||typeof exHist!=='function') return false;
  const hist=(exHist()[id]||[]).filter(h=>h.d<d); if(!hist.length) return false;
  const needSets=u.sets||3;
  const clean=h=>!!(h&&h.f!=='h'&&!h.miss&&(u.sec? h.sets.filter(x=>(x.s||0)>=u.sec).length>=needSets: h.sets.filter(x=>eqReps(x)>=(u.reps||10)).length>=needSets));
  if(!clean(hist[0])) return false;
  return hist[0].f==='e' || (hist.length>=2 && clean(hist[1])); }
// did the user struggle on this non-loaded bodyweight skill (Hard, missed sets, or 2+ reps / 10+ sec short)?
function treeStruggled(id,d){ const ex=EX[id]; if(!ex||!ex.tree||typeof lastExp!=='function') return false;
  const H=lastExp(id,d); if(!H) return false;
  if(H.sets.some(x=>(x.w||0)>0||x.aw>0)) return false; // loaded sets scale by weight, not bodyweight tier
  if(H.f==='h'||H.miss>0) return true;
  if(ex.type==='time') return H.sets.some(x=>x.ps&&(x.s||0)<=x.ps-10);
  return H.sets.some(x=>x.pr&&xReps(x)<=x.pr-2); }
function treeEval(id,d,g,lim){ const ex=EX[id]; if(!ex||!ex.tree) return {state:'stay',target:null,cur:id};
  if(treeMastered(id,d)){ const nx=treeNextValid(id,g,lim); if(nx) return {state:'up',target:nx,cur:id}; }
  if(treeStruggled(id,d)){ const pv=treePrevValid(id,g,lim); if(pv) return {state:'down',target:pv,cur:id}; }
  return {state:'stay',target:null,cur:id}; }
// moves that wait until you're ready: no pull-ups before your first one, no harder push-ups before 5 in a row
const notYet=p=>{ const pick=new Set(Object.values((typeof S!=='undefined'&&S&&S.pref&&S.pref.tree)||{}));
  return [...(p.pull==='none'? ['pull_up','chin_up','chest_to_bar_pull_up','lsit_pull_up','archer_pull_up']: []),
    ...(p.push==='lo'? ['decline_push_up','pike_push_up','diamond_push_up','archer_push_up','pseudo_planche_push_up','wall_handstand_push_up']: [])].filter(k=>!pick.has(k)); };
/* positions a move asks your body to get into and hold. Your answer for each (Profile, or a swap mid-workout) decides
   which moves wait: "held" ones keep you in the position the whole set, "deep" ones need the full range, and "all" ones
   stay with a shorter range unless the position is out of reach for now. Tight spots get their stretches in every
   warm-up and cool-down; a position you can reach but not hold gets a move that builds the strength for it. */
const POS={
  hinge:{n:'Bending over', s:'bend', q:'Stand tall, soften your knees, and push your hips back as if closing a car door with them. How far can your chest go toward level with the floor while your back stays flat?',
    held:['db_bent_row','rear_delt_fly','bb_row','tricep_kickback'], deep:['bb_deadlift','kb_deadlift','single_leg_rdl','kb_swing'], all:['db_rdl','bb_rdl'],
    opt:{ok:'All the way, back stays flat', tight:'Partway, then my back rounds or the backs of my legs pull', weak:'I get there, but my back tires fast holding it', hard:'Hard to get into at all', pain:'It hurts my back'},
    str:['hams','lowback'], build:['superman','bird_dog','glute_bridge'], days:['lower','legs','full','pull'],
    note:'Lower only as far as your back stays flat. That point gets lower as you loosen up.'},
  squat:{n:'Squatting low', s:'squat', q:'Feet about shoulder width, heels down. How low can you sit while your chest stays up?',
    held:[], deep:['back_squat','bulgarian_split_squat','lateral_lunge'], all:['goblet_squat','kb_goblet_squat','sumo_squat'],
    opt:{ok:'Thighs level with the floor, heels down', tight:'My heels lift or I tip forward', weak:'I get down, but standing up is hard or my knees cave in', hard:"I can't get very low", pain:'It hurts my knees or hips'},
    str:['calves','hips'], build:['glute_bridge','wall_sit','step_up'], days:['lower','legs','full'],
    note:'Heels on a small plate or a book, and only as low as your heels stay down.'},
  ovh:{n:'Arms overhead', s:'reach', q:'Stand with your back against a wall and raise straight arms overhead. Can your thumbs touch the wall while your lower back stays on it?',
    held:[], deep:['standing_ohp','bb_ohp','pike_push_up','oh_tricep_ext','db_pullover','band_press'], all:['seated_ohp'],
    opt:{ok:'Thumbs touch the wall, back stays flat', tight:'My arms stop short or my back arches', weak:'They get there, but shake holding a weight', pain:'My shoulder pinches'},
    str:['chest','upper'], build:['prone_y_raise','lateral_raise'], days:['upper','push','full'],
    note:'Press only as high as you can without your back arching.'}};
const MOBLV=['ok','tight','weak','hard','pain'];
// what can be off about a workout, from the rating at the end of one
const WFB_WHY={long:'Too long',hard:'Too hard',easy:'Too easy',cardio:'Too much cardio',moves:"Didn't like some exercises",awk:'Some positions felt awkward'};
const mobOf=(p,k)=>((p||S.prof).mob||{})[k]||'';
// what waits for now, for each answer
function posLim(p){ const o=[]; for(const k in POS){ const v=mobOf(p,k), P=POS[k]; if(!v||v==='ok') continue; o.push(...P.held,...P.deep); if(v==='hard'||v==='pain') o.push(...P.all); } return o; }
// a move that stays with a shorter range: what to do differently
function posNote(ex,p){ for(const k in POS){ const v=mobOf(p,k), P=POS[k]; if((v==='tight'||v==='weak')&&P.all.includes(ex)) return P.note+(v==='weak'?' Go light and slow: this builds the strength to hold it.':''); } return ''; }
// which position a move needs, if any
const posFor=ex=>Object.keys(POS).find(k=>[...POS[k].held,...POS[k].deep,...POS[k].all].includes(ex))||'';
// the tight spots that get stretches: the ones you picked, plus the ones behind a position that's tight right now
const effTight=p=>{ p=p||S.prof; return [...new Set([...(p.tight||[]),...Object.keys(POS).filter(k=>['tight','hard'].includes(mobOf(p,k))).flatMap(k=>POS[k].str)])].filter(t=>TIGHT[t]); };
// time to check a position again: three weeks after you last answered
const mobDue=()=>{ const p=S.prof; return Object.keys(POS).some(k=>['tight','weak','hard'].includes(mobOf(p,k)))&&DATERE.test(p.mobAt||'')&&daysBetween(p.mobAt,todayISO())>=21; };
// moves you set aside (didn't like them, or they hurt) and the ones you liked
const prefNo=()=>{ try{ return S&&S.pref? Object.keys(S.pref.no||{}): []; }catch(e){ return []; } };
const liked=k=>{ try{ return !!(S&&S.pref&&S.pref.like&&S.pref.like[k]); }catch(e){ return false; } };
/* how much of each muscle you want. Main muscles: skip this week, less, normal, more, most. The smaller ones get their
   work from other moves unless you ask for more, which adds a move that works them directly. (autopilot.js) */
const MINOR={front_delts:{days:['push','upper','full'],moves:['front_raise','seated_ohp','standing_ohp','pike_push_up']},
  traps:{days:['pull','upper','full'],moves:['db_shrug','upright_row']}, forearms:{days:['pull','upper','full'],moves:['hammer_curl']},
  obliques:{days:['full','lower','legs','upper','push','pull'],moves:['plank','dead_bug','lying_leg_raise']},
  lower_back:{days:['lower','legs','full','pull'],moves:['superman','bird_dog']}, adductors:{days:['lower','legs','full'],moves:['sumo_squat','lateral_lunge']}};
// -2 means skipped for the week that starts on ws; a skip lasts one week, then the muscle catches up
function mLevel(m,ws){ const P=(typeof S!=='undefined'&&S&&S.pref)||{}; ws=ws||wkStart(todayISO()); if((P.skip||{})[m]===ws) return -2; const v=prioOf(m,ws); return v==='focus'? 2: v==='maintain'? -1: 0; }
// a focus lasts for the 4-week block it was picked in, then everything is back on Auto
function prioOn(ws){ const P=typeof S!=='undefined'&&S&&S.priorityPlan; if(!P||!P.blk) return false; const n=daysBetween(P.blk,ws||wkStart(todayISO())); return n>=0&&n<28; }
function prioOf(m,ws){ return prioOn(ws)&&S.musclePriority[m]||'auto'; }
const wkNo=ws=>{ try{ const w=S.pref.wkno; return w&&w.ws===ws? w.ex: []; }catch(e){ return []; } };
// how your last few workout ratings shift things: each "too hard" or "too long" trims the weekly sets a little, each
// "too easy" adds a little, "too much cardio" trims cardio. Only the last six ratings in six weeks count, so it eases back.
function fbBias(){ let v=0,c=0,n=0,ez=false; const t=todayISO(); try{ for(const d of Object.keys(S.wfb||{}).sort().reverse()){ if(daysBetween(d,t)>42||n++>=6) break;
  const W=S.wfb[d]; for(const x of W.why){ if(x==='hard') v-=1; else if(x==='easy') v+=1; else if(x==='long') v-=.5; else if(x==='cardio'){ if(W.c==='less') c-=1; else if(W.c==='easy') ez=true; } } } }catch(e){}
  return {vol:Math.max(-3,Math.min(2,v)), card:Math.max(-2,Math.min(0,c)), easy:ez}; }
// active main muscles: Seated / Wheelchair mode focuses weekly targets & bars on upper body + core
const SEATED_MAIN=['chest','lats','upper_back','side_delts','rear_delts','biceps','triceps','abs'];
const activeMain=p=> seatedOn(p)? SEATED_MAIN: MAIN;
const UPPER_M=new Set(['chest','front_delts','side_delts','rear_delts','lats','upper_back','traps','biceps','triceps','forearms']);
const LOWER_M=new Set(['quads','hamstrings','glutes','calves','adductors']);
function exRegion(k){ const ex=EX[k]; if(!ex) return 'other';
  const ms=Object.keys(ex.m||{}).length? Object.keys(ex.m): Object.keys(ex.hm||{});
  const hasU=ms.some(m=>UPPER_M.has(m)), hasL=ms.some(m=>LOWER_M.has(m));
  if(hasU&&!hasL) return 'upper'; if(hasL&&!hasU) return 'lower';
  if(hasU&&hasL) return LOWER_M.has(topM(k))? 'lower': 'upper';
  return 'core'; }
function isSingleSideAdapt(k,p){ p=p||(typeof S!=='undefined'&&S?S.prof:{}); const ad=adaptOf(p), ex=EX[k]; if(!ex||ad==='none'||ad==='seated') return false;
  if(ad==='one_arm') return exRegion(k)==='upper'||ex.cat==='Push'||ex.cat==='Pull';
  if(ad==='one_leg') return exRegion(k)==='lower'||ex.cat==='Legs';
  return false; }
function isTwoSided(exOrId,p){ const k=typeof exOrId==='string'? exOrId: (exOrId&&exOrId.ex)||'';
  const ex=typeof exOrId==='string'? EX[exOrId]: (exOrId&&exOrId.ex? EX[exOrId.ex]: exOrId);
  if(!ex||!ex.uni) return false;
  const id=k||Object.keys(EX).find(x=>EX[x]===ex)||'';
  return !(id&&isSingleSideAdapt(id,p)); }
const SEATED_NO=new Set(['bike_ride','rowing','rower_z2','rower_500m_int','spin_bike_z2','spin_bike_climb_int','air_bike_steady','air_bike_sprint_int','recumbent_bike_flush','seated_hip_ham_mob','bal_foot_doming','lacrosse_ball_foot','rec_ball_plantar','rec_theragun_calves','rec_theragun_quads','rec_theragun_hamstrings','rec_theragun_glutes','bb_incline_bench','smith_incline_press','landmine_chest_press','tuck_l_sit','one_leg_l_sit','floor_l_sit']);
const ONE_ARM_NO=new Set(['bb_deadlift','back_squat','bb_front_squat','bb_rdl','bb_good_morning','trap_bar_deadlift','bb_hip_thrust','smith_squat','smith_bss','db_bent_row','plank','mountain_climber','burpee','inchworm','rock_back','yog_downward_dog','jump_rope','battle_rope_slams','heavy_sled_push','farmers_carry','bear_hug_carry','ab_wheel_rollout','hanging_leg_raise','hanging_knee_raise','captains_chair_raise']);
const ONE_LEG_NO=new Set(['bb_ohp','standing_ohp','bb_row','bb_pendlay_row','db_bent_row','landmine_chest_press','landmine_meadows_row','landmine_press_sa','jumping_jacks','march_in_place','easy_jog','treadmill_easy_run','treadmill_hill_int','outdoor_tempo_run','high_knees','jump_rope','burpee','stair_climber_steady','stair_climber_int','elliptical_cruise','heavy_sled_push','backward_sled_drag','farmers_carry','farmers_walk_shuttle','bear_hug_carry','box_jump_step_down','ply_squat_jump','ply_broad_jump','ply_lateral_skater','ply_box_jump','ath_pogo_hop','ath_fast_feet','ath_lateral_shuffle','lnd_snap_down','lnd_step_off_stick','lnd_mini_jump_stick','lnd_broad_hop_stick','lnd_lateral_hop_stick','lnd_quarter_turn_stick']);
const SENIOR_CAP_NO=new Set(['pistol_squat','assisted_pistol_squat','box_pistol_squat','shrimp_squat','wall_handstand_hold','wall_handstand_push_up','pseudo_planche_push_up','archer_push_up','archer_pull_up','lsit_pull_up','front_lever_tuck','dragon_flag_negative','floor_l_sit','one_leg_l_sit','crow_pose','eccentric_nordic_curl','assisted_nordic_curl','kb_snatch','ply_box_jump','box_jump_step_down']);
function inclusiveLim(p){ p=p||(typeof S!=='undefined'&&S?S.prof:{}); const out=[];
  const teen=teenOn(p), senOn=seniorOn(p), senFull=senOn&&(!!p.seniorMode||!seniorCapable(p))&&!p.impactOv, senCap=senOn&&!senFull&&!p.impactOv, ad=adaptOf(p);
  if(!teen&&!senFull&&!senCap&&ad==='none') return out;
  for(const [k,ex] of Object.entries(EX)){
    const ic=ex.inc||{};
    if(teen&&p.exp!=='reg'&&ic.teen_ok!==1){ out.push(k); continue; }
    if(senFull&&ic.senior_ok!==1){ out.push(k); continue; }
    if(senCap&&SENIOR_CAP_NO.has(k)){ out.push(k); continue; }
    if(ad==='seated'){ if(ic.seated_ok!==1||SEATED_NO.has(k)||exRegion(k)==='lower'||ex.cat==='Legs'){ out.push(k); continue; } }
    else if(ad==='one_arm'){
      const reg=exRegion(k), isUp=reg==='upper'||ex.cat==='Push'||ex.cat==='Pull';
      if((isUp&&ic.one_arm_ok!==1)||ONE_ARM_NO.has(k)){ out.push(k); continue; }
    } else if(ad==='one_leg'){
      const reg=exRegion(k), isLo=reg==='lower'||ex.cat==='Legs';
      if((isLo&&ic.one_leg_ok!==1)||ONE_LEG_NO.has(k)){ out.push(k); continue; }
    }
  }
  return out; }
// moves set aside: your limits, positions, dislikes, life stage, and active inclusive/adaptive modes
const limFor=(p,d)=>new Set((p.limits||[]).flatMap(l=>LIMITS[l]? LIMITS[l].ex: []).concat(notYet(p),posLim(p),prefNo(),stageLim(p,d),inclusiveLim(p)));
const limSet=d=>limFor(S.prof,d);
// a starting rep cap for push-ups and pull-ups from what you can do in a row; your logged sets take over once you have them
const REPCAP={pull_up:{p:'pull',c:{few:3,some:6}},chin_up:{p:'pull',c:{few:3,some:6}},push_up:{p:'push',c:{lo:5,mid:8}},diamond_push_up:{p:'push',c:{mid:6}},decline_push_up:{p:'push',c:{mid:6}}};
let BESTR={}, BESTK='';
function bestReps(ex){ const k=Object.keys(S.progress).length+':'+(S.updatedAt||0); if(k!==BESTK){ BESTK=k; BESTR={};
    for(const d in S.progress){ const l=S.progress[d].l; if(!l) continue; for(const id in l) for(const x of l[id]) if(x.r) BESTR[x.e]=Math.max(BESTR[x.e]||0,x.r); } }
  return BESTR[ex]||0; }
function repCap(x){ const rc=REPCAP[x.ex]; if(!rc||!x.reps) return x; const c=rc.c[S.prof[rc.p]]; if(!c) return x;
  const cap=Math.max(c,bestReps(x.ex)); if(x.reps>cap) x.reps=cap; return x; }

/* ---------- units ---------- */
const KG=0.45359237;
const unit=()=>S.unit==='kg'?'kg':'lb';
const toU=lb=>S.unit==='kg'? Math.round(lb*KG*2)/2: Math.round(lb*2)/2;
const fromU=v=>S.unit==='kg'? Math.round(v/KG*100)/100: v;
// the body sizes that can be typed, in pounds and inches (body fat in percent). Anything outside is asked for again, never dropped without a word
const SIZE={lb:[60,700],h:[48,95],waist:[20,90],neck:[9,30],hip:[24,90],bf:[3,60]};
const sizeOk=(k,v)=>v>=SIZE[k][0]&&v<=SIZE[k][1], sizeFit=(k,v)=>Math.min(SIZE[k][1],Math.max(SIZE[k][0],v));
const sizeAsk=k=>{ const kg=S.unit==='kg', c= k==='bf'||!kg? 1: k==='lb'? KG: 2.54; return `Enter ${{lb:'a weight',h:'a height',waist:'a waist',neck:'a neck size',hip:'a hip size',bf:'a body fat'}[k]} from ${Math.ceil(SIZE[k][0]*c)} to ${Math.floor(SIZE[k][1]*c)} ${k==='bf'? 'percent': k==='lb'? unit(): kg? 'cm': 'inches'}.`; };
// an age that was typed: 13 to 100, or 0 for none. Anyone younger is set to 13, which turns Teen Mode on, instead of being treated as an adult
const ageOf=v=>{ const a=Math.round(+v)||0; return a<1? 0: Math.min(100,Math.max(13,a)); }, YOUNG='Spotter is made for ages 13 and up. Your age is set to 13, with Teen Mode on.';
const wDisp=lb=>fmt(toU(lb))+' '+unit();

/* ---------- profile ---------- */
const EXPS={new:'New to lifting',back:'Returning after a break',reg:'Training regularly'};
// what actually shapes a plan: recovery, daily life and food (the coach in coach.js reads these)
const SLEEPS={lo:'Under 6 hours',mid:'6 to 7 hours',ok:'7 hours or more'};
const MOVES={sit:'Mostly sitting',mix:'A mix',feet:'On my feet most of the day'};
const EATS={less:'Eating less, to lose fat',same:'About the same as usual',more:'Eating more, to build up'};
const PROS={most:'Most days',some:'Some days',rarely:'Rarely'};
const CARDS={auto:'Let Spotter decide',less:'Just a little',more:'Extra',off:'None'};
// where you're starting from: these pick which versions of a move you get, and how many reps to start at
const PUSHES={lo:'0 to 4',mid:'5 to 14',hi:'15 to 29',top:'30 or more'};
const PULLS={none:'Not yet',few:'1 to 3',some:'4 to 8',many:'9 or more'};
const JOGS={walk:"I'd rather walk",ten:'About 10 minutes',twenty:'20 minutes or more'};
// recovery outside the gym
const STRESS={lo:'Pretty calm',mid:'About normal',hi:'A lot going on'};
const SPORTS={none:'Not really',some:'1 or 2 days a week',lots:'3 or more days a week'};
/* how hands-on Spotter is: each one sets the parts around the workout (cardio, stretching, mobility) to a starting point
   you can still change one by one on the Plan page */
const KINDS={full:{n:'Complete plan',s:'Spotter plans your warm-ups, workouts, cardio and cool-downs.',tag:'Recommended'},
  lift:{n:'Workouts first',s:'The main workout and a quick warm-up. No extra cardio, short cool-downs.'},
  care:{n:'Fitness and body care',s:'Workouts with extra stretching and mobility, to feel good as well as get stronger.'},
  stretch:{n:'Stretching and recovery only',s:'No workouts. Mobility and stretching on your days, to keep your body feeling good.'},
  custom:{n:'Build my own',s:'You pick the workouts and the days. Spotter coaches you through them.'}};
/* your daily life, 1 to 10: how much your body already works before you train. Five bands, each with its color and what changes */
const LIFE=[{lo:1,hi:2,n:'Mostly seated',c:'#7D9BFF',ex:'Desk work, studying, driving',a:'Adds hip and upper-back stretches. Full energy for your workouts.'},
  {lo:3,hi:4,n:'Lightly moving',c:'#4FD1C5',ex:'Errands, walks, light chores',a:'Standard warm-ups and a balanced plan.'},
  {lo:5,hi:6,n:'On your feet',c:'#F6AD55',ex:'Parenting, nursing, retail, teaching',a:'Adds foot, calf and lower-back stretches, and keeps leg work moderate.'},
  {lo:7,hi:8,n:'Physically demanding',c:'#F5C242',ex:'Trades, heavy yard work, chasing kids',a:'Goes easy on your lower back and grip, with longer warm-ups and more recovery.'},
  {lo:9,hi:10,n:'Heavy daily strain',c:'#F56565',ex:'Construction, moving, long shifts',a:'Counts your day as hard work: fewer sets, easy on your back and knees, more stretching.'}];
const LIFE_T={feet:'On my feet all day',load:'Lifting kids or heavy things',bend:'Bending and kneeling',reach:'Reaching overhead',floor:'Hard floors',sleep:'Long days or broken sleep'};
// your answer, or one from the older three-way question
const lifeOf=p=>{ p=p||S.prof; return +p.life>=1? +p.life: ({sit:2,mix:4,feet:6})[p.move]||4; };
const lifeBand=v=>LIFE.find(b=>v>=b.lo&&v<=b.hi)||LIFE[1];
const moveOfLife=v=> v<=2? 'sit': v<=4? 'mix': 'feet';
// spots that feel tight: each one adds its stretches to cool-downs and rest days, and loosening moves to warm-ups
const TIGHT={hips:{n:'Hips',str:['hip_flexor_stretch','figure_four_stretch'],mob:['hip_circles','leg_swings']},
  hams:{n:'Hamstrings',str:['hamstring_stretch'],mob:['leg_swings','inchworm']},
  chest:{n:'Chest and shoulders',str:['chest_stretch','cross_body_stretch'],mob:['arm_circles']},
  upper:{n:'Upper back',str:['childs_pose','cross_body_stretch'],mob:['rock_back','arm_circles']},
  lowback:{n:'Lower back',str:['knee_to_chest','childs_pose'],mob:['rock_back','hip_circles']},
  calves:{n:'Calves and ankles',str:['calf_stretch'],mob:['leg_swings']}};
// what feels sore today, and the muscles behind each answer
const SORE={chest:{n:'Chest',m:['chest','front_delts']},back:{n:'Back',m:['lats','upper_back','traps','lower_back']},shoulders:{n:'Shoulders',m:['side_delts','rear_delts','front_delts']},
  arms:{n:'Arms',m:['biceps','triceps','forearms']},legs:{n:'Legs',m:['quads','hamstrings','adductors','calves']},glutes:{n:'Glutes',m:['glutes']},core:{n:'Core',m:['abs','obliques']}};
const DEF_PROF={done:0, disc:{}, sports:{}, discO:'', sportO:'', pfocus:'strength', variety:'balanced', dietMode:'off', showCalorieEstimates:1, burnCredit:0, showGearTips:1, cyc:0, cycCtx:'', stage:'', due:'', born:'', clear:0, lact:0, bone:0, rti:{leak:0,heavy:0,pain:0}, impactOv:0, teenMode:0, seniorMode:0, seniorOff:0, adapt:'none', adaptSide:'r', kind:'full', life:0, lifeT:[], exp:'back', days:3, mins:30, limits:[], sex:'', age:0, name:'', split:'auto', sleep:'ok', move:'mix', eat:'same', pro:'some', cardio:'auto', stretch:1, push:'', pull:'', jog:'', stress:'mid', sport:'none', tight:[], dow:[], mob:{}, mobAt:''};
const ADAPT_N={none:'Standard', seated:'Seated / Wheelchair', one_arm:'One-Arm', one_leg:'One-Leg'};
function teenOn(p){ p=p||(typeof S!=='undefined'&&S?S.prof:{}); const a=+p.age||0; return (a>=13&&a<=17)||!!p.teenMode; }
function seniorOn(p){ p=p||(typeof S!=='undefined'&&S?S.prof:{}); const a=+p.age||0; return !!p.seniorMode||(a>=60&&!p.seniorOff); }
function seniorCapable(p){ p=p||(typeof S!=='undefined'&&S?S.prof:{}); return p.exp==='reg'||p.jog==='twenty'||(p.jog==='ten'&&['mid','hi','top'].includes(p.push)&&p.pull!=='none'); }
function adaptOf(p){ p=p||(typeof S!=='undefined'&&S?S.prof:{}); return ['seated','one_arm','one_leg'].includes(p.adapt)? p.adapt: 'none'; }
const seatedOn=p=>adaptOf(p)==='seated';
const oneLegOn=p=>adaptOf(p)==='one_leg';
function inclusiveLine(p){ p=p||(typeof S!=='undefined'&&S?S.prof:{}); const a=[];
  if(teenOn(p)) a.push('Teen (13–17)');
  if(seniorOn(p)) a.push('Senior');
  const ad=adaptOf(p); if(ad!=='none') a.push(ADAPT_N[ad]+(ad==='one_arm'||ad==='one_leg'? ` (${p.adaptSide==='l'?'Left':'Right'})`: ''));
  return a.length? a.join(' · '): 'Standard'; }
const BREGS={arms:['biceps','triceps'], sh:['side_delts','rear_delts'], chest:['chest'], back:['lats','upper_back'], core:['abs'], glutes:['glutes'], legs:['quads','hamstrings'], calves:['calves']};
const DEF_BODY={hIn:69, lb:170, goal:170, fig:'', fat:'avg', goalName:'', goalDate:'', focus:[], bfm:'pic', bf:0, waistIn:0, neckIn:0, hipIn:0, shF:0, hpF:0, dist:'', tune:Object.fromEntries(Object.keys(BREGS).map(r=>[r,0]))};

/* ---------- state ---------- */
function mkItem(it){
  const ex=EX[it.ex], w=String(it.wt), noLoad=ex.eq==='band'||ex.eq==='bw'||!(NEED[it.ex]||{}).load;
  const o={id: typeof it.id==='string'&&IDRE.test(it.id)? it.id: newId(), ex:it.ex,
    sets:Math.min(10,Math.max(1,Math.round(+it.sets)||ex.def.sets)), wt: noLoad? 'bw': (w==='bw'||(+w>0&&+w<=600)? w: ex.def.wt)};
  if(+it.lv>=1&&(NEED[it.ex]||{}).load){ o.lv=Math.min(LV_MAX,Math.round(+it.lv)); o.wt='bw'; }
  if(ex.type==='time') o.sec=Math.min(TMAX,Math.max(5,Math.round(+it.sec)||ex.def.sec)); else o.reps=Math.min(50,Math.max(1,Math.round(+it.reps)||ex.def.reps));
  return keepLoad(it,o);
}
const normItems=a=>(Array.isArray(a)?a:[]).filter(it=>it&&EX[it.ex]).slice(0,20).map(mkItem);
function migrateV1(d){
  const days=(d.plan&&Array.isArray(d.plan.days)? d.plan.days: []).slice(0,7), los={}, week=[], idmap=[], sigs={};
  for(let i=0;i<7;i++){
    const day=days[i]||{}, items=normItems(day.items); idmap[i]={};
    if(!items.length){ week.push(null); continue; }
    const sig=String(day.label||'')+JSON.stringify(items.map(({id,...r})=>r));
    if(sigs[sig]){ const L=los[sigs[sig]]; items.forEach((it,k)=>idmap[i][it.id]=L.items[k].id); week.push(L.id); }
    else { const id=newId(); los[id]={id,name:String(day.label||'Workout').slice(0,24)||'Workout',items}; sigs[sig]=id; items.forEach(it=>idmap[i][it.id]=it.id); week.push(id); }
  }
  const progress={};
  for(const k in (d.progress||{})){
    const m=/^(\d{4}-\d{2}-\d{2}):([0-6])$/.exec(k); if(!m) continue; const v=d.progress[k]; if(!v||typeof v!=='object') continue;
    const o={d:{}}; for(const id in (v.d||{})){ const nid=idmap[+m[2]][id]; if(nid) o.d[nid]=+v.d[id]||0; }
    if(+v.s) o.s=+v.s; if(+v.e) o.e=+v.e; progress[addD(m[1],+m[2])]=o;
  }
  return {loadouts:los, week, overrides:{}, progress, rest:d.rest, sound:d.sound, updatedAt:d.updatedAt};
}
const S_BW=s=>Object.values(s.gear.sets).some(g=>!g.has.db&&!g.has.bench);
const guessIcon=n=>{ n=String(n||'').toLowerCase(); return /hotel/.test(n)?'hotel': /apart|condo/.test(n)?'apt': /park|outdoor/.test(n)?'park': /gym/.test(n)?'gym': /body|travel|no equip/.test(n)?'bw': /home|house|garage|office/.test(n)?'home':'custom'; };
/* one piece's setup, checked field by field against GCFG (data_equip.js). Anything unknown is dropped, a single choice that isn't
   one goes back to where it starts, and a piece with nothing said about it stays unsaid (null) rather than being guessed at */
function cleanGearCfg(k,c){ const F=GCFG[k]; if(!F||!c||typeof c!=='object'||Array.isArray(c)) return null; const o={};
  const num=(v,f)=>{ const n=Math.round(+v*100)/100, [a,b]=f.own||f.r||[.05,400]; return v!==''&&v!=null&&typeof v!=='boolean'&&n>=Math.min(a,...f.o? f.o.filter(x=>+x>0): [a])&&n<=Math.max(b,...f.o? f.o.filter(x=>+x>0): [b])? n: null; };
  for(const f of F){ const v=c[f.k];
    if(f.t==='flag'){ if(v) o[f.k]=1; }
    else if(f.t==='many'){ const L=[...new Set((Array.isArray(v)? v: []).map(x=> f.w? num(x,f): f.o.includes(x)? x: null).filter(x=>x!=null))]; if(L.length) o[f.k]= f.w? L.sort((a,b)=>a-b).slice(0,20): f.o.filter(x=>L.includes(x)); }
    else if(f.t==='num'){ const n=num(v,f); if(n!=null) o[f.k]=n; else if(f.d!=null&&(!f.if||f.if(o))) o[f.k]=f.d; }
    else { const n= f.o.includes(v)? v: f.w&&v!==''&&v!=null&&+v===0&&f.o.includes(0)? 0: f.w&&typeof v!=='string'? num(v,f): f.w&&+v>0? num(v,f): null; o[f.k]= n!=null? n: f.d; } }
  if(k==='bands'){ const L=(Array.isArray(c.loopC)? c.loopC: []).filter(x=>x&&typeof x==='object'&&+x.b>0).slice(0,8).map((x,i)=>{ const a=Math.max(0,Math.min(300,Math.round(+x.a||0))), b=Math.max(1,Math.min(400,Math.round(+x.b))); return {i:/^c\d{1,2}$/.test(x.i||'')? x.i: 'c'+(i+1), n:lineOf(x.n,40).trim().slice(0,16)||'My', a:Math.min(a,b), b:Math.max(a,b)}; });
    const ids=new Set(); for(const x of L){ while(ids.has(x.i)) x.i='c'+(+x.i.slice(1)+1); ids.add(x.i); } if(L.length) o.loopC=L; }
  // a rope or a bike with none of its kinds picked has said nothing
  return Object.keys(o).length? o: null; }
// how a piece starts when you add it, in the sizes sold where you are (kg: you use kilos)
const kgCfg=(k,c)=>Object.fromEntries(Object.entries(c).map(([f,v])=>[f,Array.isArray(v)? v.map(x=>twinW(k,f,x,1)): twinW(k,f,v,1)]));
const cfgStart=(k,kg)=>{ const o={}; for(const f of GCFG[k]||[]) if(f.d!=null&&!(f.if&&!f.if(o))) o[f.k]=clone(f.d); return Object.keys(o).length? cleanGearCfg(k,kg? kgCfg(k,o): o): null; };
function cleanGearSet(id,g){ const has={}; for(const [k] of EQUIP) if(g&&g.has&&g.has[k]) has[k]=1;
  for(const [a,b] of EQ_ALIAS) if(has[a]||has[b]){ has[a]=1; has[b]=1; }
  const db=[...new Set((Array.isArray(g&&g.db)? g.db: []).map(Number).filter(v=>v>0&&v<=300).map(v=>Math.round(v*100)/100))].sort((a,b)=>a-b).slice(0,40);
  if(!db.length) delete has.db; else has.db=1;
  // weights you have just one of (the rest are pairs)
  const one=(Array.isArray(g&&g.one)? g.one: []).map(Number).filter(v=>db.some(w=>Math.abs(w-v)<.01)).map(v=>Math.round(v*100)/100);
  // optional owned kettlebell weights (falls back to standard 4 kg / ~8-10 lb ladder when empty)
  const kb=[...new Set((Array.isArray(g&&g.kb)? g.kb: []).map(Number).filter(v=>v>0&&v<=200).map(v=>Math.round(v*100)/100))].sort((a,b)=>a-b).slice(0,24);
  if(kb.length){ has.kb=1; has.kettlebell=1; }
  const kbOne=(Array.isArray(g&&g.kbOne)? g.kbOne: []).map(Number).filter(v=>kb.some(w=>Math.abs(w-v)<.01)).map(v=>Math.round(v*100)/100);
  const name=lineOf(g&&g.name,24,'Equipment'), icon= g&&LO_KINDS[g.icon]? g.icon: guessIcon(name);
  // how each piece is set up
  const cfg={}; for(const k in (g&&g.gearConfig&&typeof g.gearConfig==='object'? g.gearConfig: {})) if(GCFG[k]&&has[k]){ const c=cleanGearCfg(k,g.gearConfig[k]); if(c) cfg[k]=c; }
  /* a place saved before pieces had kinds (no gv), once. Nothing it could do goes away: a full gym gets the pieces its exercises
     now ask for by name, and its bench, cables and bars as a gym has them. Bars and leg machines get their usual setup, which is
     how they already worked. Anywhere else a bench or a band stays unsaid, so it counts as any kind until you say */
  if(!(g&&+g.gv>=2)){ const gym=icon==='gym'||(has.rack&&has.cable&&(has.machines||has.smith)), one1=MACH_KEYS.some(k=>has[k]);
    if(gym){ if(has.barbell) has.trap_bar=has.plates=1; has.ab_wheel=has.med_ball=has.slam_ball=1; if(one1||!has.machines){ if(has.pullup||has.dip_bar||has.machines) has.assist_mach=1; if(has.leg_press||has.hip_abd) has.hip_thrust_mach=1; if(has.ez_bar||has.machines) has.preacher=1; if(has.assist_mach||has.hip_thrust_mach||has.preacher) has.machines=1; }
      for(const k in GYM_CFG) if(has[k]&&!cfg[k]) cfg[k]=clone(GYM_CFG[k]); }
    for(const k of ['barbell','ez_bar','trap_bar','leg_ext_curl']) if(has[k]&&!cfg[k]) cfg[k]=cfgStart(k); }
  const o={id, name, icon, has, db, gv:2};
  if(Object.keys(cfg).length) o.gearConfig=cfg;
  if(one.length) o.one=[...new Set(one)];
  // you choose the gear here (gearfx.js), and when a bigger piece arrived
  if(g&&(g.own===1||g.own===0)) o.own=g.own;
  { const nw={}; for(const k in (g&&g.newAt&&typeof g.newAt==='object'? g.newAt: {})) if(has[k]&&DATERE.test(g.newAt[k]||'')) nw[k]=g.newAt[k]; if(Object.keys(nw).length) o.newAt=nw; }
  if(kb.length) o.kb=kb;
  if(kbOne.length) o.kbOne=[...new Set(kbOne)];
  return o; }
/* what was stored, as plain data. A number that isn't a real one, and the few words every object already answers to ("constructor"
   and the like, which would pass for a match in any list of choices), are dropped here once, so no check below has to think of them */
const OBJP=Object.prototype;
// a stored text with none of those words in it, and no number too big to be one, is plain already (nearly every save is): it doesn't need the copy
const plainText=t=>!['constructor','__','OwnProperty','PrototypeOf','IsEnumerable','oString','oLocaleString','valueOf'].some(w=>t.includes(w))&&!/\de\+?\d{3}|\d{300}/i.test(t);
function plainData(v){ if(v===null||typeof v!=='object') return (typeof v==='string'&&v in OBJP)||(typeof v==='number'&&!Number.isFinite(v))? null: v;
  if(Array.isArray(v)) return v.map(plainData); const o={}; for(const k of Object.keys(v)) if(!(k in OBJP)) o[k]=plainData(v[k]); return o; }
// the same for a whole save, stopping to breathe between its days while the app is opening (src/boot.js)
function* plainSave(d){ if(!d||typeof d!=='object'||Array.isArray(d)) return plainData(d); const o={};
  for(const k of Object.keys(d)) if(!(k in OBJP)){ const v=d[k]; if(!v||typeof v!=='object'||Array.isArray(v)){ o[k]=plainData(v); continue; } const q=o[k]={}; for(const j of Object.keys(v)) if(!(j in OBJP)){ q[j]=plainData(v[j]); if(BOOT.due()) yield; } }
  return o; }
// a line of text up to n letters (d when there isn't one), a whole number held between a and b (0 when it isn't above zero), and a moment in time
const lineOf=(v,n,d)=> (typeof v==='string'||typeof v==='number'? String(v): '').slice(0,n)||d||'';
const upTo=(v,b,a)=> +v>0? Math.min(b,Math.max(a||1,Math.round(+v)))||0: 0, momentOf=v=> +v>0&&+v<4e12? Math.round(+v): 0;
// colours for week templates, so Week A and Week B are told apart at a glance
const WCOL=['ac','gold','pull','legs','push','good'];
const DAYTYPES=['full','upper','lower','push','pull','legs'];
// (it pauses here and there while the app is opening, so it's written as steps; everywhere else sanitize() runs them all at once)
function sanitize(d){ const g=sanitizing(d); let r; do r=g.next(); while(!r.done); return r.value; }
function* sanitizing(d,plain){
  if(!plain) d=yield* plainSave(d); if(d && !d.loadouts && d.plan) d=migrateV1(d); if(BOOT.due()) yield;
  // new only when there's nothing in it: a save with one part missing or broken keeps every other part
  const today=todayISO(), fresh=!d||!['loadouts','prof','progress','gear','weeks'].some(k=>d[k]&&typeof d[k]==='object');
  const s={v:4, loadouts:{}, week:[null,null,null,null,null,null,null], overrides:{}, subs:{}, mods:{}, extra:{}, order:{}, bonus:{}, progress:{}, pref:{no:{},like:{},vol:0,card:0,mus:{},skip:{},str:0,tree:{}}, wfb:{},
    body:clone(DEF_BODY), prof:clone(DEF_PROF), gear:{sets:{},def:''}, loadoutInputModes:{}, gearDay:{}, weeks:{}, wmain:'', rot:{seq:[],start:''}, weekSet:{}, weekGear:{}, unit:'lb',
    light:{every4:false, start:''}, rest:60, sound:true, since:today, missed:{}, fold:{}, sore:{}, acts:{}, food:{}, weighIns:[], mode:'auto', appFocus:'both', musclePriority:{}, priorityPlan:{blk:'',time:'cap'}, autoKeep:{ex:{},mus:{}}, gearSnooze:{}, pendingNewGear:{}, appearance:Object.assign({},LOOK_DEF,{earned:{}}), gen:{}, dayx:{}, updatedAt:momentOf(d&&d.updatedAt)};
  if(fresh){ s.mode='auto'; s.light.start=wkStart(today); const g=cleanGearSet('home01',GEAR_PRESETS.home); s.gear={sets:{[g.id]:g},def:g.id}; const id=newId(); s.weeks[id]={id,name:'Week A',days:s.week,gear:null,c:'ac'}; s.wmain=id; s.rot={seq:[id],start:wkStart(today)}; return s; }
  for(const k in d.loadouts){ const L=d.loadouts[k]; if(!IDRE.test(k)||!L) continue; s.loadouts[k]={id:k, name:lineOf(L.name,24,'Workout'), items:normItems(L.items)}; if(Object.keys(s.loadouts).length>=60) break; }
  if(Array.isArray(d.week)) for(let i=0;i<7;i++){ const v=d.week[i]; s.week[i]= v&&s.loadouts[v]? v: null; }
  if(d.overrides&&typeof d.overrides==='object') for(const k in d.overrides){
    if(!DATERE.test(k)) continue; const dd=daysBetween(today,k); if(dd<-400||dd>800) continue;
    const o=d.overrides[k]; if(!o||typeof o!=='object') continue;
    const r={lo: o.lo&&s.loadouts[o.lo]? o.lo: null}; if(o.light===1||o.light===0||o.light===true||o.light===false) r.light=o.light?1:0;
    // a missed workout that moved here (mv), or a rest day you kept after one was moved to it (mvno): the day it came from
    if(r.lo&&DATERE.test(o.mv||'')) r.mv=o.mv; if(!r.lo&&DATERE.test(o.mvno||'')) r.mvno=o.mvno; s.overrides[k]=r;
  }
  if(d.subs&&typeof d.subs==='object') for(const k in d.subs){ if(!DATERE.test(k)||daysBetween(k,today)>60) continue; const o={}; for(const id in d.subs[k]) if(okId(id)&&EX[d.subs[k][id]]) o[id]=d.subs[k][id]; if(Object.keys(o).length) s.subs[k]=o; }
  if(d.mods&&typeof d.mods==='object') for(const k in d.mods){ if(!DATERE.test(k)||daysBetween(k,today)>60) continue; const o={};
    for(const id in d.mods[k]){ const v=d.mods[k][id]; if(!okId(id)||!v||typeof v!=='object') continue;
      if(v.skip) o[id]={skip:1}; else { const r={}; if(+v.sets) r.sets=Math.min(10,Math.max(1,Math.round(+v.sets))); if(+v.reps) r.reps=Math.min(50,Math.max(1,Math.round(+v.reps))); if(+v.sec) r.sec=Math.min(TMAX,Math.max(5,Math.round(+v.sec))); if(+v.wt>0&&+v.wt<=600) r.wt=String(+v.wt); else if(v.wt==='bw') r.wt='bw'; if(+v.lv>=1) r.lv=Math.min(LV_MAX,Math.round(+v.lv)); if(+v.dl>=1) r.dl=Math.min(DIAL_MAX,Math.round(+v.dl)); keepLoad(v,r); if(v.ad==='bw') r.ad='bw'; if(Object.keys(r).length){ if(MUSCLES[v.damp]) r.damp=v.damp; o[id]=r; } } }
    if(Object.keys(o).length) s.mods[k]=o; }
  // the day's exercises in the order you put them (the pulled-down list, or "Station taken — do next")
  if(d.order&&typeof d.order==='object') for(const k in d.order){ if(!DATERE.test(k)||daysBetween(k,today)>60||!Array.isArray(d.order[k])) continue;
    const ids=[...new Set(d.order[k].filter(id=>typeof id==='string'&&okId(id)))].slice(0,40);
    if(ids.length) s.order[k]=ids; }
  // a workout built for a day off (train anyway)
  if(d.bonus&&typeof d.bonus==='object') for(const k in d.bonus){ const B=d.bonus[k]; if(!DATERE.test(k)||!B||daysBetween(k,today)>60) continue;
    s.bonus[k]={name:lineOf(B.name,30,'Bonus workout'), items:normItems(B.items||[]).slice(0,10), rec:B.rec?1:0, mins:Math.min(120,Math.max(10,+B.mins||30))};
    if(B.rx&&typeof B.rx==='object') s.bonus[k].rx=cleanRx(B.rx); }
  // how you said you felt: the muscles that were sore, by day, kept two weeks (older saves named areas: they become their muscles)
  if(d.sore&&typeof d.sore==='object') for(const k in d.sore){ const v=d.sore[k]; if(!DATERE.test(k)||daysBetween(k,today)>14||!Array.isArray(v)) continue;
    const ms=[...new Set(v.flatMap(x=> x==='none'? ['none']: SORE[x]? SORE[x].m: MUSCLES[x]? [x]: []))].slice(0,20); if(ms.length) s.sore[k]=ms; }
  // real-world logged activities (kept 120 days; never added to lifting hypertrophy bars)
  if(d.acts&&typeof d.acts==='object') for(const k in d.acts){ const v=d.acts[k]; if(!DATERE.test(k)||daysBetween(k,today)>120||!Array.isArray(v)) continue;
    const arr=v.slice(0,6).filter(x=>x&&typeof x==='object'&&lineOf(x.name,32)).map(x=>({
      id:IDRE.test(x.id||'')? x.id: 'a'+newId(), key:lineOf(x.key,24,'custom'), name:lineOf(x.name,32),
      preset:lineOf(x.preset,24,'custom'), label:lineOf(x.label,36),
      mins:Math.max(10,Math.min(600,Math.round(+x.mins)||60)), met:Math.max(1.5,Math.min(16,Math.round((+x.met||4)*10)/10)),
      effort:['easy','normal','brutal'].includes(x.effort)? x.effort: 'normal',
      cardioMin:Math.max(0,Math.min(300,Math.round(+x.cardioMin)||0)), kcal:Math.max(0,Math.min(5000,Math.round(+x.kcal)||0)),
      carbG:Math.max(0,Math.min(400,Math.round(+x.carbG)||0)), waterOz:Math.max(0,Math.min(128,Math.round(+x.waterOz)||0)),
      muscles:(Array.isArray(x.muscles)?x.muscles:[]).filter(m=>MUSCLES[m]).slice(0,8),
      guard:(Array.isArray(x.guard)?x.guard:[]).filter(m=>MUSCLES[m]).slice(0,8),
      legCut:Math.max(0,Math.min(.6,Math.round((+x.legCut||0)*100)/100)), hingeSwap:x.hingeSwap?1:0,
      cool:(Array.isArray(x.cool)?x.cool:[]).filter(c=>EX[c]).slice(0,5), applied:x.applied===0? 0: 1, why:lineOf(x.why,260)}));
    if(arr.length) s.acts[k]=arr; }
  // daily food & water logs (kept 120 days on device)
  if(d.food&&typeof d.food==='object') for(const k in d.food){ if(BOOT.due()) yield; const v=d.food[k]; if(!DATERE.test(k)||daysBetween(k,today)>120||!v||typeof v!=='object') continue;
    const w=Math.max(0,Math.min(300,Math.round(+v.w)||0));
    const items=(Array.isArray(v.items)?v.items:[]).slice(0,40).filter(x=>x&&typeof x==='object'&&lineOf(x.n,60).trim()).map(x=>({
      id:IDRE.test(x.id||'')? x.id: 'f'+newId(), n:lineOf(x.n,60).trim().slice(0,42),
      m:['bf','lunch','din','snk'].includes(x.m)? x.m: 'snk',
      cal:Math.max(0,Math.min(5000,Math.round(+x.cal)||0)),
      p:Math.max(0,Math.min(350,Math.round(+x.p)||0)),
      c:Math.max(0,Math.min(600,Math.round(+x.c)||0)),
      f:Math.max(0,Math.min(250,Math.round(+x.f)||0)),
      qty:Math.max(.25,Math.min(10,Math.round((+x.qty||1)*4)/4))}));
    if(w>0||items.length) s.food[k]={w,items}; }
  // Spotter's plan or your own workouts; a save from before this choice starts on Spotter's plan once its past days are kept (see events)
  s.mode= d.mode==='custom'||d.mode==='auto'? d.mode: 'new';
  // days whose workout is fixed because it started (or happened before the plan changed)
  if(d.gen&&typeof d.gen==='object') for(const k in d.gen){ if(BOOT.due()) yield; const G=d.gen[k]; if(!DATERE.test(k)||!G||!Array.isArray(G.items)||daysBetween(k,today)>400||daysBetween(today,k)>14) continue;
    const items=normItems(G.items), ids=new Set(items.map(x=>x.id)), pg={};
    if(G.pg&&typeof G.pg==='object') for(const id in G.pg){ const v=G.pg[id]; if(ids.has(id)&&Array.isArray(v)&&['up','more','hold','down','new'].includes(v[0])) pg[id]=[v[0],lineOf(v[1],40)]; }
    s.gen[k]={name:lineOf(G.name,24,'Workout'),type:DAYTYPES.includes(G.type)? G.type: '',mins:+G.mins>=10&&+G.mins<=120? Math.round(+G.mins): 0,light:G.light?1:0,dl:G.dl?1:0,items,pg,why:(Array.isArray(G.why)?G.why:[]).map(x=>lineOf(x,300)).filter(Boolean).slice(0,5),...(G.rec&&G.rx&&typeof G.rx==='object'?{rec:1,rx:cleanRx(G.rx),sd:G.sd?1:0}:{})}; }
  // what you told Spotter about one day: time, what to train, energy
  if(d.dayx&&typeof d.dayx==='object') for(const k in d.dayx){ const X=d.dayx[k]; if(!DATERE.test(k)||!X||daysBetween(k,today)>30||daysBetween(today,k)>60) continue; const o={};
    if(+X.mins>=10&&+X.mins<=120) o.mins=Math.round(+X.mins/5)*5; if(DAYTYPES.includes(X.type)||X.type==='rest') o.type=X.type; if(X.energy==='lo'||X.energy==='hi') o.energy=X.energy;
    // a hard day (1: on your feet all day, 2: physically brutal) from the check-in
    if(X.hard===1||X.hard===2) o.hard=X.hard;
    // a period day from the check-in (e: low energy, c: cramps)
    if(X.per==='e'||X.per==='c') o.per=X.per;
    if(X.newGear===0||X.newGear===1) o.newGear=X.newGear;
    if(DAYTYPES.includes(o.type)&&DATERE.test(X.mv||'')) o.mv=X.mv; if(o.type==='rest'&&DATERE.test(X.mvno||'')) o.mvno=X.mvno;
    if(Object.keys(o).length) s.dayx[k]=o; }
  if(d.extra&&typeof d.extra==='object') for(const k in d.extra){ if(!DATERE.test(k)||daysBetween(k,today)>60) continue; const a=normItems(d.extra[k]).slice(0,8); if(a.length) s.extra[k]=a; }
  // missed days: where each one's work went, and what was added to (or trimmed from) the day that took it
  if(d.missed&&typeof d.missed==='object') for(const k in d.missed){ const v=d.missed[k]; if(DATERE.test(k)&&daysBetween(k,today)<=60&&(v===''||DATERE.test(v||''))) s.missed[k]=v; }
  if(d.fold&&typeof d.fold==='object') for(const k in d.fold){ const f=d.fold[k]; if(!DATERE.test(k)||daysBetween(k,today)>60||!f||typeof f!=='object') continue;
    const prev={}; for(const id in (f.prev||{})) if(IDRE.test(id)){ const v=f.prev[id]; prev[id]= v&&typeof v==='object'? {sets:upTo(v.sets,10)||undefined,reps:upTo(v.reps,50)||undefined,sec:upTo(v.sec,TMAX,5)||undefined,skip:v.skip?1:undefined}: null; if(prev[id]) for(const q in prev[id]) if(prev[id][q]===undefined) delete prev[id][q]; }
    s.fold[k]={kind:f.kind==='catch'?'catch':'fold', from:(Array.isArray(f.from)?f.from:[]).filter(x=>DATERE.test(x)).slice(0,7),
      add:(Array.isArray(f.add)?f.add:[]).filter(a=>a&&IDRE.test(a.id)&&DATERE.test(a.from||'')).slice(0,12).map(a=>{ const o={id:a.id,from:a.from}; if(+a.bump) o.bump=Math.min(5,Math.round(+a.bump)); return o; }),
      prev, m0:upTo(f.m0,600), m1:upTo(f.m1,600), areas:(Array.isArray(f.areas)?f.areas:[]).filter(x=>['legs','back','chest','shoulders','arms','core'].includes(x)).slice(0,6)}; }
  if(d.progress&&typeof d.progress==='object') for(const k in d.progress){ if(BOOT.due()) yield;
    if(!DATERE.test(k)||daysBetween(k,today)>800) continue; const v=d.progress[k]; if(!v||typeof v!=='object') continue;
    const o={d:{}}; for(const id in (v.d||{})) if(okId(id)) o.d[id]=Math.max(0,Math.min(10,Math.round(+v.d[id])||0));
    if(v.l&&typeof v.l==='object'){ o.l={}; for(const id in v.l){ if(!okId(id)||!Array.isArray(v.l[id])) continue;
      o.l[id]=v.l[id].slice(0,10).filter(x=>x&&EX[x.e]).map(x=>{ const r={e:x.e}; if(x.s!=null){ r.s=Math.max(0,Math.min(TMAX,Math.round(+x.s)||0)); if(+x.ps>0) r.ps=upTo(x.ps,TMAX); if(+x.of>0) r.of=upTo(x.of,20); if(+x.dl>=1) r.dl=Math.min(DIAL_MAX,Math.round(+x.dl)); if(+x.dm>0) r.dm=Math.min(100000,Math.round(+x.dm)); } else { r.r=Math.max(0,Math.min(100,Math.round(+x.r)||0)); r.w=Math.max(0,Math.min(600,+x.w||0)); if(+x.pr>0) r.pr=upTo(x.pr,100); if(+x.ns>0) r.ns=upTo(x.ns,10); if(+x.lv>=1&&!r.w) r.lv=Math.min(LV_MAX,Math.round(+x.lv)); if(x.fx) r.fx=1;
        if(Array.isArray(x.dp)&&x.dp.length) r.dp=x.dp.slice(0,3).filter(y=>y&&typeof y==='object').map(y=>Object.assign({r:Math.max(0,Math.min(100,Math.round(+y.r)||0)),w:Math.max(0,Math.min(600,+y.w||0))}, +y.pr>0? {pr:upTo(y.pr,100)}: {})); } return keepLoad(x,r); });
      o.d[id]=Math.max(o.d[id]||0,o.l[id].length); } }
    if(v.v&&typeof v.v==='object'){ o.v={}; for(const m in v.v) if(MUSCLES[m]) o.v[m]=Math.max(0,Math.min(60,+v.v[m]||0)); }
    if(v.jp) o.jp=1; for(const q of ['s','e','fin','la']) if(momentOf(v[q])) o[q]=momentOf(v[q]); if(DATERE.test(v.g||'')||IDRE.test(v.g||'')) o.g=v.g;
    if(typeof v.n==='string') o.n=v.n.slice(0,24); if(+v.t>0) o.t=upTo(v.t,200);
    if(v.f&&typeof v.f==='object'){ o.f={}; for(const e in v.f) if(EX[e]&&['e','r','h'].includes(v.f[e])) o.f[e]=v.f[e]; }
    // the exercise clock: which move it's running on (c), since when (at), and the seconds already spent on others (t).
    // Only the last day or so matters; one left running for hours has stopped
    if(v.xt&&typeof v.xt==='object'&&!v.fin&&daysBetween(k,today)<=1){ const X=v.xt, now=Date.now(), at=+X.at, t={}; let n=0;
      for(const id in (X.t&&typeof X.t==='object'? X.t: {})) if(okId(id)&&+X.t[id]>=0&&n++<40) t[id]=Math.min(21600,Math.round(+X.t[id]));
      const on=typeof X.c==='string'&&okId(X.c)&&at>now-6*3600000&&at<=now+5000; if(on||Object.keys(t).length) { o.xt={c:on? X.c: '', at:on? at: 0, t}; if(on&&+X.sn>=at&&+X.sn<=now+5000) o.xt.sn=+X.sn; } }
    if(Array.isArray(v.sw)){ const a=[...new Set(v.sw.filter(e=>typeof e==='string'&&EX[e]))].slice(-12); if(a.length) o.sw=a; }
    s.progress[k]=o;
  }
  if(d.body&&typeof d.body==='object'){ const b=d.body;
    s.body={hIn:sizeFit('h',+b.hIn||69), lb:sizeFit('lb',+b.lb||170), goal:sizeFit('lb',+b.goal||+b.lb||170),
      fat:['lean','avg','soft'].includes(b.fat)? b.fat:'avg', focus:Array.isArray(b.focus)? b.focus.filter(f=>FOCUS[f]).slice(0,6): [],
      goalName:'', goalDate:'', fig:['m','f'].includes(b.fig)? b.fig: '',
      bfm:['est','pic','pct','waist','navy'].includes(b.bfm)? b.bfm: 'pic', bf:sizeOk('bf',+b.bf)? Math.round(+b.bf*10)/10: 0,
      waistIn:sizeOk('waist',+b.waistIn)? Math.round(+b.waistIn*4)/4: 0,
      neckIn:sizeOk('neck',+b.neckIn)? Math.round(+b.neckIn*4)/4: 0,
      hipIn:sizeOk('hip',+b.hipIn)? Math.round(+b.hipIn*4)/4: 0,
      shF:[-1,0,1].includes(+b.shF)? +b.shF: 0, hpF:[-1,0,1].includes(+b.hpF)? +b.hpF: 0, dist:['belly','even','hips'].includes(b.dist)? b.dist: '',
      tune:Object.fromEntries(Object.keys(BREGS).map(r=>[r,Math.max(-2,Math.min(2,Math.round(+((b.tune||{})[r])||0)))]))}; }
  if(Array.isArray(d.weighIns)){ const seen={};
    for(const w of d.weighIns){ if(!w||!DATERE.test(w.d||'')||!sizeOk('lb',+w.lb)) continue; seen[w.d]=Math.round(+w.lb*10)/10; }
    s.weighIns=Object.entries(seen).sort((a,b)=>a[0]<b[0]?-1:1).slice(-104).map(([dt,lb])=>({d:dt,lb})); }
  if(d.prof&&typeof d.prof==='object'){ const p=d.prof;
    // eating used to come from a goal and a goal weight; carry that over once
    const oldEat= p.goal==='fat'||(d.body&&+d.body.goal&&+d.body.goal<+d.body.lb-.5)? 'less': d.body&&+d.body.goal>+d.body.lb+.5? 'more': 'same';
    const rti0=p.rti&&typeof p.rti==='object'? p.rti: {};
    s.prof={done:p.done?1:0, kind:KINDS[p.kind]&&p.kind!=='custom'? p.kind: 'full', life:Math.round(+p.life)>=1&&Math.round(+p.life)<=10? Math.round(+p.life): 0,
      lifeT:Array.isArray(p.lifeT)? [...new Set(p.lifeT.filter(t=>LIFE_T[t]))]: [], exp:EXPS[p.exp]? p.exp: 'back', days:Math.min(7,Math.max(1,Math.round(+p.days)||3)),
      sleep:SLEEPS[p.sleep]? p.sleep: 'ok', move:MOVES[p.move]? p.move: 'mix', eat:EATS[p.eat]? p.eat: oldEat, pro:PROS[p.pro]? p.pro: 'some', cardio:CARDS[p.cardio]? p.cardio: 'auto', stretch:p.stretch===0? 0: 1,
      mins: +p.mins>=10&&+p.mins<=120? Math.round(+p.mins/5)*5: 30, limits:Array.isArray(p.limits)? p.limits.filter(l=>LIMITS[l]): [],
      sex:['m','f','x'].includes(p.sex)? p.sex: '', age:ageOf(p.age), name:lineOf(p.name,60).trim().slice(0,20), split:['auto','full','ul','ppl','bro','daily','cali','custom'].includes(p.split)? p.split: 'auto',
      push:PUSHES[p.push]? p.push: '', pull:PULLS[p.pull]? p.pull: '', jog:JOGS[p.jog]? p.jog: '', stress:STRESS[p.stress]? p.stress: 'mid', sport:SPORTS[p.sport]? p.sport: 'none', tight:Array.isArray(p.tight)? p.tight.filter(t=>TIGHT[t]).slice(0,6): [],
      dow:Array.isArray(p.dow)? [...new Set(p.dow.map(Number).filter(x=>Number.isInteger(x)&&x>=0&&x<=6))].sort((a,b)=>a-b): [],
      mob:Object.fromEntries(Object.keys(POS).filter(k=>p.mob&&MOBLV.includes(p.mob[k])&&POS[k].opt[p.mob[k]]).map(k=>[k,p.mob[k]])), mobAt:DATERE.test(p.mobAt||'')? p.mobAt: '',
      // what you train (disciplines at a priority) and your sports (season and play days)
      disc:Object.fromEntries(Object.entries(p.disc&&typeof p.disc==='object'? p.disc: {}).filter(([k,v])=>DISC[k]&&DLV[v])),
      sports:Object.fromEntries(Object.entries(p.sports&&typeof p.sports==='object'? p.sports: {}).filter(([k,v])=>SPORT[k]&&v&&SEAS[v.s]).map(([k,v])=>[k,{s:v.s,days:[...new Set((Array.isArray(v.days)?v.days:[]).map(Number).filter(x=>Number.isInteger(x)&&x>=0&&x<=6))].sort((a,b)=>a-b)}])),
      discO:lineOf(p.discO,60).trim().slice(0,30), sportO:lineOf(p.sportO,60).trim().slice(0,30),
      // primary focus, variety dial and diet strip preferences (migrated smoothly from existing profiles)
      pfocus:['strength','health','stamina','sports'].includes(p.pfocus)? p.pfocus: (p.kind==='care'||p.kind==='stretch'? 'health': (p.disc&&(p.disc.cardio==='main'||p.disc.endurance==='main'))? 'stamina': (p.disc&&p.disc.athletic==='main')? 'sports': 'strength'),
      variety:['focused','balanced','explorer'].includes(p.variety)? p.variety: 'balanced',
      dietMode:['off','simple','full'].includes(p.dietMode)? p.dietMode: 'off',
      // calorie estimates (on unless you turn them off), and matching food to what you burn (off unless you turn it on)
      showCalorieEstimates:p.showCalorieEstimates===0||p.showCalorieEstimates===false? 0: 1, burnCredit:p.burnCredit?1:0, showGearTips:p.showGearTips===0||p.showGearTips===false? 0: 1,
      // cycle, life stage, lactation, bone-caution, return-to-impact checklist, impact override & Batch 3 inclusive modes
      cyc:p.cyc?1:0, cycCtx:['','foll','lut','per'].includes(p.cycCtx)? p.cycCtx: '', stage:LSTAGE[p.stage]? p.stage: '', due:DATERE.test(p.due||'')? p.due: '', born:DATERE.test(p.born||'')? p.born: '', clear:p.clear?1:0,
      lact:p.lact?1:0, bone:p.bone?1:0, rti:{leak:rti0.leak?1:0, heavy:rti0.heavy?1:0, pain:rti0.pain?1:0}, impactOv:p.impactOv?1:0,
      teenMode:p.teenMode?1:0, seniorMode:p.seniorMode?1:0, seniorOff:p.seniorOff?1:0,
      adapt:['none','seated','one_arm','one_leg'].includes(p.adapt)? p.adapt: 'none', adaptSide:p.adaptSide==='l'? 'l': 'r'}; if(s.prof.dow.length) s.prof.days=s.prof.dow.length; if(p.legacy&&!p.done) s.prof.legacy=1; }
  else { // a saved plan from before profiles: keep it, and fill what we can from it
    const days=s.week.filter(x=>x&&s.loadouts[x]).length; s.prof.days=Math.min(6,Math.max(2,days||3));
    const avg=days? s.week.filter(x=>x&&s.loadouts[x]).reduce((a,x)=>a+minsOfRaw(s.loadouts[x].items,+d.rest||60),0)/days: 30;
    s.prof.mins=[15,20,30,45,60].reduce((a,b)=>Math.abs(b-avg)<Math.abs(a-avg)?b:a,30); s.prof.legacy=1; }
  if(d.gear&&typeof d.gear==='object'&&d.gear.sets){ for(const k in d.gear.sets){ if(!IDRE.test(k)) continue; s.gear.sets[k]=cleanGearSet(k,d.gear.sets[k]); if(Object.keys(s.gear.sets).length>=8) break; } }
  if(!Object.keys(s.gear.sets).length){ // a save from before loadouts: the weights in the plan are the dumbbells this person owns
    const ws=[...new Set(Object.values(s.loadouts).flatMap(L=>L.items.map(it=>+it.wt)).filter(w=>w>0))];
    const g=cleanGearSet('home01',Object.assign({},GEAR_PRESETS.home, ws.length? {db:ws}: {})); s.gear.sets[g.id]=g; }
  if(!d.gear&&!S_BW(s)) s.gear.sets.bwonly=cleanGearSet('bwonly',GEAR_PRESETS.bw);
  s.gear.def= d.gear&&s.gear.sets[d.gear.def]? d.gear.def: Object.keys(s.gear.sets)[0];
  // how each machine counts, place by place (modes.js)
  if(d.loadoutInputModes&&typeof d.loadoutInputModes==='object') for(const g in d.loadoutInputModes){ if(!s.gear.sets[g]||!d.loadoutInputModes[g]) continue; const o={}; for(const k in d.loadoutInputModes[g]){ const v=d.loadoutInputModes[g][k]; if(EX[k]&&IMODES[v]) o[k]=v; } if(Object.keys(o).length) s.loadoutInputModes[g]=o; }
  // equipment somewhere else for a few days: which set, and its last day. Gone once that day has passed
  if(d.gearTmp&&typeof d.gearTmp==='object'&&s.gear.sets[d.gearTmp.g]&&DATERE.test(d.gearTmp.to||'')&&d.gearTmp.to>=today&&daysBetween(today,d.gearTmp.to)<=31) s.gearTmp={g:d.gearTmp.g,to:d.gearTmp.to};
  if(d.gearDay&&typeof d.gearDay==='object') for(const k in d.gearDay) if(DATERE.test(k)&&s.gear.sets[d.gearDay[k]]&&daysBetween(k,today)<=60) s.gearDay[k]=d.gearDay[k];
  // week templates (Week A, Week B, a hotel week...), the rotation they repeat in, and weeks set one at a time
  if(d.weeks&&typeof d.weeks==='object') for(const k in d.weeks){ const w=d.weeks[k]; if(!IDRE.test(k)||!w||!Array.isArray(w.days)) continue;
    s.weeks[k]={id:k, name:lineOf(w.name,24,'Week'), days:[0,1,2,3,4,5,6].map(i=>{ const v=w.days[i]; return v&&s.loadouts[v]? v: null; }), gear:s.gear.sets[w.gear]? w.gear: null, c:WCOL.includes(w.c)? w.c: 'ac'}; }
  if(s.weeks[d.wmain]) s.wmain=d.wmain; else { const id=newId(); s.weeks[id]={id,name:'Week A',days:s.week.slice(),gear:null,c:'ac'}; s.wmain=id; }
  s.week=s.weeks[s.wmain].days;
  const R=d.rot&&typeof d.rot==='object'? d.rot: {}; s.rot={seq:Array.isArray(R.seq)? R.seq.filter(x=>s.weeks[x]).slice(0,12): [], start:DATERE.test(R.start||'')? R.start: wkStart(today)}; if(!s.rot.seq.length) s.rot.seq=[s.wmain];
  for(const [key,ok] of [['weekSet',v=>s.weeks[v]],['weekGear',v=>s.gear.sets[v]]]) if(d[key]&&typeof d[key]==='object') for(const k in d[key]) if(DATERE.test(k)&&ok(d[key][k])&&daysBetween(k,today)<=400) s[key][k]=d[key][k];
  // what you told Spotter about moves and workouts: set aside (didn't like it, or it hurt), liked, more or less work, more or less cardio
  if(d.pref&&typeof d.pref==='object'){ const P=d.pref; for(const k in (P.no||{})) if(EX[k]&&['dis','hurt','pos'].includes(P.no[k])) s.pref.no[k]=P.no[k];
    for(const k in (P.like||{})) if(EX[k]&&!s.pref.no[k]) s.pref.like[k]=1;
    s.pref.skip={}; for(const m in (P.skip||{})) if(MAIN.includes(m)&&DATERE.test(P.skip[m])&&daysBetween(P.skip[m],today)<=14) s.pref.skip[m]=P.skip[m];
    s.pref.str=[-1,1].includes(+P.str)? +P.str: 0;
    if(P.wkno&&DATERE.test(P.wkno.ws||'')&&daysBetween(P.wkno.ws,today)<=7) s.pref.wkno={ws:P.wkno.ws,ex:(Array.isArray(P.wkno.ex)?P.wkno.ex:[]).filter(k=>EX[k]).slice(0,20)};
    s.pref.vol=Math.max(-3,Math.min(2,Math.round(+P.vol)||0)); s.pref.card=Math.max(-2,Math.min(1,Math.round(+P.card)||0));
    s.pref.tree={}; for(const tr in (P.tree||{})){ const exId=P.tree[tr]; if(TREES[tr]&&EX[exId]&&EX[exId].tree===tr) s.pref.tree[tr]=exId; } }
  if(d.wfb&&typeof d.wfb==='object') for(const k in d.wfb){ const v=d.wfb[k]; if(!DATERE.test(k)||!v||daysBetween(k,today)>120) continue;
    s.wfb[k]={r:[-1,0,1].includes(+v.r)? +v.r: 0, why:(Array.isArray(v.why)?v.why:[]).filter(x=>WFB_WHY[x]).slice(0,6)}; if(['easy','less'].includes(v.c)) s.wfb[k].c=v.c; }
  s.unit= d.unit==='kg'? 'kg': 'lb';
  if(d.light&&typeof d.light==='object') s.light={every4:!!d.light.every4, start:DATERE.test(d.light.start||'')? d.light.start: ''};
  if([0,15,30,45,60,75,90,105,120,135,150,165,180].includes(+d.rest)) s.rest=+d.rest;
  s.sound=d.sound!==false;
  const pk=Object.keys(s.progress).sort();
  s.since= DATERE.test(d.since||'')? d.since : (pk[0]&&pk[0]<today? pk[0]: today);
  if(!s.light.start) s.light.start=wkStart(s.since);
  // what the app shows, and the muscles picked to bring up or hold for this 4-week block (two at most to bring up).
  // The old dials (less, more, most) become Maintain and Focus for the block in progress
  if(APPFOCI[d.appFocus]) s.appFocus=d.appFocus;
  { const blkNow=addD(s.light.start,Math.max(0,Math.floor(daysBetween(s.light.start,today)/28))*28), old=(d.pref||{}).mus||{};
    let mp=d.musclePriority&&typeof d.musclePriority==='object'? d.musclePriority: null, pp=d.priorityPlan&&typeof d.priorityPlan==='object'? d.priorityPlan: {};
    if(!mp){ mp={}; pp={blk:blkNow}; for(const m of Object.keys(old).sort((a,b)=>+old[b]-+old[a])) mp[m]= +old[m]>0? 'focus': +old[m]<0? 'maintain': 'auto'; }
    let n=0; if(DATERE.test(pp.blk||'')&&daysBetween(pp.blk,today)<28) for(const m in mp) if(MAIN.includes(m)||MINOR[m]){ if(mp[m]==='focus'&&n<PRIO_MAX){ s.musclePriority[m]='focus'; n++; } else if(mp[m]==='maintain'&&MAIN.includes(m)) s.musclePriority[m]='maintain'; }
    s.priorityPlan={blk:Object.keys(s.musclePriority).length? pp.blk: '', time:pp.time==='add'? 'add': 'cap'}; }
  // the automatic changes you turned down: by exercise and by muscle
  { const K=d.autoKeep&&typeof d.autoKeep==='object'? d.autoKeep: {}; for(const [f,ok] of [['ex',k=>EX[k]],['mus',m=>MAIN.includes(m)]]) for(const k of Object.keys(K[f]&&typeof K[f]==='object'? K[f]: {}).slice(0,60)) if(ok(k)&&DATERE.test(K[f][k]||'')) s.autoKeep[f][k]=K[f][k]; }
  // gear ideas you said not now to (60 days each), and new gear waiting for its first workout
  { const okItem=k=>/^(db|kb):\d+(\.\d+)?$/.test(k)||!!EQN[k]||(/^[a-z_]+:[a-z0-9.]{1,6}$/.test(k)&&!!GEAR[k.split(':')[0]]); for(const k in (d.gearSnooze&&typeof d.gearSnooze==='object'? d.gearSnooze: {})) if(okItem(k)&&DATERE.test(d.gearSnooze[k]||'')&&daysBetween(d.gearSnooze[k],today)<60) s.gearSnooze[k]=d.gearSnooze[k]; }
  for(const id in (d.pendingNewGear&&typeof d.pendingNewGear==='object'? d.pendingNewGear: {})){ const P=d.pendingNewGear[id], g=s.gear.sets[id]; if(!g||!P||!DATERE.test(P.at||'')||daysBetween(P.at,today)>120||!Array.isArray(P.items)) continue;
    const it=P.items.filter(x=>x&&(x.k==='db'? (g.db||[]).some(w=>Math.abs(w-x.w)<.01): EQN[x.k]&&g.has[x.k])).slice(0,12).map(x=> x.k==='db'? Object.assign({k:'db',w:+x.w},x.one?{one:1}:{}): {k:x.k}); if(it.length) s.pendingNewGear[id]=Object.assign({at:P.at,items:it},P.seen?{seen:1}:{}); }
  // how it looks, and the milestones earned so far (a look that isn't open yet stays saved and shows once it is: looks.js)
  { const A=d.appearance&&typeof d.appearance==='object'? d.appearance: {}, E=A.earned&&typeof A.earned==='object'? A.earned: {}, ids=Object.values(LOOK_NEEDS);
    for(const k in LOOKS) if(typeof A[k]==='string'&&Object.prototype.hasOwnProperty.call(LOOKS[k],A[k])) s.appearance[k]=A[k]; for(const k of ['workoutAccent','dietAccent']) if(typeof A[k]==='string'&&Object.prototype.hasOwnProperty.call(ACCENTS,A[k])) s.appearance[k]=A[k]; for(const k in E) if(ids.includes(k)&&DATERE.test(E[k]||'')) s.appearance.earned[k]=E[k]; }
  return s;
}
// minutes before S exists (used while migrating)
function minsOfRaw(items,rest){ return items.reduce((a,it)=>{ const ex=EX[it.ex], an=ex.anim, rep=an.tAB+an.tBA+(an.hA||0)+(an.hB||0), sides=ex.uni?2:1;
  const work= ex.type==='time'? (it.sec+5)*sides: it.reps*rep*sides; return a+it.sets*(work+(ex.warm?15:rest))/60; },0); }
/* ---------- your saved data on this device ----------
   One reader (readRaw) and one writer (saveLocal) for everything stored. Saved data that can't be opened is NEVER written
   over: LOADERR is set, which stops every write (persist, saveLocal), a copy of the stored text goes to KEY+':rescue', and the
   app runs on an empty state for the moment. Nothing is written while loading: events.js (bootData) reads it again once
   every part of the app exists, brings old saves up to date, checks nothing went missing, and only then saves. Restoring a
   backup (views.js, restoreBackup) is the other way out of the lock. In December 2026 a load-order bug threw here and the
   empty state was saved over everyone's data on every open; this guards against any bug like it. */
function readRaw(k){ try{ return localStorage.getItem(k); }catch(e){ return null; } }
let HOLDSAVE=true;   // while startup or a restore is still checking the data, persist() waits. Startup lets go once it's sure (bootData, events.js)
// what gets written: your data, but with the plan as it was while an edit sheet is still open (edit.js)
const saveable=()=> EDIT? Object.assign({},S,EDIT.was): S;
function saveLocal(){ if(LOADERR||HOLDSAVE) return false; try{ localStorage.setItem(KEY, JSON.stringify(saveable())); return true; }catch(e){ return false; } }
function keepRescue(raw){ if(raw) try{ localStorage.setItem(KEY+':rescue', raw); }catch(e){} }
function dropRescue(){ try{ localStorage.removeItem(KEY+':rescue'); }catch(e){} }
// the stored copy, or the copy kept safe if the stored one has gone missing
// (read already, for the look of the opening screen: src/boot.js)
let S, LOADRAW=BOOT.raw, LOADOBJ=null, LOADERR=null; BOOT.raw=null; if(BOOT.due()) yield;
try{ LOADOBJ= LOADRAW? JSON.parse(LOADRAW): null; if(BOOT.due()) yield; S=yield* sanitizing(LOADOBJ,!!LOADRAW&&plainText(LOADRAW)); }catch(e){ LOADERR=e; S=sanitize(null); }
if(LOADERR) keepRescue(LOADRAW);
// how many days have logged sets: startup compares the stored text with what loaded, so data that quietly went missing
// while loading (no error, just less) is caught too
function loggedDays(o){ const P=o&&typeof o==='object'&&o.progress; if(!P||typeof P!=='object') return 0;
  return Object.values(P).filter(v=>v&&v.l&&typeof v.l==='object'&&Object.values(v.l).some(a=>Array.isArray(a)&&a.length)).length; }
// why a save doesn't count as loaded: your profile, or most of your logged days, didn't make it across ('' when all is well)
function lostIn(raw,st){ const had=loggedDays(raw), kept=loggedDays(st); return (raw&&raw.prof&&raw.prof.done&&!st.prof.done)||(had>=3&&kept<had/2)? `Saved data lost most of its workouts while loading (${kept} of ${had} days)`: ''; }
/* ---------- the body model ----------
   Two numbers describe most of how a body looks: how much fat it carries (body fat %) and how much muscle it has for its
   height (the fat-free mass index, FFMI: lean mass in kg divided by height in metres squared). From your height and weight
   and either a body fat %, a waist measurement or the picture you pick, both follow. On top of that: frame (shoulders and
   hips), where you tend to carry fat, and how each area's muscle compares to the rest of you.
   The figure is drawn from the result, and the Body page moves it forward in time from your plan. */
const BREG_N={arms:'Arms', sh:'Shoulders', chest:'Chest', back:'Back', core:'Stomach', glutes:'Glutes', legs:'Thighs', calves:'Calves'};
const sexOf=p=>p&&p.sex==='f'? 'f': p&&p.sex==='m'? 'm': 'x', figOf=(b,p)=>b&&b.fig||sexOf(p);
// typical fat-free mass index: 0 = very little muscle, 1 = about the most most people build without drugs
const FFMI_R={m:[16.5,24], f:[14,20], x:[15.2,22]}, HREF={m:1.8,f:1.65,x:1.72}, BF_R={m:[8,32], f:[15,42], x:[11.5,37]}, BF_MIN={m:5,f:12,x:8};
// body fat from BMI, age and sex (Deurenberg et al. 1991), nudged by how long you've been lifting
function bfGuess(b,p){ const bmi=703*b.lb/(b.hIn*b.hIn), age=(p&&p.age)||30, sx=sexOf(p), male= sx==='m'? 1: sx==='f'? 0: .5;
  let bf=1.2*bmi+.23*age-10.8*male-5.4; bf+= p&&p.exp==='reg'? -3: p&&p.exp==='back'? -1: 0; bf+={lean:-4,soft:4}[b.fat]||0;
  return Math.max(BF_MIN[sx]+1,Math.min(50,bf)); }
// body fat from height and waist (relative fat mass, Woolcott and Bergman 2018)
const bfFromWaist=(hIn,wIn,sx)=> Math.max(BF_MIN[sx]+1,Math.min(55,(sx==='f'?76:sx==='m'?64:70)-20*hIn/wIn));
// US Navy circumference method (Hodgdon & Beckett 1984): Waist + Neck (+ Hips for women)
function bfFromNavy(hIn,wIn,nIn,hpIn,sx){ if(!(hIn>0&&wIn>0&&nIn>0)) return 0;
  const lo=BF_MIN[sx||'m']+1, mDiff=wIn-nIn, fSum=wIn+(hpIn||0)-nIn;
  const male= mDiff>1? 86.010*Math.log10(mDiff)-70.041*Math.log10(hIn)+36.76: 0;
  const fem= (hpIn>0&&fSum>1)? 163.205*Math.log10(fSum)-97.684*Math.log10(hIn)-78.387: 0;
  const raw= sx==='f'? (fem||bfFromWaist(hIn,wIn,'f')): sx==='m'? (male||bfFromWaist(hIn,wIn,'m')): (male&&fem? (male+fem)/2: male||fem||bfFromWaist(hIn,wIn,'x'));
  return Math.max(lo,Math.min(55,raw)); }
function bodyFat(b,p){ const sx=sexOf(p);
  if((b.bfm==='pct'||b.bfm==='pic')&&b.bf) return b.bf;
  if(b.bfm==='navy'&&b.waistIn&&b.neckIn) return bfFromNavy(b.hIn,b.waistIn,b.neckIn,b.hipIn,sx);
  if((b.bfm==='waist'||b.bfm==='navy')&&b.waistIn) return bfFromWaist(b.hIn,b.waistIn,sx);
  return bfGuess(b,p); }
// the most muscle a body of this height could plausibly carry at a given body fat, so a picture never shows something impossible
const ffmiOf=(lb,bf,hIn,sx)=>{ const h=hIn*.0254, lean=lb*(1-bf/100)/2.2046; return lean/(h*h)+6.1*(HREF[sx||'m']-h); };
/* the body in numbers, and the shape values the figure is drawn from.
   o.lb, o.bf: weight and body fat to use instead of yours (pictures, projections). o.gain: extra muscle by area (projection). */
function bodyModel(b,p,o){ o=o||{}; p=p||S.prof; const sx=sexOf(p), lb=o.lb!=null? o.lb: b.lb, bf=o.bf!=null? o.bf: bodyFat(b,p);
  const ffmi=ffmiOf(lb,bf,b.hIn,sx), [f0,f1]=FFMI_R[sx], [b0,b1]=BF_R[sx];
  // part of the extra lean mass of a much heavier body is bigger organs, bone and skin, not muscle you'd see
  const F0=(bf-b0)/(b1-b0), m=Math.max(-.35,Math.min(1.25,(ffmi-f0)/(f1-f0)-.3*Math.max(0,F0-.45))), F=Math.max(-.12,Math.min(1.7,(bf-b0)/(b1-b0))), tune=b.tune||{}, gain=o.gain||{};
  const mus={}; for(const r in BREGS) mus[r]=Math.max(-.4,Math.min(1.45,m+.14*(tune[r]||0)+(gain[r]||0)));
  // the figure is the one you picked on the Muscle map, or the one that goes with your sex; your numbers stay your own either way
  const fg=figOf(b,p), dist=b.dist||(fg==='f'?'hips':fg==='m'?'belly':'even'), DW={belly:[1.3,.75],even:[1,1],hips:[.7,1.35]}[dist]||[1,1];
  const shF=1+.045*(b.shF||0), hpF=1+.05*(b.hpF||0), mAvg=Object.values(mus).reduce((a,x)=>a+x,0)/8;
  const bw=Math.max(.9,Math.min(1.36,(1.08+.17*(mAvg-.5)+.19*(F-.3))*(.6+.4*shF)));
  return {bw, waist:bw*(1+.04*(F-.3)), sx:1+.12*(bw-1.08), f: fg==='f'?1:0, fat:F, mus, belly:DW[0], hips:DW[1], shF, hpF,
    bf:Math.round(bf*10)/10, ffmi:Math.round(ffmi*10)/10, m, lb, lean:lb*(1-bf/100), key:''}; }
// a short key that changes whenever the shape does (figures are cached by it)
const bodyKey=B=> B? [B.bw,B.fat,B.shF,B.hpF,B.belly,B.f,...Object.values(B.mus||{})].map(x=>(+x||0).toFixed(3)).join(','): '';
function bodyChanged(prevOnly){ BUILD=calcBuild(S.body,false); persist(); if((ui.view==='profile'||ui.view==='progress')&&document.querySelector('.bbuild')) refreshBuild(prevOnly); else render(); }
function calcBuild(b,useGoal){ const B=bodyModel(b,S&&S.prof,useGoal? {lb:b.goal}: null); B.key=bodyKey(B); return B; }
BUILD=calcBuild(S.body,false);
const ui={live:null, nav:[], sub:0, loSel:null, covPrev:null, dayT:null, view:'today', homeTab:'workout', trainTab:'plan', date:todayISO(), active:null, pane:'watch', step:0, yaw:40,
  libQ:'', libG:'', libAll:false, pickLo:null, confirm:null, edit:null, setup:null, treeDismiss:{}};

/* ---------- saving ----------
   Everything stays on this device. If the phone refuses to save (its storage is full, or blocked in the browser), SAVEBAD is set: Home
   and Data say so and offer a backup file, because what you log would be gone once Spotter closes. The next save that works clears it. */
let SAVEBAD=false;
function persist(){ S.updatedAt=Date.now(); GENV++; const was=SAVEBAD; SAVEBAD=!saveLocal()&&!LOADERR&&!HOLDSAVE;
  if(SAVEBAD&&!was) setTimeout(()=>{ if(SAVEBAD) toast("This phone isn't letting Spotter save.",null,'Save a backup file so you keep what you log.'); },400); }

/* ---------- plan math ---------- */
const exOf=it=>EX[it.ex];
function addVol(o,it,f){ const ex=exOf(it); if(!ex||ex.warm||ex.nc||it.nc) return o; for(const k in ex.m) o[k]=(o[k]||0)+ex.m[k]*it.sets*(f||1); return o; }
const loVol=items=>items.reduce((o,it)=>addVol(o,it,1),{});
function weekVol(pl){ const o={}; for(const lo of pl.week){ const L=lo&&pl.loadouts[lo]; if(L) for(const it of L.items) addVol(o,it,1); } return o; }
const freqOf=(pl,lo)=>pl.week.filter(x=>x===lo).length;
const repSec=ex=>ex.anim.tAB+ex.anim.tBA+(ex.anim.hA||0)+(ex.anim.hB||0);
/* Which part of a session a move belongs to: warm-up, lifting (main), cardio, cool-down. This is the only place that
   decides. The generator, the sequencer, the swap lists and the colours on screen (data-phase) all ask here, so they can't
   disagree. partOf looks at the move itself; phaseOf at the move in a workout, where a warm-up, cardio or cool-down slot
   (blk) says so, and an easy walk or ride you saved ahead of your lifts (wu) is your warm-up. */
const PHASES=['warm','main','cardio','cool'];
function partOf(ex){ return !ex||!ex.warm? 'main': ex.ph==='cardio'? 'cardio': ex.ph==='cool'||ex.rec||ex.zone==='recovery'? 'cool': 'warm'; }
function phaseOf(it){ return it.blk||(it.wu? 'warm': partOf(exOf(it))); }
// a session always runs in that order; inside each part the moves keep the order they came in
function inParts(a){ return PHASES.flatMap(p=>a.filter(x=>phaseOf(x)===p)); }
// cardio done in rounds, and the rest between its rounds: the seconds the move asks for,
// or 30 to 60 matched to how long a round is. Never none, even with the rest timer off: it's part of the intervals
const cardioIt=it=>phaseOf(it)==='cardio';
const roundRest=it=> it.rs>0? it.rs: Math.max(30,Math.min(60,Math.round((exOf(it).type==='time'? it.sec: 45)/5)*5));
function itemMin(it){ const ex=exOf(it), sides=isTwoSided(it)?2:1, rest= it.sets>1&&cardioIt(it)? roundRest(it): it.rs!=null? it.rs: restEst(ex), work= ex.type==='time'? (it.sec+5)*sides: it.reps*repSec(ex)*sides; return it.sets*(work+rest)/60; }
const minsOf=items=>Math.max(1,Math.round(items.reduce((a,it)=>a+itemMin(it),0)));
const setsOf=items=>items.reduce((a,it)=>a+it.sets,0);
// the lifting in a day: what counts as the workout's sets (warm-up, cardio and stretches are extras around it)
const work=items=>{ const w=items.filter(x=>!exOf(x).warm); return w.length? w: items; };
function wtTxt(it){ const ex=exOf(it); if(it.lv) return `level ${it.lv}`; if(it.bd) return bandTxt(it.bd); if(it.ad&&it.aw>0) return adTxt(it.ad,it.aw,it.ex); if(+it.wt>0&&platesOn(it.ex)) return plateTxt(it.ex,+it.wt); if(it.wt==='bw') return ex.eq==='band'? 'band': ex.eq==='bw'||!NEED[it.ex].load? 'bodyweight': 'no weight'; return ex.eq==='pair'&&!isSingleSideAdapt(it.ex)? wDisp(+it.wt)+' each': ex.eq==='one'||isSingleSideAdapt(it.ex)? 'one '+wDisp(+it.wt): wDisp(+it.wt); }
function rxTxt(it){ const ex=exOf(it), two=isTwoSided(it), tm= it.sec>=120? `${Math.round(it.sec/60*10)/10} min`: `${it.sec} sec${two?' each side':''}`; return (ex.type==='time'? (it.sets>1? `${it.sets} × ${tm}`: tm): `${it.sets} × ${it.reps}${two?' each side':''}`)+(ex.warm? (it.sets>1&&cardioIt(it)? ` · ${roundRest(it)} sec rest between`: it.rs? ` · ${it.rs} sec easy between`: '')+(it.dl? ` · dial ${it.dl}`: '')+(withTxt(it)? ` · ${withTxt(it)}`: ''): ' · '+wtTxt(it)); }
const daysUsing=(pl,lo)=>pl.week.map((x,i)=>x===lo?DOW[i]:null).filter(Boolean);
function autoLight(date){
  if(S.light.every4&&S.light.start){ const w=Math.floor(daysBetween(S.light.start,wkStart(date))/7); if(w>=0&&w%4===3) return true; }
  return false;
}
/* which week template a calendar week uses: one picked for that week, else the rotation, else the main week */
function tplFor(ws){ const id=S.weekSet[ws]; if(id&&S.weeks[id]) return S.weeks[id]; const R=S.rot, seq=((R&&R.seq)||[]).filter(x=>S.weeks[x]);
  if(seq.length>1){ const n=Math.round(daysBetween(R.start,ws)/7), i=((n%seq.length)+seq.length)%seq.length; return S.weeks[seq[i]]; }
  return S.weeks[seq[0]]||S.weeks[S.wmain]; }
// the week being looked at in Build (falls back to this week's)
const wkTpl=()=>S.weeks[ui.btpl]||tplFor(wkStart(todayISO()));
const tplVol=T=>weekVol({loadouts:S.loadouts,week:T.days});
// the main week and S.week are one list; replace its days in place so they stay linked
function setDays(w,days){ const T=S.weeks[w]; for(let i=0;i<7;i++) T.days[i]=days[i]||null; }
// a recovery plan as saved: minutes of walking, the mobility moves and stretches, and how long each hold is
// (a long stretching day has up to a dozen parts: pelvic floor, two tools, eight stretches, heat or cold, breathing)
function cleanRx(x){ const ok=a=>(Array.isArray(a)?a:[]).filter(k=>EX[k]&&EX[k].warm).slice(0,16); return {walk:Math.min(60,Math.max(0,Math.round(+x.walk)||0)),mob:ok(x.mob),str:ok(x.str),hold:Math.min(90,Math.max(20,Math.round(+x.hold)||40)),...(+x.again>1? {again:Math.min(3,Math.round(+x.again)||1)}: {})}; }
function planOf(date){ const G=S.gen[date];
  if(G) return {lo:null, L:{id:'gen',name:G.name,type:G.type,mins:G.mins||0,why:G.why||[],items:G.items.map(x=>G.pg&&G.pg[x.id]? Object.assign({},x,{pg:G.pg[x.id]}): x),auto:1,...(G.rec?{rec:1,rx:G.rx,sd:G.sd?1:0}:{})}, ov:false, light:!!G.light, gen:true, auto:true};
  if(AUTO()){ const A=genDay(date); if(A&&A.items.length) return {lo:null, L:{id:'auto',name:A.name,type:A.type,why:A.why,items:A.items,mins:A.mins,auto:1,A}, ov:false, light:false, auto:true};
    if(A||S.prof.kind==='stretch'||stageGentle(date)){ const sd=stretchDay(date,A); if(sd) return {lo:null, L:sd, ov:false, light:false, auto:true}; }
    if(S.bonus&&S.bonus[date]){ const B=S.bonus[date]; return {lo:null, L:{id:'bonus',name:B.name,items:B.items,rec:B.rec,mins:B.mins,rx:B.rx,bonus:1}, ov:false, light:false, bonus:true}; }
    return {lo:null, L:null, ov:false, light:false}; }
  const o=S.overrides[date]; const lo=o? o.lo: tplFor(wkStart(date)).days[dowOf(date)]; const L=lo&&S.loadouts[lo];
  if(!L&&S.bonus&&S.bonus[date]){ const B=S.bonus[date]; return {lo:null, L:{id:'bonus',name:B.name,items:B.items,rec:B.rec,mins:B.mins,rx:B.rx,bonus:1}, ov:false, light:false, bonus:true}; }
  return {lo:L?lo:null, L:L||null, ov:!!o, light: L? (o&&'light' in o? !!o.light: autoLight(date)): false}; }
// equipment for a day: one picked for that day, else for that week, else the week template's, else your default
const gearOf=date=>{ const ws=wkStart(date); return S.gear.sets[S.gearDay[date]]||S.gear.sets[S.weekGear[ws]]||S.gear.sets[tplFor(ws).gear]||S.gear.sets[S.gear.def]||Object.values(S.gear.sets)[0]; };
function swapItem(it,exId,d){ const ne=EX[exId], oe=exOf(it), o={id:it.id, ex:exId, sets:it.sets};
  const treeStep=!!(ne.tree&&oe.tree===ne.tree&&(ne.tier||0)!==(oe.tier||0));
  // a recovery item keeps its own time (a sauna isn't a 30-second hold), and so does whatever replaces one;
  // promoting or stepping within a skill tree starts cleanly at the new tier's low end instead of carrying over old high reps/sec
  if(ne.type==='time') o.sec= (!treeStep&&oe.type==='time'&&!ne.rec&&!oe.rec)? it.sec: ne.def.sec;
  else if(treeStep){ const lo=typeof repRange==='function'? repRange(it.role||'comp',exId,0)[0]: (ne.def.reps||8);
    o.reps= (ne.tier||0)>(oe.tier||0)? Math.min(ne.def.reps||lo, lo): (ne.def.reps||lo); }
  else o.reps= ne.pw? Math.max(5,Math.min(8,ne.def.reps||6)): oe.type==='reps'? it.reps: ne.def.reps;
  // the weight is worked out for the new move (your own history with it, else scaled from related moves you've done; see
  // moveWt), never carried over from the old move; a move without weights (bodyweight or band) is bodyweight
  o.wt= (NEED[exId]||{}).load? moveWt(exId,d||todayISO()): 'bw';
  return o; }
function moveWt(k,d){ const g=gearOf(d), own=ownW(k,g), h=lastWt(k,d), w0=h? Math.max(0,...h.sets.map(x=>x.w||0)): 0;
  if(w0>0) return String(own.length? snapW(w0,own): w0);
  return String(guessW(k,d,g,own)); }
// same effort at a different weight: estimated strength stays put, reps move (Epley's estimate)
function repsAt(reps,w,w2){ if(!(w>0)||!(w2>0)) return reps; const est=w*(1+reps/30); return Math.max(5,Math.min(30,Math.round(30*(est/w2-1)))); }
// (always the number of a weight you own, never a sum that comes out a hair off it, like 15.000000000000002)
const ownAs=(w,own)=>own.find(v=>Math.abs(v-w)<.01);
function snapW(w,own){ if(!own.length) return Math.round(w*100)/100; const same=ownAs(w,own); if(same!=null) return same; const lo=own.filter(v=>v<=w+.01); return lo.length? lo[lo.length-1]: own[0]; }
// pick the owned weight that keeps the set closest to its planned effort, in a sensible rep range (8 to 20)
function snapPick(w,reps,own){ if(!own.length) return [Math.round(w*100)/100,reps]; const same=ownAs(w,own); if(same!=null) return [same,reps];
  const lo=own.filter(v=>v<w).pop(), hi=own.find(v=>v>w), c=[];
  for(const x of [lo,hi]) if(x){ const r=Math.round(30*(w*(1+reps/30)/x-1)); c.push([x,r,r<8?8-r:r>20?r-20:0]); }
  c.sort((a,b)=>a[2]-b[2]||Math.abs(a[0]-w)-Math.abs(b[0]-w)); const [x,r]=c[0]; return [x,Math.max(8,Math.min(20,r))]; }
function cosSim(a,b){ let d=0,na=0,nb=0; for(const k of MKEYS){ const x=a[k]||0,y=b[k]||0; d+=x*y; na+=x*x; nb+=y*y; } return na&&nb? d/Math.sqrt(na*nb): 0; }
// fit one item to the gear and limits of the day: swap what can't be done, snap weights to what you own
const topM=k=>{ const e=Object.entries(EX[k].m).sort((a,b)=>b[1]-a[1])[0]; return e? e[0]: ''; };
// moves that can stand in for this one: same main muscle first, then anything very close
function closeAlts(exId,g,used,n){ const ex=EX[exId], prim=Object.keys(ex.m).filter(k=>ex.m[k]>=1), a=alts(exId,14,used,g);
  return a.filter(([k])=>prim.includes(topM(k))).concat(a.filter(([k,v])=>!prim.includes(topM(k))&&v>=.6)).slice(0,n||4).map(x=>x[0]); }
function fitGear(x,g,lim,used,d){
  let a=avail(x.ex,g);
  if(!a||lim.has(x.ex)){ const from=x.ex, warm=!!EX[from].warm;
    const cs=Object.keys(EX).filter(k=>k!==from&&!used.has(k)&&!lim.has(k)&&!!EX[k].warm===warm&&avail(k,g)&&!(EX[k].nc&&!EX[from].nc)).map(k=>[k,cosSim(EX[from].m,EX[k].m)]).filter(z=>warm||z[1]>.3).sort((p,q)=>q[1]-p[1]);
    // a stand-in has to work the same main muscle (a row stays a back move), or be very close overall
    const prim=Object.keys(EX[from].m).filter(m=>EX[from].m[m]>=1), c= warm? cs[0]: (cs.find(z=>prim.includes(topM(z[0])))||cs.find(z=>z[1]>=.6));
    if(!c) return null; x=swapItem(x,c[0],d); x.auto={from,why:a?'limit':'gear'}; a=avail(x.ex,g); }
  // a numbered stack goes by level here, not by weight
  if(x.lv||levelOn(x.ex,g)){ stampLevel(x,g,d); if(x.lv) return x; }
  const own=ownW(x.ex,g);
  if(EX[x.ex]&&EX[x.ex].eq==='band'){ x.wt='bw'; return x; }
  if(a==='bw'&&x.wt!=='bw'){ x.wtFrom=x.wt; x.wt='bw'; if(exOf(x).type==='reps') x.reps=Math.min(30,Math.max(x.reps+4,15)); }
  // (bodyweight on a move that can be done either way stays bodyweight: you or Spotter chose it)
  else if((a==='db'||LADDER[a])&&!(x.wt==='bw'&&(NEED[x.ex]||{}).bwOk)){ const w= x.wt==='bw'? +exOf(x).def.wt: +x.wt, timed=exOf(x).type!=='reps';
    const [s,r]= timed||x.wt==='bw'? [snapW(w,own),x.reps]: snapPick(w,x.reps,own);
    if(x.wt==='bw'||Math.abs(s-w)>.01){ if(x.wt!=='bw'){ x.wtFrom=x.wt; if(!timed) x.reps=r; } x.wt=String(s); } }
  return x; }
function itemsFor(date,full){ const r=planOf(date); if(!r.L) return []; const sub=S.subs[date]||{}, mod=S.mods[date]||{}, g=gearOf(date), P=S.progress[date];
  // a move already logged on this day stays as it was done, even if it has been set aside since (a thumbs down after the workout)
  const did= P&&P.l? new Set(Object.values(P.l).flatMap(a=>a.map(z=>z.e))): null, lim0=limSet(date), lim= did&&did.size&&[...did].some(k=>lim0.has(k))? new Set([...lim0].filter(k=>!did.has(k))): lim0;
  const list=r.L.items.concat(S.extra[date]||[]).filter(it=>!(mod[it.id]&&mod[it.id].skip)).map(it=>sub[it.id]? swapItem(it,sub[it.id],date): Object.assign({},it));
  const used=new Set(list.map(x=>x.ex)), out=[];
  for(let x of list){ const md=mod[x.id];
    if(md){ for(const f of ['sets','reps','sec']) if(md[f]&&f in x) x[f]=md[f]; if(md.wt&&x.wt!=='bw'){ x.wtWas=x.wt; x.wt=md.wt; } if(md.lv&&levelOn(x.ex,g)) x.lv=md.lv; }
    if(r.light&&!full&&x.sets>2) x.sets=2;
    // (one you've logged today stays the exercise you did, even where the equipment for it isn't: another place, or gear since removed)
    if(!(did&&did.has(x.ex)&&!avail(x.ex,g))) x=fitGear(x,g,lim,used,date); if(!x) continue; stampLoad(x,g,date,md); repCap(x); used.add(x.ex); out.push(x); }
  // the order you put today in, if you changed it: the moves it names trade places among the spots they hold; a move it
  // doesn't name (added since) stays where the plan put it. They trade inside their own part (warm-up, lifting, cardio,
  // cool-down), so the order can't outlive the workout it was made for and put a stretch first. Only a move you picked from
  // another part in the pulled-down list (p.jp, see queueJump) crosses over, and only until that workout starts afresh
  const ord=S.order&&S.order[date], dials=a=>a.map(x=>{ if(mod[x.id]&&mod[x.id].dl) x.dl=mod[x.id].dl; return stampDial(x,g,date); });
  const applyOrd=arr=> !Array.isArray(ord)||!ord.length? arr: P&&P.jp? seat(arr): PHASES.flatMap(ph=>seat(arr.filter(x=>phaseOf(x)===ph)));
  const seat=arr=>{ if(arr.length<=1) return arr;
    const byId=new Map(arr.map(x=>[x.id,x])), q=[...new Set(ord)].filter(id=>byId.has(id)), named=new Set(q); let i=0; if(byId.size!==arr.length) return arr;
    return arr.map(x=> named.has(x.id)? byId.get(q[i++]): x); };
  // moves folded in from a missed day go before any ab work at the end, so the session still finishes on its finisher
  const f=S.fold&&S.fold[date]; if(f){ const ids=new Set(f.add.filter(a=>!a.bump).map(a=>a.id)), fx=out.filter(x=>ids.has(x.id)), rest=out.filter(x=>!ids.has(x.id));
    let k=rest.length; while(k>0&&topM(rest[k-1].ex)==='abs') k--; return dials(applyOrd(withBlocks(date,rest.slice(0,k).concat(fx,rest.slice(k)),g,r,full))); }
  return dials(applyOrd(withBlocks(date,out,g,r,full))); }
// move the work of one exercise onto a similar one that is already in the workout:
// sets go up to 5 (more per session adds little), anything left over becomes extra reps or seconds
function mergeInto(src,dst){ const room=Math.max(0,5-dst.sets), add=Math.min(room,src.sets), left=src.sets-add, o={sets:dst.sets+add};
  if(exOf(dst).type==='time') o.sec=Math.min(TMAX,dst.sec+Math.min(30,10*left)); else o.reps=Math.min(Math.max(dst.reps,20),dst.reps+Math.min(3,left));
  return o; }
const mergeTxt=(dst,o)=> exOf(dst).type==='time'? `${dst.sets} × ${dst.sec} sec → ${o.sets} × ${o.sec} sec`: `${dst.sets} × ${dst.reps} → ${o.sets} × ${o.reps}`;
function similarIn(items,it){ const m=exOf(it).m; return items.filter(x=>x.id!==it.id&&!exOf(x).warm&&x.ex!==it.ex).map(x=>[x,cosSim(m,exOf(x).m)]).filter(z=>z[1]>=.5).sort((a,b)=>b[1]-a[1]).slice(0,2); }

/* ---------- logged sets ---------- */
function prog(date){ if(!S.progress[date]) S.progress[date]={d:{}}; return S.progress[date]; }
const doneOf=(p,it)=>Math.min(it.sets,(p&&p.d[it.id])||0);
// what was logged for set k (sets from before logging existed count as done as planned)
function logOf(p,it,k){ const L=p&&p.l&&p.l[it.id]; const x=L&&L[k]; if(x) return x; if(k<doneOf(p,it)) return exOf(it).type==='time'? {e:it.ex,s:it.sec}: Object.assign({e:it.ex,r:it.reps,w:it.wt==='bw'?0:+it.wt},it.lv?{lv:it.lv}:{},loadOf(it)); return null; }
// the band, or the weight added to your own, that goes in the log with a set (a dip belt exercise already logs it as its weight)
const loadOf=it=> it.bd||(it.ad&&it.aw>0&&!(+it.wt>0))? keepLoad(it,{}): {};
// a set counts once it was actually done (reps or seconds logged); it counts for the muscles of the exercise that was logged
const didSet=x=>x&&((x.r||0)>0||(x.s||0)>0);
// a set can finish at a lighter weight: x.r and x.w are the first part, x.dp the parts after it
const xReps=x=>(x.r||0)+(x.dp||[]).reduce((a,y)=>a+(y.r||0),0);
// (a vest, belt, plate or ankle weights count as pounds lifted; your own weight never has)
const WORN=['vest','belt','plate','ankle'], xLoad=x=>(x.r||0)*((x.w||0)+(x.aw>0&&WORN.includes(x.ad)? addT(x.e,x.ad,x.aw): 0))+(x.dp||[]).reduce((a,y)=>a+(y.r||0)*(y.w||0),0);
const setTxt=x=> x.lv? `Level ${x.lv} × ${x.r}`: [x].concat(x.dp||[]).map(y=>y.w>0? `${wDisp(y.w)} × ${y.r}`: `${y.r} reps`).join(' then ')+(withTxt(x)? ` · ${withTxt(x)}`: '');
// what it was done with: "Black loop band", "+20 lb vest"
const withTxt=x=> x.bd? bandShort(x.bd): x.ad&&x.aw>0? adTxt(x.ad,x.aw,x.e||x.ex): '';
// bests only ever compare like with like: a level isn't a weight, and a set with a known band isn't one without
const bestKey=x=>x.e+(x.lv? '|lv': x.bd? '|bd': '');
function snapVol(date){ const p=S.progress[date]; if(!p) return; const o={};
  if(p.l&&Object.keys(p.l).length){ for(const id in p.l) for(const x of p.l[id]){ const ex=EX[x.e]; if(!ex||ex.warm||ex.nc||!didSet(x)) continue; for(const k in ex.m) o[k]=(o[k]||0)+ex.m[k]; } }
  else for(const it of itemsFor(date)){ const n=doneOf(p,it); if(n) addVol(o,Object.assign({},it,{sets:n}),1); }
  p.v=o; }
/* how training is actually going: sets and reps done against the plan, over recent weeks */
function doneSets(p){ if(!p) return 0; if(p.l) return Object.values(p.l).reduce((a,L)=>a+L.filter(x=>didSet(x)&&!(EX[x.e]||{}).warm).length,0); return 0; }
function adherence(days){ const t=todayISO(), from=addD(t,-(days||28)), rows=[];
  for(let d=from; d<t; d=addD(d,1)){ if(d<S.since||(S.missed&&S.missed[d]&&!(S.progress[d]&&logCount(S.progress[d])))) continue; const p=S.progress[d], r=planOf(d); if(!r.L&&!(p&&p.n)) continue;
    const its=r.L? itemsFor(d): [], planned= p&&p.t? p.t: setsOf(its.filter(x=>!exOf(x).warm)); if(!planned) continue;
    const done= p&&p.l? doneSets(p): p? its.filter(x=>!exOf(x).warm).reduce((a,it)=>a+doneOf(p,it),0): 0;
    let pr=0, ar=0; if(p&&p.l) for(const id in p.l) for(const x of p.l[id]) if(x.pr&&!(EX[x.e]||{}).warm){ pr+=x.pr; ar+=xReps(x); }
    const end=p&&(p.fin||p.e), mins= p&&p.s&&end? Math.round((end-p.s)/60000): null;
    rows.push({d,planned:Math.min(planned,60),done,pr,ar,mins,pm:its.length? minsOf(its): null}); }
  if(!rows.length) return null; const tr=rows.filter(x=>x.done>0), sum=(a,f)=>a.reduce((s2,x)=>s2+f(x),0);
  const ms=tr.map(x=>x.mins).filter(x=>x!=null&&x>2&&x<240).sort((a,b)=>a-b);
  return {days:rows.length, trained:tr.length, missed:rows.length-tr.length, setRate: tr.length? sum(tr,x=>x.done)/sum(tr,x=>x.planned): 0, perSession: tr.length? sum(tr,x=>x.done)/tr.length: 0,
    overall: sum(rows,x=>x.done)/sum(rows,x=>x.planned), repRate: sum(tr,x=>x.pr)? sum(tr,x=>x.ar)/sum(tr,x=>x.pr): null,
    mins: ms.length? ms[Math.floor(ms.length/2)]: null, rows}; }
function dayStatus(date){
  const P=S.progress[date]; if(P&&P.n&&date<todayISO()){ const n=logCount(P); if(n){ const w=doneSets(P)||n; return P.fin||w>=(P.t||w)? 'done': 'part'; } }
  const r=planOf(date); if(!r.L) return 'rest';
  const items=work(itemsFor(date)), p=S.progress[date], total=setsOf(items), done=items.reduce((a,it)=>a+doneOf(p,it),0);
  if(p&&p.fin) return 'done'; if(total&&done>=total) return 'done'; if(done>0) return 'part';
  return date<todayISO()? (date<S.since? 'past': S.missed&&S.missed[date]? 'moved': 'missed'): 'plan';
}
/* what the small dot for a day says, the same on Home's calendar, Home's week and Weekly plan (its cards take their look from it):
   done, now (today, started or not), moved (missed, with its work on other days), plan (still to come) or rest. A day gone by
   with anything logged is done, whether or not every set was, the same way the week's count sees it */
function dayDot(d){ const t=todayISO(), L=planOf(d).L, st=dayStatus(d); if(st==='done'||(d<t&&hasWork(d))) return 'done'; if(d===t) return L? 'now': hasWork(d)? 'done': 'rest'; if(!L||(d<t&&d<S.since)) return 'rest'; return d<t? 'moved': 'plan'; }
const DOTN={done:'done',now:'today',moved:'moved to other days',plan:'planned',rest:'rest'};
const dotI=d=>{ const k=dayDot(d); return k==='rest'? '': `<i class="sdot s-${k}" aria-hidden="true"></i>`; };
/* verdicts */
const isFocus=m=>(S.body.focus||[]).some(f=>FOCUS[f].includes(m));
/* weekly targets fit the schedule. The target for a muscle is what an evenly spread plan for your days, minutes, split
   and gear can give it. Research finds growth keeps rising with weekly sets up to about 10 to 20 (Schoenfeld, Ogborn
   and Krieger 2017), so a longer week earns a bigger target; a short week has a smaller one, and every set still counts. */
let TGT=null, TGTK='', TGTO=null;
function targetsFor(P,focus){ const v=weekVol(P), F=(focus||[]).flatMap(f=>FOCUS[f]||[]), a=MAIN.filter(m=>!F.includes(m)).map(m=>v[m]||0).filter(x=>x>=.75).sort((x,y)=>x-y);
  const mid= a.length? (a[Math.floor((a.length-1)/2)]+a[Math.ceil((a.length-1)/2)])/2: 0, o={_mid:mid};
  for(const m of MAIN) o[m]=Math.max(2,Math.min(F.includes(m)?20:16,Math.round(mid*(F.includes(m)?1.3:1)*2)/2));
  o._top=Math.max(...MAIN.map(m=>o[m])); return o; }
function targets(){ if(TGTO) return TGTO; if(AUTO()) return autoTargets(wkStart(todayISO())); const p=S.prof, g=S.gear.sets[S.gear.def]||{}, f=S.body.focus||[];
  const k=[p.days,p.mins,p.split,p.exp,(p.limits||[]).join(','),f.join(','),S.gear.def,JSON.stringify(g.db||[]),JSON.stringify(g.one||[]),JSON.stringify(g.has||{}),JSON.stringify(g.gearConfig||{}),p.sleep,p.eat,p.move,p.cardio,p.stretch,p.age,p.sex,S.body.lb,S.body.hIn,S.body.bf,S.body.bfm,JSON.stringify(S.body.tune||{})].join('|');
  if(k!==TGTK){ TGTK=k; try{ TGT=targetsFor(buildPlan(p,g,f,{style:p.split==='custom'?'auto':(p.split||'auto')}),f); }catch(e){ console.error(e); TGT=null; } }
  if(!TGT){ const o={_mid:8,_top:8}; for(const m of MAIN) o[m]=8; return o; } return TGT; }
const tgt=m=>targets()[m]||8;
/* minutes per workout: a slider from 10 minutes to 2 hours. Past about 90 minutes the extra sets mostly add fatigue,
   so 2 hours is the most Spotter plans for one session. */
const MINS={min:10,max:120,step:5};
const minsPct=v=>(v-MINS.min)/(MINS.max-MINS.min)*100;
function minsHint(m){ return m<=15? 'Quick: the key lifts only': m<=30? 'Short and steady': m<=50? 'A full session': m<=75? 'Long: room for extra work': m<=95? 'Very long: rest well between sets': 'The most that helps. Past this, extra sets mostly just tire you out'; }
function minsSlider(key,val,attrs){ val=Math.max(MINS.min,Math.min(MINS.max,Math.round((+val||30)/5)*5));
  return `<div class="tsl"><div class="tsh"><b><output>${val}</output><span>min</span></b><small>${minsHint(val)}</small></div>
    <input type="range" min="${MINS.min}" max="${MINS.max}" step="${MINS.step}" value="${val}" data-range="${key}"${attrs||''} style="--p:${minsPct(val)}%" aria-label="Minutes per workout">
    <div class="tst" aria-hidden="true">${[10,30,60,90,120].map(x=>`<span style="left:${minsPct(x)}%">${x<60?x:x===60?'1 h':x===90?'1.5 h':'2 h'}</span>`).join('')}</div></div>`; }
// where "above target" starts: half again the target, at least 4 sets over it
const topT=m=>Math.min(26,Math.max(tgt(m)*1.5,tgt(m)+4));
// on target: within 15% of the target, or half a set (on a short week a half set is the smallest step there is)
function tierOf(m,x){ const t=tgt(m); return x<.75?'none': x>26?'too': x>topT(m)?'above': x>=Math.min(t*.85,t-.5)?'on': x>=t*.6?'close':'light'; }
const TIERN={none:'Not trained',light:'Light',close:'Close',on:'On target',above:'Above target',too:'Too much'};
// muscles clearly short of their target, or with nothing at all
function lagging(v){ return activeMain().filter(m=>{ const x=v[m]||0, t=tgt(m); return x<.75||(x<t*.6&&t-x>=1.5); }).sort((a,b)=>(v[a]||0)/tgt(a)-(v[b]||0)/tgt(b)); }
// muscles getting far more than their target (not counting priorities), or more than anyone recovers from
// far above target: past 20 sets a week (or twice the target on a long week). Compound lifts hit glutes and back hard, so
// a muscle somewhat over its target is normal and not worth a note
function heavyM(v){ return activeMain().filter(m=>{ const x=v[m]||0, t=tgt(m); return x>26||(!isFocus(m)&&x>Math.max(t*2,20)); }); }

/* ---------- audio, vibration, wake lock, toast ---------- */
let actx=null, aout=null, anz=null, wl=null;
/* ---------- sound: a small kit made on the spot, no files to load ----------
   Struck notes (a soft mallet on wood, or a small bell) and short breaths of air, pitched where a phone speaker is
   loudest, and set as loud as they can go without clipping. Each moment has its own sound:
   tick (the last three seconds), go, set (a set logged), soon (rest ends in five), switch (change sides),
   done (a timed set, or every set, finished), cele (a key move finished), finish (the workout logged), start (the workout opens),
   next (another move). */
function unlockAudio(){ try{ if(!actx){ const A=window.AudioContext||window.webkitAudioContext; if(!A) return; actx=new A();
    // a safety on the way out: untouched below 0.85, rounded off above it, so two sounds at once can't crackle
    const sh=actx.createWaveShaper(), N=2048, cv=new Float32Array(N); for(let i=0;i<N;i++){ const x=i/(N-1)*2-1, a=Math.abs(x); cv[i]=Math.sign(x)*(a<=.85? a: .85+.15*Math.tanh((a-.85)/.15)); }
    sh.curve=cv; aout=actx.createGain(); aout.gain.value=1; aout.connect(sh); sh.connect(actx.destination); }
  if(actx.state==='suspended') actx.resume(); }catch(e){} }
// one struck note: each partial [ratio, level, length] fades on its own, so it rings like wood or a bell, not a test tone
function hit(t,f,v,dur,parts,bend){ for(const [m,a,k] of parts){ const o=actx.createOscillator(), g=actx.createGain(), e=t+dur*k;
  o.type='sine'; o.frequency.setValueAtTime(f*m,t); if(bend) o.frequency.exponentialRampToValueAtTime(f*m*bend,t+Math.min(.08,dur*k));
  g.gain.setValueAtTime(.0001,t); g.gain.exponentialRampToValueAtTime(v*a,t+.004); g.gain.exponentialRampToValueAtTime(.0001,e);
  o.connect(g).connect(aout); o.start(t); o.stop(e+.02); } }
// a short breath of air: filtered noise, for the click in a tick and the whoosh of a change
function air(t,dur,v,f0,f1,q){ if(!anz){ const n=actx.sampleRate, b=actx.createBuffer(1,n,n), c=b.getChannelData(0); for(let i=0;i<n;i++) c[i]=Math.random()*2-1; anz=b; }
  const s=actx.createBufferSource(), f=actx.createBiquadFilter(), g=actx.createGain(); s.buffer=anz; f.type='bandpass'; f.Q.value=q||1.2;
  f.frequency.setValueAtTime(f0,t); if(f1) f.frequency.exponentialRampToValueAtTime(f1,t+dur);
  g.gain.setValueAtTime(.0001,t); g.gain.exponentialRampToValueAtTime(v,t+Math.max(.004,dur*.3)); g.gain.exponentialRampToValueAtTime(.0001,t+dur);
  s.connect(f).connect(g).connect(aout); s.start(t); s.stop(t+dur+.02); }
const WOOD=[[1,1,1],[2.76,.32,.35],[5.4,.12,.18]], BELL=[[1,1,1],[2,.42,.7],[3,.24,.5],[4.16,.12,.32]], MAR=[[1,1,1],[3.93,.28,.3],[9.2,.06,.12]];
const SFX={
  tick:(t,n)=>{ hit(t,n===1?1320:1175,.68,.14,WOOD,.92); air(t,.035,.26,3200,0,2); },
  go:t=>{ hit(t,784,.48,.6,BELL); hit(t+.09,1175,.52,.9,BELL); air(t,.3,.08,700,2600); },
  set:t=>{ hit(t,1047,.56,.42,MAR); hit(t+.1,784,.54,.6,MAR); },
  soon:t=>{ air(t,.9,.18,500,2200,.9); hit(t+.3,1568,.3,.9,BELL); },
  switch:t=>{ air(t,.26,.15,2600,800); hit(t,1319,.56,.3,MAR); hit(t+.09,988,.56,.45,MAR); },
  done:t=>{ [1047,1319,1568].forEach((f,i)=>hit(t+i*.09,f,.43,.7+i*.12,BELL)); },
  finish:t=>{ [523,659,784,1047,1319].forEach((f,i)=>hit(t+i*.11,f,.42,i===4?1.6:.8,BELL)); air(t,.6,.06,900,3000); },
  start:t=>{ air(t,.45,.12,600,2400); hit(t+.08,784,.45,.5,MAR); hit(t+.2,1175,.48,.75,BELL); },
  // a key move finished: a quick climb as the green rises, then a bright ring as the set tile fills (about 0.9s in)
  cele:t=>{ [784,988,1175].forEach((f,i)=>hit(t+i*.1,f,.4,.5,MAR)); air(t+.1,.7,.1,600,2800); hit(t+.86,1568,.4,1.1,BELL); hit(t+.86,2093,.24,1.3,BELL); },
  next:t=>{ air(t,.22,.14,900,2200,1.4); hit(t+.05,1568,.32,.25,MAR); } };
function sfx(k,n){ if(!S.sound||!SFX[k]) return; unlockAudio(); if(!actx||!aout) return; try{ SFX[k](actx.currentTime+.01,n); }catch(e){} }
function buzz(p){ try{ navigator.vibrate&&navigator.vibrate(p); }catch(e){} }
async function wake(){ try{ if(!wl&&navigator.wakeLock){ wl=await navigator.wakeLock.request('screen'); wl.addEventListener('release',()=>{wl=null;}); } }catch(e){} }
/* A short note after something changes. It stays small and out of the way: plain notes go after about 2.5 seconds,
   ones with Undo after about 4.5, and any tap elsewhere or a scroll clears it at once. label: a button that says something other than Undo */
function toast(msg,undo,more,label){ if(EDIT) return; const el=$('#toast');   // an open edit sheet shows its own result and undo
  el.innerHTML=`<div class="tmsg" data-act="toast-x"><span>${esc(msg)}</span>${more?`<small>${esc(more)}</small>`:''}</div>${undo?`<button class="btn sm" data-act="undo-toast">${label||'Undo'}</button>`:''}`;
  el.classList.toggle('two',!!more); el.hidden=false; toast.undo=undo||null; toast.at=performance.now(); clearTimeout(toast.t);
  toast.t=setTimeout(hideToast,label? 8000: (undo?4500:2600)+(more?1500:0)); }
function hideToast(){ const el=$('#toast'); clearTimeout(toast.t); toast.undo=null; if(!el||el.hidden) return; el.hidden=true; }
function snapshot(){ const b=clone({dayx:S.dayx,gearTmp:S.gearTmp||null,mode:S.mode,loadouts:S.loadouts,weeks:S.weeks,wmain:S.wmain,rot:S.rot,weekSet:S.weekSet,weekGear:S.weekGear,overrides:S.overrides,subs:S.subs,mods:S.mods,extra:S.extra,order:S.order,missed:S.missed,fold:S.fold,light:S.light,gearDay:S.gearDay,gear:S.gear,progress:S.progress,prof:S.prof,body:S.body,pref:S.pref,wfb:S.wfb,gen:S.gen,bonus:S.bonus,sore:S.sore,acts:S.acts,weighIns:S.weighIns,food:S.food,appFocus:S.appFocus,musclePriority:S.musclePriority,priorityPlan:S.priorityPlan,autoKeep:S.autoKeep,loadoutInputModes:S.loadoutInputModes,gearSnooze:S.gearSnooze,pendingNewGear:S.pendingNewGear,appearance:S.appearance}); return ()=>{ Object.assign(S,b); S.week=S.weeks[S.wmain].days; BUILD=calcBuild(S.body,false); persist(); render(); }; }
