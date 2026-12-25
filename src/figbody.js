/* ---------- the body itself ----------
   One seamless figure. Its shape is a measured human body (figmesh.js): this file unpacks it, gives it the person's build,
   smooths it, draws every muscle on it and hands it to the graphics card once per build. A shader then bends that mesh with
   the skeleton from fig3d.js, so shoulders, hips, elbows and knees stay one continuous surface in every pose.
   Model space: x across (+ the figure's left, the far side), y up from the hip joints, z toward the front. The arms rest
   45 degrees out and the legs 10 degrees apart. No files, textures or downloads.
   Unpacking takes a phone a second or two, so it's done in small steps (step), a few at a time while nothing else is going on
   (FB.prep), and only when a figure is on its way. What draws it needs the 3D library, and waits in FB.start (figgl.js calls it). */
const FB={};
(function(){
  /* a long job with a name: g is its steps, have() its result once there is one. now() finishes it on the spot, later() is for another
     job that needs it and moves it on a step at a time. Either one carries on from wherever it had got to */
  const JOBS={}, step=(k,have,g)=>{ const r=(JOBS[k]=JOBS[k]||g()).next(); if(r.done) delete JOBS[k]; };
  const now=(k,have,g)=>{ while(!have()) step(k,have,g); return have(); };
  function* later(k,have,g){ while(!have()){ step(k,have,g); yield; } return have(); }
  const S2=Math.SQRT1_2, AD=[S2,-S2,0], AO=[S2,S2,0], LG=rad(10), LD=[Math.sin(LG),-Math.cos(LG),0], LO=[Math.cos(LG),Math.sin(LG),0], Zf=[0,0,1];
  FB.MUS=['chest','front_delts','side_delts','rear_delts','biceps','triceps','forearms','abs','obliques','lats','upper_back','traps','lower_back','glutes','quads','hamstrings','adductors','calves'];
  const GI=Object.fromEntries(FB.MUS.map((k,i)=>[k,i])), NG=FB.MUS.length;
  const mixn=(a,b,t)=>a+(b-a)*t, clp=(x,a,b)=>x<a?a:x>b?b:x, ss=(a,b,x)=>{ x=clp((x-a)/(b-a),0,1); return x*x*(3-2*x); };

  // the numbers a body is made from: muscle by area and fat (0 is an average, fairly fit build), frame and sex
  function paramsOf(bld){ const m=bld.mus||{}, g=k=>clp((m[k]==null?.5:m[k])-.5,-.9,1), f=bld.f?1:0, fl=clp((bld.mus? bld.fat: .3)-.3,-.34,1.4);
    const P={f,fl,fp:Math.max(0,fl),arms:g('arms'),sh:g('sh'),chest:g('chest'),back:g('back'),core:g('core'),glutes:g('glutes'),legs:g('legs'),calves:g('calves'),belly:bld.belly||1,hips:bld.hips||1,shF:bld.shF||1,hpF:bld.hpF||1};
    const av=(P.arms+P.sh+P.chest+P.back+P.core+P.glutes+P.legs+P.calves)/8;
    P.def=clp((.82-1.0*fl)*(1+.35*av),.08,1.05)*(f?.58:1);                                         // how crisply the muscles separate
    const bwS=(1.08+.09*P.sh+.05*P.back+.06*P.fp)*P.shF; P.SW= bld.mus? (17.2*bwS+.6)*(f?FSW:1): (17.2*bld.bw+.6)*(f?FSW:1); P.HW=7.6*(bld.bw||1.08)*(f?1.07:1)*P.hpF;
    P.bw=bld.bw||1.08; return P; }

  /* ---- unpacking the shape ---- */
  const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)), i16=s=>new Int16Array(bytes(s).buffer), u16=s=>new Uint16Array(bytes(s).buffer);
  let RAW=null;
  const raw=()=>now('raw',()=>RAW,rawG);
  function* rawG(){ const M=FIGMESH, n=M.nv, D={}, B=i16(M.m), m=new Float32Array(n*3); for(let i=0;i<n*3;i++) m[i]=B[i]/300;
    for(const k in M.d){ yield; const [q,s]=M.d[k], b=new Int8Array(bytes(s).buffer), o=new Float32Array(n*3); for(let i=0;i<n*3;i++) o[i]=b[i]*q; D[k]=o; }
    const w=bytes(M.w), W=new Float32Array(n*4); for(let i=0;i<n*4;i++) W[i]=w[i]/255; const o=bytes(M.o), O=new Float32Array(n); for(let i=0;i<n;i++) O[i]=o[i]/255;
    const mid=new Uint8Array(n); for(let i=0;i<n;i++) if(Math.abs(m[i*3])<.004){ mid[i]=1; m[i*3]=0; }
    // the body the muscle outlines were drawn on
    const ref=new Float32Array(n*3); for(let i=0;i<n*3;i++) ref[i]=m[i]+.55*D.mM[i];
    RAW={n,m,D,W,O,K:bytes(M.k),Q:u16(M.q),mid,ref}; }

  /* ---- smoothing: one round of Catmull-Clark, worked out once as a list of what each new point is made of ---- */
  const NETS=[];
  const net=fine=>now('net'+fine,()=>NETS[fine],()=>netG(fine));
  function* netG(fine){ const R=yield* later('raw',()=>RAW,rawG), n=R.n, Q=R.Q, nq=Q.length/4, faces=[];
    for(let f=0;f<nq;f++){ const a=[Q[f*4],Q[f*4+1],Q[f*4+2]]; if(Q[f*4+3]!==65535) a.push(Q[f*4+3]); faces.push(a); }
    const T=[]; const done=function*(o){ // the outlines, and which area each point grows with
      o.mus=yield* paintAll(o.ref,o.K); NETS[fine]=o; };
    if(!fine){ for(const a of faces){ T.push(a[0],a[1],a[2]); if(a.length>3) T.push(a[0],a[2],a[3]); } return yield* done({n,T:Uint32Array.from(T),pick:null,pair:null,mid:R.mid,ref:R.ref,K:R.K,W:R.W,O:R.O}); }
    // S: lists of [point, share, mirrored]. A point on the middle line also counts its neighbours on the other side
    const E=new Map(), ek=(a,b)=>a<b? a*8192+b: b*8192+a, VF=Array.from({length:n},()=>[]), VE=Array.from({length:n},()=>[]); let ne=0; const EV=[];
    faces.forEach((a,f)=>{ for(let i=0;i<a.length;i++){ const p=a[i], q=a[(i+1)%a.length], k=ek(p,q); let e=E.get(k); if(e==null){ e=ne++; E.set(k,e); EV.push([p,q,[]]); VE[p].push(e); VE[q].push(e); } EV[e][2].push(f); VF[p].push(f); } });
    const N=n+ne+faces.length, off=new Uint32Array(N+1), I=[], Wt=[], Wx=[]; let cur=null;
    const add=(v,w,m)=>{ const c=cur.get(v)||[0,0]; c[0]+=w; c[1]+= m? -w: w; cur.set(v,c); }, face=(f,w,m)=>{ const a=faces[f]; for(const v of a) add(v,w/a.length,m); };
    const flush=o=>{ off[o]=I.length; for(const [v,c] of cur){ I.push(v); Wt.push(c[0]); Wx.push(c[1]); } };
    for(let v=0;v<n;v++){ if(!(v&255)) yield; cur=new Map(); const on=R.mid[v], fs=VF[v], es=VE[v]; const sides=on? [0,1]: [0], eAll=[]; for(const s of sides) for(const e of es){ const q=EV[e][0]===v? EV[e][1]: EV[e][0]; if(s&&R.mid[q]) continue; eAll.push([q,s]); }
      const nf=fs.length*sides.length, val=eAll.length; if(nf!==val){ add(v,1); } else { for(const s of sides) for(const f of fs) face(f,1/(nf*nf),s); for(const [q,s] of eAll){ add(v,1/(val*val)); add(q,1/(val*val),s); } add(v,(val-3)/val); } flush(v); }
    for(let e=0;e<EV.length;e++){ if(!(e&511)) yield; const [p,q,fs]=EV[e]; cur=new Map(); const mm=R.mid[p]&&R.mid[q]; if(mm){ add(p,.25); add(q,.25); face(fs[0],.25,0); face(fs[0],.25,1); } else if(fs.length>1){ add(p,.25); add(q,.25); face(fs[0],.25); face(fs[1],.25); } else { add(p,.5); add(q,.5); } flush(n+e); }
    yield; faces.forEach((a,f)=>{ cur=new Map(); face(f,1); flush(n+ne+f); }); off[N]=I.length; yield;
    faces.forEach((a,f)=>{ const c=n+ne+f, L=a.length; for(let i=0;i<L;i++){ const v=a[i], e1=n+E.get(ek(v,a[(i+1)%L])), e0=n+E.get(ek(a[(i+L-1)%L],v)); T.push(v,e1,c,v,c,e0); } });
    const IA=Uint32Array.from(I), WA=Float32Array.from(Wt), XA=Float32Array.from(Wx), mid=new Uint8Array(N); for(let v=0;v<n;v++) mid[v]=R.mid[v]; EV.forEach(([p,q],e)=>{ if(R.mid[p]&&R.mid[q]) mid[n+e]=1; });
    const pick=(src,k)=>{ const o=new Float32Array(N*k); for(let v=0;v<N;v++) for(let j=off[v];j<off[v+1];j++){ const s=IA[j]*k; for(let c=0;c<k;c++) o[v*k+c]+=src[s+c]*(k===3&&c===0? XA[j]: WA[j]); } if(k===3) for(let v=0;v<N;v++) if(mid[v]) o[v*3]=0; return o; };
    // the same for a few points only, handing each one over: a is this side's move, b the one the other side's points make
    const pair=(rows,a,b,out)=>{ for(let r=0;r<rows.length;r++){ const v=rows[r]; let x=0, y=0, z=0; for(let j=off[v];j<off[v+1];j++){ const s=IA[j]*3, w=WA[j]; if(b===a){ x+=a[s]*XA[j]; y+=a[s+1]*w; z+=a[s+2]*w; } else { const o=(w+XA[j])/2, m=w-o; x+=a[s]*o-b[s]*m; y+=a[s+1]*o+b[s+1]*m; z+=a[s+2]*o+b[s+2]*m; } } out(r,x,y,z); } };
    // a point belongs to a limb when most of what it's made of does
    yield; const K=new Uint8Array(N), W=new Float32Array(N*4); for(let v=0;v<N;v++){ if(!(v&2047)) yield; const c=[0,0,0,0]; for(let j=off[v];j<off[v+1];j++) c[R.K[IA[j]]]+=WA[j]*R.W[IA[j]*4]; let b=0; for(let k=1;k<4;k++) if(c[k]>.001&&c[k]>=(b? c[b]: 0)) b=k; K[v]=b; for(let j=off[v];j<off[v+1];j++) if(R.K[IA[j]]===b) for(let k=0;k<4;k++) W[v*4+k]+=WA[j]*R.W[IA[j]*4+k];
      if(b===1||b===2){ // the shader takes the joints in order: the next one only counts once a point is all on the one before
        if(W[v*4]<.985){ W[v*4+1]=0; if(b===2) W[v*4+2]=W[v*4+3]=0; } else { W[v*4]=1; if(b===2){ if(W[v*4+1]<.985) W[v*4+2]=W[v*4+3]=0; else { W[v*4+1]=1; if(W[v*4+2]<.985) W[v*4+3]=0; else W[v*4+2]=1; } } } } }
    yield* done({n:N,T:Uint32Array.from(T),pick,pair,mid,ref:pick(R.ref,3),K,W,O:pick(R.O,1)}); }

  /* ---- the muscles ----
     Each one is drawn as an outline on the skin. f and b: seen from the front or the back, points are [x, y]. t: round the trunk,
     [angle, y], 0 straight ahead, 90 at the side, 180 behind. a: round the arm, [angle, how far down it], 0 in front, 90 outside,
     180 behind. l: round the leg, the same way. A muscle with several heads has several outlines. */
  const OUT={
    chest:[['f',[[1.0,46.4],[3.6,48.4],[9.5,48.8],[15.5,46.8],[20.6,43.2],[19.8,39.8],[16.8,36.2],[12.6,33.6],[8,32.5],[3.6,33.2],[1.0,36]]]],
    front_delts:[['a',[[-12,-1],[8,-6],[38,-8],[50,-2],[58,7],[62,14],[46,15],[24,10],[2,5]]]],
    side_delts:[['a',[[52,-7],[88,-9],[122,-7],[120,3],[106,12],[90,17.5],[74,13.5],[62,5]]]],
    rear_delts:[['a',[[126,-7],[158,-6],[188,-2],[182,4],[152,10],[118,14.5],[124,4]]]],
    biceps:[['a',[[-42,11],[-14,9],[22,12],[42,17],[40,23],[16,28],[-14,28.5],[-42,24],[-52,17]]]],
    triceps:[['a',[[98,14],[122,8],[150,7],[166,12],[168,20],[158,25.5],[128,25],[104,21]]],['a',[[174,8],[204,8],[236,12],[250,18],[240,25],[206,27.5],[176,26],[172,18]]]],
    forearms:[['a',[[48,25],[78,26.5],[112,30],[150,32],[196,33],[204,40],[176,47],[128,49.5],[76,47],[40,40],[30,32]]],['a',[[8,31],[22,36],[20,43],[-8,49],[-52,48],[-92,41],[-108,34],[-78,30],[-36,30]]]],
    abs:[['f',[[.95,31.6],[3,32.4],[5.7,30.8],[5.9,28],[4.6,26.8],[.95,27]]],['f',[[.95,26.2],[4.6,26],[5.9,24.8],[5.8,22],[4.6,20.9],[.95,20.9]]],['f',[[.95,20.1],[4.6,20.1],[5.7,19],[5.6,16.2],[4.5,15.2],[.95,15.1]]],['f',[[.95,14.2],[4.4,14.3],[5.5,12.6],[4.7,6.5],[2.8,.2],[.95,-2.6]]]],
    obliques:[['t',[[45,26.5],[56,30],[70,31.5],[84,30.5],[97,26],[107,19.5],[110,13.5],[103,9.6],[84,8.2],[64,5.8],[49,3.4],[42,7],[41,17]]]],
    lats:[['t',[[170,27],[163,20],[150,13.5],[134,11],[122,15],[112,22],[101,29.5],[93,35],[96,38.6],[110,39.6],[128,37.4],[146,33.6],[160,30.5]]]],
    upper_back:[['b',[[5.8,41.4],[9,44.6],[13.5,46],[18,44.6],[19.5,41],[16.5,37],[12.5,35.4],[8.4,34.6],[5.6,37]]]],
    traps:[['b',[[.95,58],[3,57],[5.2,53.6],[9.5,51.6],[15.5,50.6],[17,48.4],[12,46.4],[7.4,43.6],[4.6,38],[2.6,31],[.95,25]]]],
    lower_back:[['b',[[1.05,23.6],[2.3,26.5],[4.4,23.5],[5.3,16],[4.8,9],[2.8,4.5],[1.05,5.5]]]],
    glutes:[['t',[[177,3.5],[168,8.5],[150,11.5],[126,11],[104,7],[94,0],[100,-6],[120,-10],[146,-12],[170,-10.5],[177,-7]]]],
    quads:[['l',[[-14,9],[2,2.5],[20,4],[32,14],[32,27],[18,36.5],[-2,35.5],[-15,23]]],['l',[[30,4.5],[56,6],[84,13],[94,24],[80,33],[52,38.5],[20,37],[22,28],[28,16]]],['l',[[-20,18],[-8,28],[8,36],[-2,40],[-30,41],[-58,37],[-58,30],[-42,23]]]],
    hamstrings:[['l',[[178,10],[150,9],[124,14],[112,24],[116,34],[134,40],[152,37],[168,30],[178,20]]],['l',[[184,10],[210,10],[232,16],[242,26],[238,36],[222,41],[204,38],[190,30],[183,20]]]],
    adductors:[['l',[[-34,8.5],[-50,6.5],[-72,8],[-98,10.5],[-120,11.5],[-124,15],[-108,24],[-86,28],[-64,22],[-44,15]]]],
    calves:[['l',[[183,44],[212,43],[246,45.5],[262,52],[252,60],[222,64],[190,62],[182,54]]],['l',[[177,44],[148,43.5],[116,46],[100,52],[112,59],[146,61.5],[172,59],[178,53]]]]};
  const wrap=(a,c)=>{ while(a-c>180) a-=360; while(a-c<-180) a+=360; return a; };
  // round off the outline: a closed curve through its points
  const curve=P=>{ const o=[], n=P.length; for(let i=0;i<n;i++){ const a=P[(i+n-1)%n], b=P[i], c=P[(i+1)%n], d=P[(i+2)%n]; for(let k=0;k<5;k++){ const t=k/5, t2=t*t, t3=t2*t; o.push([0,1].map(j=>.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t2+(3*b[j]-a[j]-3*c[j]+d[j])*t3))); } } return o; };
  function* paintAll(ref,K){ const n=ref.length/3, d=new Float32Array(n*NG).fill(-8), rel=new Float32Array(n), gro=new Float32Array(n) , sx=FIGMESH.SW, hx=FIGMESH.HW, parts=[];
    for(const k in OUT) for(const [z,pts] of OUT[k]){ const C=curve(pts); let c=0; for(const q of C) c+=q[0]/C.length; let lo=1e9, hi=-1e9; for(const q of C){ lo=Math.min(lo,q[1]); hi=Math.max(hi,q[1]); } parts.push({g:GI[k],z,C,c,lo,hi}); }
    const PD=new Float32Array(parts.length); for(let v=0;v<n;v++){ if(!(v&255)) yield; const x=ref[v*3], y=ref[v*3+1], z=ref[v*3+2], qx=x-sx, qy=y-47.4, al=(qx-qy)*S2, ot=(qx+qy)*S2, za=z+.3, lx=x-hx, la=lx*LD[0]+y*LD[1], lo=lx*LO[0]+y*LO[1], lz=z+.6, tz=z+1;
      const at=[Math.atan2(ot,za)*180/Math.PI,al,Math.hypot(ot,za)], lt=[Math.atan2(lo,lz)*180/Math.PI,la,Math.hypot(lo,lz)], tt=[Math.atan2(x,tz)*180/Math.PI,y,Math.hypot(x,tz)];
      PD.fill(-8); for(let pi=0;pi<parts.length;pi++){ const p=parts[pi]; let u,w,s=1,lim=9;
        if(p.z==='a'){ if(K[v]===2||al<-11||(al<4&&y<30)) continue; u=wrap(at[0],p.c); w=at[1]; s=at[2]*Math.PI/180; lim=(al+11)*1.2; if(al<4) lim=Math.min(lim,(ot+13)*1.0); }
        else if(p.z==='l'){ if(K[v]===1||y>9||la>84) continue; u=wrap(lt[0],p.c); w=lt[1]; s=lt[2]*Math.PI/180; }
        else { if(K[v]===1&&al>13) continue; if(y<-14) continue; if(p.z==='t'){ u=wrap(tt[0],p.c); w=y; s=tt[2]*Math.PI/180; lim=Math.max((7.5-al)*.9,(-8.5-ot)*.9); } else { u=x; w=y; lim= p.z==='f'? (z+1.5)*1.4: (p.g===GI.traps? 1.4+3.4*ss(50.5,53.5,y+Math.max(0,x-9)*.35)*ss(2,4.5,x)*ss(11,7,x)-z: 1.4-z)*1.4; if(al>5) lim=Math.min(lim,(13-al)*.9); } }
        if(w<p.lo-7||w>p.hi+7) continue;
        // signed distance to the outline, in body units
        let m=1e9, ins=false; const C=p.C, N=C.length; let ax=(C[N-1][0]-u)*s, ay=C[N-1][1]-w; for(let i=0;i<N;i++){ const bx=(C[i][0]-u)*s, by=C[i][1]-w, ex=bx-ax, ey=by-ay, t=clp(-(ax*ex+ay*ey)/(ex*ex+ey*ey||1),0,1), px=ax+ex*t, py=ay+ey*t, q=px*px+py*py; if(q<m) m=q; if((ay>0)!==(by>0)&&0<ex*(0-ay)/ey+ax) ins=!ins; ax=bx; ay=by; }
        let q=Math.sqrt(m)*(ins?1:-1); PD[pi]=Math.max(-8,Math.min(q+.42,lim)); }   // a touch wider than drawn, so neighbours meet in a clean line
      // where two outlines meet, the line runs midway between them (two heads of one muscle share a crease instead)
      let e1=-9, e2=-9, ei=-1; for(let i=0;i<parts.length;i++){ const m=PD[i]; if(m>e1){ e2=e1; e1=m; ei=i; } else if(m>e2) e2=m; }
      if(ei>=0){ for(let i=0;i<parts.length;i++){ const m=PD[i]; if(m<=-7.9) continue; const oth= i===ei? e2: e1; let q=m; if(oth>-7.9){ let same=false; if(i===ei){ for(let j=0;j<parts.length;j++) if(j!==i&&PD[j]===e2){ same=parts[j].g===parts[i].g; break; } } else same=parts[ei].g===parts[i].g; if(!same) q=Math.min(m,(m-oth)*.5-.13); } const k=v*NG+parts[i].g; if(q>d[k]) d[k]=q; }
        const e=Math.min(e1,(e1-e2)*.5); rel[v]=ss(-.9,2.4,e)*.75+ss(1,5,e)*.25-.35; gro[v]=ss(1.9,0,Math.abs(e)); if(e1<-2.5) rel[v]*=ss(-5,-2.5,e1); } }
    return {d,rel,gro}; }
  FB.OUT=OUT;

  /* ---- one person's body ---- */
  const AREA={chest:'chest',front_delts:'sh',side_delts:'sh',rear_delts:'sh',biceps:'arms',triceps:'arms',forearms:'arms',abs:'core',obliques:'core',lats:'back',upper_back:'back',traps:'back',lower_back:'back',glutes:'glutes',quads:'legs',hamstrings:'legs',adductors:'legs',calves:'calves'}, AK=['arms','sh','chest','back','core','glutes','legs','calves'];
  let GROW=null;
  // how much each point of the coarse body follows each area's muscle, spread softly so neighbours grow together
  const growth=()=>now('grow',()=>GROW,growG);
  function* growG(){ const R=yield* later('raw',()=>RAW,rawG), n=R.n, m=(yield* later('net0',()=>NETS[0],()=>netG(0))).mus.d, A=new Float32Array(n*8), nb=Array.from({length:n},()=>new Set()), Q=R.Q; for(let f=0;f<Q.length;f+=4){ const a=[Q[f],Q[f+1],Q[f+2]]; if(Q[f+3]!==65535) a.push(Q[f+3]); a.forEach((v,i)=>{ const u=a[(i+1)%a.length]; nb[v].add(u); nb[u].add(v); }); }
    for(let v=0;v<n;v++){ let b=-1, bd=-99; for(let g=0;g<NG;g++) if(m[v*NG+g]>bd){ bd=m[v*NG+g]; b=g; } if(bd>-7.5) A[v*8+AK.indexOf(AREA[FB.MUS[b]])]=1; else A[v*8+(R.K[v]===1?0:R.K[v]===2?(R.ref[v*3+1]<-46?7:6):R.K[v]===3?3:4)]=1; }
    let B=A; for(let it=0;it<7;it++){ yield; const C=new Float32Array(n*8); for(let v=0;v<n;v++){ const l=nb[v], k=l.size||1; for(let c=0;c<8;c++){ let q=0; for(const u of l) q+=B[u*8+c]; C[v*8+c]=B[v*8+c]*.4+.6*q/k; } } B=C; }
    GROW=B; }
  function shape(P){ const R=raw(), n=R.n, D=R.D, f=P.f, p=new Float32Array(n*3), G=growth(), L=f? D.fL: D.mL, F=f? D.fF: D.mF, M=f? D.fM: D.mM, W=f? D.fW: D.mW;
    const lv=AK.map(k=>.42+1.45*P[k]), fat=(P.fl-.1)*(f&&P.fl>.1?3.1:1.7), dS=P.SW-FIGMESH.SW, dH=P.HW-FIGMESH.HW;
    for(let v=0;v<n;v++){ let t=0, q=0; for(let c=0;c<8;c++){ const w=G[v*8+c]; t+=w*lv[c]; q+=w; } t/=q||1; const i=v*3, y=R.m[i+1], z=R.m[i+2], k=R.K[v], a=R.W[v*4];
      let ft=fat; if(fat>0&&k!==1){ const bl=ss(2,9,y)*ss(30,22,y)*ss(-6,4,z), hp=ss(16,6,y)*ss(-30,-12,y); ft*=1+(P.belly*1.35-1)*bl*Math.min(1,P.fp*1.2)+(P.hips-1)*1.3*hp; }
      for(let c=0;c<3;c++){ const j=i+c; p[j]=R.m[j]+(f? D.f[j]: 0)+(t>0? M[j]*t: -W[j]*t)+(ft>0? F[j]*ft: -L[j]*ft); }
      // a belly rounds out in one curve, low and in front
      if(P.fp>0&&k!==1&&k!==3){ const x0=R.m[i]/14.5, q=(y-(f?11:15.5))/17, r2=x0*x0+q*q; if(r2<1&&z>-3) p[i+2]+=(1-r2)*(1-r2)*ss(-3,5,z)*P.fp*P.belly*(f?2.8:4.3); }
      // shoulders and hips as wide as the frame
      const x=p[i], up=ss(14,42,y)*(k===3?0:1), lo=ss(24,2,y); let nx=x*(1+dS/FIGMESH.SW*.85*up*ss(62,50,y))*(1+dH/FIGMESH.HW*.6*lo); if(k===1) nx=nx*(1-a)+(x+dS)*a; else if(k===2) nx=nx*(1-a)+(x+dH)*a; p[i]=nx; }
    return p; }
  function bake(bld,fine){ const P=paramsOf(bld), S=net(fine), n=S.n, c=shape(P), p=S.pick? S.pick(c,3): c, T=S.T, mu=S.mus; let nr=new Float32Array(n*3);
    const normals=()=>{ nr=new Float32Array(n*3); for(let i=0;i<T.length;i+=3){ const a=T[i]*3, b=T[i+1]*3, d=T[i+2]*3, ux=p[b]-p[a], uy=p[b+1]-p[a+1], uz=p[b+2]-p[a+2], vx=p[d]-p[a], vy=p[d+1]-p[a+1], vz=p[d+2]-p[a+2], X=uy*vz-uz*vy, Y=uz*vx-ux*vz, Z=ux*vy-uy*vx; for(const q of [a,b,d]){ nr[q]+=X; nr[q+1]+=Y; nr[q+2]+=Z; } }
      for(let v=0;v<n;v++){ const i=v*3; if(S.mid[v]) nr[i]=0; const l=Math.hypot(nr[i],nr[i+1],nr[i+2])||1; nr[i]/=l; nr[i+1]/=l; nr[i+2]/=l; } };
    normals();
    // the lines between muscles: each one stands a little proud of the seams round it, more on a lean, trained body
    const amp=.85*P.def; for(let v=0;v<n;v++){ const h=mu.rel[v]*amp, i=v*3; p[i]+=nr[i]*h; p[i+1]+=nr[i+1]*h; p[i+2]+=nr[i+2]*h; if(S.mid[v]) p[i]=0; } normals();
    const map=new Int32Array(n); let N=n; for(let v=0;v<n;v++) map[v]= S.mid[v]? v: N++;
    const pos=new Float32Array(N*3), nor=new Float32Array(N*3), aL=new Float32Array(N*4), aK=new Float32Array(N*3), Jt=joints(P.f,fine), ms=Array.from({length:5},()=>new Int8Array(N*4));
    const put=(o,v,s)=>{ const i=v*3; pos[o*3]=p[i]*s; pos[o*3+1]=p[i+1]; pos[o*3+2]=p[i+2]; nor[o*3]=nr[i]*s; nor[o*3+1]=nr[i+1]; nor[o*3+2]=nr[i+2]; for(let k=0;k<4;k++) aL[o*4+k]=S.W[v*4+k]; const k=S.K[v]; aK[o*3]=k*(k===3?1:s); aK[o*3+2]=Jt.row[v]; aK[o*3+1]=clp(mixn(1,S.O[v]*1.12,.8)-mu.gro[v]*.27*P.def,0,1);
      for(let g=0;g<NG;g++) ms[g>>2][o*4+(g&3)]=Math.round(clp(mu.d[v*NG+g]/4,-1,1)*127); };
    for(let v=0;v<n;v++){ put(v,v,1); if(map[v]!==v) put(map[v],v,-1); }
    const L=T.length, idx=new Uint32Array(L*2); for(let i=0;i<L;i+=3){ const a=T[i], b=T[i+1], d=T[i+2]; idx[i]=a; idx[i+1]=b; idx[i+2]=d; idx[L+i]=map[a]; idx[L+i+1]=map[d]; idx[L+i+2]=map[b]; }
    return {pos,nor,aL,aK,ms,idx,n:N,sc:P,half:p,S,J:Jt}; }
  FB.bake=bake;
  const geoKey=(bld,lod)=>[lod,bld.f?1:0,(bld.bw||1).toFixed(2),bld.key||'',bld.mus?'':(bld.waist||1).toFixed(2)].join('|');
  /* ---- how wide and deep the trunk is along its length, so arms and weights stay outside it ---- */
  const TD=new Map();
  FB.torsoDims=bld=>{ const k=geoKey(bld,'d'); if(TD.has(k)) return TD.get(k); const p=shape(paramsOf(bld)), R=raw(), rows=[]; for(let i=0;i<=20;i++) rows.push([i/20,3,3,-3]);
    for(let v=0;v<R.n;v++){ if(R.K[v]===1&&R.W[v*4]>.25||R.K[v]===3) continue; const x=p[v*3], y=p[v*3+1], z=p[v*3+2]; if(R.K[v]===2&&y<-6) continue; const i0=Math.max(0,Math.ceil((y-2)/2.6)), i1=Math.min(20,Math.floor((y+2)/2.6)); for(let i=i0;i<=i1;i++){ const r=rows[i]; r[1]=Math.max(r[1],x); if(x<7){ r[2]=Math.max(r[2],z); r[3]=Math.min(r[3],z); } } }
    if(TD.size>40) TD.clear(); TD.set(k,rows); return rows; };
  /* everything a figure of this build needs before it can be drawn, a small step at a time: the trunk (pictures are laid out with it),
     then the smooth body and its joints */
  FB.prep=function*(bld){ yield* later('grow',()=>GROW,growG); FB.torsoDims(bld); yield; const id=(bld.f?'f':'m')+1; yield* later('jt'+id,()=>JT[id],()=>jointG(bld.f?1:0,1,id)); };


  /* ---- the joints ----
     Turning skin with a bone is only half of it: over a raised shoulder the muscle bunches up, a bent hip rounds the seat, a bent
     knee squares off. figmesh.js holds how far the skin moves for a set of poses, worked out by simulating the soft tissue. Here
     they are laid out in a small texture, and each frame the shader mixes the ones nearest to the pose. */
  const NS={S:FIGMESH.jd.S.length-1,H:FIGMESH.jd.H.length-1,E:FIGMESH.jd.E.length-1,K:FIGMESH.jd.K.length-1}, NA=NS.S+NS.E, NL=NS.H*2+NS.K, TW=1024;
  // how much of each stored pose a direction calls for: smooth in between, exact on each one, nothing at rest
  function mixer(P){ const n=P.length, one=typeof P[0]==='number', dist= one? (a,b)=>rad(Math.abs(a-b)): (a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]), f=(a,b)=>Math.sqrt(dist(a,b)**2+.05), N=n+1, A=[];
    for(let i=0;i<N;i++){ A.push(new Float64Array(2*N)); for(let j=0;j<N;j++) A[i][j]= i<n&&j<n? f(P[i],P[j]): i===j? 0: 1; A[i][N+i]=1; }
    for(let c=0;c<N;c++){ let b=c; for(let r=c+1;r<N;r++) if(Math.abs(A[r][c])>Math.abs(A[b][c])) b=r; const t=A[c]; A[c]=A[b]; A[b]=t; const d=A[c][c]; for(let j=c;j<2*N;j++) A[c][j]/=d; for(let r=0;r<N;r++) if(r!==c){ const k=A[r][c]; if(k) for(let j=c;j<2*N;j++) A[r][j]-=k*A[c][j]; } }
    return d=>{ const v=P.map(q=>f(d,q)), o=[]; v.push(1); for(let i=1;i<n;i++){ let q=0; for(let j=0;j<N;j++) q+=A[i][N+j]*v[j]; o.push(clp(q,-.3,1.15)); } return o; }; }
  const MIX={S:mixer(FIGMESH.jd.S),H:mixer(FIGMESH.jd.H),E:mixer(FIGMESH.jd.E),K:mixer(FIGMESH.jd.K)};
  FB.MIX=MIX;
  const cr3=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]], swing=(a,b)=>{ const c=cr3(a,b), s=Math.hypot(...c); return s<1e-9? [0,0,1,0]: [c[0]/s,c[1]/s,c[2]/s,Math.atan2(s,a[0]*b[0]+a[1]*b[1]+a[2]*b[2])]; };
  // turn point i of p about an axis through c
  const turnTo=(o,p,i,q,a,cx,cy,cz)=>{ const x=p[i]-cx, y=p[i+1]-cy, z=p[i+2]-cz, c=Math.cos(a), s=Math.sin(a), d=(q[0]*x+q[1]*y+q[2]*z)*(1-c); o[i]=x*c+(q[1]*z-q[2]*y)*s+q[0]*d+cx; o[i+1]=y*c+(q[2]*x-q[0]*z)*s+q[1]*d+cy; o[i+2]=z*c+(q[0]*y-q[1]*x)*s+q[2]*d+cz; };
  const JT={};
  const joints=(f,fine)=>{ const id=(f?'f':'m')+fine; return now('jt'+id,()=>JT[id],()=>jointG(f,fine,id)); };
  function* jointG(f,fine,id){ const R=yield* later('raw',()=>RAW,rawG), n=R.n, S=yield* later('net'+fine,()=>NETS[fine],()=>netG(fine)), J=FIGMESH.j[f?'f':'m'], TQ=(yield* later('net0',()=>NETS[0],()=>netG(0))).T, W=R.W, K=R.K, D=R.D, p=new Float32Array(n*3); for(let i=0;i<n*3;i++) p[i]=R.m[i]+(f? D.f[i]+.3*D.fM[i]: .45*D.mM[i]);
    const un=(k,q)=>{ const [ix,sc,b]=J[k], I=u16(ix), d=new Int8Array(bytes(b).buffer), o=new Float32Array(n*3), m=I.length*3*q; for(let i=0;i<I.length;i++) for(let c=0;c<3;c++) o[I[i]*3+c]=d[m+i*3+c]*sc[q]; return o; };
    // the direction the skin faces: this half, plus what the other half (A2, seen in the mirror) adds along the middle line
    const face=(A,A2)=>{ const N=new Float32Array(n*3), half=(P,only)=>{ for(let i=0;i<TQ.length;i+=3){ const t=[TQ[i],TQ[i+1],TQ[i+2]]; if(only&&!R.mid[t[0]]&&!R.mid[t[1]]&&!R.mid[t[2]]) continue; const a=t[0]*3, b=t[1]*3, c=t[2]*3, ux=P[b]-P[a], uy=P[b+1]-P[a+1], uz=P[b+2]-P[a+2], vx=P[c]-P[a], vy=P[c+1]-P[a+1], vz=P[c+2]-P[a+2], X=uy*vz-uz*vy, Y=uz*vx-ux*vz, Z=ux*vy-uy*vx; for(const v of t) if(!only||R.mid[v]){ N[v*3]+= only? -X: X; N[v*3+1]+=Y; N[v*3+2]+=Z; } } }; half(A,false); half(A2,true); for(let i=0;i<n*3;i+=3){ const l=Math.hypot(N[i],N[i+1],N[i+2])||1; N[i]/=l; N[i+1]/=l; N[i+2]/=l; } return N; };
    const n0=face(p,p), sw=FIGMESH.SW, hw=FIGMESH.HW, sets={S:[],H:[],O:[],E:[],K:[]};
    const posed=(d,q,kind,wi,c,sh)=>{ const o=new Float32Array(n*3); for(let i=0;i<n*3;i++) o[i]=p[i]+d[i]; if(q) for(let v=0;v<n;v++) if(K[v]===kind){ const w=W[v*4+wi]; if(w>0){ turnTo(o,o,v*3,q,q[3]*w,c[0],c[1],c[2]); if(sh) for(let k=0;k<3;k++) o[v*3+k]+=sh[k]*w; } } return o; };
    const back=(N,q,kind,wi)=>{ const o=new Float32Array(n*3); for(let v=0;v<n;v++){ const i=v*3, w= q&&K[v]===kind? W[v*4+wi]: 0; if(w>0) turnTo(o,N,i,q,-q[3]*w,0,0,0); else { o[i]=N[i]; o[i+1]=N[i+1]; o[i+2]=N[i+2]; } o[i]-=n0[i]; o[i+1]-=n0[i+1]; o[i+2]-=n0[i+2]; } return o; };
    for(let k=0;k<NS.S;k++){ yield; const d=un('S',k), b=FIGMESH.jd.S[k+1], q=swing(AD,b), P=posed(d,q,1,0,[sw,47.4,0],shGive(b[1],b[2])); sets.S.push([d,back(face(P,P),q,1,0)]); }
    for(let k=0;k<NS.H;k++){ yield; const d=un('H',k), e=un('O',k), q=swing(LD,FIGMESH.jd.H[k+1]), A=posed(d,q,2,0,[hw,0,0]), B=posed(e,null); sets.H.push([d,back(face(A,B),q,2,0)]); sets.O.push([e,back(face(B,A),null)]); }
    for(const [k,kind,ax,at] of [['E',1,[-AO[0],-AO[1],0],[sw+30*S2,47.4-30*S2,0]],['K',2,LO,[hw+42*LD[0],42*LD[1],0]]]) for(let i=0;i<NS[k];i++){ yield; const d=un(k,i), q=[...ax,rad(FIGMESH.jd[k][i+1])], P=posed(d,q,kind,1,at); sets[k].push([d,back(face(P,P),q,kind,1)]); }
    // spread to the smooth body. A point near the middle line also takes in its mirror image, where the two legs trade places
    const has=(k)=>{ const h=new Float32Array(n); for(const i of u16(J[k][0])) h[i]=1; return S.pick? S.pick(h,1): h; }, hS=has('S'), hE=has('E'), hH=has('H'), hO=has('O'), hK=has('K');
    const row=new Float32Array(S.n).fill(-1), A=[], L=[]; for(let v=0;v<S.n;v++){ const a=hS[v]+hE[v], l=hH[v]+hO[v]+hK[v]; if(a>0&&a>=l) A.push(v); else if(l>0) L.push(v); } A.forEach((v,i)=>row[v]=i); L.forEach((v,i)=>row[v]=A.length+i);
    const tx=(A.length*NA+L.length*NL)*2, H=Math.ceil(tx/TW), px=new Uint16Array(TW*H*4);
    const pair=S.pair||((rows,a,b,out)=>rows.forEach((v,r)=>out(r,a[v*3],a[v*3+1],a[v*3+2])));
    const fill=(rows,base,slot,per,d,g,d2,g2)=>{ const o0=(base+slot*2)*4, st=per*8, to=k=>(r,x,y,z)=>{ const o=o0+r*st+k; px[o]=half(x); px[o+1]=half(y); px[o+2]=half(z); }; pair(rows,d,d2||d,to(0)); pair(rows,g,g2||g,to(4)); };
    const lb=A.length*NA*2; for(const [k,[d,g]] of sets.S.entries()){ yield; fill(A,0,k,NA,d,g); } for(const [k,[d,g]] of sets.E.entries()){ yield; fill(A,0,NS.S+k,NA,d,g); }
    for(const [k,[d,g]] of sets.H.entries()){ yield; const [e,h]=sets.O[k]; fill(L,lb,k,NL,d,g,e,h); fill(L,lb,NS.H+NS.K+k,NL,e,h,d,g); } for(const [k,[d,g]] of sets.K.entries()){ yield; fill(L,lb,NS.H+k,NL,d,g); }
    // (the texture itself is made when the first figure is)
    let t=null; JT[id]={get t(){ if(!t){ t=new THREE.DataTexture(px,TW,H,THREE.RGBAFormat,THREE.HalfFloatType); t.minFilter=t.magFilter=THREE.NearestFilter; t.generateMipmaps=false; t.needsUpdate=true; } return t; },row,dim:[A.length,TW,H]}; }
  // a number as the half-size kind the graphics card reads: the 3D library's own sums, done here so this doesn't have to wait for it
  const HBASE=new Uint32Array(512), HSHIFT=new Uint32Array(512), HFLOAT=new Float32Array(1), HBITS=new Uint32Array(HFLOAT.buffer);
  for(let i=0;i<256;i++){ const e=i-127; HBASE[i]= e<-27? 0: e<-14? 1024>>-e-14: e<=15? e+15<<10: 31744; HSHIFT[i]= e<-27? 24: e<-14? -e-1: e<=15? 13: e<128? 24: 13; HBASE[256|i]=HBASE[i]|32768; HSHIFT[256|i]=HSHIFT[i]; }
  const half=v=>{ HFLOAT[0]=v; const b=HBITS[0], e=b>>>23; return HBASE[e]+((b&8388607)>>HSHIFT[e]); };

  /* ---- hands: open, relaxed or closed round a handle. y runs from the wrist to the fingertips, z is the back of the hand ---- */
  const GRIP=FIGMESH.grip;   // where a held handle sits in the closed hand: along it, and toward the palm
  FB.GRIP=GRIP;
  const HANDS={};
  function handGeo(kind,mir){ const id=kind+(mir?'m':''); if(HANDS[id]) return HANDS[id]; const [ps,oc]=FIGMESH.h[kind], q=i16(ps), o=bytes(oc), n=o.length, pos=new Float32Array(n*3), ao=new Float32Array(n*2), Q=u16(FIGMESH.hq), idx=[];
    for(let v=0;v<n;v++){ pos[v*3]=q[v*3]/1500*(mir?-1:1); pos[v*3+1]=q[v*3+1]/1500; pos[v*3+2]=q[v*3+2]/1500; ao[v*2+1]=mixn(1,Math.min(1,o[v]/255*1.15),.75*ss(-1,2,pos[v*3+1])); }
    for(let i=0;i<Q.length;i+=4){ const [a,b,c,d]=[Q[i],Q[i+1],Q[i+2],Q[i+3]]; if(mir) idx.push(a,c,b,a,d,c); else idx.push(a,b,c,a,c,d); }
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(pos,3)); g.setAttribute('aK',new THREE.BufferAttribute(ao,2)); g.setIndex(idx); g.computeVertexNormals(); return HANDS[id]=g; }

  /* ---- the look: matte finish, studio light ----
     LOOK is the one place the model's appearance is set. A badge or theme can call FB.setLook('graphite') or pass its own
     {base, trim, band, rim}: base is the body, trim the colour of the bands or shorts when they are on, rim the edge light. */
  FB.LOOKS={clay:{base:'#e2cbb4',trim:'#3b3f66',kit:'none',rim:'#ffe6cf',cloth:'#5a608c'}, porcelain:{base:'#ece8e4',trim:'#6f7bd8',kit:'none',rim:'#ffffff',cloth:'#7a84c4'}, graphite:{base:'#7d8090',trim:'#ff9a5a',kit:'bands',rim:'#cfd6ff',cloth:'#3c4060'}, bronze:{base:'#b98258',trim:'#2c2a3c',kit:'shorts',rim:'#ffd9a8',cloth:'#2c2a3c'}};
  // the finish someone picked for the app (looks.js) carries over to the figure: edge light, shorts and accents, never the skin
  FB.FINISH={'frosted-rim':{rim:'#cfeeff',trim:'#5f86b8',cloth:'#56789f',accent:'#8fc7e8'}, 'prism-shimmer':{rim:'#e6c8ff',trim:'#7a5fd0',cloth:'#6552a8',accent:'#b58cff'}, 'brushed-gold':{rim:'#ffe2a0',trim:'#c79a3e',cloth:'#6b5730',accent:'#d9ad4f'}};
  FB.look=Object.assign({},FB.LOOKS.clay);
  // what each figure wears: 0 nothing, the plain mannequin; 1 shorts; 2 a sports top and shorts
  FB.FIT={m:1,f:2};
  /* ---- drawing it: everything from here to the end needs the 3D library, so it waits until a figure is wanted ---- */
  FB.start=()=>{
  const lin=FB.lin=h=>{ const c=new THREE.Color(h); return new THREE.Vector3(Math.pow(c.r,2.2),Math.pow(c.g,2.2),Math.pow(c.b,2.2)); };
  const SHARE={uKey:{value:new THREE.Vector3(0,1,1)},uFill:{value:new THREE.Vector3(1,0,1)},uRimA:{value:new THREE.Vector3(1,0,-1)},uRimB:{value:new THREE.Vector3(-1,0,-1)},uView:{value:new THREE.Vector3(0,0,1)},uBase:{value:lin(FB.look.base)},uTrim:{value:lin(FB.look.trim)},uCloth:{value:lin(FB.look.cloth)},uRimC:{value:lin(FB.look.rim)},uKit:{value:0}};
  FB.setLook=l=>{ Object.assign(FB.look,typeof l==='string'? FB.LOOKS[l]||{}: l||{}); SHARE.uBase.value.copy(lin(FB.look.base)); SHARE.uTrim.value.copy(lin(FB.look.trim)); SHARE.uCloth.value.copy(lin(FB.look.cloth)); SHARE.uRimC.value.copy(lin(FB.look.rim)); SHARE.uKit.value={bands:1,shorts:2}[FB.look.kit]||0; };
  // light for one camera: key from its upper left, fill from the right, two soft lights behind for the edges
  FB.light=(F,R,D)=>{ const v=p=>new THREE.Vector3(p[0],-p[1],-p[2]).normalize(), m=(a,b,c)=>v(add3(add3(mul3(F,a),mul3(R,b)),mul3(D,c))); SHARE.uView.value.copy(m(-1,0,0)); SHARE.uKey.value.copy(m(-.72,-.52,-.78)); SHARE.uFill.value.copy(m(-.8,.85,-.05)); SHARE.uRimA.value.copy(m(.72,.95,-.55)); SHARE.uRimB.value.copy(m(.8,-.9,-.35)); };
  const LIGHT=`uniform vec3 uKey,uFill,uRimA,uRimB,uView,uRimC;
    vec3 studio(vec3 alb,vec3 N,float ao,float gl,float glow){ float up=N.y*.5+.5; vec3 amb=mix(vec3(.25,.21,.225),vec3(.43,.44,.51),up);
      float k=max(0.,(dot(N,uKey)+.22)/1.22), f=max(0.,(dot(N,uFill)+.45)/1.45), nv=max(0.,dot(N,uView)), fr=pow(1.-nv,2.6);
      vec3 c=alb*(amb*ao+vec3(1.0,.965,.92)*k*k*1.17*mix(.55,1.,ao)+vec3(.62,.70,.95)*f*.20*ao);
      vec3 H=normalize(uKey+uView); c+=vec3(1.,.97,.93)*pow(max(0.,dot(N,H)),mix(9.,60.,gl))*mix(.045,.5,gl)*ao;
      float r=max(0.,dot(N,uRimA))*1.0+max(0.,dot(N,uRimB))*.7; c+=uRimC*(alb*.65+.12)*fr*(r*1.35+.10)*mix(.45,1.,ao);
      return c+alb*glow; }
    vec3 tone(vec3 c){ c=c*(1.+c*.16)/(1.+c*.42); return pow(clamp(c,0.,1.),vec3(1./2.2)); }`;
  const VQ=`vec3 qr(vec4 q,vec3 v){ return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v); } vec4 qm(vec4 a,vec4 b){ return vec4(a.w*b.xyz+b.w*a.xyz+cross(a.xyz,b.xyz),a.w*b.w-dot(a.xyz,b.xyz)); } vec4 qa(vec3 x,float a){ return vec4(x*sin(a*.5),cos(a*.5)); }`;
  const GA=FB.MUS.map((_,g)=>`vM${g>>2}.${'xyzw'[g&3]}`);
  const JC=(n,at)=>Array.from({length:n},(_,k)=>`w=${at}[b+${k>>2}].${'xyzw'[k&3]}; if(abs(w)>.004) dj(t+${k*2}.,w,sx,p,n);`).join(' '), JB=n=>Math.ceil(n/4), NO=NS.H+NS.K;
  const VS=`attribute vec4 aL; attribute vec3 aK; attribute vec4 m0,m1,m2,m3,m4; varying vec3 vN,vR; varying vec4 vM0,vM1,vM2,vM3,vM4; varying vec2 vA;
    uniform vec3 uHip,uTd,uAn,uLa,uTu,uNeck; uniform vec4 uSp; uniform vec2 uSb; uniform vec4 uQc,uQp,uHd; uniform float uSW,uHW,uBr;
    uniform vec3 uAJ[2],uAE[2],uAX[2],uAD[2]; uniform vec4 uAS[2],uAQ[2],uES[2]; uniform vec3 uAT[2];
    uniform vec3 uLJ[2],uLK[2],uLA[2]; uniform vec4 uLS[2],uLQ[2],uKS[2],uSQ[2],uFS[2],uFQ[2],uTS[2]; uniform vec3 uLT[2]; uniform vec2 uMute;
    uniform highp sampler2D uDX; uniform vec3 uDM; uniform vec4 uJA[${2*JB(NA)}],uJL[${2*JB(NO)}];
    ${VQ}
    void dj(float t,float w,float sx,inout vec3 p,inout vec3 n){ float y=floor(t/uDM.y), x=t-y*uDM.y; vec3 a=texture2D(uDX,vec2((x+.5)/uDM.y,(y+.5)/uDM.z)).xyz, b=texture2D(uDX,vec2((x+1.5)/uDM.y,(y+.5)/uDM.z)).xyz; a.x*=sx; b.x*=sx; p+=a*w; n+=b*w; }
    void spine(float s,out vec3 c,out vec3 u,out vec3 f,out vec3 l){ float cv=uSp.x,q=clamp(s,0.,1.),a=cv*(q-.5),y,z; const float T=52.;
      if(abs(cv)<.001){ y=T*q; z=0.; } else { y=T*(sin(a)+sin(cv*.5))/cv; z=T*(cos(cv*.5)-cos(a))/cv; }
      u=uTd*cos(a)+uAn*sin(a); f=uAn*cos(a)-uTd*sin(a); l=uLa; c=uHip+uTd*y+uAn*z+u*(s-q)*T;
      if(uSp.z!=0.){ float x=clamp(s/.35,0.,1.),F=x>=1.?.175:.35*(x-x*x*x+x*x*x*x*.5),h=uSp.z*(1.-x*x*(3.-2.*x)); vec3 u0=u; c+=l*(T*uSp.z*(F-.175*q)); u=u0*cos(h)+l*sin(h); l=l*cos(h)-u0*sin(h); }
      if(uSp.y!=0.){ float x=clamp((q-.05)/.8,0.,1.),w=-uSp.y*x*x*(3.-2.*x); vec4 r=qa(u,w); f=qr(r,f); l=qr(r,l); } }
    void main(){ vec3 p=position,n=normal,c,u,f,l; float sx=p.x<0.?-1.:1.; int i=p.x<0.?0:1; float sg=aK.x>0.?1.:-1., kd=abs(aK.x), kn=floor(kd+.5);
      // what the soft tissue does in this pose, added to the resting skin before it turns with the bones
      if(aK.z>-.5){ float w; if(aK.z<uDM.x-.5){ float t=aK.z*${NA*2}.; int b=i*${JB(NA)}; ${JC(NA,'uJA')} }
        else { float t=uDM.x*${NA*2}.+(aK.z-uDM.x)*${NL*2}.; int b=i*${JB(NO)}; ${JC(NO,'uJL')} t+=${NO*2}.; b=(1-i)*${JB(NO)}; ${JC(NS.H,'uJL')} } }
      float s=p.y/52.;
      // breathing: the ribs widen a little and the belly follows
      { float ch=smoothstep(.25,.6,s)*smoothstep(1.02,.8,s)*(kn==0.?1.:1.-aL.x), be=smoothstep(.02,.3,s)*smoothstep(.62,.35,s); p+=vec3(n.x*.5,0.,max(n.z,0.))*uBr*(ch*.9+be*.55); }
      spine(s,c,u,f,l); vec3 P=c+l*p.x+f*p.z, N=l*n.x+u*n.y+f*n.z;
      // a shrug takes the muscle above the shoulders with it
      { float wx=smoothstep(5.,17.,abs(p.x)), wy=smoothstep(.56,.95,s); P+=uTu*(p.x>0.?uSb.y:uSb.x)*wx*wy; }
      if(kn==1.){ vec3 D=vec3(sg*.70710678,-.70710678,0.), J=vec3(sg*uSW,47.4,0.);
        // from chest to arm each point turns its own share of the way, and goes that share of the way with the joint
        if(aL.y<=0.){ float w=aL.x; vec3 r=p-J, r1=qr(qa(uAS[i].xyz,uAS[i].w*w),qr(qa(D,uAT[i].x*aL.z*w),r)), n1=qr(qa(uAS[i].xyz,uAS[i].w*w),qr(qa(D,uAT[i].x*aL.z*w),n));
          P=mix(P,uAJ[i]-uAD[i]+qr(uQc,r),w)+qr(uQc,r1-r)+uAD[i]*w; N=normalize(mix(N,qr(uQc,n),w)+qr(uQc,n1-n)); }
        else { vec4 q=qm(uAQ[i],qm(qa(uES[i].xyz,uES[i].w*aL.y),qa(D,uAT[i].y*aL.w))); vec3 r=p-J-D*30.; P=uAE[i]+qr(q,r)+uAX[i]*smoothstep(6.,25.,dot(r,D)); N=qr(q,n); } }
      else if(kn==2.){ vec3 D=vec3(sg*${Math.sin(LG).toFixed(8)},${(-Math.cos(LG)).toFixed(8)},0.), J=vec3(sg*uHW,0.,0.);
        if(aL.y<=0.){ float w=aL.x; vec3 r=p-J; float tw=uLT[i].x*smoothstep(-2.,30.,dot(position-J,D))*w; vec3 r1=qr(qa(uLS[i].xyz,uLS[i].w*w),qr(qa(D,tw),r)), n1=qr(qa(uLS[i].xyz,uLS[i].w*w),qr(qa(D,tw),n));
          P=mix(P,uLJ[i]+qr(uQp,r),w)+qr(uQp,r1-r); N=normalize(mix(N,qr(uQp,n),w)+qr(uQp,n1-n)); }
        else if(aL.z<=0.){ vec4 q=qm(uLQ[i],qa(uKS[i].xyz,uKS[i].w*aL.y)); P=uLK[i]+qr(q,p-J-D*42.); N=qr(q,n); }
        else { vec3 A=J+D*82.; vec4 q=qm(uSQ[i],qa(uFS[i].xyz,uFS[i].w*aL.z)); P=uLA[i]+qr(q,p-A); P+=qr(uFQ[i],vec3(0.,uLT[i].y*aL.z,0.));
          N=qr(q,n); if(aL.w>0.){ vec3 B=vec3(0.,-2.4,10.); vec4 t=qm(uFQ[i],qa(uTS[i].xyz,uTS[i].w*aL.w)); P=uLA[i]+qr(uFQ[i],B+vec3(0.,uLT[i].y,0.))+qr(t,p-A-B); N=qr(t,n); } } }
      else if(kn==3.){ vec4 q=qm(uQc,qa(uHd.xyz,uHd.w*aL.x)); vec3 P1=uNeck+qr(q,p-vec3(0.,52.,0.)); P=mix(P,P1,smoothstep(0.,.3,aL.x)); N=normalize(mix(N,qr(q,n),smoothstep(0.,.2,aL.x))); }
      vM0=m0*4.; vM1=m1*4.; vM2=m2*4.; vM3=m3*4.; vM4=m4*4.; vR=position;
      // skin folded against skin sits in its own shade: the front of a bent hip, the inside of an elbow, the back of a knee
      float oc=1.; { vec3 q=position; q.x=abs(q.x); vec3 D=vec3(${Math.sin(LG).toFixed(8)},${(-Math.cos(LG)).toFixed(8)},0.); float fl=max(0.,-uLS[i].x)*uLS[i].w, a=dot(q-vec3(uHW,0.,0.),D);
        if(kn==1.){ float b=dot(q-vec3(uSW,47.4,0.),vec3(.70710678,-.70710678,0.))-30.; oc=1.-.45*smoothstep(.8,2.2,uES[i].w)*smoothstep(6.,1.,abs(b))*smoothstep(-1.,2.5,q.z); }
        else if(kn!=3.) oc=1.-.55*smoothstep(.6,1.8,fl)*smoothstep(6.5,1.,abs(a+1.))*smoothstep(-2.,2.,q.z)-.45*smoothstep(.9,2.3,uKS[i].w)*smoothstep(7.,1.5,abs(a-42.))*smoothstep(1.,-3.,q.z);
        if(kn==0.||kn==2.){ float f2=min(max(0.,-uLS[0].x)*uLS[0].w,max(0.,-uLS[1].x)*uLS[1].w); oc*=1.-.6*smoothstep(1.4,2.1,f2)*smoothstep(8.,3.5,q.x)*smoothstep(-11.,-7.,q.y)*smoothstep(7.,2.,q.y)*smoothstep(0.,3.,q.z); } }
      vA=vec2(aK.y*oc, (kn==1.&&sg>0.)?1.-uMute.x*smoothstep(.2,.6,aL.x):(kn==2.&&sg>0.)?1.-uMute.y*smoothstep(.45,.75,aL.x):1.);
      vN=vec3(N.x,-N.y,-N.z); gl_Position=projectionMatrix*viewMatrix*vec4(P.x,-P.y,-P.z,1.); }`;
  const FS=`precision highp float; varying vec3 vN,vR; varying vec4 vM0,vM1,vM2,vM3,vM4; varying vec2 vA; uniform vec3 uBase,uTrim,uCloth; uniform float uKit,uFit,uSoft,uHW,uSW; uniform vec4 uHeat[${NG}]; uniform vec4 uPick; ${LIGHT}
    float cov=0.;
    void paint(float d,vec4 h,inout vec3 al,inout float gl,float mu,float sel){ if(h.a<=.002) return; float w=fwidth(d)*.8+.015, a=smoothstep(-w,w,d); if(a<=0.) return; cov=max(cov,a*mu*smoothstep(.0,.3,h.a)); float e=1.-smoothstep(0.,.55,d); vec3 c=mix(h.rgb,h.rgb*vec3(.62,.5,.5),e*.65); a*=h.a*mu; al=mix(al,c,a); gl+=a*(.16+uPick.z*sel); if(sel>0.){ float r=smoothstep(w*2.2+.30,w*.9+.12,d)*a; al=mix(al,vec3(1.,.90,.74),r*uPick.y*.9); gl+=r*uPick.y*.25; } }
    void main(){ vec3 N=normalize(vN), al=uBase; float gl=0.;
      if(uKit>.5){ float w; if(uKit<1.5){ float ax=abs(vR.x), t=(ax-uSW)*.7071-(vR.y-47.4)*.7071, l=(ax-uHW)*.17365-vR.y*.98481; w=smoothstep(.12,-.12,abs(t-50.)-1.7)*step(uSW-6.,ax)*step(-40.,vR.y)+smoothstep(.12,-.12,abs(l-75.)-1.7)*step(vR.y,-40.); }
        else w=smoothstep(12.62,12.38,vR.y)*smoothstep(-17.2,-16.9,vR.y)*step(abs(vR.x),24.); al=mix(al,uTrim,clamp(w,0.,1.)); }
      vec3 cl=vec3(0.); float cm=0.;
      // shorts, and her sports top, drawn on the resting body: hem, neckline and straps in front, a racer back behind
      if(uFit>.5){   // 1: shorts, 2: top and shorts
         float x=abs(vR.x), y=vR.y, k=smoothstep(-3.5,2.5,vR.z), nk=mix(38.+1.55*pow(max(0.,x-1.5),1.6),40.4+1.0*pow(max(0.,x-2.2),1.5),k), ar=mix(9.3+6.4*smoothstep(43.,31.,y),10.6+5.8*smoothstep(46.5,34.5,y),k);
        float top=min(min(y-27.4,nk-y),(ar-x)*.9), le=(x-uHW)*.17365-y*.98481, sho=min(min(12.6-.5*k-y,15.5-le),26.-x), d=uFit>1.5? max(top,sho): sho, w=fwidth(d)*.75+.02; float a=smoothstep(-w,w,d); cm=a; cl=mix(uCloth,uBase*.7,uSoft)*(1.-.28*smoothstep(w+.34,w*.5+.2,abs(d-.75))); }
      ${GA.map((a,g)=>`paint(${a},uHeat[${g}],al,gl,vA.y,step(abs(uPick.x-${g}.),.5));`).join(' ')}
      al=mix(al,cl,cm*(1.-cov));   // the muscles show through what they wear
      gl_FragColor=vec4(tone(studio(al,N,vA.x,0.,gl)),1.); }`;
  // the same body with every muscle in a flat colour of its own (red is its number, counting from 1): used once per tap to find what was tapped
  const PICK=`precision highp float; varying vec4 vM0,vM1,vM2,vM3,vM4; void main(){ float b=-.3,i=0.; ${GA.map((a,g)=>`if(${a}>b){ b=${a}; i=${g+1}.; }`).join(' ')} gl_FragColor=vec4(i/255.,0.,0.,1.); }`;
  FB.pickMat=U=>new THREE.ShaderMaterial({uniforms:U,vertexShader:VS,fragmentShader:PICK});
  const blankU=()=>{ const v3=()=>[new THREE.Vector3(),new THREE.Vector3()], v4=()=>[new THREE.Vector4(0,0,1,0),new THREE.Vector4(0,0,1,0)], one=()=>({value:new THREE.Vector3()}), q=()=>({value:new THREE.Vector4(0,0,0,1)});
    return Object.assign({uHip:one(),uTd:one(),uAn:one(),uLa:one(),uTu:one(),uNeck:one(),uSp:q(),uSb:{value:new THREE.Vector2()},uQc:q(),uQp:q(),uHd:q(),uSW:{value:19},uHW:{value:8},uBr:{value:0},uAJ:{value:v3()},uAE:{value:v3()},uAX:{value:v3()},uAD:{value:v3()},uDX:{value:null},uDM:one(),uJA:{value:Array.from({length:2*Math.ceil(NA/4)},()=>new THREE.Vector4())},uJL:{value:Array.from({length:2*Math.ceil((NS.H+NS.K)/4)},()=>new THREE.Vector4())},uAS:{value:v4()},uAQ:{value:v4()},uES:{value:v4()},uAT:{value:v3()},
      uLJ:{value:v3()},uLK:{value:v3()},uLA:{value:v3()},uLS:{value:v4()},uLQ:{value:v4()},uKS:{value:v4()},uSQ:{value:v4()},uFS:{value:v4()},uFQ:{value:v4()},uTS:{value:v4()},uLT:{value:v3()},uMute:{value:new THREE.Vector2()},uHeat:{value:FB.MUS.map(()=>new THREE.Vector4(0,0,0,0))},uPick:q(),uFit:{value:0},uSoft:{value:0}},SHARE); };
  // a plain studio finish for hands, weights and kit (gl: how much it shines)
  FB.plain=(col,gl,skin)=>new THREE.ShaderMaterial({uniforms:Object.assign({uCol: skin? SHARE.uBase: {value:lin(col)},uGl:{value:gl||0},uA:{value:1}},SHARE),
    vertexShader:`${skin?'attribute vec2 aK;':''} varying vec3 vN; varying float vA; void main(){ vN=normalize(mat3(modelMatrix)*normal); vA=${skin?'aK.y':'1.'}; gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); }`,
    fragmentShader:`precision highp float; varying vec3 vN; varying float vA; uniform vec3 uCol; uniform float uGl; ${LIGHT} void main(){ gl_FragColor=vec4(tone(studio(uCol,normalize(vN),vA,uGl,0.)),1.); }`});
  let SKIN=null;

  /* ---- posing ---- */
  const Q=(X,Y,Z)=>{ const m=new THREE.Matrix4().makeBasis(new THREE.Vector3(...X),new THREE.Vector3(...Y),new THREE.Vector3(...Z)); return new THREE.Quaternion().setFromRotationMatrix(m); };
  // the turn that takes a limb from its rest direction d0 (front z) to direction d with front f
  const limbQ=(d0,o0,d,f)=>{ const Z=nrm3(orth3(f,d)), O=cross3(d,Z), O0=cross3(d0,Zf); return Q(d,Z,O).multiply(Q(d0,Zf,O0).invert()); };
  // split a turn into a swing of the limb and a roll about its own rest direction
  function split(q,d0){ const v=new THREE.Vector3(...d0).applyQuaternion(q), a=new THREE.Vector3(...d0), sw=new THREE.Quaternion().setFromUnitVectors(a,v), tw=sw.clone().invert().multiply(q); let t=2*Math.atan2(tw.x*d0[0]+tw.y*d0[1]+tw.z*d0[2],tw.w); if(t>Math.PI) t-=2*Math.PI; if(t<-Math.PI) t+=2*Math.PI; return [axa(sw),t]; }
  function axa(q){ let {x,y,z,w}=q; if(w<0){ x=-x; y=-y; z=-z; w=-w; } const s=Math.hypot(x,y,z); return s<1e-6? [0,0,1,0]: [x/s,y/s,z/s,2*Math.atan2(s,w)]; }
  const setQ=(v,q)=>v.set(q.x,q.y,q.z,q.w);
  const mixIn=(V,b,w)=>{ for(let k=0;k<w.length;k++) V[b+(k>>2)].setComponent(k&3,w[k]); };
  function poseU(U,S,P,o){ U.uHip.value.set(...S.hip); U.uTd.value.set(...S.tdir); U.uAn.value.set(...S.ant); U.uLa.value.set(...S.lat); U.uTu.value.set(...S.tU); U.uNeck.value.set(...S.neckB);
    U.uSp.value.set(rad(S.cv),rad(S.tw),S.rl? rad(S.rl)*Math.max(0,S.up0==null? -S.tdir[1]: S.up0): 0,0);
    const qc=Q(S.latU,S.tU,S.antU), qcI=qc.clone().invert(), pf= S.pc? S.pant: S.ant, pd= S.pc? S.pdir: S.tdir, qp=Q(cross3(pd,pf),pd,pf), qpI=qp.clone().invert(); setQ(U.uQc.value,qc); setQ(U.uQp.value,qp);
    { const hu=nrm3(sub3(S.headC,S.neckB)), hf=nrm3(orth3(S.headAnt,hu)), qh=qcI.clone().multiply(Q(cross3(hu,hf),hu,hf)); U.uHd.value.set(...axa(qh)); }
    const sb=[0,0];
    for(const s of [-1,1]){ const i=s>0?1:0, a=S.arms[s], g=S.legs[s];
      if(a){ const d0=[s*S2,-S2,0], du=nrm3(sub3(a.E,a.sh)), df=nrm3(sub3(a.H,a.E)), q1=limbQ(d0,0,du,a.fU), q2=limbQ(d0,0,df,a.fF), [sw,tw]=split(qcI.clone().multiply(q1),d0), [e,et]=split(q1.clone().invert().multiply(q2),d0);
        U.uAJ.value[i].set(...a.sh); U.uAD.value[i].set(...sub3(a.sh,add3(add3(S.neckB,mul3(S.tU,-4.6)),mul3(S.latU,s*U.uSW.value))));
        mixIn(U.uJA.value,i*Math.ceil(NA/4),MIX.S([s*dot3(du,S.latU),dot3(du,S.tU),dot3(du,S.antU)]).concat(MIX.E(Math.min(150,e[3]*180/Math.PI)))); U.uAE.value[i].set(...a.E); U.uAX.value[i].set(...(o.ext&&o.ext[i]||[0,0,0])); U.uAS.value[i].set(...sw); U.uAT.value[i].set(tw,et,0); setQ(U.uAQ.value[i],q1); U.uES.value[i].set(...e);
        // the forearm turns with the hand, a little more the nearer the wrist
        const hd=o.H&&o.H[s]; if(hd){ const pm=orth3(mul3(hd.back,-1),df), ff=orth3(a.fF,df); if(len3(pm)>.15&&len3(ff)>.05){ const A=nrm3(ff), B=nrm3(pm); U.uAT.value[i].y+=Math.atan2(dot3(cross3(A,B),df),dot3(A,B)); } }
        sb[i]=(a.shUp||0)*.9; }
      if(g){ const d0=[s*LD[0],LD[1],0], dt=nrm3(sub3(g.K,g.hipJ)), ds=nrm3(sub3(g.A,g.K));
        // the knee is a hinge, so the front of the thigh faces away from where the shin folds; a straight leg keeps the plain front
        const hint=S.zx? cross3(dt,S.zx): [dt[1],-dt[0],0], sp=orth3(ds,dt), b=ss(.12,.5,len3(sp)); let ft= len3(hint)<.05? S.pant: nrm3(hint); if(b>0) ft=nrm3(add3(mul3(ft,1-b),mul3(nrm3(sp),-b)));
        // the front of the shin is the front of the thigh turned round the knee by however far it's bent
        const fs=nrm3(orth3(add3(mul3(dt,len3(sp)),mul3(ft,dot3(dt,ds))),ds));
        const q1=limbQ(d0,0,dt,ft), q2=limbQ(d0,0,ds,mul3(fs,1)), [sw,tw]=split(qpI.clone().multiply(q1),d0), kr=q1.clone().invert().multiply(q2);
        U.uLJ.value[i].set(...g.hipJ); U.uLK.value[i].set(...g.K); U.uLA.value[i].set(...g.A); U.uLS.value[i].set(...sw); setQ(U.uLQ.value[i],q1); U.uKS.value[i].set(...axa(kr)); setQ(U.uSQ.value[i],q2);
        const fd=nrm3(sub3(g.ball,g.A)), up0=orth3(add3(mul3(ds,-1),fs),fd), up=nrm3(len3(up0)<1e-3? mul3(ds,-1): up0), qf=Q(cross3(up,fd),up,fd), hz=nrm3(sub3(g.toe,g.ball)), tu=nrm3(orth3(add3(up,mul3(fd,-.0)),hz)), qt=Q(cross3(tu,hz),tu,hz);
        U.uFS.value[i].set(...axa(q2.clone().invert().multiply(qf))); setQ(U.uFQ.value[i],qf); U.uTS.value[i].set(...axa(qf.clone().invert().multiply(qt)));
        { const kl=axa(kr)[3]*180/Math.PI; mixIn(U.uJL.value,i*Math.ceil((NS.H+NS.K)/4),MIX.H([s*dot3(dt,cross3(pd,pf)),dot3(dt,pd),dot3(dt,pf)]).concat(MIX.K(Math.min(150,kl)))); }
        U.uLT.value[i].set(tw, 2.4*ss(.05,.6,fd[1])*ss(.6,.95,1-Math.abs(hz[1])), 0); } }
    U.uSb.value.set(sb[0],sb[1]); }

  /* ---- one figure ---- */
  const GEO=new Map();
  FB.geo=(bld,lod)=>{ const k=geoKey(bld,lod||0); if(GEO.has(k)){ const g=GEO.get(k); GEO.delete(k); GEO.set(k,g); return g; }
    while(GEO.size>=12){ const [ok,old]=GEO.entries().next().value; GEO.delete(ok); old.g.dispose(); }
    const b=bake(bld,lod===2?0:1), g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(b.pos,3)); g.setAttribute('normal',new THREE.BufferAttribute(b.nor,3)); g.setAttribute('aL',new THREE.BufferAttribute(b.aL,4)); g.setAttribute('aK',new THREE.BufferAttribute(b.aK,3)); b.ms.forEach((m,i)=>g.setAttribute('m'+i,new THREE.BufferAttribute(m,4,true))); g.setIndex(new THREE.BufferAttribute(b.idx,1));
    const e={g,SW:b.sc.SW,HW:b.sc.HW,bld,J:b.J}; GEO.set(k,e); return e; };
  // the lightest mesh that still looks smooth at this height in pixels (a finer one that's already built is used instead)
  FB.lodFor=(bld,px)=>{ const w= px>900? 1: px>430? 0: 2; for(const l of [1,0,2]){ if(l===w) return w; if((w===2||l===1&&w===0)&&GEO.has(geoKey(bld,l))) return l; } return w; };
  FB.make=function(scene,bld,o){ o=o||{}; const G=FB.geo(bld,o.lod), U=blankU(), mat=new THREE.ShaderMaterial({uniforms:U,vertexShader:VS,fragmentShader:FS}), mesh=new THREE.Mesh(G.g,mat); mesh.frustumCulled=false; mesh.matrixAutoUpdate=false; scene.add(mesh);
    const joined=g=>{ U.uDX.value=g.J.t; U.uDM.value.set(...g.J.dim); }; joined(G); U.uFit.value=FB.FIT[bld.f?'f':'m']; U.uSW.value=G.SW; U.uHW.value=G.HW; if(!SKIN) SKIN=FB.plain('#fff',0,true); const hs=(bld.f?.88:1)*(1+.03*((bld.mus&&bld.mus.arms||.5)-.5));
    const hands={}; for(const s of [-1,1]){ hands[s]={}; for(const k of ['grip','open','relax']){ const m=new THREE.Mesh(handGeo(k,s<0),SKIN); m.matrixAutoUpdate=false; m.visible=false; m.frustumCulled=false; scene.add(m); hands[s][k]=m; } }
    const M=new THREE.Matrix4(), fig={mesh,U,hands,mat,
      heat(m,muteA,muteL,colFn){ U.uMute.value.set(muteA?1:0,muteL?1:0); FB.MUS.forEach((k,g)=>{ const w=m[k]||0, c= colFn? colFn(k,w): FB.workCol(w); if(!c) U.uHeat.value[g].set(0,0,0,0); else { const q=lin(c[0]); U.uHeat.value[g].set(q.x,q.y,q.z,c[1]==null?1:c[1]); } }); },
      // hold: {s: how far past the hand's point the handle sits}; ho: which way each palm faces
      pose(S,P,H){ const ext=[null,null]; for(const s of [-1,1]){ const a=S.arms[s], h=hands[s], q=H[s]; for(const k in h) h[k].visible=false; if(!a||!q){ continue; } const m=h[q.kind]; m.visible=true; const Y=nrm3(q.dir), Z=nrm3(orth3(q.back,Y)), X=cross3(Y,Z); let o0;
          if(q.kind==='grip'){ o0=sub3(sub3(add3(a.H,mul3(q.df,q.off)),mul3(Y,GRIP[0]*hs)),mul3(Z,GRIP[1]*hs)); }
          else { o0=add3(add3(a.H,mul3(q.df,q.ext||0)),mul3(Z,-(q.drop||0))); }
          ext[s>0?1:0]=sub3(o0,a.H); const c=p=>new THREE.Vector3(p[0],-p[1],-p[2]).multiplyScalar(hs); M.makeBasis(c(X),c(Y),c(Z)).setPosition(o0[0],-o0[1],-o0[2]); m.matrix.copy(M); m.matrixWorldNeedsUpdate=true; }
        if(P.br!=null) U.uBr.value=P.br*.9; poseU(U,S,P,{ext,H}); },
      lod(px){ const l=FB.lodFor(bld,px), g=FB.geo(bld,l); if(mesh.geometry!==g.g){ mesh.geometry=g.g; joined(g); } },
      dispose(){ mat.dispose(); } };
    return fig; };
  FB.owns=g=>{ for(const e of GEO.values()) if(e.g===g) return true; for(const k in HANDS) if(HANDS[k]===g) return true; return false; };
  FB.ownsMat=m=>m===SKIN;
  };
  // how hard a muscle works in a move: main, helping, a little
  FB.workCol=w=> w<=0? null: w>=1? ['#d8402c',1]: w>=.5? ['#ef8654',.96]: ['#f3bd72',.9];
})();
