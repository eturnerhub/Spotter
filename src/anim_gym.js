/* ---------- Pack A gym animations ----------
   The 3D figure clip for every Commercial Gym move in data_gym.js, keyed by the same exercise id. Same rig and units as the
   poses in data.js and data_more.js (fig3d.js: x forward, y down, floor GY 181, bench top BT 146; standing hip [118,94];
   lying on a flat bench hip [118,134] t 272). Each clip is A (start) to B (end of the working phase), with M or keys
   where the path curves; tAB and tBA follow the move's tempo. Built after every data file (build.py), so core.js sees a
   real clip and never stubs these moves with the no-animation card.
   Gym kit is drawn from a few plain pieces: benches, tilted pads (b:'tilt'), blocks and cable towers (z puts them off to
   one side), pulleys, and lines for cables, metal bars, plates and pads (k: cable, bar, plate, pad). Nothing loads from
   outside the page. */
const ANIM_GYM=(()=>{
  const GY=181, BT=146;   // floor and bench top (the same numbers as fig3d.js, which loads after the data)
  // the pieces most clips share
  const FT=(x,z,f)=>({to:[x,176,z==null?10:z],k:1,f:f==null?90:f});               // a foot flat on the floor
  const STAND={hip:[118,94], t:180, n:0, lN:FT(121)};
  const SEAT=(x,len,y)=>({b:'tilt',x,y:y||BT,len,ang:90,post:[.5]});                // a flat seat pad, top at y
  const BACKV=(x,top,bot)=>({b:'tilt',x,y:top,len:(bot||BT)-top,ang:0});              // an upright back pad, its face at x
  const RAIL=(x,z,top)=>({b:'blk',x,w:4,y:top||14,h:GY-(top||14),d:2,z});            // a Smith machine or frame upright
  const TOWER=(x,y,z,top)=>({b:'cable',x,y,z,top:top==null?6:top});                   // a cable tower, pulley at y, off to side z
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
  // the ab wheel: hips and torso glide out while the straight arms tilt just enough to keep the wheel on the floor
  function wheelKeys(n){ return Array.from({length:n+1},(_,i)=>{ const k=i/n, hip=[112+12*k,134+12*k], t=114-18*k, sy=hip[1]+47.4*Math.cos(t*D2R);
    const a=Math.acos(Math.max(-1,Math.min(1,(172-sy)/57)))/D2R, P={hip:hip.map(r1), t:r1(t), n:r1(-8+6*k), aN:[r1(a),r1(a),-11,-11]};
    if(!i) Object.assign(P,{lN:{to:[76,174,10],k:-1,f:262}}); return P; }); }
  const C={

/* ==================== chest ==================== */
// 30° incline bench: seat, then a back pad rising behind it; the bar comes down to the upper chest and presses straight up
bb_incline_bench:Object.assign({palm:'away', yaw:-8, pitch:18, db:'bar',
  props:[SEAT(110,36), {b:'tilt',x:110,y:BT,len:78,ang:240,f:-1,post:[.62]}],
  A:{hip:[112,134], t:240, n:4, aN:{to:[74,58,27],pole:[.3,1,1]}, lN:FT(160,15)},
  B:{t:238, n:7, aN:{to:[85,97,27],pole:[.3,1,1]}}}, T(2,1,.4,.2,'Lower','Press')),
smith_incline_press:Object.assign({palm:'away', yaw:-8, pitch:18, db:'bar',
  props:[SEAT(110,36), {b:'tilt',x:110,y:BT,len:78,ang:240,f:-1,post:[.62]}, RAIL(80,-44), RAIL(80,44), {b:'blk',x:78,w:8,y:10,h:5,d:46}],
  A:{hip:[112,134], t:240, n:4, aN:{to:[82,57,27],pole:[.3,1,1]}, lN:FT(160,15)},
  B:{t:238, n:7, aN:{to:[83,96,27],pole:[.3,1,1]}}}, T(2,1,.4,.2,'Lower','Press')),
// seated machine press: hands start by the chest and press straight forward; the machine's arms swing from above
mach_chest_press:Object.assign({palm:'away', grip:'neut', db:'none',
  props:[SEAT(96,38), BACKV(94,52)],
  lines:[arm([92,86,-42],'H-1'), arm([92,86,42],'H1')],
  A:{hip:[106,134], t:184, n:0, aN:{to:[120,98,26],pole:[-.4,.7,.7]}, lN:FT(150,12)},
  B:{t:186, n:3, aN:{to:[154,96,22],pole:[-.4,.7,.7]}}}, T(1,2,.3,.4,'Press','Return')),
// plate-loaded incline: back reclined, hands press up and in along a converging arc
plate_incline_press:Object.assign({palm:'away', grip:'neut', db:'none',
  props:[SEAT(100,40), {b:'tilt',x:100,y:BT,len:76,ang:205,f:-1}],
  lines:[arm([86,150,-46],'H-1'), arm([86,150,46],'H1')],
  A:{hip:[110,134], t:205, n:2, aN:{to:[110,92,28],pole:[-.4,.7,.7]}, lN:FT(152,12)},
  B:{t:207, n:4, aN:{to:[136,74,14],pole:[-.4,.7,.7]}}}, T(2,1,.4,.2,'Lower','Press')),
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
  props:[{b:'tilt',x:150,y:128,len:108,ang:288,f:-1,post:[.15,.8]}, {b:'blk',x:166,w:6,y:118,h:10,d:13}],
  A:{hip:[136,120], t:288, n:-2, aN:{to:[94,80,18],pole:[.5,.1,.6]}, lN:{to:[180,150,12],k:1,f:150}},
  M:{n:-3, aN:{to:[99,100,33],pole:[.42,.6,.35]}},
  B:{n:-5, aN:{to:[104,120,38],pole:[.35,1,.15]}}}, T(2,1,.4,.2,'Lower','Press')),
// landmine: the bar rises from a floor pivot in front to both hands at the chest; the press follows its arc
landmine_chest_press:Object.assign({palm:'in', grip:'neut', db:'handle',
  props:[{b:'blk',x:236,w:8,y:174,h:7,d:8}],
  lines:[bar([240,176,0],'Hc',1.6)],
  A:{hip:[110,96], t:174, n:0, aN:{to:[130,76,6],pole:[-.4,1,.6]}, lN:FT(130,10), lF:FT(92,10)},
  B:{hip:[112,97], t:170, n:-2, aN:{to:[160,50,6],pole:[-.2,1,.4]}}}, T(1,2,.3,.4,'Press','Lower')),

/* ==================== back & lats ==================== */
lat_pulldown_neutral:Object.assign({palm:'in', grip:'neut', v2:'back', db:'handle',
  props:[{b:'bench',x:76,w:66},{b:'blk',x:118,w:20,y:110,h:7,d:20},{b:'cable',x:166,y:-6,top:-12},{b:'pulley',x:122,y:-6}],
  lines:[cab([166,-6,0],[122,-6,0]), cab([122,-6,0],'Hc')],
  A:{hip:[110,135], t:184, n:5, sh:3, aN:[162,168,8,10], lN:FT(150,11)},
  B:{t:190, n:-3, sh:-1, aN:[10,150,8,30]}}, T(1,2,.3,.4,'Pull down','Let up','Squeeze')),
// half-kneeling, one arm reaching up to a high pulley and pulling the elbow down to the hip
cable_pulldown_sa:Object.assign({palm:'in', grip:'neut', db:'none', nf:'arm', v2:'back',
  props:[{b:'cable',x:176,y:2,top:-6}],
  lines:[cab([172,2,0],'H-1')],
  A:{hip:[110,134], t:178, n:4, sh:3, aN:[158,165,4,4], aF:{to:[128,110,14],pole:[-1,0,.4]}, lN:[6,272,262,3], lF:FT(150,11)},
  B:{t:184, n:-2, sh:-1, aN:[-6,150,10,10]}}, T(1,2,.3,.4,'Pull down','Let up','Squeeze')),
// straight arms sweep the bar from overhead down to the thighs
straight_arm_pulldown:Object.assign({palm:'away', db:'lbar',
  props:[{b:'cable',x:206,y:10,top:0}],
  lines:[cab([202,10,0],'Hc')],
  A:{hip:[110,96], t:166, n:-6, sh:2, aN:[118,124,10,10], lN:FT(124,10)},
  B:{t:170, n:-9, sh:-1, aN:[14,16,10,10]}}, T(1,2,.3,.4,'Sweep down','Return','Squeeze')),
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
  A:{hip:[96,134], t:170, n:2, sh:2, aN:{to:[150,104,24],pole:[-.4,.4,1]}, lN:{to:[164,150,10],k:1,f:178}},
  B:{t:182, n:-2, sh:-1, aN:{to:[120,106,26],pole:[-.4,.4,1]}}}, T(1,2,.3,.6,'Pull','Return','Squeeze')),
// chest-supported machine row: chest on an upright pad, handles on arms that swing from above
mach_chest_row:Object.assign({palm:'in', grip:'neut', v2:'back', db:'none',
  props:[SEAT(88,36), {b:'tilt',x:128,y:68,len:52,ang:0,f:-1}],
  lines:[arm([148,32,-24],'H-1'), arm([148,32,24],'H1')],
  A:{hip:[104,134], t:174, n:0, sh:2, aN:{to:[156,96,18],pole:[-.5,.6,.5]}, lN:FT(140,12)},
  B:{t:178, n:2, sh:-1, aN:{to:[118,100,22],pole:[-.5,.6,.5]}}}, T(1,2,.3,.6,'Pull','Return','Squeeze')),
// T-bar chest-supported: lying face down on an angled pad, rowing a lever handle up from straight arms
tbar_chest_row:Object.assign({palm:'away', v2:'back', db:'lbar',
  props:[{b:'tilt',x:106,y:137,len:62,ang:130,post:[.35]}, {b:'blk',x:50,w:30,y:174,h:7,d:18}],
  lines:[bar([214,170,0],'Hc',1.6)],
  A:{hip:[110,120], t:130, n:8, sh:2, aN:{to:[150,137,18],pole:[-1,-.6,.35]}, lN:FT(64,10)},
  B:{n:11, sh:-1, aN:{to:[140,120,20],pole:[-1,-.6,.35]}}}, T(1,2,.3,.6,'Pull','Lower','Squeeze')),
bb_pendlay_row:Object.assign({noLift:1, v2:'back', db:'bar',
  // the bar rises close to straight up over the feet, clearing the knees, then curls in to the belly
  keys:keysAlong({hip:[86,112], t:98, n:12, lN:FT(120,10)}, [[127,160,21],[126,146,21],[122,134,22],[116,127,22],[111,124,22]], [-1,-.6,.3], {hip:[85,111], t:101, n:15})}, T(.9,1.2,.4,.2,'Row','Lower to floor')),
cable_row_sa:Object.assign({palm:'in', grip:'neut', v2:'back', db:'none', nf:'arm',
  props:[{b:'bench',x:62,w:80},{b:'blk',x:171,w:8,y:132,h:40,d:16},{b:'cable',x:220,y:150,top:110}],
  lines:[cab([216,150,0],'H-1')],
  A:{hip:[96,134], t:172, n:2, sh:2, aN:{to:[150,106,12],pole:[-.5,.6,.5]}, aF:{to:[150,140,14],pole:[0,1,.4]}, lN:{to:[164,150,10],k:1,f:178}},
  B:{t:180, n:-2, sh:-1, aN:{to:[114,108,20],pole:[-.5,.6,.5]}}}, T(1,2,.3,.6,'Pull','Return','Squeeze')),
// Meadows row: staggered and hinged, the near hand rows the end of a landmine bar; the far forearm rests on the front thigh
landmine_meadows_row:Object.assign({noLift:1, palm:'away', db:'none', nf:'arm', v2:'back',
  props:[{b:'blk',x:262,w:8,y:174,h:7,d:8,z:-8}],
  lines:[bar([266,176,-8],'H-1',1.6)],
  A:{hip:[96,100], t:112, n:10, aN:[4,4,4,4], aF:{to:[136,118,12],pole:[0,1,.3]}, lN:FT(84,12), lF:FT(140,10)},
  B:{t:115, n:13, aN:[-110,-6,4,4]}}, T(1,2,.3,.4,'Row','Lower','Squeeze')),
reverse_pec_deck:Object.assign({grip:'neut', hfb:'t', v2:'back', db:'none',
  props:[SEAT(88,36), {b:'tilt',x:128,y:68,len:52,ang:0,f:-1}],
  lines:[arm([140,28,-24],'H-1'), arm([140,28,24],'H1')],
  keys:keysAlong({hip:[104,134], t:176, n:0, sh:0, lN:FT(140,12)}, sweep(SHO([104,134],176),[156,90,12],[112,92,68],4), [0,1,.4], {t:178, n:2, sh:-1})}, T(1,2,.3,.4,'Open','Return','Squeeze')),
// 45° back extension: thighs on the angled pad, heels under the roller; hinge down, then lift to a straight line
back_ext_45:Object.assign({noLift:1, db:'none', v2:'back',
  props:[{b:'tilt',x:126.5,y:102,len:26,ang:315,f:-1,th:8,post:[.7]}, {b:'tilt',x:72,y:153,len:22,ang:45,th:5,post:[.4]}, {b:'blk',x:55,w:40,y:176,h:5,d:16}],
  lines:[pad([72,138,-12],[72,138,12],3.4)],
  A:{hip:[125,92], t:135, n:-2, aN:{rel:[11,12,6],e:-1,el:.35}, lN:{to:[71.3,145.7,8],k:1,f:45}},
  B:{t:12, n:-12}}, T(2,1,.4,.3,'Hinge down','Lift')),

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
  props:[SEAT(94,40), BACKV(92,56), RAIL(122,-44), RAIL(122,44), {b:'blk',x:120,w:8,y:2,h:5,d:46}],
  A:{hip:[104,134], t:180, n:0, sh:0, aN:{to:[124,84,22],pole:[.5,.8,.6]}, lN:FT(148,12)},
  M:{t:181, n:6, sh:1, aN:{to:[123,58,22],pole:[.5,.8,.6]}},
  B:{t:180, n:0, sh:3, aN:{to:[122,34,23],pole:[.5,.8,.6]}}}, T(1,2,.3,.3,'Press','Lower')),
// behind-the-back cable raise: low pulley on the far side and behind, the cable runs behind the hips to the near hand
cable_lat_raise_btb:Object.assign({grip:'neut', hfb:'a', best:'front', db:'none', nf:'arm',
  props:[TOWER(84,166,70)],
  lines:[cab([84,166,67],'H-1')],
  A:{hip:[118,94], t:180, n:0, aN:[4,8,10,8], aF:{to:[126,96,14],pole:[-1,0,.4]}, lN:FT(121)},
  B:{t:179, n:-2, sh:1.5, aN:[8,14,86,80]}}, T(1,2,.3,.4,'Raise','Lower')),
// machine lateral raise: forearms forward on the pads, the elbows lift out to shoulder height
mach_lat_raise:Object.assign({grip:'neut', best:'front', db:'none',
  props:[SEAT(94,40), BACKV(92,60)],
  lines:[arm([102,84,-30],'H-1'), arm([102,84,30],'H1')],
  A:{hip:[104,134], t:180, n:0, aN:[0,88,10,0], lN:FT(148,12)},
  B:{n:-2, sh:1.5, aN:[0,88,84,0]}}, T(1,2,.3,.6,'Raise','Lower','Pause')),
// one hand on an upright, the other raises the dumbbell out to the side (the rig can't lean sideways, so it stays upright)
db_leaning_lat_raise:Object.assign({grip:'neut', hfb:'a', best:'front', db:'near', nf:'arm',
  props:[RAIL(122,40,20)],
  A:{hip:[118,94,-4], t:180, n:0, sh:0, aN:[2,6,8,6], aF:{to:[126,72,36],pole:[-1,.2,0]}, lN:FT(121,14), lF:FT(121,6)},
  B:{hip:[118,94,-5.5], n:-2, sh:1, aN:[4,10,90,84]}}, T(1,2,.3,.4,'Raise','Lower')),
// Y-raise: low cables crossed in front of the thighs, arms sweep up and out into a Y
cable_y_raise:Object.assign({grip:'neut', hfb:'a', best:'front', db:'none',
  props:[TOWER(118,166,-66), TOWER(118,166,66)],
  lines:[cab([118,166,63],'H-1'), cab([118,166,-63],'H1')],
  A:{hip:[118,94], t:178, n:0, sh:0, aN:[16,16,-22,-22], lN:FT(121)},
  B:{t:181, n:4, sh:2, aN:[168,168,-34,-34]}}, T(1,2,.3,.4,'Raise','Lower')),
// cross-cable rear delt fly: towers in front at eye height, hands start crossed and open out to the shoulder line
cable_rear_delt_fly:Object.assign({grip:'neut', hfb:'t', v2:'back', db:'none',
  props:[TOWER(160,40,-60), TOWER(160,40,60)],
  lines:[cab([160,40,57],'H-1'), cab([160,40,-57],'H1')],
  keys:keysAlong({hip:[118,94], t:180, n:0, sh:0, lN:FT(121)}, sweep(SHO([118,94],180),[166,48,-6],[124,50,70],4), [0,1,.6], {t:182, n:2, sh:-1})}, T(1,2,.3,.4,'Open','Return')),
landmine_press_sa:Object.assign({palm:'in', grip:'neut', db:'none', nf:'arm',
  props:[{b:'blk',x:246,w:8,y:174,h:7,d:8,z:-8}],
  lines:[bar([250,176,-8],'H-1',1.6)],
  A:{hip:[112,134], t:178, n:0, aN:[24,168,6,6], aF:{to:[126,120,14],pole:[-1,0,.4]}, lN:[6,272,262,3], lF:FT(152,11)},
  B:{t:174, n:-2, aN:[128,132,6,6]}}, T(1,2,.3,.4,'Press','Lower')),
bb_shrug:Object.assign({best:'front', db:'bar',
  A:{hip:[118,94], t:180, aN:[8,8,6,6], lN:FT(121), sh:0},
  B:{sh:7, t:179, n:-3}}, T(1,2,.3,1,'Shrug','Lower','Hold')),

/* ==================== quads & glutes ==================== */
// front squat: bar racked on the front of the shoulders, elbows high, torso stays tall
bb_front_squat:Object.assign({toe:18, db:'bar', palm:'a',
  A:{hip:[119,94], t:178, aN:{rel:[12,5,20],pole:[1,-.25,-.1]}, lN:{to:[121,176,16],k:1,f:90,kz:.4}},
  B:{hip:[106,150], t:160, n:10}}, T(2,1,.4,.2,'Sit down','Drive up')),
// hack squat: back flat on a pad angled at 45°, the body slides down it as the knees bend
hack_squat:Object.assign({toe:14, db:'none', grip:'neut',
  props:[{b:'tilt',x:140,y:140.6,len:112,ang:225,f:-1,th:8,d:16,post:[.25,.72]}, {b:'blk',x:126,w:48,y:178,h:3,d:24}],
  A:{hip:[120,104], t:225, n:6, aN:{rel:[6,-4,24],pole:[0,1,.3]}, lN:{to:[150,175,14],k:1,f:90,kz:.3}},
  B:{hip:[143,128], n:10}}, T(2,1,.4,.2,'Lower','Drive up')),
// 45° leg press: reclined in the seat, feet on a sled that runs up and away at 45°
leg_press_45:Object.assign({toe:12, db:'none', grip:'neut', toes:'free',
  props:[{b:'tilt',x:115.8,y:170.5,len:74,ang:232,f:-1,th:8,d:18,post:[.25,.75]}],
  lines:[pad({r:'B-1',o:[16,12,0]},{r:'B-1',o:[-8,-12,0]},3.2), pad({r:'B1',o:[16,12,0]},{r:'B1',o:[-8,-12,0]},3.2)],
  A:{hip:[110,152], t:232, n:14, aN:{to:[122,150,26],pole:[0,1,.4]}, lN:{to:[164,98,13],k:1,f:225}},
  B:{t:231, n:17, lN:{to:[143,119,13],k:1,f:225}}}, T(2,1,.4,.2,'Lower','Press')),
smith_squat:Object.assign({toe:18, db:'barback',
  props:[RAIL(112,-44), RAIL(112,44), {b:'blk',x:110,w:8,y:8,h:5,d:46}],
  A:{hip:[119,95.5], t:178, aN:{rel:[-5,-1,27],pole:[-.4,1,.3]}, lN:{to:[128,176,16],k:1,f:90,kz:.4}},
  B:{hip:[108,150], t:160, n:9}}, T(2,1,.4,.2,'Sit down','Stand')),
// heels raised on a low wedge, a dumbbell held at the chest, torso tall and deep knees
heel_elev_squat:Object.assign({toe:18, db:'two', grip:'vert',
  props:[{b:'blk',x:108,w:16,y:176,h:5,d:22}],
  A:{hip:[119,92], t:178, aN:{rel:[19,12,4],e:-1,el:.35}, lN:{to:[121,172.6,15],k:1,f:70,kz:.4}},
  B:{hip:[106,150], t:164, n:7}}, T(2,1,.4,.2,'Sit down','Stand')),
// machine hip thrust: shoulders on the pad, a padded lever across the hips
mach_hip_thrust:Object.assign({db:'none',
  props:[{b:'benchEnd',x:50,w:36}],
  lines:[pad({r:'hip',o:[3,-11,-20]},{r:'hip',o:[3,-11,20]},4.2), arm([182,150,-24],{r:'hip',o:[3,-11,-22]}), arm([182,150,24],{r:'hip',o:[3,-11,22]})],
  A:{hip:[126,166], t:229, n:-18, aN:{to:'hip',e:0,el:1,pole:[0,.5,1]}, lN:{to:[170,176,12],k:1,f:90}},
  B:{hip:[129,136], t:270, n:-25}}, T(1,2,.3,1,'Drive up','Lower','Squeeze')),
smith_bss:Object.assign({db:'barback', nf:'leg',
  props:[{b:'bench',x:10,w:60}, RAIL(110,-44), RAIL(110,44), {b:'blk',x:108,w:8,y:8,h:5,d:46}],
  A:{hip:[116,100], t:177, aN:{rel:[-5,-1,27],pole:[-.4,1,.3]}, lN:{to:[140,176,9],k:1,f:90}, lF:{to:[68,139,7],k:1,f:272}},
  B:{hip:[110,141.5], t:170, n:5}}, T(2,1,.3,.2,'Lower','Drive up')),
// pull-through: facing away from a low pulley, the rope comes between the legs; hips hinge back, then drive forward
cable_pull_through:Object.assign({noLift:1, db:'handle', grip:'neut', palm:'in',
  props:[{b:'cable',x:40,y:166,top:110}],
  lines:[cab([44,166,0],'Hc')],
  A:{hip:[96,100], t:114, n:12, aN:{to:[124,136,5],pole:[0,1,.2]}, lN:{to:[118,176,17],k:1,f:90,kz:.4}},
  B:{hip:[118,95.5], t:180, n:0, aN:{to:[124,122,5],pole:[0,1,.2]}}}, T(2,1,.3,.4,'Hinge back','Drive forward','Squeeze')),
// kickback: ankle strapped to a low pulley in front, hands on the frame, the working leg drives back
cable_glute_kickback:Object.assign({db:'none', nf:'leg', toes:'free',
  props:[{b:'cable',x:160,y:166,top:20}],
  lines:[cab([156,166,0],'A-1')],
  A:{hip:[116,96], t:170, n:-4, aN:{to:[156,72,14],pole:[0,1,.3]}, lN:[2,2,96,2], lF:FT(118,10)},
  B:{hip:[117,96], t:165, n:-7, lN:[-36,-58,150,2]}}, T(1,2,.3,.6,'Kick back','Return','Squeeze')),
// abduction and adduction: seated, the pads on the knees swing them apart or together
mach_hip_abduction:Object.assign({db:'none', best:'front', grip:'neut',
  props:[SEAT(84,48), BACKV(82,60)],
  lines:[pad({r:'K-1',o:[-3,-6,-7]},{r:'K-1',o:[-3,8,-7]},3.6), pad({r:'K1',o:[-3,-6,7]},{r:'K1',o:[-3,8,7]},3.6), arm([116,168,0],{r:'K-1',o:[-3,8,-7]}), arm([116,168,0],{r:'K1',o:[-3,8,7]})],
  A:{hip:[94,134], t:182, n:0, aN:{to:[100,140,22],pole:[-1,0,.3]}, lN:{to:[140,166,9],k:1,f:96,kz:.1}},
  B:{t:179, n:-3, lN:{to:[140,166,30],k:1,f:96,kz:1.6}}}, T(1,2,.3,.5,'Press out','Return','Pause')),
mach_hip_adduction:Object.assign({db:'none', best:'front', grip:'neut',
  props:[SEAT(84,48), BACKV(82,60)],
  lines:[pad({r:'K-1',o:[-3,-6,7]},{r:'K-1',o:[-3,8,7]},3.6), pad({r:'K1',o:[-3,-6,-7]},{r:'K1',o:[-3,8,-7]},3.6), arm([116,168,0],{r:'K-1',o:[-3,8,7]}), arm([116,168,0],{r:'K1',o:[-3,8,-7]})],
  A:{hip:[94,134], t:182, n:0, aN:{to:[100,140,22],pole:[-1,0,.3]}, lN:{to:[140,166,30],k:1,f:96,kz:1.6}},
  B:{t:179, n:-3, lN:{to:[140,166,9],k:1,f:96,kz:.1}}}, T(1,2,.3,.5,'Squeeze in','Open','Pause')),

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
  props:[{b:'bench',x:66,w:58},{b:'blk',x:58,w:9,y:70,h:76,d:16}],
  lines:[pad([114,124,-16],[114,124,16],4)],
  A:{hip:[86,136], t:186, n:0, aN:{to:[92,146,22],pole:[-1,0,.3]}, lN:[90,84,170,2]},
  B:{t:183, n:-5, lN:[88,-12,76,2]}}, T(1,2,.3,.5,'Curl','Return','Pause')),
// standing single-leg curl: thigh against the pad, roller above the heel, the heel curls toward the glute
standing_leg_curl:Object.assign({db:'none', nf:'leg', toes:'free',
  props:[{b:'blk',x:128,w:7,y:104,h:30,d:12}, {b:'blk',x:150,w:6,y:40,h:141,d:8}],
  lines:[pad({r:'A-1',o:[-4,-4,-8]},{r:'A-1',o:[-4,-4,8]},3.4), arm([126,140,-10],{r:'A-1',o:[-4,-4,-8]})],
  A:{hip:[116,96], t:172, n:-2, aN:{to:[152,66,14],pole:[0,1,.3]}, lN:[2,-2,96,2], lF:FT(118,10)},
  B:{t:168, n:-5, lN:[4,-108,-18,2]}}, T(1,2,.3,.5,'Curl','Lower','Squeeze')),
// assisted Nordic curl: kneeling, ankles anchored, the body falls forward as one straight line, a band helps
assisted_nordic_curl:Object.assign({noLift:1, db:'none', grip:'neut',
  props:[{b:'blk',x:100,w:34,y:177,h:4,d:16}],
  lines:[pad([82,166,-14],[82,166,14],3.4), {a:[228,40,0],b:'Hc',k:'band'}],
  A:{hip:[120,132], t:180, n:0, aN:{rel:[12,10,5],e:-1,el:.35}, lN:{to:[80,174,10],k:-1,f:262}},
  B:{hip:[154,153], t:120, n:-8}}, T(3,1,.3,.3,'Lower slowly','Return')),
bb_good_morning:Object.assign({noLift:1, db:'barback',
  A:{hip:[119,96.5], t:180, aN:{rel:[-5,-1,27],pole:[-.4,1,.3]}, lN:{to:[122,176,10],k:1,f:90}},
  B:{hip:[97,100], t:110, n:10}}, T(2,1,.3,.3,'Hinge','Stand')),
// standing calf machine: shoulders under the pads, balls of the feet on the block edge
mach_standing_calf:Object.assign({db:'none', grip:'neut',
  props:[{b:'step',x:100,w:44,h:16}, {b:'blk',x:84,w:8,y:20,h:161,d:22}],
  lines:[arm([88,44,-28],'H-1'), arm([88,44,28],'H1')],
  A:{hip:[107,84], t:180, aN:{rel:[3,-3,22],pole:[0,1,.3]}, lN:{to:[106,165,10],k:1,f:108}},
  B:{hip:[109,74.8], t:181, n:-3, lN:{to:[108.2,155.8,10],k:1,f:45}}}, T(1,2,.6,1,'Rise','Lower','Pause')),
mach_seated_calf:Object.assign({db:'none',
  props:[{b:'bench',x:30,w:80},{b:'step',x:128,w:36,h:12}],
  lines:[pad({r:'K-1',o:[-6,-7,-12]},{r:'K1',o:[-6,-7,12]},4), arm([150,112,0],{r:'K-1',o:[-6,-7,10]})],
  A:{hip:[88,135], t:179, aN:{to:'knee',e:-1,el:.3}, lN:{to:[121,168,10],k:1,f:105,kz:0}},
  B:{t:177, n:-3, lN:{to:[122.3,160.5,10],k:1,f:55,kz:0}}}, T(1,2,.6,1,'Rise','Lower','Pause')),
// calf press on the leg press: legs long, only the ankles move the sled
leg_press_calf:Object.assign({toe:12, db:'none', grip:'neut',
  props:[{b:'tilt',x:115.8,y:170.5,len:74,ang:232,f:-1,th:8,d:18,post:[.25,.75]}],
  lines:[pad({r:'B-1',o:[16,12,0]},{r:'B-1',o:[-8,-12,0]},3.2), pad({r:'B1',o:[16,12,0]},{r:'B1',o:[-8,-12,0]},3.2)],
  A:{hip:[110,152], t:232, n:14, aN:{to:[122,150,26],pole:[0,1,.4]}, lN:{to:[163,99,13],k:1,f:240}},
  B:{n:16, lN:{to:[164.5,97.5,13],k:1,f:180}}}, T(1,2,.6,1,'Press','Stretch','Pause')),

/* ==================== biceps & forearms ==================== */
ez_bar_curl:Object.assign({palm:'sup', db:'ez',
  A:{hip:[118,94], t:180, aN:[5,6,8,8], lN:FT(121)},
  B:{hip:[117,94.5], t:182, n:-5, aN:[4,132,7,3]}}, T(1,2,.3,.4,'Curl','Lower','Squeeze')),
// preacher curl: seated, the backs of the upper arms on an angled pad, the EZ bar curls up off it
preacher_curl:Object.assign({palm:'sup', db:'ez',
  props:[SEAT(84,40), {b:'tilt',x:100,y:93.5,len:34,ang:45,th:7,d:18,post:[.6]}],
  A:{hip:[96,134], t:174, n:6, aN:[45,52,7,7], lN:FT(140,12)},
  B:{t:176, n:0, aN:[45,160,7,5]}}, T(1,2,.3,.4,'Curl','Lower')),
// incline curl: back on a 50° incline, arms hang straight down behind the body line, then curl
incline_db_curl:Object.assign({palm:'sup', db:'pair', grip:'lat', yaw:-6,
  props:[SEAT(110,36), {b:'tilt',x:110,y:BT,len:78,ang:230,f:-1,post:[.62]}],
  A:{hip:[112,134], t:230, n:10, aN:[0,2,9,9], lN:FT(158,14)},
  B:{n:16, aN:[0,140,9,6]}}, T(1,2,.3,.4,'Curl','Lower')),
// Bayesian curl: facing away from a low pulley, the working arm drawn back behind the hip, curl without moving the elbow
bayesian_cable_curl:Object.assign({palm:'sup', db:'none', nf:'arm',
  props:[{b:'cable',x:58,y:160,top:40}],
  lines:[cab([62,160,0],'H-1')],
  A:{hip:[118,94], t:174, n:0, aN:[-24,-18,6,6], aF:[4,8,8,8], lN:FT(136,10), lF:FT(102,10)},
  B:{t:176, n:-3, aN:[-24,125,6,4]}}, T(1,2,.3,.4,'Curl','Lower')),
cable_rope_hammer_curl:Object.assign({palm:'in', grip:'neut', db:'handle',
  props:[{b:'cable',x:184,y:166,top:110}],
  lines:[cab([180,166,0],'Hc')],
  A:{hip:[118,94], t:180, aN:[14,16,6,6], lN:FT(121)},
  B:{t:182, n:-5, aN:[6,132,6,4]}}, T(1,2,.3,.4,'Curl','Lower')),
// high double curl: arms straight out to the sides between two high pulleys, palms up, hands curl in toward the ears
high_cable_double_curl:Object.assign({palm:'sup', best:'front', db:'none',
  props:[TOWER(118,40,-70,0), TOWER(118,40,70,0)],
  lines:[cab([118,40,-67],'H-1'), cab([118,40,67],'H1')],
  A:{hip:[118,94], t:180, aN:[180,180,-90,-90], lN:FT(121,13)},
  B:{t:181, n:3, sh:1, aN:[180,180,-90,22]}}, T(1,2,.3,.4,'Curl','Extend','Squeeze')),
reverse_ez_curl:Object.assign({palm:'pro', db:'ez',
  A:{hip:[118,94], t:180, aN:[5,6,8,8], lN:FT(121)},
  B:{hip:[117,94.5], t:182, n:-5, aN:[4,128,7,3]}}, T(1,2,.3,.4,'Curl','Lower')),
// concentration curl: seated and leaning in, the working elbow braced on the inside of the thigh
concentration_curl:Object.assign({noLift:1, palm:'sup', db:'near', grip:'lat', nf:'arm',
  props:[{b:'bench',x:50,w:70}],
  A:{hip:[96,134], t:150, n:-10, aN:[28,28,0,0], aF:{to:[142,130,14],pole:[0,1,.3]}, lN:{to:[148,176,20],k:1,f:90,kz:.6}},
  B:{t:152, n:-5, aN:[28,152,0,6]}}, T(1,2,.6,.4,'Curl','Lower','Pause')),
// farmer's carry: heavy dumbbells at the sides, tall, short steady steps
farmers_carry:{db:'pair', grip:'neut', toes:'free', cyc:1, loop:1.25, stepU:[0], keys:[
  {hip:[118,94.5,1.2], t:179.5, n:-2, aN:[-3,-2,10,10], aF:[3,4,10,10], lN:{to:[134,175,10],k:1,f:100}, lF:{to:[104,173,10],k:1,f:62}},
  {hip:[118,93,0], t:180, n:-1, aN:[0,0,10,10], aF:[0,0,10,10], lN:{to:[120,176,10],k:1,f:90}, lF:{to:[116,167,10],k:1,f:74}},
  {hip:[118,94.5,-1.2], t:179.5, n:-2, aN:[3,4,10,10], aF:[-3,-2,10,10], lN:{to:[104,173,10],k:1,f:62}, lF:{to:[134,175,10],k:1,f:100}},
  {hip:[118,93,0], t:180, n:-1, aN:[0,0,10,10], aF:[0,0,10,10], lN:{to:[116,167,10],k:1,f:74}, lF:{to:[120,176,10],k:1,f:90}}],
  tAB:.62, tBA:.62, hA:0, hB:0, lAB:'Walk', lBA:'Walk'},

/* ==================== triceps ==================== */
// overhead rope extension: facing away from the pulley, leaning forward, elbows up by the head; extend forward and up
cable_oh_rope_ext:Object.assign({palm:'in', grip:'neut', db:'handle',
  props:[{b:'cable',x:62,y:66,top:20}],
  lines:[cab([66,66,0],'Hc')],
  A:{hip:[118,94], t:162, n:0, aN:[156,300,8,8], lN:FT(140,10), lF:FT(100,10)},
  B:{t:158, n:-2, aN:[156,152,8,8]}}, T(1,2,.3,.4,'Extend','Stretch')),
// cross-body extension: pulley at shoulder height on the far side, the hand starts by the far shoulder and extends out wide
cable_cross_tricep_ext:Object.assign({palm:'in', grip:'neut', best:'front', db:'none', nf:'arm',
  props:[TOWER(120,46,72)],
  lines:[cab([120,46,69],'H-1')],
  keys:keysAlong({hip:[118,94], t:180, n:0, aF:{to:[126,96,14],pole:[-1,0,.4]}, lN:FT(121)}, sweep(SHO([118,94],180),[136,54,-12],[128,56,62],4,6), [.3,-.2,1], {t:182, n:-3})}, T(1,2,.3,.4,'Extend','Return')),
cable_rope_pushdown:Object.assign({palm:'in', grip:'neut', db:'handle',
  props:[{b:'cable',x:160,y:12,top:0}],
  lines:[cab([156,12,0],'Hc')],
  A:{hip:[116,95], t:174, n:-3, sh:0, aN:{to:[150,74,8],pole:[-.8,.55,.4]}, lN:FT(121,11)},
  B:{t:172, n:-6, sh:-1, aN:{to:[137,104,11],pole:[-.8,.55,.4]}}}, T(1,2,.3,.4,'Push down','Let up','Squeeze')),
ez_skullcrusher:Object.assign({yaw:-8, pitch:20, db:'ez',
  props:[{b:'bench',x:40,w:115}],
  A:{hip:[118,134], t:272, n:-1, aN:[192,196,-4,-4], lN:{to:[166,176,15],k:1,f:90}},
  B:{n:-3, aN:[196,292,-4,-4]}}, T(2,1,.3,.3,'Lower','Extend')),
// incline overhead extension: seated back on an incline, the bar lowers behind the head and presses back up
incline_ez_oh_ext:Object.assign({yaw:-8, pitch:16, db:'ez', palm:'away',
  props:[SEAT(110,36), {b:'tilt',x:110,y:BT,len:80,ang:218,f:-1,post:[.62]}],
  A:{hip:[112,134], t:218, n:8, aN:[186,186,6,6], lN:FT(158,14)},
  B:{n:12, aN:[188,300,6,6]}}, T(2,1,.3,.3,'Lower','Extend')),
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
  props:[{b:'bench',x:40,w:115}, RAIL(66,-44), RAIL(66,44), {b:'blk',x:64,w:8,y:14,h:5,d:46}],
  A:{hip:[118,134], t:272, n:-1, aN:{to:[70,80,16],pole:[1,.3,.2]}, lN:{to:[166,176,15],k:1,f:90}},
  B:{t:271, n:-3, aN:{to:[69,112,16],pole:[1,.4,.2]}}}, T(2,1,.3,.2,'Lower','Press')),
assisted_tricep_dip:Object.assign({grip:'neut', db:'none', v2:'back',
  props:[{b:'blk',x:92,w:46,y:78,h:4,d:2,z:-21}, {b:'blk',x:92,w:46,y:78,h:4,d:2,z:21}, RAIL(134,-21,78), RAIL(134,21,78)],
  lines:[pad({r:'K-1',o:[-6,6,-4]},{r:'K1',o:[-6,6,4]},4), arm([60,176,0],{r:'K-1',o:[-6,8,10]})],
  A:{hip:[118,69], t:178, n:0, sh:0, aN:{to:[120,76,21],pole:[-1,0,.1]}, lN:[2,272,270,3]},
  B:{hip:[115,93], t:176, n:-4, sh:3, aN:{to:[120,76,21],pole:[-1,0,.1]}}}, T(2,1,.3,.2,'Lower','Press up')),

/* ==================== core & bracing ==================== */
// rope crunch: kneeling under a high pulley, rope by the temples, ribs curl down toward the hips
cable_rope_crunch:Object.assign({noLift:1, palm:'in', grip:'neut', db:'handle',
  props:[{b:'cable',x:198,y:4,top:-4}],
  lines:[cab([194,4,0],'Hc')],
  A:{hip:[112,134], t:172, n:4, aN:{rel:[8,-12,8],pole:[1,.2,.6]}, lN:[2,272,262,3]},
  B:{t:110, n:18}}, T(1,2,.3,.5,'Crunch','Return','Squeeze')),
hanging_leg_raise:Object.assign({props:[{b:'pbar',x:120,y:-20}], db:'none', toes:'free',
  A:{hip:[118,84], t:181, aN:{to:[120,-20,18],pole:[0,0,1]}, lN:[4,-4,30,3]},
  B:{hip:[112,80], t:190, lN:[96,94,176,3]}}, T(1,2,.3,.4,'Raise','Lower')),
// captain's chair: back on the pad, forearms on the armrests, knees lift to the chest
captains_chair_raise:Object.assign({db:'none', toes:'free', grip:'neut',
  props:[{b:'tilt',x:96,y:28,len:84,ang:0}, {b:'blk',x:98,w:34,y:70,h:6,d:5,z:-24}, {b:'blk',x:98,w:34,y:70,h:6,d:5,z:24}, RAIL(100,-24,70), RAIL(100,24,70), RAIL(92,-14,112), RAIL(92,14,112)],
  A:{hip:[108,86], t:182, n:0, aN:[2,90,10,6], lN:[4,-2,40,3]},
  B:{hip:[110,84], t:186, n:-6, lN:[98,6,40,3]}}, T(1,2,.3,.4,'Raise','Lower')),
// ab wheel: kneeling, hands on the wheel under the shoulders, roll out long with a flat back, then pull back
ab_wheel_rollout:Object.assign({noLift:1, db:'none', grip:'lat', palm:'f',
  lines:[bar('H-1','H1',1.2), {a:{r:'Hc',o:[0,0,-2.2]},b:{r:'Hc',o:[0,0,2.2]},k:'plate',r:9}],
  keys:wheelKeys(4)}, T(2,1,.3,.3,'Roll out','Pull back')),
// Pallof press: side-on to a chest-height pulley, press the handle straight out and hold it there without turning
cable_pallof_press:Object.assign({palm:'in', grip:'neut', db:'handle',
  props:[TOWER(118,60,72)],
  lines:[cab([118,60,69],'Hc')],
  A:{hip:[118,95], t:180, n:0, aN:{to:[132,64,4],pole:[-1,.3,.4]}, lN:FT(121,15)},
  B:{hip:[118,96,1.2], n:-2, aN:{to:[170,62,4],pole:[-.2,1,.3]}}}, T(1,1,.3,2,'Press out','Return','Hold')),
// woodchoppers: both hands on one handle, from a pulley on the far side across the body to the near side
cable_chop_high_low:Object.assign({palm:'in', grip:'neut', best:'front', db:'handle',
  props:[TOWER(118,12,72,0)],
  lines:[cab([118,12,69],'Hc')],
  keys:chopKeys({hip:[118,96], t:178, n:2, lN:FT(121,16)}, [[126,26,34],[146,42,22],[158,66,6],[156,84,-6],[150,96,-14]], {hip:[116,102], t:166, n:-6})}, T(1,2,.3,.4,'Chop','Return')),
cable_chop_low_high:Object.assign({palm:'in', grip:'neut', best:'front', db:'handle',
  props:[TOWER(118,164,72)],
  lines:[cab([118,164,69],'Hc')],
  keys:chopKeys({hip:[116,102], t:166, n:-6, lN:FT(121,16)}, [[150,96,14],[156,84,6],[158,66,-6],[146,42,-22],[126,26,-34]], {hip:[118,94], t:182, n:4})}, T(1,2,.3,.4,'Lift','Return')),
// suitcase carry: one heavy dumbbell in the near hand, shoulders level, the free arm out a little for balance
heavy_suitcase_carry:{db:'near', grip:'neut', toes:'free', nf:'arm', cyc:1, loop:1.25, stepU:[0], keys:[
  {hip:[118,94.5,2.6], t:179.5, n:-2, aN:[-2,-1,9,9], aF:[6,10,18,16], lN:{to:[134,175,10],k:1,f:100}, lF:{to:[104,173,10],k:1,f:62}},
  {hip:[118,93,1.6], t:180, n:-1, aN:[0,0,9,9], aF:[4,6,16,14], lN:{to:[120,176,10],k:1,f:90}, lF:{to:[116,167,10],k:1,f:74}},
  {hip:[118,94.5,.6], t:179.5, n:-2, aN:[2,3,9,9], aF:[2,2,16,14], lN:{to:[104,173,10],k:1,f:62}, lF:{to:[134,175,10],k:1,f:100}},
  {hip:[118,93,1.6], t:180, n:-1, aN:[0,0,9,9], aF:[4,6,16,14], lN:{to:[116,167,10],k:1,f:74}, lF:{to:[120,176,10],k:1,f:90}}],
  tAB:.62, tBA:.62, hA:0, hB:0, lAB:'Walk', lBA:'Walk'},
  };
  return C;
})();
// every clip goes on its own move (a copy each, so cached framing never leaks between moves)
// (and every rep moves on the minimum-jerk curve of a real reach, ease:'mj' in fig3d.js, instead of the snappier default).
// Each clip is evened out first: the start pose gets a head tilt or shoulder lift (n, sh) of 0 when a later pose sets one,
// and every hip carries its side offset, because the blend uses a field found in only one pose for the whole rep, and
// jumps halfway between a hip given with a side offset and one without
function gymEven(c){ const P=[c.A,c.M,c.B,...(c.keys||[])].filter(Boolean), A0=c.A||(c.keys&&c.keys[0]);
  for(const q of P) if(Array.isArray(q.hip)&&q.hip.length<3) q.hip=[q.hip[0],q.hip[1],0];
  if(A0) for(const f of ['n','sh']) if(A0[f]==null&&P.some(q=>q[f]!=null)) A0[f]=0;
  if(!c.loop&&!c.ease) c.ease='mj'; return c; }
if(typeof EX!=='undefined') for(const [k,a] of Object.entries(ANIM_GYM)) if(EX[k]&&!EX[k].rec) EX[k].anim=gymEven(JSON.parse(JSON.stringify(a)));
