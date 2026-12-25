/* ---------- bands, by style and size ----------
   What a place's bands are (loadout.gearConfig.bands, data_equip.js), lightest first, and what each one is called. Saved ids look
   like 'loop:m' (a long loop), 'tube:20' or 'tube:30+20' (handles, one or two clipped on) and 'mini:m' (a glute loop). */
// a small weight as it is: "0.25 lb", "2.5 lb", "20 lb"
const wS=lb=>{ const v=S.unit==='kg'? lb*KG: +lb; return `${+v.toFixed(v<3? 2: 1)} ${unit()}`; };
const rangeTxt=(a,b)=> S.unit==='kg'? `${Math.round(a*KG)}–${Math.round(b*KG)} kg`: `${a}–${b} lb`;

/* ----- bands ----- */
const BAND_LB={band_pull_apart:12,band_shoulder_dislocates:9,band_external_rotation:9,rot_band_archer:18,band_face_pull:22,band_curl:25,band_press:25,band_triceps_pushdown:28,band_pallof_press:22,band_woodchopper:22,rot_band_chop:18,rot_band_lift:18,rot_band_punch:22,
  band_row:45,band_lat_pulldown:50,band_chest_press:45,band_good_morning:60,band_glute_bridge:45,band_lateral_walk:22,band_standing_ham_curl:14,band_assisted_pull_up:75,assisted_nordic_curl:60};
// the band takes weight off you here, so getting stronger means a lighter one
const BAND_HELP=new Set(['band_assisted_pull_up','assisted_nordic_curl']);
// small shoulder muscles: only with a light band (one that starts at 15 lb or less)
const BAND_SOFT=new Set(['band_external_rotation','band_shoulder_dislocates','band_pull_apart']);
const LOOP_FIRST=new Set(['band_pull_apart','rot_band_archer','band_shoulder_dislocates']);
const bandKind=k=>{ const q=((NEED[k]||{}).need||[]).flat().find(x=>x.startsWith('bands:')); return q? q.slice(6): ''; };
function bandList(g,sty){ const c=cfgOf(g,'bands'); if(!c) return []; let L=[];
  if(sty==='loop') L=[...LOOPS.filter(x=>(c.loop||[]).includes(x[0])).map(x=>({id:'loop:'+x[0],lo:x[2],hi:x[3]})),...(c.loopC||[]).map(x=>({id:'loop:'+x.i,lo:x.a,hi:x.b}))].map(b=>Object.assign(b,{mid:(b.lo+b.hi)/2}));
  // handles clip together, so past the heaviest single band come two at once
  if(sty==='tube'){ const T=(c.tube||[]).slice().sort((a,b)=>a-b), t=T[T.length-1]; L=T.map(w=>({id:'tube:'+w,lo:w,hi:w,mid:w})).concat(T.slice(0,-1).map(w=>({id:`tube:${t}+${w}`,lo:t+w,hi:t+w,mid:t+w}))); }
  if(sty==='mini') L=MINIS.filter(x=>(c.mini||[]).includes(x[0])).map(x=>({id:'mini:'+x[0],lo:0,hi:0,mid:x[2]}));
  return L.sort((a,b)=>a.mid-b.mid); }
// every band this exercise can use here, lightest first: one style (the one you used last, when it's known), then anything heavier in the other
const bandSty=id=>String(id||'').split(':')[0];
function bandsFor(k,g,sty){ const kd=bandKind(k), c=cfgOf(g,'bands'); if(!kd||!c||!hasEq(g,'bands')) return []; let st=BAND_FOR[kd]||[]; if(st[0]==='loop'&&st.length>1&&!LOOP_FIRST.has(k)) st=['tube','loop']; if(sty&&st.includes(sty)) st=[sty].concat(st.filter(s=>s!==sty));
  const fixed=kd==='hi'||kd==='mid', ok=s=> s==='tube'? !(fixed||kd==='press')||bandAnchor(g,c,kd==='hi',0): s==='loop'? !fixed||bandAnchor(g,c,kd==='hi',1): true;
  const L=st.filter(ok).map(s=>bandList(g,s)).filter(a=>a.length); if(!L.length) return []; if(sty==='all') return L.flat().sort((a,b)=>a.mid-b.mid); const a=L[0].slice(); for(const b of L[1]||[]) if(b.mid>a[a.length-1].mid*1.1) a.push(b); return a; }
for(const k of BAND_SOFT) if(NEED[k]) NEED[k].soft=1;   // avail (core.js) asks softOk about these
const softOk=(k,g)=>{ const L=bandsFor(k,g); return !L.length||L[0].lo<=15; };
function bandOf(id){ const [s,v]=String(id||'').split(':'); if(!v) return null;
  if(s==='loop'){ const x=LOOPS.find(q=>q[0]===v); if(x) return {s,n:x[4],full:`${x[4]} loop band`,r:rangeTxt(x[2],x[3]),mid:(x[2]+x[3])/2}; for(const g of Object.values(S.gear.sets)) for(const c of (cfgOf(g,'bands')||{}).loopC||[]) if(c.i===v) return {s,n:c.n,full:`${c.n} loop band`,r:rangeTxt(c.a,c.b),mid:(c.a+c.b)/2}; return {s,n:'Loop',full:'Loop band',r:'',mid:0}; }
  if(s==='tube'){ const w=v.split('+').map(Number); return {s,n:w.map(x=>+(S.unit==='kg'? x*KG: x).toFixed(1)).join(' + '),full:`${w.map(x=>+(S.unit==='kg'? x*KG: x).toFixed(1)).join(' + ')} ${unit()} tube ${w.length>1?'bands':'band'}`,r:unit(),mid:w.reduce((a,b)=>a+b,0)}; }
  const m=MINIS.find(q=>q[0]===v); return m? {s,n:m[1],full:`${m[1]} mini loop`,r:'',mid:m[2]}: null; }
// "Black loop band · 25–65 lb", "20 lb tube band", "Medium mini loop"
const bandTxt=id=>{ const b=bandOf(id); return b? b.full+(b.s==='loop'&&b.r? ` · ${b.r}`: ''): 'Band'; };
// the same as HTML, for a line that can wrap: a range stays in one piece ("25–65 lb", never "25–" and then "65 lb")
const rangeHtml=t=>esc(t).replace(/(\d[\d.]*–\d[\d.]* (?:lb|kg))/g,'<span class="nw">$1</span>');
const bandShort=id=>{ const b=bandOf(id); return b? b.full.toLowerCase().replace(/^(\w)/,z=>z.toUpperCase()): 'band'; };
