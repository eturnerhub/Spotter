/* ---------- gym kit ----------
   Every weight, bar, bench and machine part the figure uses, built here from a few simple shapes so they all look like one set:
   rounded edges, matte black iron, brushed steel and soft pads, lit by the same studio light as the body. No textures, no files.
   Sizes are in the figure's own units (see fig3d.js). Shapes that every clip shares are made once and kept (userData.keep). */
const KIT=(()=>{
  if(typeof THREE==='undefined'||typeof FB==='undefined'||!FB.plain) return null;
  const M={iron:FB.plain('#33343f',.30), face:FB.plain('#454755',.22), bar:FB.plain('#a4a7b6',.72), grip:FB.plain('#7f8292',.45), pad:FB.plain('#46435a',.10), padlt:FB.plain('#5a566f',.10), leg:FB.plain('#6b6c80',.38), frame:FB.plain('#565869',.34), step:FB.plain('#54516a',.08), mat:FB.plain('#3b394d',.04), wall:FB.plain('#b9b3bd',0), cable:FB.plain('#8b8ea3',.35), band:FB.plain('#e0744a',.1), rope:FB.plain('#6d6878',.03), pin:FB.plain('#e8743f',.2), ring:FB.plain('#b98a5e',.2), wood:FB.plain('#a97f58',.15), rubber:FB.plain('#2c2d37',.06), ball:FB.plain('#4b4d61',.12)};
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
  const ball=r=>{ const g=new THREE.Group(); g.add(mesh(keep('ba'+r,()=>new THREE.SphereGeometry(r,36,24)),M.ball)); const a=mesh(keep('bs2'+r,()=>new THREE.TorusGeometry(r*.995,.22,6,48)),M.pin), b=mesh(a.geometry,M.rubber); a.rotation.x=Math.PI/2; b.rotation.y=Math.PI/2; g.add(a,b); return g; };
  const bag=(r,H)=>{ const g=new THREE.Group(); g.add(mesh(keep('bag',()=>lathe([[0,-H],[r*.55,-H+.2],[r*.88,-H+1.6],[r,-H+4.5],[r*1.02,-H*.3],[r*.99,H*.3],[r,H-4.5],[r*.88,H-1.6],[r*.55,H-.2],[0,H]],30)),M.ball)); for(const s of [-1,1]) g.add((o=>{ o.position.y=s*H*.55; return o; })(mesh(keep('bgs',()=>lathe([[r*.98,-1.3],[r*1.05,-1],[r*1.05,1],[r*.98,1.3]],30)),M.rubber))); return g; };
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
    /* cardio machines (h: how high the running surface is, up: its slope in degrees) */
    treadmill(put,p,GY){ const u=(p.up||0)*Math.PI/180, cx=p.x, h=p.h||9, L=p.w||128, D=20, at=(dx,dy,z)=>[cx+dx*Math.cos(u)+dy*Math.sin(u), GY-h-dx*Math.sin(u)+dy*Math.cos(u), z], tip=(o,dx,dy,z)=>{ o.rotation.z=u; put(o,at(dx,dy,z)); };
      tip(mesh(rbox(L,2.2,2*D-7,.8),M.rubber),0,1.1,0); for(const s of [-1,1]) tip(mesh(rbox(L+4,4.6,5,1.4),M.frame),0,1.6,s*D); tip(mesh(rbox(16,6.5,2*D+3,2),M.leg),L/2-4,1,0); for(const e of [-1,1]) tip(mesh(new THREE.CylinderGeometry(2,2,2*D-7,18).rotateX(Math.PI/2),M.grip),e*(L/2-1),1.6,0);
      const X=cx+L/2-9, top=p.top||74, by=GY-h-(L/2-9)*Math.sin(u); for(const s of [-1,1]){ put(mesh(rbox(4,by-top,4,1.2),M.frame),[X,(by+top)/2,s*(D+.5)]); put(mesh(new THREE.CylinderGeometry(1.5,1.5,30,16).rotateZ(Math.PI/2),M.grip),[X-14,top+16,s*(D+.5)]); } put(mesh(rbox(5,16,2*D+4,2),M.leg),[X+1,top+2,0]); put(mesh(rbox(1.2,10,26,.5),M.pin),[X-2.2,top+1,0]); },
    // the climbing frame of a stair machine: a low base, side panels and rails; the two steps move with the feet
    stairs(put,p,GY){ const x=p.x; put(mesh(rbox(92,5,46,2),M.leg),[x,GY-2.5,0]); for(const s of [-1,1]){ put(mesh(rbox(58,40,4,3),M.frame),[x+16,GY-24,s*25]); put(mesh(new THREE.CylinderGeometry(1.5,1.5,60,16).rotateZ(Math.PI/2),M.grip),[x+12,p.y||62,s*25]); put(mesh(rbox(3.6,GY-42-(p.y||62),3.6,1.1),M.frame),[x+36,((p.y||62)+GY-42)/2,s*25]); } put(mesh(rbox(5,18,48,2),M.leg),[x+45,(p.y||62)-8,0]); put(mesh(rbox(1.2,10,26,.5),M.pin),[x+42,(p.y||62)-9,0]); put(mesh(rbox(3.6,GY-40-(p.y||62),8,1.1),M.frame),[x+45,((p.y||62)+GY-40)/2,0]); },
    // the fixed frame of an elliptical or a fan bike: base, front housing with its wheel or fan, and a post with a console
    cardio(put,p,GY){ const x=p.x, R=p.r||19; put(mesh(rbox(p.w||110,4,7,1.6),M.frame),[x-(p.w||110)/2+R,GY-2.6,0]); for(const e of [0,1]) put(mesh(rbox(5.4,3,34,1.3),M.leg),[x+R-3-e*((p.w||110)-6),GY-1.5,0]); const y=GY-R-5; put(mesh(new THREE.CylinderGeometry(R,R,7,48).rotateX(Math.PI/2),M.iron),[x,y,0]); put(mesh(new THREE.TorusGeometry(R,1.1,10,56),M.grip),[x,y,0]); if(p.fan) for(let i=0;i<8;i++){ const o=mesh(keep('fan'+R,()=>rbox(R*1.8,2.6,8.4,.6)),M.face); o.rotation.z=i*Math.PI/8; put(o,[x,y,0]); } put(mesh(new THREE.CylinderGeometry(R*.3,R*.3,9,28).rotateX(Math.PI/2),M.pin),[x,y,0]);
      const t=p.top||62; put(mesh(rbox(4.4,y-t,4.8,1.3),M.frame),[x-2,(y+t)/2,0]); put(mesh(rbox(3.4,12,20,1.6),M.leg),[x-3,t-3,0]); },
    seat(put,p,GY){ put(mesh(rbox(p.w||24,5,p.d||17,2.3),M.pad),[p.x,p.y+2.5,0]); put(mesh(rbox(4,GY-p.y-7,4.4,1.1),M.frame),[p.x+(p.dx||0),(p.y+5+GY-3)/2,0]); },
    // a ski trainer: a tall column on a base, with the cords coming out of its top
    ski(put,p,GY){ const x=p.x; put(mesh(rbox(11,GY+10,15,2.4),M.frame),[x,(GY-10)/2,0]); put(mesh(rbox(64,3.4,40,1.6),M.leg),[x-14,GY-1.7,0]); put(mesh(rbox(13,15,24,3),M.iron),[x-1,-4,0]); put(mesh(rbox(2,13,17,.8),M.leg),[x-6.4,62,0]); put(mesh(rbox(1,8,12,.4),M.pin),[x-7.6,61,0]); },
    // a turf sled: two runners, a deck with plates on its post, and the two uprights to push on
    sled(put,p,GY){ const x=p.x; for(const s of [-1,1]){ put(mesh(rbox(66,3,6,1.4),M.leg),[x+18,GY-1.6,s*19]); put(mesh(new THREE.CylinderGeometry(1.7,1.7,GY-12-(p.y||62),18),M.bar),[x,(GY-12+(p.y||62))/2,s*19]); put(mesh(new THREE.CylinderGeometry(2,2,20,18),M.grip),[x,(p.y||62)+12,s*19]); } put(mesh(rbox(46,3,40,1.2),M.frame),[x+18,GY-6,0]); put(mesh(rbox(5,8,42,1.4),M.frame),[x,GY-9,0]); put(mesh(new THREE.CylinderGeometry(1.7,1.7,28,16),M.bar),[x+22,GY-21,0]); for(let i=0;i<3;i++){ const g=plate(i<2?15:12,4.2); put(g,[x+22,GY-10-i*4.4,0]); } },
    // a pull-up bar hung from two short arms, with darker grips where the hands go
    pullbar(put,p){ const c=(y,r,h,z,m)=>{ const o=mesh(new THREE.CylinderGeometry(r,r,h,18),m); o.rotation.x=Math.PI/2; put(o,[p.x,y,z]); }; const L=p.len||42; c(p.y,1.3,2*L,0,M.bar); for(const s of [-1,1]){ c(p.y,1.5,17,s*(L>46? L-13: 22),M.grip); put(mesh(rbox(3.6,19,3.4,1),M.frame),[p.x,p.y-7.6,s*(L+.4)]); put(mesh(rbox(9,2.6,6,1),M.leg),[p.x,p.y-16.2,s*(L+.4)]); } }
  };
  const ringGeo=()=>keep('rng',()=>new THREE.TorusGeometry(4.7,1.0,12,40));
  return Object.assign(kit,{M,ringGeo,rbox,lathe,tube,dumbbell,barbell,ezbar,handle,kettlebell,plate,roller,rod,ball,bag}); })();
