/* ---------- the big model on the Body page ----------
   One large figure you can turn by hand, with every muscle coloured by what it has done this week or how rested it is.
   heroCard() is the only thing the page itself calls; everything else (drawing, dragging, tapping, colours) lives here.
   It draws with the app's one shared WebGL renderer (GL.R) and copies the picture into its own canvas, so opening and closing the
   page never adds a WebGL context. HERO.unmount() frees the rest (materials, pick target, floor) as soon as the canvas is gone. */
let HERO=null;
// made the first time the page asks for it (it leans on helpers from the app files, which load after this one)
const heroCard=()=>{ if(!HERO) HERO=heroMake(); return HERO.card(); };
function heroMake(){
  // where to look for each muscle: how far round to turn (either way), how high it sits, how close to come
  const LOOK={chest:[14,62,1.3],front_delts:[30,54,1.42],side_delts:[64,56,1.42],rear_delts:[146,56,1.42],biceps:[30,70,1.4],triceps:[146,69,1.4],forearms:[36,90,1.4],abs:[8,80,1.34],obliques:[40,82,1.36],lats:[160,72,1.3],upper_back:[176,60,1.34],traps:[170,50,1.42],lower_back:[178,86,1.36],glutes:[164,102,1.34],quads:[16,118,1.3],hamstrings:[170,120,1.32],adductors:[4,114,1.36],calves:[164,150,1.4]};
  const ORDER=['traps','front_delts','side_delts','rear_delts','chest','biceps','triceps','forearms','upper_back','lats','lower_back','abs','obliques','glutes','quads','adductors','hamstrings','calves'];
  const POSE={hip:[120,94.6],t:180.6,sh:0,aN:[1,7,15,9],aF:[1,7,15,9],lN:{to:[121,176,11.5],k:1,f:90},lF:{to:[121,176,11.5],k:1,f:90}}, AN={db:'none',toe:15,A:POSE,B:{},tAB:1,tBA:1,props:[]};
  const HOME={yaw:24,y:101.5,z:1}, FOV=17, SPAN=184;   // the camera's rest place; SPAN is how much height the frame holds
  let H=null, mode='week', sel=null, yaw0=HOME.yaw;
  const mix=(a,b,t)=>a+(b-a)*t, near=(a,b)=>((b-a)%360+540)%360-180, clamp=(x,a,b)=>x<a?a:x>b?b:x;

  /* ---- what the colours mean ---- */
  let DK='', DV=null;
  function data(){ const today=todayISO(), k=(S.updatedAt||0)+'|'+today+'|'+Object.keys(S.progress||{}).length; if(DV&&DK===k&&!DV.live) return DV;
    const ws=wkStart(today), T=autoTargets(ws), done={}, plan={}, live=hasWork(today)&&!((S.progress[today]||{}).fin);
    for(const d of wkDates(ws)){ const p=S.progress[d], did=hasWork(d); if(!did&&d<today) continue; const open=did&&d===today&&!(p||{}).fin;
      for(const it of itemsFor(d)){ const x=exOf(it); if(!x||x.warm||x.nc) continue; const n=did? doneOf(p,it): 0, left= did? (open? Math.max(0,it.sets-n): 0): it.sets; for(const [m,w] of Object.entries(x.m||{})) if(w>0){ if(n) done[m]=(done[m]||0)+n*w; if(left) plan[m]=(plan[m]||0)+left*w; } } }
    const ready=readyMap(today), sore=new Set(soreMs(today)), goal=m=> T[m]>0? T[m]: MINOR[m]&&TARGET[m]? TARGET[m][0]: 0, o={live};
    for(const m of ORDER) o[m]={done:done[m]||0,plan:plan[m]||0,goal:goal(m),ready:ready[m]==null?1:ready[m],sore:sore.has(m)};
    DK=k; return DV=o; }
  // soft amber when a little is done, through ember to coral at a full week (or freshly worked); never a cold colour
  const RAMP=[[0,'#f4c48a'],[.35,'#f2ad6c'],[.7,'#e8743f'],[1,'#d4452f']], REST=['#bd9f88',.7];
  const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)), ramp=v=>{ v=clamp(v,0,1); let i=1; while(v>RAMP[i][0]) i++; const [a,A]=RAMP[i-1],[b,B]=RAMP[i], t=(v-a)/(b-a), p=hex(A), q=hex(B); return '#'+p.map((x,j)=>Math.round(mix(x,q[j],t)).toString(16).padStart(2,'0')).join(''); };
  const colorOf=(m,D)=>{ const d=D[m]; if(mode==='ready'){ const f=1-d.ready; return f<.1? REST: [ramp(.12+.88*f),.97]; }
    const g=d.goal||6, v=d.done/g; if(v>.03) return [ramp(v),.97]; return d.plan>.4? [RAMP[0][1],.8]: REST; };
  const sets=x=>{ const v=Math.round(x*2)/2; return `${fmt(v)} ${v===1?'set':'sets'}`; };
  function line(m,D){ const d=D[m]; if(mode==='ready'){ return d.sore? 'You marked it sore. Give it another day.': d.ready>=.9? 'Rested and ready to train.': d.ready>=.6? 'Nearly rested. Light work is fine.': d.ready>=.3? 'Still recovering from your last workouts.': 'Worked hard lately. Best left to rest today.'; }
    const a= d.goal? `${fmt(Math.round(d.done*2)/2)} of ${sets(d.goal)} done this week`: `${sets(d.done)} done this week`; return a+(d.plan>.4? `, ${fmt(Math.round(d.plan*2)/2)} more planned.`: '.'); }
  function intro(D){ if(mode==='ready'){ const t=ORDER.filter(m=>D[m].ready<.85).sort((a,b)=>D[a].ready-D[b].ready).slice(0,3); return t.length? `Still recovering: ${mList(t)}.`: 'Everything is rested and ready.'; }
    const t=ORDER.filter(m=>D[m].done>.9).sort((a,b)=>D[b].done/(D[b].goal||8)-D[a].done/(D[a].goal||8)).slice(0,3); return t.length? `Most worked this week: ${mList(t)}.`: 'Nothing logged yet this week. Pale areas are coming up in your plan.'; }

  /* ---- the card ---- */
  const cap=()=>{ const D=data(), m=sel; return `<button class="iconb hnav" data-hero="prev" aria-label="Previous muscle">${ico('back')}</button>
      <div class="htxt"><b>${m? esc(mName(m)): 'Tap a muscle'}</b><span>${esc(m? line(m,D): intro(D))}</span></div>
      <button class="iconb hnav" data-hero="next" aria-label="Next muscle">${ico('fwd')}</button>${m? `<div class="hacts"><button class="btn ghost sm" data-hero="clear">Show all</button><button class="btn sm" data-act="mus" data-m="${m}">See details</button></div>`: ''}`; };
  const LEG={week:[['Coming up','up'],['Some','a'],['Full week','z']],ready:[['Rested','r'],['Nearly','a'],['Recovering','z']]};
  const legend=()=>`<ul class="hleg">${LEG[mode].map(([t,k])=>`<li><i class="h-${k}"></i>${t}</li>`).join('')}</ul>`;
  function card(){ if(!GLOK()) return ''; queueMicrotask(sync); const seg=[['week','This week'],['ready','Recovery']];
    return `<section class="card mmodel">${ttl('flame','Muscle map','push','Drag to turn. Tap a muscle to look closer.')}
      <div class="seg sm" role="group" aria-label="Color the muscles by">${seg.map(([k,n])=>`<button data-hero="${k}" aria-pressed="${mode===k}">${n}</button>`).join('')}</div>
      <div class="hstage" tabindex="0" role="application" aria-label="3D body. Left and right arrow keys turn it, up and down arrow keys move between muscles."><canvas class="hcv" aria-hidden="true"></canvas>
        <div class="hview hwho" role="group" aria-label="Figure">${[['m','Male'],['f','Female']].map(([k,n])=>`<button data-hero="fig" data-f="${k}" aria-pressed="${(BUILD.f?'f':'m')===k}">${n}</button>`).join('')}</div>
        <div class="hview"><button data-hero="front">Front</button><button data-hero="back">Back</button></div></div>
      ${legend()}<div class="hcap" aria-live="polite">${cap()}</div></section>`; }
  const redraw=()=>{ const c=$('.mmodel'); if(!c) return; $('.hcap',c).innerHTML=cap(); const l=$('.hleg',c); if(l) l.outerHTML=legend(); for(const b of $$('.seg button',c)) b.setAttribute('aria-pressed',String(b.dataset.hero===mode)); if(H){ H.D=null; wake(); } };

  /* ---- the scene ---- */
  const V=p=>new THREE.Vector3(p[0],-p[1],-p[2]), camDir=(yaw,pitch)=>{ const p=rad(yaw), f=rad(pitch), F=[-Math.cos(p),0,Math.sin(p)], R=[F[2],0,-F[0]], c=Math.cos(f), s=Math.sin(f); return {F:nrm3([F[0]*c,s,F[2]*c]), R, D:nrm3([-F[0]*s,c,-F[2]*s])}; };
  function mount(cv){ unmount(); const scene=new THREE.Scene(), bld=BUILD, fig=FB.make(scene,bld,{lod:0}), floor=GL.floorDisc(120,50); scene.add(floor); fig.U.uSoft.value=.86;   // every muscle is coloured here, so what they wear steps back to the colour of the body
    // the turntable: a thin ring on the floor that turns with the body, with a mark at the front
    const tm=FB.plain(FB.look.accent||'#c96a45',.1), ring=new THREE.Mesh(new THREE.TorusGeometry(33,.42,6,110),tm), mark=new THREE.Mesh(new THREE.BoxGeometry(4,.5,1),tm); ring.position.copy(V([120,GY+.25,0])); ring.rotation.x=Math.PI/2; ring.scale.z=.35; mark.position.copy(V([156,GY+.25,0])); scene.add(ring,mark);
    H={cv,scene,fig,floor,own:[ring,mark],holds:{},dbs:[],cords:[],sh:floor,size:0,bld:bodyKey?bodyKey(bld):'',cam:new THREE.PerspectiveCamera(FOV,1,100,2000),yaw:yaw0,v:0,to:null,y:HOME.y,z:HOME.z,W:0,Hh:0,t:0,last:0,br:0,cost:0,cur:FB.MUS.map(()=>null),pk:0,flash:0,rt:null,drag:null,dirty:true};
    if(sel) aim(sel); else if(!RM.matches){ H.yaw=yaw0-26; H.to=yaw0; }
    H.raf=requestAnimationFrame(tick); }
  function unmount(){ if(!H) return; cancelAnimationFrame(H.raf); H.fig.dispose(); H.floor.geometry.dispose(); H.floor.material.dispose(); for(const o of H.own){ o.geometry.dispose(); o.material.dispose(); } if(H.rt) H.rt.dispose(); if(H.pm) H.pm.dispose(); H.scene.clear(); yaw0=((Math.round(H.to==null?H.yaw:H.to)%360)+360)%360; H=null; }
  // the page redraws often: keep the same scene while the canvas is still there, start or stop when it comes or goes
  function sync(){ const cv=$('.mmodel .hcv'); if(!cv){ unmount(); return; } if(!H||H.cv!==cv||H.bld!==(bodyKey?bodyKey(BUILD):'')) mount(cv); else { H.D=null; wake(); } }
  const wake=()=>{ if(H){ H.dirty=true; if(!H.raf) H.raf=requestAnimationFrame(tick); } };
  function aim(m){ if(!H) return; const [a]=LOOK[m], p=near(H.yaw,a), q=near(H.yaw,-a); H.to=H.yaw+(Math.abs(p)<=Math.abs(q)? p: q); H.v=0; H.flash=1; wake(); }

  function tick(ts){ if(!H) return; H.raf=0; if(!H.cv.isConnected){ unmount(); return; }
    const r=H.cv.getBoundingClientRect(), seen=r.width>0&&r.bottom>0&&r.top<innerHeight&&!document.hidden; if(!seen){ H.raf=0; setTimeout(()=>{ if(H&&!H.raf) H.raf=requestAnimationFrame(tick); },400); return; }
    const dt=Math.min(.05,Math.max(.001,(ts-(H.last||ts-16))/1000)), still=RM.matches; let move=H.dirty;
    // turning: follow the finger, then coast to a stop, or ease round to a muscle
    if(H.drag){ move=true; } else if(H.to!=null){ const d=H.to-H.yaw; if(still||Math.abs(d)<.15){ H.yaw=H.to; H.to=null; } else H.yaw+=d*(1-Math.exp(-dt*5.2)); move=true; }
    else if(Math.abs(H.v)>1.5&&!still){ H.yaw+=H.v*dt; H.v*=Math.exp(-dt*3.4); move=true; } else H.v=0;
    const L=sel? LOOK[sel]: null, ty= L? mix(HOME.y,L[1],.82): HOME.y, tz= L? L[2]: HOME.z, k= still? 1: 1-Math.exp(-dt*5.2); if(Math.abs(ty-H.y)>.05||Math.abs(tz-H.z)>.002){ H.y=mix(H.y,ty,k); H.z=mix(H.z,tz,k); move=true; }
    // muscles ease from one colour to the next; the one you picked glows once and stays outlined, the rest step back
    if(!H.D) H.D=data(); const D=H.D, base=FB.look.base, U=H.fig.U; let hot=false; FB.MUS.forEach((m,g)=>{ let [c,a]=colorOf(m,D), q=FB.lin(c); if(sel&&sel!==m){ a*=.42; } else if(sel===m&&a<.75){ q=FB.lin('#efbd8c'); a=.95; } const t=[q.x,q.y,q.z,a], o=H.cur[g]; if(!o||still) H.cur[g]=t; else { const f=1-Math.exp(-dt*7); for(let i=0;i<4;i++){ if(Math.abs(t[i]-o[i])>.004) hot=true; o[i]=mix(o[i],t[i],f); } } U.uHeat.value[g].set(...H.cur[g]); });
    if(H.flash>0){ H.flash=still? 0: Math.max(0,H.flash-dt/1.1); hot=true; } const pt=sel? 1: 0; if(Math.abs(pt-H.pk)>.01){ H.pk=still? pt: mix(H.pk,pt,1-Math.exp(-dt*8)); hot=true; } else H.pk=pt;
    if(sel) H.pi=FB.MUS.indexOf(sel); U.uPick.value.set(H.pi==null?-1:H.pi,H.pk,Math.sin(Math.PI*Math.min(1,H.flash))*.5,0);
    if(hot) move=true;
    // breathing: about 13 breaths a minute, gentle enough that you notice it only when nothing else moves (a slow phone skips it)
    const breathe=!still&&H.cost<26; if(breathe){ H.t+=dt; if(!move&&ts-H.drawn>38) move=true; }
    H.last=ts; if(move){ const t0=performance.now(); draw(); H.cost=mix(H.cost,performance.now()-t0,.15); H.drawn=ts; H.dirty=false; }
    if(breathe||H.drag||H.to!=null||H.v||hot||Math.abs(tz-H.z)>.002) H.raf=requestAnimationFrame(tick); }

  function camera(W,Hh){ const c=H.cam, {F,R,D}=camDir(H.yaw,5), asp=W/Hh, span=Math.max(SPAN,92/asp)/H.z, dist=span/2/Math.tan(rad(FOV)/2), O=[120,H.y,0]; c.aspect=asp; c.position.copy(V(O)).addScaledVector(V(F),-dist); c.up.copy(V(D)).multiplyScalar(-1); c.lookAt(V(O)); c.updateProjectionMatrix(); c.updateMatrixWorld(); FB.light(F,R,D); return c; }
  function draw(){ const cv=H.cv, dpr=Math.min(2,window.devicePixelRatio||1), W=Math.max(2,Math.round(cv.clientWidth*dpr)), Hh=Math.max(2,Math.round(cv.clientHeight*dpr)); if(cv.width!==W) cv.width=W; if(cv.height!==Hh) cv.height=Hh;
    const b=RM.matches? 0: Math.sin(H.t*2*Math.PI/4.6), P=Object.assign({},POSE,{sh:.35*b}); H.fig.U.uBr.value=.5+.5*b; GL.pose(H,AN,P,H.bldO||(H.bldO=BUILD));
    const cam=camera(W,Hh), R=GL.R; GL.fit(W,Hh); R.setScissorTest(false); R.setViewport(0,0,W,Hh); R.clear(); R.render(H.scene,cam); const x=cv.getContext('2d'); x.clearRect(0,0,W,Hh); x.drawImage(R.domElement,0,GL.bufH()-Hh,W,Hh,0,0,W,Hh); }
  // which muscle is under a point: the body is drawn once more into a tiny square, each muscle in its own flat colour
  function pick(px,py){ const cv=H.cv, r=cv.getBoundingClientRect(), W=r.width, Hh=r.height, N=25, R=GL.R; if(!H.rt) H.rt=new THREE.WebGLRenderTarget(N,N); if(!H.pm) H.pm=FB.pickMat(H.fig.U); const cam=camera(W,Hh), hid=[]; cam.setViewOffset(W,Hh,Math.round(px-r.left)-(N>>1),Math.round(py-r.top)-(N>>1),N,N);
    for(const o of H.scene.children) if(o!==H.fig.mesh&&o.visible){ o.visible=false; hid.push(o); } H.fig.mesh.material=H.pm; R.setRenderTarget(H.rt); R.setViewport(0,0,N,N); R.clear(); R.render(H.scene,cam); const buf=new Uint8Array(N*N*4); R.readRenderTargetPixels(H.rt,0,0,N,N,buf); R.setRenderTarget(null); H.fig.mesh.material=H.fig.mat; hid.forEach(o=>o.visible=true); cam.clearViewOffset();
    let best=null, bd=1e9, body=false; for(let y=0;y<N;y++) for(let x=0;x<N;x++){ const i=(y*N+x)*4, id=buf[i]; if(buf[i+3]) body=true; if(!id||!buf[i+3]) continue; const d=(x-(N>>1))**2+(y-(N>>1))**2; if(d<bd){ bd=d; best=FB.MUS[id-1]; } }
    return {m:best,body}; }
  function choose(m){ sel=m; if(m) aim(m); redraw(); }

  /* ---- hands on it: the side you touch follows your finger ---- */
  document.addEventListener('pointerdown',e=>{ const st=e.target.closest&&e.target.closest('.hstage'); if(!st||!H||e.button>0||e.target.closest('button')) return; H.drag={id:e.pointerId,x:e.clientX,y:e.clientY,x0:e.clientX,t:performance.now(),yaw:H.yaw,h:[]}; H.to=null; H.v=0; try{ st.setPointerCapture(e.pointerId); }catch(_){} wake(); });
  document.addEventListener('pointermove',e=>{ const g=H&&H.drag; if(!g||g.id!==e.pointerId) return; const now=performance.now(); H.yaw=g.yaw+(e.clientX-g.x0)*.5; g.h.push([now,e.clientX]); while(g.h.length>2&&now-g.h[0][0]>90) g.h.shift(); wake(); });
  const up=e=>{ const g=H&&H.drag; if(!g||g.id!==e.pointerId) return; H.drag=null; const now=performance.now(), dx=e.clientX-g.x0, dy=e.clientY-g.y;
    if(e.type==='pointerup'&&Math.hypot(dx,dy)<7&&now-g.t<450){ const p=pick(e.clientX,e.clientY); choose(p.m&&p.m!==sel? p.m: null); return; }
    const a=g.h[0], b=g.h[g.h.length-1]; if(a&&b&&b[0]>a[0]&&now-b[0]<90) H.v=clamp((b[1]-a[1])/(b[0]-a[0])*500,-520,520); wake(); };
  document.addEventListener('pointerup',up); document.addEventListener('pointercancel',up);
  document.addEventListener('keydown',e=>{ if(!H||!(e.target.classList&&e.target.classList.contains('hstage'))) return; const k=e.key; if(k==='ArrowLeft'||k==='ArrowRight'){ H.to=(H.to==null?H.yaw:H.to)+(k==='ArrowLeft'?-30:30); wake(); } else if(k==='ArrowUp'||k==='ArrowDown') step(k==='ArrowDown'?1:-1); else if(k==='Escape'&&sel) choose(null); else return; e.preventDefault(); });
  const step=d=>{ const i=sel? ORDER.indexOf(sel): (d>0?-1:0); choose(ORDER[(i+d+ORDER.length)%ORDER.length]); };
  document.addEventListener('click',e=>{ const b=e.target.closest&&e.target.closest('[data-hero]'); if(!b) return; const a=b.dataset.hero; if(a==='next') step(1); else if(a==='prev') step(-1); else if(a==='clear') choose(null); else if(a==='week'||a==='ready'){ mode=a; redraw(); }
    else if(a==='fig'){ const f=b.dataset.f; if((BUILD.f?'f':'m')===f) return; S.body.fig=f; bodyChanged(); toast(`${f==='f'?'Female':'Male'} figure, here and in every exercise.`); const n=$(`.hwho [data-f="${f}"]`); if(n) n.focus({preventScroll:true}); }
    else if(H){ sel=null; H.to=H.yaw+near(H.yaw,a==='back'?180:0); redraw(); } });
  document.addEventListener('visibilitychange',wake); addEventListener('resize',wake); RM.addEventListener&&RM.addEventListener('change',wake);
  // leaving the page takes the canvas with it: free everything then, not at the next visit
  new MutationObserver(()=>{ if(H&&!H.cv.isConnected) unmount(); }).observe(document.documentElement,{childList:true,subtree:true});
  return {card,unmount,choose,step,pick,state:()=>H&&({yaw:H.yaw,sel,mode,z:H.z,y:H.y,to:H.to,v:H.v,W:H.cv.width,Hh:H.cv.height,cost:H.cost}),get on(){ return !!H; }};
}
