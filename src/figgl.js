/* ---------- 3D figure (WebGL) ----------
   The body is real 3D geometry, so the graphics card decides what is in front pixel by pixel:
   limbs connect at the joints and nothing can jump layers. Worked muscles are painted into the
   skin as a heat map. One offscreen renderer draws every figure and copies it into page canvases.
   World coordinates are the same as the 2D engine (x forward, y down, z to the figure's left side);
   three.js gets (x, -y, -z), which is a rotation, so all the camera maths carries over. */
const GL={ok:false};
(function(){
  if(typeof THREE==='undefined'||!FB.make) return;
  let R=null;
  try{ const cv=document.createElement('canvas'); R=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:true,preserveDrawingBuffer:true,powerPreference:'low-power'}); }catch(e){ R=null; }
  if(!R||!R.getContext()) return;
  R.setPixelRatio(1); R.setClearColor(0x000000,0); R.autoClear=false;
  GL.ok=true; GL.R=R;
  const V=(p)=>new THREE.Vector3(p[0],-p[1],-p[2]);
  // the body comes from figbody.js; everything else in the picture shares its matte studio finish
  const MAT={ iron:FB.plain('#34343f',.42), bar:FB.plain('#a9abb8',.8), pad:FB.plain('#4a4757',.12), leg:FB.plain('#6d6c7c',.35), step:FB.plain('#5b5866',.08), wall:FB.plain('#d9d3cf',0), cable:FB.plain('#2f2f3a',.4), band:FB.plain('#e0744a',.1), rope:FB.plain('#3a3a46',.03) };
  /* the parts of one exercise, built once and re-posed every frame */
  const RIGS=new Map(), FC={value:new THREE.Color('#ece5dc')};
  GL.torsoDims=FB.torsoDims;
  /* The floor. Each part of the body shades it by how much of the sky it covers from there, so shadows are tight and dark where
     a foot or a back touches, wide and faint where something is held up high, and they move with the body. */
  const FLOOR=()=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uB:{value:Array.from({length:18},()=>new THREE.Vector4())},uC:FC,uO:{value:new THREE.Vector3()}},
    vertexShader:'varying vec2 vU; varying vec3 vW; void main(){ vU=position.xy; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader:`precision highp float; varying vec2 vU; varying vec3 vW; uniform vec4 uB[18]; uniform vec3 uC; void main(){ float o=1.; vec2 g=vec2(vW.x,-vW.z); for(int i=0;i<18;i++){ vec4 b=uB[i]; float h=max(b.y,b.w*.55), d2=dot(g-vec2(b.x,b.z),g-vec2(b.x,b.z))+h*h; o*=1.-clamp(b.w*b.w*h/(d2*sqrt(d2))*.62*b.w/(b.w+h*.12),0.,.62); }
      float e=length(vU), a=smoothstep(1.,.42,e), k=(1.-o)*smoothstep(1.02,.7,e); vec3 c=mix(uC*(1.+.10*smoothstep(.8,0.,e)),uC*.18,k); gl_FragColor=vec4(c,max(a*.92,k*.8)); }`});
  function rigFor(an,m,bld,key,px){
    const k=key+'|'+bld.bw.toFixed(3)+'|'+bld.waist.toFixed(3)+'|'+(bld.f?1:0)+'|'+(bld.key||'');
    if(RIGS.has(k)){ const r=RIGS.get(k); RIGS.delete(k); RIGS.set(k,r); if(px) r.fig.lod(px); return r; }
    // keep memory small on phones: forget the least recently shown figures
    while(RIGS.size>=10){ const [ok,old]=RIGS.entries().next().value; RIGS.delete(ok); disposeRig(old); }
    const nf=an.nf||'', scene=new THREE.Scene(), rf=x=>x&&typeof x==='object'&&!Array.isArray(x)? x.r: x;   // a line end given as an offset from a hand still means the hand holds it
    // which hands are closed round something (-1 near, 1 far)
    const holds={}; for(const s of [-1,1]){ const own=x=>{ const q=rf(x); return typeof q==='string'&&(q==='Hc'||q==='H'+s||/^R/.test(q)); };
      holds[s]= ['near','kbn'].includes(an.db)&&s>0||an.db==='far'&&s<0? (an.lines||[]).some(l=>(l.path||[l.a,l.b]).some(own)): (an.db&&!['none','hip','knee','barback','roller'].includes(an.db))||an.db==='barback'||(an.props||[]).some(p=>p.b==='pbar')||(an.lines||[]).some(l=>(l.path||[l.a,l.b]).some(own)); }
    const fig=FB.make(scene,bld,{lod:FB.lodFor(bld,px||500)}); fig.heat(m,/arm|both/.test(nf),/leg|both/.test(nf));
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
    // the floor: a soft pool of light with the body's own shadow on it (see FLOOR)
    const ext=extentOf(an), cx=(ext[0]+ext[1])/2, rx=(ext[1]-ext[0])/2+34, sh=new THREE.Mesh(new THREE.PlaneGeometry(2,2),FLOOR());
    sh.rotation.x=-Math.PI/2; sh.scale.set(rx,56,1); sh.position.copy(V([cx,GY+.35,0])); sh.renderOrder=-1; scene.add(sh);
    const rig={scene,fig,dbs,props,sh,size,cords,holds}; RIGS.set(k,rig); return rig;
  }

  const SHARED=new Set(Object.values(MAT)), isShared=mt=>SHARED.has(mt);
  // the body and hand meshes are shared between figures, so a figure that is forgotten frees only what is its own
  function disposeRig(r){ r.scene.traverse(o=>{ if(o.geometry&&!FB.owns(o.geometry)) o.geometry.dispose(); const mt=o.material; if(mt&&!isShared(mt)&&!FB.ownsMat(mt)) mt.dispose(); }); }
  // a bent cord: a thin tube through a run of points, rounded where it turns, rebuilt in place each frame
  function tubeGeo(cd,Q,r){ const closed=!!Q.closed, NR=7; let P=Q;
    if(!closed&&Q.length<8){ P=[Q[0]]; for(let i=1;i<Q.length-1;i++){ const a=Q[i-1], b=Q[i], c=Q[i+1], d=Math.min(2.2,len3(sub3(a,b))*.45,len3(sub3(c,b))*.45), p=add3(b,mul3(nrm3(sub3(a,b)),d)), q=add3(b,mul3(nrm3(sub3(c,b)),d)); for(const t of [0,.33,.67,1]) P.push(add3(add3(mul3(p,(1-t)*(1-t)),mul3(b,2*t*(1-t))),mul3(q,t*t))); } P.push(Q[Q.length-1]); }
    const n=P.length+(closed?1:0), pos=[], nor=[]; let f=null;
    for(let i=0;i<n;i++){ const k=i%P.length, a=P[closed? (k-1+P.length)%P.length: Math.max(0,k-1)], b=P[closed? (k+1)%P.length: Math.min(P.length-1,k+1)], u=nrm3(sub3(b,a)); let g= f? orth3(f,u): orth3(Math.abs(u[1])<.9? [0,1,0]: [1,0,0],u); if(len3(g)<1e-3) g=orth3([0,0,1],u); f=nrm3(g); const h=cross3(u,f);
      for(let j=0;j<=NR;j++){ const t=j/NR*2*Math.PI, d=add3(mul3(f,Math.cos(t)),mul3(h,Math.sin(t))), w=add3(P[k],mul3(d,r)); pos.push(w[0],-w[1],-w[2]); nor.push(d[0],-d[1],-d[2]); } }
    const G=cd.o.geometry; if(cd.n!==n){ cd.n=n; G.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); G.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3)); const ix=[], C=NR+1; for(let i=0;i<n-1;i++) for(let j=0;j<NR;j++){ const a=i*C+j; ix.push(a,a+1,a+C,a+1,a+C+1,a+C, a,a+C,a+1,a+1,a+C,a+C+1); } G.setIndex(ix); }
    else { G.attributes.position.array.set(pos); G.attributes.normal.array.set(nor); G.attributes.position.needsUpdate=true; G.attributes.normal.needsUpdate=true; } }
  /* place every part for a pose */
  const M4=new THREE.Matrix4(), tmpS=new THREE.Vector3();
  function frame(o,A,B,fHint,L0){ // limb from A to B, front toward fHint
    const ax=nrm3(sub3(B,A)), len=Math.max(.01,len3(sub3(B,A)));
    let f=sub3(fHint,mul3(ax,dot3(fHint,ax))); if(len3(f)<1e-3) f= Math.abs(ax[1])<.9? [0,-1,0]: [1,0,0]; f=nrm3(sub3(f,mul3(ax,dot3(f,ax))));
    const Y=V(ax), Z=V(f), X=new THREE.Vector3().crossVectors(Y,Z);
    M4.makeBasis(X,Y.multiplyScalar(len/L0),Z).setPosition(V(A)); o.matrix.copy(M4); o.matrixWorldNeedsUpdate=true; }
  function place(o,c,X,Y,Z){ M4.makeBasis(X,Y,Z).setPosition(c); o.matrix.copy(M4); o.matrixWorldNeedsUpdate=true; }
  function pose(rig,an,P,bld){
    const S=skeleton(an,P,bld), H={};
    for(const s of [-1,1]){ const a=S.arms[s]; if(!a) continue;
      // a hand flat on the floor points forward; an empty hand hangs relaxed with the palm toward the body; a hand on a
      // handle wraps it the way the grip says. fl blends flat and free so a hand lifting off the floor turns smoothly.
      const fl=a.fl||0, dfa=nrm3(sub3(a.H,a.E)), held=rig.holds[s]&&fl<.5, db=an.db;
      if(held){ H[s]={kind:'grip',dir:dfa,df:dfa,back:mul3(gripOf(an,S,s).palm,-1),off: db==='pair'||(db==='near'&&s<0)||(db==='far'&&s>0)? 2.5: 0}; continue; }
      const lat=nrm3(cross3(dfa,a.fF)), fr=mul3(lat,(lat[2]*s<0?-1:1)), dir= fl>0? nrm3(add3(mul3(a.fd||[1,0,0],fl),mul3(dfa,1-fl))): dfa, back= fl>0? add3(mul3(a.bn||[0,-1,0],fl),mul3(fr,1-fl)): fr;
      H[s]={kind:fl>=.5?'open':'relax',dir,df:dfa,back,ext:-2*(1-fl),drop:1.4*fl}; }
    rig.fig.pose(S,P,H);
    const dp=dbPlace(an,S,rig.size);
    rig.dbs.forEach((g,i)=>{ const q=dp[i]; if(!q){ g.visible=false; return; } g.visible=true;
      const Y=V(q.u).normalize(), ref=Math.abs(Y.y)<.9? new THREE.Vector3(0,1,0): new THREE.Vector3(1,0,0), X=new THREE.Vector3().crossVectors(Y,ref).normalize(), Z=new THREE.Vector3().crossVectors(X,Y);
      place(g,V(q.c),X,Y,Z); });
    for(const cd of rig.cords){ if(cd.tube){ tubeGeo(cd,linePts(S,cd.ln),cd.ln.r||(LINEK[cd.ln.k]||LINEK.cable).r); continue; } const A=ptRef(S,cd.ln.a), B=ptRef(S,cd.ln.b); frame(cd.o,A,B,cd.ln.k==='slab'? orth3([1,0,0],nrm3(sub3(B,A))): [0,0,1],1); }
    // the points of the body that shade the floor
    const B=rig.sh.material.uniforms.uB.value; let q=0; const put=(p,r)=>{ if(q<B.length) B[q++].set(p[0],GY+.35-p[1],p[2],r); };
    for(const s of [-1,1]){ const g=S.legs[s], a=S.arms[s]; if(g){ put(lerp3(g.heel,g.ball,.15),3.4); put(g.ball,3.3); put(lerp3(g.K,g.A,.5),4); put(g.K,5); put(lerp3(g.hipJ,g.K,.5),6.5); } if(a){ put(a.H,3); put(a.E,3.6); } }
    put(S.hip,11); put(lerp3(S.hip,S.neckB,.5),11); put(lerp3(S.hip,S.neckB,.85),11); put(S.headC,8); while(q<B.length) B[q++].set(0,1e4,0,0);
    return S;
  }

  /* camera for one panel, matching the 2D layout (same framing and angles) */
  function cameraFor(cam,x0,x1,y0,y1){
    const s=cam.s||1, c=new THREE.OrthographicCamera((x0-cam.cx)/s,(x1-cam.cx)/s,-(y0-cam.cy)/s,-(y1-cam.cy)/s,1,2000);
    const O=V(cam.O), F=V(cam.F); c.position.copy(O).addScaledVector(F,-900); c.up.copy(V(cam.D)).multiplyScalar(-1); c.lookAt(O); c.updateMatrixWorld(); return c; }

  let bufW=0,bufH=0, css=null;
  // what the big model on the Body page borrows (fighero.js): the pose code, the floor, and room in the shared drawing buffer
  GL.pose=pose; GL.bufH=()=>bufH; GL.fit=(W,H)=>{ if(W>bufW||H>bufH){ bufW=Math.max(W,bufW); bufH=Math.max(H,bufH); R.setSize(bufW,bufH,false); } };
  GL.floorDisc=(cx,r)=>{ if(!css){ css=themeColors(); FC.value.set(css.floor); } const o=new THREE.Mesh(new THREE.PlaneGeometry(2,2),FLOOR()); o.rotation.x=-Math.PI/2; o.scale.set(r,r,1); o.position.copy(V([cx,GY+.35,0])); o.renderOrder=-1; return o; };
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
    const W=Math.max(2,Math.round(cssW*Math.min(2,window.devicePixelRatio||1)));
    const H=Math.max(2,Math.round(W*vbh/vbw));
    if(cv.width!==W) cv.width=W; if(cv.height!==H) cv.height=H;
    if(!css) css=themeColors();
    // a picture drawn once is copied from the cache after that (tab switches and re-renders cost almost nothing)
    // only weights that hang from the hands care how the hands are moving; everything else is drawn from the cache
    const acc= sec!=null&&swings(an)? handAcc(an,sec,bld): null, moving= !!acc&&len3(acc)>40;
    const key= cacheOK&&!moving? [rk,u,mode,W,H,bld.bw,bld.waist,bld.sx,bld.f?1:0,bld.key||'',css.floor,css.lab,mOverride?JSON.stringify(mOverride):''].join('|'): null;
    if(key&&PC.has(key)){ const c=PC.get(key); PC.delete(key); PC.set(key,c); const x=cv.getContext('2d'); x.clearRect(0,0,W,H); x.drawImage(c,0,0); return; }
    if(W>bufW||H>bufH){ bufW=Math.max(W,bufW); bufH=Math.max(H,bufH); R.setSize(bufW,bufH,false); }
    const rig=rigFor(an,m,bld,rk,H), P=poseAt(an,u); FIGACC= moving? acc: null; pose(rig,an,P,bld); FIGACC=null;
    FC.value.set(css.floor);
    const ox=poses(an)._A.hip[0], views= id==='STAND'? [sv]: mode==='both'? ['side',an.v2||'front']: [mode];
    R.setScissorTest(true); R.setViewport(0,0,W,H); R.setScissor(0,0,W,H); R.clear();
    const k=W/vbw, X0=vb.ext[0].x0, Y0=vb.y;
    views.forEach((v,i)=>{ const e=vb.ext[i], cam=camera(v, id==='STAND'? 120: ox, an), off= i? vb.off: 0;
      const px=Math.round((e.x0+off-X0)*k), pw=Math.round((e.x1-e.x0)*k);
      for(const pr of rig.props) if(pr.tag) pr.o.visible= pr.tag.zs? !(v==='side'&&pr.tag.zs<0): pr.tag.side? true: !((v==='front'&&pr.tag.wall>ox)||(v==='back'&&pr.tag.wall<ox));
      const lc=cam; const camO=cameraFor(lc,e.x0,e.x1,Y0,Y0+vbh);
      FB.light(lc.F,lc.R,lc.D);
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
    const W=Math.max(2,Math.round(cssW*Math.min(2,window.devicePixelRatio||1))), H=Math.max(2,Math.round(W*vbh/vbw));
    if(cv.width!==W) cv.width=W; if(cv.height!==H) cv.height=H;
    if(W>bufW||H>bufH){ bufW=Math.max(W,bufW); bufH=Math.max(H,bufH); R.setSize(bufW,bufH,false); }
    const rig=rigFor(an,m,bld,F.id,H); FIGACC= sec!=null&&swings(an)? handAcc(an,sec,bld): null; pose(rig,an,poseAt(an,u),bld); FIGACC=null; if(!css) css=themeColors(); FC.value.set(css.floor);
    const cam=orbitCam(yaw,ob.cx,an), ox=ob.cx, camPos=mul3(cam.F,-1);
    // a wall between the camera and the figure is hidden so it never blocks the view
    for(const pr of rig.props) if(pr.tag){ pr.o.visible= pr.tag.zs? camPos[2]*pr.tag.zs<.35: pr.tag.side? camPos[2]<.35: !((pr.tag.wall>ox&&camPos[0]>.2)||(pr.tag.wall<ox&&camPos[0]<-.2)); }
    const camO=cameraFor(cam,-ob.hw,ob.hw,ob.y0,ob.y1);
    FB.light(cam.F,cam.R,cam.D);
    R.setViewport(0,0,W,H); R.setScissorTest(false); R.clear(); R.render(rig.scene,camO);
    const x=cv.getContext('2d'); x.clearRect(0,0,W,H); x.drawImage(R.domElement,0,bufH-H,W,H,0,0,W,H);
  };
  function vbW(vb,mode){ const E=vb.ext; return mode==='both'? (E[0].x1-E[0].x0)+10+(E[1].x1-E[1].x0): E[0].x1-E[0].x0; }
  function vbH(vb){ const p=vb.str.split(' '); return +p[3]; }
})();
