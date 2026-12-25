/* ---------- 3D form figure engine ----------
   World: X forward (the way the figure faces in the side view), Y down, Z sideways.
   Near limbs (aN, lN) sit on the -Z side, far limbs (aF, lF) on +Z.
   Sagittal angles: 0 = down, 90 = forward, 180 = up, 270 = back. */
const L = {T:52, UA:30, FA:27, TH:42, SH:40, FT:15, NECK:8, HR:9.5};
const GY = 181, BT = 146;
let BUILD = {bw:1, waist:1, sx:1};
const rad = d => d*Math.PI/180;
const r1 = n => Math.round(n*10)/10;
const add3=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]], sub3=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]], mul3=(a,s)=>[a[0]*s,a[1]*s,a[2]*s];
const dot3=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2], cross3=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const len3=a=>Math.hypot(a[0],a[1],a[2]), nrm3=a=>{ const l=len3(a)||1; return [a[0]/l,a[1]/l,a[2]/l]; };
const lerp3=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
const sag=a=>[Math.sin(rad(a)),Math.cos(rad(a)),0];
function rotX(v,a){ const c=Math.cos(rad(a)), s=Math.sin(rad(a)); return [v[0], v[1]*c-v[2]*s, v[1]*s+v[2]*c]; }
function rotY(v,a){ const c=Math.cos(rad(a)), s=Math.sin(rad(a)); return [v[0]*c+v[2]*s, v[1], -v[0]*s+v[2]*c]; }
function smooth(pts){
  const n=pts.length; let d=`M${r1(pts[0][0])},${r1(pts[0][1])}`;
  for(let i=0;i<n;i++){
    const p0=pts[(i-1+n)%n], p1=pts[i], p2=pts[(i+1)%n], p3=pts[(i+2)%n];
    d+=`C${r1(p1[0]+(p2[0]-p0[0])/6)},${r1(p1[1]+(p2[1]-p0[1])/6)} ${r1(p2[0]-(p3[0]-p1[0])/6)},${r1(p2[1]-(p3[1]-p1[1])/6)} ${r1(p2[0])},${r1(p2[1])}`;
  }
  return d+'Z';
}
/* An arm near full stretch: the elbow angle changes without limit as the hand nears the end of its reach, which reads as a snap.
   The last bit of reach is eased, so a long arm straightens gradually and the hand gives up less than half a centimetre. */
function softArm(R,T,pole){ const v=sub3(T,R), d=len3(v), k=1.4, a=L.UA+L.FA-k; return ik3(R, d>a? add3(R,mul3(v,(a+k*(1-Math.exp(-(d-a)/k)))/d)): T, L.UA,L.FA,pole); }
function ik3(R,T,l1,l2,pole){
  const dir=nrm3(sub3(T,R)); const dist=Math.max(Math.abs(l1-l2)+.01, Math.min(l1+l2-.01, len3(sub3(T,R))));
  const al=Math.acos(Math.max(-1,Math.min(1,(l1*l1+dist*dist-l2*l2)/(2*l1*dist))));
  let pp=sub3(pole,mul3(dir,dot3(pole,dir))); if(len3(pp)<1e-6) pp=[dir[1],-dir[0],0]; pp=nrm3(pp);
  const J=add3(R,add3(mul3(dir,l1*Math.cos(al)),mul3(pp,l1*Math.sin(al))));
  return [J, add3(J,mul3(nrm3(sub3(T,J)),l2))];
}
function mixV(a,b,t){
  if(typeof a==='number'&&typeof b==='number') return a+(b-a)*t;
  if(Array.isArray(a)&&Array.isArray(b)) return a.length===b.length? a.map((v,i)=>mixV(v,b[i],t)) : (t<.5?a:b);
  if(a&&b&&typeof a==='object'&&typeof b==='object'&&!Array.isArray(a)&&!Array.isArray(b)){
    const o={}; for(const k of new Set([...Object.keys(a),...Object.keys(b)])) o[k]=(k in a&&k in b)? mixV(a[k],b[k],t) : (k in a? a[k]: b[k]); return o; }
  return t<.5? a: b;
}
function fillPose(P,base){
  const O=Object.assign({},base||{},P);
  if(!O.aF||(P.aN&&!P.aF&&!(base&&base._aF))) O.aF=O.aN;
  if(O.lN&&(!O.lF||(P.lN&&!P.lF&&!(base&&base._lF)))) O.lF=JSON.parse(JSON.stringify(O.lN));
  return O;
}
// a body field (head tilt n, shoulder lift sh, spine curl cv, twist tw, side lean rl, head turn hy) that only a later pose sets
// starts from 0; otherwise the blend would hold it for the whole rep
const BODYF=['n','sh','cv','tw','rl','hy'];
function poses(an){
  if(an._A) return an;
  { const P=[an.A,an.M,an.B,...(an.keys||[])].filter(Boolean), A0=an.A||(an.keys&&an.keys[0]); if(A0) for(const f of BODYF) if(A0[f]==null&&P.some(q=>q[f]!=null)) A0[f]=0;
    if(P.some(q=>Array.isArray(q.hip)&&q.hip.length>2)) for(const q of P) if(Array.isArray(q.hip)&&q.hip.length<3) q.hip=[q.hip[0],q.hip[1],0]; }
  if(an.keys){ const K=[]; an.keys.forEach((k,i)=>{ const P=fillPose(k,i?K[i-1]:null); if(!i){ P._aF=!!k.aF; P._lF=!!k.lF; } K.push(P); });
    an._K=K; an._A=K[0]; an._B=an.cyc? K[Math.floor(K.length/2)]: K[K.length-1]; if(!an.cyc&&K.length>2) an._M=K[Math.floor((K.length-1)/2)]; return an; }
  const A=fillPose(an.A,null); A._aF=!!an.A.aF; A._lF=!!an.A.lF; an._A=A; an._B=fillPose(an.B,A); if(an.M) an._M=fillPose(an.M,A);
  return an;
}
// smooth curve through keyframes: joints ease in and out of each key the way a real body moves
function crV(p0,p1,p2,p3,t){
  if(typeof p1==='number'&&typeof p2==='number'){ const a=typeof p0==='number'?p0:p1, d=typeof p3==='number'?p3:p2;
    return .5*((2*p1)+(-a+p2)*t+(2*a-5*p1+4*p2-d)*t*t+(-a+3*p1-3*p2+d)*t*t*t); }
  if(Array.isArray(p1)&&Array.isArray(p2)&&p1.length===p2.length){ const ok=q=>Array.isArray(q)&&q.length===p1.length; return p1.map((v,i)=>crV(ok(p0)?p0[i]:v,v,p2[i],ok(p3)?p3[i]:p2[i],t)); }
  if(p1&&p2&&typeof p1==='object'&&typeof p2==='object'&&!Array.isArray(p1)&&!Array.isArray(p2)){ const o={};
    for(const k of new Set([...Object.keys(p1),...Object.keys(p2)])){ if(!(k in p1)||!(k in p2)){ o[k]= k in p1? p1[k]: p2[k]; continue; }
      const q0=p0&&typeof p0==='object'&&k in p0? p0[k]: p1[k], q3=p3&&typeof p3==='object'&&k in p3? p3[k]: p2[k]; o[k]=crV(q0,p1[k],p2[k],q3,t); } return o; }
  return t<.5? p1: p2;
}
// every pose remembers where in the move it was taken, for things that follow the move's clock, like a skipping rope
function poseAt(an,u){ const P=poseAt0(an,u); if(!P) return P;
  // breathing goes with the rep: in while the weight comes down, out while it goes up
  return Object.assign({},P,{_u:an.rope?u:undefined, br:an.loop? .4: tempoOf(an).first==='lift'? 1-u: u}); }
function poseAt0(an,u){ poses(an);
  // arm circles: the hand traces a real circle around the shoulder line
  if(an.circ){ const th=2*Math.PI*u, r=an.circ, P=Object.assign({},an._A), v=[r*Math.sin(th),r*Math.sin(th),90+r*Math.cos(th),90+r*Math.cos(th)]; P.aN=v; P.aF=v.slice(); return P; }
  if(an._K){ const K=an._K, n=K.length;
    if(an.cyc){ const x=((u%1)+1)%1*n, i=Math.floor(x)%n; return crV(K[(i-1+n)%n],K[i],K[(i+1)%n],K[(i+2)%n],x-Math.floor(x)); }
    const x=Math.max(0,Math.min(1,u))*(n-1), i=Math.min(n-2,Math.floor(x)); return crV(K[Math.max(0,i-1)],K[i],K[i+1],K[Math.min(n-1,i+2)],x-i); }
  if(an._M) return u<.5? mixV(an._A,an._M,u*2): mixV(an._M,an._B,(u-.5)*2); return mixV(an._A,an._B,u); }

/* ---------- skeleton ---------- */
const orth3=(v,a)=>sub3(v,mul3(a,dot3(v,a)));
function armFront(du,df,f0){
  let s0=orth3(f0,du); if(len3(s0)<1e-4){ s0=orth3([1,0,0],du); if(len3(s0)<1e-4) s0=orth3([0,-1,0],du); } s0=nrm3(s0);
  const b=orth3(df,du), m= dot3(df,du)<0? 1: len3(b);     // how bent: 0 straight, 1 at a right angle or more
  const w0=Math.min(1,m/.34), w=w0*w0*(3-2*w0), bn= len3(b)>1e-4? nrm3(b): s0;
  const U=nrm3(add3(mul3(s0,1-w),mul3(bn,w)));
  const c=orth3(mul3(du,-1),df), cn= len3(c)>1e-4? nrm3(c): null; let F0=orth3(U,df); F0= len3(F0)>1e-4? nrm3(F0): U;
  const F= cn? nrm3(add3(mul3(F0,1-w),mul3(cn,w))): F0;
  return [U,F]; }
/* A body can also be rolled (rx: about the front-to-back line, + tips the top of the body toward the far side; for someone lying
   along the floor that is a roll onto one side) and turned (ry: on the spot, + toward the near side). The pose is worked out as
   usual in the body's own frame, with every hand and foot target brought into it first, and the finished figure is then turned. */
const Z3=[0,0,1];
// a bar across the back rests on the skin of the upper back, and the hands hold it there
const barBack=(bld,bw)=> bld&&bld.mus&&typeof GL!=='undefined'&&GL.torsoDims? GL.torsoDims(bld)[18][3]+.4: -7*(bw||1);
function skeleton(an,P,bld){ if(!P.rx&&!P.ry){ const S=skeleton0(an,P,bld); S.zx=Z3; S.up0=-S.tdir[1]; return S; }
  const c=[P.hip[0],P.hip[1],P.hip[2]||0], R=v=>rotY(rotX(v,P.rx||0),P.ry||0), Ri=v=>rotX(rotY(v,-(P.ry||0)),-(P.rx||0)), inn=(p,s)=>{ const q=add3(c,Ri(sub3([p[0],p[1],s*p[2]],c))); return [q[0],q[1],s*q[2]]; };
  const arm=(q,s)=>{ if(!q||Array.isArray(q)||!Array.isArray(q.to)) return q; const o=Object.assign({},q,{to:inn([q.to[0],q.to[1],q.to[2]==null?18:q.to[2]],s)}); if(q.pole){ const v=Ri([q.pole[0],q.pole[1],s*q.pole[2]]); o.pole=[v[0],v[1],s*v[2]]; } return o; };
  const leg=(q,s)=> !q||Array.isArray(q)||!q.to? q: Object.assign({},q,{to:inn([q.to[0],q.to[1],q.to[2]==null?10:q.to[2]],s)});
  const an2=an? an._nl||(an._nl=Object.assign({},an,{noLift:1})): an, S=skeleton0(an2,Object.assign({},P,{rx:0,ry:0,aN:arm(P.aN,-1),aF:arm(P.aF,1),lN:leg(P.lN,-1),lF:leg(P.lF,1)}),bld);
  S.up0=-S.tdir[1]; S.zx=R(Z3); const pt=p=>add3(c,R(sub3(p,c)));
  for(const k of ['tdir','ant','lat','tU','antU','latU','pdir','pant','headAnt']) if(S[k]) S[k]=R(S[k]); for(const k of ['hip','neckB','headC','pc','dbc']) if(S[k]) S[k]=pt(S[k]);
  for(const s of [-1,1]){ const a=S.arms[s], l=S.legs[s]; if(a){ for(const k of ['sh','E','H']) a[k]=pt(a[k]); a.fU=R(a.fU); a.fF=R(a.fF); } if(l) for(const k of ['hipJ','K','A','heel','ball','toe']) l[k]=pt(l[k]); }
  return S; }
// where the shoulder joint goes as the arm points up (e) and forward (f): outward, up, forward. The body's shape was worked out with this
const FSW=.87;   // her shoulders, next to his
const shGive=(e,f)=>{ const k=smo01((e+.15)/1.05); return [-2*k,4.8*k,f>0? 1.7*smo01(f)*(1-.5*smo01(e)): -1.5*smo01(-f)]; };
function skeleton0(an,P,bld){
  // shoulder joints sit where the frame and shoulder muscle put them; fat widens the body around them, not the joints
  const bw=bld.bw, bwS= bld.mus? (1.08+.09*(bld.mus.sh-.5)+.05*(bld.mus.back-.5)+.06*Math.max(0,bld.fat-.3))*(bld.shF||1): bw;
  const SW=(17.2*bwS+.6)*(bld.f?FSW:1), HW=7.6*bw*(bld.f?1.07:1)*(bld.hpF||1);
  /* The spine. t is the line from hips to neck. cv curls it (degrees, + rounds forward the way a crunch does, - arches
     back), tw turns the chest on the hips (+ toward the near side), rl leans the whole trunk sideways (+ toward the near
     side). hy turns the head. All 0 gives the straight trunk every older pose was made with. */
  const cv=P.cv||0, tw=P.tw||0, rl=P.rl||0, cvr=rad(cv), chord= Math.abs(cv)>.05? Math.sin(cvr/2)/(cvr/2): 1, frm=t=>{ const u=sag(t), f=[-u[1],u[0],0]; return rl? [rotX(u,rl),rotX(f,rl)]: [u,nrm3(f)]; };
  const [tdir,ant]=frm(P.t), lat=rl? rotX([0,0,1],rl): [0,0,1], hip=[P.hip[0],P.hip[1],P.hip[2]||0], BG=bodyGrowth(bld);
  // lying down, a thicker back or belly lifts the body off the bench or floor instead of sinking into it
  // (noLift: a clip hinged forward or kneeling with nothing under the body, its feet or knees on the floor, keeps its hips put)
  // (on the feet and hinged forward there is nothing under the body either, so it fades out as the hips come up to standing height)
  if(BG&&!(an&&an.noLift)){ const up=-ant[1], low=smo01((hip[1]-106)/10); if(up>.5) hip[1]-=BG.back*low*smo01((up-.5)/.35); else if(up<-.5) hip[1]-=BG.front*low*smo01((-up-.5)/.35); }
  const [tU,antU0]=frm(P.t-cv/2), [pdir,pant]=frm(P.t+cv/2), antU= tw? rotAx(antU0,tU,-tw): antU0, latU= tw? rotAx(lat,tU,-tw): lat;   // chest and pelvis frames
  const neckB=add3(hip,mul3(tdir,L.T*chord)), shC=add3(neckB,mul3(tU,(P.sh||0)-4.6));
  let hd=sag(P.t-cv/2+(P.n||0)); if(rl) hd=rotX(hd,rl*.4); if(P.nl) hd=rotX(hd,P.nl); /* nl: ear toward the near shoulder */ const headC=add3(neckB,mul3(hd,L.NECK+L.HR*.85)); let headAnt=nrm3([-hd[1],hd[0],0]); { const hy= P.hy!=null&&P.hy? P.hy: tw*.35; if(hy) headAnt=rotAx(headAnt,hd,-hy); }
  const S={bld,hip,tdir,ant,lat,tU,antU,latU,pdir,pant,cv,tw,rl,neckB,headC,headAnt,arms:{},legs:{},ru:P._u||0,kr:P.kr||0,bw:P.bw||0,bp:P.bp};
  if(cv||tw||rl){ const q=spineAt(S,.01); S.pdir=q.u; S.pant=q.f; S.pc=q.c; }   // the hip end of the trunk, where the legs join
  for(const s of [-1,1]){
    const hipJ=[hip[0],hip[1],hip[2]+s*HW], spec=s<0? P.lN: P.lF;
    if(spec){ let K,A,fa;
      if(Array.isArray(spec)){ const [th,shn,f,ab]=spec; K=add3(hipJ,mul3(rotX(sag(th),s*(ab||0)),L.TH)); A=add3(K,mul3(rotX(sag(shn),s*(ab||0)),L.SH)); fa=f; }
      else { const T=[spec.to[0],spec.to[1],s*(spec.to[2]!=null? spec.to[2]: HW+2)], dir=nrm3(sub3(T,hipJ));
        const pole=add3(mul3([dir[1],-dir[0],0],spec.k||1),[0,0,s*(spec.kz==null?.22:spec.kz)]); [K,A]=ik3(hipJ,T,L.TH,L.SH,pole); fa=spec.f==null?90:spec.f; }
      // foot = heel to ball; the toes bend at the ball and stay flat on whatever the foot stands on
      const toe= !Array.isArray(spec)&&spec.toe!=null? spec.toe: (an&&an.toe)||8, fd=nrm3(rotY(sag(fa),-s*toe)), ball=add3(A,mul3(fd,10)); let hz=[fd[0],0,fd[2]]; hz= len3(hz)>.15? nrm3(hz): nrm3(rotY([1,0,0],-s*toe));
      if(fd[1]<-.05){ const w=smo01((-fd[1]-.05)/.3); hz=nrm3(add3(mul3(hz,1-w),mul3(fd,w))); }   // toes pointing up: in line with the foot
      // a foot off the floor: the toes relax in line with the foot, curling slightly, instead of staying flat on nothing
      if(an&&an.toes==='free'&&ball[1]<GY-4){ const tilt=Math.min(1,(GY-4-ball[1])/6); hz=nrm3(add3(mul3(hz,1-tilt),mul3(nrm3(add3(fd,mul3(sub3(mul3([0,1,0],1),mul3(fd,fd[1])),.18))),tilt))); }
      S.legs[s]={hipJ,K,A,heel:add3(A,mul3(fd,-3.5)),ball,toe:add3(ball,mul3(hz,5.5))};
    }
  }
  if(an&&(an.db==='hip'||an.db==='barhip')&&S.legs[-1]){ // dumbbell resting in the hip crease, clear of belly and thighs
    const K=lerp3(S.legs[-1].K,S.legs[1]?S.legs[1].K:S.legs[-1].K,.5), th=nrm3([K[0]-hip[0],K[1]-hip[1],0]);
    const c=Math.max(-1,Math.min(1,dot3(th,tdir))), half=Math.acos(c)/2, dir=nrm3(add3(add3(tdir,th),mul3(ant,.25)));
    // resting on the front of the hips: as far out as the body is deep there, plus the thickness of the bar or dumbbell
    const D=bld.mus&&typeof GL!=='undefined'&&GL.torsoDims? GL.torsoDims(bld)[1][2]: 0, off= D? D+(an.db==='barhip'? 1.9: 7.4): (an.db==='barhip'? 13.2: 17.2)*bw;
    S.dbc=add3(hip,mul3(dir,off/Math.max(.5,Math.sin(half)))); }
  for(const s of [-1,1]){
    const sh0=add3(shC,mul3(latU,s*SW)), spec=s<0? P.aN: P.aF; if(!spec) continue;
    let E,H,fU,fF,sh=sh0,shUp=P.sh||0;
    const solve=()=>{
    const angArm=(a)=>{ const [u,f,ab,abf]=a; const du=rotX(sag(u),s*(ab||0)), df=rotX(sag(f),s*(abf||0));
      return {E:add3(sh,mul3(du,L.UA)), H:add3(add3(sh,mul3(du,L.UA)),mul3(df,L.FA)), fU:rotX(sag(u+90),s*(ab||0)), fF:rotX(sag(f+90),s*(abf||0))}; };
    if(Array.isArray(spec)){ ({E,H,fU,fF}=angArm(spec)); }
    else if(spec.ang){ ({E,H,fU,fF}=angArm(spec.ang)); if(spec.hz!=null){ const T=[H[0],H[1],s*spec.hz], e0=sub3(E,lerp3(sh,T,.5)); [E,H]=softArm(sh,T,add3(len3(e0)>1e-3? nrm3(e0): e0,mul3(fU,-.6))); } }
    else {
      let T;
      if(spec.rel){ const t0=Math.max(0,Math.min(1,(L.T-4.6-spec.rel[1])/L.T)); T=add3(add3(add3(shC,mul3(antU,an&&an.db==='barback'? barBack(bld,bw): spec.rel[0]+(BG? BG.frontAt(t0): 0))),mul3(tU,-spec.rel[1])),mul3(latU,s*(spec.rel[2]!=null? spec.rel[2]: SW))); }
      // off: a hand that stays a fixed distance from the hips (a pad or bar resting there), z counted outward
      else if(spec.to==='hip'&&spec.off) T=[hip[0]+spec.off[0],hip[1]+spec.off[1],hip[2]+s*(spec.off[2]+(BG? BG.sideAt(-spec.off[1]/L.T): 0))];
      else if(spec.to==='hip'){ T= S.dbc? add3(S.dbc,[0,0,s*(an.db==='barhip'? 25: spec.w||6)]): add3(hip,mul3(ant,13*bw)); if(!S.dbc) T[2]=s*12; }
      // knee: both hands hold the handle of a dumbbell resting across the lower thighs, just behind the knees
      else if(spec.to==='knee'){ const lg=S.legs[-1]; T=lg? [lg.K[0]-8,lg.K[1]-8*bw-6,s*5.5]: H; }
      else T=[spec.to[0],spec.to[1],s*(spec.to[2]!=null? spec.to[2]: SW)];
      // orb: the hand on a sphere around the shoulder (sagittal angle, reach), so swings between keys follow an arc instead of cutting
      // through the body; ow blends from the world target (0, e.g. hands planted on the floor) to the orb (1)
      if(spec.orb){ const w=Math.max(0,Math.min(1,spec.ow==null?1:spec.ow)), d=sag(spec.orb[0]), O=[sh[0]+d[0]*spec.orb[1],sh[1]+d[1]*spec.orb[1],T[2]]; T=lerp3(T,O,w); }
      const dir=nrm3(sub3(T,sh)), pole= spec.pole? [spec.pole[0],spec.pole[1],s*spec.pole[2]]: add3(mul3([dir[1],-dir[0],0],spec.e||1),[0,0,s*(spec.el==null?.25:spec.el)]);
      [E,H]=softArm(sh,T,pole); fU=mul3(pole,-1);
    } };
    solve();
    // the shoulder blade moves with the arm: up as it goes overhead, round the ribs as it reaches forward, back as the elbow is
    // drawn behind the body. The joint shifts first and the arm is solved again from there, so hands stay on what they hold.
    if(bld.mus){ const d=nrm3(sub3(E,sh0)), e=dot3(d,tU), f=dot3(d,antU), g=shGive(e,f), up=g[1]*(1-.85*Math.max(0,Math.min(1,(P.sh||0)/5)));   // a shrug and a raised arm lift the same shoulder blade, so they don't add up
      sh=add3(add3(add3(sh0,mul3(tU,up)),mul3(antU,g[2])),mul3(latU,s*g[0])); shUp=(P.sh||0)+up-g[1]; solve(); }
    // which way the front of each arm part faces, the way a real arm works: the biceps and the front of the forearm
    // face the inside of the elbow bend. A nearly straight arm keeps the front it would have bent toward, so the arm
    // never spins about itself as it straightens or as the joints pass through awkward angles.
    [fU,fF]=armFront(nrm3(sub3(E,sh)),nrm3(sub3(H,E)),fU);
    const fl= Array.isArray(spec)? 0: spec.flat===true? 1: Math.max(0,Math.min(1,+spec.flat||0));
    S.arms[s]={sh,shUp,E,H,fU,fF,flat:fl>=.5,fl};
    // fd, bn: a flat hand on something other than the floor (a wall): which way the fingers point and the back of the hand faces
    if(spec.fd){ S.arms[s].fd=spec.fd; S.arms[s].bn=spec.bn; }
  }
  // hands that share one weight or handle stay on it; only free arms and single hands are moved
  // (on a shared weight, handle or cable only the elbows give way: the hands stay where they are)
  if(bld.mus&&typeof GL!=='undefined'&&GL.torsoDims) clearArms(S,P,bld,!!(an&&(['two','kb','kbn','bar','barhip','barback','lbar','handle','ez'].includes(an.db)||(an.lines||[]).length)), an&&(['two','kb','kbn','bar','lbar','handle','ez','pair','near','far'].includes(an.db)? an.db: (an.lines||[]).some(l=>l.k==='rope')&&'rope'));
  return S;
}
/* Keep the arms outside the body. A bigger chest, wider lats or a belly would otherwise swallow arms posed for an
   average build. Free arms (set by angles) swing out at the shoulder just enough to clear; arms reaching for something
   (a bar, the floor, a handle) keep the hand where it is and bend the elbow outward instead. */
const smo01=x=>{ x=Math.max(0,Math.min(1,x)); return x*x*(3-2*x); };
// how much thicker this body's torso is than the average build the poses were made for: back (lying on it), front (belly)
function bodyGrowth(bld){ if(!bld.mus||typeof GL==='undefined'||!GL.torsoDims) return null; const k='bg'+(bld.key||'')+bld.bw; if(bodyGrowth.c&&bodyGrowth.c.k===k) return bodyGrowth.c.v;
  const N={bw:1.08,waist:1.08,f:bld.f,fat:.3,mus:{arms:.5,sh:.5,chest:.5,back:.5,core:.5,glutes:.5,legs:.5,calves:.5},belly:1,hips:1,shF:1,hpF:1,key:'neutral'};
  const A=GL.torsoDims(bld), B=GL.torsoDims(N); let back=0, front=0; for(let i=3;i<=17;i++){ if(i>=11) back=Math.max(back,(B[i][3]-A[i][3])); if(i>=4&&i<=15) front=Math.max(front,A[i][2]-B[i][2]); }
  const v={back:Math.max(0,back), front:Math.max(0,front), sideAt:t=>{ const x=Math.max(0,Math.min(1,t))*20, i=Math.min(19,Math.floor(x)), q=x-i; return Math.max(0,(A[i][1]-B[i][1])*(1-q)+(A[i+1][1]-B[i+1][1])*q); }, frontAt:t=>{ const x=Math.max(0,Math.min(1,t))*20, i=Math.min(19,Math.floor(x)), q=x-i; return Math.max(0,(A[i][2]-B[i][2])*(1-q)+(A[i+1][2]-B[i+1][2])*q); }};
  bodyGrowth.c={k,v}; return v; }
const rotAx=(v,k,deg)=>{ const a=rad(deg), c=Math.cos(a), s2=Math.sin(a), d=dot3(k,v); return add3(add3(mul3(v,c),mul3(cross3(k,v),s2)),mul3(k,d*(1-c))); };
// the trunk at a point along the spine (0 hips, 1 base of the neck): its centre, direction, front and side
// leaning sideways: the pelvis stays level over the legs and the lean comes in through the waist (how much is still to come at s,
// and how far the centre line sits off the straight line from hips to neck)
const leanAt=(S,s)=>{ if(!S.rl) return [0,0]; const r=rad(S.rl)*Math.max(0,S.up0==null? -S.tdir[1]: S.up0), x=Math.max(0,Math.min(1,s/.35)), F=x>=1? .175: .35*(x-x*x*x+x*x*x*x/2); return [r*(1-smo01(x)), L.T*r*(F-.175*Math.max(0,Math.min(1,s)))]; };
function spineAt(S,s){ const L0=L.T; if(!S.cv&&!S.tw&&!S.rl) return {c:add3(S.hip,mul3(S.tdir,s*L0)),u:S.tdir,f:S.ant,l:S.lat};
  const c=rad(S.cv), q=Math.max(0,Math.min(1,s)), a=-c/2+c*q; let y,z; if(Math.abs(c)<.001){ y=L0*q; z=0; } else { y=L0*(Math.sin(a)+Math.sin(c/2))/c; z=L0*(Math.cos(c/2)-Math.cos(a))/c; }
  let u=add3(mul3(S.tdir,Math.cos(a)),mul3(S.ant,Math.sin(a))); let f=sub3(mul3(S.ant,Math.cos(a)),mul3(S.tdir,Math.sin(a))), l=S.lat; let p=add3(add3(add3(S.hip,mul3(S.tdir,y)),mul3(S.ant,z)),mul3(u,(s-q)*L0));
  if(S.rl){ const [h,o]=leanAt(S,s), u0=u; p=add3(p,mul3(l,o)); u=add3(mul3(u0,Math.cos(h)),mul3(l,Math.sin(h))); l=sub3(mul3(l,Math.cos(h)),mul3(u0,Math.sin(h))); }
  const w=S.tw*smo01((q-.05)/.8); if(w){ f=rotAx(f,u,-w); l=rotAx(l,u,-w); } return {c:p,u,f,l}; }
// how far along the spine a point is, and where it sits across it: [along, side, front]
function onSpine(S,p){ let s=dot3(sub3(p,S.hip),S.tdir)/L.T; for(let k=0;k<(S.cv||S.rl?3:0);k++){ const q=spineAt(S,s); s+=dot3(sub3(p,q.c),q.u)/L.T; } const q=spineAt(S,s), d=sub3(p,q.c); return [s,dot3(d,q.l),dot3(d,q.f),q]; }
function clearArms(S,P,bld,hold,kit){ const D=GL.torsoDims(bld), fat=Math.max(0,bld.fat-.3);
  const dims=t=>{ const x=Math.max(0,Math.min(1,t))*20, i=Math.min(19,Math.floor(x)), k=x-i, A=D[i], B=D[i+1]; return [A[1]+(B[1]-A[1])*k, A[2]+(B[2]-A[2])*k, A[3]+(B[3]-A[3])*k]; };
  const pen=(p,r)=>{ const [t,x0,z]=onSpine(S,p); if(t<-.04||t>.8) return 0; const [sd,fr,bk]=dims(t), x=Math.abs(x0);
    const zz= z>=0? z/(fr+r): z/(bk-r), q=(x/(sd+r))**2.4+Math.abs(zz)**2.4; return q<1? 1-q: 0; };
  /* A bar, handle or weight in the hands stops at the skin: on a bigger chest or belly the hands move straight out from it (both
     together when they share it), just far enough, and the elbows follow. */
  if(kit){ const own=s=>{ const q=s<0? P.aN: P.aF; return S.arms[s]&&q&&!(S.arms[s].fl>0)&&!(kit==='near'&&s>0)&&!(kit==='far'&&s<0)&&(Array.isArray(q)? hold: Array.isArray(q.to)&&!q.orb); }, sets= own(-1)&&own(1)&&hold? [[-1,1]]: [-1,1].filter(own).map(s=>[s]);
    // how deep a point is under the skin, faded out past the hips and up at the shoulders so nothing ever jumps
    const deep=p=>{ const [t,x0,z]=onSpine(S,p), [sd,fr,bk]=dims(t), r=2.6, zz= z>=0? z/(fr+r): z/(bk-r), q=(Math.abs(x0)/(sd+r))**2.4+Math.abs(zz)**2.4; return [q<1?1-q:0,t,x0,z]; };
    for(const g of sets){ const H0=g.map(s=>S.arms[s].H), mid= g.length>1? lerp3(H0[0],H0[1],.5): H0[0], [,t,x0,z]=deep(mid); if(z<=0) continue;
      const fade=smo01((t+.12)/.12)*smo01((1-t)/.2)*(g.length>1? 1: smo01((z/(Math.abs(x0)+1)-.3)/.5)); if(fade<=0) continue;
      // arms set by angles swing forward from the shoulder, arms reaching for a point move their hand straight out
      const swing=Array.isArray(g[0]<0? P.aN: P.aF), mv=(p,i,k)=> swing? add3(S.arms[g[i]].sh,rotAx(sub3(p,S.arms[g[i]].sh),S.latU,-k*1.1)): add3(p,mul3(S.antU,k));
      const pts=k=>{ const h=H0.map((p,i)=>mv(p,i,k)); return g.length>1? [h[0],h[1],lerp3(h[0],h[1],.5),lerp3(h[0],h[1],.25),lerp3(h[0],h[1],.75)]: h; }, out=k=>pts(k).some(p=>deep(p)[0]>0); if(!out(0)) continue;
      let hi=0; while(hi<16){ hi+=2; if(!out(hi)) break; } let lo=hi-2; for(let k=0;k<7;k++){ const m=(lo+hi)/2; if(out(m)) lo=m; else hi=m; }
      g.forEach((s,i)=>{ const a=S.arms[s]; if(swing){ a.E=mv(a.E,i,hi*fade); a.H=mv(a.H,i,hi*fade); a.fU=rotAx(a.fU,S.latU,-hi*fade*1.1); a.fF=rotAx(a.fF,S.latU,-hi*fade*1.1); return; } const e0=add3(sub3(a.E,lerp3(a.sh,a.H,.5)),mul3(a.fU,-3)); [a.E,a.H]=softArm(a.sh,add3(H0[i],mul3(S.antU,hi*fade)),e0); [a.fU,a.fF]=armFront(nrm3(sub3(a.E,a.sh)),nrm3(sub3(a.H,a.E)),a.fU); }); } }
  for(const s of [-1,1]){ const a=S.arms[s], spec=s<0? P.aN: P.aF; if(!a||!spec||a.fl>0) continue;
    const rU=5.2+1.6*fat, rF=4.4+1.1*fat, hit=()=>pen(lerp3(a.sh,a.E,.6),rU)+pen(a.E,rU*.9)+pen(lerp3(a.E,a.H,.5),rF)+pen(a.H,3.4);
    if(!hit()) continue;
    const free= Array.isArray(spec)||!!spec.ang; if(free&&hold) continue;
    if(free){ // (a hanging arm swings out sideways, an arm held out in front swings out level)
      let ax=cross3(nrm3(sub3(a.E,a.sh)),mul3(S.latU,s)); ax= len3(ax)>.15? nrm3(ax): S.antU; const probe=rotAx(sub3(a.H,a.sh),ax,5); if(probe[2]*s<sub3(a.H,a.sh)[2]*s) ax=mul3(ax,-1);
      // the smallest swing that clears, found to a small fraction of a degree so the arm glides instead of stepping
      const E0=sub3(a.E,a.sh), H0=sub3(a.H,a.sh), set=d=>{ a.E=add3(a.sh,rotAx(E0,ax,d)); a.H=add3(a.sh,rotAx(H0,ax,d)); }; let hi=0; while(hi<48){ hi+=4; set(hi); if(!hit()) break; }
      let lo=hi-4; for(let k=0;k<7;k++){ const m=(lo+hi)/2; set(m); if(hit()) lo=m; else hi=m; } set(hi); }
    else if(Array.isArray(spec.to)||spec.to==='hip'||spec.to==='knee'||spec.rel){ const H=a.H, e0=nrm3(add3(sub3(a.E,lerp3(a.sh,H,.5)),mul3(a.fU,-.6)));
      const set=k=>{ [a.E,a.H]=ik3(a.sh,H,L.UA,L.FA,add3(e0,mul3(S.latU,s*k))); }, hitE=()=>pen(lerp3(a.sh,a.E,.6),rU)+pen(a.E,rU*.9)+pen(lerp3(a.E,a.H,.4),rF); if(!hitE()) continue;   // the hand stays put, so only the elbow side counts
      let hi=0; while(hi<3){ hi+=.3; set(hi); if(!hitE()) break; }
      let lo=hi-.3; for(let k=0;k<7;k++){ const m=(lo+hi)/2; set(m); if(hitE()) lo=m; else hi=m; } set(hi); }
    else continue;
    [a.fU,a.fF]=armFront(nrm3(sub3(a.E,a.sh)),nrm3(sub3(a.H,a.E)),a.fU); } }

/* ---------- cameras ---------- */
function camera(view,ox,an){
  // side: from the figure's left, a little in front. front: facing the figure. back: from behind and above, for muscles on the back
  const D0=[0,1,0]; let F;
  if(view==='side'){ const p=rad(an&&an.yaw!=null? an.yaw: 16); F=[-Math.sin(p),0,Math.cos(p)]; }
  else if(view==='back'){ const p=rad(24); F=[Math.cos(p),0,Math.sin(p)]; }
  else { const p=rad(15); F=[-Math.cos(p),0,Math.sin(p)]; }
  const R=[F[2],0,-F[0]];
  const f=rad(view==='back'? ((an&&an.pitchB)||32): ((an&&an.pitch)||14)), F2=nrm3(add3(mul3(F,Math.cos(f)),mul3(D0,Math.sin(f)))), D2=nrm3(sub3(mul3(D0,Math.cos(f)),mul3(F,Math.sin(f))));
  const z=(an&&an.zoom)||1;
  return {view, R, D:D2, F:F2, O: view==='side'? [120,118,0]: [ox,118,0], cx: view==='side'? 120: 75, cy:118, s:z};
}
const proj=(p,c)=>{ const d=sub3(p,c.O); return [c.cx+c.s*dot3(d,c.R), c.cy+c.s*dot3(d,c.D)]; };
const depthOf=(p,c)=>-dot3(sub3(p,c.O),c.F);

/* ---------- body part profiles: [t, front, back, side] radii ---------- */
const PROF3 = {
  thigh:[[0,7.2,7.0,7.2],[.14,8.2,7.8,7.5],[.4,7.9,7.3,6.9],[.7,6.6,6.0,5.9],[.9,5.3,5.0,5.0],[1,4.8,4.7,4.8]],
  shin:[[0,4.9,4.8,4.7],[.12,4.6,6.3,5.2],[.3,4.3,6.6,5.0],[.5,3.8,5.2,4.4],[.75,3.0,3.5,3.3],[1,2.7,2.8,2.9]],
  uarm:[[0,5.0,5.2,5.4],[.3,5.0,5.5,5.0],[.55,5.2,5.1,4.7],[.8,4.4,4.5,4.3],[1,3.9,4.0,4.1]],
  farm:[[0,3.8,3.9,4.0],[.2,4.2,4.1,4.5],[.5,3.4,3.4,3.6],[.8,2.6,2.7,3.0],[1,2.2,2.3,2.8]],
  torso:[[0,9.5,11.5,13.6],[.15,8.8,9.8,13.4],[.33,8.4,8.8,12.8],[.55,9.4,9.6,13.8],[.76,10.2,10.2,14.7],[.9,9.2,9.6,14.2],[1,6.4,7.4,10.5]],
  neck:[[0,5.0,5.6,5.8],[1,4.4,4.8,4.9]],
  foot:[[0,3.1,3.2,3.5],[.7,2.5,2.7,3.9],[1,2.1,2.3,3.8]],
  toes:[[0,2.0,2.1,3.6],[1,1.3,1.4,2.6]],
  delt:[[0,4.5,4.7,5.2],[.2,5.0,5.2,6.1],[.45,4.8,5.0,5.8],[.75,4.2,4.4,5.0],[1,3.4,3.4,4.0]],
  trap:[[0,3.2,2.8,4.0],[.6,3.0,2.6,4.2],[1,2.6,2.4,3.8]],
  hand:[[0,1.8,1.9,3.3],[.45,1.9,1.9,3.9],[.8,1.6,1.6,3.6],[1,1.2,1.2,2.8]]
};
const REG3 = {
  thigh:[['quads',.06,.9,-55,78],['hamstrings',.12,.94,122,238],['adductors',.08,.55,-150,-80]],
  shin:[['calves',.04,.64,108,252],['_tib',.08,.75,-12,55]],
  uarm:[['biceps',.36,.92,-52,52],['triceps',.3,.92,122,238]],
  farm:[['forearms',.04,.7,-110,108],['forearms',.04,.66,112,250]],
  torso:[['chest',.6,.95,10,76],['chest',.6,.95,-76,-10],['abs',.07,.57,-22,22],['obliques',.12,.55,30,92],['obliques',.12,.55,-92,-30],
         ['lats',.42,.86,98,158],['lats',.42,.86,-158,-98],['upper_back',.74,.98,152,208],['traps',.88,1.1,135,225],['lower_back',.05,.45,158,202]],
  delt:[['front_delts',0,1,-46,32],['rear_delts',0,1,150,226],['side_delts',0,1,34,148]],
  trap:[['traps',.02,.85,-80,80]]
};
const mcls=w=> w>=1?'h1': w>=.5?'h2': w>0?'h3':'mz';
function profAt(p,t){ t=Math.max(0,Math.min(1,t)); if(t<=p[0][0]) return p[0].slice(1);
  for(let i=1;i<p.length;i++) if(t<=p[i][0]){ const a=p[i-1], b=p[i], k=(t-a[0])/(b[0]-a[0]); return [1,2,3].map(j=>a[j]+(b[j]-a[j])*k); }
  return p[p.length-1].slice(1); }
let C0=null;
function mkCtx(p){ return {p,n:0,defs:'',clip(d){ const id=this.p+'c'+(this.n++); this.defs+=`<clipPath id="${id}">${d}</clipPath>`; return id; }}; }
function limb3(A,B,key,fHint,latS,m,cam,o){
  o=o||{}; const prof=o.prof||PROF3[key], sc=o.sc||1;
  const ax=nrm3(sub3(B,A)); let f=sub3(fHint,mul3(ax,dot3(fHint,ax))); if(len3(f)<1e-3) f= Math.abs(ax[1])<.9? [0,-1,0]: [1,0,0]; f=nrm3(sub3(f,mul3(ax,dot3(f,ax))));
  let l=cross3(ax,f); if(l[2]*latS<0) l=mul3(l,-1); l=nrm3(l);
  const a2=proj(A,cam), b2=proj(B,cam), dx=b2[0]-a2[0], dy=b2[1]-a2[1], dl=Math.hypot(dx,dy);
  const ux= dl>1e-3? dx/dl: 1, uy= dl>1e-3? dy/dl: 0, px=-uy, py=ux;
  const p3=add3(mul3(cam.R,px),mul3(cam.D,py)), qf=dot3(p3,f), ql=dot3(p3,l), cf=dot3(cam.F,f), cl=dot3(cam.F,l);
  const offs=(t,t0,t1,step,all)=>{ const r=profAt(prof,t); let mn=1e9,mx=-1e9,vis=false;
    for(let th=t0; th<=t1+1e-6; th+=step){ const c=Math.cos(rad(th)), s=Math.sin(rad(th)), rf=c>=0? r[0]: r[1];
      if(!all){ if((c/rf)*cf+(s/r[2])*cl>=0) continue; }
      const v=(rf*c*qf+r[2]*s*ql)*sc; vis=true; if(v<mn) mn=v; if(v>mx) mx=v; }
    return vis? [mn,mx]: null; };
  const at=(t,v)=>[a2[0]+dx*t+px*v, a2[1]+dy*t+py*v];
  const ts=[...new Set([0,.12,.25,.38,.5,.62,.75,.88,1,...prof.map(x=>x[0])])].sort((a,b)=>a-b);
  const plus=[], minus=[]; let e0=null,e1=null;
  for(const t of ts){ const [mn,mx]=offs(t,0,345,15,true); plus.push(at(t,mx)); minus.push(at(t,mn)); if(t===0) e0=[mn,mx]; if(t===1) e1=[mn,mx]; }
  const capLen=(e)=>(e[1]-e[0])*.42*Math.max(.35,Math.sqrt(Math.max(0,1-dot3(ax,cam.F)**2)));
  const cB=[at(1,(e1[0]+e1[1])/2)[0]+ux*capLen(e1), at(1,(e1[0]+e1[1])/2)[1]+uy*capLen(e1)];
  const cA=[at(0,(e0[0]+e0[1])/2)[0]-ux*capLen(e0), at(0,(e0[0]+e0[1])/2)[1]-uy*capLen(e0)];
  const d=smooth([...plus,cB,...minus.reverse(),cA]);
  // body parts are drawn as flat pieces of one figure (fill class filled in per chain); worked muscles glow like a heat map
  const regs=(o.regs||REG3[key]||[]).filter(r=>!o.mute&&(m[r[0]]||0)>0);
  let h='';
  if(regs.length){
    const id=C0.clip(`<path d="${d}"/>`); let g='';
    for(const [mk,t0,t1,th0,th1] of regs){
      const w=m[mk]||0, cls=mcls(w);
      for(const [k,op] of heatLayers()){
        const tc=(t0+t1)/2, th=(t1-t0)/2*k, ac=(th0+th1)/2, ah=(th1-th0)/2*Math.min(1,k+.15), a0=tc-th, a1=tc+th;
        const N=10, P1=[], P2=[];
        for(let q=0;q<=N;q++){ const t=a0+(a1-a0)*q/N, r=offs(t,ac-ah,ac+ah,6,false); if(!r) continue; const tp=Math.pow(Math.sin(Math.PI*q/N),FIG2D.crisp? .5: .62), mid=(r[0]+r[1])/2;
          P1.push(at(t,mid+(r[1]-mid)*tp)); P2.push(at(t,mid+(r[0]-mid)*tp)); }
        if(P1.length<3) continue;
        g+=`<path d="${smooth([...P1,...P2.reverse()])}" class="${cls}" opacity="${op}"/>`;
      }
    }
    h=heatWrap(id,g);
  }
  return {d:(depthOf(A,cam)+depthOf(B,cam))/2+(o.bias||0), F:`<path d="${d}" class="%T%"/>`, h, o:`<path d="${d}"/>`, g:{a:A,b:B,prof,sc,key}};
}
// heat glow: outer halo, middle, hot core
const HEATL=[[1,.5],[.58,1]];
const FIG2D={crisp:false};
const heatLayers=()=> FIG2D.crisp? [[.94,1]]: HEATL;
const heatWrap=(clip,g)=> FIG2D.crisp? `<g clip-path="url(#${clip})">${g}</g>`: `<g clip-path="url(#${clip})"><g filter="url(#${C0.p}hb)">${g}</g></g>`;
const HB=p=>`<filter id="${p}hb" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="1.5"/></filter>`;
function sphere(c,r,cls,cam,bias){ const p=proj(c,cam), R=r*(cam.s||1), ci=`cx="${r1(p[0])}" cy="${r1(p[1])}" r="${r1(R)}"`;
  return {d:depthOf(c,cam)+(bias||0), F:`<circle ${ci} class="%T%"/>`, o:`<circle ${ci}/>`, ci, p, R, g:{a:c,b:c,r}}; }

/* ---------- dumbbells ---------- */
function plate(c,u,R,w,cam,cls){
  const c1=add3(c,mul3(u,-w/2)), c2=add3(c,mul3(u,w/2)), p1=proj(c1,cam), p2=proj(c2,cam);
  const ux=dot3(u,cam.R), uy=dot3(u,cam.D), ul=Math.hypot(ux,uy), k=Math.abs(dot3(u,cam.F));
  let wx=1, wy=0; if(ul>.05){ wx=-uy/ul; wy=ux/ul; }
  const rx=R, ry=Math.max(R*k,.6), rot=r1(Math.atan2(wy,wx)*180/Math.PI);
  const near= depthOf(c1,cam)>depthOf(c2,cam)? [p1,p2]: [p2,p1];
  const el=(p,c)=>`<ellipse cx="${r1(p[0])}" cy="${r1(p[1])}" rx="${r1(rx)}" ry="${r1(ry)}" transform="rotate(${rot} ${r1(p[0])} ${r1(p[1])})" class="${c}"/>`;
  const q=[[p1[0]+wx*R,p1[1]+wy*R],[p2[0]+wx*R,p2[1]+wy*R],[p2[0]-wx*R,p2[1]-wy*R],[p1[0]-wx*R,p1[1]-wy*R]];
  return el(near[1],cls)+`<path d="M${q.map(p=>r1(p[0])+','+r1(p[1])).join('L')}Z" class="${cls}"/>`+el(near[0],cls+' dbf');
}
function dumbbell(c,u,size,cam,tags,hf,pwi){
  const R=size*(cam.s||1), half=hf!=null? hf: size*1.25+4, pw=pwi!=null? pwi: size*.62;
  if(!size){ // a bar with no plates: a cable handle or a lat bar
    const pa=proj(add3(c,mul3(u,-half)),cam), pb=proj(add3(c,mul3(u,half)),cam); if(DBEXT) for(const p of [pa,pb]) DBEXT.push([p[0],p[1],2]);
    return [{d:depthOf(c,cam)-.6, s:`<line x1="${r1(pa[0])}" y1="${r1(pa[1])}" x2="${r1(pb[0])}" y2="${r1(pb[1])}" stroke-width="2.6" class="dbh2"/>`, g:{a:add3(c,mul3(u,-half)),b:add3(c,mul3(u,half)),r:1.5,tags:tags||['db'],kind:'handle'}}]; }
  const a=add3(c,mul3(u,-half)), b=add3(c,mul3(u,half)), pa=proj(add3(c,mul3(u,-half+pw/2)),cam), pb=proj(add3(c,mul3(u,half-pw/2)),cam);
  // each plate keeps its own depth, so the near plate can pass in front of a limb and the far one behind it
  if(DBEXT){ for(const p of [pa,pb]) DBEXT.push([p[0],p[1],R+1]); }
  const handle=`<line x1="${r1(pa[0])}" y1="${r1(pa[1])}" x2="${r1(pb[0])}" y2="${r1(pb[1])}" stroke-width="3.2" class="dbh2"/>`;
  const T=tags||['db'], pg=q=>({a:add3(q,mul3(u,-pw/2)),b:add3(q,mul3(u,pw/2)),r:size,tags:T,kind:'plate'});
  return [{d:depthOf(a,cam)+.5, s:plate(a,u,R,pw,cam,'dbp'), g:pg(a)},
    {d:depthOf(c,cam)-.6, s:handle, g:{a:add3(c,mul3(u,-(half-pw))),b:add3(c,mul3(u,half-pw)),r:1.5,tags:T,kind:'handle'}},
    {d:depthOf(b,cam)+.5, s:plate(b,u,R,pw,cam,'dbp'), g:pg(b)}];
}
// a kettlebell: an iron ball with a handle on the side toward u
function kettlebell(c,u,r,cam,tags){
  const p=proj(c,cam), R=r*(cam.s||1); let w=cross3(u,[0,0,1]); if(len3(w)<.2) w=cross3(u,[1,0,0]); w=nrm3(w);
  const top=add3(c,mul3(u,r*.8)), a=add3(add3(top,mul3(u,r*.55)),mul3(w,r*.5)), b=add3(add3(top,mul3(u,r*.55)),mul3(w,-r*.5));
  const q=[add3(add3(c,mul3(u,r*.55)),mul3(w,r*.62)),a,b,add3(add3(c,mul3(u,r*.55)),mul3(w,-r*.62))].map(v=>proj(v,cam));
  if(DBEXT){ DBEXT.push([p[0],p[1],R+1]); for(const v of q) DBEXT.push([v[0],v[1],2]); }
  const T=tags||['db'];
  return [{d:depthOf(c,cam)+.5, s:`<path d="M${q.map(v=>r1(v[0])+','+r1(v[1])).join('L')}" fill="none" stroke-width="${r1(2.4*(cam.s||1))}" stroke-linejoin="round" class="kbh"/><circle cx="${r1(p[0])}" cy="${r1(p[1])}" r="${r1(R)}" class="dbp"/><ellipse cx="${r1(p[0]-R*.3)}" cy="${r1(p[1]-R*.32)}" rx="${r1(R*.32)}" ry="${r1(R*.22)}" class="kbs"/>`, g:{a:add3(c,mul3(u,-r*.5)),b:add3(c,mul3(u,r*1.3)),r,tags:T,kind:'plate'}}]; }
// the padded roller of a leg machine
function roller(c,u,r,half,cam,tags){ const pa=proj(add3(c,mul3(u,-half)),cam), pb=proj(add3(c,mul3(u,half)),cam), sc=cam.s||1;
  if(DBEXT) for(const p of [pa,pb]) DBEXT.push([p[0],p[1],r*sc+1]);
  return [{d:depthOf(c,cam)-.4, s:`<line x1="${r1(pa[0])}" y1="${r1(pa[1])}" x2="${r1(pb[0])}" y2="${r1(pb[1])}" stroke-width="${r1(2*r*sc)}" stroke-linecap="round" class="rol"/>`, g:{a:add3(c,mul3(u,-half)),b:add3(c,mul3(u,half)),r,tags:tags||['roller'],kind:'handle'}}]; }
// what a line is drawn as: thickness (r, or a fixed stroke sw in the flat drawing) and look
const LINEK={cable:{r:.62,sw:1.1,cl:'cbl'}, band:{r:1.1,sw:2.2,cl:'bnd'}, rope:{r:1,sw:2,cl:'cbl'}, bar:{r:1.3,cl:'dbh2'}, plate:{r:9,cl:'kbh'}, pad:{r:3.2,cl:'rol'}, slab:{r:2,cl:'rol'}};
/* ---- lines that bend: bands and cables that go round the body instead of through it ----
   path: a run of body points (a band down from the hand, under both feet and up to the other hand).
   wrap: pulled tight between its ends, then pushed off the skin wherever it would cut in, so it lies across the body.
   loop: a closed band round both legs (knees, ankles) or round the chest. */
const lineBends=ln=>!!(ln.path||ln.wrap||ln.loop||ln.wave);
function limbR(S,t,kind){ const b=1+.18*((S.bld&&S.bld.mus)? S.bld.fat: .3); return kind==='th'? (7.6-2.6*t)*b: (t<.35? 5.4: 6.4-3.2*t)*1.05; }
function offBody(S,p,r,own){ let q=p;
  if(typeof GL!=='undefined'&&GL.torsoDims&&S.bld&&S.bld.mus){ const D=GL.torsoDims(S.bld), [t,x,z,fr]=onSpine(S,q); if(t>-.05&&t<1.02){ const i=Math.max(0,Math.min(19,Math.floor(t*20))), k=Math.max(0,Math.min(1,t*20-i)), A=D[i], B=D[i+1], sd=A[1]+(B[1]-A[1])*k+r, f=A[2]+(B[2]-A[2])*k+r, b=A[3]+(B[3]-A[3])*k-r, zc=(f+b)/2, hz=(f-b)/2, n=2.3;
      const e=Math.pow(Math.pow(Math.abs(x)/sd,n)+Math.pow(Math.abs(z-zc)/hz,n),1/n); if(e<1){ if(e<.02) q=add3(fr.c,mul3(fr.f,f)); else q=add3(add3(add3(fr.c,mul3(fr.u,0)),mul3(fr.l,x/e)),mul3(fr.f,zc+(z-zc)/e)); } } }
  { const c=add3(S.headC,S.headAnt), d=sub3(q,c), R=8.8+r, m=len3(d); if(m<R&&m>.01) q=add3(c,mul3(d,R/m)); }
  for(const s of [-1,1]){ const lg=S.legs[s]; if(!lg) continue; for(const [k,a,b] of [['th',lg.hipJ,lg.K],['sh',lg.K,lg.A]]){ const ab=sub3(b,a), t=Math.max(0,Math.min(1,dot3(sub3(q,a),ab)/dot3(ab,ab))), c=add3(a,mul3(ab,t)), d=sub3(q,c), R=limbR(S,t,k)+r, m=len3(d); if(m<R&&m>.01) q=add3(c,mul3(d,R/m)); } }
  for(const s of [-1,1]){ const ar=S.arms[s]; if(!ar) continue; const ab=sub3(ar.E,ar.sh), t=Math.max(0,Math.min(1,dot3(sub3(q,ar.sh),ab)/dot3(ab,ab))), c=add3(ar.sh,mul3(ab,t)), d=sub3(q,c), R=(t<.35? 7.4-6*t: 5.7-1.2*t)+r, m=len3(d); if(m<R&&m>.01) q=add3(c,mul3(d,R/m)); }
  return q; }
function linePts(S,ln){
  // a battle rope: it leaves the hand, sags to the floor and runs to its anchor, with waves travelling down it (needs rope:1 on the clip)
  if(ln.wave){ const H=ptRef(S,ln.a), Z=ln.wave.to, N=56, out=[]; for(let i=0;i<=N;i++){ const t=i/N, q=lerp3(H,Z,t), sag=1-Math.pow(1-t,3.2), y=H[1]+(GY-1.6-H[1])*sag, w=ln.wave.amp*(1-Math.pow(1-Math.min(1,t/.35),2))*Math.pow(1-t,1.1)*1.7*(.5-.5*Math.cos(2*Math.PI*(ln.wave.n*t-S.ru+(ln.wave.ph||0)))); out.push([q[0],Math.min(GY-1.4,y-w),q[2]]); } return out; }
  if(ln.loop){ const l=S.legs, r0=(ln.r||LINEK.band.r); if(ln.loop==='chest'){ const t=ln.t||.76, q=spineAt(S,t), D=GL.torsoDims? GL.torsoDims(S.bld)[Math.round(t*20)]: [0,13,9,-9], out=[], n=2.3, f=D[2]+r0, b=D[3]-r0, zc=(f+b)/2, hz=(f-b)/2, sd=D[1]+r0;
      for(let k=0;k<32;k++){ const a=k/32*2*Math.PI, c=Math.cos(a), s=Math.sin(a), x=Math.sign(s)*Math.pow(Math.abs(s),2/n)*sd, z=zc+Math.sign(c)*Math.pow(Math.abs(c),2/n)*hz; out.push(add3(add3(q.c,mul3(q.l,x)),mul3(q.f,z))); } out.closed=1; return out; }
    if(!l[-1]||!l[1]) return [S.hip,S.hip]; const kn=ln.loop!=='ankles', t=ln.t||(kn?.84:.8), C=[-1,1].map(s=>kn? lerp3(l[s].hipJ,l[s].K,t): lerp3(l[s].K,l[s].A,t)), R=limbR(S,t,kn?'th':'sh')+r0*.6;
    const d=nrm3(sub3(C[1],C[0])), ax=nrm3(kn? add3(sub3(l[-1].K,l[-1].hipJ),sub3(l[1].K,l[1].hipJ)): add3(sub3(l[-1].A,l[-1].K),sub3(l[1].A,l[1].K))), f=nrm3(cross3(d,ax)), out=[];
    for(let k=0;k<=12;k++){ const a=Math.PI/2+Math.PI*k/12; out.push(add3(C[0],add3(mul3(d,R*Math.cos(a)),mul3(f,R*Math.sin(a))))); } for(let k=0;k<=12;k++){ const a=-Math.PI/2+Math.PI*k/12; out.push(add3(C[1],add3(mul3(d,R*Math.cos(a)),mul3(f,R*Math.sin(a))))); }
    out.closed=1; return out; }
  let P=(ln.path||[ln.a,ln.b]).map(x=>ptRef(S,x)); if(!ln.wrap) return P;
  // every named point stays put (a hand, a foot standing on the band); between them the cord pulls tight and lies over the skin
  const out=[P[0]]; for(let i=1;i<P.length;i++){ const s=len3(sub3(P[i],P[i-1]))<14? [P[i-1],P[i]]: tautOver(S,ln,P[i-1],P[i]); for(let k=1;k<s.length;k++) out.push(s[k]); } return out; }
function tautOver(S,ln,p0,p1){ const r=(ln.r||(LINEK[ln.k]||LINEK.cable).r)+.35, N=22, seg=[]; let pen=0;
  for(let i=0;i<=N;i++){ const q=lerp3(p0,p1,i/N); seg.push(q); if(i&&i<N) pen=Math.max(pen,len3(sub3(offBody(S,q,r),q))); } if(pen<.05) return [p0,p1];
  // over:[x,y,z] says which side it goes round, for a cord that would otherwise lie dead centre in the body; it comes in with the
  // overlap, so the cord never jumps
  if(ln.over) for(let i=1;i<N;i++) seg[i]=add3(seg[i],mul3(ln.over,Math.sin(Math.PI*i/N)*Math.min(1,pen/4)));
  for(let it=0;it<24;it++) for(let i=1;i<N;i++) seg[i]=offBody(S,lerp3(seg[i],lerp3(seg[i-1],seg[i+1],.5),.85),r);
  return seg; }
// a barbell, a short cable handle or a lat bar, all held across both hands
const BARS={bar:{size:13,half:60,pw:4.5}, barback:{size:13,half:60,pw:4.5}, ez:{size:11,half:40,pw:4}, handle:{size:0,half:10,pw:0}, lbar:{size:0,half:44,pw:0}};
// fixed points named in a pose: the hands, knees and ankles, or a point in the room
function ptRef(S,ref){ if(Array.isArray(ref)) return ref;
  // a point offset from another (world units): {r:'A-1', o:[dx,dy,dz]}, for a footplate under the soles or a frame off a hand
  // at + d: a point that far along the way from the body point toward another point (the knot of a rope handle)
  if(ref&&typeof ref==='object'){ if(ref.bk!=null){ const q=spineAt(S,ref.bk), D=GL.torsoDims? GL.torsoDims(S.bld)[Math.round(ref.bk*20)]: [0,13,9,-9]; return add3(q.c,mul3(q.f,(ref.front? D[2]+1.4: D[3]-1.4))); }
    let p=ptRef(S,ref.r); if(ref.at){ const q=ptRef(S,ref.at), v=sub3(q,p); p=add3(p,mul3(nrm3(v),Math.min(ref.d||14,len3(v)))); }
    if(ref.lc){ const m=/^([SE])(-?1)$/.exec(ref.r), s=m? +m[2]: 1, ar=S.arms[s]; if(ar){ const u=nrm3(sub3(ar.E,ar.sh)), f=nrm3(orth3(ar.fU,u)); let o=cross3(u,f); if(o[2]*s<0||(Math.abs(o[2])<.3&&o[1]>0)) o=mul3(o,-1); p=add3(add3(add3(p,mul3(u,ref.lc[0])),mul3(f,ref.lc[1])),mul3(o,ref.lc[2])); } }
    return add3(p,ref.o||[0,0,0]); }
  const a=S.arms, l=S.legs, mid=(x,y)=>lerp3(x,y,.5);
  // a skipping rope: R0..R16 run from the near handle, round the body, to the far handle; it turns once per hop,
  // over the head at the start of the hop and under the feet at the top of it
  { const r=/^R(\d+)$/.exec(ref); if(r&&a[-1]&&a[1]){ const n=16, w=-1+2*(+r[1])/n, e=Math.abs(w), base= w<0? ptRef(S,'H-1'): ptRef(S,'H1');
      const ph=2*Math.PI*S.ru, c=Math.cos(ph), sn=Math.sin(ph);
      const top=S.headC[1]-L.HR-9, bot=GY-.8, M=[S.hip[0]+2+44*sn, (top+bot)/2-(bot-top)/2*c];
      return [M[0]+(base[0]-M[0])*e*e, M[1]+(base[1]-M[1])*e*e, base[2]*Math.sin(e*Math.PI/2)]; } }
  if(ref==='Hc'&&a[-1]&&a[1]) return mid(a[-1].H,a[1].H);
  if(ref==='Bc'&&l[-1]&&l[1]) return mid(l[-1].ball,l[1].ball);   // between the balls of the feet
  // lc: an offset in a limb's own frame (along it, out of its front, out of its outer side) instead of world units
  // S shoulder, E elbow; Fo, Fi the outer and inner edge of a sole; U under the arch
  { const q=/^(S|E|Fo|Fi|U)(-?1)$/.exec(ref); if(q){ const s=+q[2], ar=a[s], lg=l[s]; if(q[1]==='S'&&ar) return ar.sh; if(q[1]==='E'&&ar) return ar.E;
      if(lg&&/^[FU]/.test(q[1])){ const fd=nrm3(sub3(lg.ball,lg.heel)); let sd=orth3([0,0,s],fd); sd=nrm3(sd); let dn=nrm3(cross3(fd,sd)); const sh=nrm3(sub3(lg.A,lg.K)); if(dot3(dn,sh)<0) dn=mul3(dn,-1);
        const m=add3(lerp3(lg.heel,lg.ball,.62),mul3(dn,4.2)); if(m[1]>GY-.8) m[1]=GY-.8; return add3(m,mul3(sd,q[1]==='Fo'? 4.6: q[1]==='Fi'? -4.2: 0)); } } }
  // H a hand (the grip), K a knee, A an ankle, B the ball of a foot (a footplate presses there)
  const m=/^([HKAB])(-?1)$/.exec(ref); if(m){ const s=+m[2]; if(m[1]==='H'&&a[s]) return add3(a[s].H,mul3(nrm3(sub3(a[s].H,a[s].E)),2)); if(m[1]==='K'&&l[s]) return l[s].K; if(m[1]==='A'&&l[s]) return l[s].A; if(m[1]==='B'&&l[s]) return l[s].ball; }
  return S.hip; }
let DBEXT=null;
const BALLR=7.4, BAGR=6.6, KBR=8.2, KBS={kb:1,kbn:1,kb1:1,kbf:1,kb2:2};   // how many kettlebells each way of holding them needs
const DBSIZE={'5':4.6,'8':5.2,'10':5.6,'12':6,'15':6.4,'20':7,'25':7.6,'30':8,'35':8.3,'40':8.6,'45':8.9,'50':9.2};

/* ---------- props ---------- */
function box(x0,x1,y0,y1,z0,z1,cam,top){
  const P=(x,y,z)=>proj([x,y,z],cam);
  const faces=[[[1,0,0],[[x1,y0,z0],[x1,y0,z1],[x1,y1,z1],[x1,y1,z0]],'pr3'],[[-1,0,0],[[x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0]],'pr3'],
    [[0,-1,0],[[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1]],top||'pr'],[[0,1,0],[[x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1]],'pr3'],
    [[0,0,-1],[[x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0]],'pr2'],[[0,0,1],[[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]],'pr2']];
  return faces.filter(([n])=>dot3(n,cam.F)<0).map(([n,q,c])=>`<path d="M${q.map(v=>{ const p=P(...v); return r1(p[0])+','+r1(p[1]); }).join('L')}Z" class="${c}"/>`).join('');
}
/* a pad at any angle in the side plane (incline and decline benches, a preacher pad, a hack squat or leg press back, a back
   extension pad): its surface runs from (x,y) for len along the sagittal angle ang (0 down, 90 forward, 180 up), th thick
   on the side f picks, d each side of the middle; post: legs down to the floor at those fractions along it */
function tiltGeo(p){ const u=sag(p.ang), n=mul3([-u[1],u[0],0],p.f||1), th=p.th||7, len=p.len, z=p.z||0;
  return {u,n,th,len,d:p.d||13,c:add3(add3([p.x,p.y,z],mul3(u,len/2)),mul3(n,th/2)),
    posts:(p.post||[]).map(t=>add3(add3([p.x,p.y,z],mul3(u,len*t)),mul3(n,th))).filter(q=>q[1]<GY-1)}; }
function tiltCorners(p){ const g=tiltGeo(p), out=[]; for(const a of [-1,1]) for(const b of [-1,1]) for(const e of [-1,1]) out.push(add3(add3(add3(g.c,mul3(g.u,a*g.len/2)),mul3(g.n,b*g.th/2)),[0,0,e*g.d])); for(const q of g.posts) out.push([q[0],GY,q[2]]); return out; }
function obox(c,u,n,len,th,d,cam,top){ const P=(a,b,e)=>proj(add3(add3(add3(c,mul3(u,a*len/2)),mul3(n,b*th/2)),[0,0,e*d]),cam);
  const faces=[[u,[[1,-1,-1],[1,-1,1],[1,1,1],[1,1,-1]],'pr3'],[mul3(u,-1),[[-1,-1,-1],[-1,-1,1],[-1,1,1],[-1,1,-1]],'pr3'],
    [mul3(n,-1),[[-1,-1,-1],[1,-1,-1],[1,-1,1],[-1,-1,1]],top||'pr'],[n,[[-1,1,-1],[1,1,-1],[1,1,1],[-1,1,1]],'pr3'],
    [[0,0,-1],[[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1]],'pr2'],[[0,0,1],[[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]],'pr2']];
  return faces.filter(([nn])=>dot3(nn,cam.F)<0).map(([nn,q,cl])=>`<path d="M${q.map(v=>{ const p=P(...v); return r1(p[0])+','+r1(p[1]); }).join('L')}Z" class="${cl}"/>`).join(''); }
// a block or cable tower off to one side (z) is left out of the side view when it stands between the camera and the body
const zNear=(p,cam)=>!!p.z&&(p.b==='blk'||p.b==='cable')&&Math.sign(p.z)*cam.F[2]<-.5;
function propParts(p,cam){
  if(p.b==='tilt'){ const g=tiltGeo(p); return g.posts.map(q=>box(q[0]-3,q[0]+3,q[1],GY,q[2]-g.d*.6,q[2]+g.d*.6,cam,'pr2')).join('')+obox(g.c,g.u,g.n,g.len,g.th,g.d,cam); }
  if(p.z&&(p.b==='blk'||p.b==='cable')){ if(zNear(p,cam)) return ''; const z=p.z;
    if(p.b==='blk') return box(p.x,p.x+p.w,p.y,p.y+p.h,z-(p.d||13),z+(p.d||13),cam,'pr');
    return box(p.x-5,p.x+5,p.top||22,GY,z-9,z+9,cam,'pr2')+box(p.x-3.5,p.x+3.5,p.y-3.5,p.y+3.5,z-3.5,z+3.5,cam,'pr3'); }
  if(p.b==='bench') return box(p.x,p.x+p.w,BT,BT+8,-13,13,cam)+box(p.x+5,p.x+11,BT+8,GY,-10,10,cam,'pr2')+box(p.x+p.w-11,p.x+p.w-5,BT+8,GY,-10,10,cam,'pr2');
  if(p.b==='benchEnd') return box(p.x+p.w/2-3,p.x+p.w/2+3,BT+8,GY,-30,-24,cam,'pr2')+box(p.x+p.w/2-3,p.x+p.w/2+3,BT+8,GY,24,30,cam,'pr2')+box(p.x,p.x+p.w,BT,BT+8,-46,46,cam);
  if(p.b==='step') return box(p.x,p.x+p.w,GY-p.h,GY,-15,15,cam);
  if(p.b==='wall') return box(p.x,p.x+6,24,GY,-40,40,cam,'prw').replace(/class="pr([23])"/g,'class="prw$1"');
  if(p.b==='sidewall') return box(p.x,p.x+p.w,24,GY,p.z,p.z+6,cam,'prw').replace(/class="pr([23])"/g,'class="prw$1"');
  if(p.b==='blk') return box(p.x,p.x+p.w,p.y,p.y+p.h,-(p.d||13),p.d||13,cam,'pr');
  if(p.b==='pulley') return box(p.x-3.5,p.x+3.5,p.y-3.5,p.y+3.5,-3.5,3.5,cam,'pr3');
  if(p.b==='pbar') return box(p.x-2,p.x+2,p.y-16,p.y+2,-44,-39,cam,'pr2')+box(p.x-2,p.x+2,p.y-16,p.y+2,39,44,cam,'pr2')+box(p.x-1.3,p.x+1.3,p.y-1.3,p.y+1.3,-41,41,cam,'pr3');
  if(p.b==='cable') return box(p.x-5,p.x+5,p.top||22,GY,-9,9,cam,'pr2')+box(p.x-3.5,p.x+3.5,p.y-3.5,p.y+3.5,-3.5,3.5,cam,'pr3');
  return '';
}
function floorAndShadow(cam,x0,x1){
  const cx=(x0+x1)/2, rx=(x1-x0)/2+22, q=[]; for(let i=0;i<28;i++){ const a=i/28*Math.PI*2; q.push(proj([cx+Math.cos(a)*rx,GY+.5,Math.sin(a)*42],cam)); }
  return `<path d="${smooth(q)}" class="flr"/>`;
}
function shadowOf(pts,cam){
  let x0=1e9,x1=-1e9; for(const p of pts){ x0=Math.min(x0,p[0]); x1=Math.max(x1,p[0]); }
  const cx=(x0+x1)/2, rx=(x1-x0)/2+10, q=[]; for(let i=0;i<20;i++){ const a=i/20*Math.PI*2; q.push(proj([cx+Math.cos(a)*rx,GY,Math.sin(a)*18],cam)); }
  return `<path d="${smooth(q)}" class="shd"/>`;
}

/* ---------- weight and motion ----------
   FIGACC is how the hands are accelerating at this moment of the rep (set while an animation frame is drawn).
   Something hanging from the hands lines up with gravity minus that acceleration, the way a pendulum leans when its
   pivot moves. The lifter's grip damps it, so only part of the swing shows. */
let FIGACC=null; const GRAV=981;
function hangDir(){ const a=FIGACC; if(!a) return [0,1,0]; const k=.42, g=[-a[0]*k,GRAV-a[1]*k,-a[2]*k];
  const d=nrm3(g), c=Math.max(Math.cos(rad(28)),d[1]); if(d[1]>=c) return d; const hz=Math.hypot(d[0],d[2])||1, sn=Math.sqrt(1-c*c); return [d[0]/hz*sn,c,d[2]/hz*sn]; }
const swings=an=>(an.db==='two'&&/axial|hang|vert/.test(an.grip||''))||(an.db==='kb'&&an.grip==='bell');
// hands' acceleration from the rep's own timing: where they were a moment ago, are now, and will be a moment later
function handAcc(an,sec,bld){ const h=.05, at=t=>{ const S=skeleton(an,poseAt(an,phaseAt(an,t).u),bld||BUILD), a=S.arms[-1], b=S.arms[1]; return a&&b? lerp3(a.H,b.H,.5): (a||b||{}).H; };
  const p0=at(sec-h), p1=at(sec), p2=at(sec+h); if(!p0||!p1||!p2) return null; return mul3(add3(sub3(p2,mul3(p1,2)),p0),1/(h*h)); }
/* ---------- grips ----------
   h: which way the handle runs through the fist. lat: across the body (presses, curls, deadlifts). neut: palms facing in,
   the handle in line with the arm's swing (hammer curls, rows, raises). palm: which way the palm faces, so the hand
   never flips over mid-rep: sup (toward the inside of the elbow), pro (away from it), in (toward the body's midline),
   a (the way the chest faces), f (toward the feet). */
function gripOf(an,S,s){ const a=S.arms[s], df=nrm3(sub3(a.H,a.E)), grip=an.grip||'lat', Z=S.zx||Z3;
  let h;
  // neut: with the arm swinging out to the side (raises, flys) the handle keeps pointing along a body axis (hfb: a the
  // way the chest faces, t along the body); otherwise it stays square to the forearm in the arm's own swing
  if(grip==='neut'){ if(an.hfb){ h=orth3(an.hfb==='t'? S.tU: S.antU,df); if(len3(h)<.2) h=add3(h,mul3(cross3(df,Z),.2)); }
    else { h=cross3(df,Z); if(len3(h)<.2) h=add3(h,mul3(orth3(S.ant,df),.2)); } h=nrm3(h); }
  // z: across the body, tipping about half way with the forearm as the elbows lift (upright row).
  // lat: across the body; the wrists tip a little so the handles stay close to level even when the forearms lean in
  else if(grip==='z') h=nrm3(sub3(Z,mul3(df,dot3(Z,df)*.45)));
  else { h=sub3(Z,mul3(df,dot3(Z,df)*.4)); if(len3(h)<.2) h=add3(h,mul3(orth3(S.ant,df),.2)); h=nrm3(h); }
  const pm= an.palm||(grip==='neut'? 'in': grip==='z'? 'b': 'pro'), med=mul3(Z,-s);
  const hint= Array.isArray(pm)? add3(add3(mul3(S.ant,pm[0]),mul3(S.tdir,pm[1])),mul3(med,pm[2])): pm==='sup'? a.fF: pm==='in'? med: pm==='a'? S.ant: pm==='b'? mul3(S.ant,-1)
    : pm==='away'? sub3(S.ant,S.tdir): pm==='f'? mul3(S.tdir,-1): mul3(a.fF,-1);
  let palm= grip==='z'? orth3(hint,df): cross3(h,df); palm=nrm3(palm); if(dot3(palm,hint)<0){ palm=mul3(palm,-1); h=mul3(h,-1); }
  // a kettlebell pressed overhead: the palm turns to face forward on the way up, so the bell ends up behind the wrist
  if(grip==='neut'&&/^kb[12f]$/.test(an.db)){ const o=smo01((dot3(sub3(a.H,a.sh),S.tU)-22)/28); if(o>0){ const sg= dot3(rotAx(palm,df,90),S.antU)>0? 1: -1; palm=rotAx(palm,df,sg*90*o); h=rotAx(h,df,sg*90*o); } }
  return {h,palm}; }
/* ---------- draw one view ---------- */
// where each dumbbell sits: centre, handle direction, which hand(s) hold it
function dbPlace(an,S,size){
  const db=an.db||'none', grip=an.grip||'lat', out=[], half=size*1.25+4;
  for(const s of [-1,1]){ const a=S.arms[s]; if(!a) continue;
    if(db==='pair'||(db==='near'&&s<0)||(db==='far'&&s>0)){ const df=nrm3(sub3(a.H,a.E)), g=gripOf(an,S,s);
      out.push({c:add3(a.H,mul3(df,2.5)), u:g.h, tags:['db'+s]}); } }
  if(db==='two'&&S.arms[-1]&&S.arms[1]){ const H=lerp3(S.arms[-1].H,S.arms[1].H,.5), E=lerp3(S.arms[-1].E,S.arms[1].E,.5), df=nrm3(sub3(H,E)), tg=['db-1','db1'];
    // vert: goblet, held upright at the chest. axial: one end in both palms, the rest points back toward the body (pullover).
    // hang: one end cupped in both palms, the dumbbell hangs straight down (overhead triceps extension).
    // vert (goblet): cupped at the chest; its weight keeps it close to upright even as the body leans
    if(grip==='vert'){ const v=nrm3(add3(mul3(S.tdir,-.45),mul3(hangDir(),.55))), Tp=add3(H,mul3(v,-2.5)); out.push({c:add3(Tp,mul3(v,half)),u:v,tags:tg}); }
    // axial (pullover) and hang (overhead extension): the top plate rests in both palms and the rest of the dumbbell
    // hangs under it, pulled straight down by its weight; when the hands speed up or slow down it swings a little
    else { const v=hangDir(), Tp=add3(add3(H,mul3(df,4)),mul3(v,-2.5)); out.push({c:add3(Tp,mul3(v,half)),u:v,tags:tg}); } }
  if(BARS[db]){ const sp=BARS[db], tg=['db-1','db1','hd-1','hd1','wr-1','wr1'];
    if(db==='barback'){ out.push({c:add3(add3(S.neckB,mul3(S.tU,-4)),mul3(S.antU,barBack(S.bld,S.bw))),u:S.latU,tags:tg.concat(['torso','neck','sh-1','sh1']),kind:'bar',size:sp.size,half:sp.half,pw:sp.pw}); }
    else if(S.arms[-1]&&S.arms[1]){ const H=lerp3(S.arms[-1].H,S.arms[1].H,.5), d=sub3(S.arms[1].H,S.arms[-1].H), u= len3(d)>2? nrm3(d): [0,0,1];
      out.push({c:H,u,tags:tg,kind:'bar',size:sp.size,half:sp.half,pw:sp.pw}); } }
  if(db==='barhip'&&S.dbc){ const sp=BARS.bar; out.push({c:S.dbc,u:[0,0,1],tags:['db-1','db1','hd-1','hd1','wr-1','wr1','dbh','torso'],kind:'bar',size:sp.size,half:sp.half,pw:sp.pw}); }
  if(db==='roller'&&S.legs[-1]&&S.legs[1]){ const A=lerp3(S.legs[-1].A,S.legs[1].A,.5), o=an.roll||[0,0]; out.push({c:add3(A,[o[0],o[1],0]),u:[0,0,1],tags:['an-1','an1','ft-1','ft1','roller'],kind:'roller',size:4.2,half:15}); }
  if(db==='kb'||db==='kbn'){ const ss= db==='kbn'? [-1]: [-1,1]; if(ss.every(k=>S.arms[k])){ const H=ss.map(k=>S.arms[k].H).reduce((x,y)=>lerp3(x,y,.5)), E=ss.map(k=>S.arms[k].E).reduce((x,y)=>lerp3(x,y,.5)), df=nrm3(sub3(H,E)), r=KBR;
    const dn= grip==='bell'? hangDir(): df; out.push({c:add3(H,mul3(dn,r+3.5)),u:mul3(dn,-1),tags:['db-1','db1','hd-1','hd1','wr-1','wr1'],kind:'kb',size:r}); } }
  // one hand, one bell (kb1 near, kbf far, kb2 one each): it hangs from the fist, and as kr goes to 1 it rolls round to rest on the back of the forearm
  if(db==='kb1'||db==='kbf'||db==='kb2') for(const s of [-1,1]){ const a=S.arms[s]; if(!a||db==='kb1'&&s>0||db==='kbf'&&s<0) continue; const df=nrm3(sub3(a.H,a.E)), g=gripOf(an,S,s), r=an.kbr||KBR, w=smo01(S.kr);
    const v=nrm3(add3(mul3(df,1-w-.42*w),mul3(g.palm,-(w*.95+Math.sin(w*Math.PI)*.35)))); out.push({c:add3(a.H,mul3(v,r*1.38)),u:mul3(v,-1),x:g.h,tags:['db'+s,'hd'+s,'wr'+s],kind:'kb',size:r}); }
  // a slam ball between the palms; as bw goes to 1 it leaves them for the spot bp (a slam into the floor)
  if(db==='ball'&&S.arms[-1]&&S.arms[1]){ const m=lerp3(S.arms[-1].H,S.arms[1].H,.5), c=add3(m,mul3(nrm3(sub3(m,lerp3(S.arms[-1].E,S.arms[1].E,.5))),2)); out.push({c:S.bp&&S.bw? lerp3(c,S.bp,smo01(S.bw)): c,u:[0,-1,0],tags:['db-1','db1','hd-1','hd1'],kind:'kb',size:BALLR}); }
  // a sandbag hugged high across the chest
  if(db==='bag'){ const q=spineAt(S,.66), D=GL.torsoDims? GL.torsoDims(S.bld)[13]: [0,13,9,-9]; out.push({c:add3(q.c,mul3(q.f,D[2]+BAGR-.6)),u:q.l,tags:['torso','db1','db-1'],kind:'roller',size:BAGR,half:20}); }
  if(db==='hip'&&S.dbc) out.push({c:S.dbc,u:[0,0,1],tags:['db-1','db1','dbh','torso']});
  if(db==='knee'&&S.legs[-1]&&S.legs[1]){ const k=lerp3(S.legs[-1].K,S.legs[1].K,.5); out.push({c:add3(k,[-5,-5.2*S.bw-size,0]),u:[0,0,1],tags:['db-1','db1','dbk']}); }
  return out;
}
function drawView(an,P,m,cam,bld,props){
  const S=skeleton(an,P,bld), bw=bld.bw, tw=bld.waist, parts=[], nf=an.nf||'';
  // ch = which piece of the body it belongs to; pieces of one chain are drawn as one seamless shape
  const T=(p,tags,ch,x)=>{ p.g=Object.assign(p.g||{},{tags}); p.ch=ch; p.oc=(x&&x.oc)||ch; if(x&&x.ell) p.g.ell=x.ell; return p; };
  // torso
  const tp=PROF3.torso.map(([k,a,b,c])=>[k, a*(k<.6? tw/bw:1), b, c*(k<.6? tw/bw: 1)]);
  parts.push(T(limb3(S.hip,S.neckB,'torso',S.ant,1,m,cam,{prof:tp,sc:bw}),['torso','neck','head','hp-1','hp1','gl-1','gl1','sh-1','sh1'],'core',{ell:S.ant}));
  // upper traps: neck to each shoulder
  for(const s of [-1,1]){ const a=S.arms[s]; const sh=a? a.sh: add3(S.neckB,[0,0,s*15*bw]);
    parts.push(T(limb3(add3(S.neckB,mul3(S.tU,3)),sh,'trap',S.tU,s,m,cam,{sc:bw,bias:3}),['torso','neck','sh'+s],'core')); }
  // glutes
  for(const s of [-1,1]){ const c=add3(add3([S.hip[0],S.hip[1],S.hip[2]+s*7.6*bw],mul3(S.ant,-4.8*bw)),mul3(S.tdir,-1.2));
    const g1=sphere(c,8*bw,'',cam), w=m.glutes||0;
    let h=''; if(w>0){ for(const [k,op] of heatLayers()) h+=`<circle cx="${r1(g1.p[0])}" cy="${r1(g1.p[1])}" r="${r1(g1.R*.8*k)}" class="${mcls(w)}" opacity="${op}"/>`; h=heatWrap(C0.clip(g1.o),h); }
    parts.push(T({d:g1.d,F:g1.F,h,o:g1.o,g:g1.g},['torso','gl'+s,'hp'+s],'core')); }
  // neck and a plain oval head
  parts.push(T(limb3(S.neckB,add3(S.neckB,mul3(nrm3(sub3(S.headC,S.neckB)),L.NECK+2)),'neck',S.ant,1,{},cam,{regs:[],bias:-1}),['torso','neck','head'],'core'));
  { const hUp=nrm3(sub3(S.headC,S.neckB)), c=proj(add3(S.headC,mul3(hUp,.6)),cam), up=proj(add3(S.headC,mul3(hUp,10)),cam), sc=cam.s||1;
    const ang=Math.atan2(up[0]-c[0],-(up[1]-c[1]))*180/Math.PI, e=`cx="${r1(c[0])}" cy="${r1(c[1])}" rx="${r1(L.HR*.86*sc)}" ry="${r1(L.HR*1.06*sc)}" transform="rotate(${r1(ang)} ${r1(c[0])} ${r1(c[1])})"`;
    parts.push(T({d:depthOf(S.headC,cam),F:`<ellipse ${e} class="%T%"/>`,o:`<ellipse ${e}/>`,g:{a:S.headC,b:S.headC,r:L.HR}},['head'],'core')); }
  // legs
  for(const s of [-1,1]){ const lg=S.legs[s]; if(!lg) continue;
    const mute= s>0 && /leg|both/.test(nf), ch='leg'+s;
    const ta=nrm3(sub3(lg.K,lg.hipJ)), sa=nrm3(sub3(lg.A,lg.K));
    parts.push(T(limb3(lg.hipJ,lg.K,'thigh',[ta[1],-ta[0],0],s,m,cam,{sc:bw,mute}),['hp'+s,'kn'+s],ch,{oc:ch+'u'}));
    parts.push(T(limb3(lg.K,lg.A,'shin',[sa[1],-sa[0],0],s,m,cam,{sc:bw,mute,bias:.5}),['kn'+s,'an'+s],ch,{oc:ch+'l'}));
    parts.push(T(limb3(lg.heel,lg.ball,'foot',[0,-1,0],s,{},cam,{regs:[],bias:.2}),['an'+s,'ft'+s],ch,{oc:ch+'l'}));
    parts.push(T(limb3(lg.ball,lg.toe,'toes',[0,-1,0],s,{},cam,{regs:[],bias:.25}),['ft'+s],ch,{oc:ch+'l'}));
    parts.push(T(sphere(lg.K,5.3*bw,'',cam,-30),['kn'+s],ch,{oc:ch+'l'}), T(sphere(lg.A,3.3*bw,'',cam,-30),['an'+s],ch,{oc:ch+'l'}));
  }
  // arms
  const size=DBSIZE[an.wt||'25']||7.6;
  for(const s of [-1,1]){ const a=S.arms[s]; if(!a) continue;
    const mute= s>0 && /arm|both/.test(nf), ch='arm'+s;
    parts.push(T(limb3(a.sh,a.E,'uarm',a.fU,s,m,cam,{sc:bw,mute}),['sh'+s,'el'+s],ch,{oc:ch+'u'}));
    const du=nrm3(sub3(a.E,a.sh)); parts.push(T(limb3(add3(a.sh,mul3(du,-3.5)),add3(a.sh,mul3(du,11)),'delt',a.fU,s,m,cam,{sc:bw,mute,bias:30}),['sh'+s,'dl'+s],ch,{oc:ch+'u'}));
    parts.push(T(limb3(a.E,a.H,'farm',a.fF,s,m,cam,{sc:bw,mute,bias:.3}),['el'+s,'wr'+s],ch,{oc:ch+'l'}));
    const df= a.flat? (a.fd||[1,0,0]): nrm3(sub3(a.H,a.E)); parts.push(T(limb3(add3(a.H,mul3(df,-1)),add3(a.H,mul3(df,a.flat?7:5.5)),'hand',a.flat?(a.bn||[0,-1,0]):a.fF,s,{},cam,{sc:bw,regs:[],bias:.6}),['wr'+s,'db'+s,'hd'+s],ch,{oc:ch+'l'}));
    parts.push(T(sphere(a.E,4.5*bw,'',cam,-30),['el'+s],ch,{oc:ch+'l'}), T(sphere(a.H,2.9*bw,'',cam,-30),['wr'+s],ch,{oc:ch+'l'}));
  }
  for(const q of dbPlace(an,S,size)) parts.push(...(q.kind==='roller'? roller(q.c,q.u,q.size,q.half,cam,q.tags): q.kind==='kb'? kettlebell(q.c,q.u,q.size,cam,q.tags): q.kind==='bar'? dumbbell(q.c,q.u,q.size,cam,q.tags,q.half,q.pw): dumbbell(q.c,q.u,size,cam,q.tags)));
  // cables and bands: a cord from one point to another
  // (k: cable, band, or for gym kit bar (a metal rod: landmine, machine arm, trap bar), plate (a weight plate, r its radius) and pad)
  for(const ln of (an.lines||[])) if(lineBends(ln)){ const lk=LINEK[ln.k]||LINEK.cable, Q=linePts(S,ln), n=Q.length, m=Q.closed? n: n-1; for(let i=0;i<m;i++){ const A=Q[i], B=Q[(i+1)%n], pa=proj(A,cam), pb=proj(B,cam); if(DBEXT) DBEXT.push([pa[0],pa[1],1],[pb[0],pb[1],1]);
      parts.push({d:depthOf(lerp3(A,B,.5),cam), s:`<line x1="${r1(pa[0])}" y1="${r1(pa[1])}" x2="${r1(pb[0])}" y2="${r1(pb[1])}" stroke-width="${r1(lk.sw||2*lk.r*(cam.s||1))}" stroke-linecap="round" class="${lk.cl}"/>`, g:{a:A,b:B,r:lk.r,tags:['line'],kind:'line'}}); } }
  for(const ln of (an.lines||[])) if(!lineBends(ln)){ const A=ptRef(S,ln.a), B=ptRef(S,ln.b), pa=proj(A,cam), pb=proj(B,cam), lk=LINEK[ln.k]||LINEK.cable, rr=ln.r||lk.r, sw=lk.sw||2*rr*(cam.s||1); if(DBEXT) for(const p of [pa,pb]) DBEXT.push([p[0],p[1],lk.sw? 1: rr*(cam.s||1)]);
    parts.push({d:depthOf(lerp3(A,B,.5),cam), s:`<line x1="${r1(pa[0])}" y1="${r1(pa[1])}" x2="${r1(pb[0])}" y2="${r1(pb[1])}" stroke-width="${r1(sw)}" stroke-linecap="${ln.k==='plate'?'butt':'round'}" class="${lk.cl}"/>`, g:{a:A,b:B,r:rr,tags:['db-1','db1','hd-1','hd1','wr-1','wr1','line'],kind:'line'}}); }
  parts.forEach((p,i)=>{ if(!p.ch){ p.ch='x'+i; p.oc=p.ch; } });
  const ord=orderParts(parts,cam);
  // a bench or step hides whatever sits behind it from the camera; walls are a backdrop and never hide anything
  const boxes=propBoxes(props||[]), under=[], over=[];
  for(const p of ord) (boxes.length&&hiddenByBox(p.g,cam,boxes)? under: over).push(p);
  const pr=(props||[]).filter(p=>p.b!=='wall'&&p.b!=='sidewall'&&!zNear(p,cam)).map(p=>propParts(p,cam)).join('');
  const pts=[]; for(const s of [-1,1]){ const lg=S.legs[s]; if(lg){ pts.push(lg.toe,lg.heel); } } if(!pts.length) pts.push(S.hip);
  return {body:runs(under)+pr+runs(over), shadow: shadowOf(pts.concat([S.hip,S.neckB]).filter(p=>p[1]>GY-60),cam), parts, S};
}
// consecutive parts of one chain become one seamless shape: their outlines first, then fills, then the heat glow
function runs(list){ let out='', i=0;
  while(i<list.length){ let j=i; while(j+1<list.length&&list[j+1].ch===list[i].ch) j++;
    const R=list.slice(i,j+1), tone=/1$/.test(R[0].ch)&&!/-1$/.test(R[0].ch)? 'bf2': 'bf';
    if(R[0].F){ out+=`<g class="olay">${R.map(p=>p.o||'').join('')}</g>`+R.map(p=>p.F.replace('%T%',tone)+(p.h||'')).join(''); }
    else out+=R.map(p=>p.s||'').join('');
    i=j+1; }
  return out; }
/* ---------- drawing order ---------- */
function seg2(a,b,c,d){ // closest params between 2D segments ab and cd
  const ux=b[0]-a[0],uy=b[1]-a[1],vx=d[0]-c[0],vy=d[1]-c[1],wx=a[0]-c[0],wy=a[1]-c[1];
  const A=ux*ux+uy*uy,B=ux*vx+uy*vy,C=vx*vx+vy*vy,D=ux*wx+uy*wy,E=vx*wx+vy*wy,den=A*C-B*B;
  let s=0,t=0;
  if(A<1e-9&&C<1e-9) return [0,0,Math.hypot(wx,wy)];
  if(A<1e-9){ t=clamp01(E/C); }
  else if(C<1e-9){ s=clamp01(-D/A); }
  else { s= den>1e-9? clamp01((B*E-C*D)/den): 0; t=(B*s+E)/C; if(t<0){ t=0; s=clamp01(-D/A); } else if(t>1){ t=1; s=clamp01((B-D)/A); } }
  const px=a[0]+ux*s-(c[0]+vx*t), py=a[1]+uy*s-(c[1]+vy*t); return [s,t,Math.hypot(px,py)];
}
const clamp01=x=>x<0?0:x>1?1:x;
function radAt(g,t){ if(g.prof){ const r=profAt(g.prof,t); return Math.max(r[0],r[1],r[2])*(g.sc||1); } return g.r||2; }
function orderParts(parts,cam){
  // decide front/back between whole body pieces (torso, upper arm, forearm, thigh, shin, each dumbbell plate),
  // so pieces never shuffle among each other while moving
  const n=parts.length, sc=cam.s||1, Q=parts.map(p=>{ const g=p.g; return {a:proj(g.a,cam), b:proj(g.b,cam), r:Math.max(radAt(g,0),radAt(g,.5),radAt(g,1))*sc}; });
  const ids=[...new Set(parts.map(p=>p.oc))], ix=new Map(ids.map((c,k)=>[c,k])), C=ids.length;
  const vote=Array.from({length:C},()=>new Float64Array(C)), mean=new Float64Array(C), cnt=new Float64Array(C);
  parts.forEach(p=>{ const k=ix.get(p.oc); mean[k]+=p.d; cnt[k]++; });
  for(let k=0;k<C;k++) mean[k]/=cnt[k];
  for(let i=0;i<n;i++) for(let j=i+1;j<n;j++){
    const ci=ix.get(parts[i].oc), cj=ix.get(parts[j].oc); if(ci===cj) continue;
    const gi=parts[i].g, gj=parts[j].g; if(gi.tags.some(t=>gj.tags.includes(t))) continue;
    const qi=Q[i], qj=Q[j];
    if(Math.max(qi.a[0],qi.b[0])+qi.r < Math.min(qj.a[0],qj.b[0])-qj.r || Math.max(qj.a[0],qj.b[0])+qj.r < Math.min(qi.a[0],qi.b[0])-qi.r) continue;
    if(Math.max(qi.a[1],qi.b[1])+qi.r < Math.min(qj.a[1],qj.b[1])-qj.r || Math.max(qj.a[1],qj.b[1])+qj.r < Math.min(qi.a[1],qi.b[1])-qi.r) continue;
    const [si,tj,dd]=seg2(qi.a,qi.b,qj.a,qj.b);
    if(dd > (radAt(gi,si)+radAt(gj,tj))*sc) continue;
    const di=depthOf(lerp3(gi.a,gi.b,si),cam), dj=depthOf(lerp3(gj.a,gj.b,tj),cam), w=Math.max(-12,Math.min(12,dj-di));
    vote[ci][cj]+=w; vote[cj][ci]-=w; // positive: ci is behind cj
  }
  // limbs attached to the torso share a joint with it, so decide those by whether the limb reaches toward the camera
  if(ix.has('core')){ const co=ix.get('core');
    for(const p of parts){ const k=p.g.key; if(k!=='thigh'&&k!=='uarm') continue; const ci=ix.get(p.oc), A=p.g.a, B=p.g.b;
      const root= k==='thigh'? [ (A[0]), (A[1]), 0 ]: [A[0],A[1],0];
      const w=Math.max(-12,Math.min(12,(depthOf(lerp3(A,B,.55),cam)-depthOf(root,cam))*1.5));
      vote[co][ci]+=w; vote[ci][co]-=w; } }
  const indeg=new Array(C).fill(0), out=Array.from({length:C},()=>[]);
  for(let a=0;a<C;a++) for(let b=0;b<C;b++) if(vote[a][b]>.4){ out[a].push(b); indeg[b]++; }
  const done=new Array(C).fill(false), order=[];
  for(let k=0;k<C;k++){
    let pick=-1;
    for(let a=0;a<C;a++) if(!done[a]&&indeg[a]===0&&(pick<0||mean[a]<mean[pick])) pick=a;
    if(pick<0) for(let a=0;a<C;a++) if(!done[a]&&(pick<0||mean[a]<mean[pick])) pick=a;
    done[pick]=true; order.push(pick); for(const b of out[pick]) indeg[b]--;
  }
  const rank=new Map(order.map((c,k)=>[ids[c],k]));
  return parts.slice().sort((p,q)=> rank.get(p.oc)-rank.get(q.oc) || p.d-q.d);
}
function propBoxes(props){ const B=[];
  for(const p of props){
    if(p.b==='bench') B.push([[p.x,BT,-13],[p.x+p.w,BT+8,13]],[[p.x+5,BT+8,-10],[p.x+11,GY,10]],[[p.x+p.w-11,BT+8,-10],[p.x+p.w-5,GY,10]]);
    else if(p.b==='benchEnd') B.push([[p.x,BT,-46],[p.x+p.w,BT+8,46]],[[p.x+p.w/2-3,BT+8,-30],[p.x+p.w/2+3,GY,-24]],[[p.x+p.w/2-3,BT+8,24],[p.x+p.w/2+3,GY,30]]);
    else if(p.b==='step') B.push([[p.x,GY-p.h,-15],[p.x+p.w,GY,15]]);
  } return B; }
function rayHitsBox(p,dir,B){ let t0=.6,t1=1e9;
  for(let k=0;k<3;k++){ if(Math.abs(dir[k])<1e-9){ if(p[k]<B[0][k]||p[k]>B[1][k]) return false; continue; }
    let a=(B[0][k]-p[k])/dir[k], b=(B[1][k]-p[k])/dir[k]; if(a>b){ const x=a; a=b; b=x; } t0=Math.max(t0,a); t1=Math.min(t1,b); if(t1<t0) return false; }
  return true; }
function hiddenByBox(g,cam,boxes){ const dir=mul3(cam.F,-1);
  for(const t of [0,.25,.5,.75,1]){ const p=lerp3(g.a,g.b,t); for(const B of boxes) if(rayHitsBox(p,dir,B)) return true; }
  return false; }
// the exercise a figure draws: the same move without its dumbbells when the day's equipment has none (figMap lives in the app)
const EXV={};
function figEx(id){ const m= typeof figMap==='function'? figMap(id): id; return {id:m, ex: EX[m]||EXV[m]||EX[id]}; }
function bwVar(id){ const k=id+'~bw'; if(!EXV[k]){ const ex=EX[id], an=JSON.parse(JSON.stringify(ex.anim,(k2,v)=>k2[0]==='_'?undefined:v)); an.db='none'; EXV[k]=Object.assign({},ex,{anim:an}); } return k; }
function renderEx(id,u,pfx,mode,bld){
  const ex=figEx(id).ex, an=ex.anim, P=poseAt(an,u), mm=ex.hm||ex.m; bld=bld||BUILD;
  C0=mkCtx(pfx||('g'+(++FIGN)+'_')); C0.defs+=HB(C0.p);
  const ext=extentOf(an);
  const view=(v,ox)=>{ const cam=camera(v,ox,an); const {body,shadow}=drawView(an,P,mm,cam,bld,an.props);
    const walls=(an.props||[]).filter(p=>(p.b==='wall'&&!(v==='front'&&p.x>ox)&&!(v==='back'&&p.x<ox))||p.b==='sidewall').map(p=>propParts(p,cam)).join('');
    return `<g clip-path="url(#${C0.p}${v})">`+floorAndShadow(cam,ext[0],ext[1])+walls+shadow+body+'</g>'; };
  const ox=poses(an)._A.hip[0], vb=vbox(id,mode), E=vb.ext;
  const clip=(v,e)=>`<clipPath id="${C0.p}${v}"><rect x="${r1(e.x0)}" y="${r1(vb.y-2)}" width="${r1(e.x1-e.x0)}" height="230"/></clipPath>`;
  let out;
  if(mode==='side'){ C0.defs+=clip('side',E[0]); out=view('side'); }
  else if(mode==='front'||mode==='back'){ C0.defs+=clip(mode,E[0]); out=view(mode,ox); }
  else { const v2=an.v2||'front'; C0.defs+=clip('side',E[0])+clip(v2,E[1]);
    out=`<g>${view('side')}</g><g transform="translate(${r1(vb.off)} 0)">${view(v2,ox)}</g><text x="${r1(E[0].x0+5)}" y="${r1(vb.y+10)}" class="vlab">Side</text><text x="${r1(vb.off+E[1].x0+5)}" y="${r1(vb.y+10)}" class="vlab">${v2==='back'?'Back':'Front'}</text>`; }
  return `<defs>${C0.defs}</defs>${out}`;
}
let FIGN=0;
function extentOf(an){ if(an._ext) return an._ext; let x0=1e9,x1=-1e9; poses(an);
  for(const p of (an.props||[])){ if(p.b==='pbar'||p.b==='pulley'){ x0=Math.min(x0,p.x-3); x1=Math.max(x1,p.x+3); } if(p.b==='cable'){ x0=Math.min(x0,p.x-5); x1=Math.max(x1,p.x+5); } }
  for(const P of (an._K||[an._A,an._B,an._M]).filter(Boolean)){ const S=skeleton(an,P,BUILD); const pts=[S.hip,S.neckB,S.headC]; for(const s of [-1,1]){ if(S.legs[s]) pts.push(S.legs[s].toe,S.legs[s].heel); if(S.arms[s]) pts.push(S.arms[s].H); }
    for(const p of pts){ x0=Math.min(x0,p[0]); x1=Math.max(x1,p[0]); } }
  for(const p of (an.props||[])){ if(p.w&&p.b!=='wall'&&p.b!=='sidewall'){ x0=Math.min(x0,p.x); x1=Math.max(x1,p.x+p.w); } }
  for(const p of (an.props||[])) if(p.b==='tilt') for(const q of tiltCorners(p)){ x0=Math.min(x0,q[0]); x1=Math.max(x1,q[0]); }
  return an._ext=[x0,x1]; }
// the corners of the newer kit (figkit.js), so pictures leave room for it
function kitCorners(p){ const B=(x0,x1,y0,y1,z)=>[x0,x1].flatMap(x=>[y0,y1].flatMap(y=>z.map(q=>[x,y,q]))), w=p.w||0;
  return p.b==='dips'? B(p.x-w/2,p.x+w/2,p.y,GY,[-(p.z||25),p.z||25]): p.b==='box'? B(p.x,p.x+w,GY-p.h,GY,[(p.z||0)-(p.d||20),(p.z||0)+(p.d||20)]): p.b==='post'? B(p.x-9,p.x+9,p.top==null?14:p.top,GY,[(p.z||0)-9,(p.z||0)+9])
    : p.b==='barre'? (p.ax==='z'? B(p.x-2,p.x+2,p.y,GY,[-w/2,w/2]): B(p.x-w/2,p.x+w/2,p.y,GY,[p.z])): p.b==='plet'? B(p.x-w/2,p.x+w/2,GY-p.h,GY,[p.z]): p.b==='mat'? B(p.x,p.x+w,GY-1,GY,[(p.z||0)-(p.d||22),(p.z||0)+(p.d||22)]): p.b==='treadmill'? B(p.x-(p.w||128)/2,p.x+(p.w||128)/2,p.top||74,GY,[-22,22]): p.b==='stairs'? B(p.x-46,p.x+48,(p.y||62)-18,GY,[-27,27]): p.b==='cardio'? B(p.x-(p.w||110)+(p.r||19),p.x+(p.r||19),(p.top||62)-9,GY,[-17,17]): p.b==='ski'? B(p.x-46,p.x+18,-12,GY,[-20,20]): p.b==='sled'? B(p.x-15,p.x+51,p.y||62,GY,[-22,22]): p.box? B(p.x+p.box[0],p.x+p.box[1],p.box[2],GY,[(p.z||0)-p.box[3],(p.z||0)+p.box[3]]): []; }
function panelExt(an,v,ox){
  const cam=camera(v,ox,an), ext=extentOf(an); let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;
  const add=(q,mx,my)=>{ x0=Math.min(x0,q[0]-mx); x1=Math.max(x1,q[0]+mx); y0=Math.min(y0,q[1]-my); y1=Math.max(y1,q[1]+my); };
  const sv=C0; C0=mkCtx('x_'); DBEXT=[];
  // every key plus even steps between them, so a pose between the old sample points (a jump, arms overhead) is never cut off
  const US=[0,.2,.4,.6,.8,1]; if(an._K){ const n=an._K.length; for(let i=0;i<n;i++){ US.push(an.cyc? i/n: i/(n-1)); US.push(an.cyc? (i+.5)/n: Math.min(1,(i+.5)/(n-1))); } } else if(an._M) US.push(.5,.25,.75);
  for(const u of US){ const P=poseAt(an,u), S=skeleton(an,P,BUILD); drawView(an,P,{},cam,BUILD);
    add(proj(S.headC,cam),(L.HR+1)*cam.s,(L.HR+1)*cam.s); add(proj(S.hip,cam),12*cam.s,8*cam.s); add(proj(S.neckB,cam),14*cam.s,6*cam.s);
    for(const q of dbPlace(an,S,DBSIZE[an.wt||'25']||7.6)) if(q.kind==='kb') add(proj(q.c,cam),(q.size+2)*cam.s,(q.size+2)*cam.s);
    for(const s of [-1,1]){ const a=S.arms[s], l=S.legs[s];
      if(a){ add(proj(a.sh,cam),8*cam.s,8*cam.s); add(proj(a.E,cam),6*cam.s,6*cam.s); add(proj(a.H,cam),6*cam.s,6*cam.s); }
      if(l){ add(proj(l.K,cam),7*cam.s,7*cam.s); add(proj(l.toe,cam),4*cam.s,3*cam.s); add(proj(l.heel,cam),4*cam.s,3*cam.s); } } }
  for(const q of DBEXT) add(q,q[2],q[2]); DBEXT=null; C0=sv;
  const box=(xa,xb,ya,yb,za,zb)=>{ for(const x of [xa,xb]) for(const y of [ya,yb]) for(const z of [za,zb]) add(proj([x,y,z],cam),0,0); };
  for(const p of (an.props||[])){
    if(p.b==='bench') box(p.x,p.x+p.w,BT,GY,-13,13);
    else if(p.b==='benchEnd') box(p.x,p.x+p.w,BT,GY,-46,46);
    else if(p.b==='step') box(p.x,p.x+p.w,GY-p.h,GY,-15,15);
    else if(p.b==='wall'&&!(v==='front'&&p.x>ox)&&!(v==='back'&&p.x<ox)) box(p.x,p.x+6,p.top==null?24:p.top,GY,-40,40);
    else if(p.b==='sidewall'&&v!=='side') box(p.x,p.x+p.w,24,GY,p.z,p.z+6);
    else if(p.b==='pbar') box(p.x-2,p.x+2,p.y-16,p.y+2,-44,44);
    else if(p.b==='pulley') box(p.x-3.5,p.x+3.5,p.y-3.5,p.y+3.5,-3.5,3.5);
    else if(zNear(p,cam)) continue;
    else if(p.b==='blk') box(p.x,p.x+p.w,p.y,p.y+p.h,(p.z||0)-(p.d||13),(p.z||0)+(p.d||13));
    else if(p.b==='cable') box(p.x-5,p.x+5,p.top||22,GY,(p.z||0)-9,(p.z||0)+9);
    else if(p.b==='tilt') for(const q of tiltCorners(p)) add(proj(q,cam),0,0);
    else for(const q of kitCorners(p)) add(proj(q,cam),0,0); }
  const cx=(ext[0]+ext[1])/2, rx=(ext[1]-ext[0])/2+22; for(let k=0;k<16;k++){ const a=k/16*Math.PI*2; add(proj([cx+Math.cos(a)*rx,GY+.5,Math.sin(a)*42],cam),0,1); }
  return {x0:x0-3,x1:x1+3,y0,y1};
}
function vbox(id,mode){
  const an=figEx(id).ex.anim; an._vb=an._vb||{}; if(an._vb[mode]) return an._vb[mode];
  poses(an); const ox=an._A.hip[0], GAP=10, MINW=96;
  const widen=e=>{ const w=e.x1-e.x0; if(w<MINW){ const d=(MINW-w)/2; e.x0-=d; e.x1+=d; } return e; };
  const vs= mode==='both'? ['side',an.v2||'front']: [mode], E=vs.map(v=>widen(panelExt(an,v,ox)));
  let y0=Math.min(...E.map(e=>e.y0))-(mode==='both'?11:4), y1=Math.max(...E.map(e=>e.y1))+2;
  const off= mode==='both'? E[0].x1-E[1].x0+GAP: 0;
  const vx=E[0].x0, vw= mode==='both'? (E[0].x1-E[0].x0)+GAP+(E[1].x1-E[1].x0): E[0].x1-E[0].x0;
  return an._vb[mode]={y:y0, off, ext:E, str:`${r1(vx)} ${r1(y0)} ${r1(vw)} ${r1(y1-y0)}`};
}
function bestView(id){ return figEx(id).ex.anim.best||'side'; }
function figInner(id,u,pfx,mode){ return renderEx(id,u,pfx,mode||'both'); }
function figSVG(id,u,cls,mode){ if(EX[id]&&EX[id].rec) return recCard(id,cls); if(EX[id]&&(EX[id].anim||{}).np) return moveCard(id,cls); mode=mode||bestView(id);
  if(mode==='orbit'&&typeof GL!=='undefined'&&GL.ok){ const ob=GL.orbitBox(id); return `<canvas class="figsvg figc ${cls||''}" data-fig="${id}" data-mode="orbit" style="aspect-ratio:${Math.round(ob.w)} / ${Math.round(ob.h)}" aria-hidden="true"></canvas>`; }
  if(typeof GL!=='undefined'&&GL.ok){ const p=vbox(id,mode).str.split(' '); return `<canvas class="figsvg figc ${cls||''}" data-fig="${id}" data-u="${u==null?1:u}" data-mode="${mode}" style="aspect-ratio:${p[2]} / ${p[3]}" aria-hidden="true"></canvas>`; }
  return `<svg viewBox="${vbox(id,mode).str}" class="figsvg ${cls||''}" data-mode="${mode}" aria-hidden="true"><g class="figg">${figInner(id,u==null?1:u,null,mode)}</g></svg>`; }
// a small still of an exercise for a list. Its box has a size of its own (.athumb), so the page doesn't wait while the figure's frame is worked out
function figThumb(id){ const x=EX[id]; return GL.ok&&x&&!x.rec&&!(x.anim||{}).np? `<canvas class="figsvg figc" data-fig="${id}" data-u="1" data-mode="${bestView(id)}" aria-hidden="true"></canvas>`: figSVG(id,1); }
const STAND={db:'none',A:{hip:[120,95],t:180,aN:[4,4,8,6],lN:{to:[121,176,10],k:1,f:90}},B:{},tAB:1,tBA:1};
// a standing figure for a body (bld from bodyModel). view: front (default), side or back
function standSVG(bld,m,view){ view=view||'front';
  if(typeof GL!=='undefined'&&GL.ok) return `<canvas class="figsvg figc stand" data-fig="STAND" data-mode="${view}" data-bld='${esc(JSON.stringify(bld))}'${m?` data-m='${JSON.stringify(m)}'`:''} style="aspect-ratio:${view==='side'?'100 / 170':'124 / 170'}" aria-hidden="true"></canvas>`; C0=mkCtx('s'+(++FIGN)+'_'); C0.defs+=HB(C0.p); const P=poseAt(STAND,0), cam=camera('front',120,STAND); const {body,shadow}=drawView(STAND,P,m||{},cam,bld);
  return `<svg viewBox="0 0 150 190" class="figsvg stand" aria-hidden="true"><defs>${C0.defs}</defs>${floorAndShadow(cam,100,140)}${shadow}${body}</svg>`; }
const ease = x => x<.5? 4*x*x*x : 1-((-2*x+2)**3)/2;
// reps move on the minimum-jerk curve a real reach follows: a gentler start and finish than ease, and a peak speed of about
// 1.9 times the average instead of 3, so a limb never looks like it snaps through the middle of a rep (ease:'cubic' keeps the old one)
const easeMJ = x => x*x*x*(10+x*(6*x-15));
// The two halves of a rep move differently. Lowering is held back: it settles into a steady pace and stays there. Lifting is
// crisp: it gets going early and eases into the squeeze at the top. Which half is which comes from the clip's own tempo (the
// longer half is the controlled one); quick moves like swings and jumps, and even ones like stretches, keep the plain curve.
const easeLower=x=>{ const e=.2, v=1/(1-e); return x<e? v*(x*x*x/(e*e)-x*x*x*x/(2*e*e*e)): x>1-e? 1-easeLower(1-x): v*(x-e/2); };
const easeLift=x=>easeMJ(Math.pow(x,.84));
function tempoOf(an){ if(an._T) return an._T; const T={hA:an.hA||0,tAB:an.tAB,hB:an.hB||0,tBA:an.tBA}, q=an.tAB/an.tBA, cub=an.ease==='cubic', slow=Math.max(an.tAB,an.tBA)>=1.15;
  T.first= !slow||cub||(q>.87&&q<1.15)? '': q>1? 'lower': 'lift';
  T.eAB= cub? ease: T.first==='lower'? easeLower: T.first==='lift'? easeLift: easeMJ; T.eBA= cub? ease: T.first==='lower'? easeLift: T.first==='lift'? easeLower: easeMJ;
  // a beat at the top of a lift to squeeze, and a short one at the bottom before it turns round
  if(T.first==='lift'){ T.hB=Math.max(T.hB,.35); T.hA=Math.max(T.hA,.3); } else if(T.first==='lower'){ T.hA=Math.max(T.hA,.35); T.hB=Math.max(T.hB,.22); }
  return an._T=T; }
// a move that travels (a jump forward, a step off a box) can't sensibly run backward: it fades out where it ends and in again at the start
function fadeOf(an,sec){ if(!an.reset||sec==null) return 1; const T=tempoOf(an), t=sec%(T.hA+T.tAB+T.hB+T.tBA)-T.hA-T.tAB-T.hB; return t<0? 1: Math.abs(1-2*t/T.tBA); }
function phaseAt(an,sec){
  if(an.loop) return {u:(sec%an.loop)/an.loop, lab:an.lAB, n:0};
  const T=tempoOf(an); let t=sec % (T.hA+T.tAB+T.hB+T.tBA);
  if(t<T.hA) return {u:0, lab:an.lA||an.lAB, n:0};
  t-=T.hA; if(t<T.tAB) return {u:T.eAB(t/T.tAB), lab:an.lAB, n:an.tAB};
  t-=T.tAB; if(t<T.hB) return {u:1, lab:an.lB||an.lBA, n:0};
  t-=T.hB; if(an.reset) return {u:t<T.tBA/2? 1: 0, lab:an.lBA, n:0};
  return {u:1-T.eBA(t/T.tBA), lab:an.lBA, n:an.tBA};
}
