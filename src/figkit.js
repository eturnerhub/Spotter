/* ---------- gym kit ----------
   Every weight, bar, bench and machine part the figure uses, built here from a few simple shapes so they all look like one set:
   rounded edges, matte black iron, brushed steel and soft pads, lit by the same studio light as the body. No textures, no files.
   Sizes are in the figure's own units (see fig3d.js). Shapes that every clip shares are made once and kept (userData.keep). */
const KIT=(()=>{
  if(typeof THREE==='undefined'||typeof FB==='undefined'||!FB.plain) return null;
  const M={iron:FB.plain('#33343f',.30), face:FB.plain('#454755',.22), bar:FB.plain('#a4a7b6',.72), grip:FB.plain('#7f8292',.45), pad:FB.plain('#46435a',.10), padlt:FB.plain('#5a566f',.10), leg:FB.plain('#6b6c80',.38), frame:FB.plain('#565869',.34), step:FB.plain('#54516a',.08), mat:FB.plain('#3b394d',.04), wall:FB.plain('#b9b3bd',0), cable:FB.plain('#8b8ea3',.35), band:FB.plain('#e0744a',.1), rope:FB.plain('#3a3a46',.03), pin:FB.plain('#e8743f',.2), ring:FB.plain('#b98a5e',.2), wood:FB.plain('#a97f58',.15), rubber:FB.plain('#2c2d37',.06), ball:FB.plain('#4b4d61',.12)};
  const GEO={}, keep=(k,f)=>{ if(!GEO[k]){ GEO[k]=f(); GEO[k].userData.keep=1; } return GEO[k]; }, mesh=(g,m)=>new THREE.Mesh(g,m);
  // a shape turned on a lathe: pts are [radius, height] from bottom to top; hard corners stay crisp because each gets its own small bevel
  const lathe=(pts,n)=>new THREE.LatheGeometry(pts.map(p=>new THREE.Vector2(Math.max(0,p[0]),p[1])),n||40);
  const tube=(pts,r,n,s)=>new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p)),false,'centripetal'),n||48,r,s||12,false);
  // a box with rounded edges
  function rbox(w,h,d,r){ r=Math.min(r==null?1.2:r,w*.48,h*.48,d*.48); const g=new THREE.BoxGeometry(w,h,d,8,8,8), p=g.attributes.position, n=g.attributes.normal, H=[w/2,h/2,d/2], v=[0,0,0];
    // the outer rows of points make the curve, the inner ones the flat
    const map=(t,half)=>{ const a=Math.abs(t)/half, s=Math.sign(t)||1, k=a*4; return s*(k<=1? k*(half-r): half-r+r*Math.tan(Math.min(1,(k-1)/3)*Math.PI/4)); };
    for(let i=0;i<p.count;i++){ v[0]=map(p.getX(i),H[0]); v[1]=map(p.getY(i),H[1]); v[2]=map(p.getZ(i),H[2]); const c=v.map((x,j)=>Math.max(-H[j]+r,Math.min(H[j]-r,x))), q=v.map((x,j)=>x-c[j]), l=Math.hypot(...q)||1; p.setXYZ(i,c[0]+q[0]/l*r,c[1]+q[1]/l*r,c[2]+q[2]/l*r); n.setXYZ(i,q[0]/l,q[1]/l,q[2]/l); }
    return g; }
  // ---- weights: long axis along y ----
  // a round dumbbell: bevelled heads with a lighter end face, and a handle that swells a little in the middle
  function dumbbell(r){ const g=new THREE.Group(), half=r*1.25+4, pw=r*.80, i=half-pw; g.add(mesh(keep('dbh'+r,()=>lathe([[0,-i-.5],[1.12,-i-.5],[1.15,-i*.7],[1.36,0],[1.15,i*.7],[1.12,i+.5],[0,i+.5]],20)),M.bar));
    for(const s of [-1,1]){ const y=q=>s*(i+q*pw), P=[[0,y(0)],[r*.5,y(0)],[r*.86,y(.02)],[r*.97,y(.10)],[r,y(.24)],[r,y(.76)],[r*.97,y(.90)],[r*.86,y(.985)],[r*.66,y(1)],[r*.64,y(.95)]]; g.add(mesh(keep('dbw'+r+s,()=>lathe(s>0?P:P.slice().reverse(),40)),M.iron));
      const F=[[r*.66,y(.95)],[r*.3,y(.96)],[r*.26,y(1)],[0,y(1)]]; g.add(mesh(keep('dbf'+r+s,()=>lathe(s>0?F:F.slice().reverse(),32)),M.face)); }
    return g; }
  // one plate, centred on y=0: raised rim, dished face, steel hub
  const plate=(r,th,k)=>{ const g=new THREE.Group(), h=th/2, d=h*.62; g.add(mesh(keep('pl'+r+'|'+th,()=>lathe([[r*.18,-h],[r*.30,-h],[r*.34,-d],[r*.74,-d],[r*.80,-h],[r*.95,-h],[r*.99,-h*.7],[r,-h*.3],[r,h*.3],[r*.99,h*.7],[r*.95,h],[r*.80,h],[r*.74,d],[r*.34,d],[r*.30,h],[r*.18,h]],48)),M.iron)); g.add(mesh(keep('ph'+r+'|'+th,()=>lathe([[0,-h*1.12],[r*.19,-h*1.12],[r*.19,h*1.12],[0,h*1.12]],24)),M.bar)); return g; };
  // a loaded barbell: thin shaft, thick sleeves, a big and a small plate each side and a clip
  function barbell(sp){ const g=new THREE.Group(), H=sp.half, R=sp.size, sl=H-(R>12? 13: 11); g.add(mesh(keep('bs'+H,()=>new THREE.CylinderGeometry(1.15,1.15,2*sl,18)),M.bar));
    for(const s of [-1,1]){ const at=(o,y)=>{ o.position.y=s*y; g.add(o); }; at(mesh(keep('sl'+(H-sl),()=>new THREE.CylinderGeometry(1.75,1.75,H-sl,18)),M.bar),(H+sl)/2); at(mesh(keep('co',()=>lathe([[0,-.8],[2.5,-.8],[2.7,-.5],[2.7,.5],[2.5,.8],[0,.8]],22)),M.bar),sl+.4); at(plate(R,3.1),sl+3.0); at(plate(R*.72,2.5),sl+6.0); at(mesh(keep('cl',()=>lathe([[0,-.9],[2.5,-.9],[2.6,-.6],[2.6,.6],[2.5,.9],[0,.9]],22)),M.pin),sl+8.4); }
    return g; }
  // the cambered bar for curls: same ends, and a shaft with the shallow W the hands sit on
  function ezbar(sp){ const g=barbell(sp), sl=sp.half-11, y=[0,5,11,17,22,sl]; g.children[0].geometry=keep('ez'+sp.half,()=>{ const x=[1.3,1.3,-1.3,1.0,0,0], P=[]; for(let i=5;i>0;i--) P.push([x[i],-y[i],0]); for(let i=0;i<6;i++) P.push([x[i],y[i],0]); return tube(P,1.2,80,12); }); return g; }
  // a cable handle, and the long lat bar with its turned-down ends
  function handle(sp){ const g=new THREE.Group(), H=sp.half; if(H>30) g.add(mesh(keep('lat'+H,()=>tube([[0,-H,-3.4],[0,-H+6,-1.2],[0,-H+11,0],[0,-H/2,0],[0,0,0],[0,H/2,0],[0,H-11,0],[0,H-6,-1.2],[0,H,-3.4]],1.15,70,12)),M.bar));
    else g.add(mesh(keep('hd'+H,()=>lathe([[0,-H],[1.2,-H],[1.5,-H+.5],[1.5,-H+1.2],[1.15,-H+1.7],[1.3,0],[1.15,H-1.7],[1.5,H-1.2],[1.5,H-.5],[1.2,H],[0,H]],18)),M.grip)); return g; }
  // a kettlebell: a ball with a flat foot, shoulders rising into a handle wide enough for two hands. y is up through the handle, the handle runs along x
  function kettlebell(r){ const g=new THREE.Group(), k=r/8.2, B=[[0,-7.1],[4.4,-7.1],[5.0,-6.9]]; for(let a=-52;a<=52;a+=8) B.push([8.2*Math.cos(a*Math.PI/180),8.2*Math.sin(a*Math.PI/180)]); B.push([4.4,7.0],[3.2,7.5],[0,7.7]);
    const b=mesh(keep('kb',()=>lathe(B,40)),M.iron), h=mesh(keep('kbh',()=>tube([[-3.7,5.2,0],[-5.0,7.6,0],[-5.3,9.6,0],[-4.2,11.3,0],[-1.6,11.95,0],[1.6,11.95,0],[4.2,11.3,0],[5.3,9.6,0],[5.0,7.6,0],[3.7,5.2,0]],1.2,60,12)),M.grip), c=mesh(keep('kbc',()=>lathe([[8.24*Math.cos(.11),-.9],[8.3,-.7],[8.3,.7],[8.24*Math.cos(.11),.9]],40)),M.pin); g.add(b,h,c); g.scale.setScalar(k); return g; }
  const roller=(r,H)=>mesh(keep('ro'+r+'|'+H,()=>lathe([[0,-H],[r*.62,-H],[r*.9,-H+r*.12],[r,-H+r*.45],[r,H-r*.45],[r*.9,H-r*.12],[r*.62,H],[0,H]],26)),M.pad);
  // straight parts drawn between two points: one unit long from y=0 to y=1, stretched to fit
  function rod(kind,r,len){ const L=Math.max(1,len||10); if(kind==='plate') return lathe([[r*.2,0],[r*.3,0],[r*.36,.2],[r*.74,.2],[r*.8,0],[r*.95,0],[r,.18],[r,.82],[r*.95,1],[r*.8,1],[r*.74,.8],[r*.36,.8],[r*.3,1],[r*.2,1]],40);
    if(kind==='pad'){ const e=Math.min(.3,r*.5/L); return lathe([[0,0],[r*.62,0],[r*.9,e*.3],[r,e],[r,1-e],[r*.9,1-e*.3],[r*.62,1],[0,1]],22); }
    const g=new THREE.CylinderGeometry(r,r,1,kind==='bar'?16:8); g.translate(0,.5,0); return g; }
  /* ---- benches, machines and frames: put(mesh, where, tag) adds one part; where is in rig units (y down) ---- */
  const wheel=put=>(x,y,z,tag)=>{ const o=mesh(keep('wh',()=>lathe([[0,-1.4],[3.4,-1.4],[3.7,-1.1],[3.0,-.35],[3.0,.35],[3.7,1.1],[3.4,1.4],[0,1.4]],26)),M.grip), h=mesh(keep('whc',()=>new THREE.CylinderGeometry(1.1,1.1,3.6,14)),M.bar); for(const q of [o,h]){ q.rotation.x=Math.PI/2; put(q,[x,y,z],tag); } };
  function legsX(put,x0,x1,top,floor,w,tag){ const cx=(x0+x1)/2, len=x1-x0, inset=Math.min(9,len*.2); put(mesh(rbox(len-inset*1.2,3.4,4.6,.9),M.frame),[cx,top+1.7,0],tag); for(const x of [x0+inset,x1-inset]){ put(mesh(rbox(3.6,floor-top-3,4.2,.9),M.frame),[x,(top+3+floor-1)/2,0],tag); put(mesh(rbox(4.6,2.6,w,1.1),M.leg),[x,floor-1.3,0],tag); } }
  const kit={
    bench(put,p,BT,GY){ put(mesh(rbox(p.w,6.6,26,2.6),M.pad),[p.x+p.w/2,BT+3.3,0]); put(mesh(rbox(p.w-3,1.6,23,.7),M.mat),[p.x+p.w/2,BT+7.1,0]); legsX(put,p.x+2,p.x+p.w-2,BT+7.6,GY,24); },
    benchEnd(put,p,BT,GY){ const cx=p.x+p.w/2; put(mesh(rbox(p.w,6.6,92,2.6),M.pad),[cx,BT+3.3,0]); put(mesh(rbox(p.w-3,1.6,89,.7),M.mat),[cx,BT+7.1,0]); put(mesh(rbox(4.6,3.4,74,.9),M.frame),[cx,BT+9.3,0]); for(const z of [-30,30]){ put(mesh(rbox(4.2,GY-BT-11,3.6,.9),M.frame),[cx,(BT+11+GY-1)/2,z]); put(mesh(rbox(p.w,2.6,4.6,1.1),M.leg),[cx,GY-1.3,z]); } },
    step(put,p,GY){ const cx=p.x+p.w/2, h=p.h; if(h>5){ put(mesh(rbox(p.w,h-1.6,30,1.6),M.step),[cx,GY-(h-1.6)/2,0]); put(mesh(rbox(p.w-1.6,2.4,28.6,.9),M.mat),[cx,GY-h+1.2,0]); } else put(mesh(rbox(p.w,h,30,1),M.step),[cx,GY-h/2,0]); },
    tilt(place,put,p,g,GY){ const o=mesh(rbox(g.len,g.th,2*g.d,Math.min(2.6,g.th*.42)),p.m==='leg'?M.leg:M.pad); place(o,g); for(const q of g.posts){ const h=GY-q[1]; put(mesh(rbox(4.2,h+3,4.6,.9),M.frame),[q[0],(q[1]+GY)/2-1.5,q[2]]); if(h>8) put(mesh(rbox(4.8,2.6,Math.max(12,g.d*1.7),1.1),M.leg),[q[0],GY-1.3,q[2]]); } },
    block(put,p,tag){ const thin=p.w<=5&&(p.d||13)<=3||p.h<=6&&p.w<=9, m= thin? M.frame: p.h>70&&p.w<=14? M.frame: M.pad; put(mesh(rbox(p.w,p.h,2*(p.d||13),thin? .9: 1.8),m),[p.x+p.w/2,p.y+p.h/2,p.z||0],tag); if(thin&&p.h>60) put(mesh(rbox(p.w+9,2.6,2*(p.d||13)+3,1.1),M.leg),[p.x+p.w/2,p.y+p.h-1.3,p.z||0],tag); },
    // a cable tower: two guide posts, a stack of plates with its pin, cross pieces, and the pulley on its carriage
    tower(put,p,GY,tag){ const z=p.z||0, top=p.top==null?22:p.top, H=GY-top, x=p.x; for(const s of [-1,1]) put(mesh(rbox(3.6,H,3.2,.9),M.frame),[x,(top+GY)/2,z+s*8.2],tag);
      put(mesh(rbox(6.4,4.2,22,1.2),M.leg),[x,top+2.1,z],tag); put(mesh(rbox(13,3,23,1.2),M.leg),[x,GY-1.5,z],tag); const n=11, h=3.1; for(let i=0;i<n;i++) put(mesh(keep('stk',()=>rbox(7.4,2.8,12,.7)),i===6?M.face:M.iron),[x,GY-5-i*h,z],tag); put(mesh(keep('sr',()=>new THREE.CylinderGeometry(.55,.55,1,8)),M.bar),[x,(top+GY-5-n*h)/2,z],tag,[1,GY-5-n*h-top,1]); put(mesh(keep('pn',()=>rbox(2.4,1.3,2.4,.5)),M.pin),[x-4.2,GY-5-6*h,z],tag);
      put(mesh(rbox(5.6,7,14.4,1.2),M.leg),[x,p.y,z],tag); wheel(put)(x-(z? 0: Math.sign(x-118))*3.4,p.y,z? z-Math.sign(z)*8.6: 0,tag); },
    pulley(put,p){ wheel(put)(p.x,p.y,0); put(mesh(rbox(2,9,4.6,.8),M.leg),[p.x,p.y-4.6,0]); },
    // parallettes: a short grip on two feet, running front to back (p: x centre, z, h height, w length)
    plet(put,p,GY){ const y=GY-p.h, L=p.w||26, bar=mesh(new THREE.CylinderGeometry(1.35,1.35,L,16),M.wood); bar.rotation.z=Math.PI/2; put(bar,[p.x,y,p.z]); for(const s of [-1,1]){ put(mesh(rbox(2.4,p.h,2.6,.8),M.frame),[p.x+s*(L/2-3),y+p.h/2,p.z]); put(mesh(rbox(3,2,12,.8),M.leg),[p.x+s*(L/2-3),GY-1,p.z]); } },
    // dip bars: two rails front to back on posts, out of the way of the legs
    dips(put,p,GY){ const L=p.w||46; for(const s of [-1,1]){ const z=s*(p.z||25), r=mesh(new THREE.CylinderGeometry(1.5,1.5,L,18),M.bar), g=mesh(new THREE.CylinderGeometry(1.72,1.72,17,18),M.grip); for(const q of [r,g]) q.rotation.z=Math.PI/2; put(r,[p.x,p.y,z]); put(g,[p.x+2,p.y,z]); const x=p.x-L/2+1.6; put(mesh(rbox(3.4,GY-p.y+2,3.4,.9),M.frame),[x,(p.y-2+GY)/2,z*1.02],{at:[x,z],r:0}); put(mesh(rbox(26,2.6,4.4,1.1),M.leg),[x+9,GY-1.3,z*1.02]); } put(mesh(rbox(3.4,3.4,2*(p.z||25),.9),M.frame),[p.x-L/2+1.6,GY-26,0]); },
    // a barre: one wooden rail on two posts, running front to back beside the body
    barre(put,p,GY){ const L=p.w||120; if(p.ax==='z'){ const o=mesh(new THREE.CylinderGeometry(1.7,1.7,L,18),M.wood); o.rotation.x=Math.PI/2; put(o,[p.x,p.y,0]); for(const s of [-1,1]){ const z=s*(L/2-9); put(mesh(rbox(3,GY-p.y,3,.9),M.frame),[p.x,(p.y+GY)/2,z]); put(mesh(rbox(26,2.6,4,1.1),M.leg),[p.x,GY-1.3,z]); } return; }
      const o=mesh(new THREE.CylinderGeometry(1.7,1.7,L,18),M.wood); o.rotation.z=Math.PI/2; put(o,[p.x,p.y,p.z]); for(const s of [-1,1]){ const x=p.x+s*(L/2-9); put(mesh(rbox(3,GY-p.y,3,.9),M.frame),[x,(p.y+GY)/2,p.z],{at:[x,p.z],r:0}); put(mesh(rbox(4,2.6,26,1.1),M.leg),[x,GY-1.3,p.z]); } },
    // a sturdy box for jumps and steps, with a rubber top
    box(put,p,GY){ const cx=p.x+p.w/2, d=p.d||20; put(mesh(rbox(p.w,p.h-2,2*d,1.6),M.wood),[cx,GY-(p.h-2)/2,p.z||0]); put(mesh(rbox(p.w+.8,2.4,2*d+.8,.9),M.rubber),[cx,GY-p.h+1.2,p.z||0]); },
    // a thin mat under knees, back or head
    mat(put,p,GY){ put(mesh(rbox(p.w,1.8,2*(p.d||22),.8),M.mat),[p.x+p.w/2,GY-.5,p.z||0]); },
    // an upright post, for anchors and for holding on to
    post(put,p,GY){ const top=p.top==null?14:p.top, h=GY-top; put(mesh(rbox(3.8,h,3.8,1),M.frame),[p.x,(top+GY)/2,p.z||0],{at:[p.x,p.z||0],r:2}); put(mesh(rbox(20,2.8,20,1.2),M.leg),[p.x,GY-1.4,p.z||0],{at:[p.x,p.z||0],r:2}); if(p.y!=null) put(mesh(keep('ank',()=>rbox(5.6,4,5.6,1)),M.pin),[p.x,p.y,p.z||0],{at:[p.x,p.z||0],r:2}); },
    // a pull-up bar hung from two short arms, with darker grips where the hands go
    pullbar(put,p){ const c=(y,r,h,z,m)=>{ const o=mesh(new THREE.CylinderGeometry(r,r,h,18),m); o.rotation.x=Math.PI/2; put(o,[p.x,y,z]); }; const L=p.len||42; c(p.y,1.3,2*L,0,M.bar); for(const s of [-1,1]){ c(p.y,1.5,17,s*(L>46? L-13: 22),M.grip); put(mesh(rbox(3.6,19,3.4,1),M.frame),[p.x,p.y-7.6,s*(L+.4)]); put(mesh(rbox(9,2.6,6,1),M.leg),[p.x,p.y-16.2,s*(L+.4)]); } }
  };
  const ringGeo=()=>keep('rng',()=>new THREE.TorusGeometry(4.7,1.0,12,40));
  return Object.assign(kit,{M,ringGeo,rbox,lathe,tube,dumbbell,barbell,ezbar,handle,kettlebell,plate,roller,rod}); })();
