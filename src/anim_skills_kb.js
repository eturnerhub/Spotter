/* ---------- Pack B (skill ladders) and Pack C (kettlebells and bands) ----------
   The 3D clip for every move in data_skills.js and data_kb_band.js, keyed by the same ids. Same rig and units as anim_gym.js
   (x forward, y down, floor 181, bench top 146, near side is -z; a `to` target counts z outward from the middle).
   Each rung of a ladder is set up so you can tell it from the next at a glance: how high the hands are, which arm stays straight,
   where the feet are, what they hold. */
const ANIM_SKILLS_KB=(()=>{
  const {GY,BT,FT,STAND,cab,bar,pad,T,D2R,r1,mixN,chopKeys,CHOP}=AH, deg=a=>a/D2R, S0=47.4;
  /* A straight body turning about its feet, knees or heels (P). D: from there to the hips. ys: how high the shoulders are.
     back:-1 is face up (rows). Gives the hips, the trunk angle and the angle back down to P. */
  const plank=(P,D,ys,back)=>{ const R=D+S0, dy=P[1]-ys, dx=Math.sqrt(Math.max(0,R*R-dy*dy))*(back||1), u=[dx/R,-dy/R], a=deg(Math.atan2(u[0],u[1])); return {hip:[r1(P[0]+D*u[0]),r1(P[1]+D*u[1]),0], t:r1(a<0?a+360:a), dn:r1(a-180)}; };
  // a press or row from shoulder height y0 to y1 in even steps, so the body swings on its true arc; f adds the rest of each pose
  const swing=(P,D,y0,y1,n,back,f)=>Array.from({length:n+1},(_,i)=>{ const k=i/n, q=plank(P,D,y0+(y1-y0)*k,back); return Object.assign({hip:q.hip,t:q.t},f(k,q)); });
  const mx=(a,b,k)=>a.map((v,i)=>r1(v+(b[i]-v)*k));
  const toes=(P,f)=>({to:[P[0],P[1],7],k:1,f:f==null?25:f}), PU=[-.8,-.4,.45];
  const DOWN=(o)=>T(2,1,.4,.25,(o||'Lower'),'Push'), HOLD=Object.assign(T(1.6,1.6,0,0,'Hold','Hold'));
  const RIG={b:'pbar',x:120,y:-20}, BARH=(z,pole)=>({to:[120,-20,z],pole:pole||[0,.4,1]}), LEGS=[10,-30,40,4];
  const PULL=(lab)=>T(1,2,.4,.4,lab||'Pull up','Lower');
  const DIPS={b:'dips',x:114,y:78,w:52,z:25}, DIPH={to:[118,76,25],pole:[-1,0,.2]}, DIPL={to:[118,76,25],pole:[-1,-.2,.3]};
  // hanging under a fixed bar or rings and rowing up to it: heels at P, body at angle a from the floor, then b
  const row=(P,a,b,z,o)=>{ const D=82, R=D+S0, at=q=>[P[0]-R*Math.cos(q*D2R),P[1]-R*Math.sin(q*D2R)], s=at(a), H=[r1(s[0]+55.5*Math.sin(a*D2R)),r1(s[1]-55.5*Math.cos(a*D2R))];
    const keys=[0,1/3,2/3,1].map(k=>{ const q=a+(b-a)*k; return Object.assign({hip:[r1(P[0]-D*Math.cos(q*D2R)),r1(P[1]-D*Math.sin(q*D2R)),0], t:r1(270-q), n:r1(4*k), sh:r1(2-3*k), cv:r1(-5*k), aN:{to:[H[0],H[1],z],pole:[.6,.7,.5]}, lN:{to:[P[0],P[1],8],k:1,f:r1(Math.max(o&&o.ff||0,180-q))}},o&&o.f? o.f(k,H): {}); }); return {H,keys}; };
  const RINGS=(z,x,top)=>[-1,1].flatMap(s=>[{a:[x,top,s*z],b:'H'+s,k:'ring'},{a:[x,top,s*z],b:{r:'H'+s,at:[x,top,s*z],d:9.4},k:'cable',r:.8}]);
  const C={};

/* ==================== push-up ladder: wall, counter, knees, floor, deficit, one side at a time ==================== */
  C.wall_push_up=Object.assign({db:'none', props:[{b:'wall',x:170}],
    keys:[0,1/3,2/3,1].map(k=>{ const q=9+11*k, a=q*D2R; return {hip:[r1(94+82*Math.sin(a)),r1(176-82*Math.cos(a)),0], t:r1(180-q), n:r1(-2-4*k), lN:FT(94,8,r1(90-8*k)), aN:{to:[168.4,56,22],pole:[-.5,.7,.75],flat:1,fd:[0,-1,0],bn:[-1,0,0]}}; })}, DOWN('Bend in'));
  C.incline_push_up=Object.assign({db:'none', props:[{b:'benchEnd',x:168,w:26}],
    keys:swing([62,170],82,88,131,3,1,k=>({n:-4, aN:{to:[176,143.4,21],pole:PU,flat:1}, lN:toes([62,170],36)}))}, DOWN());
  // from the knees, lowered slowly: the shins stay down and the body is straight from knee to shoulder
  C.eccentric_push_up=Object.assign({db:'none', toes:'free', props:[{b:'mat',x:62,w:44}],
    keys:swing([92,174],42,124,164,4,1,(k,q)=>({n:-5, aN:{to:[173,178,21],pole:PU,flat:1}, lN:[q.dn,-101,-116,2]}))}, T(3,1.2,.4,.25,'Lower slowly','Push'));
  C.deficit_push_up=Object.assign({db:'none', grip:'neut', hold:1, props:[{b:'plet',x:162,z:-23,h:13},{b:'plet',x:162,z:23,h:13}],
    keys:swing([38,169.5],83,113,165,4,1,k=>({n:-5+2*k, aN:{to:[162,168,23],pole:[-.8,-.5,.5]}, lN:toes([38,169.5])}))}, DOWN('Lower deep'));
  // wide hands: the whole body slides over to the near hand, the far arm stays long
  C.archer_push_up=Object.assign({db:'none', pitch:24, props:[],
    keys:swing([40,169.5],83,134,164,4,1,(k,q)=>({hip:[q.hip[0],q.hip[1],r1(-21*k)], n:-5, aN:{to:[170,178,47],pole:[-.7,-.5,.6],flat:1,fd:[.8,0,-.6]}, aF:{to:[170,178,47],pole:[-.4,-.8,.2],flat:1,fd:[.8,0,.6]}, lN:{to:[40,169.5,15],k:1,f:25}, lF:{to:[40,169.5,15],k:1,f:25}}))}, T(2,1,.4,.3,'Slide over','Push'));
  // hands back by the ribs, shoulders well in front of them the whole time
  C.pseudo_planche_push_up=Object.assign({db:'none', props:[],
    keys:swing([46,169],83,129,164,3,1,(k,q)=>({n:-3, cv:8, aN:{to:[147,178,23],pole:[-.9,-.5,.2],flat:1,fd:[.6,0,-.8]}, aF:{to:[147,178,23],pole:[-.9,-.5,.2],flat:1,fd:[.6,0,.8]}, lN:toes([46,169],20)}))}, DOWN());
  // pikes: hips stay high over straight legs, the head travels down toward the hands
  C.elevated_pike_push_up=Object.assign({db:'none', props:[{b:'benchEnd',x:192,w:26}],
    A:{hip:[105,98,0], t:63, n:-4, aN:{to:[198,143.4,20],pole:[-.6,-.6,.5],flat:1}, lN:{to:[80,174,8],k:1,f:62}},
    M:{hip:[115,100,0], t:61, n:-1}, B:{hip:[125,104,0], t:60, n:12}}, DOWN());
  C.feet_elevated_pike_push_up=Object.assign({db:'none', props:[{b:'bench',x:14,w:58}],
    A:{hip:[116,76.5,0], t:12, n:2, aN:{to:[133,178,20],pole:[-.6,-.5,.5],flat:1}, lN:{to:[62,134,7],k:1,f:22}},
    M:{hip:[120,89,0], t:18, n:-1}, B:{hip:[124,101.5,0], t:23, n:-5}}, DOWN());
  // upside down, chest toward the wall, toes resting on it
  const HS={toes:'free', db:'none', pitch:8, props:[{b:'wall',x:84,top:-34}]}, HSH={to:[117,178,21],pole:[-.4,.1,1],flat:1,fd:[-1,0,0]};
  C.wall_handstand_hold=Object.assign({},HS,{A:{hip:[111,73.5,0], t:5, n:-3, sh:2, aN:HSH, lN:[187,187,202,2]}, B:{hip:[111,72.9,0], sh:3}}, HOLD);
  C.wall_handstand_push_up=Object.assign({},HS,{props:[{b:'wall',x:84,top:-34},{b:'mat',x:84,w:42}], A:{hip:[111,73.5,0], t:5, n:-3, sh:2, aN:HSH, lN:[187,187,202,2]}, M:{hip:[108.5,88.5,0], t:2, n:-3, sh:0, lN:[185,185,200,2]}, B:{hip:[106,103.5,0], t:-1, n:-2, sh:-1, lN:[183.5,183.5,198,2]}}, DOWN());

/* ==================== dips ==================== */
  C.dip_support_hold=Object.assign({grip:'neut', hold:1, db:'none', toes:'free', props:[DIPS], A:{hip:[114,69,0], t:177, n:0, sh:-1, aN:DIPH, lN:[4,-10,40,3]}, B:{hip:[114,68.2,0], sh:-2}}, HOLD);
  C.foot_assisted_dip=Object.assign({grip:'neut', hold:1, db:'none', props:[DIPS,{b:'box',x:134,w:34,h:36,d:16}],
    A:{hip:[110,68.5,0], t:172, n:-2, sh:0, aN:DIPH, lN:{to:[143,140,8],k:1,f:86}}, B:{hip:[106,95,0], t:164, n:-5, sh:3, aN:DIPL}}, T(2,1,.3,.25,'Lower','Press up'));
  C.eccentric_bar_dip=Object.assign({grip:'neut', hold:1, db:'none', toes:'free', props:[DIPS,{b:'step',x:134,w:30,h:26}],
    A:{hip:[114,68.5,0], t:174, n:-2, sh:0, aN:DIPH, lN:[8,-52,-20,3]}, B:{hip:[108,97,0], t:165, n:-6, sh:3, aN:DIPL, lN:[14,-62,-30,3]}}, T(4.4,1.1,.4,.25,'Lower slowly','Step back up'));
  C.parallel_bar_dip=Object.assign({grip:'neut', hold:1, db:'none', toes:'free', v2:'back', props:[DIPS],
    A:{hip:[114,68.5,0], t:170, n:-3, sh:0, aN:DIPH, lN:[4,-70,-100,3]}, B:{hip:[106,97,0], t:157, n:-8, sh:3, aN:DIPL, lN:[12,-64,-96,3]}}, T(2,1,.3,.25,'Lower','Press up'));
  C.ring_dip=Object.assign({grip:'neut', hold:1, db:'none', toes:'free', v2:'front', props:[], lines:RINGS(24,116,-34),
    A:{hip:[115,69,0], t:176, n:-1, sh:0, aN:{to:[118,75,22.5],pole:[-1,0,.2]}, lN:[4,-58,-34,2]}, B:{hip:[108,97.5,0], t:163, n:-6, sh:3, aN:{to:[117,76,25.5],pole:[-1,-.2,.35]}, lN:[14,-66,-42,2]}}, T(2,1,.35,.25,'Lower','Press up'));

/* ==================== hangs and pull-ups ==================== */
  const HANG={db:'none', toes:'free', v2:'back', props:[RIG]};
  C.dead_hang=Object.assign({},HANG,{A:{hip:[118,85,0], t:181, n:-2, sh:4, aN:BARH(21), lN:[3,-2,44,2]}, B:{hip:[118.6,84.6,0], t:180.6, sh:3.4, lN:[2,-3,44,2]}}, HOLD);
  // arms stay straight: only the shoulder blades pull, and the chest lifts a few inches
  C.scapular_pull_up=Object.assign({},HANG,{best:'front', A:{hip:[118,86,0], t:180, n:-3, sh:6, aN:BARH(24,[0,.2,1]), lN:[4,-4,44,2]}, B:{hip:[117,78.5,0], t:185, n:4, sh:-4, cv:-6, lN:[0,-8,40,2]}}, T(1,2,.4,.7,'Pull shoulders down','Relax up'));
  // a loop from the bar down to the near foot; the free leg crosses behind
  C.band_assisted_pull_up=Object.assign({},HANG,{props:[RIG], lines:[{path:[[121,-19,-3],'U-1'],k:'band',wrap:1}],
    A:{hip:[114,84,0], t:182, n:0, sh:5, aN:BARH(24,[0,0,1]), lN:[8,-6,62,1], lF:[6,-46,-20,2]}, B:{hip:[113,47,0], t:188, n:6, sh:-1, aN:BARH(24,[0,.7,1]), lN:[12,-14,58,1], lF:[10,-52,-26,2]}}, PULL());
  // starts with the chin over the bar and comes down slowly; the box is there to step back up from
  C.eccentric_pull_up=Object.assign({},HANG,{props:[RIG,{b:'box',x:138,w:36,h:44,d:20}],
    A:{hip:[117,46,0], t:187, n:6, sh:-1, aN:BARH(24,[0,.7,1]), lN:[6,-34,10,3]}, B:{hip:[118,84,0], t:182, n:0, sh:5, aN:BARH(24,[0,0,1]), lN:[8,-26,30,3]}}, T(4.4,1.2,.5,.3,'Lower slowly','Step back up'));
  // pulls higher than a normal one: upper chest to the bar, elbows driven behind, trunk leaning back
  C.chest_to_bar_pull_up=Object.assign({},HANG,{A:{hip:[118,84,0], t:182, n:0, sh:5, aN:BARH(25,[0,0,1]), lN:[8,-10,50,2]}, M:{hip:[121,60,0], t:190, n:6, sh:1, aN:BARH(25,[0,.6,1])}, B:{hip:[125,36,0], t:199, n:12, sh:-2, cv:-8, aN:BARH(25,[-.8,.9,.9]), lN:[0,-16,40,2]}}, PULL('Pull to chest'));
  C.lsit_pull_up=Object.assign({},HANG,{A:{hip:[114,83,0], t:186, n:-2, sh:4, cv:8, aN:BARH(23,[0,0,1]), lN:[90,90,112,2]}, B:{hip:[113,46,0], t:190, n:4, sh:-1, cv:6, aN:BARH(23,[0,.7,1]), lN:[92,92,112,2]}}, PULL());
  // wide grip: the body goes up and across to the near hand while the far arm straightens out along the bar
  C.archer_pull_up=Object.assign({},HANG,{best:'front', props:[{b:'pbar',x:120,y:-20,len:56}],
    A:{hip:[118,75,0], t:182, n:0, sh:4, rl:0, aN:BARH(49,[0,.3,1]), aF:BARH(49,[0,.3,1]), lN:LEGS}, M:{hip:[117.5,59,-12], t:185, n:3, sh:1, rl:3, aN:BARH(49,[0,.6,1])}, B:{hip:[117,43,-25], t:187, n:5, sh:-1, rl:5, aN:BARH(49,[-.2,1,.5])}}, PULL('Pull to one hand'));

/* ==================== rows under a bar, from nearly standing to feet up ==================== */
  { const R=row([186,174],52,69,22,{ff:112}); C.high_inverted_row=Object.assign({db:'none', hold:1, pitch:16, props:[{b:'pbar',x:R.H[0],y:R.H[1]}], keys:R.keys}, T(1,2,.3,.45,'Pull','Lower','Squeeze')); }
  { const R=row([200,172],33,49,22,{ff:140}); C.mid_inverted_row=Object.assign({db:'none', hold:1, pitch:16, props:[{b:'pbar',x:R.H[0],y:R.H[1]}], keys:R.keys}, T(1,2,.3,.45,'Pull','Lower','Squeeze')); }
  { const R=row([204,137],3,20,22); C.feet_elevated_inverted_row=Object.assign({db:'none', hold:1, pitch:18, props:[{b:'pbar',x:R.H[0],y:R.H[1]},{b:'benchEnd',x:192,w:26}], keys:R.keys}, T(1,2,.3,.45,'Pull','Lower','Squeeze')); }
  { const R=row([200,172],21,37,22,{ff:150,f:(k,H)=>({hip:null,aN:{to:[H[0],H[1]+3,44],pole:[.6,.8,.3]},aF:{to:[H[0],H[1]+3,44],pole:[.3,.9,.2]}})}); R.keys.forEach((q,i)=>{ const k=i/3, a=(21+16*k)*D2R; q.hip=[r1(200-82*Math.cos(a)),r1(172-82*Math.sin(a)),r1(-20*k)]; q.lF=Object.assign({},q.lN); });
    C.archer_inverted_row=Object.assign({db:'none', hold:1, pitch:20, props:[{b:'pbar',x:R.H[0],y:R.H[1]+3,len:52}], keys:R.keys}, T(1,2,.3,.45,'Pull to one hand','Lower','Squeeze')); }
  // straight arms, back level, knees tucked in
  C.front_lever_tuck_hold=Object.assign({db:'none', hold:1, toes:'free', props:[RIG], A:{hip:[139,29,0], t:264, n:-14, sh:-1, cv:14, aN:{to:[120,-20,21],pole:[.6,.6,.5]}, lN:[207,72,96,3]}, B:{hip:[139.4,27.4,0], t:267, n:-15, sh:-2, cv:13, lN:[208,73,96,3]}}, HOLD);

/* ==================== single-leg squats ==================== */
  // a counter at the far side to rest a hand on
  C.assisted_split_squat=Object.assign({db:'none', nf:'leg', props:[{b:'blk',x:88,w:44,y:92,h:89,d:9,z:46}],
    A:{hip:[100,102,0], t:179, n:0, aN:[2,6,8,8], aF:{to:[112,90.5,38],pole:[-1,.2,.6],flat:1}, lN:FT(128,9), lF:{to:[64,170,9],k:1,f:38}}, M:{hip:[99,117,0]}, B:{hip:[98,133,0], t:177, aF:{to:[112,90.5,38],pole:[-1,-.2,.8],flat:1}}}, T(2,1,.3,.25,'Lower','Stand'));
  // sits all the way down over one side; the other leg is long with its toes up
  C.cossack_squat=Object.assign({db:'none', best:'front', nf:'leg', toe:22, props:[],
    A:{hip:[118,108,0], t:177, n:0, aN:[80,84,4,4], lN:{to:[121,176,50],k:1,f:90,kz:.6}, lF:{to:[121,176,50],k:1,f:90,kz:.6}}, M:{hip:[111,130,-20], t:162, n:4, aN:[84,86,4,4], lF:{to:[121,176,50],k:1,f:104,kz:.4}}, B:{hip:[104,152,-37], t:146, n:12, aN:[92,90,4,4], lF:{to:[120,176,50],k:1,f:140,kz:.3}}}, T(2,1,.3,.3,'Sit to one side','Stand'));
  // the free foot is held behind; the back knee comes straight down
  C.shrimp_squat=Object.assign({db:'none', nf:'leg', toes:'free', props:[{b:'mat',x:62,w:40,z:9,d:13},{b:'step',x:104,w:14,h:4}],
    keys:[0,1,2,3].map(i=>{ const k=i/3, hip=[118-14*k,92+45*k,0], th=-6-28*k, sn=-161-26*k, K=[hip[0]+42*Math.sin(th*D2R),hip[1]+42*Math.cos(th*D2R)], A=[K[0]+40*Math.sin(sn*D2R),K[1]+40*Math.cos(sn*D2R)]; return {hip:hip.map(r1), t:r1(178-26*k), n:r1(6*k), aN:[r1(10+76*k),r1(14+72*k),6,6], aF:{to:[r1(A[0]-2),r1(A[1]-1),11],pole:[-1,-.2,.5]}, lN:{to:[121,172,6],k:1,f:78}, lF:[r1(th),r1(sn),r1(sn-28),2]}; })}, T(2,1,.35,.25,'Lower','Stand'));
  // the free leg stays out in front; how deep and what the hands do changes
  const PIS=(yB,xB,tB,leg,x)=>Object.assign({db:'none', nf:'leg', toes:'free', A:{hip:[118,94,0], t:179, n:0, aN:[70,74,4,4], lN:FT(121,5), lF:[34,30,120,2]}, M:{hip:[r1((118+xB)/2-3),r1((94+yB)/2),0], t:r1((179+tB)/2), aN:[84,86,4,4], lF:[r1((34+leg)/2+4),r1((30+leg)/2+4),130,2]}, B:{hip:[xB,yB,0], t:tB, n:10, aN:[90,90,4,4], lF:[leg,leg,172,2]}},x,T(2,1,.35,.25,'Lower','Stand'));
  C.box_pistol_squat=PIS(136,94,156,78,{props:[{b:'bench',x:48,w:58}]});
  C.pistol_squat=PIS(158,105,138,92,{props:[]});
  C.assisted_pistol_squat=PIS(157,103,148,90,{hold:1, grip:'neut', props:[{b:'post',x:166}]});
  for(const [k,y] of [['A',86],['M',100],['B',112]]){ C.assisted_pistol_squat[k].aN={to:[163.5,y,1],pole:[-.4,1,.6]}; C.assisted_pistol_squat[k].aF={to:[163.5,y+9,1],pole:[-.4,1,.6]}; }

/* ==================== bridges and hamstrings ==================== */
  C.feet_elevated_sl_bridge=Object.assign({db:'none', nf:'leg', toes:'free', props:[{b:'benchEnd',x:148,w:26}],
    A:{hip:[111,168,0], t:274, n:-8, aN:{to:[112,177,30],pole:[0,.2,1],flat:1}, lN:{to:[156,139.5,9],k:1,f:150}, lF:[200,72,96,2]}, B:{hip:[103.5,146,0], t:303, n:-34, lF:[206,80,100,2]}}, T(1,2,.3,.9,'Lift','Lower','Squeeze'));
  // hips stay up the whole time while the heels glide out on sliders
  C.sliding_hamstring_curl=Object.assign({db:'none', toes:'free', props:[], lines:[-1,1].map(s=>({a:{r:'A'+s,o:[-1,4,0]},b:{r:'A'+s,o:[-1,5.4,0]},k:'plate',r:6.5})),
    A:{hip:[107,150.5,0], t:297, n:-30, aN:{to:[110,177,30],pole:[0,.2,1],flat:1}, lN:{to:[148,175.5,9],k:1,f:132}}, M:{hip:[109,154.5,0], t:291, n:-24, lN:{to:[169,175.5,9],k:1,f:146}}, B:{hip:[111,160,0], t:284, n:-17, lN:{to:[190,175.5,9],k:1,f:160}}}, T(2,1,.3,.25,'Slide out','Curl in'));
  // shins held down under a padded bar; straight from knee to shoulder, hands ready to catch
  C.eccentric_nordic_curl=Object.assign({db:'none', noLift:1, props:[{b:'mat',x:62,w:74}], lines:[pad([72,169,-17],[72,169,17],3.4), bar([72,169,-24],[72,169,24],1.3), bar([72,169,-24],[72,180,-24],1.3), bar([72,169,24],[72,180,24],1.3)],
    keys:[0,1,2,3,4].map(i=>{ const k=i/4, a=70*k, h=[112+42*Math.sin(a*D2R),175.5-42*Math.cos(a*D2R)]; return {hip:[r1(h[0]),r1(h[1]),0], t:r1(180-a+2*k), n:r1(-10*k), aN:[r1(30+26*k),r1(112-28*k),10,2], lN:[r1(-a),-90,-94,2]}; })}, T(3.6,1.3,.35,.25,'Lower slowly','Push back up'));

/* ==================== core and levers ==================== */
  C.hollow_tuck_hold=Object.assign({db:'none', toes:'free', pitch:22, props:[], A:{hip:[112,170,0], t:262, n:-6, cv:26, aN:[96,97,8,8], lN:[196,84,100,3]}, B:{hip:[112,170.3,0], t:261, cv:28, aN:[97,98,8,8], lN:[197,85,100,3]}}, HOLD);
  C.seated_compression_lift=Object.assign({db:'none', toes:'free', props:[], A:{hip:[98,170,0], t:174, n:-4, cv:10, aN:{to:[126,177.5,17],pole:[-1,-.2,.5],flat:1}, lN:[90,90,116,2]}, B:{hip:[98,170,0], t:168, n:-6, cv:16, lN:[107,107,128,2]}}, T(1,1.4,.3,.5,'Lift both legs','Lower','Hold'));
  // up on parallettes: tucked, then one leg out, then both
  const LS={db:'none', hold:1, grip:'neut', toes:'free', props:[{b:'plet',x:112,z:-22,h:14},{b:'plet',x:112,z:22,h:14}]}, LSA={hip:[107,158,0], t:176, n:-2, sh:-2, cv:6, aN:{to:[112,167,22],pole:[-1,0,.2]}};
  C.tuck_l_sit=Object.assign({},LS,{A:Object.assign({},LSA,{lN:[133,8,58,3]}), B:{hip:[107,157.3,0], sh:-2.6, lN:[134,9,58,3]}}, HOLD);
  C.one_leg_l_sit=Object.assign({},LS,{A:Object.assign({},LSA,{lN:[91,91,112,2], lF:[133,8,58,3]}), B:{hip:[107,157.3,0], sh:-2.6, lN:[92,92,112,2], lF:[134,9,58,3]}}, HOLD);
  C.floor_l_sit=Object.assign({},LS,{A:Object.assign({},LSA,{t:173, lN:[91,91,112,2]}), B:{hip:[107,157.3,0], sh:-2.6, lN:[92.5,92.5,112,2]}}, HOLD);
  // on the upper back, hands locked on the bench behind the head: one straight line from shoulders to toes, lowered slowly
  C.dragon_flag_negative=Object.assign({db:'none', toes:'free', noLift:1, props:[{b:'bench',x:34,w:104}],
    keys:[0,1,2,3].map(i=>{ const k=i/3, a=64-52*k, sh=[82,136.5], u=[-Math.cos(a*D2R),Math.sin(a*D2R)], t=270+a; return {hip:[r1(sh[0]-S0*u[0]),r1(sh[1]-S0*u[1]),0], t:r1(t), n:r1(-(a+6)*.84), cv:r1(30-20*k), aN:{to:[53,143,12],pole:[-.2,-1,.5]}, lN:[r1(t-180),r1(t-180),r1(t-168),2]}; })}, T(4.4,1.4,.5,.25,'Lower slowly','Tuck and reset'));
  // on one forearm, body in a line; the top arm opens to the ceiling and threads under the ribs
  C.side_plank_reach=Object.assign({db:'none', best:'front', toes:'free', noLift:1, props:[],
    keys:[[0,[124,62,-46]],[.3,[158,82,-46]],[.55,[166,114,-43]],[.8,[156,146,-36]],[1,[147,163,-30]]].map(([k,p])=>({hip:[118,r1(145.6-2*k),-4], rx:-71, t:180, n:r1(-4*k), tw:r1(40*k), cv:r1(12*k), aF:{to:[144,177.5,49],pole:[-.4,1,.1],flat:1}, aN:{to:p,pole:[-.1,.1,1]}, lN:[1,1,58,-2.5], lF:[-2,-2,56,-3]}))}, T(2,1.2,.35,.3,'Reach under','Open up'));
  C.crow_pose=Object.assign({db:'none', toes:'free', props:[], A:{hip:[107,122,0], t:97, n:34, cv:42, aN:{to:[145,178,17],pole:[-1,.1,.55],flat:1}, lN:[47,-92,-108,15]}, B:{hip:[108,121,0], t:96, n:35, lN:[48,-93,-109,15]}}, HOLD);

/* ==================== kettlebells ==================== */
  // the front rack: fist by the collarbone, forearm up, bell on the outside of the arm
  const RACK={rel:[13,7,13],pole:[.35,1,.5]}, RK2={rel:[13,7,12],pole:[.35,1,.55]}, OH=(x)=>({to:[x||121,-13.5,19],pole:[.1,.2,1]});
  const KB1={db:'kb1', grip:'neut', nf:'arm', palm:'in', props:[]}, HINGE={hip:[97,103,0], t:124, n:6}, KSQ=(x)=>({to:[122,176,x||16],k:1,f:90});
  // swings, cleans and snatches share one hip hinge: hike, snap, float
  C.kb_single_arm_swing=Object.assign({},KB1,{grip:'lat', palm:undefined, A:Object.assign({kr:0,tw:-8},HINGE,{aN:{to:[108,124,3],orb:[-26,53.5],ow:1,pole:[0,-.3,1]}, aF:[-34,-22,24,18], lN:KSQ(17)}), B:{hip:[119,95,0], t:181, n:0, tw:0, aN:{to:[172,46,3],orb:[86,54.5],ow:1,pole:[0,.6,.8]}, aF:[14,22,30,24]}}, {tAB:.75,tBA:.85,hA:.1,hB:.15,lAB:'Snap hips',lBA:'Hinge'});
  delete C.kb_single_arm_swing.palm;
  const CLEAN=[Object.assign({kr:0,tw:-6},HINGE,{sh:0,aN:{to:[108,124,2],pole:[0,-.2,1]}, aF:[-24,-14,16,12], lN:KSQ(20)}), {hip:[113,97,0], t:165, n:2, tw:-2, kr:0, aN:{to:[134,104,10],pole:[-.6,.2,1]}, aF:[4,12,18,14]}, {hip:[119.5,94.5,0], t:181, n:0, tw:0, kr:.25, aN:{to:[139,74,12],pole:[-.6,.5,.9]}, aF:[14,22,18,14]}, {hip:[118.5,95.5,0], t:180, kr:1, aN:{to:[132,55,14],pole:[.2,1,.5]}, aF:[8,16,16,12]}];
  C.kb_clean=Object.assign({},KB1,{keys:CLEAN}, {tAB:1,tBA:1.1,hA:.15,hB:.6,lAB:'Snap to the rack',lB:'Rack',lBA:'Let it drop'});
  C.kb_snatch=Object.assign({},KB1,{keys:[CLEAN[0], {hip:[113,97,0], t:165, n:2, tw:-2, kr:0, aN:{to:[136,102,10],pole:[-.6,.2,1]}, aF:[4,12,18,14]}, {hip:[119.5,94.5,0], t:182, n:0, tw:0, kr:0, sh:2, aN:{to:[146,60,15],pole:[-.6,.1,1]}, aF:[16,24,20,16]}, {hip:[118.5,95,0], t:181, kr:.45, sh:3, aN:{to:[138,20,18],pole:[-.1,.1,1]}, aF:[14,20,20,16]}, {hip:[118,95.5,0], t:180, kr:1, sh:4, aN:OH(), aF:[10,16,18,14]}]}, {tAB:1.05,tBA:1.3,hA:.15,hB:.6,lAB:'Snap and punch up',lB:'Lock out',lBA:'Let it drop'});
  // get-up: elbow, hand, bridge, sweep to a half kneel, stand. The bell arm points at the ceiling throughout.
  { const up=(x,y)=>({to:[x,y,17],pole:[-.2,.1,1]}), on=(x,y,z,p,f)=>({to:[x,y,z],pole:p,flat:f}), back=[-.6,-.2,.9];
    C.kb_turkish_get_up=Object.assign({},KB1,{noLift:1, toes:'free', stepU:[0,1], props:[{b:'mat',x:36,w:96}], keys:[
      {hip:[112,169,0], t:272, n:-6, cv:0, tw:0, kr:1, aN:up(68,113), aF:on(96,177.5,44,[-1,0,.4],1), lN:FT(150,12), lF:[91,91,166,14]},
      {hip:[112,169,0], t:232, n:6, cv:14, tw:-14, aN:up(80,78), aF:on(88,177.5,34,[-1,.5,.4],1)},
      {hip:[112,169,0], t:206, n:4, cv:4, tw:-10, aN:up(92,67), aF:on(78,177.5,30,back,1), lF:[90,90,164,10]},
      {hip:[111,156,0], t:222, n:2, cv:-4, tw:-10, rl:-8, aN:up(80,64), aF:on(75,177.5,28,back,1), lF:[86,72,152,8]},
      {hip:[110,153,0], t:223, n:2, cv:-3, tw:-9, rl:-10, aN:up(79,62), aF:on(75,177.5,28,back,1), lF:[126,-22,14,6]},
      {hip:[108,151,0], t:221, n:2, cv:-2, tw:-8, rl:-9, aN:up(80,58), aF:on(75,177.5,28,back,1), lF:[70,-88,-80,4]},
      {hip:[108,134,0], t:194, n:0, cv:0, tw:-4, rl:0, aN:up(99,31), aF:on(92,166,27,[-1,-.2,.6],.5), lN:FT(148,11), lF:[4,-90,-80,2]},
      {hip:[110,134,0], t:180, n:0, tw:0, aN:up(113,28), aF:on(118,139,29,[-1,.2,.5],0), lF:[0,-91,-80,2]},
      {hip:[120,112,0], t:176, n:0, aN:up(123,4), aF:on(130,117,29,[-1,.2,.5],0), lN:FT(146,11), lF:[-10,-64,44,2]},
      {hip:[134,94.5,0], t:180, n:0, aN:up(136,-13), aF:on(140,101,29,[-1,.2,.5],0), lN:FT(139,10), lF:[3,1,90,2]}]}, {tAB:6.8,tBA:6.8,hA:.5,hB:.8,lAB:'Up, one step at a time',lB:'Stand tall',lBA:'Back down the same way'}); }
  // held upside down by the horns, one smooth circle round the head
  { const h=[[140,48,0],[132,34,-24],[102,17,-25],[89,28,0],[102,17,25],[132,34,24]]; C.kb_halo=Object.assign({db:'kb', grip:'lat', best:'front', haloed:1, props:[], cyc:1, loop:3.2, stepU:[0,.5], keys:h.map(([x,y,z])=>({hip:[118,94,r1(-z*.03)], t:180, n:r1(x<110? -8: -2), hy:.01, sh:r1(x<110?3:1), lN:FT(121), aN:{to:[x,y,r1(3.6-z)],pole:x>136? [.1,1,.7]: x>120? [.5,.1,1]: [.6,-.5,.8]}, aF:{to:[x,y,r1(3.6+z)],pole:x>136? [.1,1,.7]: x>120? [.5,.1,1]: [.6,-.5,.8]}}))}, {tAB:1.6,tBA:1.6,hA:0,hB:0,lAB:'Circle',lBA:'Circle'}); }
  // one arm stays pointed at the ceiling while the hips push out to that side and the free hand slides down the other leg
  C.kb_windmill=Object.assign({},KB1,{best:'front', toe:30, A:{hip:[118,97,0], t:180, n:0, rl:0, tw:0, sh:3, kr:1, aN:{to:[119,-6,20],pole:[0,.1,1]}, aF:{to:[126,103,29],pole:[-1,0,.4]}, lN:{to:[119,176,21],k:1,f:90}, lF:{to:[122,176,21],k:1,f:90,kz:.4}},
    M:{hip:[114,99,-9], t:172, rl:-38, tw:-6, aN:{to:[131,-1,-2],pole:[.4,.1,1]}, aF:{to:[129,118,26],pole:[-1,0,.4]}}, B:{hip:[110,106,-17], t:156, rl:-84, tw:-10, n:4, aN:{to:[131,24,-26],pole:[.6,.1,1]}, aF:{to:[133,160,25],pole:[-1,0,.4]}}}, T(3,1.2,.35,.3,'Hinge to the side','Stand tall'));
  C.kb_floor_press=Object.assign({db:'kb2', grip:'neut', palm:'in', yaw:-8, pitch:24, props:[], A:{hip:[112,168,0], t:273, n:-6, kr:1, aN:{to:[68,113.5,19],pole:[.5,.2,.6]}, lN:FT(154,11)}, M:{aN:{to:[73,132,32],pole:[.4,.7,.4]}}, B:{aN:{to:[78,150,40],pole:[.3,1,.3]}}}, T(2,1,.35,.5,'Lower','Press','Pause'));
  // carries: an even, quiet walk with the weight on one side
  const WALK=(aN,aF,x)=>Object.assign({cyc:1, loop:1.25, stepU:[0,.5], toes:'free', props:[], keys:[
    {hip:[118,94.5,1.2], tw:2, t:180, n:-2, rl:0, aN:aN[0], aF:aF[0], lN:{to:[134,175,10],k:1,f:100}, lF:{to:[104,173,10],k:1,f:62}}, {hip:[118,93,1.6], tw:0, t:180, n:-1, aN:aN[1], aF:aF[1], lN:{to:[120,176,10],k:1,f:90}, lF:{to:[116,167,10],k:1,f:74}},
    {hip:[118,94.5,1.2], tw:-2, t:180, n:-2, aN:aN[2], aF:aF[2], lN:{to:[104,173,10],k:1,f:62}, lF:{to:[134,175,10],k:1,f:100}}, {hip:[118,93,.6], tw:0, t:180, n:-1, aN:aN[1], aF:aF[1], lN:{to:[116,167,10],k:1,f:74}, lF:{to:[120,176,10],k:1,f:90}}], lAB:'Walk tall', lBA:'Walk tall', tAB:.62, tBA:.62, hA:0, hB:0},x);
  const SWG=[[16,26,14,12],[2,12,14,12],[-14,-4,14,12]];
  C.kb_suitcase_carry=WALK([[-1,0,12,12],[0,1,12,12],[1,2,12,12]],SWG,{db:'kb1',grip:'neut',nf:'arm'});
  C.kb_front_rack_carry=WALK([RACK,RACK,RACK],SWG,{db:'kb1',grip:'neut',palm:'in',nf:'arm'}); C.kb_front_rack_carry.keys.forEach(k=>k.kr=1);
  C.kb_double_front_squat=Object.assign({db:'kb2', grip:'neut', palm:'in', toe:18, props:[], A:{hip:[119,94,0], t:179, n:0, kr:1, aN:RK2, lN:{to:[121,176,15],k:1,f:90,kz:.4}}, B:{hip:[103,151,0], t:161, n:8}}, T(2,1,.35,.25,'Sit down','Stand'));
  C.kb_rack_split_squat=Object.assign({db:'kbf', grip:'neut', palm:'in', nf:'leg', props:[], A:{hip:[100,102,0], t:180, n:0, kr:1, aN:[4,12,12,10], aF:RACK, lN:FT(128,9), lF:{to:[64,170,9],k:1,f:38}}, B:{hip:[98,133,0], t:178}}, T(2,1,.35,.25,'Lower','Drive up'));
  C.kb_reverse_lunge=Object.assign({db:'kb2', grip:'neut', nf:'leg', props:[], keys:[{hip:[117,94,0], t:180, aN:[0,0,13,13], lN:FT(121,9), lF:FT(116,9)}, {hip:[118,97,0], t:177, aN:[1,1,13,13], lF:{to:[92,162,9],k:1,f:72}}, {hip:[111,108,0], t:177, lF:{to:[63,170,9],k:1,f:42}}, {hip:[99,133,0], t:177, aN:[0,0,13,13], lF:{to:[57,167,9],k:1,f:38}}]}, T(2,1,.35,.25,'Step back','Drive up'));
  C.kb_rdl=Object.assign({db:'kb2', grip:'lat', props:[], A:{hip:[119,95,0], t:180, n:0, aN:[15,15,5,5], lN:FT(122)}, B:{hip:[95,100,0], t:120, n:6, aN:[-3,-3,5,5]}}, T(3,1.2,.35,.3,'Hips back','Drive hips'));
  C.kb_single_leg_rdl=Object.assign({db:'kbf', grip:'neut', nf:'leg', props:[], A:{hip:[120,94,0], t:180, tw:0, n:0, aN:[-2,4,14,10], aF:[2,2,8,8], lN:FT(122,8), lF:[-4,-6,95,2]}, B:{hip:[114,96,0], t:101, n:-6, tw:-3, aN:[20,24,22,16], aF:[-1,-1,8,8], lF:[-83,-85,0,2]}}, T(2,1,.35,.3,'Hinge','Stand'));
  const PRS=(o)=>[Object.assign({hip:[118,94.5,0], t:180, n:0, sh:0, kr:1, rl:0, aN:{to:[132,55,14],pole:[.2,1,.5]}, aF:[4,12,16,12], lN:FT(121,12)},o), {sh:1, aN:{to:[131,30,21],pole:[.1,.9,.8]}}, {sh:3, aN:{to:[126,8,22],pole:[.1,.5,1]}}, {sh:4.5, t:179, aN:OH()}];
  C.kb_single_arm_ohp=Object.assign({},KB1,{best:'front', keys:PRS()}, T(1,2,.4,.35,'Press','Lower','Lock out'));
  C.kb_clean_press=Object.assign({},KB1,{stepU:[0,1], keys:[...CLEAN,...PRS().slice(1)]}, {tAB:2.1,tBA:2.2,hA:.2,hB:.5,lAB:'Clean, then press',lB:'Lock out',lBA:'Lower to the hinge'});
  // a short dip, then the legs send it up
  C.kb_push_press=Object.assign({},KB1,{keys:[PRS()[0], {hip:[115,101,0], t:177, aN:{to:[131,61,14],pole:[.2,1,.5]}}, {hip:[119,93,0], t:180, sh:1, aN:{to:[131,36,20],pole:[.1,.9,.8]}}, {hip:[118.5,94,0], sh:3, aN:{to:[126,8,22],pole:[.1,.5,1]}}, {hip:[118,94.5,0], sh:4.5, t:179, aN:OH()}]}, {tAB:1.15,tBA:1.9,hA:.35,hB:.45,lAB:'Dip and drive',lB:'Lock out',lBA:'Lower'});
  // flat back over two bells: the near one rows, the far one presses into the floor
  C.kb_gorilla_row=Object.assign({db:'kb2', grip:'neut', nf:'arm', toe:20, noLift:1, props:[], A:{hip:[92,116,0], t:112, n:4, tw:-5, aN:{to:[134,162,12],pole:[-1,-.4,.6]}, aF:{to:[134,162,12],pole:[-1,-.4,.4]}, lN:{to:[121,176,33],k:1,f:90,kz:.75}}, B:{tw:13, sh:-1, aN:{to:[116,128,10],pole:[-1,-.9,.1]}}}, T(1,2,.3,.45,'Row','Lower','Squeeze'));

/* ==================== bands ==================== */
  const POST=(x,y,z,top)=>({b:'post',x,y,z,top}), BW=(p)=>({path:p,k:'band',wrap:1});
  C.band_face_pull=Object.assign({db:'none', hold:1, grip:'neut', palm:'in', v2:'back', props:[POST(206,42)], lines:[{a:[204,42,-1],b:'H-1',k:'band'},{a:[204,42,1],b:'H1',k:'band'}], A:{hip:[112,95,0], t:177, n:0, aN:{to:[164,46,6],pole:[0,0,1]}, lN:FT(116,12)}, B:{t:181, n:2, sh:-1, aN:{to:[126,34,21],pole:[-.3,-.25,1]}}}, T(1,2,.3,.6,'Pull','Return','Squeeze'));
  // elbow pinned to the side: only the forearm swings out, like a door
  C.band_external_rotation=Object.assign({db:'none', hold:'near', grip:'z', nf:'arm', best:'front', props:[POST(126,76,74,40)], lines:[{path:[[126,76,72],'H-1'],k:'band',wrap:1}], keys:[0,1,2,3].map(i=>{ const a=(-52+92*i/3)*D2R; return {hip:[118,94.5,0], t:180, n:0, tw:0, aN:{to:[r1(118+26.5*Math.cos(a)),75.5,r1(21+26.5*Math.sin(a))],pole:[-.4,1,.12]}, aF:{to:'hip',off:[1,-6,20],e:-1,el:1.2}, lN:FT(121,12)}; })}, T(1.6,2,.35,.4,'Open','Return'));
  C.band_chest_press=Object.assign({db:'none', hold:1, palm:'away', grip:'lat', props:[], lines:[BW(['H-1',{bk:.74},'H1'])], A:{hip:[114,95.5,0], t:177, n:0, sh:0, aN:{to:[139,62,26],pole:[-.7,.6,.8]}, lN:FT(132,10), lF:{to:[96,172,10],k:1,f:62}}, B:{hip:[115,95.5,0], t:174, n:-2, aN:{to:[168,54,17],pole:[-.4,.7,.7]}}}, T(1,2,.35,.4,'Press','Return','Squeeze'));
  C.band_lat_pulldown=Object.assign({db:'none', hold:1, palm:'away', grip:'lat', v2:'back', props:[{b:'mat',x:66,w:62},POST(166,-8,0,-14)], lines:[{a:[164,-8,-1.5],b:'H-1',k:'band'},{a:[164,-8,1.5],b:'H1',k:'band'}], toes:'free', A:{hip:[108,133.5,0], t:177, n:0, sh:4, cv:0, aN:{to:[127,33,24],pole:[0,0,1]}, lN:[2,-92,-96,2]}, B:{t:184, n:2, sh:-1, cv:-5, aN:{to:[122,82,30],pole:[-.4,.9,.9]}}}, T(1,2,.35,.5,'Pull down','Let up','Squeeze'));
  C.band_triceps_pushdown=Object.assign({db:'none', hold:1, grip:'neut', palm:'in', props:[POST(162,4,0,-4)], lines:[{a:[160,4,-1.5],b:'H-1',k:'band'},{a:[160,4,1.5],b:'H1',k:'band'}], A:{hip:[116,95,0], t:174, n:0, aN:{to:[142,64,13],pole:[-.8,.7,.3]}, lN:FT(121,11)}, B:{n:-2, aN:{to:[135,103,16],pole:[-.9,.3,.3]}}}, T(1,2,.35,.45,'Press down','Let up','Squeeze'));
  C.band_pallof_press=Object.assign({db:'none', hold:1, grip:'neut', palm:'in', props:[POST(136,62,74,40)], lines:[{path:[[136,62,72],'Hc'],k:'band',wrap:1}], A:{hip:[118,95,0], t:180, n:0, aN:{to:[139,66,4],pole:[-.3,1,1]}, lN:FT(121,15)}, B:{hip:[118,96,1.2], n:-2, aN:{to:[170,62,4],pole:[-.2,1,.5]}}}, T(1,1,.3,2,'Press out','Return','Hold'));
  C.band_woodchopper=Object.assign({db:'none', hold:1, grip:'neut', palm:'in', best:'front', props:[POST(126,14,72,4)], lines:[{path:[[126,14,70],'Hc'],k:'band',wrap:1}], keys:chopKeys({hip:[118,96,0], t:178, n:2, cv:0, tw:-30, lN:FT(121,16)},CHOP,{hip:[116,102,0], t:166, n:-4, cv:10, tw:30})}, T(1,2,.35,.4,'Chop','Return'));
  // the loop runs from under the feet, up the front of the body, and across the upper back
  C.band_good_morning=Object.assign({db:'none', props:[], lines:[BW(['U-1',{r:'S-1',o:[4,-2,5]},{bk:.93},{r:'S1',o:[4,-2,-5]},'U1'])], A:{hip:[118,94,0], t:180, n:0, aN:{rel:[12,8,17],pole:[.1,1,.8]}, lN:FT(121,11)}, B:{hip:[96,99,0], t:130, n:8}}, T(2,1,.35,.3,'Hips back','Stand'));
  C.band_glute_bridge=Object.assign({db:'none', props:[], lines:[BW([{r:'K-1',o:[-5,4,0]},{r:'K1',o:[-5,4,0]}]),{a:'K-1',b:'K1',k:'band'}], A:{hip:[112,168,0], t:275, n:-8, aN:{to:[119,177,30],pole:[0,.2,1],flat:1}, lN:{to:[156,176,14],k:1,f:90,kz:.4}}, B:{hip:[107,150,0], t:295, n:-28, lN:{to:[156,176,14],k:1,f:90,kz:.5}}}, T(1,2,.3,.9,'Lift','Lower','Squeeze'));
  C.band_standing_ham_curl=Object.assign({db:'none', nf:'leg', toes:'free', props:[{b:'wall',x:166}], lines:[{a:'A-1',b:{r:'A1',o:[-3,0,0]},k:'band',r:1.3},{a:{r:'A-1',o:[2,2,0]},b:{r:'A1',o:[1,2,0]},k:'band',r:1.3}], A:{hip:[120,94,0], t:176, n:0, aN:{to:[164.4,58,18],pole:[-.3,1,.5],flat:1,fd:[0,-1,0],bn:[-1,0,0]}, lN:[-3,-9,78,1], lF:FT(122,8)}, B:{lN:[-7,-106,-96,1], n:-2}}, T(1,2,.35,.5,'Curl','Lower','Squeeze'));
  return C; })();
setClips(ANIM_SKILLS_KB);
