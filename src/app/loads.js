/* ---------- bands, and weight added to your own ----------
   Everything here follows what a place really has (loadout.gearConfig, data_equip.js), and is saved on an item and on each logged set:
     bd      which band: 'loop:m' (a long loop), 'tube:20' or 'tube:30+20' (handles, one or two clipped on), 'mini:m' (a glute loop)
     ad, aw  what's added and how heavy: a vest, a dip belt, ankle weights or a plate on a bodyweight exercise, a weighted rope,
             the slam ball, medicine ball or sandbag a conditioning move uses, or a vest on a walk
   BANDS  Each exercise knows how much pull it wants (BAND_LB) and starts on the owned band closest to it. Every set at the top of
     the range moves it to the next band you own; falling short moves it back one. A band that helps you up works the other way round.
   ADDED LOAD  A bodyweight exercise climbs in reps first. Once every set reaches its ceiling and you own something that fits it, weight
     goes on instead of more reps: the lightest that brings the reps back into range, then up a step at a time. Never for teens,
     gentle senior plans, pregnancy, the weeks after a birth, or a joint it would load (addOk). Your own pick for an exercise at a
     place (S.loadoutInputModes: just your body, or a vest) comes before all of that.
   A place with nothing said about its bands or weights works the way it always did: "Band", with more reps. */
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
// a band set as one number, the band and the reps together, so the next band up counts as progress. A band that helps you: the less it helps, the more you did
const bandE=x=>{ const b=bandOf(x.bd), m=b&&b.mid||10; return (BAND_HELP.has(x.e)? Math.max(20,(S.body.lb||170)-m): m)*(1+xReps(x)/30); };
const strF=()=>{ const p=S.prof; return (p.exp==='new'?.75:p.exp==='back'?.85:1)*(sexOf(p)==='f'?.65:sexOf(p)==='x'?.8:1)*((p.age||0)>=55?.85:1); };
function bandRx(k,role,d,g,ctx){ const H=lastExp(k,d), was=H? H.sets.map(x=>x.bd).filter(Boolean).pop(): ''; let L=bandsFor(k,g,bandSty(was)); if(!L.length) return null; const help=BAND_HELP.has(k); if(help) L=L.slice().reverse();
  const [lo,hi0]=repRange(role,k,ctx.phase), hi=help? 10: Math.max(15,hi0), low=help? 5: lo, teen=teenOn(), ex=EX[k], lowE=ctx.energy==='lo'||stageHold(d);
  const near=t=>{ let b=0, q=99; L.forEach((x,i)=>{ const v=Math.abs(Math.log(x.mid/t)); if(v<q-.001){ q=v; b=i; } }); return b; }, T=(BAND_LB[k]||25)*(help? 1: strF());
  const out=(i,r,pg)=>({bd:L[i].id,reps:Math.max(3,Math.round(r)),pg}), rest=(i,r)=> ctx.deload? out(Math.max(0,i-(help?0:1)),low,['down','lighter week']): null;
  if(!H) return rest(near(T),low)||out(near(T),Math.min(hi,Math.max(low,ex.def.reps||low)),['new','new']);
  const rs=H.sets.map(xReps), av=avgOf(rs), mn=Math.min(...rs), pr=Math.max(...H.sets.map(x=>x.pr||0))||Math.round(av), M=was&&bandOf(was), i0= was? L.findIndex(x=>x.id===was): -1;
  // logged before its band was known: start again from the band that fits. One you no longer have: the closest you do
  if(i0<0){ const i= M&&M.mid? near(M.mid): near(T); return rest(i,low)||out(i,M? Math.min(hi,Math.max(low,Math.round(av))): Math.min(hi,Math.max(low,Math.min(Math.round(av),ex.def.reps||hi))),['new','new']); }
  const D=rest(i0); if(D) return D; const fell=mn<=pr-2||H.miss>0;
  if(fell) return mn<low&&i0>0? out(i0-1,low,['down',help? 'more help': `lighter band`]): out(i0,Math.max(low,Math.min(pr,mn)),['hold','same band']);
  const H2=(exHist()[k]||[]).filter(h=>h.d<d)[1], twice=!teen||(H2&&!H2.miss&&Math.min(...H2.sets.map(xReps))>=hi);
  if(mn>=hi&&!lowE&&H.f!=='h'&&twice&&i0<L.length-1) return out(i0+1,help? low+1: Math.max(low,Math.min(hi,30*(L[i0].mid*(1+av/30)/L[i0+1].mid-1))),['up',help? 'less help': 'next band up']);
  const r= H.f==='h'||lowE? Math.round(av): Math.min(help? 12: teen? 15: 30,Math.round(av)+(H.f==='e'&&!teen? 2: 1)); return out(i0,r,r>Math.round(av)? ['more',`+${r-Math.round(av)} ${r-Math.round(av)===1?'rep':'reps'}`]: ['hold','same as last time']); }

/* ----- weight added to a bodyweight exercise ----- */
// what each one can take, the best fit first
const ADDS={}; for(const [a,ks] of [['belt',['pull_up','chin_up','chest_to_bar_pull_up','parallel_bar_dip','ring_dip']],
  ['vest',['push_up','diamond_push_up','deficit_push_up','decline_push_up','archer_push_up','pull_up','chin_up','chest_to_bar_pull_up','parallel_bar_dip','ring_dip','mid_inverted_row','inverted_row','feet_elevated_inverted_row','split_squat','bulgarian_split_squat','reverse_lunge','lateral_lunge','single_leg_rdl','step_up','cossack_squat','shrimp_squat','box_pistol_squat','pistol_squat','heel_elev_squat','standing_calf_raise','single_leg_calf_raise']],
  ['ankle',['hanging_leg_raise','hanging_knee_raise','captains_chair_raise','lying_leg_raise','pil_side_lying_leg','bal_arabesque_lift','bird_dog','dead_bug']],
  ['plate',['crunch','glute_bridge']]]) for(const k of ks) (ADDS[k]=ADDS[k]||[]).push(a);
const ADD_KEY={vest:'vest',belt:'dip_belt',ankle:'ankle_wt',plate:'plates',rope:'rope',slam:'slam_ball',med:'med_ball',sand:'sandbag'};
// a walk or quick feet can be done in a vest; only a steady, low one is ever given it without you asking
const VEST_CARDIO=['brisk_walk','incline_treadmill_walk','high_knees','ath_lateral_shuffle'], VEST_AUTO=new Set(['brisk_walk','incline_treadmill_walk']);
const addKinds=k=>ADDS[k]||(VEST_CARDIO.includes(k)? ['vest']: k==='jump_rope'? ['rope']: []);
// how much of you each one lifts, so a rep with 20 lb on can be compared with one without. For ankle weights: what the leg itself pulls
const BWF={weighted_pull_up:1,weighted_chest_dip:.95,push_up:.64,diamond_push_up:.64,deficit_push_up:.66,decline_push_up:.7,archer_push_up:.75,pull_up:1,chin_up:1,chest_to_bar_pull_up:1,parallel_bar_dip:.95,ring_dip:.95,mid_inverted_row:.45,inverted_row:.55,feet_elevated_inverted_row:.65,split_squat:.8,bulgarian_split_squat:.85,reverse_lunge:.8,lateral_lunge:.8,single_leg_rdl:.7,step_up:.85,
  cossack_squat:.85,shrimp_squat:.9,box_pistol_squat:.9,pistol_squat:.9,heel_elev_squat:.85,standing_calf_raise:1,single_leg_calf_raise:1,crunch:.3,glute_bridge:.5,hanging_leg_raise:.145,hanging_knee_raise:.1,captains_chair_raise:.12,lying_leg_raise:.145,pil_side_lying_leg:.07,bal_arabesque_lift:.07,bird_dog:.07,dead_bug:.07};
const addB=k=>Math.max(5,(S.body.lb||170)*(BWF[k]||.8)), addT=(k,ad,w)=> ad==='ankle'&&!EX[k].uni? 2*w: +w||0;
// what a set really lifts: the weight, plus you when it hangs from your belt
const effW=(k,w)=> BELTED.has(k)? addB(k)+w: w;
// a loaded set as the reps it would have been with just you (Epley), so progress and bests stay on one scale
const eqReps=x=>{ const r=xReps(x); if(!x.ad||!(x.aw>0)||!BWF[x.e]) return r; const B=addB(x.e); return Math.round(30*((B+addT(x.e,x.ad,x.aw))*(1+r/30)/B-1)*10)/10; };
function addOk(ad,d){ const p=S.prof, L=p.limits||[], T=lifeStage(d); if(teenOn()||(seniorOn()&&!seniorCapable())||(T&&(T.s==='preg'||(T.s==='post'&&!T.rti)))) return false;
  return !((ad==='vest'||ad==='belt'||ad==='plate')&&L.includes('back'))&&!(ad==='ankle'&&L.includes('knee')); }
// what you could add here, with every weight it comes in
function addOpts(k,g,d){ return addKinds(k).filter(a=>a!=='rope'&&hasEq(g,ADD_KEY[a])&&addOk(a,d||todayISO())).map(a=>({ad:a,w:a==='belt'? fives(addLoads(ADD_KEY[a],g)): addLoads(ADD_KEY[a],g)})).filter(x=>x.w.length); }
// a belt goes up by 5 lb (2.5 kg) or more at a time, whatever small plates there are to hang from it
const fives=L=>{ const st=S.unit==='kg'? 5.4: 4.9; let p=0; const o=L.filter(w=>{ if(w-p<st) return false; p=w; return true; }); return o.length? o: L; };
const addMode=(k,g)=>{ const v=g&&g.id&&((S.loadoutInputModes||{})[g.id]||{})[k]; return v&&(v==='bw'||addKinds(k).includes(v))? v: 'auto'; };
// "+20 lb vest", "Dip belt +10 lb", "+5 lb ankle weights", "1 lb rope" (a plate you carry isn't on top of anything)
const adTxt=(ad,w,k)=>({vest:`+${wS(w)} vest`,belt:`Dip belt +${wS(w)}`,ankle:`+${wS(w)} ankle weights`,plate:`${(EX[k]||{}).warm?'':'+'}${wS(w)} plate`,rope:`${wS(w)} rope`,slam:`${wS(w)} slam ball`,med:`${wS(w)} medicine ball`,sand:`${wS(w)} sandbag`})[ad]||'';
const AD_N={vest:'Vest',belt:'Dip belt',ankle:'Ankle weights',plate:'Plate',rope:'Rope',slam:'Slam ball',med:'Ball',sand:'Sandbag'}, AD_T={ankle:'Ankles',med:'Ball'};
const BW_TOP={hanging_leg_raise:15,captains_chair_raise:15,hanging_knee_raise:20,lying_leg_raise:20,pull_up:10,chin_up:10,chest_to_bar_pull_up:8,ring_dip:10};
// it can take weight here, and you haven't said you'd rather not: when the reps run out, weight is what comes next, not another exercise
const canAdd=(k,g,d)=> addMode(k,g)!=='bw'&&addOpts(k,g,d).length>0;
const bwTop=(k,hi)=> BW_TOP[k]||Math.max(12,hi,((EX[k]||{}).unlock||{}).reps||0);
/* the next session of a bodyweight exercise that can take weight: null means it carries on with just you (presc, auto.js) */
function addRx(k,role,d,g,ctx){ const O=addOpts(k,g,d), m=addMode(k,g), H=lastExp(k,d); if(!O.length||m==='bw'||!H||EX[k].type!=='reps') return null; const o= m==='auto'? O[0]: O.find(x=>x.ad===m); if(!o) return null;
  const [lo0,hi0]=repRange(role,k,ctx.phase), hi=Math.min(Math.max(hi0,lo0+2),bwTop(k,hi0)), lo=Math.min(lo0,hi-3), wOf=x=> x.ad&&x.aw>0? x.aw: 0, w0=Math.max(0,...H.sets.map(wOf)), top=H.sets.filter(x=>Math.abs(wOf(x)-w0)<.01), rs=top.map(xReps), av=avgOf(rs), ra=Math.round(av), mn=Math.min(...rs), pr=Math.max(...top.map(x=>x.pr||0))||ra;
  const B=addB(k), T=w=>B+addT(k,o.ad,w), at=(a,b)=>30*(T(a)*(1+av/30)/T(b)-1), lowE=ctx.energy==='lo', fit=r=>Math.max(5,lo-2,Math.min(hi,Math.round(r))), out=(w,r,pg)=>({ad:w>0? o.ad: '',aw:w,reps:Math.max(3,Math.round(r)),pg});
  if(ctx.deload) return w0? out(0,Math.min(bwTop(k,hi),lo),['down','lighter week']): null;
  if(!w0){ if(H.miss||H.f==='h'||lowE||(m==='auto'&&mn<bwTop(k,hi))) return null;
    // the lightest that brings the reps back into range. If even that would leave under five good reps, reps keep climbing first
    const w1=o.w.find(w=>at(0,w)<=hi+.5)||o.w[o.w.length-1]; return at(0,w1)>=5||m!=='auto'? out(w1,fit(at(0,w1)),['up',adTxt(o.ad,w1)]): null; }
  const have=o.w.some(w=>Math.abs(w-w0)<.01)? w0: snapW(w0,o.w), nx=o.w.find(w=>w>have+.01), dn=o.w.filter(w=>w<have-.01).pop()||0, same=Math.abs(have-w0)<.01;
  if(mn<=pr-2||H.miss>0) return mn<lo? out(dn,dn? fit(at(have,dn)): Math.min(bwTop(k,hi),at(have,0)),['down',dn? `−${wS(have-dn)}`: 'just your body']): out(have,Math.max(lo,Math.min(pr,mn)),['hold','same weight']);
  if(same&&!lowE&&H.f!=='h'&&(mn>=hi||(H.f==='e'&&mn>=lo+1))){ const r1=nx? at(have,nx): 0; if(nx&&(r1>=lo-1||(av>=hi+5&&r1>=5))) return out(nx,fit(r1),['up',`+${wS(nx-have)}`]); return out(have,Math.min(25,ra+1),['more',nx? '+1 rep': '+1 rep, heaviest you have']); }
  const r= H.f==='h'||lowE? ra: Math.min(hi,ra+1); return out(have,r,r>ra? ['more','+1 rep']: ['hold','same as last time']); }

/* ----- conditioning: which rope, ball or bag, and a vest for a walk ----- */
// (every session of a warm-up or cardio exercise that can take weight, newest first, worked out once until something is logged)
let CDH=null, CDHK='';
const cardH=()=>{ const key=(S.updatedAt||0)+'|'+GENV; if(CDH&&CDHK===key) return CDH; CDH={}; CDHK=key;
  for(const x of Object.keys(S.progress).sort().reverse()){ const p=S.progress[x]; for(const id in p.l||{}) for(const z of p.l[id]) if(z&&didSet(z)&&(EX[z.e]||{}).warm&&addKinds(z.e).length){ const L=CDH[z.e]=CDH[z.e]||[]; if(!L.length||L[L.length-1].d!==x) L.push({d:x,ad:z.ad||'',aw:+z.aw||0,f:(p.f||{})[z.e]||''}); } } return CDH; };
const lastAd=(k,d,ad)=>(cardH()[k]||[]).filter(h=>h.d<d).slice(0,8).map(h=>({d:h.d,w:h.ad===ad? h.aw: 0,f:h.f}));
// the next weight after three sessions with this one, none of them marked hard
const climb=(h,ws)=>{ const w=h.length&&h[0].w>0? h[0].w: 0; if(!w) return ws[0]; const i=ws.findIndex(x=>Math.abs(x-w)<.01), n=h.findIndex(x=>x.w!==w||x.f==='h'), run=n<0? h.length: n; return i<0? snapW(w,ws): run>=3&&ws[i+1]? ws[i+1]: ws[i]; };
function implFor(k,g,d){ const m=addMode(k,g), W=q=>(cfgOf(g,q)||{}).w||[];
  if(k==='jump_rope'){ const ws=W('rope'), c=cfgOf(g,'rope')||{}, h=lastAd(k,d,'rope'); if(!hasEq(g,'rope')||!ws.length||m==='bw') return null; if(m==='auto'&&S.prof.exp==='new'&&(c.k||[]).length&&h.length<3) return null; return {ad:'rope',aw:climb(h.filter((x,i)=>x.w>0||!i),ws)}; }
  if(k==='med_ball_rot_slam'||k==='med_ball_oh_slam'||k==='bear_hug_carry'){ const L= k==='bear_hug_carry'? [['sand','sandbag',(S.body.lb||170)*.32],['plate','plates',(S.body.lb||170)*.26]]: [['slam','slam_ball',22],['med','med_ball',16]];
    for(const [ad,q,t] of L) if(hasEq(g,q)&&W(q).length){ const ws=W(q), T=t*strF(), ok=ws.filter(w=>w<=T*1.2); return {ad,aw:ok.length? ok[ok.length-1]: ws[0]}; } return null; }
  if(VEST_CARDIO.includes(k)){ const O=addOpts(k,g,d).find(x=>x.ad==='vest'); if(!O||m==='bw') return null; const BW=S.body.lb||170, h=lastAd(k,d,'vest');
    if(m==='vest') return {ad:'vest',aw:h.length&&h[0].w>0? snapW(h[0].w,O.w): O.w.filter(w=>w<=BW*.08).pop()||O.w[0]};
    // on its own only after three walks without it, never over a tenth of your weight, and not when cardio should stay easy
    if(!VEST_AUTO.has(k)||RX().cardio.low||S.prof.exp==='new'||(S.prof.limits||[]).some(l=>l==='knee'||l==='back')||h.length<3) return null; const ws=O.w.filter(w=>w<=BW*.1); return ws.length? {ad:'vest',aw:h.some(x=>x.w>0)? climb(h,ws): ws[0]}: null; }
  return null; }

/* ----- putting it on a day's exercises (itemsFor, core.js) ----- */
const loadCtx=d=>{ const W=waveOf(wkStart(d)); return {phase:W.blk%2,deload:W.deload,energy:(S.dayx[d]||{}).energy||''}; };
/* the band or added weight on one of a day's exercises. The plan's own (x.pg) come with theirs from presc. Ones you swapped in or added
   to a plan are worked out here the same way. In workouts you build yourself, your sets and reps stand: they carry on with whatever
   you used last, and the coach's note says when to go up. What you changed today (md) comes first */
function stampLoad(x,g,d,md){ const ex=exOf(x), k=x.ex; md=md||{}; const mine=!AUTO()&&!x.pg, set=q=>{ if(q&&q.ad&&q.aw>0){ x.ad=q.ad; x.aw=q.aw; } else { delete x.ad; delete x.aw; } };
  if(bandKind(k)){ const L=bandsFor(k,g,'all'); if(!L.length) delete x.bd; else if(md.bd&&L.some(b=>b.id===md.bd)) x.bd=md.bd;
    else if(!L.some(b=>b.id===x.bd)){ const q=bandRx(k,x.role||'comp',d,g,loadCtx(d)), H=mine&&lastExp(k,d), was=H&&H.sets.map(z=>z.bd).filter(Boolean).pop(); x.bd= was&&L.some(b=>b.id===was)? was: q.bd; if(!mine&&!md.reps&&!x.pg&&ex.type==='reps'&&!ex.warm) x.reps=q.reps; } } else delete x.bd;
  if(ex.warm){ set(md.ad==='bw'? null: md.ad&&addKinds(k).includes(md.ad)&&md.aw>0? {ad:md.ad,aw:md.aw}: implFor(k,g,d)); return x; }
  if(onBelt(k,g)&&+x.wt>0){ x.ad='belt'; x.aw=+x.wt; return x; }
  const O= x.wt==='bw'? addOpts(k,g,d): [], pick=(ad,w)=>{ const o=O.find(q=>q.ad===ad); return o? {ad,aw:o.w.some(v=>Math.abs(v-w)<.01)? w: snapW(w,o.w)}: null; }, a0= x.ad&&x.aw>0? addT(k,x.ad,x.aw): 0;
  let q=null, done=false; if(md.ad) q= md.ad==='bw'? null: pick(md.ad,md.aw||(O.find(o=>o.ad===md.ad)||{w:[0]}).w[0]);
  else if(x.ad) q=pick(x.ad,x.aw);
  else if(O.length&&!x.pg&&ex.type==='reps'){
    if(mine){ const m=addMode(k,g), H=lastExp(k,d), z=H&&H.sets.find(y=>y.ad&&y.aw>0); if(m!=='bw'&&(z||m!=='auto')) q=pick(m!=='auto'? m: z.ad,z? z.aw: O.find(o=>o.ad===m).w[0]); done=true; }
    else { const r=addRx(k,x.role||'comp',d,g,loadCtx(d)); if(r&&r.ad){ q=r; if(!md.reps) x.reps=r.reps; done=true; } } }
  set(q);
  // a different weight than planned (yours for today, or the planned one isn't here): the reps that make it as hard
  const a1= x.ad? addT(k,x.ad,x.aw): 0; if(!done&&!md.reps&&ex.type==='reps'&&Math.abs(a1-a0)>.01){ const B=addB(k); x.reps=Math.max(3,Math.min(30,Math.round(30*((B+a0)*(1+x.reps/30)/(B+a1)-1)))); }
  return x; }

/* ----- calories -----
   A vest is extra body weight: in tests a 10 lb vest raised walking energy by about 5%, and heavier ones by a little more than their
   share, so counting it as weight carried is close and never too high. The same goes for weight on a belt, at the ankles or a plate.
   A weighted rope is different: the one direct comparison found little between it and a plain rope, so it adds 3% a pound, 6% at most. */
const loadLb=x=> !x? 0: x.w>0&&BELTED.has(x.e)? x.w: !(x.aw>0)? 0: ['vest','belt','plate'].includes(x.ad)? x.aw: x.ad==='ankle'? 2*x.aw: 0;
const loadMet=x=> x&&x.ad==='rope'&&x.aw>0? 1+Math.min(.06,.03*x.aw): 1;

/* ----- the Load tile in a workout: what you have on, and what else you could use ----- */
// the tile's label and value, drawn by whoever asks (box). none: say "BW" when nothing's on but something could be
function loadTile(it,box,none){ const u=(w,p)=>{ const [a,b]=wS(w).split(' '); return `${p||''}${a}<span>${b}</span>`; };
  if(it.bd){ const b=bandOf(it.bd); if(!b) return ''; return b.s==='loop'? box('Band',`${esc(b.n)}${b.r? `<span>${b.r}</span>`: ''}`,'bnd'): b.s==='tube'? box('Band',`${b.n} ${unit()}<span>tube</span>`,'bnd'): box('Band',`${esc(b.n)}<span>mini loop</span>`,'bnd'); }
  if(it.ad&&it.aw>0) return box(AD_T[it.ad]||AD_N[it.ad],u(it.aw,['vest','belt','ankle'].includes(it.ad)||(it.ad==='plate'&&!EX[it.ex].warm)? '+': ''));
  return none? box('Load','BW','w'): ''; }
// the choices a logged set can be changed between, lightest first: bands, or nothing added and each weight up
function loadSteps(it,lg,d){ const g=gearOf(d); if(lg.s!=null) return []; if(lg.bd) return bandsFor(it.ex,g,bandSty(lg.bd)).map(b=>({bd:b.id})); if(lg.lv||lg.w>0||exOf(it).warm) return [];
  const O=addOpts(it.ex,g,d), o=O.find(x=>x.ad===(lg.ad||it.ad))||O[0]; return o? [{}].concat(o.w.map(w=>({ad:o.ad,aw:w}))): []; }
function stepLoad(it,lg,d,dd){ const L=loadSteps(it,lg,d); if(L.length<2) return; let i=L.findIndex(x=>lg.bd? x.bd===lg.bd: (x.aw||0)===(lg.aw||0)); if(i<0) i=dd>0? -1: L.length; const n=L[Math.max(0,Math.min(L.length-1,i+dd))]; delete lg.bd; delete lg.ad; delete lg.aw; Object.assign(lg,n); }
// the next step up from what you're using, in words, for the coach's note
function nextLoad(it,g,d){ if(it.bd){ const L=bandsFor(it.ex,g,bandSty(it.bd)), i=L.findIndex(b=>b.id===it.bd), n= BAND_HELP.has(it.ex)? L[i-1]: L[i+1]; return n? `Try the ${bandShort(n.id)} today, or add a rep or two.`: ''; }
  if(it.wt!=='bw') return ''; const o=addOpts(it.ex,g,d).find(x=>!it.ad||x.ad===it.ad), n=o&&o.w.find(w=>w>(it.ad? it.aw: 0)+.01); return n&&(it.ad||it.reps>=12)? `Try it with ${it.ad? '': 'your '}${AD_N[o.ad].toLowerCase()} at ${wS(n)} today, or add a rep or two.`: ''; }
const loadable=(it,g,d)=> it.bd? bandsFor(it.ex,g,'all').length>1: exOf(it).warm? (it.ex==='jump_rope'? ((cfgOf(g,'rope')||{}).w||[]).length>0: addOpts(it.ex,g,d).length>0): !(+it.wt>0)&&addOpts(it.ex,g,d).length>0;
function openLoad(id){ const d=ui.date, it=itemsFor(d).find(x=>x.id===id); if(!it) return; const g=gearOf(d), ex=exOf(it), L=bandsFor(it.ex,g,'all'); ui.loadId=id;
  const head=`<div class="shh"><h2>${esc(ex.name)}</h2><button class="btn ghost sm" data-act="close">Done</button></div>`;
  if(it.bd) return openSheet(`${head}<p class="lbl">Which band today</p>${['loop','tube','mini'].map(s=>L.filter(b=>bandSty(b.id)===s)).filter(a=>a.length).map(a=>`<div class="ldl" role="group" aria-label="${({loop:'Loop bands',tube:'Tube bands with handles',mini:'Mini loops'})[bandSty(a[0].id)]}">${a.map(b=>{ const q=bandOf(b.id); return `<button class="opt ldo${b.id===it.bd?' on':''}" data-act="ldband" data-v="${b.id}" aria-pressed="${b.id===it.bd}"><b>${esc(q.full)}</b>${bandSty(b.id)==='loop'&&q.r? `<small>${esc(q.r)}</small>`: ''}</button>`; }).join('')}</div>`).join('')}
    <p class="note">${BAND_HELP.has(it.ex)? 'This band helps you up. Spotter moves you to a lighter one as you get stronger.': 'Spotter moves you up a band when every set reaches the top of its reps.'}</p>`,()=>openLoad(id));
  const O= it.ex==='jump_rope'? [{ad:'rope',w:(cfgOf(g,'rope')||{}).w||[]}]: addOpts(it.ex,g,d), cur=O.find(o=>o.ad===it.ad), one=it.ex==='jump_rope';
  openSheet(`${head}<p class="lbl">${one? 'Which rope today': 'Added weight today'}</p><div class="chips" role="group" aria-label="${one? 'Which rope today': 'Added weight today'}"><button class="chip" data-act="ldadd" data-v="bw" aria-pressed="${!it.ad}">${one? 'Plain rope': 'Just you'}</button>${O.map(o=>`<button class="chip" data-act="ldadd" data-v="${o.ad}" aria-pressed="${it.ad===o.ad}">${one? 'Weighted rope': AD_N[o.ad]}</button>`).join('')}</div>
    ${cur? `<div class="chips wts ldw" role="group" aria-label="How heavy">${cur.w.slice(0,40).map(w=>`<button class="chip" data-act="ldw" data-v="${w}" aria-pressed="${Math.abs(w-it.aw)<.01}">${esc(wS(w))}</button>`).join('')}</div>`: ''}
    <p class="note">${one||ex.warm? 'What you pick is used here from now on.': `Spotter adds weight by itself once every set reaches ${bwTop(it.ex,15)} reps. Pick Just you to keep it to reps at ${esc(g.name)}.`}</p>`,()=>openLoad(id)); }
// why something went up, for the day's reasons
function upWhy(it){ const n=EX[it.ex].name, t=it.pg[1].replace('+',''); if(it.bd) return BAND_HELP.has(it.ex)? `${n} uses a lighter band today, so you do more of the work: you hit every rep last time.`: `${n} moves up to your ${bandShort(it.bd)}: you hit every rep last time.`;
  if(it.ad&&it.aw>0&&!(+it.wt>0)) return /vest|belt|weights|plate/i.test(t)? `${n} adds weight today (${adTxt(it.ad,it.aw,it.ex)}): you hit every rep without it.`: `${n} goes up ${t} on the ${AD_N[it.ad].toLowerCase()}: you hit every rep last time.`;
  return `${n} goes up ${t}: you hit every rep last time.`; }
// the tip before the first set: a band or added weight that's new today, or a reminder of gear that helps here (GEAR_CUES)
function gearCue(it,p,d){ if(doneOf(p,it)>0) return ''; const g=gearOf(d), up=it.pg&&it.pg[0]==='up';
  if(up&&it.bd) return BAND_HELP.has(it.ex)? 'A lighter band today, so you do more of the work. Same form as before.': `A step up today: your ${bandShort(it.bd)}. Same form, fewer reps.`;
  if(up&&it.ad&&it.aw>0&&!(+it.wt>0)) return `${wS(it.aw)} on today. Same form as before, just fewer reps.`;
  const q=GEAR_CUES.find(([k,,L])=>L.includes(it.ex)&&hasEq(g,k)); return q? q[1]: ''; }
// your pick is for today, and how this exercise is loaded at this place from now on
function setLoad(id,ad,w){ const d=ui.date, it=itemsFor(d).find(x=>x.id===id), g=gearOf(d); if(!it) return; const M=S.mods[d]=S.mods[d]||{}, o= it.ex==='jump_rope'? {w:(cfgOf(g,'rope')||{}).w||[]}: addOpts(it.ex,g,d).find(x=>x.ad===ad);
  M[id]=Object.assign({},M[id],ad==='bw'? {ad:'bw',aw:0}: {ad,aw:w||(o&&o.w[0])||0}); const A=S.loadoutInputModes=S.loadoutInputModes||{}, m=A[g.id]=A[g.id]||{}; m[it.ex]=ad; persist(); }
