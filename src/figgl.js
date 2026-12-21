/* ---------- 3D figure (WebGL) ----------
   The body is real 3D geometry, so the graphics card decides what is in front pixel by pixel:
   limbs connect at the joints and nothing can jump layers. Worked muscles are painted into the
   skin as a heat map. One offscreen renderer draws every figure and copies it into page canvases.
   World coordinates are the same as the 2D engine (x forward, y down, z to the figure's left side);
   three.js gets (x, -y, -z), which is a rotation, so all the camera maths carries over. */
const GL={ok:false};
(function(){
  if(typeof THREE==='undefined') return;
  let R=null;
  try{ const cv=document.createElement('canvas'); R=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:true,preserveDrawingBuffer:true,powerPreference:'low-power'}); }catch(e){ R=null; }
  if(!R||!R.getContext()) return;
  R.setPixelRatio(1); R.setClearColor(0x000000,0); R.autoClear=false;
  GL.ok=true; GL.R=R;
  const V=(p)=>new THREE.Vector3(p[0],-p[1],-p[2]);
  const SKIN='#dbc6b0';
  // muscle colours: main work, helping, minor
  const MC=w=> w>=1? ['#d2412f','#9e2a1e']: w>=.5? ['#ee8a5c','#b9603a']: ['#f0c27a','#bf9350'];
  const MAT={
    skin:new THREE.MeshStandardMaterial({color:SKIN,roughness:.74,metalness:0}),
    iron:new THREE.MeshStandardMaterial({color:'#2f2a27',roughness:.45,metalness:.35}),
    bar:new THREE.MeshStandardMaterial({color:'#8a8580',roughness:.35,metalness:.6}),
    pad:new THREE.MeshStandardMaterial({color:'#5a534c',roughness:.7}),
    leg:new THREE.MeshStandardMaterial({color:'#77706a',roughness:.6,metalness:.2}),
    step:new THREE.MeshStandardMaterial({color:'#625b54',roughness:.8}),
    wall:new THREE.MeshStandardMaterial({color:'#e6dfd6',roughness:.95}),
    floor:new THREE.MeshBasicMaterial({color:'#ece5dc'}),
    cable:new THREE.MeshStandardMaterial({color:'#4a4541',roughness:.5,metalness:.4}),
    band:new THREE.MeshStandardMaterial({color:'#C8693F',roughness:.7}),
    rope:new THREE.MeshStandardMaterial({color:'#3b3531',roughness:.95}),
  };
  // soft contact shadow
  const shTex=(()=>{ const c=document.createElement('canvas'); c.width=c.height=64; const x=c.getContext('2d'), g=x.createRadialGradient(32,32,2,32,32,31);
    g.addColorStop(0,'rgba(0,0,0,.34)'); g.addColorStop(.6,'rgba(0,0,0,.14)'); g.addColorStop(1,'rgba(0,0,0,0)'); x.fillStyle=g; x.fillRect(0,0,64,64); return new THREE.CanvasTexture(c); })();
  MAT.shadow=new THREE.MeshBasicMaterial({map:shTex,transparent:true,depthWrite:false});

  /* Worked muscles are painted as clean, sharp-edged shapes, like an anatomy chart, onto a texture that wraps the limb.
     Texture across = angle around the limb (0..360 degrees), down = position along it (0..1). */
  /* Anatomical muscle map. Each worked muscle is drawn as its real heads in the limb's own coordinates:
     angle around the limb (0 front, 90 outer side, 180 back, -90 inner side) and position along it (0 top, 1 bottom).
     f: fibre direction ('l' along the limb, [angle,t] a point the fibres run toward, 'd' diagonal). */
  const MS={
    thigh:{
      quads:[{p:[[-20,.06],[-12,.03],[12,.03],[20,.06],[23,.45],[15,.8],[5,.88],[-5,.88],[-15,.8],[-23,.45]],f:'l'},          // rectus femoris
             {p:[[26,.1],[52,.08],[84,.2],[106,.45],[106,.72],[88,.9],[58,.97],[30,.9],[26,.6]],f:'l'},                       // vastus lateralis
             {p:[[-26,.47],[-42,.45],[-70,.6],[-86,.8],[-74,.96],[-46,1.0],[-28,.96],[-24,.76]],f:[-34,.98]}],               // vastus medialis
      hamstrings:[{p:[[128,.14],[160,.11],[180,.3],[177,.68],[160,.93],[140,.86],[126,.5]],f:'l'},                           // biceps femoris
                  {p:[[184,.11],[214,.13],[236,.4],[232,.74],[212,.95],[190,.8],[183,.4]],f:'l'}],                          // semitendinosus / semimembranosus
      adductors:[{p:[[-84,.03],[-148,.03],[-142,.22],[-112,.55],[-94,.5],[-86,.25]],f:[-100,.55]}],
      // the lower half of the glutes: the top of each leg forms the seat now, so the muscle continues here from the torso
      glutes:[{p:[[138,-.02],[219,-.02],[219,.1],[210,.2],[188,.25],[162,.23],[144,.15],[136,.06]],f:'d'}]},
    shin:{
      calves:[{p:[[132,.05],[176,.04],[178,.33],[160,.47],[138,.35],[128,.16]],f:'l'},                                      // gastrocnemius, outer head
              {p:[[184,.04],[214,.05],[238,.24],[236,.5],[214,.6],[190,.43]],f:'l'},                                        // gastrocnemius, inner head
              {p:[[122,.46],[138,.4],[160,.52],[200,.63],[236,.56],[250,.6],[240,.78],[200,.83],[150,.79],[124,.67]],f:'l'}]}, // soleus
    uarm:{
      front_delts:[{p:[[-52,0],[32,0],[46,.18],[72,.4],[56,.4],[20,.3],[-30,.16]],f:[66,.42]}],
      side_delts:[{p:[[36,0],[140,0],[126,.2],[96,.42],[80,.44],[56,.2]],f:[88,.44]}],
      rear_delts:[{p:[[144,0],[228,0],[214,.16],[150,.32],[104,.42],[130,.2]],f:[110,.42]}],
      biceps:[{p:[[0,.2],[30,.24],[46,.5],[36,.78],[12,.93],[0,.95],[-12,.93],[-36,.78],[-46,.5],[-30,.24]],f:'l'}],
      triceps:[{p:[[118,.08],[158,.1],[172,.34],[160,.6],[132,.57],[116,.3]],f:[178,.75]},                                   // lateral head
               {p:[[178,.1],[222,.14],[238,.4],[222,.64],[190,.62],[178,.4]],f:[182,.75]},                                    // long head
               {p:[[148,.62],[176,.64],[212,.65],[206,.86],[180,.92],[156,.86]],f:'l'}]},                                     // medial head
    farm:{
      forearms:[{p:[[22,.01],[70,.01],[78,.24],[60,.55],[40,.62],[22,.3]],f:'l'},                                            // brachioradialis
                {p:[[82,.05],[130,.04],[140,.3],[124,.62],[100,.66],[84,.35]],f:'l'},                                         // wrist extensors
                {p:[[-12,.03],[-108,.04],[-120,.3],[-90,.66],[-40,.62],[-14,.3]],f:'l'}]},                                    // wrist flexors
    delt:{
      front_delts:[{p:[[-46,.02],[28,.02],[18,.5],[2,.96],[-28,.55]],f:[0,.98]}],
      side_delts:[{p:[[36,.02],[144,.02],[128,.52],[90,.98],[52,.52]],f:[90,1]}],
      rear_delts:[{p:[[152,.02],[226,.02],[212,.52],[188,.96],[162,.52]],f:[188,.98]}]},
    trap:{traps:[{p:[[-70,.03],[70,.03],[62,.45],[34,.86],[-34,.86],[-62,.45]],f:'l'}]},
    torso:{ // one side; mirrored to the other side automatically
      chest:[{p:[[8,.96],[8,.66],[20,.62],[44,.64],[64,.72],[82,.84],[86,.9],[68,.95],[38,.98]],f:[86,.88]}],
      abs:[{six:1,t0:.07,t1:.57,a:22}],
      obliques:[{p:[[30,.14],[60,.12],[92,.2],[94,.52],[72,.58],[42,.5],[30,.3]],f:'d'}],
      lats:[{p:[[96,.86],[116,.86],[142,.75],[170,.6],[178,.46],[178,.33],[158,.3],[126,.42],[104,.62],[94,.76]],f:[98,.84]}],
      upper_back:[{p:[[180,.94],[162,.92],[150,.83],[162,.71],[180,.67]],f:[150,.86]}],
      traps:[{p:[[180,1.1],[40,1.1],[52,1.06],[96,1.0],[146,.88],[168,.74],[180,.62]],f:[100,1.04]}],
      lower_back:[{p:[[167,.05],[178,.05],[178,.48],[170,.47],[164,.25]],f:'l'}],
      glutes:[{p:[[177,.09],[156,.11],[128,.06],[114,-.04],[118,-.13],[136,-.19],[160,-.2],[176,-.16],[178,-.04]],f:'d'}]}};
  function smoothPoly(x,P){ x.beginPath(); const n=P.length, mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
    let m=mid(P[n-1],P[0]); x.moveTo(m[0],m[1]); for(let k=0;k<n;k++){ const b=P[(k+1)%n], c=mid(P[k],b); x.quadraticCurveTo(P[k][0],P[k][1],c[0],c[1]); } x.closePath(); }
  function musTex(key,m,mute){ const c=musCanvas(key,m,mute); if(!c) return null; const tx=new THREE.CanvasTexture(c); tx.flipY=false; tx.anisotropy=4; return tx; }
  function musCanvas(key,m,mute){
    const lib=MS[key]; if(!lib||mute) return null; const act=Object.keys(lib).filter(k=>(m[k]||0)>0); if(!act.length) return null;
    const W=key==='torso'?512:384, H=key==='torso'?384:256, c=document.createElement('canvas'); c.width=W; c.height=H; const x=c.getContext('2d');
    x.fillStyle=SKIN; x.fillRect(0,0,W,H); x.lineJoin='round'; x.lineCap='round';
    const toXY= key==='torso'? (a,t)=>[a/360*W,(t+.3)/1.4*H]: (a,t)=>[a/360*W,t*H], sides= key==='torso'? [1,-1]: [1];
    for(const mk of act.sort((p,q)=>(m[p]||0)-(m[q]||0))){ const [fill,edge]=MC(m[mk]);
      for(const head of lib[mk]) for(const sd of sides) for(const off of [-360,0,360]){
        if(head.six){ // rectus abdominis: two columns of four blocks
          const {t0,t1,a}=head; for(let r=0;r<4;r++){ const ta=t0+(t1-t0)*r/4+.012, tb=t0+(t1-t0)*(r+1)/4-.012, xa=(off+sd*2)/360*W, xb=(off+sd*a)/360*W, ya=toXY(0,ta)[1], yb=toXY(0,tb)[1];
            x.beginPath(); x.roundRect(Math.min(xa,xb),ya,Math.abs(xb-xa),yb-ya,5); x.fillStyle=fill; x.fill(); x.strokeStyle=edge; x.lineWidth=2; x.stroke(); }
          continue; }
        const P=head.p.map(([a,t])=>toXY(sd*a+off,t)); if(P.every(q=>q[0]<-4)||P.every(q=>q[0]>W+4)) continue;
        smoothPoly(x,P); x.fillStyle=fill; x.fill();
        x.save(); smoothPoly(x,P); x.clip(); x.strokeStyle='rgba(60,10,0,.13)'; x.lineWidth=1.3;
        const xs=P.map(q=>q[0]), ys=P.map(q=>q[1]), X0=Math.min(...xs), X1=Math.max(...xs), Y0=Math.min(...ys), Y1=Math.max(...ys);
        if(head.f==='l'){ for(let q=1;q<6;q++){ const xx=X0+(X1-X0)*q/6; x.beginPath(); x.moveTo(xx,Y0); x.lineTo(xx+(q-3)*1.5,Y1); x.stroke(); } }
        else if(head.f==='d'){ for(let q=-6;q<8;q++){ const xx=X0+(X1-X0)*q/6; x.beginPath(); x.moveTo(xx,Y0); x.lineTo(xx+(Y1-Y0)*.7*sd,Y1); x.stroke(); } }
        else { const F=toXY(sd*head.f[0]+off,head.f[1]); for(let q=0;q<P.length;q++){ const A=P[q], B=P[(q+1)%P.length]; for(const s of [.25,.75]){ x.beginPath(); x.moveTo(A[0]+(B[0]-A[0])*s,A[1]+(B[1]-A[1])*s); x.lineTo(F[0],F[1]); x.stroke(); } } }
        x.restore(); smoothPoly(x,P); x.strokeStyle=edge; x.lineWidth=2; x.stroke(); } }
    return c; }
  function chainTex(kA,kB,m,mute,vA){ const a=musCanvas(kA,m,mute), b=musCanvas(kB,m,mute); if(!a&&!b) return null;
    const W=384, H=512, c=document.createElement('canvas'); c.width=W; c.height=H; const x=c.getContext('2d'); x.fillStyle=SKIN; x.fillRect(0,0,W,H);
    const hA=Math.round(H*vA); if(a) x.drawImage(a,0,0,W,hA); if(b) x.drawImage(b,0,hA,W,H-hA);
    const tx=new THREE.CanvasTexture(c); tx.flipY=false; tx.anisotropy=4; tx.wrapS=THREE.RepeatWrapping; return tx; }
  function gluteTex(w){ const W=256, H=128, c=document.createElement('canvas'); c.width=W; c.height=H; const x=c.getContext('2d'), [fill,edge]=MC(w);
    x.fillStyle=SKIN; x.fillRect(0,0,W,H);
    const P=[[.25,.16],[.36,.24],[.42,.46],[.4,.72],[.3,.86],[.16,.82],[.1,.6],[.12,.32]].map(([u,v])=>[u*W,v*H]);
    smoothPoly(x,P); x.fillStyle=fill; x.fill(); x.save(); smoothPoly(x,P); x.clip(); x.strokeStyle='rgba(60,10,0,.13)'; x.lineWidth=1.3;
    for(let q=0;q<7;q++){ x.beginPath(); x.moveTo((.1+q*.045)*W,.2*H); x.lineTo((.2+q*.04)*W,.88*H); x.stroke(); } x.restore();
    smoothPoly(x,P); x.strokeStyle=edge; x.lineWidth=2; x.stroke();
    const tx=new THREE.CanvasTexture(c); tx.flipY=false; return tx; }
  const matFor=tx=> tx? new THREE.MeshStandardMaterial({map:tx,roughness:.74,metalness:0}): MAT.skin;

  /* a limb: tapered tube with elliptical cross-sections (front, back, side radii) and rounded ends.
     local axes: X lateral (mirrored for the figure's right side), Y along the limb 0..L0, Z front */
  /* Muscle shapes on each limb, on top of the cross-section profile: [t along the limb, angle (0 front, 90 outer, 180 back, -90 inner),
     half-length in t, half-width in degrees, height]. Heights scale with how defined the build is. */
  const BUMPS={
    thigh:[[.03,-95,.13,55,1.6],[.2,-100,.2,42,.9],[.42,0,.34,34,.45],[.45,84,.3,46,.55],[.78,-38,.13,40,1.05],[.5,180,.36,52,.4],[.9,0,.07,30,.25],[.9,-60,.08,30,-.35],[.9,70,.08,30,-.3]],
    shin:[[.1,0,.06,30,.15],[.27,-150,.17,44,1.25],[.23,150,.16,40,1.0],[.5,0,.4,22,-.35],[.97,-90,.05,26,.55],[.98,90,.05,26,.45],[.62,180,.25,40,-.5]],
    uarm:[[.04,-90,.13,75,1.6],[.57,0,.3,56,.42],[.45,190,.28,56,.6],[.14,90,.17,60,.55],[.1,-25,.14,40,.4],[.1,195,.14,40,.35],[.44,80,.07,40,-.35],[.9,-90,.08,30,-.3]],
    farm:[[.18,48,.2,52,.6],[.2,-62,.2,52,.45],[.14,178,.1,40,.35],[.96,0,.05,40,-.35],[.96,180,.05,40,-.35]],
    foot:[[.55,0,.32,46,.7],[.6,180,.5,70,-.9],[.1,180,.12,50,.4]],
    delt:[[.45,90,.36,70,.5]]};
  const bump1=(bl,t,th,k)=>{ let a=0; for(const [bt,ba,wt,wa,h] of bl){ const dt=Math.abs(t-bt)/wt; if(dt>=1) continue; const da=angD(th,ba)/wa; if(da>=1) continue; a+=h*k*(.5+.5*Math.cos(Math.PI*dt))*(.5+.5*Math.cos(Math.PI*da)); } return a; };
  /* a limb: tapered tube with elliptical cross-sections (front, back, side radii), rounded ends and muscle shapes.
     local axes: X lateral (mirrored for the figure's right side), Y along the limb 0..L0, Z front */
  function limbGeo(prof,sc,L0,mirror,bl,def,cap){
    const NS=32, NT=22, NC=8, rad=t=>profAt(prof,t).map(x=>x*sc), rings=[], k0=def==null?1:def;
    const e0=rad(0), e1=rad(1), c0=.95*(e0[0]+e0[1]+e0[2])/3*((cap&&cap[0])||1), c1=.95*(e1[0]+e1[1]+e1[2])/3*((cap&&cap[1])||1);
    for(let i=0;i<NC;i++){ const a=i/NC*Math.PI/2; rings.push([-c0*Math.cos(a),Math.sin(a),0]); }
    for(let i=0;i<=NT;i++){ const t=i/NT; rings.push([t*L0,1,t]); }
    for(let i=NC-1;i>=0;i--){ const a=i/NC*Math.PI/2; rings.push([L0+c1*Math.cos(a),Math.sin(a),1]); }
    const pos=[], uv=[], idx=[], C=NS+1;
    for(const [y,k,t] of rings){ const r=rad(t);
      for(let j=0;j<=NS;j++){ const th=j/NS*360, a=th*Math.PI/180, c=Math.cos(a), s2=Math.sin(a), rf=c>=0? r[0]: r[1];
        const e=Math.hypot(s2*r[2],c*rf)||1, add= bl? bump1(bl,t,th>180?th-360:th,k0)*sc*(k<1? k: 1): 0, g=(e+add)/e;
        pos.push((mirror?-1:1)*s2*r[2]*k*g, y, c*rf*k*g); uv.push(j/NS, t); } }
    for(let i=0;i<rings.length-1;i++) for(let j=0;j<NS;j++){ const a=i*C+j, b=i*C+j+1, c=(i+1)*C+j, d=(i+1)*C+j+1;
      if(mirror) idx.push(a,c,b, b,c,d); else idx.push(a,b,c, b,d,c); }
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  /* The head: a plain, bald mannequin head. A smooth skull, rounder at the back, a soft jaw and chin and the faintest nose;
     no ears, eyes or mouth. Local axes: Y up, Z toward the face, X to the side. */
  const G=(x,c,w)=>Math.exp(-(((x-c)/w)**2));
  function headGeo(f){
    const g=new THREE.SphereGeometry(1,64,48), P=g.attributes.position;
    for(let i=0;i<P.count;i++){ const q=headPt(P.getX(i),P.getY(i),P.getZ(i),f); P.setXYZ(i,q[0],q[1],q[2]); }
    g.computeVertexNormals(); return weldNormals(g,64); }
  function headPt(x,y,z,f){ const fr=Math.max(0,z);
      let rx=7.4*(f?.95:1), ry=9.8*(f?.97:1), rz=8.8*(f?.96:1);
      if(z<0) rz*=1+.06*(1-Math.abs(y));                                             // rounder at the back
      if(y<-.25){ const q=Math.pow((-y-.25)/.75,1.4); rx*=1-.2*q*(z>-.3?1:.5); rz*=1-.08*q*(z<0?1:0); } // jaw tapers to the chin
      rx*=1+(f?.06:.1)*G(y,-.6,.22)*G(z,.0,.5);                                        // a soft jaw line
      let X=x*rx, Y=y*ry, Z=z*rz;
      Z-=.35*G(fr,1,.35)*G(y,.05,.5);                                                  // a slightly flatter face
      Z+=.4*G(x,0,.17)*G(y,-.12,.2)*fr;                                                // the faintest nose
      Z+=.35*G(y,-.84,.1)*G(x,0,.3)*fr;                                                // chin
      const lo=smo(Math.max(0,Math.min(1,(-y-.15)/.85)));                               // 0 at mid-face, 1 at the bottom
      Z+=1.5*lo*(f?.9:1);                                                               // the jaw sits a little forward of the skull
      Y+=2.6*lo*G(z,-.12,.42)*(f?.95:1);                                                // and the underside behind the jaw lifts toward the ears; the back of the skull stays round
      return [X,Y,Z]; }
  /* A hand: palm and fingers in one piece (open, or curled into a grip) plus a thumb on the inner side. */
  const HAND={open:[[0,1.7,1.9,3.5],[.18,1.8,2.0,4.1],[.5,1.6,1.7,4.0],[.62,1.35,1.45,3.7],[.85,1.15,1.2,3.3],[1,.9,.95,2.8]],
    grip:[[0,1.9,2.0,3.6],[.25,2.3,2.2,4.1],[.55,2.6,2.3,4.0],[.85,2.3,2.0,3.6],[1,1.6,1.5,3.0]]};
  function curlGeo(g,y0,L0,ang){ const P=g.attributes.position, R=(L0-y0)/ang;   // bend the fingers round toward the palm (-Z) with an even curve
    for(let i=0;i<P.count;i++){ const y=P.getY(i); if(y<=y0) continue; const z=P.getZ(i), th=(y-y0)/R, rho=R+z;
      P.setY(i,y0+rho*Math.sin(th)); P.setZ(i,-R+rho*Math.cos(th)); }
    g.computeVertexNormals(); return g; }
  function handGroup(mirror,grip,sc,matl){ const gr=new THREE.Group(); gr.matrixAutoUpdate=false;
    const L0=grip? 6: 8.6, m=new THREE.Mesh(limbGeo(HAND[grip?'grip':'open'],sc,L0,mirror),matl); m.matrixAutoUpdate=true; gr.add(m);
    const th=new THREE.Mesh(limbGeo([[0,1.3,1.3,1.5],[.5,1.15,1.15,1.3],[1,.85,.85,1]],sc,4.2,mirror),matl);
    th.position.set((mirror?1:-1)*2.4*sc, (grip?1.2:1.3)*sc, (grip?1.9:1.3)*sc); th.rotation.set(grip?-1.1:-.5, 0, (mirror?-1:1)*(grip?.18:.28)); gr.add(th);
    gr.userData.open=[m,th];
    if(!grip){ const rm=new THREE.Mesh(curlGeo(limbGeo(HAND.open,sc,L0,mirror),3.6,L0,.5),matl), rt=new THREE.Mesh(limbGeo([[0,1.3,1.3,1.5],[.5,1.15,1.15,1.3],[1,.85,.85,1]],sc,4,mirror),matl);
      rt.position.set((mirror?1:-1)*2.5*sc,1.2*sc,.4*sc); rt.rotation.set(-.12,0,(mirror?-1:1)*.2); gr.add(rm); gr.add(rt); gr.userData.relax=[rm,rt]; rm.visible=rt.visible=false; }
    gr.userData.L0=L0; return gr; }
  /* The torso is one shaped surface rather than a tube: rounded-box cross-sections (wider than deep),
     a chest that tapers to the waist, a pelvis with the glutes built in, and a gentle S-curve in the spine.
     t runs from below the hip joints (-0.18) to the base of the neck (1); angle 0 is straight ahead.
     Texture: across = angle, down = (t+0.3)/1.4, so muscle shapes are drawn in the same t units. */
  const TOR=[ // t, front, back, side, squareness, side across the back
    [-.18,5.6,6.0,12.6,2.0,12.0],[-.12,6.6,7.2,13.4,2.1,12.9],[-.06,7.6,8.2,13.8,2.2,13.3],[-.01,8.7,8.8,13.7,2.25,13.4],[.04,9.0,9.3,13.6,2.45,13.6],[.14,8.9,9.4,13.4,2.4,13.4],
    [.3,8.5,8.8,12.8,2.3,12.8],[.46,9.0,9.0,13.3,2.35,13.3],[.6,9.7,9.6,14.2,2.45,14.2],[.72,10.1,10.0,14.6,2.45,14.6],[.83,10.0,10.0,14.4,2.4,14.4],
    [.9,9.0,9.6,13.8,2.35,13.8],[.94,7.8,8.8,13.2,2.25,13.2],[.97,6.6,7.8,12.2,2.15,12.2],[.99,5.8,6.9,11.2,2.05,11.2],[1.0,5.4,6.6,10.6,2.0,10.6]];
  const SPINE=[[-.18,-.8],[0,-.3],[.28,.7],[.55,.4],[.8,-.3],[1,-.9]]; // centre shift toward the front (lordosis, then the upper back)
  const lerpT=(tab,t,col)=>{ const n=tab.length; if(t<=tab[0][0]) return tab[0][col]; if(t>=tab[n-1][0]) return tab[n-1][col];
    let i=1; while(t>tab[i][0]) i++; const p1=tab[i-1], p2=tab[i], p0=tab[Math.max(0,i-2)], p3=tab[Math.min(n-1,i+1)], h=p2[0]-p1[0], k=(t-p1[0])/h;
    const m1=(p2[col]-p0[col])/(p2[0]-p0[0]||1)*h, m2=(p3[col]-p1[col])/(p3[0]-p1[0]||1)*h, k2=k*k, k3=k2*k;
    return (2*k3-3*k2+1)*p1[col]+(k3-2*k2+k)*m1+(-2*k3+3*k2)*p2[col]+(k3-k2)*m2; };
  const win=(x,c,w)=>{ const d=Math.abs(x-c)/w; return d>=1? 0: .5+.5*Math.cos(Math.PI*d); };
  const angD=(a,b)=>{ let d=((a-b)%360+540)%360-180; return Math.abs(d); };
  /* The body being drawn: fat level, muscle by area, frame and where fat sits (see bodyModel). Neutral values give the
     original mannequin; the torso, neck and limbs below grow or slim from there. TB is set for each figure as it's built
     and posed, so every part of one figure reads the same body. */
  const NEUT={fat:.3,mus:{arms:.5,sh:.5,chest:.5,back:.5,core:.5,glutes:.5,legs:.5,calves:.5},belly:1,hips:1,shF:1,hpF:1};
  let TB=NEUT;
  const bodyOf=bld=> bld&&bld.mus? {fat:bld.fat,mus:bld.mus,belly:bld.belly||1,hips:bld.hips||1,shF:bld.shF||1,hpF:bld.hpF||1}: NEUT;
  function torsoAt(t,th,bw,tw,f,def){ def=def==null?1:def;
    const tb=TB, fl=Math.max(-.32,tb.fat-.3), fp=Math.max(0,fl), mc=tb.mus.chest-.5, mb=tb.mus.back-.5, mg=tb.mus.glutes-.5, mo=tb.mus.core-.5;
    const wf= t<.45? tw/bw: t<.62? tw/bw+(1-tw/bw)*(t-.45)/.17: 1;   // belly and waist follow the build
    const a0=th*Math.PI/180, cb=Math.cos(a0)<0? smo(Math.min(1,-Math.cos(a0)/.55)): 0;
    let fF=lerpT(TOR,t,1), bF=lerpT(TOR,t,2), sF=lerpT(TOR,t,3)+(lerpT(TOR,t,5)-lerpT(TOR,t,3))*cb;
    { const up=smo(Math.max(0,Math.min(1,(t-.48)/.26)))*(t>.93? Math.max(0,1-(t-.93)/.07*.6): 1), lo=1-smo(Math.max(0,Math.min(1,(t+.05)/.35)));
      sF*=1+up*(.075*mb+.03*mc+.9*(tb.shF-1))+lo*1.1*(tb.hpF-1); fF*=1+up*.07*mc; bF*=1+up*.05*mb; }   // a broader, thicker chest and back with muscle; frame at the shoulders and hips
    if(f){ sF*= 1+.1*win(t,-.01,.22)-.08*win(t,.38,.14)-.1*win(t,.86,.12); fF*=1-.05*win(t,.86,.12); }   // wider hips, narrower waist and shoulders
    const fr=fF*bw*wf, bk=bF*bw*(1+wf)/2, sd=sF*bw*wf, n=lerpT(TOR,t,4);
    const a=th*Math.PI/180, c=Math.cos(a), s2=Math.sin(a), e=2/n;
    let x=Math.sign(s2)*Math.pow(Math.abs(s2),e)*sd, z=Math.sign(c)*Math.pow(Math.abs(c),e)*(c>=0? fr: bk);
    let add=0; const d0=angD(th,0), d180=angD(th,180);
    { // body fat: the belly pushes forward, the waist and love handles widen, the lower back and chest soften.
      // where it goes first follows the build (belly, all over, or hips and thighs)
      const fw=d0<100? .5+.5*Math.cos(Math.PI*d0/100): 0, sw=win(d0,92,58), bw2=d180<75? .5+.5*Math.cos(Math.PI*d180/75): 0;
      add+=bw*fl*(3.4*tb.belly*win(t,.31,.35)*fw + 1.7*win(t,.37,.25)*sw*(.6+.4*tb.belly) + .9*win(t,.42,.28)*bw2 + 1.5*tb.hips*win(t,.02,.2)*sw + .9*win(t,.68,.24)*sw + .8*win(t,.74,.22)*bw2);
      if(!f) add+=bw*fp*1.2*win(t,.69,.12)*Math.max(win(th,30,42),win(th,330,42)); }
    if(f){ add+=3.1*bw*(1+.45*fl)*win(t,.72-.02*fp,.11+.035*fp)*Math.max(win(th,28,30+6*fp),win(th,332,30+6*fp));            // breasts
      add+=.5*bw*win(t,.82,.1)*Math.max(win(th,36,40),win(th,324,40)); }
    else { // pecs: a plate that is fullest low and toward the middle, with a crisp lower edge
      const te=.665+.08*smo(Math.max(0,Math.min(1,(d0-14)/56))), pe=(t<te? win(t,te,.065): win(t,te+.05,.16)), pa=Math.max(win(th,30,38),win(th,330,38));
      add+=1.6*bw*(.6+.4*def)*pe*pa*Math.max(.3,1+1.1*mc)*(1-.55*Math.min(1,fp)); }
    add+=.25*bw*win(t,.955,.04)*(d0>8&&d0<70? win(d0,38,32): 0);                           // collarbones
    add-=.55*bw*(t>.1&&t<.92? win(t,.5,.42): 0)*(d180<12? 1-d180/12: 0);                  // spine groove
    { // glutes, mannequin style: two smooth rounded halves that swell gently and tuck into the tops of the legs,
      // with a shallow line down the middle that fades out toward the lower back
      // each half is lowest under its middle and its lower edge rises toward the outer hip and toward the middle line
      const lo= d180<30? -.13+.075*smo((30-d180)/30): -.13+.085*smo(Math.min(1,(d180-30)/45));
      const g= t>=0? win(t,0,.24): smo(Math.max(0,Math.min(1,(t-lo)/(-lo))));
      add+=(f?2.7:2.3)*bw*g*win(d180,28,38)*Math.max(.35,1+.9*mg+.55*fl*tb.hips);
      const dl=smo(Math.max(0,Math.min(1,(-.02-t)/.1))), cw=16+10*dl, dep=.6*bw*(t>.13? 0: t>.03? smo((.13-t)/.1): 1)*(1+.5*dl);
      if(d180<cw) add-=dep*(.5+.5*Math.cos(Math.PI*d180/cw)); }
    add+=.7*bw*win(t,.76,.1)*Math.max(win(d0,148,26),win(d0,212,26))*Math.max(.4,1+.8*mb);                     // shoulder blades
    add+=.9*bw*def*win(t,.66,.14)*Math.max(win(d0,122,22),win(d0,238,22))*(f?.5:1)*Math.max(.2,1+1.5*mb);        // lats
    { const ab=def*(f?.5:1);                                                              // abs: a line down the middle and soft blocks either side
      add-=.45*bw*win(t,.32,.24)*(d0<9? 1-d0/9: 0);
      if(ab>.3){ const rows=Math.cos(Math.PI*2*((t-.14)/.14)); add+=.28*bw*(ab-.3)*Math.max(.3,1+.8*mo)*win(t,.34,.22)*(d0>4&&d0<22? win(d0,13,9): 0)*(.5+.5*rows); } }
    add+=.5*bw*def*win(t,.3,.14)*Math.max(win(d0,62,16),win(d0,298,16))*Math.max(.3,1+.6*mo);                   // obliques at the flank
    const r=Math.hypot(x,z)||1; x*=1+add/r; z*=1+add/r;
    return [x, z+lerpT(SPINE,t,1)*bw]; }
  function torsoGeo(L0,bw,tw,f,def,cut){
    const NS=72, T0=cut!=null? cut: -.18, T1=1, NT=64, rows=[], CAP=6;
    if(cut==null) for(let i=CAP;i>0;i--){ const q=i/CAP, a=q*Math.PI/2; rows.push({t:T0,k:Math.cos(a),y:T0*L0-1.6*Math.sin(a)}); }
    for(let i=0;i<=NT;i++){ const t=T0+(T1-T0)*i/NT; rows.push({t,k:1,y:t*L0}); }
    const tb=TB, mb=tb.mus.back-.5, fl=Math.max(-.3,tb.fat-.3), TC=12, nk=(f?.5:.54)/Math.max(.9,bw*.95)*(1+.08*mb+.06*fl), HT=(f?3.2:3.6)*Math.max(.55,1+.75*mb+.25*fl);
    for(let i=1;i<=TC;i++){ const q=i/TC, sl=Math.pow(q,.9);                          // trapezius: a slope from the shoulder that keeps narrowing as it rises, so it flows into the neck
      rows.push({t:T1,tu:T1+.1*q,kx:1-(1-nk)*sl,kz:1-.05*Math.pow(q,1.2),kzb:1-.2*Math.pow(q,1.1),y:T1*L0,h:HT*Math.pow(q,1.15)}); }
    const NN=14, NH=13.5, LEAN=1.9*bw, top=rows[rows.length-1];                                    // the neck: rises from the top of the trapezius, leans a little forward, ends inside the head
    for(let i=1;i<=NN;i++) rows.push({neck:i/NN});
    const pos=[], uv=[], idx=[], C=NS+1;
    const capAt=(r,th)=>{ const [x,z]=torsoAt(r.t,th,bw,tw,f,def), cz=lerpT(SPINE,r.t,1)*bw;
      const d0=angD(th,0), kx=r.kx!=null? r.kx: r.k, kz=r.kz!=null? r.kz+(r.kzb-r.kz)*smo(Math.min(1,Math.max(0,(d0-70)/80))): r.k, hy= r.h? r.h*(.3+.7*smo(Math.min(1,Math.max(0,(d0-25)/75)))): 0;
      return [x*kx, r.y+hy, cz+(z-cz)*kz]; };
    // starts no wider than the top of the trapezius it grows from (wider would make a roll at the base), then tapers
    const nk2=1+.09*mb+.2*Math.max(0,fl), NP=[[0,4.5,5.0,5.0],[.4,4.35,4.85,4.85],[.7,4.2,4.75,4.7],[1,4.0,4.6,4.5]].map(([q,a,b,c])=>[q,a*(f?.88:1)*nk2,b*(f?.9:1)*nk2,c*(f?.9:1)*nk2]);
    for(const r of rows){ for(let j=0;j<=NS;j++){ const th=j/NS*360;
      if(r.neck==null){ pos.push(...capAt(r,th)); uv.push(j/NS,((r.tu!=null?r.tu:r.t)+.3)/1.4); continue; }
      const q=r.neck, c0=capAt(top,th), a=th*Math.PI/180, [nf,nb,ns]=profAt(NP,q), czT=lerpT(SPINE,1,1)*bw, cz=czT+(1.1-czT)*smo(q)+LEAN*q;
      const ex=Math.sin(a)*ns, ez=cz+Math.cos(a)*(Math.cos(a)>=0? nf: nb), qq=Math.min(1,q/.32), b=1-(1-qq)*(1-qq);
      pos.push(c0[0]+(ex-c0[0])*b, c0[1]+(T1*L0+NH-c0[1])*q, c0[2]+(ez-c0[2])*b); uv.push(j/NS,(1.1+.3)/1.4); } }
    for(let i=0;i<rows.length-1;i++) for(let j=0;j<NS;j++){ const a=i*C+j, b=a+1, c=a+C, d=c+1; idx.push(a,b,c, b,d,c); }
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2)); g.setIndex(idx); g.computeVertexNormals(); return weldNormals(g,NS); }
  // (the seam column shares positions, so normals there are averaged by hand)
  function weldNormals(g,NS){ const n=g.attributes.normal, C=NS+1, rows=n.count/C;
    for(let i=0;i<rows;i++){ const a=i*C, b=i*C+NS; const x=n.getX(a)+n.getX(b), y=n.getY(a)+n.getY(b), z=n.getZ(a)+n.getZ(b), l=Math.hypot(x,y,z)||1; n.setXYZ(a,x/l,y/l,z/l); n.setXYZ(b,x/l,y/l,z/l); } n.needsUpdate=true; return g; }

  /* Joints bend smoothly: near a joint, a part's surface turns partway toward the next part, about the joint centre,
     like skin wrapping round an elbow or knee, instead of two straight tubes crossing each other. */
  function prepBend(p,ends){ for(const end of ends.split(',')) prepEnd(p,end); }
  function prepEnd(p,end,cut){ const g=p.o.geometry, P=g.attributes.position, N=g.attributes.normal, L0=p.L0, ids=[];
    for(let i=0;i<P.count;i++){ const y=P.getY(i); if(end==='tail'? y>(cut!=null? cut: L0*.55): y<L0*.45) ids.push(i); }
    const bp=new Float32Array(ids.length*3), bn=new Float32Array(ids.length*3);
    ids.forEach((i,k)=>{ bp[k*3]=P.getX(i); bp[k*3+1]=P.getY(i); bp[k*3+2]=P.getZ(i); bn[k*3]=N.getX(i); bn[k*3+1]=N.getY(i); bn[k*3+2]=N.getZ(i); });
    (p.bz=p.bz||{})[end]={end,ids,bp,bn}; }
  // J: the joint (skeleton coords); tgt: the neighbour's direction, top to bottom; wJ: how far the surface has turned at the joint itself
  function bendAt(p,J,tgt,Lb,wJ,Lc,end,off){ off=off||0; const z=p.bz&&(end? p.bz[end]: Object.values(p.bz)[0]); if(!z) return; const e=p.o.matrix.elements, P=p.o.geometry.attributes.position, N=p.o.geometry.attributes.normal;
    const X=[e[0],e[1],e[2]], Yk=[e[4],e[5],e[6]], k=Math.hypot(...Yk)||1, Y=[Yk[0]/k,Yk[1]/k,Yk[2]/k], Z=[e[8],e[9],e[10]];
    const Jw=V(J), d=[Jw.x-e[12],Jw.y-e[13],Jw.z-e[14]], jy=dot3(d,Y)/k, Tw=V(tgt);
    let tl=[Tw.x*X[0]+Tw.y*X[1]+Tw.z*X[2], (Tw.x*Y[0]+Tw.y*Y[1]+Tw.z*Y[2])/k, Tw.x*Z[0]+Tw.y*Z[1]+Tw.z*Z[2]]; tl=nrm3(tl);
    let ax=[tl[2],0,-tl[0]]; const sl=len3(ax), th=Math.acos(Math.max(-1,Math.min(1,tl[1]))); Lc=Lc||3;
    const tail=z.end==='tail', bp=z.bp, bn=z.bn;
    if(sl<1e-4||th<.003){ z.ids.forEach((i,q)=>{ P.setXYZ(i,bp[q*3],bp[q*3+1],bp[q*3+2]); N.setXYZ(i,bn[q*3],bn[q*3+1],bn[q*3+2]); }); }
    else { ax=[ax[0]/sl,0,ax[2]/sl];
      z.ids.forEach((i,q)=>{ const x=bp[q*3], y=bp[q*3+1], zz=bp[q*3+2], sd= tail? y-jy: jy-y;
        const w= sd>=0? wJ+(1-wJ)*smo(Math.min(1,Math.max(0,sd-off)/Lc)): wJ*smo(Math.max(0,1+sd/Lb));
        if(w<=1e-4){ P.setXYZ(i,x,y,zz); N.setXYZ(i,bn[q*3],bn[q*3+1],bn[q*3+2]); return; }
        const a=w*th, c=Math.cos(a), sn=Math.sin(a), r=rotV([x,y-jy,zz],ax,c,sn), n=rotV([bn[q*3],bn[q*3+1],bn[q*3+2]],ax,c,sn);
        P.setXYZ(i,r[0],r[1]+jy,r[2]); N.setXYZ(i,n[0],n[1],n[2]); }); }
    P.needsUpdate=true; N.needsUpdate=true; }
  const smo=x=>x*x*(3-2*x);
  /* Shrugging: the shoulder girdle rides up and down on the ribcage. The tops of the shoulders and the trapezius lift
     with the arms, the middle of the chest, the spine and the neck stay put, and the sides of the chest follow part way,
     so the arms never slide up past a body that stays still. */
  function prepShrug(p){ const P=p.o.geometry.attributes.position, L0=p.L0, ids=[], tail=new Set(p.bz&&p.bz.tail? p.bz.tail.ids: []);
    for(let i=0;i<P.count;i++) if(P.getY(i)>L0*.5) ids.push(i);
    p.sz={ids, rest:Float32Array.from(ids.flatMap(i=>[P.getX(i),P.getY(i),P.getZ(i)])), tail:ids.map(i=>tail.has(i)), on:false}; }
  function shrug(p,e,bw){ const z=p.sz; if(!z||(!e&&!z.on)) return; z.on=!!e; const P=p.o.geometry.attributes.position, L0=p.L0;
    z.ids.forEach((i,k)=>{ const x= z.tail[k]? P.getX(i): z.rest[k*3], y= z.tail[k]? P.getY(i): z.rest[k*3+1], zz= z.tail[k]? P.getZ(i): z.rest[k*3+2];
      const wy=smo(Math.min(1,Math.max(0,(y-L0*.58)/(L0*.36)))), wx=smo(Math.min(1,Math.max(0,(Math.abs(x)-3.6*bw)/(8.5*bw))));
      P.setXYZ(i,x,y+e*wy*wx,zz); });
    P.needsUpdate=true; }
  const rotV=(v,a,c,s)=>{ const d=v[0]*a[0]+v[1]*a[1]+v[2]*a[2], cr=[a[1]*v[2]-a[2]*v[1], a[2]*v[0]-a[0]*v[2], a[0]*v[1]-a[1]*v[0]];
    return [v[0]*c+cr[0]*s+a[0]*d*(1-c), v[1]*c+cr[1]*s+a[1]*d*(1-c), v[2]*c+cr[2]*s+a[2]*d*(1-c)]; };

  /* An arm or a leg as one moulded piece, like a mannequin's: the upper and lower part share one surface that bends
     round the elbow or knee in a smooth arc, and a leg's top turns up into the pelvis at the hip.
     Built straight (local X across, Y along the limb, Z front), then every ring is placed along the bent centre line. */
  function chainGeo(A,B,sc,mirror,def,capA,capB,angs){
    const NS=angs? angs.length-1: 32, ang=j=> angs? angs[j]: j/NS*360, k0=def==null?1:def, J=A.L0, Lt=A.L0+B.L0, pr=(q,t)=>profAt(q.prof,Math.min(1,Math.max(0,t))).map(x=>x*sc);
    const radAt=sp=>{ const ra=pr(A,sp/A.L0), rb=pr(B,(sp-J)/B.L0), w=smo(Math.max(0,Math.min(1,(sp-J+3)/6))); return [0,1,2].map(i=>ra[i]+(rb[i]-ra[i])*w); };
    const e0=radAt(0), e1=radAt(Lt), c0=.95*(e0[0]+e0[1]+e0[2])/3*capA, c1=.95*(e1[0]+e1[1]+e1[2])/3*capB, NC=8, NT=Math.round(Lt/1.5), rings=[];
    if(capA>0) for(let i=0;i<NC;i++){ const a=i/NC*Math.PI/2; rings.push([-c0*Math.cos(a),Math.sin(a),0]); }
    for(let i=0;i<=NT;i++) rings.push([Lt*i/NT,1,Lt*i/NT]);
    for(let i=NC-1;i>=0;i--){ const a=i/NC*Math.PI/2; rings.push([Lt+c1*Math.cos(a),Math.sin(a),Lt]); }
    const vA=J/Lt, pos=[], uv=[], idx=[], C=NS+1;
    for(const [y,k,sp] of rings){ const r=radAt(sp), inA=sp<J, q=inA? A: B, t=inA? sp/A.L0: (sp-J)/B.L0;
      for(let j=0;j<=NS;j++){ const th=ang(j), a=th*Math.PI/180, c=Math.cos(a), s2=Math.sin(a), rf=c>=0? r[0]: r[1];
        const e=Math.hypot(s2*r[2],c*rf)||1, add= q.bl? bump1(q.bl,t,th>180?th-360:th,k0)*sc*(k<1?k:1): 0, g=(e+add)/e;
        pos.push((mirror?-1:1)*s2*r[2]*k*g, y, c*rf*k*g); uv.push(th/360, inA? t*vA: vA+t*(1-vA)); } }
    for(let i=0;i<rings.length-1;i++) for(let j=0;j<NS;j++){ const a=i*C+j, b=a+1, c=a+C, d=c+1; if(mirror) idx.push(a,c,b, b,c,d); else idx.push(a,b,c, b,d,c); }
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2)); g.setIndex(idx);
    g.computeVertexNormals(); weldNormals(g,NS);
    return {g, J, Lt, vA, rest:Float32Array.from(pos), rn:Float32Array.from(g.attributes.normal.array), ys:rings.map(r=>r[0]), C, NS, angs:Array.from({length:NS+1},(_,j)=>ang(j))}; }
  // place a chain: Pa top joint, Pj middle joint (elbow, knee), Pb end; fA,fB which way the front of each part faces;
  // rj how round the bend is; top (legs): {dir, f, r} turns the start up into the body along dir
  function poseChain(p,Pa,Pj,Pb,fA,fB,rj,top){ const z=p.cz, len1=len3(sub3(Pj,Pa))||1, len2=len3(sub3(Pb,Pj))||1, u1=nrm3(sub3(Pj,Pa)), u2=nrm3(sub3(Pb,Pj));
    const orth=(f,u)=>{ let v=sub3(f,mul3(u,dot3(f,u))); if(len3(v)<1e-3){ v= Math.abs(u[1])<.9? [0,-1,0]: [1,0,0]; v=sub3(v,mul3(u,dot3(v,u))); } return nrm3(v); };
    const Z1=orth(fA,u1), Z2=orth(fB,u2), k1=len1/z.J, k2=len2/(z.Lt-z.J), r=Math.min(rj,len1*.35,len2*.35), P1=sub3(Pj,mul3(u1,r)), Q2=add3(Pj,mul3(u2,r));
    const bez=(a,b,c,q)=>add3(add3(mul3(a,(1-q)*(1-q)),mul3(b,2*(1-q)*q)),mul3(c,q*q));
    let rh=0, H0, H1, Zt, tin; if(top){ rh=Math.min(top.r,len1*.3); tin=mul3(top.dir,-1); H0=add3(Pa,mul3(top.dir,rh)); H1=add3(Pa,mul3(u1,rh)); Zt=orth(top.f,tin); }
    const P=p.o.geometry.attributes.position, N=p.o.geometry.attributes.normal, rest=z.rest, rn=z.rn, C=z.C;
    for(let i=0;i<z.ys.length;i++){ const sp=z.ys[i], w= sp<=z.J? sp*k1: len1+(sp-z.J)*k2; let c,T,Zf;
      if(top&&w< -rh){ c=add3(H0,mul3(top.dir,-rh-w)); T=tin; Zf=Zt; }
      else if(top&&w<rh){ const q=(w+rh)/(2*rh); c=bez(H0,Pa,H1,q); T=nrm3(add3(mul3(tin,1-q),mul3(u1,q))); Zf=orth(add3(mul3(Zt,1-q),mul3(Z1,q)),T); }
      else if(w<len1-r){ c=add3(Pa,mul3(u1,w)); T=u1; Zf=Z1; }
      else if(w<=len1+r){ const q=(w-(len1-r))/(2*r); c=bez(P1,Pj,Q2,q); T=nrm3(add3(mul3(u1,1-q),mul3(u2,q))); Zf=orth(add3(mul3(Z1,1-q),mul3(Z2,q)),T); }
      else { c=add3(Pj,mul3(u2,w-len1)); T=u2; Zf=Z2; }
      const X=cross3(T,Zf), cw=V(c), Xw=V(X), Tw=V(T), Zw=V(Zf);
      for(let j=0;j<C;j++){ const v=i*C+j, o=v*3, x=rest[o], y0=rest[o+2], nx=rn[o], ny=rn[o+1], nz=rn[o+2];
        P.setXYZ(v, cw.x+Xw.x*x+Zw.x*y0, cw.y+Xw.y*x+Zw.y*y0, cw.z+Xw.z*x+Zw.z*y0);
        N.setXYZ(v, Xw.x*nx+Tw.x*ny+Zw.x*nz, Xw.y*nx+Tw.y*ny+Zw.y*nz, Xw.z*nx+Tw.z*ny+Zw.z*nz); } }
    if(top&&top.join) joinPelvis(p,top.join,k1,Pa);
    P.needsUpdate=true; N.needsUpdate=true; p.o.visible=true; }
  /* Where a leg meets the body. The torso stops at the hips with an open edge; each leg's top ring is that edge itself:
     the front, outer side and back of the leg start on the torso's edge, and the inner side starts on a seam that runs
     under the body from the back to the front. Going down, the leg grows out of the shape the body would have had
     (hips and seat carried on below the edge) into the leg itself, so hip, seat, groin and thigh are one surface. */
  function joinPelvis(p,tor,k1,hipJ){ const z=p.cz, P=p.o.geometry.attributes.position, C=z.C, e=tor.pm||tor.o.matrix.elements, tz=tor.tz, L0=tor.L0, tc=tz.cut, bw=tz.bw;
    const X=[e[0],e[1],e[2]], Yk=[e[4],e[5],e[6]], Zt=[e[8],e[9],e[10]], o=[e[12],e[13],e[14]];
    const W=(lx,ly,lz)=>[o[0]+X[0]*lx+Yk[0]*ly+Zt[0]*lz, o[1]+X[1]*lx+Yk[1]*ly+Zt[1]*lz, o[2]+X[2]*lx+Yk[2]*ly+Zt[2]*lz];
    const hv=V(hipJ), side= dot3([hv.x-o[0],hv.y-o[1],hv.z-o[2]],X)>=0? 1: -1;
    const tA=(t,th)=>torsoAt(t,th,bw,tz.tw,tz.f,tz.def), zf=tA(tc,0)[1], zb=tA(tc,180)[1], yc=tc*L0, s1=10*bw;
    for(let i=0;i<z.ys.length;i++){ const sp=z.ys[i]*k1; if(sp>=s1) break; const w=smo(Math.max(0,sp)/s1), dt=Math.max(0,sp)/L0;
      for(let j=0;j<C;j++){ const v=i*C+j; let T;
        let ww=w;
        if(j<=36){ const tt=side>0? j*5: (360-j*5)%360, q=tA(tc-dt,tt); T=W(q[0],(tc-dt)*L0,q[1]); }
        else { const u=(j-36)/24; T=W(0, yc, zb+(zf-zb)*u); ww=smo(Math.min(1,Math.max(0,sp)/((.6+.7*Math.max(0,1-u*2.2))*s1))); }   // the back of the seat stays joined a little longer, so the two sides meet in a soft fold, not a crack
        P.setXYZ(v, T[0]+(P.getX(v)-T[0])*ww, T[1]+(P.getY(v)-T[1])*ww, T[2]+(P.getZ(v)-T[2])*ww); } }
    // When the hips bend, the backs of the two thighs swing apart under the seat and leave a deep V between them.
    // The inner backs of the thighs near the top are drawn in toward the middle, so the V stays a soft, shallow line.
    if(p.fA){ const Xu=nrm3(X), bk=[-p.fA[0],p.fA[1],p.fA[2]], hv3=[hv.x,hv.y,hv.z], s2=2.6*s1;   // bk: the back of the thigh, in the renderer's axes
      for(let i=1;i<z.ys.length;i++){ const sp=z.ys[i]*k1; if(sp>=s2) break;
        const wr=smo(Math.min(1,sp/(.5*s1)))*(sp<1.2*s1? 1: 1-smo((sp-1.2*s1)/(s2-1.2*s1)));
        for(let j=0;j<C;j++){ const v=i*C+j, d=[P.getX(v)-o[0],P.getY(v)-o[1],P.getZ(v)-o[2]], lx=dot3(d,Xu);
          if(lx*side>3*bw||lx*side<=0) continue; const pz=dot3([P.getX(v)-hv3[0],P.getY(v)-hv3[1],P.getZ(v)-hv3[2]],bk); if(pz<=0) continue;
          const w=.7*wr*smo(Math.min(1,pz/(5*bw)))*smo(Math.min(1,(3*bw-lx*side)/(2*bw))), dx=-lx*w;
          P.setXYZ(v,P.getX(v)+Xu[0]*dx,P.getY(v)+Xu[1]*dx,P.getZ(v)+Xu[2]*dx); } } }
    // Each leg's top ring has a corner at the back of the seat, where the edge of the body turns in toward the middle.
    // Left alone that corner runs down the back of the thigh as a hard crease once the hips bend, so the rows near
    // the top are smoothed around it a few times, rounding the corner into the curve of the seat.
    { const R=[], s2=2.4*s1; for(let i=1;i<z.ys.length;i++){ const sp=z.ys[i]*k1; if(sp>=s2) break; R.push([i,Math.min(1,sp/(.4*s1))*(sp<1.2*s1? 1: 1-smo((sp-1.2*s1)/(s2-1.2*s1)))]); }
      for(let it=0;it<4;it++) for(const [i,wr] of R){ const row=[]; for(let j=30;j<=44;j++){ const v=i*C+j; row.push([P.getX(v),P.getY(v),P.getZ(v)]); }
        for(let j=31;j<=43;j++){ const k=j-30, a=row[k-1], b=row[k], c=row[k+1], w=.5*wr*win(j,36,7), v=i*C+j;
          P.setXYZ(v,b[0]+((a[0]+c[0])/2-b[0])*w,b[1]+((a[1]+c[1])/2-b[1])*w,b[2]+((a[2]+c[2])/2-b[2])*w); } } }
    p.o.geometry.computeVertexNormals(); weldNormals(p.o.geometry,z.NS);
    const N=p.o.geometry.attributes.normal, TN=tor.o.geometry.attributes.normal, tn0=tor.bn0, Yu=nrm3(Yk), Xu=nrm3(X), Zu=nrm3(Zt);
    if(!tor.bnAcc){ tor.bnAcc=new Float32Array(73*3);
      for(let k=0;k<73;k++){ const nx=tn0[k*3], ny=tn0[k*3+1], nz=tn0[k*3+2]; tor.bnAcc.set([Xu[0]*nx+Yu[0]*ny+Zu[0]*nz, Xu[1]*nx+Yu[1]*ny+Zu[1]*nz, Xu[2]*nx+Yu[2]*ny+Zu[2]*nz],k*3); } }
    const acc=tor.bnAcc;
    for(let j=0;j<=36;j++){ const k= side>0? j: 72-j; acc[k*3]+=N.getX(j); acc[k*3+1]+=N.getY(j); acc[k*3+2]+=N.getZ(j); if(k===0||k===72){ const k2=72-k; acc[k2*3]+=N.getX(j); acc[k2*3+1]+=N.getY(j); acc[k2*3+2]+=N.getZ(j); } }
    p.joinSide=side; }
  // after both legs are placed: write the shared normals to the torso edge and to both legs' top rings
  function joinNormals(tor,legs){ const acc=tor.bnAcc; if(!acc) return; const e=tor.o.matrix.elements, Xu=nrm3([e[0],e[1],e[2]]), Yu=nrm3([e[4],e[5],e[6]]), Zu=nrm3([e[8],e[9],e[10]]), TN=tor.o.geometry.attributes.normal;
    for(let k=0;k<73;k++){ const n=nrm3([acc[k*3],acc[k*3+1],acc[k*3+2]]); acc.set(n,k*3); TN.setXYZ(k,dot3(n,Xu),dot3(n,Yu),dot3(n,Zu)); }
    TN.needsUpdate=true;
    for(const p of legs){ if(!p||p.joinSide==null) continue; const N=p.o.geometry.attributes.normal, C=p.cz.C;
      for(let j=0;j<=36;j++){ const k= p.joinSide>0? j: 72-j; N.setXYZ(j,acc[k*3],acc[k*3+1],acc[k*3+2]); }
      N.setXYZ(C-1,N.getX(0),N.getY(0),N.getZ(0)); N.needsUpdate=true; }
    // where the two legs' inner surfaces meet under the seat, they share one smooth normal so the join doesn't show as a line
    const [A,B]=legs; if(A&&B&&A.cz&&B.cz){ const PA=A.o.geometry.attributes.position, PB=B.o.geometry.attributes.position, NA=A.o.geometry.attributes.normal, NB=B.o.geometry.attributes.normal, C=A.cz.C, R=Math.min(14,A.cz.ys.length);
      for(let i=0;i<R;i++) for(let j=36;j<=60;j++){ const v=i*C+j, d=Math.hypot(PA.getX(v)-PB.getX(v),PA.getY(v)-PB.getY(v),PA.getZ(v)-PB.getZ(v)); if(d>3) continue;
        const w=.5*(1-d/3), na=[NA.getX(v),NA.getY(v),NA.getZ(v)], nb=[NB.getX(v),NB.getY(v),NB.getZ(v)], m=nrm3(add3(na,nb));
        const a2=nrm3(add3(mul3(na,1-w),mul3(m,w))), b2=nrm3(add3(mul3(nb,1-w),mul3(m,w))); NA.setXYZ(v,...a2); NB.setXYZ(v,...b2); }
      NA.needsUpdate=true; NB.needsUpdate=true; }
    tor.bnAcc=null; }

  /* the parts of one exercise, built once and re-posed every frame */
  const RIGS=new Map();
  // the torso's half-width (side) and depth (front, back) along its length, for a body: arms are kept outside it
  const TD=new Map();
  GL.torsoDims=bld=>{ const k=(bld.key||'')+'|'+bld.bw.toFixed(3)+'|'+(bld.f?1:0); if(TD.has(k)) return TD.get(k);
    const fem=bld.f?1:0, bw=bld.bw*(fem?.93:1), tw=bld.waist*(fem?.93:1), keep=TB; TB=bodyOf(bld);
    const mAvg=Object.values(TB.mus).reduce((a,x)=>a+x,0)/8, def= bld.mus? Math.max(.1,Math.min(.95,(.78-1.05*(TB.fat-.3))*Math.max(.55,Math.min(1.2,.75+.5*(mAvg-.5)))))*(fem?.75:1): .75;
    const rows=[]; for(let i=0;i<=20;i++){ const t=i/20, sd=Math.max(Math.abs(torsoAt(t,90,bw,tw,fem,def)[0]),Math.abs(torsoAt(t,110,bw,tw,fem,def)[0]),Math.abs(torsoAt(t,70,bw,tw,fem,def)[0]));
      rows.push([t,sd,torsoAt(t,0,bw,tw,fem,def)[1],torsoAt(t,180,bw,tw,fem,def)[1]]); }
    TB=keep; if(TD.size>40) TD.clear(); TD.set(k,rows); return rows; };
  function rigFor(an,m,bld,key){
    const k=key+'|'+bld.bw.toFixed(3)+'|'+bld.waist.toFixed(3)+'|'+(bld.f?1:0)+'|'+(bld.key||'');
    if(RIGS.has(k)){ const r=RIGS.get(k); RIGS.delete(k); RIGS.set(k,r); return r; }
    // keep memory small on phones: forget the least recently shown figures
    while(RIGS.size>=10){ const [ok,old]=RIGS.entries().next().value; RIGS.delete(ok); disposeRig(old); }
    const fem=bld.f?1:0, bw=bld.bw*(fem?.93:1), tw=bld.waist*(fem?.93:1), nf=an.nf||'', scene=new THREE.Scene(), parts=[];
    TB=bodyOf(bld); const tb=TB, fl=Math.max(-.3,tb.fat-.3), mu=tb.mus, mAvg=Object.values(mu).reduce((a,x)=>a+x,0)/8;
    // how much muscle shape shows: less with more body fat, more with more muscle
    const def= bld.mus? Math.max(.1,Math.min(.95,(.78-1.05*(tb.fat-.3))*Math.max(.55,Math.min(1.2,.75+.5*(mAvg-.5)))))*(fem?.75:1): Math.max(.3,Math.min(.85,.78*(1-(tw/bw-1)*3.5)))*(fem?.75:1);
    // limb cross-sections grow with each area's muscle (in the muscle bellies) and with fat (as an even layer, heavier
    // where fat collects: the back of the upper arm, the upper and inner thigh). P: [t, front, back, side]
    // the profile is resampled finely first, so the changes curve smoothly along the limb instead of making rings
    const shape=(P,fn)=>{ if(!bld.mus) return P; const out=[]; for(let i=0;i<=24;i++){ const q=i/24, [a,b2,c]=profAt(P,q), [mf,mb2,ms,af,ab,as]=fn(q); out.push([q,a*mf+af,b2*mb2+ab,c*ms+as]); } return out; };
    const ma=mu.arms-.5, msh=mu.sh-.5, ml=mu.legs-.5, mgl=mu.glutes-.5, mcf=mu.calves-.5;
    // arms and legs: their size comes from muscle and fat directly (below), not from overall body width
    const bwA= bld.mus? 1.08*(fem?.93:1)*(.7+.3*tb.shF): bw, bwL= bld.mus? 1.08*(fem?.93:1)*(.7+.3*tb.hpF): bw;
    const UARM=shape([[0,5.1,5.4,5.7],[.1,5.5,5.8,6.2],[.22,5.3,5.6,5.8],[.34,5.0,5.3,5.1],[.42,4.9,5.2,4.8],[.6,5.0,5.0,4.6],[.8,4.3,4.4,4.4],[1,3.9,4.1,4.3]],q=>{ const d=win(q,.06,.4), bi=win(q,.55,.5), tr=win(q,.42,.6), fw=win(q,.45,.62);
        return [1+.16*msh*d+.3*ma*bi, 1+.16*msh*d+.3*ma*tr, 1+.24*msh*d+.16*ma*bi, 1.1*fl*fw, 2.3*fl*fw, 1.5*fl*fw]; });
    const FARM=shape([[0,3.9,4.1,4.3],[.08,3.9,4.1,4.4],[.2,4.1,4.0,4.5],[.5,3.4,3.4,3.6],[.8,2.6,2.7,3.0],[1,2.2,2.3,2.8]],q=>{ const w=win(q,.22,.36), fw=win(q,.25,.5);
        return [1+.22*ma*w, 1+.2*ma*w, 1+.22*ma*w, .7*fl*fw, .85*fl*fw, .8*fl*fw]; });
    const THIGH=shape([[0,7.2,7.6,6.8],[.1,7.8,7.8,7.0],[.2,8.2,7.6,7.3],[.4,7.9,7.3,6.9],[.7,6.6,6.0,5.9],[.9,5.4,5.1,5.2],[1,5.0,4.9,5.1]],q=>{ const w=win(q,.38,.62), g=Math.max(0,1-q/.3), fw=win(q,.15,.75)*(.75+.35*tb.hips);
        return [1+.28*ml*w, 1+.24*ml*w+.16*mgl*g, 1+.2*ml*w, 2.0*fl*fw, 2.3*fl*fw, 2.5*fl*fw]; });
    const SHIN=shape([[0,5.0,4.9,5.1],[.06,4.9,4.95,5.05],[.14,4.6,5.9,5.2],[.28,4.3,6.6,5.6],[.5,3.9,5.4,4.8],[.75,3.2,3.8,3.6],[1,3.0,3.3,3.2]],q=>{ const w=win(q,.3,.28), fw=win(q,.35,.5);
        return [1, 1+.42*mcf*w, 1+.24*mcf*w, .5*fl*fw, 1.0*fl*fw, .8*fl*fw]; });
    const defA=def*Math.max(.4,Math.min(1.3,1+.5*ma)), defL=def*Math.max(.4,Math.min(1.25,1+.4*ml));
    const tp=PROF3.torso.map(([q,a,b,c])=>[q, a*(q<.6? tw/bw:1), b, c*(q<.6? tw/bw: 1)]);
    const mesh=(g,mat)=>{ const o=new THREE.Mesh(g,mat||MAT.skin); o.matrixAutoUpdate=false; scene.add(o); return o; };
    const limb=(id,key,L0,s,opt)=>{ opt=opt||{};
      const gg=limbGeo(opt.prof||PROF3[key],opt.sc||bw,L0,s>0,opt.bl===undefined?BUMPS[key]:opt.bl,def,opt.cap);
      if(opt.lean){ const P=gg.attributes.position; for(let i=0;i<P.count;i++){ const q=Math.max(0,Math.min(1,P.getY(i)/L0)); P.setZ(i,P.getZ(i)+opt.lean*q*q); } gg.computeVertexNormals(); }
      const p={id,kind:'limb',o:mesh(weldNormals(gg,32),matFor(musTex(key,m,opt.mute))),L0,s};
      if(opt.bend) prepBend(p,opt.bend); parts.push(p); };
    // hands: curled around whatever they hold, open otherwise
    const chain=(id,s,mute,capA,capB,A,B,angs)=>{ const z=chainGeo({prof:A.prof,L0:A.L0,bl:BUMPS[A.key]},{prof:B.prof,L0:B.L0,bl:BUMPS[B.key]},A.key==='uarm'?bwA:bwL,s>0,A.key==='uarm'?defA:defL,capA,capB,angs);
      const o=new THREE.Mesh(z.g,matFor(chainTex(A.key,B.key,m,mute,z.vA))); o.matrixAutoUpdate=false; o.frustumCulled=false; scene.add(o); parts.push({id,kind:'chain',o,cz:z,s}); };
    const rf=x=>x&&typeof x==='object'&&!Array.isArray(x)? x.r: x;   // a line end given as an offset from a hand still means the hand holds it
    const holds= (an.db&&an.db!=='none'&&an.db!=='hip'&&an.db!=='knee'&&an.db!=='barback'&&an.db!=='roller')||(an.props||[]).some(p=>p.b==='pbar')||(an.lines||[]).some(l=>(l.path||[l.a,l.b]).some(x=>/^[HR]/.test(rf(x))));
    const ball=(id,r,w,ell)=>{ const gg=new THREE.SphereGeometry(r,28,18); if(ell) gg.scale(...ell); parts.push({id,kind:'ball',o:mesh(gg,matFor(w>0? gluteTex(w): null))}); };
    // the torso stops just above the hip joints. Each leg's top ring follows half of that edge (front middle, round the outer hip,
    // to the back middle) and then a seam back to the front along the middle, so its angles are those of the edge seen from the hip joint
    const CUT=.01, HWb=7.6*bw*(fem?1.07:1)*(tb.hpF||1), LEGANG=[]; { let prev=-1e9;
      for(let k=0;k<=36;k++){ const [x,z]=torsoAt(CUT,k*5,bw,tw,fem,def); let a=Math.atan2(x-HWb,z)*180/Math.PI; while(a<prev) a+=360; LEGANG.push(a); prev=a; }
      const a0=LEGANG[0], a1=LEGANG[36]; for(let m=1;m<=24;m++) LEGANG.push(a1+(a0+360-a1)*m/24); }
    { const tp={id:'torso',kind:'limb',o:mesh(torsoGeo(L.T,bw,tw,fem,def,CUT),matFor(musTex('torso',m))),L0:L.T,s:-1}; prepEnd(tp,'tail',L.T*.98); prepShrug(tp); tp.tz={bw,tw,f:fem,def,cut:CUT,tb}; tp.bn0=Float32Array.from(tp.o.geometry.attributes.normal.array.slice(0,73*3)); parts.push(tp); }
    for(const s of [-1,1]){

      const muteA= s>0&&/arm|both/.test(nf), muteL= s>0&&/leg|both/.test(nf);
      chain('arm'+s,s,muteA,.9,1,{key:'uarm',L0:L.UA,prof:UARM},{key:'farm',L0:L.FA,prof:FARM});
      { const hg=handGroup(s>0,holds,bw,MAT.skin); scene.add(hg); parts.push({id:'hand'+s,kind:'hand',o:hg,L0:hg.userData.L0,s}); }
      chain('leg'+s,s,muteL,0,1,{key:'thigh',L0:L.TH,prof:THIGH},{key:'shin',L0:L.SH,prof:SHIN},LEGANG); limb('foot'+s,'foot',13.5,s,{sc:1,cap:[1.15,1],prof:[[0,3.3,3.1,3.0],[.2,4.6,3.2,3.4],[.42,4.1,3.2,3.7],[.72,2.9,3.0,4.0],[1,2.3,2.6,4.0]],bl:[[.24,90,.1,30,.45],[.24,-90,.1,30,.55],[.55,180,.35,60,-.5]]}); limb('toes'+s,'toes',5.5,s,{sc:1,cap:[1,.55],prof:[[0,2.1,2.3,3.9],[.5,1.6,1.9,3.9],[1,1.2,1.5,3.6]],bl:[[.75,-62,.3,16,.45],[.8,-28,.25,12,.25],[.8,0,.25,12,.22],[.8,26,.25,12,.2],[.78,52,.22,12,.16]]});
      ball('wri'+s,2.2*bw); ball('ank'+s,2.6*bw);
    }
    parts.push({id:'head',kind:'ball',o:mesh(headGeo(fem),MAT.skin)});
    // what the hands hold: dumbbells, a barbell or handle, or a kettlebell
    const size=DBSIZE[an.wt||'25']||7.6, dbs=[];
    const dbGroup=(sz,half,pw)=>{ const g=new THREE.Group(); g.matrixAutoUpdate=false;
      const hd=new THREE.Mesh(new THREE.CylinderGeometry(sz?1.25:1.1,sz?1.25:1.1,sz? 2*half-pw: 2*half,12),MAT.bar); g.add(hd);
      if(sz) for(const sg of [-1,1]){ const pl=new THREE.Mesh(new THREE.CylinderGeometry(sz,sz,pw,28),MAT.iron); pl.position.y=sg*(half-pw/2); g.add(pl);
        const hub=new THREE.Mesh(new THREE.CylinderGeometry(sz*.42,sz*.42,pw+.6,16),MAT.bar); hub.position.y=sg*(half-pw/2); g.add(hub); }
      scene.add(g); return g; };
    const kbGroup=r=>{ const g=new THREE.Group(); g.matrixAutoUpdate=false; g.add(new THREE.Mesh(new THREE.SphereGeometry(r,28,20),MAT.iron));
      const hd=new THREE.Mesh(new THREE.TorusGeometry(r*.55,1.15,10,24,Math.PI),MAT.iron); hd.position.y=r*.62; g.add(hd); scene.add(g); return g; };
    if(BARS[an.db]){ const sp=BARS[an.db]; dbs.push(dbGroup(sp.size,sp.half,sp.pw)); }
    else if(an.db==='kb'||an.db==='kbn') dbs.push(kbGroup(KBR));
    else if(an.db==='barhip') dbs.push(dbGroup(BARS.bar.size,BARS.bar.half,BARS.bar.pw));
    else if(an.db==='roller'){ const g=new THREE.Group(); g.matrixAutoUpdate=false; g.add(new THREE.Mesh(new THREE.CylinderGeometry(4.2,4.2,30,20),MAT.pad)); scene.add(g); dbs.push(g); }
    else { const nDb= an.db==='pair'? 2: (an.db&&an.db!=='none')? 1: 0; for(let i=0;i<nDb;i++) dbs.push(dbGroup(size,size*1.25+4,size*.62)); }
    // cables and bands
    const cords=(an.lines||[]).map(ln=>{ if(lineBends(ln)){ const o=new THREE.Mesh(new THREE.BufferGeometry(),{band:MAT.band,rope:MAT.rope}[ln.k]||MAT.cable); o.matrixAutoUpdate=false; o.frustumCulled=false; scene.add(o); return {o,ln,tube:1}; }
      // slab: a flat plate between two points, w wide each way (a leg press sled under both feet)
      if(ln.k==='slab'){ const gg=new THREE.BoxGeometry(2*(ln.w||16),1,ln.th||4); gg.translate(0,.5,0); const o=new THREE.Mesh(gg,MAT.pad); o.matrixAutoUpdate=false; scene.add(o); return {o,ln}; }
      const lk=LINEK[ln.k]||LINEK.cable, r=ln.r||lk.r, gg=new THREE.CylinderGeometry(r,r,1,ln.k==='plate'?28:ln.k==='bar'||ln.k==='pad'?14:8); gg.translate(0,.5,0);
      const o=new THREE.Mesh(gg,{band:MAT.band,rope:MAT.rope,bar:MAT.bar,plate:MAT.iron,pad:MAT.pad}[ln.k]||MAT.cable); o.matrixAutoUpdate=false; scene.add(o); return {o,ln}; });
    // props
    const props=[], box=(a,b,mat,tag)=>{ const o=new THREE.Mesh(new THREE.BoxGeometry(b[0]-a[0],b[1]-a[1],b[2]-a[2]),mat); o.position.copy(V([(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2])); scene.add(o); props.push({o,tag}); };
    for(const p of (an.props||[])){
      if(p.b==='bench'){ box([p.x,BT,-13],[p.x+p.w,BT+7,13],MAT.pad); box([p.x+5,BT+7,-10],[p.x+11,GY,10],MAT.leg); box([p.x+p.w-11,BT+7,-10],[p.x+p.w-5,GY,10],MAT.leg); }
      else if(p.b==='benchEnd'){ box([p.x,BT,-46],[p.x+p.w,BT+7,46],MAT.pad); box([p.x+p.w/2-3,BT+7,-30],[p.x+p.w/2+3,GY,-24],MAT.leg); box([p.x+p.w/2-3,BT+7,24],[p.x+p.w/2+3,GY,30],MAT.leg); }
      else if(p.b==='step') box([p.x,GY-p.h,-15],[p.x+p.w,GY,15],MAT.step);
      else if(p.b==='wall') box([p.x,24,-40],[p.x+6,GY,40],MAT.wall,{wall:p.x});
      else if(p.b==='sidewall') box([p.x,24,p.z],[p.x+p.w,GY,p.z+6],MAT.wall,{side:1});
      // a pad at an angle (see tiltGeo in fig3d.js), with its legs
      else if(p.b==='tilt'){ const g=tiltGeo(p), o=new THREE.Mesh(new THREE.BoxGeometry(g.len,g.th,2*g.d),p.m==='leg'?MAT.leg:MAT.pad); o.matrixAutoUpdate=false;
        place(o,V(g.c),V(g.u),V(g.n),V(cross3(g.u,g.n))); scene.add(o); props.push({o}); for(const q of g.posts) box([q[0]-3,q[1],q[2]-g.d*.6],[q[0]+3,GY,q[2]+g.d*.6],MAT.leg); }
      // a block or cable tower off to one side (z) hides only when it's between the camera and the body
      else if(p.b==='blk'&&p.z) box([p.x,p.y,p.z-(p.d||13)],[p.x+p.w,p.y+p.h,p.z+(p.d||13)],MAT.pad,{zs:Math.sign(p.z)});
      else if(p.b==='cable'&&p.z){ box([p.x-5,p.top||22,p.z-9],[p.x+5,GY,p.z+9],MAT.leg,{zs:Math.sign(p.z)}); const o=new THREE.Mesh(new THREE.CylinderGeometry(3.6,3.6,3,20),MAT.iron); o.rotation.x=Math.PI/2; o.position.copy(V([p.x,p.y,p.z])); scene.add(o); props.push({o,tag:{zs:Math.sign(p.z)}}); }
      else if(p.b==='blk') box([p.x,p.y,-(p.d||13)],[p.x+p.w,p.y+p.h,p.d||13],MAT.pad,(p.d||13)<=6||p.y>=150? undefined: {wall:p.x+p.w/2});   // thin or low ones never block the view, so they always show
      else if(p.b==='pulley'){ const o=new THREE.Mesh(new THREE.CylinderGeometry(3.6,3.6,3,20),MAT.iron); o.rotation.x=Math.PI/2; o.position.copy(V([p.x,p.y,0])); scene.add(o); props.push({o}); }
      else if(p.b==='pbar'){ box([p.x-2,p.y-16,-44],[p.x+2,p.y+2,-39],MAT.leg); box([p.x-2,p.y-16,39],[p.x+2,p.y+2,44],MAT.leg);
        const o=new THREE.Mesh(new THREE.CylinderGeometry(1.4,1.4,82,14),MAT.bar); o.rotation.x=Math.PI/2; o.position.copy(V([p.x,p.y,0])); scene.add(o); props.push({o}); }
      else if(p.b==='cable'){ box([p.x-5,p.top||22,-9],[p.x+5,GY,9],MAT.leg,{wall:p.x}); const o=new THREE.Mesh(new THREE.CylinderGeometry(3.6,3.6,3,20),MAT.iron); o.rotation.x=Math.PI/2; o.position.copy(V([p.x,p.y,0])); scene.add(o); props.push({o,tag:{wall:p.x}}); }
    }
    // floor mat and contact shadow
    const ext=extentOf(an), cx=(ext[0]+ext[1])/2, rx=(ext[1]-ext[0])/2+22;
    const flr=new THREE.Mesh(new THREE.CircleGeometry(1,48),MAT.floor); flr.rotation.x=-Math.PI/2; flr.scale.set(rx,42,1); flr.position.copy(V([cx,GY+.6,0])); scene.add(flr);
    const sh=new THREE.Mesh(new THREE.PlaneGeometry(1,1),MAT.shadow); sh.rotation.x=-Math.PI/2; sh.position.y=-GY+.3; scene.add(sh);
    // light: soft sky light plus a key light from the camera's upper left, re-aimed for each view
    const hemi=new THREE.HemisphereLight(0xf4efe9,0xc2b4a6,.56); scene.add(hemi);
    const keyL=new THREE.DirectionalLight(0xffffff,.7); scene.add(keyL); scene.add(keyL.target);
    // a soft light from behind that traces the edge of the body, so shoulders, arms and legs read as round
    const rimL=new THREE.DirectionalLight(0xfff1e2,.34); scene.add(rimL); scene.add(rimL.target);
    const rig={scene,parts,dbs,props,sh,key:keyL,rim:rimL,size,cords,holds}; RIGS.set(k,rig); return rig;
  }

  const SHARED=new Set(Object.values(MAT)), isShared=mt=>SHARED.has(mt);
  function disposeRig(r){ r.scene.traverse(o=>{ if(o.geometry) o.geometry.dispose(); const mt=o.material; if(mt&&!isShared(mt)){ if(mt.map) mt.map.dispose(); mt.dispose(); } }); }
  // a bent cord: a thin tube through a run of points, rounded where it turns, rebuilt in place each frame
  function tubeGeo(cd,Q,r){ const closed=!!Q.closed, NR=7; let P=Q;
    if(!closed&&Q.length<8){ P=[Q[0]]; for(let i=1;i<Q.length-1;i++){ const a=Q[i-1], b=Q[i], c=Q[i+1], d=Math.min(2.2,len3(sub3(a,b))*.45,len3(sub3(c,b))*.45), p=add3(b,mul3(nrm3(sub3(a,b)),d)), q=add3(b,mul3(nrm3(sub3(c,b)),d)); for(const t of [0,.33,.67,1]) P.push(add3(add3(mul3(p,(1-t)*(1-t)),mul3(b,2*t*(1-t))),mul3(q,t*t))); } P.push(Q[Q.length-1]); }
    const n=P.length+(closed?1:0), pos=[], nor=[]; let f=null;
    for(let i=0;i<n;i++){ const k=i%P.length, a=P[closed? (k-1+P.length)%P.length: Math.max(0,k-1)], b=P[closed? (k+1)%P.length: Math.min(P.length-1,k+1)], u=nrm3(sub3(b,a)); let g= f? orth3(f,u): orth3(Math.abs(u[1])<.9? [0,1,0]: [1,0,0],u); if(len3(g)<1e-3) g=orth3([0,0,1],u); f=nrm3(g); const h=cross3(u,f);
      for(let j=0;j<=NR;j++){ const t=j/NR*2*Math.PI, d=add3(mul3(f,Math.cos(t)),mul3(h,Math.sin(t))), w=add3(P[k],mul3(d,r)); pos.push(w[0],-w[1],-w[2]); nor.push(d[0],-d[1],-d[2]); } }
    const G=cd.o.geometry; if(cd.n!==n){ cd.n=n; G.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); G.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3)); const ix=[], C=NR+1; for(let i=0;i<n-1;i++) for(let j=0;j<NR;j++){ const a=i*C+j; ix.push(a,a+1,a+C,a+1,a+C+1,a+C, a,a+C,a+1,a+1,a+C,a+C+1); } G.setIndex(ix); }
    else { G.attributes.position.array.set(pos); G.attributes.normal.array.set(nor); G.attributes.position.needsUpdate=true; G.attributes.normal.needsUpdate=true; } }
  /* Curl and turn the trunk: every point of its surface is carried along the bent centre line (spineAt in fig3d.js), the
     pelvis staying square to the legs. Runs last, on the shape the neck bend and the shrug have already made. */
  function restTrunk(p){ if(!p.bent) return; const g=p.o.geometry.attributes; g.position.array.set(p.r0); g.normal.array.set(p.n0); p.bent=false; }
  function bendTrunk(p,S){ if(!S.cv&&!S.tw&&!S.rl) return; const P=p.o.geometry.attributes.position, N=p.o.geometry.attributes.normal, L0=p.L0, c=rad(S.cv), ch=len3(sub3(S.neckB,S.hip))/L0, X=V(S.tdir).cross(V(S.ant)), sg=X.dot(V(S.lat))>=0? 1: -1, n=P.count;
    for(let i=0;i<n;i++){ const x=P.getX(i), y=P.getY(i), z=P.getZ(i), s=y/L0, q=Math.max(0,Math.min(1,s)), a=-c/2+c*q, w=-rad(S.tw)*smo01((q-.05)/.8), cw=Math.cos(w), sw=Math.sin(w), ca=Math.cos(a), sa=Math.sin(a);
      const lx=x*cw+sg*z*sw, lz=z*cw-sg*x*sw; let cy,cz; if(Math.abs(c)<.001){ cy=L0*q; cz=0; } else { cy=L0*(Math.sin(a)+Math.sin(c/2))/c; cz=L0*(Math.cos(c/2)-Math.cos(a))/c; } cy+=(s-q)*L0*ca; cz+=(s-q)*L0*sa;
      const [h,off]=leanAt(S,s), ch2=Math.cos(h), sh2=Math.sin(h), o=sg*lx, uC=-o*sh2;
      P.setXYZ(i,sg*(o*ch2+off),(cy-lz*sa+uC*ca)/ch,cz+lz*ca+uC*sa);
      const nx=N.getX(i), ny=N.getY(i), nz=N.getZ(i), mx=nx*cw+sg*nz*sw, mz=nz*cw-sg*nx*sw; const mo=sg*mx, nl=mo*ch2+ny*sh2, nu=ny*ch2-mo*sh2; N.setXYZ(i,sg*nl,nu*ca-mz*sa,mz*ca+nu*sa); }
    P.needsUpdate=true; N.needsUpdate=true; p.bent=true; }
  /* place every part for a pose */
  const M4=new THREE.Matrix4(), tmpS=new THREE.Vector3();
  function frame(o,A,B,fHint,L0){ // limb from A to B, front toward fHint
    const ax=nrm3(sub3(B,A)), len=Math.max(.01,len3(sub3(B,A)));
    let f=sub3(fHint,mul3(ax,dot3(fHint,ax))); if(len3(f)<1e-3) f= Math.abs(ax[1])<.9? [0,-1,0]: [1,0,0]; f=nrm3(sub3(f,mul3(ax,dot3(f,ax))));
    const Y=V(ax), Z=V(f), X=new THREE.Vector3().crossVectors(Y,Z);
    M4.makeBasis(X,Y.multiplyScalar(len/L0),Z).setPosition(V(A)); o.matrix.copy(M4); o.matrixWorldNeedsUpdate=true; }
  function place(o,c,X,Y,Z){ M4.makeBasis(X,Y,Z).setPosition(c); o.matrix.copy(M4); o.matrixWorldNeedsUpdate=true; }
  function pose(rig,an,P,bld){
    const S=skeleton(an,P,bld), bw=S.bw, get={}; for(const p of rig.parts) get[p.id]=p; TB=(get.torso.tz&&get.torso.tz.tb)||NEUT;
    const lf=(id,A,B,f)=>{ const p=get[id]; p.o.visible=true; frame(p.o,A,B,f,p.L0); };
    const bl=(id,c)=>{ const p=get[id]; p.o.visible=true; tmpS.set(1,0,0); place(p.o,V(c),new THREE.Vector3(1,0,0),new THREE.Vector3(0,1,0),new THREE.Vector3(0,0,1)); };
    { const tr=get.torso; if(!tr.r0){ tr.r0=Float32Array.from(tr.o.geometry.attributes.position.array); tr.n0=Float32Array.from(tr.o.geometry.attributes.normal.array); } restTrunk(tr); }
    lf('torso',S.hip,S.neckB,S.ant); get.torso.bnAcc=null;
    // the neck turns toward the head as seen from the chest (the same thing as the plain direction while the trunk is straight)
    { const hu=nrm3(sub3(S.headC,S.neckB)), hv= S.cv||S.tw||S.rl? add3(add3(mul3(S.tdir,dot3(hu,S.tU)),mul3(S.ant,dot3(hu,S.antU))),mul3(S.lat,dot3(hu,S.latU))): hu;
      bendAt(get.torso,S.neckB,hv,1,0,8,'tail',2.5); }
    shrug(get.torso,P.sh||0,bw); bendTrunk(get.torso,S);
    // the pelvis end of the trunk, square to the legs, for the join at the hips
    { const X=new THREE.Vector3().crossVectors(V(S.pdir),V(S.pant)); get.torso.pm= S.pc? [X.x,X.y,X.z,0, ...V(S.pdir).toArray(),0, ...V(S.pant).toArray(),0, ...V(sub3(S.pc,mul3(S.pdir,.01*L.T))).toArray(),1]: null; }
    { const hUp=nrm3(sub3(S.headC,S.neckB)), Y=V(hUp), Z=V(S.headAnt), X=new THREE.Vector3().crossVectors(Y,Z).normalize(); Z.crossVectors(X,Y).normalize();
      place(get.head.o,V(add3(add3(S.headC,mul3(hUp,-.4)),mul3(S.headAnt,1.0*bw))),X,Y,Z); }
    for(const s of [-1,1]){
      const a=S.arms[s];
      if(a){ const du=nrm3(sub3(a.E,a.sh));
        // the shoulder cap sits a little in from the joint, over the top corner of the chest, so the two read as one rounded shoulder
        poseChain(get['arm'+s],add3(add3(a.sh,mul3(du,.2)),mul3(S.latU,-s*1.1*bw)),a.E,a.H,a.fU,a.fF,4.5*bw);
        // a hand flat on the floor points forward; an empty hand hangs relaxed with the palm toward the body; a hand on a
        // handle wraps it the way the grip says. fl blends flat and free so a hand lifting off the floor turns smoothly.
        const fl=a.fl||0, dfa=nrm3(sub3(a.H,a.E)), hp=get['hand'+s], relax=!rig.holds&&fl<1;
        const lat= relax? nrm3(cross3(dfa,a.fF)): null, fr= rig.holds&&fl<.5? gripOf(an,S,s).palm: relax? mul3(lat,(lat[2]*s<0?-1:1)): [0,-1,0];
        const df= fl>0? nrm3(add3(mul3(a.fd||[1,0,0],fl),mul3(dfa,1-fl))): dfa, front= fl>0? add3(mul3(a.bn||[0,-1,0],fl),mul3(fr,1-fl)): fr;
        lf('hand'+s,add3(a.H,mul3(df,-1.2)),add3(a.H,mul3(df,hp.L0-1.2)),front);
        if(hp.o.userData.relax){ const r2=relax&&fl<.5; for(const o of hp.o.userData.open) o.visible=!r2; for(const o of hp.o.userData.relax) o.visible=r2; }
        bl('wri'+s,a.H); }
      else for(const id of ['arm','hand','wri']) get[id+s].o.visible=false;
      const lg=S.legs[s];
      if(lg){ const ta=nrm3(sub3(lg.K,lg.hipJ)), sa=nrm3(sub3(lg.A,lg.K));
        get['leg'+s].fA=[ta[1],-ta[0],0]; poseChain(get['leg'+s],lg.hipJ,lg.K,lg.A,[ta[1],-ta[0],0],[sa[1],-sa[0],0],6*bw,{dir:S.pdir,f:S.pant,r:8*bw,join:get.torso}); lf('foot'+s,lg.heel,lg.ball,[0,-1,0]); lf('toes'+s,lg.ball,lg.toe,[0,-1,0]);
        bl('ank'+s,lg.A); }
    }
    joinNormals(get.torso,[get['leg-1'],get['leg1']]);
    const dp=dbPlace(an,S,rig.size);
    rig.dbs.forEach((g,i)=>{ const q=dp[i]; if(!q){ g.visible=false; return; } g.visible=true;
      const Y=V(q.u).normalize(), ref=Math.abs(Y.y)<.9? new THREE.Vector3(0,1,0): new THREE.Vector3(1,0,0), X=new THREE.Vector3().crossVectors(Y,ref).normalize(), Z=new THREE.Vector3().crossVectors(X,Y);
      place(g,V(q.c),X,Y,Z); });
    for(const cd of rig.cords){ if(cd.tube){ tubeGeo(cd,linePts(S,cd.ln),cd.ln.r||(LINEK[cd.ln.k]||LINEK.cable).r); continue; } const A=ptRef(S,cd.ln.a), B=ptRef(S,cd.ln.b); frame(cd.o,A,B,cd.ln.k==='slab'? orth3([1,0,0],nrm3(sub3(B,A))): [0,0,1],1); }
    // contact shadow under whatever is near the floor
    const pts=[]; for(const s of [-1,1]){ const lg=S.legs[s]; if(lg) pts.push(lg.toe,lg.heel,lg.K); const a=S.arms[s]; if(a) pts.push(a.H); } pts.push(S.hip,S.neckB);
    const low=pts.filter(p=>p[1]>GY-30); rig.sh.visible=low.length>0; let x0=1e9,x1=-1e9; for(const p of low){ x0=Math.min(x0,p[0]); x1=Math.max(x1,p[0]); }
    if(low.length){ rig.sh.position.x=(x0+x1)/2; rig.sh.scale.set(x1-x0+26,40,1); }
    return S;
  }

  /* camera for one panel, matching the 2D layout (same framing and angles) */
  function cameraFor(cam,x0,x1,y0,y1){
    const s=cam.s||1, c=new THREE.OrthographicCamera((x0-cam.cx)/s,(x1-cam.cx)/s,-(y0-cam.cy)/s,-(y1-cam.cy)/s,1,2000);
    const O=V(cam.O), F=V(cam.F); c.position.copy(O).addScaledVector(F,-900); c.up.copy(V(cam.D)).multiplyScalar(-1); c.lookAt(O); c.updateMatrixWorld(); return c; }

  let bufW=0,bufH=0, css=null;
  function themeColors(){ const d=document.createElement('i'); d.style.cssText='position:absolute;visibility:hidden;color:var(--floor,#ece5dc);background:var(--mut,#8a8077)'; document.body.appendChild(d);
    const st=getComputedStyle(d), o={floor:st.color, lab:st.backgroundColor}; d.remove(); return o; }
  /* draw exercise `id` at phase u into a page canvas; mode: both | side | front | back */
  GL.paint=function(cv,id,u,mode,bld,mOverride,sec){
    const F= id==='STAND'? null: figEx(id), an= id==='STAND'? STAND: F.ex.anim, m= mOverride||(id==='STAND'? {}: (F.ex.hm||F.ex.m)); bld=bld||BUILD; const rk= F? F.id: id+(mOverride? '|'+JSON.stringify(mOverride): '');
    let vb,vbw,vbh;
    const sv= mode==='side'||mode==='back'? mode: 'front';
    if(id==='STAND'){ const e=panelExt(STAND,sv,120); vb={y:e.y0-3,ext:[e],off:0}; vbw=e.x1-e.x0; vbh=e.y1-e.y0+5; }
    else { vb=vbox(id,mode); vbw=vbW(vb,mode); vbh=vbH(vb); }
    // fit inside the box both ways (the box can be taller or wider than the picture)
    const cw=cv.clientWidth, ch=cv.clientHeight; let cssW=cw; if(ch>4&&cw/ch>vbw/vbh) cssW=ch*vbw/vbh;
    const W=Math.max(2,Math.round(cssW*Math.min(2.5,window.devicePixelRatio||1)));
    const H=Math.max(2,Math.round(W*vbh/vbw));
    if(cv.width!==W) cv.width=W; if(cv.height!==H) cv.height=H;
    if(!css) css=themeColors();
    // a picture drawn once is copied from the cache after that (tab switches and re-renders cost almost nothing)
    // only weights that hang from the hands care how the hands are moving; everything else is drawn from the cache
    const acc= sec!=null&&swings(an)? handAcc(an,sec,bld): null, moving= !!acc&&len3(acc)>40;
    const key= cacheOK&&!moving? [rk,u,mode,W,H,bld.bw,bld.waist,bld.sx,bld.f?1:0,bld.key||'',css.floor,css.lab,mOverride?JSON.stringify(mOverride):''].join('|'): null;
    if(key&&PC.has(key)){ const c=PC.get(key); PC.delete(key); PC.set(key,c); const x=cv.getContext('2d'); x.clearRect(0,0,W,H); x.drawImage(c,0,0); return; }
    if(W>bufW||H>bufH){ bufW=Math.max(W,bufW); bufH=Math.max(H,bufH); R.setSize(bufW,bufH,false); }
    const rig=rigFor(an,m,bld,rk), P=poseAt(an,u); FIGACC= moving? acc: null; pose(rig,an,P,bld); FIGACC=null;
    MAT.floor.color.set(css.floor);
    const ox=poses(an)._A.hip[0], views= id==='STAND'? [sv]: mode==='both'? ['side',an.v2||'front']: [mode];
    R.setScissorTest(true); R.setViewport(0,0,W,H); R.setScissor(0,0,W,H); R.clear();
    const k=W/vbw, X0=vb.ext[0].x0, Y0=vb.y;
    views.forEach((v,i)=>{ const e=vb.ext[i], cam=camera(v, id==='STAND'? 120: ox, an), off= i? vb.off: 0;
      const px=Math.round((e.x0+off-X0)*k), pw=Math.round((e.x1-e.x0)*k);
      for(const pr of rig.props) if(pr.tag) pr.o.visible= pr.tag.zs? !(v==='side'&&pr.tag.zs<0): pr.tag.side? true: !((v==='front'&&pr.tag.wall>ox)||(v==='back'&&pr.tag.wall<ox));
      const lc=cam; const camO=cameraFor(lc,e.x0,e.x1,Y0,Y0+vbh);
      const kp=V(lc.O).addScaledVector(V(lc.F),-300).addScaledVector(V(lc.D),-190).addScaledVector(V(lc.R),-170); rig.key.position.copy(kp); rig.key.target.position.copy(V(lc.O)); rig.key.target.updateMatrixWorld();
      rig.rim.position.copy(V(lc.O)).addScaledVector(V(lc.F),300).addScaledVector(V(lc.D),-70).addScaledVector(V(lc.R),140); rig.rim.target.position.copy(V(lc.O)); rig.rim.target.updateMatrixWorld();
      R.setViewport(px,0,pw,H); R.setScissor(px,0,pw,H); R.render(rig.scene,camO); });
    R.setScissorTest(false);
    const x=cv.getContext('2d'); x.clearRect(0,0,W,H); x.drawImage(R.domElement,0,bufH-H,W,H,0,0,W,H);
    if(mode==='both'&&id!=='STAND'){ x.font=`600 ${Math.round(8.5*k)}px Barlow, sans-serif`; x.fillStyle=css.lab; x.textBaseline='top';
      views.forEach((v,i)=>{ const e=vb.ext[i], off=i?vb.off:0; x.fillText(v==='side'?'Side':v==='back'?'Back':'Front',(e.x0+off-X0+5)*k,3*k); }); }
    if(key){ const c=document.createElement('canvas'); c.width=W; c.height=H; c.getContext('2d').drawImage(cv,0,0); PC.set(key,c); if(PC.size>160) PC.delete(PC.keys().next().value); }
  };
  const PC=new Map(); let cacheOK=true;
  GL.cached=(id,u,mode)=>{ const rk=figEx(id).id; for(const k of PC.keys()) if(k.startsWith(rk+'|'+u+'|'+mode+'|')) return true; return false; };
  GL.theme=()=>{ css=null; };
  GL.cache=on=>{ cacheOK=on; };
  /* 360 view. Framing is worked out once over the whole rep and every angle, so the figure never jumps while it turns. */
  function orbitCam(yaw,cx,an){ const p=rad(yaw), F=[-Math.cos(p),0,Math.sin(p)], R=[F[2],0,-F[0]], D0=[0,1,0], f=rad((an&&an.pitch)||14);
    const F2=nrm3(add3(mul3(F,Math.cos(f)),mul3(D0,Math.sin(f)))), D2=nrm3(sub3(mul3(D0,Math.cos(f)),mul3(F,Math.sin(f))));
    return {view:'orbit', R, D:D2, F:F2, O:[cx,118,0], cx:0, cy:0, s:1}; }
  function orbitBox(an){ if(an._ob) return an._ob; poses(an); const pts=[];
    for(let k=0;k<=8;k++){ const S=skeleton(an,poseAt(an,k/8),BUILD); pts.push(S.hip,S.neckB,add3(S.headC,[0,-L.HR,0]));
      for(const s of [-1,1]){ const a=S.arms[s], l=S.legs[s]; if(a) pts.push(a.sh,a.E,a.H); if(l) pts.push(l.K,l.toe,l.heel); }
      for(const q of dbPlace(an,S,DBSIZE[an.wt||'25']||7.6)){ pts.push(q.c); if(q.half) pts.push(add3(q.c,mul3(q.u,q.half)),add3(q.c,mul3(q.u,-q.half))); } }
    let x0=1e9,x1=-1e9; for(const p of pts){ x0=Math.min(x0,p[0]); x1=Math.max(x1,p[0]); } const cx=(x0+x1)/2;
    for(const p of (an.props||[])) if(p.b==='bench'||p.b==='benchEnd'||p.b==='step'){ for(const x of [p.x,p.x+p.w]) for(const z of [-14,14]) pts.push([x,p.b==='step'?GY-p.h:BT,z],[x,GY,z]); }
      else if(p.b==='pbar'){ for(const z of [-44,44]) pts.push([p.x,p.y-16,z],[p.x,p.y,z]); }
      else if(p.b==='pulley') pts.push([p.x,p.y-4,0],[p.x,p.y+4,0]);
      else if(p.b==='blk'){ for(const z of [-(p.d||13),p.d||13]) pts.push([p.x,p.y,(p.z||0)+z],[p.x+p.w,p.y+p.h,(p.z||0)+z]); }
      else if(p.b==='cable'){ for(const z of [-9,9]) pts.push([p.x,p.top||22,(p.z||0)+z],[p.x,GY,(p.z||0)+z]); }
      else if(p.b==='tilt') pts.push(...tiltCorners(p));
    let hw=0,y0=1e9,y1=-1e9;
    for(let yaw=0;yaw<360;yaw+=20){ const c=orbitCam(yaw,cx,an); for(const p of pts){ const q=proj(p,c); hw=Math.max(hw,Math.abs(q[0])+10); y0=Math.min(y0,q[1]-12); y1=Math.max(y1,q[1]+8); } }
    return an._ob={cx,hw,y0,y1,w:2*hw,h:y1-y0}; }
  GL.orbitBox=id=>orbitBox(figEx(id).ex.anim);
  GL.orbit=function(cv,id,u,yaw,sec){
    const F=figEx(id), an=F.ex.anim, m=F.ex.hm||F.ex.m, bld=BUILD, ob=orbitBox(an), vbw=ob.w, vbh=ob.h;
    const cw=cv.clientWidth, ch=cv.clientHeight; let cssW=cw; if(ch>4&&cw/ch>vbw/vbh) cssW=ch*vbw/vbh;
    const W=Math.max(2,Math.round(cssW*Math.min(2.5,window.devicePixelRatio||1))), H=Math.max(2,Math.round(W*vbh/vbw));
    if(cv.width!==W) cv.width=W; if(cv.height!==H) cv.height=H;
    if(W>bufW||H>bufH){ bufW=Math.max(W,bufW); bufH=Math.max(H,bufH); R.setSize(bufW,bufH,false); }
    const rig=rigFor(an,m,bld,F.id); FIGACC= sec!=null&&swings(an)? handAcc(an,sec,bld): null; pose(rig,an,poseAt(an,u),bld); FIGACC=null; if(!css) css=themeColors(); MAT.floor.color.set(css.floor);
    const cam=orbitCam(yaw,ob.cx,an), ox=ob.cx, camPos=mul3(cam.F,-1);
    // a wall between the camera and the figure is hidden so it never blocks the view
    for(const pr of rig.props) if(pr.tag){ pr.o.visible= pr.tag.zs? camPos[2]*pr.tag.zs<.35: pr.tag.side? camPos[2]<.35: !((pr.tag.wall>ox&&camPos[0]>.2)||(pr.tag.wall<ox&&camPos[0]<-.2)); }
    const camO=cameraFor(cam,-ob.hw,ob.hw,ob.y0,ob.y1);
    const kp=V(cam.O).addScaledVector(V(cam.F),-300).addScaledVector(V(cam.D),-190).addScaledVector(V(cam.R),-170); rig.key.position.copy(kp); rig.key.target.position.copy(V(cam.O)); rig.key.target.updateMatrixWorld();
    rig.rim.position.copy(V(cam.O)).addScaledVector(V(cam.F),300).addScaledVector(V(cam.D),-70).addScaledVector(V(cam.R),140); rig.rim.target.position.copy(V(cam.O)); rig.rim.target.updateMatrixWorld();
    R.setViewport(0,0,W,H); R.setScissorTest(false); R.clear(); R.render(rig.scene,camO);
    const x=cv.getContext('2d'); x.clearRect(0,0,W,H); x.drawImage(R.domElement,0,bufH-H,W,H,0,0,W,H);
  };
  function vbW(vb,mode){ const E=vb.ext; return mode==='both'? (E[0].x1-E[0].x0)+10+(E[1].x1-E[1].x0): E[0].x1-E[0].x0; }
  function vbH(vb){ const p=vb.str.split(' '); return +p[3]; }
})();
