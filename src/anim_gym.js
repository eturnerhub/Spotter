/* ---------- Pack A gym animations ----------
   The 3D figure clip for every Commercial Gym move in data_gym.js, keyed by the same exercise id. Same rig and units as the
   poses in data.js and data_more.js (fig3d.js: x forward, y down, floor GY 181, bench top BT 146; standing hip [118,94];
   lying on a flat bench hip [118,134] t 272). Each clip is A (start) to B (end of the working phase), with M or keys
   where the path curves; tAB and tBA follow the move's tempo. Built after every data file (build.py), so core.js sees a
   real clip and never stubs these moves with the no-animation card.
   Gym kit is drawn from a few plain pieces: benches, tilted pads (b:'tilt'), blocks and cable towers (z puts them off to
   one side), pulleys, and lines for cables, metal bars, plates and pads (k: cable, bar, plate, pad). Nothing loads from
   outside the page. */
const AH={};   // the helpers below, shared with the other clip files
const ANIM_GYM=(()=>{
  const GY=181, BT=146;   // floor and bench top (the same numbers as fig3d.js, which loads after the data)
  // the pieces most clips share
  const FT=(x,z,f)=>({to:[x,176,z==null?10:z],k:1,f:f==null?90:f});               // a foot flat on the floor
  const STAND={hip:[118,94], t:180, n:0, lN:FT(121)};
  const SEAT=(x,len,y)=>({b:'tilt',x,y:y||BT,len,ang:90,post:[.5]});                // a flat seat pad, top at y
  const BACKV=(x,top,bot)=>({b:'tilt',x,y:top,len:(bot||BT)-top,ang:0});              // an upright back pad, its face at x
  const RAIL=(x,z,top)=>({b:'blk',x,w:4,y:top||14,h:GY-(top||14),d:2,z});            // a Smith machine or frame upright
  const TOWER=(x,y,z,top)=>({b:'cable',x,y,z,top:top==null?6:top});                   // a cable tower, pulley at y, off to side z
  // the loaded end of a landmine: a plate and collar on the bar a little way down from the hand
  const LM=(p,h)=>[bar(p,h,1.5), {a:{r:h,at:p,d:9},b:{r:h,at:p,d:12.4},k:'plate',r:11}, {a:{r:h,at:p,d:0},b:{r:h,at:p,d:14.4},k:'bar',r:2}];
  const cab=(a,b)=>({a,b,k:'cable'}), bar=(a,b,r)=>({a,b,k:'bar',r}), pad=(a,b,r)=>({a,b,k:'pad',r});
  const arm=(p,h)=>({a:p,b:h,k:'bar',r:2.2});                                          // a machine's lever arm, pivot to hand
  const T=(a,b,ha,hb,la,lb,lab)=>Object.assign({tAB:a,tBA:b,hA:ha,hB:hb,lAB:la,lBA:lb},lab?{lB:lab}:{});
  /* ---- smooth hand paths ----
     A hand target moving in a straight line can pass close to the shoulder or out of reach, folding or snapping the elbow.
     sweep() spaces targets round the shoulder at an even radius instead (SHO: the shoulder in 'to' units, z counted outward,
     from the hip and torso angle), and keysAlong() makes keyframes from them, easing any body changes (hip, t, n, sh) in
     along the way, so the whole body moves with the arms rather than holding still while they work. */
  const D2R=Math.PI/180, vadd=(a,b)=>a.map((v,i)=>v+b[i]), vsub=(a,b)=>a.map((v,i)=>v-b[i]), vmul=(a,k)=>a.map(v=>v*k), vlen=a=>Math.hypot(...a), r1=v=>Math.round(v*10)/10;
  const SHO=(hip,t)=>[hip[0]+47.4*Math.sin(t*D2R), hip[1]+47.4*Math.cos(t*D2R), 17.8];
  function sweep(sh,a,b,n,bulge){ const da=vsub(a,sh), db=vsub(b,sh), ra=vlen(da), rb=vlen(db), ua=vmul(da,1/ra), ub=vmul(db,1/rb);
    const om=Math.acos(Math.max(-1,Math.min(1,ua[0]*ub[0]+ua[1]*ub[1]+ua[2]*ub[2]))), so=Math.sin(om);
    return Array.from({length:n+1},(_,i)=>{ const k=i/n, d= so<1e-4? ua: vadd(vmul(ua,Math.sin((1-k)*om)/so),vmul(ub,Math.sin(k*om)/so));
      return vadd(sh,vmul(d,ra+(rb-ra)*k+(bulge||0)*Math.sin(k*Math.PI))).map(r1); }); }
  const mixN=(a,b,k)=> Array.isArray(b)? b.map((v,i)=>r1((a&&a[i]!=null?a[i]:v)+(v-(a&&a[i]!=null?a[i]:v))*k)): r1((a==null?b:a)+(b-(a==null?b:a))*k);
  function keysAlong(A,pts,pole,B){ const n=pts.length-1;
    return pts.map((p,i)=>{ const P= i? {}: Object.assign({},A); P.aN={to:p,pole}; if(A.aF) P.aF=A.aF;
      if(B) for(const f of Object.keys(B)) P[f]=mixN(A[f],B[f],i/n); return P; }); }
  // a woodchopper: both hands on one handle along a path in front of the body (z: where the handle is, + toward the far side)
  function chopKeys(A,pts,B){ const n=pts.length-1, pole=[0,1,.5];
    return pts.map((p,i)=>{ const P= i? {}: Object.assign({},A); P.aN={to:[p[0],p[1],4-p[2]],pole}; P.aF={to:[p[0],p[1],p[2]+4],pole};
      for(const f of Object.keys(B)) P[f]=mixN(A[f],B[f],i/n); return P; }); }
  const CHOP=[[142,28,34],[152,45,24],[160,64,8],[158,81,-6],[152,93,-18]];   // hand path of a high to low chop
  // a rope handle: the cable ends in a knot in front of the hands, and two strands run from it to the fists
  const ROPE=(p,d)=>{ const knot={r:'Hc',at:p,d}; return [cab(p,knot), {a:knot,b:'H-1',k:'rope'}, {a:knot,b:'H1',k:'rope'}]; };
  // a 45 degree sled: a foot plate under both soles (from lo to hi along it, measured from the balls of the feet) and its two rails
  const SLED=(hi,lo)=>{ const k=.7071, pt=(q,z)=>({r:'Bc',o:[k*q+2.6,k*q-2.6,z||0]}); return [{a:pt(hi),b:pt(lo),k:'slab',w:20,th:3.2}, bar([134,130,-28],[198,66,-28],1.4), bar([134,130,28],[198,66,28],1.4), bar(pt((hi+lo)/2,-28),pt((hi+lo)/2,28),1.4)]; };
  // the ab wheel: from the knees, the hips and trunk glide out while the straight arms tilt just enough to keep the wheel on the floor
  function wheelKeys(n){ return Array.from({length:n+1},(_,i)=>{ const k=i/n, q=-4+44*k, hip=[112+42*Math.sin(q*D2R),175.5-42*Math.cos(q*D2R)], t=112-14*k, sy=hip[1]+47.4*Math.cos(t*D2R);
    const a=Math.acos(Math.max(-1,Math.min(1,(172-sy)/57)))/D2R; return {hip:hip.map(r1), t:r1(t), n:r1(-8+4*k), cv:r1(12-6*k), aN:[r1(a),r1(a),-11,-11], lN:[r1(-q),-90,-94,2]}; }); }
  Object.assign(AH,{GY,BT,FT,STAND,SEAT,BACKV,RAIL,TOWER,cab,bar,pad,arm,T,D2R,vadd,vsub,vmul,vlen,r1,SHO,sweep,mixN,keysAlong,chopKeys,CHOP,ROPE,SLED,wheelKeys});
  const C={

/* ==================== chest ==================== */
// 30° incline bench: seat, then a back pad rising behind it; the bar comes down to the upper chest and presses straight up
bb_incline_bench:Object.assign({palm:'away', yaw:-8, pitch:18, db:'bar',
  props:[SEAT(110,36), {b:'tilt',x:110,y:BT,len:78,ang:240,f:-1,post:[.62]}],
  A:{hip:[112,134], t:240, n:4, aN:{to:[74,58,27],pole:[.3,1,1]}, lN:FT(160,15)},
  B:{t:238, n:7, aN:{to:[85,97,27],pole:[.3,1,1]}}}, T(2,1,.4,.2,'Lower','Press')),
smith_incline_press:Object.assign({palm:'away', yaw:-8, pitch:18, db:'bar',
  props:[SEAT(110,36), {b:'tilt',x:110,y:BT,len:78,ang:240,f:-1,post:[.62]}, RAIL(80,-50), RAIL(80,50), {b:'blk',x:78,w:8,y:10,h:5,d:52}],
  A:{hip:[112,134], t:240, n:4, aN:{to:[82,57,27],pole:[.3,1,1]}, lN:FT(160,15)},
  B:{t:238, n:7, aN:{to:[83,96,27],pole:[.3,1,1]}}}, T(2,1,.4,.2,'Lower','Press')),
// seated machine press: hands start by the chest and press straight forward; the machine's arms swing from above
mach_chest_press:Object.assign({palm:'away', grip:'neut', db:'none',
  props:[SEAT(96,38), BACKV(94,52)],
  // the levers pivot low in front, outside the legs, and swing the handles forward
  lines:[arm([140,174,-37],'H-1'), arm([140,174,37],'H1')],
  A:{hip:[108,134], t:184, n:0, aN:{to:[122,98,27],pole:[-.4,.7,.7]}, lN:FT(150,12)},
  B:{t:185, n:3, aN:{to:[156,95,23],pole:[-.4,.7,.7]}}}, T(1,2,.3,.4,'Press','Return')),
// plate-loaded incline: back reclined, hands press up and in along a converging arc
plate_incline_press:Object.assign({palm:'away', grip:'neut', db:'none',
  props:[SEAT(100,40), {b:'tilt',x:100,y:BT,len:76,ang:205,f:-1}],
  lines:[arm([84,154,-55],'H-1'), arm([84,154,55],'H1')],
  A:{hip:[111,134], t:206, n:4, aN:{to:[138,72,20],pole:[-.4,.7,.7]}, lN:FT(152,12)},
  B:{t:205, n:2, aN:{to:[112,92,30],pole:[-.4,.7,.7]}}}, T(2,1,.4,.2,'Lower','Press')),
// pec deck: seated tall, elbows soft, the handles open wide and hug together in front of the chest
pec_deck_fly:Object.assign({grip:'neut', hfb:'t', db:'none',
  props:[SEAT(96,38), BACKV(94,52)],
  lines:[arm([102,30,-26],'H-1'), arm([102,30,26],'H1')],
  keys:keysAlong({hip:[106,134], t:182, n:0, sh:0, lN:FT(150,12)}, sweep(SHO([106,134],182),[108,90,62],[150,92,8],4), [-.4,.8,.5], {t:180, n:3, sh:-1})}, T(1,2,.3,.4,'Squeeze','Open')),
// cable flies: two towers out to the sides; seated mid, standing high to low, standing low to high
cable_fly_mid:Object.assign({grip:'neut', hfb:'t', db:'none', best:'front',
  props:[{b:'bench',x:80,w:50}, TOWER(100,88,-66), TOWER(100,88,66)],
  lines:[cab([100,88,-63],'H-1'), cab([100,88,63],'H1')],
  keys:keysAlong({hip:[104,134], t:182, n:0, sh:0, lN:FT(148,12)}, sweep(SHO([104,134],182),[108,90,62],[150,92,8],4), [-.4,.8,.5], {t:180, n:3, sh:-1})}, T(1,2,.3,.4,'Squeeze','Open')),
cable_fly_high_low:Object.assign({grip:'neut', hfb:'t', db:'none', best:'front',
  props:[TOWER(110,10,-66,0), TOWER(110,10,66,0)],
  lines:[cab([110,10,-63],'H-1'), cab([110,10,63],'H1')],
  keys:keysAlong({hip:[114,96], t:172, n:-2, lN:FT(134,10), lF:FT(96,10)}, sweep(SHO([114,96],172),[116,30,58],[144,92,8],4), [-.4,.6,.6], {hip:[115,97], t:168, n:-6})}, T(1,2,.3,.4,'Squeeze','Open')),
cable_fly_low_high:Object.assign({grip:'neut', hfb:'t', palm:'a', db:'none', best:'front',
  props:[TOWER(110,164,-66), TOWER(110,164,66)],
  lines:[cab([110,164,-63],'H-1'), cab([110,164,63],'H1')],
  keys:keysAlong({hip:[116,95], t:178, n:0, lN:FT(134,10), lF:FT(100,10)}, sweep(SHO([116,95],178),[116,92,50],[160,34,8],4), [-.4,.5,.6], {t:182, n:3})}, T(1,2,.3,.4,'Lift','Lower')),
// dips: parallel bars at the sides; forward lean; the assisted version kneels on a pad on a lever
assisted_chest_dip:Object.assign({grip:'neut', db:'none', v2:'back',
  props:[{b:'blk',x:92,w:46,y:78,h:4,d:2,z:-25}, {b:'blk',x:92,w:46,y:78,h:4,d:2,z:25}, RAIL(134,-25,78), RAIL(134,25,78)],
  lines:[pad({r:'K-1',o:[-6,6,-4]},{r:'K1',o:[-6,6,4]},4), arm([60,176,0],{r:'K-1',o:[-6,8,10]})],
  A:{hip:[114,68.5], t:166, n:-4, sh:0, aN:{to:[118,76,25],pole:[-1,0,.2]}, lN:[4,272,270,3]},
  B:{hip:[106,96], t:156, n:-8, sh:3, aN:{to:[118,76,25],pole:[-1,-.2,.3]}}}, T(2,1,.3,.2,'Lower','Press up')),
weighted_chest_dip:Object.assign({grip:'neut', db:'none', v2:'back', toes:'free',
  props:[{b:'blk',x:92,w:46,y:78,h:4,d:2,z:-25}, {b:'blk',x:92,w:46,y:78,h:4,d:2,z:25}, RAIL(134,-25,78), RAIL(134,25,78)],
  lines:[cab({r:'hip',o:[9,2,0]},{r:'hip',o:[8,30,0]}), {a:{r:'hip',o:[6,36,0]},b:{r:'hip',o:[10,36,0]},k:'plate',r:7}],
  A:{hip:[114,68.5], t:166, n:-4, sh:0, aN:{to:[118,76,25],pole:[-1,0,.2]}, lN:[6,290,250,3]},
  B:{hip:[106,96], t:156, n:-8, sh:3, aN:{to:[118,76,25],pole:[-1,-.2,.3]}}}, T(2,1,.3,.2,'Lower','Press up')),
// decline bench: head lower than the hips, knees hooked over a roller
db_decline_press:Object.assign({palm:'away', yaw:-8, pitch:20, db:'pair', grip:'lat',
  props:[{b:'tilt',x:150,y:128,len:108,ang:288,f:-1,post:[.15,.8]}, {b:'blk',x:187,w:4,y:140,h:41,d:3}],
  lines:[pad({r:'A-1',o:[8,-9,-7]},{r:'A1',o:[8,-9,7]},3.4)],   // the shins hook under a roller
  A:{hip:[136,120], t:288, n:-4, cv:-8, aN:{to:[94,80,18],pole:[.5,.1,.6]}, lN:{to:[180,150,12],k:1,f:128}},
  M:{n:-3, aN:{to:[99,100,33],pole:[.42,.6,.35]}},
  B:{n:-5, aN:{to:[104,120,38],pole:[.35,1,.15]}}}, T(2,1,.4,.2,'Lower','Press')),
// landmine: the bar rises from a floor pivot in front to both hands at the chest; the press follows its arc
landmine_chest_press:Object.assign({palm:'in', grip:'neut', db:'handle',
  props:[{b:'blk',x:236,w:8,y:174,h:7,d:8}],
  lines:LM([240,176,0],'Hc'),
  A:{hip:[110,96], t:174, n:0, aN:{to:[130,76,6],pole:[-.4,1,.6]}, lN:FT(130,10), lF:FT(92,10)},
  B:{hip:[112,97], t:170, n:-2, aN:{to:[160,50,6],pole:[-.2,1,.4]}}}, T(1,2,.3,.4,'Press','Lower')),

/* ==================== back & lats ==================== */
lat_pulldown_neutral:Object.assign({palm:'in', grip:'neut', v2:'back', db:'handle',
  props:[{b:'bench',x:76,w:66},{b:'blk',x:118,w:20,y:117,h:7,d:20},{b:'cable',x:166,y:-6,top:-12},{b:'pulley',x:122,y:-6}],
  lines:[cab([166,-6,0],[122,-6,0]), cab([122,-6,0],'Hc')],
  A:{hip:[110,135], t:183, n:5, sh:4, cv:3, aN:[162,168,8,10], lN:FT(150,11)},
  B:{t:190, n:-3, sh:-1, cv:-5, aN:[10,150,8,30]}}, T(1,2,.3,.4,'Pull down','Let up','Squeeze')),
// half-kneeling, one arm reaching up to a high pulley and pulling the elbow down to the hip
cable_pulldown_sa:Object.assign({palm:'in', grip:'neut', db:'none', nf:'arm', v2:'back',
  props:[{b:'cable',x:176,y:2,top:-6}],
  lines:[cab([172,2,0],'H-1')],
  A:{hip:[110,134], t:177, n:4, sh:4, tw:-10, rl:-4, aN:[158,165,4,4], aF:{to:[134,117,13],pole:[-1,0,.5]}, lN:[6,272,262,3], lF:FT(150,11)},
  B:{t:184, n:-2, sh:-1, tw:9, rl:5, aN:[-6,150,10,10]}}, T(1,2,.3,.4,'Pull down','Let up','Squeeze')),
// straight arms sweep the bar from overhead down to the thighs
straight_arm_pulldown:Object.assign({palm:'away', db:'lbar',
  props:[{b:'cable',x:206,y:10,top:0}],
  lines:[cab([202,10,0],'Hc')],
  A:{hip:[110,96], t:162, n:-4, sh:3, cv:0, aN:[118,124,10,10], lN:FT(124,10)},
  B:{t:170, n:-9, sh:-1, cv:4, aN:[17,20,10,10]}}, T(1,2,.3,.4,'Sweep down','Return','Squeeze')),
// assisted pull-up: kneeling on a pad that rides on a lever
assisted_pull_up:Object.assign({v2:'back', db:'none',
  props:[{b:'pbar',x:120,y:-20}],
  lines:[pad({r:'K-1',o:[-8,6,-4]},{r:'K1',o:[-8,6,4]},4), bar([60,176,0],{r:'K-1',o:[-8,8,10]})],
  A:{hip:[118,84], t:182, n:2, sh:4, aN:{to:[120,-20,24],pole:[0,.3,1]}, lN:[4,274,270,3]},
  B:{hip:[118,48], t:186, n:6, sh:-2, aN:{to:[120,-20,24],pole:[0,.7,1]}}}, T(1,2,.4,.3,'Pull up','Lower')),
weighted_pull_up:Object.assign({v2:'back', db:'none', toes:'free',
  props:[{b:'pbar',x:120,y:-20}],
  lines:[cab({r:'hip',o:[9,2,0]},{r:'hip',o:[10,30,0]}), {a:{r:'hip',o:[8,37,0]},b:{r:'hip',o:[12,37,0]},k:'plate',r:7}],
  A:{hip:[118,84], t:182, n:2, sh:4, aN:{to:[120,-20,24],pole:[0,.3,1]}, lN:[8,-26,40,4]},
  B:{hip:[118,46], t:186, n:6, sh:-2, aN:{to:[120,-20,24],pole:[0,.7,1]}}}, T(1,2,.4,.3,'Pull up','Lower')),
cable_row_wide:Object.assign({palm:'away', v2:'back', db:'lbar',
  props:[{b:'bench',x:62,w:80},{b:'blk',x:171,w:8,y:132,h:40,d:16},{b:'cable',x:220,y:150,top:110}],
  lines:[cab([216,150,0],'Hc')],
  A:{hip:[96,134], t:170, n:0, sh:1, cv:12, aN:{to:[150,104,24],pole:[-.4,.4,1]}, lN:{to:[164,150,10],k:1,f:178}},
  B:{t:183, n:0, sh:-1, cv:-5, aN:{to:[121,106,26],pole:[-.4,.4,1]}}}, T(1,2,.3,.6,'Pull','Return','Squeeze')),
// chest-supported machine row: chest on an upright pad, handles on arms that swing from above
mach_chest_row:Object.assign({palm:'in', grip:'neut', v2:'back', db:'none',
  props:[SEAT(88,36), {b:'tilt',x:128,y:68,len:52,ang:0,f:-1}],
  lines:[arm([148,32,-24],'H-1'), arm([148,32,24],'H1')],
  A:{hip:[104,134], t:174, n:0, sh:2, aN:{to:[156,96,18],pole:[-.5,.6,.5]}, lN:FT(140,12)},
  B:{t:178, n:2, sh:-1, aN:{to:[118,100,22],pole:[-.5,.6,.5]}}}, T(1,2,.3,.6,'Pull','Return','Squeeze')),
// T-bar chest-supported: lying face down on an angled pad, rowing a lever handle up from straight arms
tbar_chest_row:Object.assign({palm:'away', v2:'back', db:'lbar',
  props:[{b:'tilt',x:107,y:138,len:62,ang:130,post:[.35]}, {b:'blk',x:34,w:40,y:179,h:2,d:20}],
  lines:[bar([214,170,0],'Hc',1.6)],
  A:{hip:[108,118], t:130, n:8, sh:2, cv:3, aN:{to:[151,137,18],pole:[-1,-.6,.35]}, lN:FT(53,10,84)},
  B:{n:11, sh:-1, cv:-4, aN:{to:[140,119,20],pole:[-1,-.6,.35]}}}, T(1,2,.3,.6,'Pull','Lower','Squeeze')),
bb_pendlay_row:Object.assign({noLift:1, v2:'back', db:'bar',
  // the bar rises close to straight up over the feet, clearing the knees, then curls in to the belly
  keys:keysAlong({hip:[86,112], t:98, n:12, lN:FT(120,10)}, [[127,160,21],[126,146,21],[122,134,22],[116,127,22],[111,124,22]], [-1,-.6,.3], {hip:[85,111], t:101, n:15})}, T(.9,1.2,.4,.2,'Row','Lower to floor')),
cable_row_sa:Object.assign({palm:'in', grip:'neut', v2:'back', db:'none', nf:'arm',
  props:[{b:'bench',x:62,w:80},{b:'blk',x:171,w:8,y:132,h:40,d:16},{b:'cable',x:220,y:150,top:110}],
  lines:[{path:[[216,150,0],'H-1'],k:'cable',wrap:1}],
  // the free hand rests on its thigh; the chest reaches with the cable, then turns as the elbow comes back
  A:{hip:[96,134], t:171, n:0, sh:1, cv:10, tw:-10, aN:{to:[152,107,11],pole:[-.5,.6,.5]}, aF:{to:[126,114.5,12],pole:[-.4,.2,1]}, lN:{to:[164,150,10],k:1,f:178}},
  B:{t:181, n:0, sh:-1, cv:-4, tw:12, aN:{to:[113,108,21],pole:[-.5,.6,.5]}}}, T(1,2,.3,.6,'Pull','Return','Squeeze')),
// Meadows row: staggered and hinged, the near hand rows the end of a landmine bar; the far forearm rests on the front thigh
landmine_meadows_row:Object.assign({noLift:1, palm:'away', db:'none', nf:'arm', v2:'back',
  props:[{b:'blk',x:262,w:8,y:174,h:7,d:8,z:-8}],
  lines:LM([266,176,-8],'H-1'),
  A:{hip:[96,100], t:112, n:8, tw:-7, aN:[4,4,6,6], aF:{to:[136,118,12],pole:[0,1,.3]}, lN:FT(84,12), lF:FT(140,10)},
  B:{t:114, n:9, tw:9, aN:[-106,-6,8,6]}}, T(1,2,.3,.4,'Row','Lower','Squeeze')),
reverse_pec_deck:Object.assign({grip:'neut', hfb:'t', v2:'back', db:'none',
  props:[SEAT(88,36), {b:'tilt',x:128,y:68,len:52,ang:0,f:-1}],
  lines:[arm([140,28,-24],'H-1'), arm([140,28,24],'H1')],
  keys:keysAlong({hip:[104,134], t:176, n:0, sh:0, lN:FT(140,12)}, sweep(SHO([104,134],176),[156,90,12],[112,92,68],4), [0,1,.4], {t:178, n:2, sh:-1})}, T(1,2,.3,.4,'Open','Return','Squeeze')),
// 45° back extension: thighs on the angled pad, heels under the roller; hinge down, then lift to a straight line
back_ext_45:Object.assign({noLift:1, db:'none', v2:'back',
  props:[{b:'tilt',x:125,y:106,len:25,ang:315,f:-1,th:8,post:[.7]}, {b:'tilt',x:68.4,y:156.6,len:20,ang:45,th:5,post:[.4]}, {b:'blk',x:52,w:40,y:177,h:4,d:16}],
  lines:[pad([68,142,-12],[68,142,12],3.4)],
  A:{hip:[125,92], t:135, n:-2, cv:-3, aN:{rel:[15,12,5],e:-1,el:.8}, lN:{to:[67.7,149.3,8],k:1,f:45}},
  B:{t:34, n:-8, cv:16}}, T(2,1,.4,.3,'Hinge down','Lift')),

/* ==================== shoulders ==================== */
bb_seated_ohp:Object.assign({palm:'away', best:'front', db:'bar',
  props:[SEAT(94,40), BACKV(92,56)],
  A:{hip:[104,134], t:180, n:0, sh:0, aN:{to:[117,86,22],pole:[.4,.7,.6]}, lN:FT(148,12)},
  M:{t:182, n:8, sh:1, aN:{to:[122,56,22],pole:[.4,.7,.6]}},
  B:{t:180, n:0, sh:3, aN:{to:[107,31,22],pole:[.4,.7,.6]}}}, T(1,2,.3,.3,'Press','Lower')),
mach_shoulder_press:Object.assign({palm:'away', grip:'neut', best:'front', db:'none',
  props:[SEAT(94,40), BACKV(92,40)],
  lines:[arm([86,108,-40],'H-1'), arm([86,108,40],'H1')],
  A:{hip:[104,134], t:180, n:0, sh:0, aN:{to:[110,82,28],pole:[.5,.8,.6]}, lN:FT(148,12)},
  B:{t:182, n:-2, sh:3, aN:{to:[109,37,23],pole:[.5,.8,.6]}}}, T(1,2,.3,.3,'Press','Lower')),
smith_ohp:Object.assign({palm:'away', best:'front', db:'bar',
  props:[SEAT(94,40), BACKV(92,56), RAIL(122,-50), RAIL(122,50), {b:'blk',x:120,w:8,y:2,h:5,d:52}],
  A:{hip:[104,134], t:180, n:0, sh:0, aN:{to:[124,84,22],pole:[.5,.8,.6]}, lN:FT(148,12)},
  M:{t:181, n:6, sh:1, aN:{to:[123,58,22],pole:[.5,.8,.6]}},
  B:{t:180, n:0, sh:3, aN:{to:[122,34,23],pole:[.5,.8,.6]}}}, T(1,2,.3,.3,'Press','Lower')),
// behind-the-back cable raise: low pulley on the far side and behind, the cable runs behind the hips to the near hand
cable_lat_raise_btb:Object.assign({grip:'neut', hfb:'a', best:'front', db:'none', nf:'arm',
  props:[TOWER(74,166,66)],
  // the cable runs behind the hips, round the body and never through it; the free hand sits on the hip
  lines:[{path:[[74,166,63],'H-1'],k:'cable',wrap:1,over:[-8,0,0]}],
  A:{hip:[118,94], t:180, n:0, sh:0, aN:[-7,-3,9,7], aF:{to:'hip',off:[1,-7,20],e:-1,el:1.2}, lN:FT(121)},
  B:{t:179, n:-2, sh:1.5, aN:[8,14,86,80]}}, T(1,2,.3,.4,'Raise','Lower')),
// machine lateral raise: forearms forward on the pads, the elbows lift out to shoulder height
mach_lat_raise:Object.assign({grip:'neut', best:'front', db:'none',
  props:[SEAT(94,40), BACKV(92,60)],
  // each lever turns about the shoulder from behind the seat; its pad sits on the outside of the upper arm by the elbow
  lines:[pad({r:'E-1',lc:[-12,0,8]},{r:'E-1',lc:[0,0,8]},3), pad({r:'E1',lc:[-12,0,8]},{r:'E1',lc:[0,0,8]},3),
    arm([86,88,-22],{r:'E-1',lc:[-6,-10,8]}), arm([86,88,22],{r:'E1',lc:[-6,-10,8]}), bar({r:'E-1',lc:[-6,-10,8]},{r:'E-1',lc:[-6,0,8]},1.8), bar({r:'E1',lc:[-6,-10,8]},{r:'E1',lc:[-6,0,8]},1.8)],
  A:{hip:[104,134], t:180, n:0, sh:0, aN:[0,88,12,0], lN:FT(148,12)},
  B:{n:-2, sh:1.5, aN:[0,88,84,0]}}, T(1,2,.3,.6,'Raise','Lower','Pause')),
// one hand on an upright, the other raises the dumbbell out to the side (the rig can't lean sideways, so it stays upright)
db_leaning_lat_raise:Object.assign({grip:'neut', hfb:'a', best:'front', db:'near', nf:'arm',
  props:[RAIL(122,60,14)],
  // feet by the upright, the body leans away from it on a long arm
  A:{hip:[118,95,9], t:180, n:0, sh:0, rl:15, aN:[2,6,3,2], aF:{to:[124,58,58],pole:[0,1,0]}, lN:FT(121,-15), lF:FT(121,29)},
  B:{n:-2, sh:1, rl:14, aN:[5,11,90,85]}}, T(1,2,.3,.4,'Raise','Lower')),
// Y-raise: low cables crossed in front of the thighs, arms sweep up and out into a Y
cable_y_raise:Object.assign({grip:'neut', hfb:'a', best:'front', db:'none',
  props:[TOWER(154,166,-62), TOWER(154,166,62)],
  lines:[cab([154,166,59],'H-1'), cab([154,166,-59],'H1')],
  A:{hip:[118,94], t:178, n:0, sh:0, cv:2, aN:[27,31,-13,-15], lN:FT(121)},
  B:{t:181, n:4, sh:3, cv:-4, aN:[168,168,-34,-34]}}, T(1,2,.3,.4,'Raise','Lower')),
// cross-cable rear delt fly: towers in front at eye height, hands start crossed and open out to the shoulder line
cable_rear_delt_fly:Object.assign({grip:'neut', hfb:'t', v2:'back', db:'none',
  props:[TOWER(182,40,-60), TOWER(182,40,60)],
  lines:[cab([182,40,57],'H-1'), cab([182,40,-57],'H1')],
  keys:keysAlong({hip:[118,94], t:179, n:0, sh:0, cv:4, lN:FT(121)}, sweep(SHO([118,94],180),[168,50,5],[124,50,70],4), [0,1,.6], {t:182, n:2, sh:-1, cv:-5})}, T(1,2,.3,.4,'Open','Return')),
landmine_press_sa:Object.assign({palm:'in', grip:'neut', db:'none', nf:'arm',
  props:[{b:'blk',x:246,w:8,y:174,h:7,d:8,z:-8}],
  lines:LM([250,176,-8],'H-1'),
  A:{hip:[112,134], t:178, n:0, tw:5, aN:[24,168,6,6], aF:{to:[126,120,14],pole:[-1,0,.4]}, lN:[6,272,262,3], lF:FT(152,11)},
  B:{t:173, n:-2, tw:-12, aN:[128,132,4,2]}}, T(1,2,.3,.4,'Press','Lower')),
bb_shrug:Object.assign({best:'front', db:'bar',
  A:{hip:[118,94], t:180, aN:[13,13,6,6], lN:FT(121), sh:0},
  B:{sh:7, t:179, n:-3}}, T(1,2,.3,1,'Shrug','Lower','Hold')),

/* ==================== quads & glutes ==================== */
// front squat: bar racked on the front of the shoulders, elbows high, torso stays tall
bb_front_squat:Object.assign({toe:18, db:'bar', palm:'a',
  A:{hip:[119,94], t:178, n:0, aN:{rel:[8.5,-6.5,22],pole:[1,1,0]}, lN:{to:[121,176,16],k:1,f:90,kz:.4}},
  B:{hip:[106,150], t:160, n:10, aN:{rel:[8.5,-6.5,22],pole:[1,.6,0]}}}, T(2,1,.4,.2,'Sit down','Drive up')),
// hack squat: back flat on a pad angled at 45°, the body slides down it as the knees bend
hack_squat:Object.assign({toe:14, db:'none', grip:'neut',
  props:[{b:'tilt',x:140,y:140.6,len:112,ang:225,f:-1,th:8,d:16,post:[.25,.72]}, {b:'blk',x:126,w:48,y:178,h:3,d:24}],
  // pads over the shoulders carry the sled; the hands hold the grips beside them
  lines:[pad({r:'S-1',o:[-12,-3.6,-1]},{r:'S-1',o:[-2,-13.6,-1]},3.4), pad({r:'S1',o:[-12,-3.6,1]},{r:'S1',o:[-2,-13.6,1]},3.4)],
  A:{hip:[120,104], t:225, n:6, aN:{rel:[19,4,23],pole:[.2,1,.5]}, lN:{to:[150,175,14],k:1,f:90,kz:.3}},
  B:{hip:[143,128], n:10}}, T(2,1,.4,.2,'Lower','Drive up')),
// 45° leg press: reclined in the seat, feet on a sled that runs up and away at 45°
leg_press_45:Object.assign({toe:12, db:'none', grip:'neut', toes:'free',
  props:[{b:'tilt',x:115.8,y:170.5,len:74,ang:232,f:-1,th:8,d:18,post:[.25,.75]}, {b:'blk',x:196,w:4,y:64,h:117,d:2,z:28}],
  // one foot plate rides up and down a pair of 45 degree rails
  lines:SLED(-9,18),
  A:{hip:[110,152], t:232, n:14, aN:{to:[122,150,26],pole:[0,1,.4]}, lN:{to:[164,98,13],k:1,f:225}},
  B:{t:231, n:17, lN:{to:[143,119,13],k:1,f:225}}}, T(2,1,.4,.2,'Lower','Press')),
smith_squat:Object.assign({toe:18, db:'barback',
  props:[RAIL(112,-50), RAIL(112,50), {b:'blk',x:110,w:8,y:8,h:5,d:52}],
  A:{hip:[119,95.5], t:178, n:0, aN:{rel:[-5,-1,39],pole:[-.35,1,.1]}, lN:{to:[128,176,16],k:1,f:90,kz:.4}},
  B:{hip:[108,150], t:160, n:9}}, T(2,1,.4,.2,'Sit down','Stand')),
// heels raised on a low wedge, a dumbbell held at the chest, torso tall and deep knees
heel_elev_squat:Object.assign({toe:18, db:'two', grip:'vert',
  props:[{b:'blk',x:108,w:16,y:176,h:5,d:22}],
  A:{hip:[119,92], t:178, aN:{rel:[19,12,4],e:-1,el:.35}, lN:{to:[121,172.6,15],k:1,f:70,kz:.4}},
  B:{hip:[106,150], t:164, n:7}}, T(2,1,.4,.2,'Sit down','Stand')),
// machine hip thrust: shoulders on the pad, a padded lever across the hips
mach_hip_thrust:Object.assign({db:'none',
  props:[{b:'benchEnd',x:50,w:36}],
  // a padded lever across the hips, hands resting on the ends of the pad
  lines:[pad({r:'hip',o:[4,-12.5,-20]},{r:'hip',o:[4,-12.5,20]},4), arm([182,150,-25],{r:'hip',o:[4,-12.5,-22]}), arm([182,150,25],{r:'hip',o:[4,-12.5,22]})],
  A:{hip:[126,166], t:229, n:-18, aN:{to:'hip',off:[2,-18,18],pole:[0,.4,1]}, lN:{to:[170,176,12],k:1,f:90}},
  B:{hip:[129,136], t:270, n:-25}}, T(1,2,.3,1,'Drive up','Lower','Squeeze')),
smith_bss:Object.assign({db:'barback', nf:'leg',
  props:[{b:'bench',x:10,w:60}, RAIL(110,-50), RAIL(110,50), {b:'blk',x:108,w:8,y:8,h:5,d:52}],
  A:{hip:[116,100], t:177, n:0, aN:{rel:[-5,-1,39],pole:[-.35,1,.1]}, lN:{to:[140,176,9],k:1,f:90}, lF:{to:[68,139,7],k:1,f:272}},
  B:{hip:[110,141.5], t:170, n:5}}, T(2,1,.3,.2,'Lower','Drive up')),
// pull-through: facing away from a low pulley, the rope comes between the legs; hips hinge back, then drive forward
cable_pull_through:Object.assign({noLift:1, db:'none', grip:'neut', palm:'in',
  props:[{b:'cable',x:40,y:166,top:110}],
  lines:ROPE([44,166,0],16),
  A:{hip:[96,100], t:114, n:12, aN:{to:[113,130,4],pole:[0,-.2,1]}, lN:{to:[118,176,19],k:1,f:90,kz:.4}},
  B:{hip:[118,95.5], t:181, n:0, aN:{to:[135.5,99,7],pole:[-.3,0,1]}}}, T(2,1,.3,.4,'Hinge back','Drive forward','Squeeze')),
// kickback: ankle strapped to a low pulley in front, hands on the frame, the working leg drives back
cable_glute_kickback:Object.assign({db:'none', nf:'leg', toes:'free',
  props:[{b:'cable',x:160,y:166,top:20}],
  lines:[cab([156,166,0],'A-1')],
  A:{hip:[116,96], t:170, n:-4, cv:0, aN:{to:[153,72,14],pole:[0,1,.3]}, lN:[2,2,96,2], lF:FT(118,10)},
  B:{hip:[117,96], t:164, n:-6, cv:-6, lN:[-36,-52,30,2]}}, T(1,2,.3,.6,'Kick back','Return','Squeeze')),
// abduction and adduction: seated, the pads on the knees swing them apart or together
mach_hip_abduction:Object.assign({db:'none', best:'front', grip:'neut',
  props:[SEAT(84,48), BACKV(82,60)],
  lines:[pad({r:'K-1',o:[-3,-6,-9]},{r:'K-1',o:[-3,8,-9]},3.4), pad({r:'K1',o:[-3,-6,9]},{r:'K1',o:[-3,8,9]},3.4), arm([116,168,0],{r:'K-1',o:[-3,10,-9]}), arm([116,168,0],{r:'K1',o:[-3,10,9]}), bar([92,142,-27],[106,142,-27],1.5), bar([92,142,27],[106,142,27],1.5)],
  A:{hip:[94,134], t:182, n:0, aN:{to:[99,139.5,27],pole:[-1,0,.3]}, lN:{to:[140,166,9],k:1,f:96,kz:.1}},
  B:{t:179, n:-3, lN:{to:[140,166,30],k:1,f:96,kz:1.6}}}, T(1,2,.3,.5,'Press out','Return','Pause')),
mach_hip_adduction:Object.assign({db:'none', best:'front', grip:'neut',
  props:[SEAT(84,48), BACKV(82,60)],
  lines:[pad({r:'K-1',o:[-3,-6,9]},{r:'K-1',o:[-3,8,9]},3.2), pad({r:'K1',o:[-3,-6,-9]},{r:'K1',o:[-3,8,-9]},3.2), arm([116,168,0],{r:'K-1',o:[-3,10,9]}), arm([116,168,0],{r:'K1',o:[-3,10,-9]}), bar([92,142,-27],[106,142,-27],1.5), bar([92,142,27],[106,142,27],1.5)],
  A:{hip:[94,134], t:182, n:0, aN:{to:[99,139.5,27],pole:[-1,0,.3]}, lN:{to:[140,166,30],k:1,f:96,kz:1.6}},
  B:{t:179, n:-3, lN:{to:[140,166,13],k:1,f:96,kz:.2}}}, T(1,2,.3,.5,'Squeeze in','Open','Pause')),

/* ==================== hamstrings & calves ==================== */
// trap bar: a frame around the lifter, handles at the sides, plates out wide; stand up between the handles
trap_bar_deadlift:Object.assign({noLift:1, db:'none', grip:'neut', palm:'in', best:'front',
  lines:[bar({r:'H-1',o:[-8,0,0]},{r:'H-1',o:[8,0,0]},1.4), bar({r:'H1',o:[-8,0,0]},{r:'H1',o:[8,0,0]},1.4),
    bar({r:'H-1',o:[-22,0,-7]},{r:'H-1',o:[22,0,-7]},1.4), bar({r:'H1',o:[-22,0,7]},{r:'H1',o:[22,0,7]},1.4),
    bar({r:'H-1',o:[22,0,-7]},{r:'H1',o:[22,0,7]},1.4), bar({r:'H-1',o:[-22,0,-7]},{r:'H1',o:[-22,0,7]},1.4),
    bar({r:'H-1',o:[0,0,-7]},{r:'H-1',o:[0,0,-32]},1.3), bar({r:'H1',o:[0,0,7]},{r:'H1',o:[0,0,32]},1.3),
    {a:{r:'H-1',o:[0,0,-22]},b:{r:'H-1',o:[0,0,-26]},k:'plate',r:13}, {a:{r:'H1',o:[0,0,22]},b:{r:'H1',o:[0,0,26]},k:'plate',r:13}],
  A:{hip:[96,124], t:134, n:8, aN:{to:[117,164,25],pole:[-1,0,.2]}, lN:{to:[120,176,11],k:1,f:90}},
  B:{hip:[119,95], t:180, n:0, aN:{to:[119,108,25],pole:[-1,0,.2]}}}, T(1,2,.3,.4,'Stand up','Lower')),
// seated leg curl: legs out on a roller, a lap pad over the thighs; heels curl down and back under the seat
seated_leg_curl:Object.assign({db:'roller', roll:[-3,4],
  props:[{b:'bench',x:66,w:50},{b:'blk',x:58,w:9,y:70,h:76,d:16}],
  lines:[pad([112,123,-16],[112,123,16],3.6)],
  A:{hip:[86,136], t:186, n:0, aN:{to:[92,144,24],pole:[-1,0,.3]}, lN:[90,84,170,2]},
  B:{t:183, n:-5, lN:[88,-12,76,2]}}, T(1,2,.3,.5,'Curl','Return','Pause')),
// standing single-leg curl: thigh against the pad, roller above the heel, the heel curls toward the glute
standing_leg_curl:Object.assign({db:'none', nf:'leg', toes:'free',
  props:[{b:'blk',x:130,w:7,y:104,h:30,d:12}, {b:'blk',x:152,w:6,y:40,h:141,d:8}],
  // the lever turns beside the knee, outside the leg
  lines:[pad({r:'A-1',o:[-6,-4,-9]},{r:'A-1',o:[-6,-4,8]},3.2), arm([119,138,-21],{r:'A-1',o:[-6,-4,-11]})],
  A:{hip:[116,96], t:172, n:-2, aN:{to:[152,66,14],pole:[0,1,.3]}, lN:[2,-2,96,2], lF:FT(118,10)},
  B:{t:168, n:-5, lN:[4,-108,-18,2]}}, T(1,2,.3,.5,'Curl','Lower','Squeeze')),
// assisted Nordic curl: kneeling, ankles anchored, the body falls forward as one straight line, a band helps
assisted_nordic_curl:Object.assign({noLift:1, db:'none', grip:'neut',
  props:[{b:'blk',x:62,w:66,y:180,h:1,d:18}],
  // kneeling with the ankles held down, the body falls as one straight line from the knees; a band round the chest helps
  lines:[pad([72,168,-15],[72,168,15],3.4), {loop:'chest',t:.74,k:'band'}, {a:[44,4,0],b:{bk:.74},k:'band'}],
  keys:[0,1,2,3].map(i=>{ const q=i/3*56, a=q*D2R; return {hip:[r1(112+42*Math.sin(a)),r1(175.5-42*Math.cos(a))], t:r1(180-q), n:r1(-i*2.5), aN:{rel:[17+i*1.5,9-i,19],pole:[-.3,1,.5]}, lN:[-r1(q),-90,-94,2]}; })}, T(3,1.4,.3,.3,'Lower slowly','Return')),
bb_good_morning:Object.assign({noLift:1, db:'barback',
  A:{hip:[119,96.5], t:180, n:0, aN:{rel:[-5,-1,39],pole:[-.35,1,.1]}, lN:{to:[122,176,10],k:1,f:90}},
  B:{hip:[97,100], t:110, n:10, aN:{rel:[-5,-1,39],pole:[-1,.15,.1]}}}, T(2,1,.3,.3,'Hinge','Stand')),
// standing calf machine: shoulders under the pads, balls of the feet on the block edge
mach_standing_calf:Object.assign({db:'none', grip:'neut',
  props:[{b:'step',x:111,w:36,h:16}, {b:'blk',x:80,w:8,y:20,h:161,d:10}],
  // the shoulder pads ride up and down with the body
  lines:[pad({r:'S-1',o:[-8,-11.5,1]},{r:'S-1',o:[7,-11.5,1]},3.4), pad({r:'S1',o:[-8,-11.5,-1]},{r:'S1',o:[7,-11.5,-1]},3.4), arm([86,44,-10],{r:'S-1',o:[-9,-11.5,1]}), arm([86,44,10],{r:'S1',o:[-9,-11.5,-1]})],
  A:{hip:[107,84], t:180, n:0, aN:{rel:[17,-3,21],pole:[.3,1,.4]}, lN:{to:[106,165,10],k:1,f:108}},
  B:{hip:[109,74.8], t:181, n:-3, lN:{to:[108.2,155.8,10],k:1,f:45}}}, T(1,2,.6,1,'Rise','Lower','Pause')),
mach_seated_calf:Object.assign({db:'none',
  props:[{b:'bench',x:30,w:80},{b:'step',x:128,w:36,h:12}],
  lines:[pad({r:'K-1',o:[-6,-7,-12]},{r:'K1',o:[-6,-7,12]},4), arm([150,112,0],{r:'K-1',o:[-6,-7,10]})],
  A:{hip:[88,135], t:179, aN:{to:'knee',e:-1,el:.3}, lN:{to:[121,168,10],k:1,f:105,kz:0}},
  B:{t:177, n:-3, lN:{to:[122.3,160.5,10],k:1,f:55,kz:0}}}, T(1,2,.6,1,'Rise','Lower','Pause')),
// calf press on the leg press: legs long, only the ankles move the sled
leg_press_calf:Object.assign({toe:12, db:'none', grip:'neut', toes:'free',
  props:[{b:'tilt',x:115.8,y:170.5,len:74,ang:232,f:-1,th:8,d:18,post:[.25,.75]}, {b:'blk',x:196,w:4,y:64,h:117,d:2,z:28}],
  // the balls of the feet on the low edge of the plate, heels free
  lines:SLED(-24,4),
  A:{hip:[110,152], t:232, n:14, aN:{to:[122,150,26],pole:[0,1,.4]}, lN:{to:[163,99,13],k:1,f:238}},
  B:{n:16, lN:{to:[164.4,97,13],k:1,f:205}}}, T(1,2,.6,1,'Press','Stretch','Pause')),

/* ==================== biceps & forearms ==================== */
ez_bar_curl:Object.assign({palm:'sup', db:'ez',
  A:{hip:[118,94], t:180, n:0, sh:0, aN:[8,17,8,8], lN:FT(121)},
  B:{hip:[117.4,94.3], t:182, n:-5, sh:.6, aN:[9,132,7,3]}}, T(1,2,.3,.4,'Curl','Lower','Squeeze')),
// preacher curl: seated, the backs of the upper arms on an angled pad, the EZ bar curls up off it
preacher_curl:Object.assign({palm:'sup', db:'ez',
  props:[SEAT(84,40), {b:'tilt',x:100,y:93.5,len:34,ang:45,th:7,d:18,post:[.6]}],
  A:{hip:[94.5,134], t:174, n:6, aN:[45,52,7,7], lN:FT(140,12)},
  B:{t:176, n:0, aN:[45,160,7,5]}}, T(1,2,.3,.4,'Curl','Lower')),
// incline curl: back on a 50° incline, arms hang straight down behind the body line, then curl
incline_db_curl:Object.assign({palm:'sup', db:'pair', grip:'lat', yaw:-6,
  props:[SEAT(110,36), {b:'tilt',x:110,y:BT,len:78,ang:230,f:-1,post:[.62]}],
  A:{hip:[112,134], t:230, n:10, sh:0, aN:[-2,4,18,17], lN:FT(158,14)},
  B:{n:16, sh:.6, aN:[2,138,20,-17]}}, T(1,2,.3,.4,'Curl','Lower')),
// Bayesian curl: facing away from a low pulley, the working arm drawn back behind the hip, curl without moving the elbow
bayesian_cable_curl:Object.assign({palm:'sup', db:'none', nf:'arm',
  props:[{b:'cable',x:58,y:160,top:40}],
  lines:[{path:[[62,160,0],'H-1'],k:'cable',wrap:1,over:[0,0,-4]}],
  A:{hip:[118,94], t:174, n:0, aN:[-24,-18,6,6], aF:[4,8,8,8], lN:FT(136,10), lF:FT(102,10)},
  B:{t:176, n:-3, aN:[-24,125,6,4]}}, T(1,2,.3,.4,'Curl','Lower')),
cable_rope_hammer_curl:Object.assign({palm:'in', grip:'neut', db:'none',
  props:[{b:'cable',x:184,y:166,top:110}],
  lines:ROPE([180,166,0],17),
  A:{hip:[118,94], t:180, n:0, sh:0, aN:[14,18,1,-2], lN:FT(121)},
  B:{t:182, n:-5, sh:.6, aN:[9,130,4,3]}}, T(1,2,.3,.4,'Curl','Lower')),
// high double curl: arms straight out to the sides between two high pulleys, palms up, hands curl in toward the ears
high_cable_double_curl:Object.assign({palm:'sup', best:'front', db:'none',
  props:[TOWER(118,38,-98,0), TOWER(118,38,98,0)],
  lines:[cab([118,38,-95],'H-1'), cab([118,38,95],'H1')],
  A:{hip:[118,94], t:180, n:0, sh:0, aN:[180,180,-90,-88], lN:FT(121,13)},
  B:{t:181, n:3, sh:1, aN:[180,180,-90,22]}}, T(1,2,.3,.4,'Curl','Extend','Squeeze')),
reverse_ez_curl:Object.assign({palm:'pro', db:'ez',
  A:{hip:[118,94], t:180, n:0, sh:0, aN:[8,17,8,8], lN:FT(121)},
  B:{hip:[117.4,94.3], t:182, n:-5, sh:.6, aN:[9,128,7,3]}}, T(1,2,.3,.4,'Curl','Lower')),
// concentration curl: seated and leaning in, the working elbow braced on the inside of the thigh
concentration_curl:Object.assign({noLift:1, palm:'sup', db:'near', grip:'lat', nf:'arm',
  props:[{b:'bench',x:50,w:70}],
  // knees wide, the back of the upper arm braced on the inside of the thigh, the other hand on its own thigh
  A:{hip:[96,134], t:146, n:-10, cv:14, tw:-8, aN:[20,12,-14,-6], aF:{to:[128,118,24],pole:[-.2,.2,1]}, lN:{to:[146,176,36],k:1,f:90,kz:1}},
  B:{t:147, n:-6, aN:[20,146,-14,4]}}, T(1,2,.6,.4,'Curl','Lower','Pause')),
// farmer's carry: heavy dumbbells at the sides, tall, short steady steps
farmers_carry:{db:'pair', grip:'neut', toes:'free', cyc:1, loop:1.25, stepU:[0], keys:[
  {hip:[118,94.5,1.2], tw:3, t:179.5, n:-2, aN:[-3,-2,10,10], aF:[3,4,10,10], lN:{to:[134,175,10],k:1,f:100}, lF:{to:[104,173,10],k:1,f:62}},
  {hip:[118,93,0], tw:0, t:180, n:-1, aN:[0,0,10,10], aF:[0,0,10,10], lN:{to:[120,176,10],k:1,f:90}, lF:{to:[116,167,10],k:1,f:74}},
  {hip:[118,94.5,-1.2], tw:-3, t:179.5, n:-2, aN:[3,4,10,10], aF:[-3,-2,10,10], lN:{to:[104,173,10],k:1,f:62}, lF:{to:[134,175,10],k:1,f:100}},
  {hip:[118,93,0], tw:0, t:180, n:-1, aN:[0,0,10,10], aF:[0,0,10,10], lN:{to:[116,167,10],k:1,f:74}, lF:{to:[120,176,10],k:1,f:90}}],
  tAB:.62, tBA:.62, hA:0, hB:0, lAB:'Walk', lBA:'Walk'},

/* ==================== triceps ==================== */
// overhead rope extension: facing away from the pulley, leaning forward, elbows up by the head; extend forward and up
cable_oh_rope_ext:Object.assign({palm:'in', grip:'neut', db:'none',
  props:[{b:'cable',x:58,y:60,top:14}],
  lines:ROPE([62,60,0],15),
  A:{hip:[118,94], t:162, n:0, sh:3, aN:[156,296,2,2], lN:FT(140,10), lF:FT(100,10)},
  B:{t:158, n:-2, aN:[153,150,2,-4]}}, T(1,2,.3,.4,'Extend','Stretch')),
// cross-body extension: pulley at shoulder height on the far side, the hand starts by the far shoulder and extends out wide
cable_cross_tricep_ext:Object.assign({palm:'in', grip:'neut', best:'front', db:'none', nf:'arm',
  props:[TOWER(136,44,74)],
  lines:[cab([136,44,71],'H-1')],
  // the upper arm holds still at chest height; only the elbow opens, sweeping the hand across the chest and out
  keys:[124,95,66,37,10].map((q,i)=>{ const a=q*D2R, S=SHO([118,94],180), u=[.74,.2,.642], v=[.65,0,-.76], c=Math.cos(a), s=Math.sin(a), e=vadd(S,vmul(u,30)), h=vadd(e,vmul(vadd(vmul(u,c),vmul(v,s)),27)).map(r1);
    return Object.assign({hip:[118,94], t:r1(180+i*.5), n:-i*.7, tw:r1(-4+i*2), aN:{to:h,pole:u}}, i?{}:{aF:{to:'hip',off:[1,-7,20],e:-1,el:1.2}, lN:FT(121)}); })}, T(1,2,.3,.4,'Extend','Return')),
cable_rope_pushdown:Object.assign({palm:'in', grip:'neut', db:'none',
  props:[{b:'cable',x:160,y:12,top:0}],
  // the rope splits as the hands reach the thighs
  lines:ROPE([156,12,0],16),
  A:{hip:[116,95], t:174, n:-3, sh:0, aN:{to:[149,73,6],pole:[-.8,.55,.4]}, lN:FT(121,11)},
  B:{t:172, n:-6, sh:-1, aN:{to:[136,103,14],pole:[-.8,.55,.4]}}}, T(1,2,.3,.4,'Push down','Let up','Squeeze')),
ez_skullcrusher:Object.assign({yaw:-8, pitch:20, db:'ez',
  props:[{b:'bench',x:40,w:115}],
  A:{hip:[118,134], t:272, n:-1, aN:[192,196,-4,-4], lN:{to:[166,176,15],k:1,f:90}},
  B:{n:-3, aN:[196,292,-4,-4]}}, T(2,1,.3,.3,'Lower','Extend')),
// incline overhead extension: seated back on an incline, the bar lowers behind the head and presses back up
incline_ez_oh_ext:Object.assign({yaw:-8, pitch:16, db:'ez', palm:'away',
  props:[SEAT(110,36), {b:'tilt',x:110,y:BT,len:80,ang:218,f:-1,post:[.62]}],
  A:{hip:[112,134], t:218, n:8, sh:0, aN:[186,186,6,6], lN:FT(158,14)},
  B:{n:10, sh:1, aN:[188,300,6,6]}}, T(2,1,.3,.3,'Lower','Extend')),
bb_close_grip_bench:Object.assign({palm:'away', yaw:-8, pitch:20, db:'bar',
  props:[{b:'bench',x:40,w:115}],
  A:{hip:[118,134], t:272, n:-1, aN:{to:[72,80,17],pole:[.9,1,.3]}, lN:{to:[166,176,15],k:1,f:90}},
  B:{t:270, n:-3, aN:{to:[82,117,17],pole:[.9,1,.3]}}}, T(2,1,.4,.2,'Lower','Press')),
// seated dip machine: handles by the hips on levers; press down to lockout, rise back to 90°
mach_tricep_dip:Object.assign({palm:'in', grip:'neut', db:'none',
  props:[SEAT(94,40), BACKV(92,60)],
  lines:[arm([146,124,-26],'H-1'), arm([146,124,26],'H1')],
  A:{hip:[104,134], t:180, n:0, aN:{to:[110,104,24],pole:[-1,0,.2]}, lN:FT(148,12)},
  B:{t:177, n:-3, sh:-1, aN:{to:[108,141,24],pole:[-1,0,.2]}}}, T(1,2,.3,.4,'Press down','Rise')),
// JM press on a Smith bar: lying, elbows point toward the feet as the bar lowers toward the upper chest
jm_press:Object.assign({palm:'away', yaw:-8, pitch:20, db:'bar',
  props:[{b:'bench',x:40,w:115}, RAIL(66,-50), RAIL(66,50), {b:'blk',x:64,w:8,y:14,h:5,d:52}],
  A:{hip:[118,134], t:272, n:-1, aN:{to:[70,80,16],pole:[1,.3,.2]}, lN:{to:[166,176,15],k:1,f:90}},
  B:{t:271, n:-3, aN:{to:[69,112,16],pole:[1,.4,.2]}}}, T(2,1,.3,.2,'Lower','Press')),
assisted_tricep_dip:Object.assign({grip:'neut', db:'none', v2:'back',
  props:[{b:'blk',x:92,w:46,y:78,h:4,d:2,z:-21}, {b:'blk',x:92,w:46,y:78,h:4,d:2,z:21}, RAIL(134,-21,78), RAIL(134,21,78)],
  lines:[pad({r:'K-1',o:[-6,6,-4]},{r:'K1',o:[-6,6,4]},4), arm([60,176,0],{r:'K-1',o:[-6,8,10]})],
  A:{hip:[118,69], t:178, n:0, sh:0, aN:{to:[120,76,21],pole:[-1,0,.1]}, lN:[2,272,270,3]},
  B:{hip:[115,93], t:176, n:-4, sh:3, aN:{to:[120,76,21],pole:[-1,0,.1]}}}, T(2,1,.3,.2,'Lower','Press up')),

/* ==================== core & bracing ==================== */
// rope crunch: kneeling under a high pulley, rope by the temples, ribs curl down toward the hips
cable_rope_crunch:Object.assign({noLift:1, palm:'in', grip:'neut', db:'none',
  props:[{b:'cable',x:198,y:4,top:-4}],
  // the hips stay put while the spine curls the ribs down toward them; the rope runs either side of the head
  lines:ROPE([194,4,0],27),
  A:{hip:[112,134], t:173, n:2, cv:4, aN:{rel:[9,-13,14],pole:[1,.5,.6]}, lN:[2,272,262,3]},
  B:{hip:[109,134.5], t:132, n:-6, cv:64, aN:{rel:[9,-13,14],pole:[.6,1,.6]}}}, T(1,2,.3,.5,'Crunch','Return','Squeeze')),
hanging_leg_raise:Object.assign({props:[{b:'pbar',x:120,y:-20}], db:'none', toes:'free',
  A:{hip:[118,84], t:181, n:0, sh:3, cv:0, aN:{to:[120,-20,18],pole:[0,0,1]}, lN:[4,-4,30,3]},
  B:{hip:[113,79], t:193, n:-4, cv:24, lN:[96,94,176,3]}}, T(1,2,.3,.4,'Raise','Lower')),
// captain's chair: back on the pad, forearms on the armrests, knees lift to the chest
captains_chair_raise:Object.assign({db:'none', toes:'free', grip:'neut',
  props:[{b:'tilt',x:96,y:28,len:84,ang:0}, {b:'blk',x:98,w:34,y:70,h:6,d:5,z:-24}, {b:'blk',x:98,w:34,y:70,h:6,d:5,z:24}, RAIL(100,-24,70), RAIL(100,24,70), RAIL(92,-14,112), RAIL(92,14,112)],
  A:{hip:[109,86], t:181, n:0, cv:0, aN:[2,90,10,6], lN:[4,-2,40,3]},
  B:{hip:[112,83.5], t:184, n:-6, cv:18, lN:[98,6,40,3]}}, T(1,2,.3,.4,'Raise','Lower')),
// ab wheel: kneeling, hands on the wheel under the shoulders, roll out long with a flat back, then pull back
ab_wheel_rollout:Object.assign({noLift:1, db:'none', grip:'lat', palm:'f',
  lines:[bar('H-1','H1',1.2), {a:{r:'Hc',o:[0,0,-2.2]},b:{r:'Hc',o:[0,0,2.2]},k:'plate',r:9}],
  keys:wheelKeys(4)}, T(2,1,.3,.3,'Roll out','Pull back')),
// Pallof press: side-on to a chest-height pulley, press the handle straight out and hold it there without turning
cable_pallof_press:Object.assign({palm:'in', grip:'neut', db:'handle',
  props:[TOWER(136,62,72)],
  lines:[cab([136,62,69],'Hc')],
  A:{hip:[118,95], t:180, n:0, aN:{to:[139,66,4],pole:[-.3,1,1]}, lN:FT(121,15)},
  B:{hip:[118,96,1.2], n:-2, aN:{to:[170,62,4],pole:[-.2,1,.5]}}}, T(1,1,.3,2,'Press out','Return','Hold')),
// woodchoppers: both hands on one handle, from a pulley on the far side across the body to the near side
cable_chop_high_low:Object.assign({palm:'in', grip:'neut', best:'front', db:'handle',
  props:[TOWER(126,12,72,0)],
  lines:[{path:[[126,12,69],'Hc'],k:'cable',wrap:1}],
  // the chest turns with the hands, from the pulley side round to the other
  keys:chopKeys({hip:[118,96], t:178, n:2, cv:0, tw:-30, lN:FT(121,16)}, CHOP, {hip:[116,102], t:166, n:-4, cv:10, tw:30})}, T(1,2,.3,.4,'Chop','Return')),
cable_chop_low_high:Object.assign({palm:'in', grip:'neut', best:'front', db:'handle',
  props:[TOWER(126,164,72)],
  lines:[{path:[[126,164,69],'Hc'],k:'cable',wrap:1}],
  keys:chopKeys({hip:[116,102], t:166, n:-4, cv:10, tw:-30, lN:FT(121,16)}, CHOP.map(p=>[p[0],p[1],-p[2]]).reverse(), {hip:[118,94.5], t:181, n:3, cv:0, tw:30})}, T(1,2,.3,.4,'Lift','Return')),
// suitcase carry: one heavy dumbbell in the near hand, shoulders level, the free arm out a little for balance
heavy_suitcase_carry:{db:'near', grip:'neut', toes:'free', nf:'arm', cyc:1, loop:1.25, stepU:[0], keys:[
  {hip:[118,94.5,2.6], tw:3, t:179.5, n:-2, aN:[-2,-1,9,9], aF:[6,10,18,16], lN:{to:[134,175,10],k:1,f:100}, lF:{to:[104,173,10],k:1,f:62}},
  {hip:[118,93,1.6], tw:0, t:180, n:-1, aN:[0,0,9,9], aF:[4,6,16,14], lN:{to:[120,176,10],k:1,f:90}, lF:{to:[116,167,10],k:1,f:74}},
  {hip:[118,94.5,.6], tw:-3, t:179.5, n:-2, aN:[2,3,9,9], aF:[2,2,16,14], lN:{to:[104,173,10],k:1,f:62}, lF:{to:[134,175,10],k:1,f:100}},
  {hip:[118,93,1.6], tw:0, t:180, n:-1, aN:[0,0,9,9], aF:[4,6,16,14], lN:{to:[116,167,10],k:1,f:74}, lF:{to:[120,176,10],k:1,f:90}}],
  tAB:.62, tBA:.62, hA:0, hB:0, lAB:'Walk', lBA:'Walk'},
  };
  return C;
})();
// every clip goes on its own move (a copy each, so cached framing never leaks between moves)
// Each clip is evened out first: the start pose gets a head tilt or shoulder lift (n, sh) of 0 when a later pose sets one,
// and every hip carries its side offset, because the blend uses a field found in only one pose for the whole rep, and
// jumps halfway between a hip given with a side offset and one without
function gymEven(c){ const P=[c.A,c.M,c.B,...(c.keys||[])].filter(Boolean), A0=c.A||(c.keys&&c.keys[0]);
  for(const q of P) if(Array.isArray(q.hip)&&q.hip.length<3) q.hip=[q.hip[0],q.hip[1],0];
  if(A0) for(const f of ['n','sh']) if(A0[f]==null&&P.some(q=>q[f]!=null)) A0[f]=0;
  return c; }
// put a set of clips on their moves; steps that were waiting for a pose keep their own places in the rep. There are hundreds and opening
// the app needs a handful, so each copy is made the first time something looks at it
const setClips=C=>{ for(const [k,a] of Object.entries(C)) if(EX[k]&&!EX[k].rec){ const x=EX[k], had=Object.getOwnPropertyDescriptor(x,'anim')||{}, own=v=>{ Object.defineProperty(x,'anim',{value:v,writable:true,enumerable:true,configurable:true}); };
  Object.defineProperty(x,'anim',{enumerable:true,configurable:true,set:own,get(){ const was=(had.get? had.get(): had.value)||{}, c=gymEven(JSON.parse(JSON.stringify(a))); if(!c.stepU&&was.stepU) c.stepU=was.stepU; own(c); return c; }}); } };
setClips(ANIM_GYM);
