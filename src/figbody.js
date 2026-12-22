/* ---------- the body itself ----------
   One seamless figure, sculpted in code. Every muscle, bone and pad of the body is a simple rounded shape; they are melted
   together into a single skin (a distance field), which is turned into a mesh once per build. A shader then bends that mesh
   with the skeleton from fig3d.js, so shoulders, hips, elbows and knees stay one continuous surface in every pose.
   The same shapes say which muscle each patch of skin belongs to, so muscles light up on their real outline.
   Model space: x across (+ the figure's left, the far side), y up from the hip joints, z toward the front. The arms rest
   45 degrees out and the legs 10 degrees apart. No files, textures or downloads: it is all built from the numbers below. */
const FB={};
(function(){
  const S2=Math.SQRT1_2, AD=[S2,-S2,0], AO=[S2,S2,0], LG=rad(10), LD=[Math.sin(LG),-Math.cos(LG),0], LO=[Math.cos(LG),Math.sin(LG),0], Zf=[0,0,1];
  FB.MUS=['chest','front_delts','side_delts','rear_delts','biceps','triceps','forearms','abs','obliques','lats','upper_back','traps','lower_back','glutes','quads','hamstrings','adductors','calves'];
  const GI=Object.fromEntries(FB.MUS.map((k,i)=>[k,i])), NG=FB.MUS.length;
  const mixn=(a,b,t)=>a+(b-a)*t, clp=(x,a,b)=>x<a?a:x>b?b:x, ss=(a,b,x)=>{ x=clp((x-a)/(b-a),0,1); return x*x*(3-2*x); };

  /* ---- the sculpt: a list of rounded shapes for one body ---- */
  // the numbers a body is made from: muscle by area and fat (0 is the average build the poses were made for), frame and sex
  function paramsOf(bld){ const m=bld.mus||{}, g=k=>clp((m[k]==null?.5:m[k])-.5,-.9,1), f=bld.f?1:0, fl=clp((bld.mus? bld.fat: .3)-.3,-.34,1.4);
    const P={f,fl,fp:Math.max(0,fl),arms:g('arms'),sh:g('sh'),chest:g('chest'),back:g('back'),core:g('core'),glutes:g('glutes'),legs:g('legs'),calves:g('calves'),belly:bld.belly||1,hips:bld.hips||1,shF:bld.shF||1,hpF:bld.hpF||1};
    const av=(P.arms+P.sh+P.chest+P.back+P.core+P.glutes+P.legs+P.calves)/8;
    P.def=clp((.82-1.0*fl)*(1+.35*av),.08,1.05)*(f?.72:1);                                         // how crisply the muscles separate
    const bwS=(1.08+.09*P.sh+.05*P.back+.06*P.fp)*P.shF; P.SW= bld.mus? (17.2*bwS+.6)*(f?.91:1): (17.2*bld.bw+.6)*(f?.91:1); P.HW=7.6*(bld.bw||1.08)*(f?1.07:1)*P.hpF;
    P.bw=bld.bw||1.08; return P; }
  function sculpt(P){
    const prims=[], {f,fl,fp,def}=P, K=k=>k*(1.75-.55*def+.5*fp);                                    // softer blends on a softer body
    // E: an egg. c centre, r [half length, half width, half depth], u its long axis, n the way its depth faces, k how softly it melts in
    // C: a tapered rod from a to b. g: the muscle it belongs to. cut: carve it out instead
    const E=(c,r,o)=>{ o=o||{}; const u=nrm3(o.u||[0,1,0]); let n=orth3(o.n||Zf,u); n=nrm3(len3(n)<1e-3? orth3([1,0,0],u): n); const w=cross3(u,n); prims.push({t:0,c,r,u,n,w,k:o.k==null?3:o.k,g:o.g?GI[o.g]:-1,tau:o.tau||0,box:o.box?1:0,pr:o.pr||[1,1],np:o.np?1:0,z:o.z||'t',B:Math.max(...r),q:c,only:o.only?1:0}); };
    const C=(a,b,ra,rb,o)=>{ o=o||{}; prims.push({t:1,a,b,ra,rb,k:o.k==null?3:o.k,g:o.g?GI[o.g]:-1,tau:o.tau||0,np:o.np?1:0,z:o.z||'t',B:len3(sub3(b,a))/2+Math.max(ra,rb),q:lerp3(a,b,.5)}); };
    const mb=P.back, mc=P.chest, mo=P.core, mg=P.glutes, SWr=P.SW/19.18, HWr=P.HW/8.21;
    const chW=(1+.05*mb+.03*mc+.05*fp)*(.45+.55*SWr)*(f?.9:1), waW=(1+.2*fl+.03*mo)*(f?.9:1), hpW=(.4+.6*HWr)*(1+.09*fl*P.hips)*(f?1.05:1), dp=1+.05*mc+.07*fp;
    /* trunk */
    E([0,33.5,-.4],[17.5,13.2*chW,8.6*dp],{k:4});                                                    // rib cage
    E([0,43.2,-1.6],[7.4,15.2*(.3+.7*SWr)*(f?.95:1),6.2],{k:4,u:[0,1,0]});                            // shoulder girdle
    E([0,18,-.1],[17,10.1*waW,7.2*(1+.13*fl)],{k:6});                                                  // waist
    E([0,1.2,-.6],[11.5,12.1*hpW,7.7*(1+.07*fl)],{k:6}); E([0,10.5,-.4],[12,10.7*(waW+hpW)/2,7.2*(1+.1*fl)],{k:7});                                              // pelvis
    E([0,-4.0,1.4+.6*fp],[6.2,6*hpW,5.4+.8*fp],{k:5+2*fp});                                                          // between the legs
    if(fl>0){ E([0,15.5-2*fp,1.2+4.2*fp*P.belly],[12+3*fp,(9.2+4.5*fp)*waW,(6.2+4.4*fp*P.belly)],{k:6});   // belly
      E([9.4*waW+1.2*fp,11.5,-1],[8+2*fp,2.6+3.4*fp,5.2+2.8*fp],{k:6}); }                                // sides of the waist
    E([P.SW*.74,45.2,-.2],[6,5.6,5.3],{k:4.5});                                                      // where the arm grows out of the chest
    // chest
    { const s=1+.2*mc, th=(f?2.4:3.0)*(1+.4*mc);
      E([7.5*chW,37.6,5.35*dp+.3],[5.7*s,7.9*chW,th],{u:[-.16,1,.14],n:[.34,.06,1],k:K(1.4),g:'chest',tau:.75});
      E([8.9*chW,42.4,3.6*dp],[4.2*s,6.6*chW,2.7*(1+.3*mc)],{u:[-.5,1,-.2],n:[.32,.4,1],k:K(2.2),g:'chest',tau:.7});
      E([13.0*chW,41.0,2.3],[6,3.6,3.2],{u:[.8,.5,-.1],n:[.4,.1,1],k:K(2.2),g:'chest',tau:.3}); }  // toward the arm
    if(f){ E([6.7*chW,34.4-1.1*fp,5.6+.6*fp],[5.0*(1+.2*fp),5.3*(1+.2*fp),4.7*(1+.28*fp)],{u:[-.1,1,.12],n:[.26,-.12,1],k:3.6}); E([6.4*chW,38.5,4.4],[6.5,4.8,3.6],{u:[-.05,1,-.25],n:[.2,.2,1],k:4}); }
    C([2.6,48.6,2.9],[P.SW*.8,50.2,.3],1.15,1.3,{k:2.6});                                           // collarbone
    // back
    { const s=1+.24*mb;
      E([10.5*chW,31.5,-3.2],[14.5,3.7*s,5.0*s],{u:[.27,1,.05],n:[.55,0,-1],k:K(2.6),g:'lats',tau:.75});                       // lats: from under the arm to the waist
      E([6.9*chW,24.5,-5.7],[13,4.4*s,2.6*s],{u:[.42,1,.1],n:[.25,0,-1],k:K(2.2),g:'lats',tau:.6});
      E([8.9*chW,39.4,-6.3],[6.2,4.5,2.9*s],{u:[.12,1,0],n:[.32,.1,-1],k:K(2.6),g:'upper_back',tau:.55});                   // shoulder blade and what covers it
      E([12.2*chW,41.2,-4.6],[3.4,4.6,3.2*s],{u:[-.6,1,0],n:[.6,.1,-1],k:K(2.8),g:'upper_back',tau:.4});
      E([3.7,41.5,-6.9],[9.2,3.7,2.5*s],{u:[.34,1,.1],n:[.12,.05,-1],k:K(2.2),g:'traps',tau:.6});                            // mid trapezius
      E([2.5,31.5,-7.4],[8,2.1,1.9],{u:[.16,1,0],n:[.1,0,-1],k:K(2),g:'traps',tau:.35});
      const tr=3.1*(1+.35*mb+.12*fl)*(f?.85:1); C([3.4,53.6,-2.6],[P.SW*.74,49.6,-2.6],tr,2.7,{k:4.4,g:'traps',tau:1.1}); C([3.0,58.5,-3],[4.2,52.5,-3.4],2.5,tr,{k:2.6,g:'traps',tau:.55});
      C([2.7,3.5,-6.4],[2.5,17,-6.2],2.5*(1+.15*mb),2.7*(1+.15*mb),{k:K(1.8),g:'lower_back',tau:1.5}); C([2.5,17,-6.2],[2.5,31,-7],2.6,1.9,{k:K(1.8),g:'lower_back',tau:1.2}); }
    // front of the waist
    { const a=clp(def*(1+.6*mo),0,1.3), th=(1.35+.35*a)*(1+.2*mo), egg=(y,cy,ry,cz,rz)=>{ const q=(y-cy)/ry; return Math.abs(q)<1? cz+rz*Math.sqrt(1-q*q): 0; };
      // how far forward the front of the waist is at each height, so the abs lie on it at any size
      const zf=y=>Math.max(egg(y,18,17,-.1,7.2*(1+.13*fl)), fl>0? egg(y,15.5-2*fp,12+3*fp,1.2+4.2*fp*P.belly,6.2+4.4*fp*P.belly): 0, egg(y,33.5,17.5,-.4,8.6*dp)*.985), flat=clp(1-fp*2.2,0,1), z0=zf(16);
      if(flat>.45) E([3.0,15.5,z0-.75-(1-flat)],[17.5,3.3,th+.25],{n:[.12,0,1],k:K(1.8)});
      const rows=[[28.4,2.6,2.9,-.75],[23.1,2.5,2.95,-.22],[17.7,2.55,2.95,-.02],[10.0,5.2,2.85,-.12]];
      for(const [y,h,w,dz] of rows){ if(flat>.45) E([3.0,y,zf(y)+dz*.4-.6-(1-flat)*1.2],[h+.2,w+.15,th+.55],{n:[.14,0,1],k:K(1.15)}); E([3.02,y,zf(y)-1],[h-.15,2.62,5+4*fp],{n:[.14,0,1],g:'abs',only:1,box:1}); }
      E([8.3*waW,16.5,1.6*(1+.2*fp)],[12.5,2.9,4.6*(1+.1*fl)],{u:[-.02,1,0],n:[.75,0,1],k:K(3.6),g:'obliques',pr:[.84,1.12]});
      if(def>.86) for(let i=0;i<3;i++) E([11.6*chW-i*.75,31.2-i*4.0,3.2-i*.1],[3.0,1.5,1.2+1.2*(def-.86)],{u:[.75,.35,-.75],n:[.8,0,.7],k:K(2.2)}); }
    // seat and hips
    { const s=1+.2*mg+.16*fl*P.hips, gx=(f?6.9:6.5)*hpW;
      E([gx,-2.2,-5.2-.35*mg],[7.3*s,6.3*s,5.5*(1+.3*mg+.2*fl*P.hips)*(f?1.08:1)],{u:[.22,1,0],n:[.3,-.05,-1],k:K(1.7),g:'glutes',tau:.95});
      E([9.9*hpW,4.4,-2.7],[7.2,3.4*s,4.6*s],{u:[-.16,1,0],n:[.8,0,-.6],k:K(3.4),g:'glutes',tau:.35}); }
    /* neck and head */
    C([0,48,-2.2],[0,62,-.9],(4.75+.5*mb+.6*fp)*(f?.84:1),(4.3+.4*mb+.6*fp)*(f?.84:1),{k:2.6,z:'h'});
    C([1.3,50.0,2.5],[4.0,61.8,-2.2],.95,1.3,{k:1.9,z:'h'});
    { const h=f?.955:1, Y=y=>58.3+(y-58.3)*h, X=x=>x*h;                                              // a plain mannequin head: skull, jaw, the faintest face
      E([0,Y(70.0),-.9],[7.5*h,7.0*h,8.2*h],{k:1.5,z:'h'}); E([0,Y(66.8),-3.2],[6.0*h,5.6*h,5.2*h],{k:3.5,z:'h'});       // skull, and where it meets the neck
      E([0,Y(67.2),1.9*h],[8.8*h,6.35*h,6.5*h],{u:[0,1,.05],k:3,z:'h'});                                       // face: one smooth plane from brow to chin
      E([0,Y(62.6),1.3*h],[4.0*h,4.4*h,5.0*h],{k:4,z:'h'}); E([0,Y(60.9),4.1*h],[2.6*h,2.7*h,2.7*h],{k:4,z:'h'}); }      // jaw and chin
    /* arm: along the bone (d), outward (o) and front (z) */
    { const J=[P.SW,47.4,-.6], A=(d,o,z)=>[J[0]+AD[0]*d+AO[0]*o, J[1]+AD[1]*d+AO[1]*o, J[2]+.6+z-.6*0], ma=P.arms, ms=P.sh, sF=f?.88:1, fa=1.25*fl, big=(1+.26*ma)*sF, bd=(1+.24*ms)*sF, W=o=>({u:AD,z:'a',...o});
      C(A(-1,-.6,-.3),A(30,0,0),(4.0*sF+fa*.6),(3.45*sF+fa*.5),{k:3,z:'a'});
      E(A(3.2,.2,-.2),[6.4,5.2*bd,5.0*bd],W({k:2.6}));
      E(A(6.6,1.0,2.5),[8.2,3.3*bd,3.25*bd],W({u:[AD[0],AD[1],-.12],n:[.25,.25,1],k:K(1.35),g:'front_delts',tau:.62}));
      E(A(6.4,3.0,-.2),[8.4,3.3*bd,3.0*bd],W({n:AO,k:K(1.35),g:'side_delts',tau:.62}));
      E(A(6.2,.9,-2.8),[8.0,3.3*bd,3.1*bd],W({u:[AD[0],AD[1],.12],n:[.25,.25,-1],k:K(1.35),g:'rear_delts',tau:.62}));
      E(A(17.6,-.15,1.95),[8.8,3.25*big+fa*.4,3.1*big+fa*.4],W({n:Zf,k:K(1.5),g:'biceps',tau:.7}));
      E(A(24.5,1.6,.9),[5.4,2.1*big,2.3*big],W({n:[.6,.6,.6],k:K(1.4)}));                              // brachialis
      E(A(14.6,1.5,-2.25),[8.6,2.7*big+fa*.5,2.9*big+fa*.7],W({n:[.3,.3,-1],k:K(1.6),g:'triceps',tau:.7}));   // lateral head
      E(A(15.2,-1.75,-2.05),[9.6,2.7*big+fa*.6,2.9*big+fa*.9],W({n:[-.35,-.35,-1],k:K(1.6),g:'triceps',tau:.7})); // long head
      E(A(23.4,.1,-2.0),[5.6,2.6*big,2.1*big],W({n:[0,0,-1],k:K(1.5),g:'triceps',tau:.35}));
      E(A(29.8,0,-.7),[3.6,3.25*sF+fa*.3,3.2*sF+fa*.3],W({k:2}));                                      // elbow
      C(A(30,0,0),A(50,0,0),3.15*sF+fa*.5,1.5*sF+fa*.1,{k:3,z:'a'});
      E(A(35.6,1.75,1.0),[8.2,2.55*big+fa*.3,2.6*big+fa*.3],W({n:[.5,.5,.7],k:K(1.8),g:'forearms',tau:.75}));    // brachioradialis
      E(A(37.4,-1.55,.55),[8.8,2.6*big+fa*.3,2.7*big+fa*.3],W({n:[-.5,-.5,.6],k:K(1.8),g:'forearms',tau:.75}));  // flexors
      E(A(38,.75,-1.35),[8.6,2.5*big+fa*.2,2.2*big+fa*.3],W({n:[.3,.3,-1],k:K(1.3),g:'forearms',tau:.6}));       // extensors
      E(A(46,0,-.05),[13,2.5*sF+fa*.1,1.86*sF+fa*.1],W({k:1.6})); }                               // wrist, wider than deep, tapering into the hand
    /* leg */
    { const J=[P.HW,0,0], A=(d,o,z)=>[J[0]+LD[0]*d+LO[0]*o, J[1]+LD[1]*d+LO[1]*o, z], ml=P.legs, mcf=P.calves, sF=f?.97:1, th=1+.2*ml, fa=fl*(.8+.45*P.hips), cv=(1+.3*mcf)*sF, W=o=>({u:LD,z:'l',...o});
      C(A(1,-.3,.2),A(42,-.1,-.2),6.1*sF*(1+.05*ml)+1.7*fa,4.0*sF+.7*fa,{k:4,z:'l'});
      E(A(6,-.7,.1),[12,6.9*sF+1.8*fa,6.9*sF+1.3*fa],W({k:4}));
      E(A(16,.6,3.35),[18.2,3.75*th+.8*fa,3.7*th+.7*fa],W({u:[LD[0]-.03,LD[1],.02],n:Zf,k:K(1.35),g:'quads',tau:.8}));                // rectus femoris
      E(A(20.5,3.55,1.0),[16.8,3.5*th+.6*fa,4.7*th+.7*fa],W({n:[.9,.1,.35],k:K(1.4),g:'quads',tau:.8}));                           // vastus lateralis
      E(A(32.2,-2.75,2.05),[7.8,2.9*th+.3*fa,3.1*th+.3*fa],W({u:[LD[0]+.14,LD[1],0],n:[-.5,0,1],k:K(1.05),g:'quads',tau:.65}));     // vastus medialis, the teardrop
      E(A(20.5,2.2,-2.9),[16.0,3.2*th+.7*fa,3.7*th+.8*fa],W({u:[LD[0]+.05,LD[1],0],n:[.35,0,-1],k:K(1.6),g:'hamstrings',tau:.65}));
      E(A(21.5,-1.95,-2.85),[16.0,3.2*th+.7*fa,3.6*th+.8*fa],W({u:[LD[0]-.03,LD[1],0],n:[-.3,0,-1],k:K(1.6),g:'hamstrings',tau:.65}));
      E(A(11,-4.0,-.3),[13.5,3.6*th+1.0*fa,5.2*th+.8*fa],W({u:[LD[0]+.16,LD[1],0],n:[-1,0,-.1],k:K(1.8),g:'adductors',tau:.6}));
      E(A(41.6,-.1,.1),[7,3.95*sF+.5*fa,4.15*sF+.4*fa],W({k:4}));                                  // knee
      E(A(41.2,0,3.0),[3.3,2.6*sF,1.75],W({k:K(1.9)}));                                                // kneecap
      C(A(45.5,.2,2.9),A(48,.2,2.7),1.3,1.2,{k:1.7,z:'l'});
      C(A(42,0,0),A(80,0,0),3.75*sF+.6*fa,2.55*sF+.2*fa,{k:3,z:'l'});
      E(A(52.8,-2.35,-2.1),[9.8,3.3*cv+.4*fa,3.7*cv+.5*fa],W({u:[LD[0]+.03,LD[1],0],n:[-.45,0,-1],k:K(1.4),g:'calves',tau:.7}));   // inner head
      E(A(51,2.3,-2.0),[9.2,3.0*cv+.4*fa,3.4*cv+.5*fa],W({u:[LD[0]-.03,LD[1],0],n:[.45,0,-1],k:K(1.4),g:'calves',tau:.7}));        // outer head
      E(A(61,0,-1.5),[10.5,3.4*cv+.3*fa,2.3*cv+.3*fa],W({n:[0,0,-1],k:K(1.6),g:'calves',tau:.55}));                                  // soleus
      C(A(66,0,-1.9),A(81,0,-2.1),1.7,1.35,{k:1.8,z:'l'});                                            // Achilles tendon
      E(A(53.5,1.5,1.55),[11,1.95*sF,1.75*sF],W({n:[.5,0,1],k:K(1.5)}));                               // front of the shin
      const F=A(82,0,0), Q=(x,y,z)=>[F[0]+x,F[1]+y,F[2]+z];                                             // foot, flat, pointing forward
      E(Q(-2.3,.7,-.2),[1.7,1.0,1.6],{k:1.2,z:'l'}); E(Q(2.3,.1,-.5),[1.7,1.0,1.5],{k:1.2,z:'l'});     // ankle bones
      E(Q(0,-2.2,-2.3),[2.9,2.75,3.1],{k:2,z:'l'});                                                    // heel
      C(Q(0,-.4,.4),Q(-.2,-2.5,8.6),2.75,1.9,{k:2.6,z:'l'});                                          // instep
      E(Q(-.3,-3.1,6.2),[1.9,3.2,6.4],{k:2,z:'l'}); E(Q(.1,-3.35,10.6),[1.55,3.95,3.9],{k:1.8,z:'l'}); // sole, ball
      E(Q(-2.15,-3.35,14.0),[1.35,1.45,2.6],{k:.9,z:'l'});                                             // big toe
      [[-.35,14.3,1.0],[1.05,13.9,.95],[2.3,13.2,.9],[3.4,12.2,.85]].forEach(([x,z,r])=>E(Q(x,-3.65,z),[r,r*.92,2.2],{k:.7,z:'l'})); }
    return {prims:prims.filter(p=>!p.only), paint:prims.filter(p=>p.g>=0&&!p.np), SW:P.SW, HW:P.HW, P}; }

  /* ---- distance to the skin ---- */
  function dPrim(p,x,y,z){ if(p.t===0){ const dx=x-p.c[0], dy=y-p.c[1], dz=z-p.c[2], a=dx*p.u[0]+dy*p.u[1]+dz*p.u[2], b=dx*p.w[0]+dy*p.w[1]+dz*p.w[2], c=dx*p.n[0]+dy*p.n[1]+dz*p.n[2];
      const ra=a/p.r[0], rb=b/p.r[1], rc=c/p.r[2], k0=Math.sqrt(ra*ra+rb*rb+rc*rc), qa=ra/p.r[0], qb=rb/p.r[1], qc=rc/p.r[2], k1=Math.sqrt(qa*qa+qb*qb+qc*qc); return k1<1e-6? -Math.min(p.r[0],p.r[1],p.r[2]): k0*(k0-1)/k1; }
    const bx=p.b[0]-p.a[0], by=p.b[1]-p.a[1], bz=p.b[2]-p.a[2], px=x-p.a[0], py=y-p.a[1], pz=z-p.a[2], h=clp((px*bx+py*by+pz*bz)/(bx*bx+by*by+bz*bz),0,1);
    return Math.sqrt((px-bx*h)**2+(py-by*h)**2+(pz-bz*h)**2)-(p.ra+(p.rb-p.ra)*h); }
  /* Where a muscle shows on the skin: the outline of its shape seen from the side it faces, so it reads the same on a lean body
     and on one where the muscle lies deeper. + inside, in body units. */
  function dPaint(p,x,y,z,n){ if(p.t===1) return p.tau-dPrim(p,x,y,z); const dx=x-p.c[0], dy=y-p.c[1], dz=z-p.c[2], a=dx*p.u[0]+dy*p.u[1]+dz*p.u[2], b=dx*p.w[0]+dy*p.w[1]+dz*p.w[2], c=dx*p.n[0]+dy*p.n[1]+dz*p.n[2], ra=p.r[0]*p.pr[0], rb=p.r[1]*p.pr[1];
    if(c>p.r[2]+7) return -8; let d; if(p.box){ const q=.9, ex=Math.abs(a)-ra+q, ey=Math.abs(b)-rb+q; d=-(Math.hypot(Math.max(ex,0),Math.max(ey,0))+Math.min(Math.max(ex,ey),0)-q); }
    else { const u=a/ra, w=b/rb, k0=Math.hypot(u,w), k1=Math.hypot(u/ra,w/rb); d= k1<1e-6? Math.min(ra,rb): -k0*(k0-1)/k1; }
    return Math.min(d+p.tau*.35,(c+p.r[2]*.45+1.2)*1.3,(n[0]*p.n[0]+n[1]*p.n[1]+n[2]*p.n[2]+.35)*7); }
  /* The field as flat numbers, with a short list of the shapes that matter in each part of space (found once per cell), so a whole
     body takes a few hundredths of a second to build. d: exact near the skin. far: also right a few units off it. */
  const CELL=5;
  function field(sc){ const L=sc.prims, n=L.length, D=new Float64Array(n*17), maps=[new Map(),new Map()];
    L.forEach((p,i)=>{ const o=i*17; D[o]=p.t; D[o+1]=p.k; if(p.t===0) D.set([...p.c,...p.u,...p.w,...p.n,1/p.r[0],1/p.r[1],1/p.r[2]],o+2); else { const b=sub3(p.b,p.a); D.set([...p.a,...b,1/dot3(b,b),p.ra,p.rb-p.ra],o+2); } });
    const one=(o,x,y,z)=>{ if(D[o]===0){ const dx=x-D[o+2], dy=y-D[o+3], dz=z-D[o+4], ia=D[o+14], ib=D[o+15], ic=D[o+16], ra=(dx*D[o+5]+dy*D[o+6]+dz*D[o+7])*ia, rb=(dx*D[o+8]+dy*D[o+9]+dz*D[o+10])*ib, rc=(dx*D[o+11]+dy*D[o+12]+dz*D[o+13])*ic, k0=Math.sqrt(ra*ra+rb*rb+rc*rc), qa=ra*ia, qb=rb*ib, qc=rc*ic, k1=Math.sqrt(qa*qa+qb*qb+qc*qc); return k1<1e-6? -1/Math.max(ia,ib,ic): k0*(k0-1)/k1; }
      const px=x-D[o+2], py=y-D[o+3], pz=z-D[o+4], bx=D[o+5], by=D[o+6], bz=D[o+7]; let h=(px*bx+py*by+pz*bz)*D[o+8]; h=h<0?0:h>1?1:h; const ex=px-bx*h, ey=py-by*h, ez=pz-bz*h; return Math.sqrt(ex*ex+ey*ey+ez*ez)-D[o+9]-D[o+10]*h; };
    const half=CELL*.87, list=(m,x,y,z)=>{ const i=Math.floor(x/CELL), j=Math.floor(y/CELL)+64, k=Math.floor(z/CELL)+64, key=(i*256+j)*256+k; let l=maps[m].get(key); if(l) return l;
      const cx=(i+.5)*CELL, cy=(j-63.5)*CELL, cz=(k-63.5)*CELL, mar=m? 6: 1.2; l=[]; for(let q=0;q<n;q++) if(one(q*17,cx,cy,cz)<half*1.35+mar+D[q*17+1]) l.push(q*17); l=Int32Array.from(l); maps[m].set(key,l); return l; };
    const run=(l,x,y,z)=>{ let m=1e3; for(let i=0;i<l.length;i++){ const o=l[i], e=one(o,x,y,z), k=D[o+1], h=k-Math.abs(m-e); if(e<m) m=e; if(h>0) m-=h*h/(4*k); } return m; };
    return {d:(x,y,z)=>{ x=x<0?-x:x; return run(list(0,x,y,z),x,y,z); }, far:(x,y,z)=>{ x=x<0?-x:x; return run(list(1,x,y,z),x,y,z); }}; }

  /* ---- skin to mesh (surface nets): walk only the blocks the skin passes through ---- */
  function meshOf(sc,h){ const F=field(sc), d=F.d, N=6, B=N*h, X1=sc.SW+48, x0=-.5*h, y0=-90, z0=-16, bx=Math.ceil((X1-x0)/B), by=Math.ceil((80-y0)/B), bz=Math.ceil((21-z0)/B), half=B*.87, vid=new Map(), pos=[], cells=[];
    const NN=N+1, G=new Float32Array(NN*NN*NN), key=(i,j,k)=>(i*4096+j)*4096+k;
    for(let I=0;I<bx;I++) for(let J=0;J<by;J++) for(let K=0;K<bz;K++){ const cx=x0+(I+.5)*B, cy=y0+(J+.5)*B, cz=z0+(K+.5)*B; if(Math.abs(F.far(cx,cy,cz))>half*1.3+.5) continue;
      let q=0, lo=1e9, hi=-1e9; for(let i=0;i<NN;i++) for(let j=0;j<NN;j++) for(let k=0;k<NN;k++){ const v=d(x0+(I*N+i)*h,y0+(J*N+j)*h,z0+(K*N+k)*h); G[q++]=v; if(v<lo) lo=v; if(v>hi) hi=v; } if(lo>0||hi<0) continue;
      for(let i=0;i<N;i++) for(let j=0;j<N;j++) for(let k=0;k<N;k++){ const o=(i*NN+j)*NN+k, c=[G[o],G[o+NN*NN],G[o+NN],G[o+NN*NN+NN],G[o+1],G[o+NN*NN+1],G[o+NN+1],G[o+NN*NN+NN+1]]; let mask=0; for(let e=0;e<8;e++) if(c[e]<0) mask|=1<<e; if(!mask||mask===255) continue;
        let n=0,sx=0,sy=0,sz=0; const ed=(a,b,ax)=>{ if((c[a]<0)===(c[b]<0)) return; const t=c[a]/(c[a]-c[b]); n++; sx+=(a&1)+(ax===0?t:0); sy+=((a>>1)&1)+(ax===1?t:0); sz+=((a>>2)&1)+(ax===2?t:0); };
        ed(0,1,0);ed(2,3,0);ed(4,5,0);ed(6,7,0);ed(0,2,1);ed(1,3,1);ed(4,6,1);ed(5,7,1);ed(0,4,2);ed(1,5,2);ed(2,6,2);ed(3,7,2);
        const gi=I*N+i, gj=J*N+j, gk=K*N+k; vid.set(key(gi,gj,gk),pos.length/3); pos.push(x0+(gi+sx/n)*h,y0+(gj+sy/n)*h,z0+(gk+sz/n)*h); cells.push([gi,gj,gk,mask]); } }
    const idx=[], quad=(a,b,c,e,fl)=>{ if(a==null||b==null||c==null||e==null) return; if(fl) idx.push(a,b,c,a,c,e); else idx.push(a,c,b,a,e,c); };
    for(let v=0;v<cells.length;v++){ const [i,j,k,m]=cells[v], in0=m&1, g=(a,b,c)=>vid.get(key(a,b,c));
      if(j>0&&k>0&&i>0&&!!(m&2)!==!!in0) quad(v,g(i,j-1,k),g(i,j-1,k-1),g(i,j,k-1),!!in0);
      if(i>0&&k>0&&!!(m&4)!==!!in0) quad(v,g(i,j,k-1),g(i-1,j,k-1),g(i-1,j,k),!!in0);
      if(i>0&&j>0&&!!(m&16)!==!!in0) quad(v,g(i-1,j,k),g(i-1,j-1,k),g(i,j-1,k),!!in0); }
    return {pos,idx,F}; }
  FB.dbg={sculpt,paramsOf,field,meshOf,dPrim};

  /* ---- everything the shader needs to know about each point of skin ---- */
  function bake(bld,h){ const P=paramsOf(bld), sc=sculpt(P), M=meshOf(sc,h), {F}=M, d=F.d, half=M.pos.length/3, e=.35, px=[], nx=[], ao=[], lim=[], kind=[], mk=[];
    const JA=[sc.SW,47.4,0], JL=[sc.HW,0,0];
    // even out the net: each point drifts toward the middle of its neighbours, then goes back onto the skin
    { const P0=M.pos, ix=M.idx, sum=new Float32Array(P0.length), cnt=new Uint16Array(half); const add=(a,b)=>{ sum[a*3]+=P0[b*3]; sum[a*3+1]+=P0[b*3+1]; sum[a*3+2]+=P0[b*3+2]; cnt[a]++; };
      for(let it=0;it<3;it++){ sum.fill(0); cnt.fill(0); for(let i=0;i<ix.length;i+=3){ const a=ix[i], b=ix[i+1], c=ix[i+2]; add(a,b); add(b,c); add(c,a); add(b,a); add(c,b); add(a,c); }
        for(let v=0;v<half;v++){ const m=Math.abs(P0[v*3])<1e-4, k=.55, q=cnt[v]||1; if(!m) P0[v*3]+=(sum[v*3]/q-P0[v*3])*k; P0[v*3+1]+=(sum[v*3+1]/q-P0[v*3+1])*k; P0[v*3+2]+=(sum[v*3+2]/q-P0[v*3+2])*k; } } }
    for(let v=0;v<half;v++){ let x=M.pos[v*3], y=M.pos[v*3+1], z=M.pos[v*3+2], n=[0,1,0]; const mid=Math.abs(x)<1e-4;
      for(let it=0;it<2;it++){ const c=d(x,y,z), a=d(x+e,y-e,z-e), b=d(x-e,y-e,z+e), g=d(x-e,y+e,z-e), i=d(x+e,y+e,z+e); n=[a-b-g+i,-a-b+g+i,-a+b-g+i]; const gl=len3(n)/(4*e)||1; n=nrm3(n); if(mid) n=nrm3([0,n[1],n[2]]); const s=clp(c/Math.max(.35,gl),-h,h); x-=n[0]*s; y-=n[1]*s; z-=n[2]*s; if(mid) x=0; }
      // how open the skin is here: hollows between muscles read a little darker
      let oc=0; for(const [q,w] of [[.9,.55],[2.2,.3],[4.6,.16]]) oc+=w*Math.max(0,q-F.far(x+n[0]*q,y+n[1]*q,z+n[2]*q))/q; oc=clp(1-1.15*oc,0,1); if(z>1&&Math.abs(x)<6&&y>-14&&y<8) oc=oc+(1-oc)*.8*ss(6,2.5,x)*ss(1,4,z)*ss(-14,-9,y)*ss(8,4,y);
      // which joint moves it, and how far it goes with that joint
      const q=[x-JA[0],y-JA[1],z], al=dot3(q,AD), ot=dot3(q,AO), lx=x-JL[0], la=lx*LD[0]+y*LD[1];
      let kd=0, w=[0,0,0,0];
      const wa=ss(-6,7.5,al)*ss(-17,-3.5,ot+.22*Math.max(0,al)), isArm= x>7&&y>-12&&wa>0;
      if(isArm&&wa>.001){ kd=1; w=[wa,ss(25,35,al),clp((al-1)/21,0,1),clp((al-33)/20,0,1)]; }
      // at the wrist the skin is shaded straight across, as the hand's is, so the two run together
      if(kd===1&&al>45.5){ const k=ss(45.5,50,al), q=dot3(n,AD)*k; n=nrm3(sub3(n,mul3(AD,q))); oc+=(.97-oc)*k; }
      if(kd) ; else if(y<15&&y>-100){ /* the leg's pull fades out up the flank; stopping it short leaves a step at the waist */ const c=.78*(x-.8)-.625*(y+6.6), wl=ss(-6.5,8,c)*ss(0,5.5,x+Math.max(0,-y-7)*.9)*ss(15,1,y)*(1-ss(-9,-3,z)*ss(6,13,x)*(1-ss(11,-7,y))); if(wl>.001){ kd=2; const fy=y-(LD[1]*82), fz=z; const an=ss(3.4,-2,fy-.7*Math.max(0,fz-1.2)+.25*Math.min(0,fz)), to=ss(8.4,11.8,fz)*(fy<2?1:0); w=[wl,ss(36,48,la),an*(la>70?1:0),to]; } }
      if(!kd&&y>49){ const wh=ss(50,61.5,y+(z<0?-1.2:.6))*ss(9,5.2,Math.abs(x)-(y>58?20:0)); if(wh>.001){ kd=3; w=[wh,0,0,0]; } }
      // the muscles: how far inside each one's outline this point is (in body units, + inside)
      const m=new Float32Array(NG).fill(-8); for(const p of sc.paint){ if(p.z==='a'? al<-7||kd===2: p.z==='l'? kd!==2&&y>2: al>16&&kd===1) continue; if(Math.hypot(x-p.q[0],y-p.q[1],z-p.q[2])>p.B*1.15+8) continue; const v2=dPaint(p,x,y,z,n); if(v2>m[p.g]) m[p.g]=v2; }
      let b1=-9,b2=-9,bi=-1; for(let g=0;g<NG;g++){ if(m[g]>b1){ b2=b1; b1=m[g]; bi=g; } else if(m[g]>b2) b2=m[g]; }
      for(let g=0;g<NG;g++){ const o= g===bi? b2: b1; if(m[g]>-7.9&&o>-7.9) m[g]=Math.min(m[g],(m[g]-o)*.5-.16); }
      px.push(x,y,z); nx.push(...n); ao.push(oc); kind.push(kd); lim.push(...w); mk.push(m); }
    // smooth the outlines along the skin, so their edges run clean instead of stepping from point to point
    { const ix=M.idx, nb=Array.from({length:half},()=>[]); for(let i=0;i<ix.length;i+=3) for(const [a,b] of [[0,1],[1,2],[2,0]]){ nb[ix[i+a]].push(ix[i+b]); }
      const A=new Float32Array(half*NG), B=new Float32Array(half*NG); for(let v=0;v<half;v++) for(let g=0;g<NG;g++) A[v*NG+g]=Math.max(-3,mk[v][g]);
      for(let it=0;it<3;it++){ for(let v=0;v<half;v++){ const l=nb[v], k=l.length||1; for(let g=0;g<NG;g++){ let q=0; for(let i=0;i<l.length;i++) q+=A[l[i]*NG+g]; B[v*NG+g]=A[v*NG+g]*.4+.6*q/k; } } A.set(B); }
      for(let v=0;v<half;v++) for(let g=0;g<NG;g++) mk[v][g]=kind[v]===0? Math.min(A[v*NG+g],(px[v*3]-.34)*.8): A[v*NG+g]; }   // and a clean line down the middle
    // the other half is a mirror image
    const V=half, map=new Int32Array(V); let n=V; for(let v=0;v<V;v++) map[v]= px[v*3]===0? v: n++;
    const pos=new Float32Array(n*3), nor=new Float32Array(n*3), aL=new Float32Array(n*4), aK=new Float32Array(n*2), ms=Array.from({length:5},()=>new Int8Array(n*4));
    const put=(o,v,s)=>{ pos[o*3]=px[v*3]*s; pos[o*3+1]=px[v*3+1]; pos[o*3+2]=px[v*3+2]; nor[o*3]=nx[v*3]*s; nor[o*3+1]=nx[v*3+1]; nor[o*3+2]=nx[v*3+2]; for(let i=0;i<4;i++) aL[o*4+i]=lim[v*4+i]; aK[o*2]=kind[v]*(kind[v]===3?1:s); aK[o*2+1]=ao[v];
      for(let g=0;g<NG;g++) ms[g>>2][o*4+(g&3)]=Math.round(clp(mk[v][g]/4,-1,1)*127); };
    for(let v=0;v<V;v++){ put(v,v,1); if(map[v]!==v) put(map[v],v,-1); }
    const T=M.idx.length, idx=new Uint32Array(T*2); for(let i=0;i<T;i+=3){ const a=M.idx[i], b=M.idx[i+1], c=M.idx[i+2]; idx[i]=a; idx[i+1]=b; idx[i+2]=c; idx[T+i]=map[a]; idx[T+i+1]=map[c]; idx[T+i+2]=map[b]; }
    return {pos,nor,aL,aK,ms,idx,n,sc,F}; }
  FB.bake=bake;

  /* ---- hands: open, relaxed or closed round a handle. y runs from the wrist to the fingertips, z is the back of the hand ---- */
  const GRIP=[4.35,-1.25];   // where a held handle sits in the closed hand: along it, and toward the palm
  FB.GRIP=GRIP;
  function handSculpt(kind){ const prims=[], C=(a,b,ra,rb,k)=>prims.push({t:1,a,b,ra,rb,k,g:-1}), E=(c,r,k,n,u)=>{ u=nrm3(u||[0,1,0]); n=nrm3(orth3(n||Zf,u)); prims.push({t:0,c,r,u,n,w:cross3(u,n),k,g:-1}); };
    E([0,-1,0],[7.5,2.5,1.88],2.2);
    if(kind==='grip'){ E([0,3.0,.15],[3.4,3.25,1.55],1.6); C([-2.5,5.4,.2],[2.5,5.4,.2],1.35,1.3,1.3);
      for(let i=0;i<4;i++){ const x=2.55-i*1.7, r=[.92,.98,.95,.84][i], l=[.95,1.03,1,.9][i]; const P=[[x,5.7,.1],[x*.98,6.75*l+.1,-1.7],[x*.96,5.0,-3.5*l],[x*.95,3.2,-3.0]]; for(let j=0;j<3;j++) C(P[j],P[j+1],r-j*.04,r-(j+1)*.05,.35); }
      C([2.3,1.6,-.7],[2.9,3.6,-2.3],1.35,1.05,1.0); C([2.9,3.6,-2.3],[1.5,5.0,-4.4],1.02,.85,.5); }
    else { const rl=kind==='relax'; E([0,3.5,0],[4.2,3.35,1.3],1.5); C([-2.3,6.2,.1],[2.4,6.3,.1],1.1,1.1,1.2); E([1.9,2.4,-.8],[2.6,1.4,1.2],1.2,[.3,0,-1]);
      const bend=rl? [.32,.42,.3]: [.02,.03,.02], len=[[2.8,2.0,1.6],[3.1,2.3,1.7],[2.9,2.1,1.7],[2.3,1.6,1.4]];
      for(let i=0;i<4;i++){ let p=[2.45-i*1.62,6.5+[.05,.35,.2,-.35][i],0], a=0; const sp=(1.5-i)*(rl?.03:.05), r=[.88,.92,.88,.78][i]; for(let j=0;j<3;j++){ a+=bend[j]*(1+i*.12); const L0=len[i][j], q=[p[0]+Math.sin(sp)*L0,p[1]+Math.cos(a)*L0,p[2]-Math.sin(a)*L0]; C(p,q,r-j*.06,r-(j+1)*.07,.35); p=q; } }
      const t0=[2.3,1.9,-.5], t1= rl? [3.5,4.6,-1.3]: [4.3,4.3,-.5], t2= rl? [3.6,7.3,-2.0]: [5.4,6.6,-.6]; C(t0,t1,1.3,1.0,1.0); C(t1,t2,.98,.8,.5); }
    return prims; }
  const HANDS={};
  function handGeo(kind,mir){ const id=kind+(mir?'m':''); if(HANDS[id]) return HANDS[id]; const L=handSculpt(kind), h=.42, x0=-6.2, y0=-9, z0=-6.2, NX=Math.ceil(13/h), NY=Math.ceil(24.5/h), NZ=Math.ceil(9/h);
    const d=(x,y,z)=>{ let m=1e3; for(const p of L){ const e=dPrim(p,x,y,z), k=p.k, q=k-Math.abs(m-e); m=e<m?e:m; if(q>0) m-=q*q/(4*k); } return m; };
    const S=(NX+1)*(NY+1)*(NZ+1), G=new Float32Array(S), at=(i,j,k)=>(i*(NY+1)+j)*(NZ+1)+k; for(let i=0;i<=NX;i++) for(let j=0;j<=NY;j++) for(let k=0;k<=NZ;k++) G[at(i,j,k)]=d(x0+i*h,y0+j*h,z0+k*h);
    const vid=new Int32Array(S).fill(-1), pos=[], nor=[], ao=[], idx=[], e=.15;
    for(let i=0;i<NX;i++) for(let j=0;j<NY;j++) for(let k=0;k<NZ;k++){ const c=[G[at(i,j,k)],G[at(i+1,j,k)],G[at(i,j+1,k)],G[at(i+1,j+1,k)],G[at(i,j,k+1)],G[at(i+1,j,k+1)],G[at(i,j+1,k+1)],G[at(i+1,j+1,k+1)]]; let m=0; for(let q=0;q<8;q++) if(c[q]<0) m|=1<<q; if(!m||m===255) continue;
      let n=0,sx=0,sy=0,sz=0; const ed=(a,b,ax)=>{ if((c[a]<0)===(c[b]<0)) return; const t=c[a]/(c[a]-c[b]); n++; sx+=(a&1)+(ax===0?t:0); sy+=((a>>1)&1)+(ax===1?t:0); sz+=((a>>2)&1)+(ax===2?t:0); };
      ed(0,1,0);ed(2,3,0);ed(4,5,0);ed(6,7,0);ed(0,2,1);ed(1,3,1);ed(4,6,1);ed(5,7,1);ed(0,4,2);ed(1,5,2);ed(2,6,2);ed(3,7,2);
      const x=x0+(i+sx/n)*h, y=y0+(j+sy/n)*h, z=z0+(k+sz/n)*h, a=d(x+e,y-e,z-e), b=d(x-e,y-e,z+e), g=d(x-e,y+e,z-e), u=d(x+e,y+e,z+e), N0=nrm3([a-b-g+u,-a-b+g+u,-a+b-g+u]); let o=0, N=N0; for(const [q,w] of [[.6,.6],[1.6,.35]]) o+=w*Math.max(0,q-d(x+N[0]*q,y+N[1]*q,z+N[2]*q))/q;
      { const k=clp((3.5-y)/5,0,1); N=nrm3([N[0],N[1]*(1-k*k*(3-2*k)),N[2]]); o=o*(1-k)+.03*k; }
      const v=pos.length/3, in0=m&1; vid[at(i,j,k)]=v; pos.push(mir?-x:x,y,z); nor.push(mir?-N[0]:N[0],N[1],N[2]); ao.push(0,clp(1-1.1*o,0,1));
      const g2=(a2,b2,c2)=>vid[at(a2,b2,c2)], quad=(p,q,r,s2,fl)=>{ if(mir) fl=!fl; if(fl) idx.push(p,q,r,p,r,s2); else idx.push(p,r,q,p,s2,r); };
      if(j>0&&k>0&&!!(m&2)!==!!in0) quad(v,g2(i,j-1,k),g2(i,j-1,k-1),g2(i,j,k-1),!!in0);
      if(i>0&&k>0&&!!(m&4)!==!!in0) quad(v,g2(i,j,k-1),g2(i-1,j,k-1),g2(i-1,j,k),!!in0);
      if(i>0&&j>0&&!!(m&16)!==!!in0) quad(v,g2(i-1,j,k),g2(i-1,j-1,k),g2(i,j-1,k),!!in0); }
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3)); g.setAttribute('aK',new THREE.Float32BufferAttribute(ao,2)); g.setIndex(idx); return HANDS[id]=g; }

  /* ---- the look: matte finish, studio light ----
     LOOK is the one place the model's appearance is set. A badge or theme can call FB.setLook('graphite') or pass its own
     {base, trim, band, rim}: base is the body, trim the colour of the bands or shorts when they are on, rim the edge light. */
  FB.LOOKS={clay:{base:'#e2cbb4',trim:'#3b3f66',kit:'none',rim:'#ffe6cf'}, porcelain:{base:'#ece8e4',trim:'#6f7bd8',kit:'none',rim:'#ffffff'}, graphite:{base:'#7d8090',trim:'#ff9a5a',kit:'bands',rim:'#cfd6ff'}, bronze:{base:'#b98258',trim:'#2c2a3c',kit:'shorts',rim:'#ffd9a8'}};
  FB.look=Object.assign({},FB.LOOKS.clay);
  const lin=FB.lin=h=>{ const c=new THREE.Color(h); return new THREE.Vector3(Math.pow(c.r,2.2),Math.pow(c.g,2.2),Math.pow(c.b,2.2)); };
  const SHARE={uKey:{value:new THREE.Vector3(0,1,1)},uFill:{value:new THREE.Vector3(1,0,1)},uRimA:{value:new THREE.Vector3(1,0,-1)},uRimB:{value:new THREE.Vector3(-1,0,-1)},uView:{value:new THREE.Vector3(0,0,1)},uBase:{value:lin(FB.look.base)},uTrim:{value:lin(FB.look.trim)},uRimC:{value:lin(FB.look.rim)},uKit:{value:0}};
  FB.setLook=l=>{ Object.assign(FB.look,typeof l==='string'? FB.LOOKS[l]||{}: l||{}); SHARE.uBase.value.copy(lin(FB.look.base)); SHARE.uTrim.value.copy(lin(FB.look.trim)); SHARE.uRimC.value.copy(lin(FB.look.rim)); SHARE.uKit.value={bands:1,shorts:2}[FB.look.kit]||0; };
  // light for one camera: key from its upper left, fill from the right, two soft lights behind for the edges
  FB.light=(F,R,D)=>{ const v=p=>new THREE.Vector3(p[0],-p[1],-p[2]).normalize(), m=(a,b,c)=>v(add3(add3(mul3(F,a),mul3(R,b)),mul3(D,c))); SHARE.uView.value.copy(m(-1,0,0)); SHARE.uKey.value.copy(m(-.72,-.52,-.78)); SHARE.uFill.value.copy(m(-.8,.85,-.05)); SHARE.uRimA.value.copy(m(.72,.95,-.55)); SHARE.uRimB.value.copy(m(.8,-.9,-.35)); };
  const LIGHT=`uniform vec3 uKey,uFill,uRimA,uRimB,uView,uRimC;
    vec3 studio(vec3 alb,vec3 N,float ao,float gl,float glow){ float up=N.y*.5+.5; vec3 amb=mix(vec3(.30,.26,.27),vec3(.50,.51,.58),up);
      float k=max(0.,(dot(N,uKey)+.22)/1.22), f=max(0.,(dot(N,uFill)+.45)/1.45), nv=max(0.,dot(N,uView)), fr=pow(1.-nv,2.6);
      vec3 c=alb*(amb*ao+vec3(1.0,.965,.92)*k*k*1.02*mix(.55,1.,ao)+vec3(.62,.70,.95)*f*.20*ao);
      vec3 H=normalize(uKey+uView); c+=vec3(1.,.97,.93)*pow(max(0.,dot(N,H)),mix(9.,60.,gl))*mix(.045,.5,gl)*ao;
      float r=max(0.,dot(N,uRimA))*1.0+max(0.,dot(N,uRimB))*.7; c+=uRimC*(alb*.65+.12)*fr*(r*1.35+.10)*mix(.45,1.,ao);
      return c+alb*glow; }
    vec3 tone(vec3 c){ c=c*(1.+c*.16)/(1.+c*.42); return pow(clamp(c,0.,1.),vec3(1./2.2)); }`;
  const VQ=`vec3 qr(vec4 q,vec3 v){ return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v); } vec4 qm(vec4 a,vec4 b){ return vec4(a.w*b.xyz+b.w*a.xyz+cross(a.xyz,b.xyz),a.w*b.w-dot(a.xyz,b.xyz)); } vec4 qa(vec3 x,float a){ return vec4(x*sin(a*.5),cos(a*.5)); }`;
  const GA=FB.MUS.map((_,g)=>`vM${g>>2}.${'xyzw'[g&3]}`);
  const VS=`attribute vec4 aL; attribute vec2 aK; attribute vec4 m0,m1,m2,m3,m4; varying vec3 vN,vR; varying vec4 vM0,vM1,vM2,vM3,vM4; varying vec2 vA;
    uniform vec3 uHip,uTd,uAn,uLa,uTu,uNeck; uniform vec4 uSp; uniform vec2 uSb; uniform vec4 uQc,uQp,uHd; uniform float uSW,uHW,uBr;
    uniform vec3 uAJ[2],uAE[2],uAX[2]; uniform vec4 uAS[2],uAQ[2],uES[2]; uniform vec3 uAT[2];
    uniform vec3 uLJ[2],uLK[2],uLA[2]; uniform vec4 uLS[2],uLQ[2],uKS[2],uSQ[2],uFS[2],uFQ[2],uTS[2]; uniform vec3 uLT[2]; uniform vec2 uMute;
    ${VQ}
    void spine(float s,out vec3 c,out vec3 u,out vec3 f,out vec3 l){ float cv=uSp.x,q=clamp(s,0.,1.),a=cv*(q-.5),y,z; const float T=52.;
      if(abs(cv)<.001){ y=T*q; z=0.; } else { y=T*(sin(a)+sin(cv*.5))/cv; z=T*(cos(cv*.5)-cos(a))/cv; }
      u=uTd*cos(a)+uAn*sin(a); f=uAn*cos(a)-uTd*sin(a); l=uLa; c=uHip+uTd*y+uAn*z+u*(s-q)*T;
      if(uSp.z!=0.){ float x=clamp(s/.35,0.,1.),F=x>=1.?.175:.35*(x-x*x*x+x*x*x*x*.5),h=uSp.z*(1.-x*x*(3.-2.*x)); vec3 u0=u; c+=l*(T*uSp.z*(F-.175*q)); u=u0*cos(h)+l*sin(h); l=l*cos(h)-u0*sin(h); }
      if(uSp.y!=0.){ float x=clamp((q-.05)/.8,0.,1.),w=-uSp.y*x*x*(3.-2.*x); vec4 r=qa(u,w); f=qr(r,f); l=qr(r,l); } }
    void main(){ vec3 p=position,n=normal,c,u,f,l; float s=p.y/52.; int i=aK.x>0.?1:0; float sg=aK.x>0.?1.:-1., kd=abs(aK.x);
      // breathing: the ribs widen a little and the belly follows
      { float ch=smoothstep(.25,.6,s)*smoothstep(1.02,.8,s)*(kd<.5?1.:1.-aL.x), be=smoothstep(.02,.3,s)*smoothstep(.62,.35,s); p+=vec3(n.x*.5,0.,max(n.z,0.))*uBr*(ch*.9+be*.55); }
      spine(s,c,u,f,l); vec3 P=c+l*p.x+f*p.z, N=l*n.x+u*n.y+f*n.z;
      // the shoulders and the muscle above them ride up with a shrug or an arm overhead
      { float wx=smoothstep(3.8,13.,abs(p.x)), wy=smoothstep(.56,.95,s); P+=uTu*(p.x>0.?uSb.y:uSb.x)*wx*wy; }
      if(kd>.5&&kd<1.5){ vec3 D=vec3(sg*.70710678,-.70710678,0.), J=vec3(sg*uSW,47.4,0.);
        if(aL.y<=0.){ float down=smoothstep(-.72,-.97,qr(qa(uAS[i].xyz,uAS[i].w),D).y), ax=mix(aL.x,smoothstep(.2,1.,aL.x),down*.5);   // arm by the side: less of the ribs goes with it
          vec4 q=qm(uQc,qm(qa(uAS[i].xyz,uAS[i].w*ax),qa(D,uAT[i].x*aL.z*step(.001,ax)))); vec3 O=vec3(sg*.70710678,.70710678,0.), r0=p-J; float ot=dot(r0,O), up=smoothstep(1.2,2.1,uAS[i].w);
          r0-=O*(max(ot,0.)*.5*up*smoothstep(18.,8.,dot(r0,D)));   // a raised arm flattens the top of the shoulder
          vec3 P1=uAJ[i]+qr(q,r0);
          // under the arm the skin runs straight from the chest to the arm; swinging it round the joint would leave a pouch there
          float k=.9*smoothstep(2.5,-4.5,ot)+.55*smoothstep(1.1,2.1,uAS[i].w)*smoothstep(-1.,4.,ot); vec4 q1=qm(uQc,qm(qa(uAS[i].xyz,uAS[i].w),qa(D,uAT[i].x*aL.z*step(.001,ax)))); vec3 P2=mix(P,uAJ[i]+qr(q1,r0),ax), N2=normalize(mix(N,qr(q1,n),ax)+vec3(0.,1e-5,0.));
          P=mix(mix(P,P1,smoothstep(0.,.34,ax)),P2,k); N=normalize(mix(normalize(mix(N,qr(q,n),smoothstep(0.,.2,ax))),N2,k)); }
        else { vec4 q=qm(uAQ[i],qm(qa(uES[i].xyz,uES[i].w*aL.y),qa(D,uAT[i].y*aL.w))); vec3 r=p-J-D*30.; P=uAE[i]+qr(q,r)+uAX[i]*(uAT[i].z*smoothstep(10.,24.,dot(r,D))); N=qr(q,n); } }
      else if(kd>1.5&&kd<2.5){ vec3 D=vec3(sg*${Math.sin(LG).toFixed(8)},${(-Math.cos(LG)).toFixed(8)},0.), J=vec3(sg*uHW,0.,0.);
        if(aL.y<=0.){ vec4 q=qm(uQp,qm(qa(uLS[i].xyz,uLS[i].w*aL.x),qa(D,uLT[i].x*smoothstep(-2.,30.,dot(p-J,D))*aL.x))); vec3 P1=uLJ[i]+qr(q,p-J); P=mix(P,P1,smoothstep(0.,.3,aL.x)); N=normalize(mix(N,qr(q,n),smoothstep(0.,.15,aL.x))); }
        else if(aL.z<=0.){ vec4 q=qm(uLQ[i],qa(uKS[i].xyz,uKS[i].w*aL.y)); P=uLK[i]+qr(q,p-J-D*42.); N=qr(q,n); }
        else { vec3 A=J+D*82.; vec4 q=qm(uSQ[i],qa(uFS[i].xyz,uFS[i].w*aL.z)); P=uLA[i]+qr(q,p-A)+uTu*0.; P+=qr(uFQ[i],vec3(0.,uLT[i].y*aL.z,0.));
          N=qr(q,n); if(aL.w>0.){ vec3 B=vec3(0.,-2.4,10.); vec4 t=qm(uFQ[i],qa(uTS[i].xyz,uTS[i].w*aL.w)); P=uLA[i]+qr(uFQ[i],B+vec3(0.,uLT[i].y,0.))+qr(t,p-A-B); N=qr(t,n); } } }
      else if(kd>2.5){ vec4 q=qm(uQc,qa(uHd.xyz,uHd.w*aL.x)); vec3 P1=uNeck+qr(q,p-vec3(0.,52.,0.)); P=mix(P,P1,smoothstep(0.,.3,aL.x)); N=normalize(mix(N,qr(q,n),smoothstep(0.,.2,aL.x))); }
      vM0=m0*4.; vM1=m1*4.; vM2=m2*4.; vM3=m3*4.; vM4=m4*4.; vR=position; vA=vec2(aK.y, (kd>.5&&kd<1.5&&sg>0.)?1.-uMute.x*smoothstep(.2,.6,aL.x):(kd>1.5&&kd<2.5&&sg>0.)?1.-uMute.y*smoothstep(.45,.75,aL.x):1.);
      vN=vec3(N.x,-N.y,-N.z); gl_Position=projectionMatrix*viewMatrix*vec4(P.x,-P.y,-P.z,1.); }`;
  const FS=`precision highp float; varying vec3 vN,vR; varying vec4 vM0,vM1,vM2,vM3,vM4; varying vec2 vA; uniform vec3 uBase,uTrim; uniform float uKit,uHW,uSW; uniform vec4 uHeat[${NG}]; uniform vec4 uPick; ${LIGHT}
    void paint(float d,vec4 h,inout vec3 al,inout float gl,float mu,float sel){ if(h.a<=.002) return; float w=fwidth(d)*.8+.015, a=smoothstep(-w,w,d); if(a<=0.) return; float e=1.-smoothstep(0.,.55,d); vec3 c=mix(h.rgb,h.rgb*vec3(.62,.5,.5),e*.65); a*=h.a*mu; al=mix(al,c,a); gl+=a*(.16+uPick.z*sel); if(sel>0.){ float r=smoothstep(w*2.2+.30,w*.9+.12,d)*a; al=mix(al,vec3(1.,.90,.74),r*uPick.y*.9); gl+=r*uPick.y*.25; } }
    void main(){ vec3 N=normalize(vN), al=uBase; float gl=0.;
      if(uKit>.5){ float w; if(uKit<1.5){ float ax=abs(vR.x), t=(ax-uSW)*.7071-(vR.y-47.4)*.7071, l=(ax-uHW)*.17365-vR.y*.98481; w=smoothstep(.12,-.12,abs(t-50.)-1.7)*step(uSW-6.,ax)*step(-40.,vR.y)+smoothstep(.12,-.12,abs(l-75.)-1.7)*step(vR.y,-40.); }
        else w=smoothstep(12.62,12.38,vR.y)*smoothstep(-17.2,-16.9,vR.y)*step(abs(vR.x),24.); al=mix(al,uTrim,clamp(w,0.,1.)); }
      ${GA.map((a,g)=>`paint(${a},uHeat[${g}],al,gl,vA.y,step(abs(uPick.x-${g}.),.5));`).join(' ')}
      gl_FragColor=vec4(tone(studio(al,N,vA.x,0.,gl)),1.); }`;
  // the same body with every muscle in a flat colour of its own (red is its number, counting from 1): used once per tap to find what was tapped
  const PICK=`precision highp float; varying vec4 vM0,vM1,vM2,vM3,vM4; void main(){ float b=-.3,i=0.; ${GA.map((a,g)=>`if(${a}>b){ b=${a}; i=${g+1}.; }`).join(' ')} gl_FragColor=vec4(i/255.,0.,0.,1.); }`;
  FB.pickMat=U=>new THREE.ShaderMaterial({uniforms:U,vertexShader:VS,fragmentShader:PICK});
  const blankU=()=>{ const v3=()=>[new THREE.Vector3(),new THREE.Vector3()], v4=()=>[new THREE.Vector4(0,0,1,0),new THREE.Vector4(0,0,1,0)], one=()=>({value:new THREE.Vector3()}), q=()=>({value:new THREE.Vector4(0,0,0,1)});
    return Object.assign({uHip:one(),uTd:one(),uAn:one(),uLa:one(),uTu:one(),uNeck:one(),uSp:q(),uSb:{value:new THREE.Vector2()},uQc:q(),uQp:q(),uHd:q(),uSW:{value:19},uHW:{value:8},uBr:{value:0},uAJ:{value:v3()},uAE:{value:v3()},uAX:{value:v3()},uAS:{value:v4()},uAQ:{value:v4()},uES:{value:v4()},uAT:{value:v3()},
      uLJ:{value:v3()},uLK:{value:v3()},uLA:{value:v3()},uLS:{value:v4()},uLQ:{value:v4()},uKS:{value:v4()},uSQ:{value:v4()},uFS:{value:v4()},uFQ:{value:v4()},uTS:{value:v4()},uLT:{value:v3()},uMute:{value:new THREE.Vector2()},uHeat:{value:FB.MUS.map(()=>new THREE.Vector4(0,0,0,0))},uPick:q()},SHARE); };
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
  function poseU(U,S,P,o){ const hx=[S.cv,S.tw,S.rl]; U.uHip.value.set(...S.hip); U.uTd.value.set(...S.tdir); U.uAn.value.set(...S.ant); U.uLa.value.set(...S.lat); U.uTu.value.set(...S.tU); U.uNeck.value.set(...S.neckB);
    U.uSp.value.set(rad(S.cv),rad(S.tw),S.rl? rad(S.rl)*Math.max(0,S.up0==null? -S.tdir[1]: S.up0): 0,0);
    const qc=Q(S.latU,S.tU,S.antU), qcI=qc.clone().invert(), pf= S.pc? S.pant: S.ant, pd= S.pc? S.pdir: S.tdir, qp=Q(cross3(pd,pf),pd,pf), qpI=qp.clone().invert(); setQ(U.uQc.value,qc); setQ(U.uQp.value,qp);
    { const hu=nrm3(sub3(S.headC,S.neckB)), hf=nrm3(orth3(S.headAnt,hu)), qh=qcI.clone().multiply(Q(cross3(hu,hf),hu,hf)); U.uHd.value.set(...axa(qh)); }
    const sb=[0,0];
    for(const s of [-1,1]){ const i=s>0?1:0, a=S.arms[s], g=S.legs[s];
      if(a){ const d0=[s*S2,-S2,0], du=nrm3(sub3(a.E,a.sh)), df=nrm3(sub3(a.H,a.E)), q1=limbQ(d0,0,du,a.fU), q2=limbQ(d0,0,df,a.fF), [sw,tw]=split(qcI.clone().multiply(q1),d0), [e,et]=split(q1.clone().invert().multiply(q2),d0);
        U.uAJ.value[i].set(...a.sh); U.uAE.value[i].set(...a.E); U.uAX.value[i].set(...df); U.uAS.value[i].set(...sw); U.uAT.value[i].set(tw,et,o.ext? o.ext[i]: 0); setQ(U.uAQ.value[i],q1); U.uES.value[i].set(...e);
        const el=dot3(du,S.tU); sb[i]=(P.sh||0)*.9+2.6*ss(-.1,.95,el); }   // reaching up lifts the shoulder blade and what's above it
      if(g){ const d0=[s*LD[0],LD[1],0], dt=nrm3(sub3(g.K,g.hipJ)), ds=nrm3(sub3(g.A,g.K));
        // the knee is a hinge, so the front of the thigh faces away from where the shin folds; a straight leg keeps the plain front
        const hint=S.zx? cross3(dt,S.zx): [dt[1],-dt[0],0], sp=orth3(ds,dt), b=ss(.12,.5,len3(sp)); let ft= len3(hint)<.05? S.pant: nrm3(hint); if(b>0) ft=nrm3(add3(mul3(ft,1-b),mul3(nrm3(sp),-b)));
        // the front of the shin is the front of the thigh turned round the knee by however far it's bent
        const fs=nrm3(orth3(add3(mul3(dt,len3(sp)),mul3(ft,dot3(dt,ds))),ds));
        const q1=limbQ(d0,0,dt,ft), q2=limbQ(d0,0,ds,mul3(fs,1)), [sw,tw]=split(qpI.clone().multiply(q1),d0), kr=q1.clone().invert().multiply(q2);
        U.uLJ.value[i].set(...g.hipJ); U.uLK.value[i].set(...g.K); U.uLA.value[i].set(...g.A); U.uLS.value[i].set(...sw); setQ(U.uLQ.value[i],q1); U.uKS.value[i].set(...axa(kr)); setQ(U.uSQ.value[i],q2);
        const fd=nrm3(sub3(g.ball,g.A)), up0=orth3(add3(mul3(ds,-1),fs),fd), up=nrm3(len3(up0)<1e-3? mul3(ds,-1): up0), qf=Q(cross3(up,fd),up,fd), hz=nrm3(sub3(g.toe,g.ball)), tu=nrm3(orth3(add3(up,mul3(fd,-.0)),hz)), qt=Q(cross3(tu,hz),tu,hz);
        U.uFS.value[i].set(...axa(q2.clone().invert().multiply(qf))); setQ(U.uFQ.value[i],qf); U.uTS.value[i].set(...axa(qf.clone().invert().multiply(qt)));
        U.uLT.value[i].set(tw, 2.4*ss(.05,.6,fd[1])*ss(.6,.95,1-Math.abs(hz[1])), 0); } }
    U.uSb.value.set(sb[0],sb[1]); }

  /* ---- one figure ---- */
  const GEO=new Map(), geoKey=(bld,lod)=>[lod,bld.f?1:0,(bld.bw||1).toFixed(2),bld.key||'',bld.mus?'':(bld.waist||1).toFixed(2)].join('|');
  FB.geo=(bld,lod)=>{ const k=geoKey(bld,lod||0); if(GEO.has(k)){ const g=GEO.get(k); GEO.delete(k); GEO.set(k,g); return g; }
    while(GEO.size>=12){ const [ok,old]=GEO.entries().next().value; GEO.delete(ok); old.g.dispose(); }
    const b=bake(bld,[1.2,.92,1.65][lod]), g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(b.pos,3)); g.setAttribute('normal',new THREE.BufferAttribute(b.nor,3)); g.setAttribute('aL',new THREE.BufferAttribute(b.aL,4)); g.setAttribute('aK',new THREE.BufferAttribute(b.aK,2)); b.ms.forEach((m,i)=>g.setAttribute('m'+i,new THREE.BufferAttribute(m,4,true))); g.setIndex(new THREE.BufferAttribute(b.idx,1));
    const e={g,SW:b.sc.SW,HW:b.sc.HW,bld}; GEO.set(k,e); return e; };
  // the lightest mesh that still looks smooth at this height in pixels (a finer one that's already built is used instead)
  FB.lodFor=(bld,px)=>{ const w= px>900? 1: px>430? 0: 2; for(const l of [1,0,2]){ if(l===w) return w; if((w===2||l===1&&w===0)&&GEO.has(geoKey(bld,l))) return l; } return w; };
  FB.make=function(scene,bld,o){ o=o||{}; const G=FB.geo(bld,o.lod), U=blankU(), mat=new THREE.ShaderMaterial({uniforms:U,vertexShader:VS,fragmentShader:FS}), mesh=new THREE.Mesh(G.g,mat); mesh.frustumCulled=false; mesh.matrixAutoUpdate=false; scene.add(mesh);
    U.uSW.value=G.SW; U.uHW.value=G.HW; if(!SKIN) SKIN=FB.plain('#fff',0,true); const hs=(bld.f?.88:1)*(1+.03*((bld.mus&&bld.mus.arms||.5)-.5));
    const hands={}; for(const s of [-1,1]){ hands[s]={}; for(const k of ['grip','open','relax']){ const m=new THREE.Mesh(handGeo(k,s<0),SKIN); m.matrixAutoUpdate=false; m.visible=false; m.frustumCulled=false; scene.add(m); hands[s][k]=m; } }
    const M=new THREE.Matrix4(), fig={mesh,U,hands,mat,
      heat(m,muteA,muteL,colFn){ U.uMute.value.set(muteA?1:0,muteL?1:0); FB.MUS.forEach((k,g)=>{ const w=m[k]||0, c= colFn? colFn(k,w): FB.workCol(w); if(!c) U.uHeat.value[g].set(0,0,0,0); else { const q=lin(c[0]); U.uHeat.value[g].set(q.x,q.y,q.z,c[1]==null?1:c[1]); } }); },
      // hold: {s: how far past the hand's point the handle sits}; ho: which way each palm faces
      pose(S,P,H){ const ext=[0,0]; for(const s of [-1,1]){ const a=S.arms[s], h=hands[s], q=H[s]; for(const k in h) h[k].visible=false; if(!a||!q){ continue; } const m=h[q.kind]; m.visible=true; const Y=nrm3(q.dir), Z=nrm3(orth3(q.back,Y)), X=cross3(Y,Z); let o0;
          if(q.kind==='grip'){ ext[s>0?1:0]=q.off-GRIP[0]*hs+.3; o0=sub3(sub3(add3(a.H,mul3(q.df,q.off)),mul3(Y,GRIP[0]*hs)),mul3(Z,GRIP[1]*hs)); }
          else { ext[s>0?1:0]=q.ext||0; o0=add3(add3(a.H,mul3(q.df,q.ext||0)),mul3(Z,-(q.drop||0))); }
          const c=p=>new THREE.Vector3(p[0],-p[1],-p[2]).multiplyScalar(hs); M.makeBasis(c(X),c(Y),c(Z)).setPosition(o0[0],-o0[1],-o0[2]); m.matrix.copy(M); m.matrixWorldNeedsUpdate=true; }
        if(P.br!=null) U.uBr.value=P.br*.9; poseU(U,S,P,{ext}); },
      lod(px){ const l=FB.lodFor(bld,px), g=FB.geo(bld,l); if(mesh.geometry!==g.g) mesh.geometry=g.g; },
      dispose(){ mat.dispose(); } };
    return fig; };
  FB.owns=g=>{ for(const e of GEO.values()) if(e.g===g) return true; for(const k in HANDS) if(HANDS[k]===g) return true; return false; };
  FB.ownsMat=m=>m===SKIN;
  // how hard a muscle works in a move: main, helping, a little
  FB.workCol=w=> w<=0? null: w>=1? ['#d8402c',1]: w>=.5? ['#ef8654',.96]: ['#f3bd72',.9];

  /* ---- how wide and deep the trunk is along its length, so arms and weights stay outside it ---- */
  const TD=new Map();
  FB.torsoDims=bld=>{ const k=geoKey(bld,'d'); if(TD.has(k)) return TD.get(k); const sc=sculpt(paramsOf(bld)), F=field({prims:sc.prims.filter(p=>p.z==='t')}), rows=[];
    const reach=(y,dx,dz)=>{ let a=0,b=34; for(let i=0;i<11;i++){ const m=(a+b)/2; if(F.far(dx*m,y,dz*m)<0) a=m; else b=m; } return a; };
    for(let i=0;i<=20;i++){ const t=i/20, y=t*52; let sd=0; for(const q of [70,90,110]){ const c=Math.cos(rad(q)), s=Math.sin(rad(q)); sd=Math.max(sd,reach(y,s,c)*s); } rows.push([t,Math.max(3,sd),Math.max(3,reach(y,.12,1)),-Math.max(3,reach(y,.12,-1))]); }
    if(TD.size>40) TD.clear(); TD.set(k,rows); return rows; };
})();
