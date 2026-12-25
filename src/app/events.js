/* ---------- sheets ---------- */
let lastFocus=null, sheetStack=[];
// SHFN: what draws the sheet on top, so any change can redraw it (reTop) and closing one shows the one under it up to date
let RESHEET=false, SHFN=null;
const reTop=()=>{ if(!$('#sheet').hidden&&SHFN) reSheet(SHFN); };
// (on one of the Menu's pages there are no sheets: what would be one becomes a page of its own, menu.js)
// here: open it as a sheet all the same (Equipment's setup sheets, so you keep your place in the list)
function openSheet(html,fn,here){ if(CAP){ CAP.html=html; return; } if(onPage()&&!here){ if(RESHEET) render(); else subPage(html,fn); return; }
  const sh0=$('#sheet'), sn=$('.shin',sh0);
  // redrawing the sheet that's already up: change only what changed, so it doesn't flash or replay its slide-in
  if(RESHEET&&!sh0.hidden&&sn){ if(fn) SHFN=fn; morphHTML(sn,html); animRun(); return; }
  if(sh0.hidden) lastFocus=document.activeElement; else sheetStack.push({html:sn.innerHTML,fn:SHFN,top:sn.scrollTop}); SHFN=fn||null;
  const sh=$('#sheet'); sh.innerHTML=`<div class="shin" role="dialog" aria-modal="true">${html}</div>`; sh.hidden=false; document.body.style.overflow='hidden';
  // over the workout, a sheet is its own solid layer: the workout under it is taken off the screen and holds still (holdSes)
  if(SES&&!$('#ses').hidden){ sh.classList.add('over'); $('#ses').classList.add('under'); holdSes(true); } animRun(); const c=$('[data-act=close]',sh); c&&c.focus({preventScroll:true}); }
function closeSheet(){ const sh=$('#sheet'); if(sh.hidden){ if(ui.view==='sub') pageBack(); return; }
  const lv=sheetStack.length-1, done=EDIT&&!EDIT.pg&&lv<EDIT.level;
  if(sheetStack.length){ const b=sheetStack.pop(), sn=$('.shin',sh); SHFN=b.fn; if(done) editEnd(); sn.innerHTML=b.html; if(b.fn) reSheet(b.fn); sn.scrollTop=b.top||0; animRun(); return; }
  SHFN=null; sh.hidden=true; sh.innerHTML=''; sh.classList.remove('over'); $('#ses').classList.remove('under'); if(!WQ) holdSes(false); document.body.style.overflow=''; ui.gdraft=null; ui.msheet=null; ui.covOpen=null; if(lastFocus&&lastFocus.isConnected) lastFocus.focus({preventScroll:true}); if(done) editEnd(); if(ui.gs) gearDone(); }
function closeAll(){ sheetStack=[]; if($('#sheet').hidden&&ui.view==='sub'){ let n=1; while(n<ui.nav.length&&ui.nav[ui.nav.length-n].v==='sub') n++; pageBack(n); return; } closeSheet(); }
// the page behind a sheet never moves under your finger: a sheet long enough to scroll keeps the scroll to itself (.shin), and on a
// short one, or the dimmed part around it, a drag up or down does nothing
{ const sh=$('#sheet'); let tx=0, ty=0; sh.addEventListener('touchstart',e=>{ tx=e.touches[0].clientX; ty=e.touches[0].clientY; },{passive:true});
  sh.addEventListener('touchmove',e=>{ const t=e.touches[0]; if(e.touches.length>1||!e.cancelable||Math.abs(t.clientY-ty)<=Math.abs(t.clientX-tx)) return;
    for(let q=e.target;q&&q!==sh;q=q.parentElement) if(q.scrollHeight>q.clientHeight+1&&/auto|scroll/.test(getComputedStyle(q).overflowY)) return; e.preventDefault(); },{passive:false}); }
// redraw the open sheet in place, keeping its scroll position
function reSheet(fn){ if(onPage()){ render(); return; } const sh=$('#sheet'), st=sh.hidden?0:$('.shin',sh).scrollTop; RESHEET=true; try{ fn(); } finally{ RESHEET=false; } const n=$('#sheet .shin'); if(n) n.scrollTop=st; }

/* ---------- render ---------- */
const LOGO='<svg viewBox="0 0 32 32" aria-hidden="true"><rect x="3" y="11" width="4" height="10" rx="1.6"/><rect x="25" y="11" width="4" height="10" rx="1.6"/><rect x="7.5" y="8" width="4" height="16" rx="1.6"/><rect x="20.5" y="8" width="4" height="16" rx="1.6"/><rect x="11" y="14.6" width="10" height="2.8" rx="1.2"/></svg>';
let ANCHOR=null;
const VIEWS={today:viewToday, plan:viewTrain, exercises:()=>{ ui.trainTab='lib'; ui.bview='home'; return viewTrain(); }, progress:viewHealth, builder:viewBuilder,
  menu:viewMenu, loadouts:viewLoadouts, sched:viewSched, focus:viewFocus, profile:viewProfile, safety:viewSafety, looks:viewLooks, prefs:viewPrefs, data:viewData, about:viewAbout, sub:viewSub};
let LASTV='';
function render(){
  const setup=!!ui.setup; if(!setup){ autoMove(); autoFold(); } document.body.dataset.view= setup? 'setup': ui.view;
  // a page opened over a tab leaves that tab lit: it's where the back button goes
  const root=ui.nav.length? ui.nav[0].v: ui.view, tv= MENU_PAGES.includes(root)? 'menu': (root==='builder'||root==='exercises')? 'plan': root; if(LPREV&&ui.view!=='looks') endTry(1);
  const AV=appView(); $('.tabbar').style.setProperty('--tabs',String(1+Object.values(AV.tabs).filter(Boolean).length));
  $$('.tab').forEach(b=>{ b.hidden=AV.tabs[b.dataset.go]===false; b.setAttribute('aria-current', !setup&&b.dataset.go===tv?'page':'false'); });
  const kx={}; for(const el of $$('[data-keepx]')) kx[el.dataset.keepx]=el.scrollLeft;
  const sesUp=!setup&&ui.view==='today'&&SES&&SES===ui.date&&!$('#ses').hidden&&!$('#ses').classList.contains('leave')&&sesLive(SES);
  // the same page again: change only what changed, so nothing blinks, pictures keep moving and the scroll stays put.
  // A different page is drawn fresh.
  if(!sesUp){ const m=$('#main'), key= setup? 'setup:'+(ui.setup.i||0): ui.view+(ui.view==='plan'?':'+(ui.trainTab||'plan'): ui.view==='progress'? ':'+healthTab(): ui.view==='sub'? ':'+ui.sub: ''), html= setup? viewSetup(): VIEWS[ui.view]();
    if(key===LASTV&&m.firstChild) morphHTML(m,html); else { m.innerHTML=html; LASTV=key; }
    // a page opened over another comes in from the right, once
    if(ui.pgIn){ ui.pgIn=0; const b=$('.pgb',m); if(b){ b.classList.add('in'); b.addEventListener('animationend',()=>b.classList.remove('in'),{once:true}); } } }
  renderSes();
  // a workout is open: the moving patterns and shimmers behind it stop (looks.css)
  document.body.toggleAttribute('data-calm',!setup&&!!SES&&!$('#ses').hidden);
  // an open muscle sheet is redrawn in place, so its numbers follow every change
  const shin=$('#sheet .shin'); if(ui.msheet&&shin&&$('.msheet',shin)){ const st=shin.scrollTop; morphHTML(shin,muscleSheet(ui.msheet)); shin.scrollTop=st; }
  if(ANCHOR){ const el=$(`${ANCHOR.sheet?'#sheet':'#main'} [data-anchor="${ANCHOR.id}"]`); if(el){ const dy=el.getBoundingClientRect().top-ANCHOR.top; if(Math.abs(dy)>1){ if(ANCHOR.sheet&&shin) shin.scrollTop+=dy; else scrollBy({top:dy,behavior:'instant'}); } } ANCHOR=null; }
  for(const el of $$('[data-keepx]')){ if(el.dataset.keepx in kx) el.scrollLeft=kx[el.dataset.keepx]; else { const on=$('.on',el); if(on) el.scrollLeft=Math.max(0,on.offsetLeft-el.offsetLeft-20); } }
  for(const el of $$('[data-keepx]')){ const on=$('.on',el); if(on){ const a=on.offsetLeft-el.offsetLeft, b=a+on.offsetWidth; if(a<el.scrollLeft||b>el.scrollLeft+el.clientWidth) el.scrollTo({left:Math.max(0,a-20),behavior:RM.matches?'auto':'smooth'}); } }
}
// keep the workout window inside the screen so the set button never needs scrolling to reach
// the workout session sizes itself to the screen (see .ses), so nothing here needs measuring any more
function fitWin(){}
// light up an exercise in the row of names right away, and slide the row to it (before the card has finished moving)
function syncTabs(id,dur){ const el=$('#ses .xcar'); if(!el) return; for(const b of $$('.xt',el)){ const on=b.dataset.id===id; b.classList.toggle('on',on); b.setAttribute('aria-selected',String(on)); } carGo(!RM.matches,dur); }
addEventListener('resize',()=>fitWin());
// Equipment's category chips get a solid back once they're stuck under the title bar
addEventListener('scroll',()=>{ const j=$('.eqjump'); document.body.toggleAttribute('data-eqs',!!j&&j.getBoundingClientRect().top<=(parseFloat(getComputedStyle(j).top)||0)+1); },{passive:true});
addEventListener('scroll',()=>{ if(!$('#toast').hidden&&performance.now()-(toast.at||0)>600) hideToast(); },{passive:true});

/* ---------- animation loop ---------- */
let lastF=0, ANRAF=0;
function anim(ts){ ANRAF=0;
  // the workout covers the page behind it, and a sheet (or the pulled-down list) covers the workout: only what's on top moves
  const over=HOLD.on, on= over? '#sheet [data-anim]': SES&&!$('#ses').hidden? '#ses [data-anim],#sheet [data-anim]': '[data-anim]';
  if(ts-lastF>33&&!(SW&&SW.on)){ lastF=ts; const L=$$(on); for(const el of L) paintAnim(el,ts);
    // nothing moving in what's on top: the loop stops until it closes or shows a figure (animRun)
    if(over&&!L.length) return; }
  animRun();
}
function animRun(){ if(!ANRAF) ANRAF=requestAnimationFrame(anim); }
function paintAnim(el,ts){
      if(el.dataset.paused) return; const r=el.getBoundingClientRect(); if(r.bottom<0||r.top>innerHeight||!r.width) return;
      if(!el.dataset.t0) el.dataset.t0=ts; if(!el.dataset.fid) el.dataset.fid='a'+(++FIGN)+'_';
      const id=el.dataset.anim, sec=(ts-el.dataset.t0)/1000, ph=phaseAt(EX[id].anim,sec), u=RM.matches?(ph.u>.5?1:0):ph.u, ms=RM.matches? null: sec;
      const cv=el.querySelector('canvas.figc');
      if(cv&&cv.dataset.mode==='orbit'){ if(el.dataset.auto==='1'){ const dt=el.dataset.lt? ts-el.dataset.lt: 0; ui.yaw=(+el.dataset.yaw+dt*.018)%360; el.dataset.yaw=ui.yaw; } el.dataset.lt=ts; GL.orbit(cv,id,u,+el.dataset.yaw,ms); }
      else if(cv){ GL.paint(cv,id,u,cv.dataset.mode||'both',undefined,undefined,ms); cv.dataset.done=1; }
      else { const g=el.querySelector('.figg'), sv=el.querySelector('svg'); if(g) g.innerHTML=figInner(id,u,el.dataset.fid,(sv&&sv.dataset.mode)||'both'); }
      const lab=el.querySelector('.phase'), txt=ph.lab+(ph.n>=1?` · ${ph.n} sec`:''); if(lab&&lab.textContent!==txt) lab.textContent=txt;
}
animRun();
// still pictures (steps, thumbnails, build preview) are painted when they scroll into view, a few per frame,
// so a tab appears at once and the pictures fill in; each one is drawn once and copied from a cache after that
let paintQ=false; const PQ=new Set();
const io= 'IntersectionObserver' in window? new IntersectionObserver(es=>{ for(const e of es) if(e.isIntersecting){ PQ.add(e.target); io.unobserve(e.target); } pump(); },{rootMargin:'300px 0px'}): null;
let pumping=false;
function pump(){ if(pumping||!PQ.size) return; pumping=true; requestAnimationFrame(function step(){ const t0=performance.now();
    for(const cv of PQ){ PQ.delete(cv); if(!cv.isConnected||!cv.clientWidth) continue; paintOne(cv); if(performance.now()-t0>10) break; }
    if(PQ.size) requestAnimationFrame(step); else pumping=false; }); }
function paintOne(cv){ const id=cv.dataset.fig, bld= id==='STAND'&&cv.dataset.bld? JSON.parse(cv.dataset.bld): BUILD, m= cv.dataset.m? JSON.parse(cv.dataset.m): undefined;
  try{ GL.paint(cv,id,+(cv.dataset.u||0),cv.dataset.mode||'both',bld,m); cv.dataset.done=1; }catch(e){ console.error(e); } }
function paintStills(all){ paintQ=false; if(!GLOK()) return; GL.theme();
  for(const cv of $$('canvas.figc')){ if(cv.closest('[data-anim]')||(!all&&(cv.dataset.done||cv.dataset.q))) continue;
    if(all) delete cv.dataset.done;
    if(io&&!all){ cv.dataset.q=1; io.observe(cv); } else { PQ.add(cv); } }
  pump(); }
const queuePaint=()=>{ if(!paintQ){ paintQ=true; requestAnimationFrame(()=>paintStills(false)); } };
new MutationObserver(queuePaint).observe(document.body,{childList:true,subtree:true});
addEventListener('resize',()=>requestAnimationFrame(()=>paintStills(true)));
matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change',()=>paintStills(true));
// work out every exercise's picture frame while the app is idle, so the Exercises tab opens instantly
(window.requestIdleCallback||(f=>setTimeout(f,400)))(function warm(dl){ const ids=Object.keys(EX); let i=0;
  (function go(d){ while(i<ids.length&&(!d||d.timeRemaining()>4)){ try{ vbox(ids[i],bestView(ids[i])); }catch(e){} i++; } if(i<ids.length) (window.requestIdleCallback||(f=>setTimeout(f,50)))(go); })(dl); });

/* ---------- gestures ---------- */
// 360 view: drag sideways to turn the figure
let OR=null;
document.addEventListener('pointerdown',e=>{ const st=e.target.closest('.stage.orbit'); if(!st||e.target.closest('button')) return;
  OR={id:e.pointerId,x:e.clientX,yaw:+st.dataset.yaw,el:st}; st.dataset.auto='0'; try{ st.setPointerCapture(e.pointerId); }catch(_){}});
document.addEventListener('pointermove',e=>{ if(!OR||e.pointerId!==OR.id) return; ui.yaw=((OR.yaw+(e.clientX-OR.x)*.55)%360+360)%360; OR.el.dataset.yaw=ui.yaw; });
const orEnd=e=>{ if(OR&&e.pointerId===OR.id) OR=null; }; document.addEventListener('pointerup',orEnd); document.addEventListener('pointercancel',orEnd);
// swipe the exercise card to move one exercise forward or back; the next card slides in under your finger
let SW=null, swallow=false;
// steps: a sideways swipe on the picture moves to the next or previous step
let STP=null;
document.addEventListener('pointerdown',e=>{ const f=e.target.closest('.stswipe'); if(!f||e.button>0) return; STP={id:e.pointerId,x:e.clientX,y:e.clientY,f}; });
document.addEventListener('pointermove',e=>{ if(!STP||e.pointerId!==STP.id) return; const dx=e.clientX-STP.x, dy=e.clientY-STP.y;
  if(Math.abs(dy)>Math.abs(dx)&&Math.abs(dy)>10){ STP.f.style.transform=''; STP=null; return; } STP.f.style.transition='none'; STP.f.style.transform=`translateX(${dx*.35}px)`; });
const stpEnd=e=>{ if(!STP||e.pointerId!==STP.id) return; const dx=e.clientX-STP.x, f=STP.f; STP=null; f.style.transition='transform .2s ease-out'; f.style.transform='';
  if(Math.abs(dx)>36){ const n=stepUs(sesCur(ui.date,itemsFor(ui.date),S.progress[ui.date]||{d:{}}).ex).length, q=ui.step+(dx<0?1:-1);
    if(q>=0&&q<n){ swallow=true; setTimeout(()=>swallow=false,300); ui.stepDir= dx<0? 1: -1; ui.step=q; render(); } } };
document.addEventListener('pointerup',stpEnd); document.addEventListener('pointercancel',e=>{ if(STP&&e.pointerId===STP.id){ STP.f.style.transform=''; STP=null; } });
document.addEventListener('pointerdown',e=>{ const pane=e.target.closest('.win .pane'); if(!pane||OR||e.button>0||e.target.closest('.orbit,.stswipe,input,select,textarea,.qedit')) return;
  SW={id:e.pointerId,x:e.clientX,y:e.clientY,t:performance.now(),pane,on:false,dx:0}; });
document.addEventListener('pointermove',e=>{ if(!SW||e.pointerId!==SW.id) return; const dx=e.clientX-SW.x, dy=e.clientY-SW.y;
  if(!SW.on){ if(Math.abs(dx)<8) { if(Math.abs(dy)>12) SW=null; return; } if(Math.abs(dy)>Math.abs(dx)*.9){ SW=null; return; } swStart(); SW.x0=dx; }
  SW.dx=dx-(SW.x0>0?8:-8); const now=performance.now(); (SW.hist=SW.hist||[]).push([now,SW.dx]); while(SW.hist.length>2&&now-SW.hist[0][0]>90) SW.hist.shift();
  // one transform per frame, however fast the pointer events come in
  if(!SW.raf) SW.raf=requestAnimationFrame(()=>{ if(SW){ SW.raf=0; swMove(); } }); });
document.addEventListener('pointerup',e=>{ if(SW&&e.pointerId===SW.id){ if(SW.on) swEnd(); SW=null; } });
document.addEventListener('pointercancel',e=>{ if(SW&&e.pointerId===SW.id){ if(SW.on) swBack(); SW=null; } });
document.addEventListener('click',e=>{ if(swallow){ swallow=false; e.stopPropagation(); e.preventDefault(); } },true);
function swNeighbors(){ const items=itemsFor(ui.date), p=S.progress[ui.date]||{d:{}}, c=sesCur(ui.date,items,p), k=c? items.indexOf(c): items.length;
  // a card you can't land on (the timed move stays on screen while its timer runs) isn't offered
  const ok=it=> it&&showsMove(it.id)? it: null;
  return [ok(items[k-1]||null), ok(items[k+1]||(c?{id:'fin'}:null))]; }
// would picking this move put it on screen? (not while another move's timer runs, nor in a rest's last seconds)
function showsMove(id){ const items=itemsFor(ui.date), p=S.progress[ui.date]||{d:{}}, was=ui.active; ui.active=id; const t=sesCur(ui.date,items,p); ui.active=was; return (t?t.id:'fin')===id; }
// the card that slides in looks exactly like the real one (a still picture, so it stays light)
function peekHTML(it){ const keep=[ui.pane,ui.spin,ui.edit,ui.fx,ui.fxSwap,ui.logv]; ui.pane='watch'; ui.spin=false; ui.edit=null; ui.fx=null; ui.fxSwap=null; ui.logv=null;
  const items=itemsFor(ui.date), p=S.progress[ui.date]||{d:{}}, h= it.id==='fin'? finPane(items,p,ui.date): paneFor(it,items,p,ui.date); [ui.pane,ui.spin,ui.edit,ui.fx,ui.fxSwap,ui.logv]=keep;
  return h.replace(/ data-anim="/g,' data-still="').replace(/ data-act="/g,' data-x="').replace(/ id="/g,' data-id2="'); }
function makePeek(w,pane,k,it,hidden){ const el=document.createElement('div'); el.className='pane peek'; el.setAttribute('aria-hidden','true'); el.dataset.for=it.id;
  el.style.cssText=`top:${pane.offsetTop}px;height:${pane.offsetHeight}px;width:${pane.offsetWidth}px;left:${pane.offsetLeft+(k==='nx'?pane.offsetWidth:-pane.offsetWidth)}px${hidden?';visibility:hidden':''}`;
  el.innerHTML=peekHTML(it); w.appendChild(el); fitNames(el); cueFit(el); el.scrollTop=0;
  if(GLOK()){ GL.theme(); for(const cv of $$('canvas.figc',el)) if(!cv.dataset.done) paintOne(cv); }
  return el; }
// the cards either side of this one, built and painted while the screen is idle
function prepPeeks(){ const ses=$('#ses'), pane=ses&&!ses.hidden&&$('.win .pane:not(.peek)',ses); if(!pane||SW||STP) return; const w=pane.closest('.win');
  for(const old of $$('.peek.prep',w)) old.remove();
  const [pv,nx]=swNeighbors(); for(const [k,it] of [['pv',pv],['nx',nx]]) if(it){ const el=makePeek(w,pane,k,it,true); el.classList.add('prep'); el.dataset.k=k; } }
function swStart(){ const w=SW.pane.closest('.win'), pane=SW.pane, [pv,nx]=swNeighbors(); SW.on=true; SW.w=pane.offsetWidth; SW.pv=pv; SW.nx=nx;
  try{ pane.setPointerCapture(SW.id); }catch(_){}
  pane.classList.add('drag'); SW.peeks={};
  for(const [k,it] of [['pv',pv],['nx',nx]]) if(it){ let el=$(`.peek.prep[data-k="${k}"]`,w);
    if(el&&el.dataset.for===it.id){ el.classList.remove('prep'); el.style.top=pane.offsetTop+'px'; el.style.height=pane.offsetHeight+'px'; el.style.width=SW.w+'px'; el.style.left=(pane.offsetLeft+(k==='nx'?SW.w:-SW.w))+'px'; el.style.visibility=''; }
    else { if(el) el.remove(); el=makePeek(w,pane,k,it,false); }
    SW.peeks[k]=el; }
  for(const old of $$('.peek.prep',w)) old.remove(); }
function swMove(){ const {pane,w}=SW; let dx=SW.dx; if((dx<0&&!SW.nx)||(dx>0&&!SW.pv)) dx=Math.sign(dx)*Math.pow(Math.abs(dx),.75);
  const p=Math.min(1,Math.abs(dx)/w); pane.style.transform=`translate3d(${dx}px,0,0) scale(${1-.04*p})`; pane.style.opacity=String(1-.2*p);
  for(const k in SW.peeks){ const el=SW.peeks[k]; el.style.transform=`translate3d(${dx}px,0,0) scale(${.96+.04*p})`; }
  if(CAR.pos!=null){ cancelAnimationFrame(CAR.raf); CAR.raf=0; CAR.drag=Math.max(-1,Math.min(1,-dx/w)); carLay(); } }
function swEnd(){ swallow=true; setTimeout(()=>swallow=false,350); const h=SW.hist||[], h0=h[0]||[SW.t,0], h1=h[h.length-1]||[performance.now(),SW.dx];
  const v=(h1[1]-h0[1])/Math.max(16,h1[0]-h0[0]), dir= SW.dx<0? 'nx': 'pv', tgt=SW[dir];
  const quick=performance.now()-SW.t<260&&Math.abs(SW.dx)>28;
  if(SW.raf){ cancelAnimationFrame(SW.raf); SW.raf=0; }
  if(tgt&&(Math.abs(SW.dx)>SW.w*.2||(Math.abs(v)>.28&&Math.abs(SW.dx)>18&&Math.sign(v)===Math.sign(SW.dx))||quick)){ const S2=SW, sign= dir==='nx'? -1: 1;
    // finish at the speed of the flick: a fast flick lands fast, a slow drag eases in
    const left=S2.w-Math.abs(S2.dx), dur=RM.matches? 0: Math.round(Math.max(130,Math.min(260,left/Math.max(1.1,Math.abs(v)))));
    S2.pane.style.transition=S2.peeks[dir].style.transition=`transform ${dur}ms cubic-bezier(.2,.8,.25,1), opacity ${dur}ms ease-out`;
    S2.pane.style.transform=`translate3d(${sign*S2.w}px,0,0) scale(.96)`; S2.pane.style.opacity='0'; S2.peeks[dir].style.transform=`translate3d(${sign*S2.w}px,0,0) scale(1)`;
    phaseTo(tgt.id); syncTabs(tgt.id,dur+60);
    setTimeout(()=>{ ui.active=tgt.id; ui.pane='watch'; ui.step=0; ui.edit=null; ui.fx=null; ui.noSlide=1; render(); },dur+10); }
  else swBack(); }
// tapping the move beside this one (its name, or Next exercise) slides the cards across exactly as a swipe does:
// the card next door is already built and painted, so it moves at once and the real one takes its place when it lands
function tapSlide(id){ const ses=$('#ses'), pane=ses&&!ses.hidden&&$('.win .pane:not(.peek)',ses); if(!pane||SW||RM.matches) return false;
  const [pv,nx]=swNeighbors(), k= nx&&nx.id===id? 'nx': pv&&pv.id===id? 'pv': null; if(!k) return false;
  const w=pane.closest('.win'), el=$(`.peek.prep[data-k="${k}"]`,w); if(!el||el.dataset.for!==id) return false;
  const W=pane.offsetWidth, sign= k==='nx'? -1: 1, dur=250; swallow=true; setTimeout(()=>swallow=false,dur+60);
  el.classList.remove('prep'); el.style.top=pane.offsetTop+'px'; el.style.height=pane.offsetHeight+'px'; el.style.width=W+'px'; el.style.left=(pane.offsetLeft-sign*W)+'px'; el.style.visibility=''; el.scrollTop=0;
  pane.classList.add('drag'); void el.offsetWidth;
  pane.style.transition=el.style.transition=`transform ${dur}ms cubic-bezier(.2,.8,.25,1), opacity ${dur}ms ease-out`;
  pane.style.transform=`translate3d(${sign*W}px,0,0) scale(.96)`; pane.style.opacity='0'; el.style.transform=`translate3d(${sign*W}px,0,0)`;
  phaseTo(id); syncTabs(id,dur+40);
  setTimeout(()=>{ swallow=false; ui.active=id; ui.pane='watch'; ui.step=0; ui.edit=null; ui.fx=null; ui.logv=null; ui.noSlide=1; render(); },dur+10);
  return true; }
function swBack(){ const S2=SW, dur=RM.matches?0:200; if(S2.raf){ cancelAnimationFrame(S2.raf); S2.raf=0; } S2.pane.style.transition=`transform ${dur}ms cubic-bezier(.2,.8,.25,1), opacity ${dur}ms`; S2.pane.style.transform=''; S2.pane.style.opacity='';
  for(const k in S2.peeks){ const el=S2.peeks[k]; el.style.transition=`transform ${dur}ms cubic-bezier(.2,.8,.25,1)`; el.style.transform=''; }
  if(CAR.pos!=null&&CAR.drag) carGo(!RM.matches,dur);
  setTimeout(()=>{ for(const k in S2.peeks) S2.peeks[k].remove(); S2.pane.classList.remove('drag'); S2.pane.style.transition=''; prepPeeks(); },dur+20); }

/* ---------- edits ---------- */
// open Plan with the designer in view
// open Build on the fresh-week builder (the designer)
// muscle work for the week being edited: a day's change counts against that calendar week, everything else against the week template open in Build
const opVol=op=> op&&op.date? wkPlanVol(wkStart(op.date)): tplVol(wkTpl());
function toDesigner(){ ui.bview='wiz'; ui.wiz={kind:'weekfresh'}; go('plan'); scrollTo(0,0); }
// open one of your weeks in Build
function toWeek(w){ ui.bview='week'; ui.btpl=w; closeAll(); if(ui.view!=='plan') go('plan'); else render(); scrollTo(0,0); }
// (weight: worked out for you, like a swap; bodyweight and band moves are bodyweight)
function newItem(exId){ const ex=EX[exId], it={id:newId(),ex:exId,sets:ex.def.sets,wt:(NEED[exId]||{}).load? moveWt(exId,todayISO()): 'bw'}; if(ex.type==='time') it.sec=ex.def.sec; else it.reps=ex.def.reps; return it; }
function confirmTap(key,fn,rr){ if(ui.confirm===key){ ui.confirm=null; fn(); } else { ui.confirm=key; (rr||render)(); setTimeout(()=>{ if(ui.confirm===key){ ui.confirm=null; (rr||render)(); } },3000); } }
function setDay(dt,val){ const def=tplFor(wkStart(dt)).days[dowOf(dt)], cur=S.overrides[dt];
  if(cur&&(cur.mv||cur.mvno)){ unmove(dt); moveKey=''; }
  if(val===''){ delete S.overrides[dt]; return; }
  const lo= val==='rest'? null: val; const o={lo}; if(cur&&'light' in cur&&lo) o.light=cur.light;
  if(lo===def&&!('light' in o)) delete S.overrides[dt]; else S.overrides[dt]=o; }
const VIEW_ALIAS={home:'today',train:'plan',health:'progress'};
// to a tab: whatever pages were open over the last one are left behind. Leaving Home, or anything opened over it, also puts the
// workout away: it's picked up again with Continue, never by itself
const go=v=>{ v=VIEW_ALIAS[v]||v; if(PAGE_N[v]){ openPage(v); return; } if(!$('#sheet').hidden) closeAll(); ui.nav=[]; ui.sub=0; ui.view=VIEWS[v]&&v!=='sub'? v: 'today'; if(ui.view!=='today') ui.live=null;
  if(HERO&&HERO.sel()) HERO.choose(null); navSync(); render(); window.scrollTo(0,0); editLeft(); };
// where the session grows from: the button that opened it
const sesFrom=t=>{ const r=t.getBoundingClientRect(); ui.sesFrom=[r.left+r.width/2,r.top+r.height/2]; ui.sesIn=1; };
// the X on the workout: what's logged is kept, and Home has Continue
function closeWork(){ if(!T&&!R) xStop(ui.date); persist(); leaveSes(()=>{ ui.live=null; ui.edit=null; if(!hasWork(ui.date)) fromTop(ui.date); render(); }); }
const goDate=d=>{ ui.date=d; ui.active=null; ui.pane='watch'; ui.step=0; ui.edit=null; ui.live=null; ui.wph=null; };
// the set being edited in the quick editor
function editTarget(){ const E=ui.edit; if(!E) return null; const it=itemsFor(ui.date).find(x=>x.id===E.id); return it? [E,it]: null; }

/* ---------- events ---------- */
document.addEventListener('pointerdown',unlockAudio);
document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&!$('#sheet').hidden) closeSheet(); else if(e.key==='Escape'&&WQ) wqClose(); else if(e.key==='Escape'&&SES&&!$('#ses').hidden) closeWork();
  const t=e.target; if((e.key==='ArrowRight'||e.key==='ArrowLeft')&&t.classList&&t.classList.contains('xt')){ const n=e.key==='ArrowRight'? t.nextElementSibling: t.previousElementSibling; if(n){ e.preventDefault(); n.click(); requestAnimationFrame(()=>{ const o=$('.xt.on'); o&&o.focus(); }); } } });
document.addEventListener('click',e=>{
  // a tap anywhere else puts the note away (but not the tap that made it)
  if(!$('#toast').hidden&&!e.target.closest('#toast')&&performance.now()-(toast.at||0)>350) hideToast();
  const t=e.target.closest('button,[data-act],[data-m]'); if(!t||t.disabled) return;
  if(t.closest('.bodysvg')&&t.dataset.m){ if(t.closest('#cov')){ ui.covSel= ui.covSel===t.dataset.m? null: t.dataset.m; render(); } else if(t.closest('.tapmap,.tmb')&&MUSCLES[t.dataset.m]) openMus(t.dataset.m); return; }
  if(t.dataset.go){ ui.setup? null: go(t.dataset.go); return; }
  if(t.dataset.date){ goDate(t.dataset.date); if(ui.view!=='today') go('today'); else render(); return; }
  if(t.dataset.guide){ openGuide(t.dataset.guide); return; }
  const a=t.dataset.act; if(!a) return; const id=t.dataset.id, inSheet=!$('#sheet').hidden;
  // remember where the tapped row sits on screen, so a re-render keeps it right under your finger
  const an= t.closest(inSheet? '#sheet [data-anchor]': '#main [data-anchor]'); ANCHOR= an? {id:an.dataset.anchor, top:an.getBoundingClientRect().top, sheet:inSheet}: null;
  // Focus, variety and sports: the same taps in setup (su) and on Focus & Variety (pd)
  { const m=/^(su|pd)(pfc|var|dsc|dlv|spt|sse|sdy)$/.exec(a); if(m){ if(m[1]==='su'){ const d=ui.setup.d; d.disc=d.disc||clone(discOf({kind:d.kind==='custom'?'full':d.kind})); if(trainTap(d,m[2],t,d.kind!=='stretch')) render(); }
      else { const T=trainOf(S.prof); if(trainTap(T,m[2],t,kindOf()!=='stretch')){ trainSave(T); render(); } } return; } }
  // cycle and life stage: buttons in setup (su) and on its page (pd); checkboxes handled in change listener
  { const m=/^(su|pd)(cyc|cctx|clr|stg)$/.exec(a); if(m){ if(m[1]==='su'){ const d=ui.setup.d; setupRead(); if(lifeTap(d.life2||(d.life2=lifeDraft(S.prof)),m[2],t)) render(); }
      else { const L=lifeDraft(S.prof); if(lifeTap(L,m[2],t)){ lifeSave(L); render(); reSheet(openLifeStage); } } return; } }
  switch(a){
    /* doing the workout */
    case 'set': ui.edit=null; if(R) stopRest(true); completeSet(id); break;
    case 'timed': startTimed(id); break;
    // Start: the same button for every move, reps or timed
    case 'begin': beginMove(id); break;
    // today's exercises, pulled down from the header
    case 'wqopen': wqOpen(); break;
    case 'wqclose': wqClose(); break;
    case 'wqgo': queueJump(id); break;
    case 'tab': if(SES&&!showsMove(id)){
        // the timed move stays on screen while its clock runs; in the last seconds of a rest (or the moment after a set)
        // a tap picks the move to go to instead
        if(T&&T.date===ui.date){ toast('The timer is running. Finish or cancel it to change moves.'); break; }
        if(ui.cele) ui.cele=null; if(R&&R.date===ui.date){ if(id==='fin'){ R.nid=null; R.same=false; } else if(R.up){ if(id!==R.nid) stopRest(true); } else if(id!==R.nid) restToUp(id); }
        if(!showsMove(id)) break; }
      // tapping the title of the move you're on reads its note, if today's version is different
      if(SES&&id===SES_A){ const it=itemsFor(ui.date).find(x=>x.id===id), n=it&&noteFor(it,ui.date); if(n) toast(n.text); break; }
      if(SES&&id!==ui.active) sfx('next'); if(SES&&tapSlide(id)) break; syncTabs(id); ui.active=id; ui.pane='watch'; ui.step=0; ui.edit=null; ui.logv=null; render(); break;
    // the sets done so far, in the card: tap one to change it
    case 'logv': ui.logv= ui.logv===id? null: id; if(ui.edit&&!ui.edit.auto) ui.edit=null; render(); break;
    case 'spin': ui.spin=!ui.spin; render(); break;
    case 'sview': if(t.dataset.v==='steps'){ ui.pane='steps'; ui.step=0; } else { ui.pane='watch'; ui.sview=t.dataset.v; } ui.edit=null; render(); break;
    case 'fxopen': ui.fx= ui.fx===id? null: id; ui.fxSwap=null; ui.edit=null; render(); break;
    case 'fxswap': ui.fxSwap=id; render(); break;
    case 'swap': openSwap(id); break;
    case 'skipstation': skipStation(id); break;
    // the review at the end of a workout
    case 'weff': { const d=ui.date, v=t.dataset.v; if(effOf(S.wfb[d]||null)===v) delete S.wfb[d]; else S.wfb[d]={r:0, why: v==='ok'? []: [v]}; persist(); render(); } break;
    case 'wfav': { const k=t.dataset.ex; if(S.pref.like[k]) delete S.pref.like[k]; else { S.pref.like[k]=1; delete S.pref.no[k]; } persist(); render(); } break;
    case 'wno': { const k=t.dataset.ex; if(S.pref.no[k]) delete S.pref.no[k]; else { S.pref.no[k]='dis'; delete S.pref.like[k]; } persist(); render(); } break;
    case 'howopen': openHow(); break;
    case 'pmob': { const k=t.dataset.k; S.prof.mob=Object.assign({},S.prof.mob,{[k]:t.dataset.v}); S.prof.mobAt=todayISO(); persist(); render(); reSheet(openMob); } break;
    case 'mobopen': openMob(); break;
    case 'careopen': openCare(); break;
    case 'mus': openMus(t.dataset.m); break;
    // a muscle: focus on it, hold it where it is, or leave it to Spotter, for the rest of this 4-week block (autopilot.js)
    // how a muscle is treated: a draft in the inspector (health.js) until Apply
    case 'priotry': { const D=t.dataset; prioTry(D.m,D.v||(D.t? '': prioOf(D.m)),D.t); } break;
    case 'prioapply': prioApply(); break;
    case 'healthtab': ui.healthTab=t.dataset.v; if(HERO&&HERO.sel()) HERO.choose(null); render(); window.scrollTo(0,0); break;
    // skipping lasts this week only: it comes back next week and catches up about half
    case 'mskip': { const m=t.dataset.m, ws=wkStart(todayISO()), u=snapshot(), on=S.pref.skip[m]===ws; if(on) delete S.pref.skip[m]; else S.pref.skip[m]=ws; persist(); render();
      toast(on? `${mName(m)} is back this week.`: `${mName(m)} skipped this week. It catches up next week.`,u); } break;
    // turning down something Autopilot changed, and letting it change those again
    case 'apkeep': { const k=t.dataset.v, u=snapshot(); keepPreviousExercise(k); persist(); render(); toast(EX[k]? `${EX[k].name} stays.`: `${mName(k)} keeps its usual sets.`,u); } break;
    case 'apreset': { const u=snapshot(); S.autoKeep={ex:{},mus:{}}; unlockUpcoming(); persist(); render(); toast('Spotter can change those again.',u); } break;
    case 'appfocus': { const u=snapshot(); setAppFocus(t.dataset.v); persist(); render(); reTop(); toast(`${APPFOCI[S.appFocus]}.`,u); } break;
    case 'wkopen': ui.wkOpen= ui.wkOpen===t.dataset.d? null: t.dataset.d; render(); break;
    case 'wkno': { const ws=wkStart(todayISO()), k=t.dataset.ex, W=S.pref.wkno&&S.pref.wkno.ws===ws? S.pref.wkno: (S.pref.wkno={ws,ex:[]}), i=W.ex.indexOf(k), u=snapshot();
      if(i>-1) W.ex.splice(i,1); else W.ex.push(k); persist(); render(); toast(i>-1? `${EX[k].name} is back this week.`: `${EX[k].name} left out this week. Spotter fills its sets with other moves.`,u); } break;
    case 'sugreset': { const u=snapshot(); resetPriority(); S.pref.skip={}; S.pref.str=0; delete S.pref.wkno; S.prof.cardio='auto'; S.prof.stretch=1; persist(); render(); toast('Back to what Spotter suggests.',u); } break;
    case 'prefrm': { const u=snapshot(), k=t.dataset.ex, no=t.dataset.k==='no'; if(no) delete S.pref.no[k]; else delete S.pref.like[k]; persist(); render(); toast(`${EX[k].name} ${no?'can show up again':'is no longer a favorite'}.`,u); } break;
    case 'swwhy': if(ui.sw){ ui.sw.why=t.dataset.v; ui.sw.cause=''; ui.sw.cold=''; reSheet(()=>openSheet(swapSheet())); } break;
    case 'swask': if(ui.sw){ ui.sw.ask=1; reSheet(()=>openSheet(swapSheet())); } break;
    case 'swcause': if(ui.sw){ ui.sw.cause=t.dataset.v; reSheet(()=>openSheet(swapSheet())); } break;
    case 'swuse': if(ui.sw){ const k=t.dataset.ex;
        // something cold on a lifting day: show the guardrail first; "Keep" on that card goes ahead
        if(EX[k]&&EX[k].cold&&!EX[k].mild&&liftDay(ui.date)&&!t.dataset.ok){ ui.sw.cold=k; reSheet(()=>openSheet(swapSheet())); break; }
        doSwap(ui.sw.id,k,!!t.dataset.al); } break;
    case 'swwt': if(ui.sw){ const d=ui.date, m=S.mods[d]=S.mods[d]||{}, sid=ui.sw.id, w=+t.dataset.w, u=snapshot(); m[sid]=Object.assign({},m[sid],{wt:String(w)}); ui.sw=null; persist(); closeAll(); render(); toast(`${wDisp(w)} for the rest of today.`,u); } break;
    case 'pane': ui.pane=t.dataset.p; ui.step=0; ui.edit=null; render(); break;
    case 'step': ui.stepDir=+t.dataset.d; ui.step=Math.max(0,ui.step+(+t.dataset.d)); render(); break;
    case 'sedit': { const k=+t.dataset.k, E=ui.edit; ui.edit= E&&E.id===id&&E.k===k? (E.auto? Object.assign(E,{auto:0}): null): {id,k}; render(); } break;
    case 'qadj': { const x=editTarget(); if(!x) break; const [E,it]=x, p=prog(ui.date), lg=Object.assign({},logOf(p,it,E.k)), f=t.dataset.f, dd=+t.dataset.d;
      // a part after the first (data-p) is changed the same way as the first part
      const pi=t.dataset.p, o= pi!=null&&lg.dp&&lg.dp[+pi]? (lg.dp=lg.dp.map(y=>Object.assign({},y)))[+pi]: lg;
      if(f==='r') o.r=Math.max(0,Math.min(100,o.r+dd)); else if(f==='s') o.s=tStep(o.s,dd,0,TMAX);
      else if(f==='lv') o.lv=Math.max(1,Math.min(LV_MAX,(o.lv||1)+dd)); else if(f==='dl') o.dl=Math.max(1,Math.min(DIAL_MAX,(o.dl||5)+dd));
      else if(f==='ld') stepLoad(it,o,ui.date,dd);
      else if(f==='dm'){ const last=lastDist(it.ex,ui.date,o.s); o.dm=Math.max(0,Math.min(100000,(o.dm||(dd>0&&last? last.dm-dd: 0))+dd)); if(!o.dm) delete o.dm; }
      else { const ws=wSteps(it,ui.date), w0=o.w; let i=ws.findIndex(w=>Math.abs(w-o.w)<.01); if(i<0) i=ws.filter(w=>w<o.w).length-(dd>0?1:0); o.w=ws[Math.max(0,Math.min(ws.length-1,i+dd))];
        // a lighter (or heavier) weight for the part done after switching: its reps follow, so the work it covers stays the same
        if(pi!=null&&w0>0&&o.w>0&&o.w!==w0) o.r=Math.max(1,Math.min(50,Math.round(o.r*w0/o.w))); }
      lg.fx=1; setLog(ui.date,it,E.k,lg); E.auto=0;
      // the same for a level or a dial: the sets still to come follow the one just done
      if((f==='lv'||f==='dl')&&E.k===doneOf(p,it)-1&&doneOf(p,it)<it.sets){ const m=S.mods[ui.date]=S.mods[ui.date]||{}; m[it.id]=Object.assign({},m[it.id],{[f]:o[f]}); }
      if(f==='ld'&&E.k===doneOf(p,it)-1&&doneOf(p,it)<it.sets){ const m=S.mods[ui.date]=S.mods[ui.date]||{}, q=Object.assign({},m[it.id]); delete q.bd; delete q.ad; delete q.aw; m[it.id]=Object.assign(q,o.bd? {bd:o.bd}: o.ad? {ad:o.ad,aw:o.aw}: {ad:'bw'}); }
      // the weight of the set just done changed with sets still to go: they move to it, with reps that keep them as hard
      if(f==='w'&&pi==null&&E.k===doneOf(p,it)-1&&doneOf(p,it)<it.sets&&lg.w>0){ const m=S.mods[ui.date]=S.mods[ui.date]||{}, nl=logOf(p,it,E.k);
        m[it.id]=Object.assign({},m[it.id],{wt:String(lg.w)}, lg.w<(+it.wt||0)? {reps:litePlan(it,nl,lg.w)}: {}); }
      snapVol(ui.date); persist(); render(); } break;
    case 'qok': closeEdit(true); break;
    // how a machine counts here (modes.js): saved for this place, and today's move follows at once
    // the label on the target tile: one tap and the machine counts the next way it can. The number under it opens the sheet
    case 'modecyc': modeCycle(id); break;
    case 'modeopen': openMode(id); break;
    // the band, or what's added to your own weight (loads.js)
    case 'loadopen': openLoad(id); break;
    case 'ldband': { const d=ui.date, M=S.mods[d]=S.mods[d]||{}; M[ui.loadId]=Object.assign({},M[ui.loadId],{bd:t.dataset.v}); persist(); render(); reSheet(()=>openLoad(ui.loadId)); } break;
    case 'ldadd': setLoad(ui.loadId,t.dataset.v); render(); reSheet(()=>openLoad(ui.loadId)); break;
    case 'ldw': { const it=itemsFor(ui.date).find(x=>x.id===ui.loadId); if(it&&it.ad){ setLoad(ui.loadId,it.ad,+t.dataset.v); render(); reSheet(()=>openLoad(ui.loadId)); } } break;
    case 'modeset': if(modeSet(ui.modeId,t.dataset.v)) reSheet(()=>openMode(ui.modeId)); break;
    case 'modeadj': modeStep(ui.modeId,+t.dataset.d); persist(); render(); reSheet(()=>openMode(ui.modeId)); break;
    // the reps you got, from the chips under a set just done; two or more short with sets to go: offer a lighter weight
    case 'rpick': { const x=editTarget(); if(!x) break; const [E,it]=x, d=ui.date, p=prog(d), r=+t.dataset.r;
      const was=logOf(p,it,E.k)||{}; setLog(d,it,E.k,Object.assign({r,dp:undefined}, r!==(was.pr||it.reps)? {fx:1}: {})); E.picked=1; const lg=logOf(p,it,E.k);
      if(r<=(was.pr||it.reps)-2) damp(d,it);
      // short of the target: offer to finish the set lighter (only while the set is still a single part)
      E.fin= r<(lg.pr||it.reps)? finOf(it,lg,d): null; snapVol(d); persist(); render(); } break;
    // finish the set lighter: the rest of it goes in as a second part, and the sets still to come move down to that weight
    // with reps that keep them as hard (a drop like this is a miss the next workout learns from)
    // finish the set lighter: the rest stops and you're back on the move, with what's left of the set to do
    case 'fin2': { const x=editTarget(); if(!x) break; const [E,it]=x, d=ui.date; ui.fins={id:it.id,d,k:E.k,r:+t.dataset.r,w:+t.dataset.w}; E.fin=null; ui.edit=null; ui.logv=null;
      stopRest(true); ui.active=it.id; ui.pane= ui.pane==='steps'? 'steps': 'watch'; render(); } break;
    case 'fincancel': { const F=ui.fins; if(!F) break; ui.fins=null; const it=itemsFor(F.d).find(x=>x.id===F.id); if(it){ ui.edit={id:it.id,k:F.k,auto:1}; restAfter(F.d,it); } render(); } break;
    // done: it goes into the set as another part, the sets still to come move down to that weight (with reps that keep them
    // as hard), and the rest starts again with the set's panel, in case even that fell short
    case 'finpart': { const F=ui.fins; if(!F) break; const d=F.d, p=prog(d), it=itemsFor(d).find(x=>x.id===F.id); ui.fins=null; if(!it){ render(); break; }
      const lg=Object.assign({},logOf(p,it,F.k)); lg.dp=(lg.dp||[]).concat([{r:F.r,w:F.w,pr:F.r}]); lg.fx=1; setLog(d,it,F.k,lg); let msg='';
      if(doneOf(p,it)<it.sets){ const m=S.mods[d]=S.mods[d]||{}, nr=litePlan(it,logOf(p,it,F.k),F.w); m[it.id]=Object.assign({},m[it.id],{wt:String(F.w),reps:nr}); msg=`The rest of ${exOf(it).name}: ${nr} reps at ${wDisp(F.w)}.`; }
      ui.edit={id:it.id,k:F.k,auto:1,picked:0}; restAfter(d,it); snapVol(d); persist(); sfx('set'); buzz(60); render(); if(msg) toast(msg); } break;
    // reps for the part of a set done lighter; short again, and there's a lighter weight still: offer that too
    case 'rpickp': { const x=editTarget(); if(!x) break; const [E,it]=x, d=ui.date, p=prog(d), r=+t.dataset.r, lg=Object.assign({},logOf(p,it,E.k)), dp=(lg.dp||[]).map(y=>Object.assign({},y));
      if(!dp.length) break; const P=dp[dp.length-1]; P.r=r; lg.dp=dp; lg.fx=1; setLog(d,it,E.k,lg); E.picked=1;
      E.fin= r<(P.pr||r)&&dp.length<3? finOf(it,{pr:P.pr,r,w:P.w},d): null; snapVol(d); persist(); render(); } break;
    case 'keepw': { const x=editTarget(); if(x){ x[0].fin=null; x[0].lite=0; render(); } } break;
    // start this move over: its sets and how it felt go, with Undo
    case 'sclear': { const d=ui.date, p=prog(d), it=itemsFor(d).find(x=>x.id===id); if(!it) break; const u=snapshot();
      if(p.l) delete p.l[id]; p.d[id]=0; if(p.f) delete p.f[it.ex]; xDrop(d,id); if(R&&R.date===d) stopRest(true); ui.edit=null; ui.logv=null; snapVol(d); persist(); render(); toast(`Sets cleared for ${exOf(it).name}.`,u); } break;
    // start the day's workout over: everything logged today and the clock (swaps and changes stay)
    case 'sreset': ui.resetAsk=ui.date; render(); break;
    case 'sresetno': ui.resetAsk=null; render(); break;
    case 'sresetok': { const d=ui.date, u=snapshot(); ui.resetAsk=null; T=null; stopRest(true); delete S.progress[d]; ui.edit=null; ui.fx=null; ui.fxSwap=null; ui.live=d;
      const first=itemsFor(d)[0]; ui.active= first? first.id: null; ui.pane='watch'; ui.step=0; persist(); render(); toast('Fresh start. Today\'s workout is back to the beginning.',u); } break;
    // the rest of a set at another weight: starts with the reps still to go, one weight lighter
    case 'qpadd': { const x=editTarget(); if(!x) break; const [E,it]=x, p=prog(ui.date), lg=Object.assign({},logOf(p,it,E.k)), dp=(lg.dp||[]).slice(), last=dp.length? dp[dp.length-1]: lg;
      const ws=wSteps(it,ui.date).filter(w=>w<(last.w||0)-.01), left=(lg.pr||it.reps)-xReps(lg), w2= ws.length? ws[ws.length-1]: last.w||0;
      // the reps left, scaled up for the lighter weight so the part covers the same work
      const r0= left>0? left: Math.max(1,Math.round(it.reps/2)); dp.push({r: last.w>0&&w2>0&&w2<last.w? Math.min(r0*2,Math.round(r0*last.w/w2)): r0, w:w2}); lg.dp=dp; lg.fx=1;
      setLog(ui.date,it,E.k,lg); E.auto=0; ui.editScroll=1; snapVol(ui.date); persist(); render(); } break;
    case 'qpdel': { const x=editTarget(); if(!x) break; const [E,it]=x, p=prog(ui.date), lg=Object.assign({},logOf(p,it,E.k)), dp=(lg.dp||[]).slice(); dp.splice(+t.dataset.p,1);
      if(dp.length) lg.dp=dp; else delete lg.dp; const L=p.l&&p.l[it.id]; if(L&&L[E.k]){ L[E.k]=lg; } else setLog(ui.date,it,E.k,lg); E.auto=0; snapVol(ui.date); persist(); render(); } break;
    case 'qclose': closeEdit(false); break;
    case 'qdel': { const x=editTarget(); if(!x) break; const [E,it]=x, p=prog(ui.date), n=doneOf(p,it);
      if(p.l&&p.l[it.id]){ p.l[it.id]=p.l[it.id].slice(0,n); p.l[it.id].splice(E.k,1); }
      p.d[it.id]=Math.max(0,n-1); delete p.e; delete p.fin; if(E.auto) stopRest(true); ui.edit=null; if(ui.active!=='fin') ui.active=it.id; snapVol(ui.date); persist(); render(); } break;
    case 'finish': { const d=ui.date, p=prog(d); if(!p.s) p.s=Date.now(); p.fin=Date.now(); delete p.xt; stopRest(true); ui.edit=null; ui.live=null; snapVol(d); freezeDay(d); brokenIn(d); claimUnlocks(); persist(); sfx('finish'); buzz([80,60,80,60,200]);
      leaveSes(()=>{ render(); window.scrollTo(0,0); }); } break;
    case 'reopen': { const p=S.progress[ui.date]; if(p){ delete p.fin; delete p.n; delete p.t; persist(); } if(!SES) sesFrom(t); ui.live=ui.date; render(); } break;
    case 'start': case 'golive': if(t.dataset.act==='start'){ fromTop(ui.date); const B=!hasWork(ui.date)&&breakIn(ui.date); if(B) setTimeout(()=>toast(B.text+'.'),900); } lockDay(ui.date); sesFrom(t); ui.live=ui.date; unlockAudio(); sfx('start'); wake(); render(); break;
    case 'overview': closeWork(); break;
    case 'gearday': setGearDay(t.dataset.g,t.dataset.d2); break;
    case 'goplan': openDay(ui.date); break;
    // train anyway: a workout built for a day off, to look over before starting
    case 'sugopen': ui.sug=null; openSuggest(ui.date); break;
    case 'sugmins': if(ui.sug){ ui.sug.mins=+t.dataset.v; reSheet(()=>openSuggest(ui.sug.d)); } break;
    case 'sugshuf': if(ui.sug){ ui.sug.seed++; reSheet(()=>openSuggest(ui.sug.d)); } break;
    case 'sugstart': startSuggest(t); break;
    case 'bonusdel': { const d=ui.date, u=snapshot(); delete S.bonus[d]; if(S.progress[d]&&!logCount(S.progress[d])) delete S.progress[d]; ui.live=null; persist(); render(); toast('Bonus workout removed.',u); } break;
    case 'gocover': toWeek(tplFor(wkStart(ui.date)).id); break;
    case 'evenout': { const ev=evenPlan(); if(!ev||!ev.log.length){ toast('Already as even as your time allows.'); break; } const u=snapshot();
      ui.covPrev=clone(ev.before); for(const lo of ev.los) S.loadouts[lo].items=normItems(ev.P.loadouts[lo].items); EVC={k:'',v:null}; persist(); render();
      const tm=ev.los.filter(lo=>Math.abs(ev.mins[lo][1]-ev.mins[lo][0])>=2).map(lo=>`${S.loadouts[lo].name} ${ev.mins[lo][0]} → ${ev.mins[lo][1]} min`);
      toast(ev.still.length? `Evened out. ${cap1(mList(ev.fixed))} ${ev.fixed.length===1?'is':'are'} on target now.`: 'Evened out. All 12 muscle groups are on target.', u, tm.length? tm.join(' · '): 'Workouts stay about the same length.'); } break;
    case 'unfold': { const d=t.dataset.d2, f=S.fold[d]; if(!f) break; const u=snapshot(), what= f.kind==='catch'? 'catch-up': 'folded-in';
      keepAsPlanned(d); persist(); render(); toast(`${d===todayISO()?'Today':dayName(d)} is back to its usual workout.`,u,`The ${what} moves were taken out.`); } break;
    case 'wk': goDate(addD(ui.date,+t.dataset.d)); render(); break;
    case 'merge': { const d=ui.date, raw=itemsFor(d,true), src=raw.find(x=>x.id===t.dataset.src), dst=raw.find(x=>x.id===t.dataset.dst); if(!src||!dst) break;
      const u=snapshot(), sn=exOf(src).name, dn=exOf(dst).name, L=planOf(d).L, bs=L.items.find(x=>x.id===src.id), bd=L.items.find(x=>x.id===dst.id); noteSwap(d,src.ex);
      if(t.dataset.w==='always'&&bs&&bd){ Object.assign(bd,mergeInto(bs,bd)); L.items=L.items.filter(x=>x.id!==src.id); for(const id2 of [src.id,dst.id]){ if(S.subs[d]) delete S.subs[d][id2]; if(S.mods[d]) delete S.mods[d][id2]; }
        toast(`${sn} is out of ${L.name}. ${dn} now has its sets.`,u); }
      else { const m=S.mods[d]=S.mods[d]||{}; m[src.id]={skip:1}; m[dst.id]=mergeInto(src,dst); toast(`Today: skipping ${sn}, extra sets on ${dn}.`,u); }
      ui.active=dst.id; ui.pane='watch'; persist(); render(); } break;
    case 'subday': { const u=snapshot(); ui.fxSwap=null; noteSwap(ui.date,(itemsFor(ui.date).find(x=>x.id===id)||{}).ex); (S.subs[ui.date]=S.subs[ui.date]||{})[id]=t.dataset.ex; ui.pane='watch'; persist(); closeAll(); render(); toast(`Using ${EX[t.dataset.ex].name} today only.`,u); } break;
    case 'unsub': { const u=snapshot(); ui.fxSwap=null; if(S.subs[ui.date]){ delete S.subs[ui.date][id]; if(!Object.keys(S.subs[ui.date]).length) delete S.subs[ui.date]; } ui.pane='watch'; persist(); closeAll(); render(); toast('Back to the original exercise.',u); } break;
    case 'subalways': { ui.fxSwap=null; const L=planOf(ui.date).L, i=L.items.findIndex(x=>x.id===id), u=snapshot(); noteSwap(ui.date,(itemsFor(ui.date).find(x=>x.id===id)||{}).ex);
      if(i<0){ const ex2=(S.extra[ui.date]||[]).find(x=>x.id===id); if(ex2) Object.assign(ex2,swapItem(ex2,t.dataset.ex)); else break; } else L.items[i]=swapItem(L.items[i],t.dataset.ex);
      if(S.subs[ui.date]) delete S.subs[ui.date][id]; ui.pane='watch'; persist(); closeAll(); render(); toast(`${EX[t.dataset.ex].name} is now part of ${L.name}.`,u); } break;
    case 'tadj': if(T&&T.phase==='work'&&!(T.hold&&T.hold.k==='done')){ const dd=(+t.dataset.d)*1000; if(T.paused) T.paused=Math.max(1000,T.paused+dd); else T.end=Math.max(Date.now()+1000,T.end+dd); T.total=Math.max(5,T.total+dd/1000); T.last=4; renderTm(); } break;
    case 'tskip': if(T&&T.phase==='lead'){ T.end=Date.now(); onTick(); } break;
    case 'qopen': if(ui.edit){ ui.edit.auto=0; render(); } break;
    case 'tcancel': { const i=T&&T.id, d=ui.date, it=i&&itemsFor(d).find(x=>x.id===i); T=null; if(it&&!doneOf(S.progress[d],it)) xDrop(d,i); renderTm(); maybeStopTick(); } break;
    case 'tpause': if(T&&!T.hold){ const n=Date.now(); if(T.paused){ T.end=n+T.paused; if(T.sw===1) T.swEnd=n+(T.swP||0); T.paused=0; } else { T.paused=Math.max(0,T.end-n); if(T.sw===1) T.swP=Math.max(0,T.swEnd-n); } renderTm(); } break;
    case 'tdone': if(T){ const i=T.id, sec= T.phase==='work'? Math.max(0,Math.round(T.total-Math.max(0,tWorkLeft(Date.now())))): 0; T=null; renderTm(); completeSet(i,sec); } break;
    case 'radd': if(R&&R.up) break; if(R&&!R.go&&R.paused){ R.paused=Math.max(1000,R.paused+(+t.dataset.d)*1000); R.total=Math.max(R.total,R.paused/1000); render(); onTick(); break; }
      if(R&&!R.go){ R.end+=(+t.dataset.d)*1000; R.total=Math.max(R.total,(R.end-Date.now())/1000); if(R.end<=Date.now()) R.end=Date.now()+100; R.last=4; onTick(); } break;
    case 'rskip': restSkip(); break;
    case 'rpause': if(R&&!R.go&&!R.up){ const n=Date.now(); if(R.paused){ R.end=n+R.paused; R.paused=0; R.last=4; } else R.paused=Math.max(1000,R.end-n); render(); onTick(); } break;
    // the set just done is right: back to the move, or on to the next one if this move is finished
    case 'sdok': { const E=ui.edit; if(!E) break; if(E.adv&&E.adv!=='fin') nextUp(); else closeEdit(false); } break;
    case 'rgo': restDone(); break;
    case 'close': if(onPage()) pageBack(); else closeSheet(); break;
    case 'pp': { const fb=t.closest('.fbox'); if(fb.dataset.paused){ delete fb.dataset.paused; t.textContent='Pause'; } else { fb.dataset.paused='1'; t.textContent='Play'; } } break;
    case 'undo-toast': if(toast.undo){ const f=toast.undo; hideToast(); f(); } break;
    case 'toast-x': hideToast(); break;

    /* Plan tab */
    case 'ptab': ui.planTab=t.dataset.p; ui.wkT=null; ui.focusPick=null; render(); break;
    case 'skipday': { const u=snapshot(), d=t.dataset.d2||ui.date, ex2=(S.extra[d]||[]).find(x=>x.id===id);
      if(ex2){ S.extra[d]=S.extra[d].filter(x=>x.id!==id); if(!S.extra[d].length) delete S.extra[d]; } else (S.mods[d]=S.mods[d]||{})[id]={skip:1};
      ui.dayT=null; persist(); render(); if(inSheet) reSheet(()=>openDay(d)); toast(`Skipped for ${d===todayISO()?'today':nice(d,{weekday:'long'})}.`,u); } break;
    case 'unskip': { const d=t.dataset.d2||ui.date, m=S.mods[d]; if(m){ delete m[id]; if(!Object.keys(m).length) delete S.mods[d]; } persist(); render(); if(inSheet) reSheet(()=>openDay(d)); } break;
    case 'reset': { const d=t.dataset.d2||ui.date; confirmTap('reset'+d,()=>{ const u=snapshot(); for(const k of ['progress','subs','mods','extra','order','gearDay','overrides']) delete S[k][d]; if(d===ui.date){ ui.active=null; ui.edit=null; stopRest(true); } persist(); closeAll(); render(); toast(`${d===todayISO()?'Today':nice(d,{weekday:'long'})} is back to the plan.`,u); }, ()=>{ render(); if(!$('#sheet').hidden) reSheet(()=>openDay(d)); }); } break;
    case 'dayT': ui.dayT= ui.dayT===+t.dataset.t? null: +t.dataset.t; reSheet(()=>openDay(t.dataset.d2)); break;
    case 'applyT': { const d=t.dataset.d2||ui.date, tp=timePlan(d,ui.dayT), u=snapshot(), m=S.mods[d]=S.mods[d]||{};
      for(const o of tp.ops) m[o.id]= o.to===0? {skip:1}: Object.assign({},m[o.id]&&!m[o.id].skip?m[o.id]:{},{sets:o.to});
      if(!Object.keys(m).length) delete S.mods[d]; ui.dayT=null; if(d===ui.date) ui.active=null; persist(); render(); if(inSheet) reSheet(()=>openDay(d)); toast(`${d===todayISO()?'Today':nice(d,{weekday:'long'})} now fits about ${tp.m1} min.`,u); } break;
    /* the planner */
    case 'covm': openMuscle(t.dataset.m2); break;
    case 'covset': { const loc=locate(id); if(!loc.item) break; const it=loc.item, dd=+t.dataset.d, v=tplVol(wkTpl());
      if(dd>0){ if(it.sets>=LIM.exCap){ toast(`${LIM.exCap} sets of one exercise is plenty. More of the same move tires you out faster than it builds you up. Add a different exercise instead.`); break; }
        if(loc.lo){ const e=addEffect(it.ex,loc.lo,1,v); if(e.block){ toast(e.block); break; } } }
      const u=snapshot(); ui.covPrev=v;
      if(dd<0&&it.sets<=1){ if(loc.lo){ const L=S.loadouts[loc.lo]; L.items=L.items.filter(x=>x.id!==id); toast(`${EX[it.ex].name} removed from ${L.name}.`,u); } else { S.extra[loc.extra]=S.extra[loc.extra].filter(x=>x.id!==id); if(!S.extra[loc.extra].length) delete S.extra[loc.extra]; toast(`${EX[it.ex].name} removed.`,u); } }
      else { it.sets=Math.max(1,it.sets+dd); for(const d of wkDates(ui.wk)){ const md=S.mods[d]&&S.mods[d][id]; if(md&&md.sets) md.sets=Math.max(1,Math.min(LIM.exCap,md.sets+dd)); } }
      persist(); render(); ui.covPrev=null; const jv=judge(v,tplVol(wkTpl())); if(jv) toast(jv,u); } break;
    case 'covrep': case 'covwt': { const loc=locate(id); if(!loc.item) break; const it=loc.item, ex=exOf(it), dd=+t.dataset.d, u=snapshot();
      if(a==='covrep'){ if(ex.type==='time'){ it.sec=tStep(it.sec||30,dd,10,TMAX); } else { it.reps=Math.max(3,Math.min(30,(it.reps||10)+dd)); }
        for(const d in S.mods){ const md=S.mods[d][id]; if(md){ delete md.reps; delete md.sec; } } }
      else { const opts=wtOptions(it).map(o=>o[0]), i=opts.indexOf(String(it.wt)), n=opts[Math.max(0,Math.min(opts.length-1,(i<0?0:i)+dd))]; if(n==null||n===String(it.wt)) break;
        it.wt= n==='bw'? 'bw': +n; for(const d in S.mods){ const md=S.mods[d][id]; if(md) delete md.wt; } }
      persist(); render(); } break;
    case 'covadd': { if(t.dataset.why){ toast(t.dataset.why); break; } const k=t.dataset.ex, L=S.loadouts[t.dataset.lo]; if(!L) break; const v=tplVol(wkTpl()), has=L.items.find(x=>x.ex===k);
      if(has){ if(has.sets>=LIM.exCap){ toast(`${EX[k].name} already has ${LIM.exCap} sets in ${L.name}. Add a different exercise instead.`); break; } const u=snapshot(); ui.covPrev=v; has.sets++; persist(); render(); ui.covPrev=null; toast(`${EX[k].name} in ${L.name} now has ${has.sets} sets.`,u,judge(v,tplVol(wkTpl()))); break; }
      let n=S.prof.exp==='new'?2:3, e=addEffect(k,L.id,n,v); while(e.block&&n>1){ n--; e=addEffect(k,L.id,n,v); } if(e.block){ toast(e.block); break; }
      const u=snapshot(), it=newItem(k); it.sets=n; ui.covPrev=v; L.items.push(it); persist(); render(); ui.covPrev=null;
      toast(`Added ${EX[k].name} to ${L.name}, ${plural(n,'set')}.`,u,(judge(v,tplVol(wkTpl()))||'')+` That workout is now about ${fullMins(L.items)} min.`); } break;
    case 'op1': { const src=t.dataset.src, op=(ui.ops&&ui.ops[src]||[])[+t.dataset.i]; if(!op) break; const u=snapshot(), v=opVol(op);
      ui.covPrev= ui.view==='plan'? v: null; applyOp(op); persist(); render(); ui.covPrev=null; if(inSheet&&op.date) reSheet(()=>openDay(op.date));
      toast(`${EX[op.ex].name}: ${op.kind==='new'?`added, ${plural(op.to,'set')}`:op.to===0?'removed':`${op.from} → ${op.to} sets`}${op.date?` on ${nice(op.date,{weekday:'long'})}`:''}.`,u,judge(v,tplVol(wkTpl()))); } break;
    case 'balall': { const rb=rebalancePlan(t.dataset.m2); if(!rb||!rb.ops.length) break; const u=snapshot(), v=tplVol(wkTpl()); ui.covPrev=v; for(const op of rb.ops) applyOp(op); persist(); render(); ui.covPrev=null; toast(`${mName(t.dataset.m2)} rebalanced.`,u,judge(v,tplVol(wkTpl()))); } break;
    case 'wkT': ui.wkT= ui.wkT===+t.dataset.t? null: +t.dataset.t; render(); break;
    case 'applyWT': { const wt=weekTimePlan(ui.wkT), u=snapshot(); ui.covPrev=tplVol(wkTpl()); applyWeekTime(wt); ui.wkT=null; persist(); render(); ui.covPrev=null; toast(`Every workout now fits about ${wt.T} minutes.`,u,'Your profile is updated too. Add sets any time; the numbers follow.'); } break;
    case 'tip': { startBuilder(); if(t.dataset.k==='time') ui.bld.mins=+t.dataset.v; else if(t.dataset.k==='days'){ ui.bld.days=+t.dataset.v; ui.bld.dayset=null; fixBld(); } toDesigner(); } break;
    case 'breset': startBuilder(); render(); break;
    case 'dkeep': { const B=ui.bld, wt=weekTimePlan(B.mins), u=snapshot(); applyWeekTime(wt); S.prof.mins=B.mins; ui.bld=null; ui.wiz=null; persist(); if(ui.view==='plan') toWeek(S.wmain); else render(); toast(`Your workouts now fit about ${B.mins} minutes.`,u,'Same exercises; sets were trimmed or added to fit. Add sets any time.'); } break;
    case 'hand': e.preventDefault(); ui.handOpen=!ui.handOpen; render(); break;
    case 'fpick': ui.focusPick= ui.focusPick===t.dataset.f? null: t.dataset.f; render(); break;
    case 'applyF': { const fp=focusPlan(ui.focusPick), u=snapshot();
      if(t.dataset.w==='plan'){ applyFocusPlan(fp); toast(`${FOCUS_OPTS[fp.f].n} focus saved to your plan.`,u); } else { applyFocusWeek(fp,ui.wk); toast(`${FOCUS_OPTS[fp.f].n} focus for this week.`,u); }
      ui.focusPick=null; persist(); render(); } break;
    case 'unfocus': { const u=snapshot(); clearFocus(ui.wk); persist(); render(); toast('Back to your normal plan.',u); } break;
    case 'wknav': ui.wk=addD(ui.wk,+t.dataset.d); ui.focusPick=null; render(); break;
    case 'mvrest': { const d=t.dataset.d2, u=snapshot(), from=keepRest(d); if(!from) break; persist(); render();
      toast(`${d===todayISO()?'Today':dayName(d)} stays a rest day.`,u, AUTO()? `${dayName(from)}'s sets are spread over your next workouts.`: `${dayName(from)}'s key moves go into your next workout.`); } break;
    case 'mvback': { const d=t.dataset.d2, u=snapshot(); undoRest(d); persist(); render(); window.scrollTo({top:0,behavior:'smooth'}); if(planOf(d).L) toast(`${dayName(mvOf(d)||d)}'s workout is back on ${d===todayISO()?'today':dayName(d)}.`,u); } break;
    case 'wday': ui.dayT=null; if(AUTO()){ ui.adjD=t.dataset.d2; openTodayAdj(ui.adjD); } else openDay(t.dataset.d2); break;
    case 'smode': ui.statMode=t.dataset.m2; render(); break;
    case 'setday': { const u=snapshot(); setDay(t.dataset.d2,t.dataset.v); persist(); render(); if(inSheet) reSheet(()=>openDay(t.dataset.d2)); toast(`${nice(t.dataset.d2)} updated.`,u); } break;
    case 'openday': goDate(t.dataset.d2); go('today'); break;
    case 'pattern': openPattern(+t.dataset.i,t.dataset.w); break;
    case 'setpat': { const u=snapshot(), i=+t.dataset.i, T=S.weeks[t.dataset.w]||S.weeks[S.wmain]; freezePast(); T.days[i]= t.dataset.v==='rest'? null: t.dataset.v; persist(); closeAll(); render(); toast(`${DAYS[i]} in ${T.name} is now ${t.dataset.v==='rest'?'a rest day':S.loadouts[t.dataset.v].name}.`,u); } break;
    case 'lotoggle': ui.openLo= ui.openLo===t.dataset.lo? null: t.dataset.lo; render(); break;
    case 'editex': openEditEx(t.dataset.lo,id); break;
    case 'ed': { const [L,i]=findItem(t.dataset.lo,id); if(!L||i<0) break; const it=L.items[i], f=t.dataset.f, lim={sets:[1,10],reps:[1,50],sec:[5,TMAX]}[f]; it[f]= f==='sec'? tStep(it[f],+t.dataset.d,5,TMAX): Math.max(lim[0],Math.min(lim[1],it[f]+(+t.dataset.d))); persist(); render(); reSheet(()=>openEditEx(t.dataset.lo,id)); } break;
    case 'mv': { const [L,i]=findItem(t.dataset.lo,id), j=i+(+t.dataset.d); if(L&&j>=0&&j<L.items.length){ const x=L.items.splice(i,1)[0]; L.items.splice(j,0,x); persist(); render(); reSheet(()=>openEditEx(t.dataset.lo,id)); } } break;
    case 'rm': { const [L,i]=findItem(t.dataset.lo,id); if(L&&i>-1){ const u=snapshot(), nm=exOf(L.items[i]).name; L.items.splice(i,1); persist(); closeAll(); render(); toast(`Removed ${nm}.`,u); } } break;
    case 'swapperm': { const [L,i]=findItem(t.dataset.lo,id); if(L&&i>-1){ const u=snapshot(); L.items[i]=swapItem(L.items[i],t.dataset.ex); persist(); closeAll(); render(); toast(`Swapped in ${EX[t.dataset.ex].name}.`,u); } } break;
    case 'mergelo': { const L=S.loadouts[t.dataset.lo]; if(!L) break; const bs=L.items.find(x=>x.id===t.dataset.src), bd=L.items.find(x=>x.id===t.dataset.dst); if(!bs||!bd) break;
      const u=snapshot(); Object.assign(bd,mergeInto(bs,bd)); L.items=L.items.filter(x=>x.id!==bs.id); persist(); closeAll(); render(); toast(`${exOf(bs).name} removed. ${exOf(bd).name} now has its sets.`,u); } break;
    case 'pick': openPicker(t.dataset.lo); break;
    case 'padd': { const L=S.loadouts[ui.pickLo]; if(!L) break; const u=snapshot(); L.items.push(newItem(t.dataset.ex)); persist(); closeAll(); render(); toast(`Added ${EX[t.dataset.ex].name} to ${L.name}.`,u); } break;
    case 'rename': { const L=S.loadouts[t.dataset.lo]; openSheet(`<div class="shh"><h2>Rename workout</h2><button class="btn ghost sm" data-act="close">Close</button></div><form id="rnf" data-lo="${L.id}"><input class="search" id="rnv" maxlength="24" value="${esc(L.name)}" aria-label="Workout name"><button class="btn go" type="submit">Save</button></form>`); setTimeout(()=>{ const i=$('#rnv'); i&&i.select(); },30); } break;
    case 'dup': { const L=S.loadouts[t.dataset.lo]; if(!L||Object.keys(S.loadouts).length>=60) break; const u=snapshot(), nid=newId(); S.loadouts[nid]={id:nid,name:(L.name+' copy').slice(0,24),items:L.items.map(it=>Object.assign({},it,{id:newId()}))}; ui.openLo=nid; if(ui.view==='plan'){ ui.bview='workout'; ui.bwo=nid; } persist(); render(); scrollTo(0,0); toast(`Made a copy of ${L.name}.`,u,'Put it on a day from any week\'s page.'); } break;
    case 'del': { const lo=t.dataset.lo; if(!S.loadouts[lo]) break; confirmTap('del'+lo,()=>{ const u=snapshot(), nm=S.loadouts[lo].name, used=Object.values(S.weeks).some(T=>T.days.includes(lo)); delete S.loadouts[lo]; for(const T of Object.values(S.weeks)) for(let i=0;i<7;i++) if(T.days[i]===lo) T.days[i]=null; for(const k in S.overrides) if(S.overrides[k].lo===lo) delete S.overrides[k]; if(ui.bview==='workout') ui.bview='home'; persist(); render(); toast(`Deleted ${nm}.`,u,used?'Its days are rest days now. Tap a day on a week\'s page to give it another workout.':''); }); } break;
    case 'newlo': { if(Object.keys(S.loadouts).length>=60) break; const u=snapshot(), nid=newId(); S.loadouts[nid]={id:nid,name:'New workout',items:[]}; ui.openLo=nid; persist(); render(); toast('New workout created. Add exercises, then put it in your weekly pattern.',u); } break;
    case 'rebuild': case 'gobuild': startBuilder(); toDesigner(); break;
    case 'bst': if(STYLES[t.dataset.v].soon){ toast('Yoga and mobility are coming with the next batch of moves.'); break; } ui.bld.style=t.dataset.v; fixBld(); render(); break;
    case 'bdays': ui.bld.days=+t.dataset.v; render(); break;
    case 'bmins': ui.bld.mins=+t.dataset.v; render(); break;
    case 'bfoc': { const a2=ui.bld.focus, i=a2.indexOf(t.dataset.v); if(i>-1) a2.splice(i,1); else a2.push(t.dataset.v); render(); } break;
    case 'bgear': ui.bld.gear=t.dataset.v; render(); break;
    case 'bcday': { const c=ui.bld.custom, d=+t.dataset.d; if(c[d]&&c[d].length) delete c[d]; else c[d]=['chest','back']; fixBld(); render(); } break;
    case 'bcgrp': { const c=ui.bld.custom, d=+t.dataset.d, a2=c[d]||(c[d]=[]), i=a2.indexOf(t.dataset.g); if(i>-1){ if(a2.length>1) a2.splice(i,1); else { toast('Each training day needs at least one muscle group. Tap the day to make it a rest day.'); break; } } else a2.push(t.dataset.g); render(); } break;
    case 'buse': { const B=ui.bld, P=ui.built; if(!P) break; const u=snapshot(), was=ui.view; useBuilt(P); Object.assign(S.prof,{split:B.style,days:B.days,mins:B.mins}); S.body.focus=B.focus.slice(); ui.bld=null; ui.wiz=null; persist(); toWeek(S.wmain); toast(B.style==='custom'?'Your custom plan is in place.':`New plan in place: ${STYLES[B.style].n}.`,u,'History is kept. Tap any muscle to fine-tune it.'); } break;
    case 'busenew': { const B=ui.bld, P=ui.built; if(!P) break; const u=snapshot(), name=nextWeekName(), map={};
      for(const id in P.loadouts){ const L=P.loadouts[id], nid=newId(); S.loadouts[nid]={id:nid,name:uniqLo(L.name),items:L.items.map(it=>Object.assign({},it,{id:newId()}))}; map[id]=nid; }
      const w=newWeek(name,P.week.map(x=>x?map[x]:null),B.gear!==S.gear.def?B.gear:null); ui.bld=null; ui.wiz=null; persist(); toWeek(w); toast(`${name} saved.`,u,'Add it to the rotation or set it for any week from Build.'); } break;
    case 'userebuild': { if(!ui.rebuilt) break; const u=snapshot(); if(ui.rebuiltDays) S.prof.days=ui.rebuiltDays; useBuilt(ui.rebuilt); ui.rebuilt=null; persist(); closeAll(); render(); toast('Your new plan is in place. History is kept.',u); } break;

    /* Exercises tab */
    case 'libg': ui.libG=t.dataset.g; render(); break;
    case 'liball': ui.libAll=true; render(); break;
    case 'addtoday': { const d=todayISO(), u=snapshot(), it=newItem(t.dataset.ex); (S.extra[d]=S.extra[d]||[]).push(it); persist(); closeAll(); render(); toast(`Added ${EX[t.dataset.ex].name} to today.`,u); } break;
    case 'addto': openAddTo(t.dataset.ex); break;
    case 'addlo': { const L=S.loadouts[t.dataset.lo]; if(!L) break; const u=snapshot(); L.items.push(newItem(t.dataset.ex)); persist(); closeAll(); render(); toast(`Added ${EX[t.dataset.ex].name} to ${L.name}.`,u); } break;

    /* Progress tab */
    case 'mnav': ui.month=addMonths(ui.month,+t.dataset.d); render(); break;
    case 'logday': openLogDay(t.dataset.d2); break;

    /* Profile tab */
    case 'pq': openPQ(t.dataset.q); break;
    case 'bkdown': downloadBackup(); break;
    case 'bkopen': openBackup(); break;
    case 'bkpaste': restoreBackup(($('#bktxt')||{}).value); break;
    case 'pqset': { const f=t.dataset.f; if(PQS[f].mob){ S.prof.mob=Object.assign({},S.prof.mob,{[f]:t.dataset.v}); S.prof.mobAt=todayISO(); persist(); closeSheet(); render(); toast(`${PQS[f].h}: ${pqVal(f)}.`); break; }
      S.prof[f]= f==='stretch'? +t.dataset.v: t.dataset.v; BUILD=calcBuild(S.body,false); persist(); closeSheet(); render(); toast(`${PQS[f].h}: ${pqVal(f)}.`); } break;
    case 'pset': S.prof[t.dataset.f]= t.dataset.f==='stretch'? +t.dataset.v: t.dataset.v; BUILD=calcBuild(S.body,false); persist(); render(); break;
    // your build: each change redraws the figure
    case 'bfm': { const b=S.body; if(t.dataset.v==='pic'&&b.bfm!=='pic'){ const ps=picChoices(b,S.prof), now=bodyFat(b,S.prof); b.bf=ps.reduce((x,y)=>Math.abs(y-now)<Math.abs(x-now)?y:x); }
      if(t.dataset.v==='pct'&&!b.bf) b.bf=Math.round(bodyFat(b,S.prof)); b.bfm=t.dataset.v; bodyChanged(); } break;
    case 'bfpic': S.body.bfm='pic'; S.body.bf=+t.dataset.v; bodyChanged(); break;
    case 'bshape': { const f=t.dataset.f; S.body[f]= f==='dist'? t.dataset.v: +t.dataset.v; bodyChanged(); } break;
    case 'btune': { const r=t.dataset.r, tu=S.body.tune||(S.body.tune={}); tu[r]=Math.max(-2,Math.min(2,(tu[r]||0)+(+t.dataset.d))); ui.bsel=r; bodyChanged(); } break;
    case 'bsel': ui.bsel= ui.bsel===t.dataset.r? null: t.dataset.r; refreshBuild(); break;
    case 'btreset': S.body.tune={}; ui.bsel=null; bodyChanged(); break;
    case 'btab': { ui.btab=t.dataset.v; refreshBuild(); const tb=$('.bbuild .btabs [aria-selected=true]'); if(tb) tb.scrollIntoView({block:'nearest',inline:'nearest'}); } break;
    case 'pdays': S.prof.days=Math.max(2,Math.min(6,S.prof.days+(+t.dataset.d))); persist(); render(); break;
    case 'pmins': ui.planTab='week'; ui.wkT=+t.dataset.v; go('plan'); setTimeout(()=>{ const c=$('#wktime'); c&&c.scrollIntoView({block:'start'}); },60); break;
    case 'plim': { const a2=S.prof.limits, i=a2.indexOf(t.dataset.v), u=snapshot(); if(i>-1) a2.splice(i,1); else a2.push(t.dataset.v); persist(); render(); if(['limits','care'].includes(ui.pq)&&!$('#sheet').hidden) reSheet(ui.pq==='care'? openCare: ()=>openPQ('limits')); else if(i<0) toast(`Moves that load your ${LIMITS[t.dataset.v].n.toLowerCase()} are now swapped out.`,u); } break;
    case 'sore': { const d=ui.adjD&&!$('#sheet').hidden? ui.adjD: ui.date, v=t.dataset.v; let a2=(S.sore[d]||[]).filter(x=>x!=='none'); if(v==='none') a2=(S.sore[d]||[]).includes('none')? []: ['none']; else { const i=a2.indexOf(v); if(i>-1) a2.splice(i,1); else a2.push(v); }
      if(a2.length) S.sore[d]=a2; else delete S.sore[d]; unlockDay(d); persist(); render(); if(ui.adjD&&!$('#sheet').hidden) reSheet(()=>openTodayAdj(d)); } break;
    case 'feel': { const d=ui.adjD||ui.date; feelSet(d,t.dataset.v); persist(); render(); reTop(); } break;
    case 'ngseen': { const P=S.pendingNewGear[gearOf(ui.date).id]; if(P){ P.seen=1; persist(); render(); } } break;
    case 'gofuel': ui.healthTab='fuel'; go('progress'); break;
    case 'dayadj': ui.adjD=t.dataset.d2||ui.date; openTodayAdj(ui.adjD); break;
    case 'dx': { const d=ui.adjD||ui.date; setDx(d,t.dataset.f,t.dataset.v); render(); reSheet(()=>openTodayAdj(d)); } break;
    case 'dxreset': { const d=t.dataset.d2||ui.adjD||ui.date, u=snapshot(); if(S.dayx[d]&&(S.dayx[d].mv||S.dayx[d].mvno)){ unmove(d); moveKey=''; } delete S.dayx[d]; delete S.sore[d]; delete S.gearDay[d]; refreshTodayGear(d); persist(); render(); reSheet(()=>openTodayAdj(d)); toast("Back to Spotter's plan for this day.",u); } break;
    case 'effort': { const p=prog(ui.date), e=t.dataset.ex, v=t.dataset.v; p.f=p.f||{}; if(p.f[e]===v) delete p.f[e]; else p.f[e]=v; if(p.f[e]==='h') damp(ui.date,itemsFor(ui.date).find(x=>x.ex===e)); persist(); render(); } break;
    case 'mode': setMode(t.dataset.v==='custom'?'custom':'auto'); reTop(); break;
    case 'adow': { const i=+t.dataset.v, a2=trainDows(), k=a2.indexOf(i);
      // the last one stays: it shakes its head, and the line below says why (until the next thing you do)
      if(k>-1&&a2.length===1){ ui.wkMin=true; render(); ui.wkMin=false; if(!RM.matches) t.animate([0,-4,4,-3,3,0].map(x=>({transform:`translateX(${x}px)`})),{duration:300}); break; }
      if(k>-1) a2.splice(k,1); else a2.push(i); a2.sort((x,y)=>x-y);
      const u=snapshot(); S.prof.dow=a2; S.prof.days=a2.length; persist(); weekRedraw(); toast(`Training ${plural(a2.length,'day')} a week.`,u); } break;
    case 'asplit': { const u=snapshot(); S.prof.split=t.dataset.v; persist(); weekRedraw(); toast('Your week is reshaped.',u); } break;
    case 'recstart': startRecovery(ui.date,t); break;
    case 'ptight': { const a2=S.prof.tight||(S.prof.tight=[]), i=a2.indexOf(t.dataset.v); if(i>-1) a2.splice(i,1); else a2.push(t.dataset.v); persist(); render(); if(['tight','care'].includes(ui.pq)&&!$('#sheet').hidden) reSheet(ui.pq==='care'? openCare: ()=>openPQ('tight')); } break;
    case 'sutight': { const a2=ui.setup.d.tight||(ui.setup.d.tight=[]), i=a2.indexOf(t.dataset.v); if(i>-1) a2.splice(i,1); else a2.push(t.dataset.v); render(); } break;
    case 'ball': ui['ball'+t.dataset.k]=!ui['ball'+t.dataset.k]; render(); break;
    case 'focus-t': { const f=t.dataset.f, arr=S.body.focus||(S.body.focus=[]), i=arr.indexOf(f); if(i>-1) arr.splice(i,1); else arr.push(f); persist(); render(); if(ui.pq==='focus'&&!$('#sheet').hidden) reSheet(()=>openPQ('focus')); } break;
    case 'golo': openPage('loadouts'); if(t.dataset.g){ ui.loSel=t.dataset.g; render(); } break;
    case 'losel': ui.loSel=t.dataset.g; eqReset(); ui.confirm=null; render(); break;
    case 'lonew': openNewLoadout(); break;
    case 'lotpl': { if(Object.keys(S.gear.sets).length>=8) break; const v=t.dataset.v, P=GEAR_PRESETS[v]||{name:'New set',icon:'custom',has:{},db:[]}, id=newId(), u=snapshot();
      let nm=P.name, k=2; while(Object.values(S.gear.sets).some(x=>x.name===nm)) nm=P.name+' '+(k++);
      S.gear.sets[id]=cleanGearSet(id,Object.assign(clone(P),{name:nm})); ui.loSel=id; eqReset(); persist(); closeAll(); render(); toast(`${nm} added. Change anything that isn't right.`,u); } break;
    // the equipment list (loadouts.js): a piece with nothing to set is one tap; the rest open their setup sheet (gearset.js)
    case 'lotog': eqKeep(t.dataset.v); loEdit(g=>gearPut(g,t.dataset.v,!hasEq(g,t.dataset.v))); break;
    case 'gear': eqKeep(t.dataset.v); openGear(t.dataset.v,0); break;
    case 'sugear': { const nm=$('#sugname'); if(nm) ui.setup.gear.name=nm.value; eqKeep(t.dataset.v); openGear(t.dataset.v,1); } break;
    case 'eqcat': { const o=eqState(), c=t.dataset.v; o[c]=t.getAttribute('aria-expanded')!=='true'; ui.eqNew=o[c]? c: ''; render(); ui.eqNew=''; } break;
    case 'eqjump': eqJump(t.dataset.v); break;
    case 'eqclr': ui.eqq=''; { const i=$('#eqq'); if(i){ i.value=''; i.focus({preventScroll:true}); } } eqDraw(); break;
    case 'gson': case 'gsmany': case 'gswt': case 'gsadd': case 'gspre': case 'gscust': case 'gsband': case 'gsbandx': case 'gsoff': gearAct(a,t); break;
    // the gear idea: you have it now (it goes on the list as new gear), or not for the next 60 days
    case 'gearadd': { const k=t.dataset.v, w=/^db:/.test(k)? +k.slice(3): 0; loEdit(g=>{ if(w){ if(!g.db.some(x=>Math.abs(x-w)<.01)) g.db.push(w); g.db.sort((x,y)=>x-y); if(t.dataset.one==='1') g.one=(g.one||[]).concat(w); } else if(!hasEq(g,k)) gearPut(g,k,true); }); } break;
    case 'gearnot': { const u=snapshot(); snoozeGear(t.dataset.v); persist(); render(); toast('Put away for 60 days.',u); } break;
    case 'loequip': setGearDay(ui.loSel); break;
    case 'lodef': { const u=snapshot(); S.gear.def=ui.loSel; refreshTodayGear(ui.date); persist(); render(); toast(`${S.gear.sets[ui.loSel].name} is now your usual equipment.`,u); } break;
    case 'lodel': confirmTap('lodel',()=>{ const id=ui.loSel, g=S.gear.sets[id], u=snapshot(); delete S.gear.sets[id]; if(S.gear.def===id) S.gear.def=Object.keys(S.gear.sets)[0]; for(const k in S.gearDay) if(S.gearDay[k]===id) delete S.gearDay[k];
      // and nothing else points at it: weeks, week templates, or equipment you were using for a while
      for(const k in S.weekGear) if(S.weekGear[k]===id) delete S.weekGear[k]; for(const w in S.weeks) if(S.weeks[w].gear===id) S.weeks[w].gear=null; if(S.gearTmp&&S.gearTmp.g===id) S.gearTmp=null; GENV++; ui.loSel=gearOf(ui.date).id; persist(); render(); toast(`Deleted ${g.name}.`,u); }); break;
    case 'loback': go(t.dataset.v); break;
    case 'pgback': pageBack(); break;
    case 'editplan': openPage('sched'); break;
    case 'editundo': editUndo(); break;
    case 'figset': if((BUILD.f?'f':'m')!==t.dataset.v){ S.body.fig=t.dataset.v; bodyChanged(); render(); toast(`${t.dataset.v==='f'?'Female':'Male'} figure, here and in every exercise.`); } break;
    case 'lookset': { endTry(1); if(chooseLook(t.dataset.k,t.dataset.v)){ persist(); render(); } } break;
    case 'looktry': tryLook(t.dataset.k,t.dataset.v); render(); break;
    case 'cardset': { const v=t.dataset.v; if(!['off','less','auto','more'].includes(v)) break; S.prof.cardio=v; persist(); render(); reTop(); } break;
    case 'strset': { const v=t.dataset.v; S.prof.stretch= v==='off'? 0: 1; S.pref.str= v==='less'? -1: v==='more'? 1: 0; persist(); render(); reTop(); } break;
    case 'unit': { if(ui.setup) setupRead(); S.unit=t.dataset.v; persist(); render(); reTop(); } break;
    case 'rest': S.rest=Math.max(0,Math.min(180,S.rest+(+t.dataset.d))); persist(); render(); reTop(); break;
    case 'resetup': go('today'); startSetup(); window.scrollTo(0,0); break;

    /* first run */
    case 'sumob': { const m=ui.setup.d.mob=ui.setup.d.mob||{}, k=t.dataset.k; if(m[k]===t.dataset.v) delete m[k]; else m[k]=t.dataset.v; render(); } break;
    case 'su': { const f=t.dataset.f, v=['days','mins'].includes(f)? +t.dataset.v: t.dataset.v; ui.setup.d[f]=v; if(f==='days') fixBld(ui.setup.d); render(); } break;
    case 'bdow': case 'sudow': { const B= a==='bdow'? ui.bld: ui.setup.d, cur=(B.dayset&&B.dayset.length? B.dayset: defaultDays(B)).slice(), d=+t.dataset.d, i=cur.indexOf(d);
      if(i>-1){ if(cur.length===1){ toast('Keep at least one training day.'); break; } cur.splice(i,1); } else cur.push(d);
      B.dayset=cur.sort((x,y)=>x-y); B.days=B.dayset.length; fixBld(B); render(); } break;
    case 'bdset': case 'sudset': { const B= a==='bdset'? ui.bld: ui.setup.d; B.dayset=t.dataset.days.split(',').map(Number); B.days=B.dayset.length; fixBld(B); render(); } break;
    case 'wkdset': { const u=snapshot(), T=S.weeks[t.dataset.w]||S.weeks[S.wmain], days=[0,1,2,3,4,5,6].filter(i=>T.days[i]), seq=days.map(i=>T.days[i]), nd=t.dataset.days.split(',').map(Number), W=[null,null,null,null,null,null,null];
      freezePast(); nd.forEach((d,i)=>W[d]=seq[i]); setDays(T.id,W); persist(); render(); toast(`${T.name}: workouts moved to ${nd.map(i=>DOW[i]).join(', ')}.`,u,'Rest days now fall between sessions that share muscles.'); } break;
    /* weeks: open, set, rotate, copy, vary */
    case 'wkcal': openWeek(t.dataset.ws); break;
    case 'tplopen': toWeek(t.dataset.w); break;
    case 'wkset': { const u=snapshot(), ws=t.dataset.ws, w=t.dataset.w; freezePast(); if(w) S.weekSet[ws]=w; else delete S.weekSet[ws]; persist(); render(); reSheet(()=>openWeek(ws)); toast(`Week of ${nice(ws,{month:'short',day:'numeric'})}: ${tplFor(ws).name}.`,u); } break;
    case 'wkgear': { const u=snapshot(), ws=t.dataset.ws, g=t.dataset.g; if(g) S.weekGear[ws]=g; else delete S.weekGear[ws]; persist(); render(); reSheet(()=>openWeek(ws)); toast(g? `Week of ${nice(ws,{month:'short',day:'numeric'})} uses ${S.gear.sets[g].name}. Workouts adjust to it.`: 'Back to the usual equipment for that week.',u); } break;
    case 'tplgear': { const u=snapshot(), T=S.weeks[t.dataset.w]; T.gear=t.dataset.g||null; persist(); render(); toast(`${T.name} uses ${T.gear?S.gear.sets[T.gear].name:'your default equipment'}.`,u); } break;
    case 'tplnew': { const u=snapshot(), id=newWeek(null,S.week); persist(); toWeek(id); toast(`${S.weeks[id].name} made from your main week. Change its days or equipment here.`,u); } break;
    case 'tpldup': { const u=snapshot(), T=S.weeks[t.dataset.w], id=newWeek(`${T.name} copy`,T.days,T.gear); persist(); toWeek(id); toast(`Copied ${T.name}.`,u); } break;
    case 'tpldupfor': { const u=snapshot(), T=S.weeks[t.dataset.w], ws=t.dataset.ws, id=newWeek(`${T.name} · ${nice(ws,{month:'short',day:'numeric'})}`,T.days,T.gear); S.weekSet[ws]=id; persist(); toWeek(id); toast(`A copy of ${T.name} is set for the week of ${nice(ws,{month:'short',day:'numeric'})}. Pick its equipment here.`,u); } break;
    case 'tplvar': closeAll(); ui.bview='wiz'; ui.wiz={kind:'weekvar',src:t.dataset.w,mix:'some',picks:{},rot:true}; go('plan'); scrollTo(0,0); break;
    case 'tpldel': { const w=t.dataset.w; if(!S.weeks[w]) break; if(Object.keys(S.weeks).length<=1){ toast('You need at least one week. Change this one instead, or build another first.'); break; }
      confirmTap('tpl'+w,()=>{ const u=snapshot(), nm=S.weeks[w].name, wasMain=w===S.wmain; freezePast(); delete S.weeks[w]; S.rot.seq=S.rot.seq.filter(x=>x!==w);
        if(wasMain){ S.wmain=S.rot.seq.find(x=>S.weeks[x])||Object.keys(S.weeks)[0]; S.week=S.weeks[S.wmain].days; }
        if(!S.rot.seq.length) S.rot.seq=[S.wmain];
        for(const k in S.weekSet) if(S.weekSet[k]===w) delete S.weekSet[k]; ui.bview='home'; persist(); closeAll(); render();
        toast(`Deleted ${nm}.`,u,wasMain?`${S.weeks[S.wmain].name} is your main week now. Its workouts stay.`:'Its workouts stay in your list.'); }); } break;
    case 'delun': confirmTap('delun',()=>{ const u=snapshot(), un=Object.values(S.loadouts).filter(L=>!Object.values(S.weeks).some(T=>T.days.includes(L.id))&&!Object.values(S.overrides).some(o=>o.lo===L.id));
      for(const L of un) delete S.loadouts[L.id]; persist(); render(); toast(`Deleted ${plural(un.length,'workout')} that weren't in any week.`,u); }); break;
    case 'rotadd': { const u=snapshot(); if(S.rot.seq.length>=12){ toast('A rotation can hold up to 12 weeks.'); break; } freezePast(); if(S.rot.seq.length===1) S.rot.start=wkStart(todayISO()); S.rot.seq.push(t.dataset.w); persist(); render(); toast(`Rotation: ${S.rot.seq.map(x=>S.weeks[x].name).join(', ')}.`,u); } break;
    case 'rotdel': { const u=snapshot(); freezePast(); S.rot.seq.splice(+t.dataset.i,1); if(!S.rot.seq.length) S.rot.seq=[S.wmain]; persist(); render(); toast(`Rotation: ${S.rot.seq.map(x=>S.weeks[x].name).join(', ')}.`,u); } break;
    case 'rotstart': { const u=snapshot(); freezePast(); S.rot.start=wkStart(todayISO()); persist(); render(); toast(`This week is now ${S.weeks[S.rot.seq[0]].name}; the rotation carries on from here.`,u); } break;
    case 'bhome': ui.bview='home'; ui.wiz=null; ui.btpl=null; render(); scrollTo(0,0); break;
    case 'bweek': toWeek(t.dataset.w); break;
    case 'bwo': ui.bview='workout'; ui.bwo=t.dataset.lo; closeAll(); if(ui.view!=='plan') go('plan'); else render(); scrollTo(0,0); break;
    case 'bnew': openBuildChoice(t.dataset.k); break;
    case 'bwiz': { const k=t.dataset.k; closeAll();
      if(k==='weekblank'){ const u=snapshot(), id=newWeek(null,[null,null,null,null,null,null,null]); persist(); toWeek(id); toast(`${S.weeks[id].name} started. Tap a day to give it a workout.`,u); break; }
      if(k==='woblank'){ const u=snapshot(), nid=newId(); S.loadouts[nid]={id:nid,name:'New workout',items:[]}; persist(); ui.bview='workout'; ui.bwo=nid; go('plan'); scrollTo(0,0); toast('New workout started. Add the exercises you want.',u); break; }
      if(k==='weekfresh'){ startBuilder(); toDesigner(); break; }
      ui.bview='wiz'; ui.wiz={kind:k,src:t.dataset.w||t.dataset.lo||(k==='weekvar'?(ui.btpl&&S.weeks[ui.btpl]?ui.btpl:S.wmain):ui.bwo),mix:'some',picks:{},rot:true}; if(k==='wofresh') ui.wiz={kind:k}; go('plan'); scrollTo(0,0); } break;
    case 'wizset': { const W=ui.wiz, f=t.dataset.f; W[f]=t.dataset.v; if(f==='src'||f==='mix') W.picks={}; if(f==='src') W.name=''; render(); } break;
    case 'wizpick': ui.wiz.picks[t.dataset.key]=t.dataset.v; ui.wizOpen=null; render(); break;
    case 'wizopen': ui.wizOpen= ui.wizOpen===t.dataset.key? null: t.dataset.key; render(); break;
    case 'wizgrp': { const g=ui.wiz.groups||(ui.wiz.groups=[]), i=g.indexOf(t.dataset.v); if(i>-1){ if(g.length>1) g.splice(i,1); else { toast('Pick at least one muscle group.'); break; } } else g.push(t.dataset.v); ui.wiz.name=''; render(); } break;
    case 'wizsave': wizSave(); break;
    case 'bcmp': openCompare(t.dataset.w,t.dataset.v); break;
    case 'gearpick': openEquip(ui.date); break;
    case 'eqpick': ui.eq={d:ui.eq.d,g:t.dataset.g,subs:{},to:ui.eq.to||ui.eq.d,newGear:1}; reSheet(()=>openEquip(ui.eq.d)); break;
    case 'eqgym': { const u=snapshot(), id='gym'+newId().slice(0,5); S.gear.sets[id]=cleanGearSet(id,GEAR_PRESETS.gym); persist();
      ui.eq={d:(ui.eq&&ui.eq.d)||ui.date,g:id,subs:{},to:(ui.eq&&ui.eq.to)||ui.date,newGear:1}; reSheet(()=>openEquip(ui.eq.d)); toast('Commercial Gym loadout added.',u); } break;
    case 'eqtravel': { const u=snapshot(), id='trv'+newId().slice(0,5); S.gear.sets[id]=cleanGearSet(id,GEAR_PRESETS.travel); persist();
      ui.eq={d:(ui.eq&&ui.eq.d)||ui.date,g:id,subs:{},to:(ui.eq&&ui.eq.to)||ui.date,newGear:1}; reSheet(()=>openEquip(ui.eq.d)); toast('Travel / Bands Only loadout added.',u); } break;
    case 'skillgo': { const d=t.dataset.d2||ui.date, exId=t.dataset.ex, id=t.dataset.id, ex=EX[exId]; if(!ex) break;
      const u=snapshot(); S.pref.tree=S.pref.tree||{}; if(ex.tree) S.pref.tree[ex.tree]=exId;
      if(id){ S.subs[d]=S.subs[d]||{}; S.subs[d][id]=exId; if(S.mods[d]&&S.mods[d][id]){ delete S.mods[d][id].reps; delete S.mods[d][id].sec; } }
      unlockDay(d); GENV++; persist(); render(); toast(`Moved to ${ex.name}. Starting fresh at the low end of its range.`,u); } break;
    case 'skillstay': { const d=t.dataset.d2||ui.date, exId=t.dataset.ex; ui.treeDismiss=ui.treeDismiss||{}; ui.treeDismiss[exId]=d; render(); toast('Staying on your current step today.'); } break;
    case 'eqto': ui.eq.to=t.dataset.v; reSheet(()=>openEquip(ui.eq.d)); break;
    case 'gtend': { const u=snapshot(), T=S.gearTmp, n=T&&S.gear.sets[T.g]? S.gear.sets[T.g].name: ''; tmpEnd(); if(S.dayx[ui.date]&&S.dayx[ui.date].newGear!==undefined){ delete S.dayx[ui.date].newGear; if(!Object.keys(S.dayx[ui.date]).length) delete S.dayx[ui.date]; } refreshTodayGear(ui.date); ui.eq=null; persist(); closeAll(); render(); toast(`${n||'That equipment'} ended. Back to ${S.gear.sets[S.gear.def].name}.`,u); } break;
    case 'eqalt': ui.eq.subs[t.dataset.id]=t.dataset.v; reSheet(()=>openEquip(ui.eq.d)); break;
    case 'equse': { const E2=ui.eq, d=E2.d; if(Object.keys(E2.subs).length){ S.subs[d]=Object.assign(S.subs[d]||{},E2.subs); } ui.eq=null;
      const setNG=day=>{ const dg=deltaGearBetween(S.gear.sets[E2.g],S.gear.sets[S.gear.def]);
        if(dg.size&&E2.newGear===0){ S.dayx[day]=Object.assign({},S.dayx[day]||{},{newGear:0}); }
        else if(S.dayx[day]&&S.dayx[day].newGear!==undefined){ delete S.dayx[day].newGear; if(!Object.keys(S.dayx[day]).length) delete S.dayx[day]; } };
      // a few days somewhere else: the same set for each day in the range, then your usual one again
      const away=E2.g!==S.gear.def, to= away&&E2.to&&E2.to>d? E2.to: d;
      if(S.gearTmp&&(!away||S.gearTmp.g!==E2.g||to===d)) tmpEnd();
      setNG(d);
      if(away&&to>d){ for(let x=addD(d,1);x<=to;x=addD(x,1)){ S.gearDay[x]=E2.g; setNG(x); refreshTodayGear(x); } S.gearTmp={g:E2.g,to}; ui.eqTxt=` through ${nice(to,{weekday:'long'})}`; }
      setGearDay(E2.g,null); ui.eqTxt=''; } break;
    // the hard-day check-in: pick one, see the change, then apply it or keep the plan
    case 'rough': ui.rough=null; openRough(ui.date); break;
    case 'roughv': { ui.rough.v=t.dataset.v; reSheet(()=>openRough(ui.rough.d)); const c=$('#sheet .tcard'); if(c) c.scrollIntoView({block:'nearest',behavior:'smooth'}); } break;
    case 'roughno': ui.rough=null; closeAll(); break;
    case 'roughok': case 'roughclr': { const d=t.dataset.d2, v= a==='roughok'? ui.rough.v: '', u=snapshot(); roughSet(d,v); unlockDay(d); ui.rough=null; persist(); closeAll(); render();
      toast(v? `${ROUGH[v].h}. The week picks up what it can.`: 'Back to the normal plan.',u); } break;
    // how hands-on Spotter is, and how physical your days are
    case 'kindopen': openKind(); break;
    case 'rescuedl': downloadBackup(LOADRAW||readRaw(KEY+':rescue')); break;
    case 'stageopen': openLifeStage(); break;
    case 'adaptset': { const v=t.dataset.v; if(!ADAPT_N[v]||adaptOf()===v) break; const u=snapshot(); S.prof.adapt=v; unlockUpcoming(); persist(); render(); toast(v==='none'?'Switched back to Standard training.':`${ADAPT_N[v]} mode active.`,u); } break;
    case 'adaptside': { const v=t.dataset.v==='l'?'l':'r'; if(S.prof.adaptSide===v) break; const u=snapshot(); S.prof.adaptSide=v; persist(); render(); toast(`Training side set to ${v==='l'?'Left':'Right'}.`,u); } break;
    case 'kindset': setKind(t.dataset.v); break;
    case 'lifeopen': openLife(); break;
    case 'pllt': { const k=t.dataset.v, a2=S.prof.lifeT||[]; S.prof.lifeT= a2.includes(k)? a2.filter(x=>x!==k): a2.concat(k); persist(); render(); reSheet(openLife); } break;
    case 'sult': { const k=t.dataset.v, a2=ui.setup.d.lifeT||[]; ui.setup.d.lifeT= a2.includes(k)? a2.filter(x=>x!==k): a2.concat(k); render(); } break;
    case 'sukind': { const d=ui.setup.d; d.kind=t.dataset.v; if(d.kind==='custom') d.style='custom'; else if(d.style==='custom') d.style='auto'; render(); } break;
    case 'suquick': { const d=ui.setup.d; d.kind='full'; if(d.style==='custom') d.style='auto'; finishSetup(); } break;
    case 'covclr': ui.covSel=null; render(); break;
    case 'sust': if(STYLES[t.dataset.v].soon){ toast('Yoga and mobility are coming with the next batch of moves.'); break; } ui.setup.d.style=t.dataset.v; ui.setup.d.custom=null; fixBld(ui.setup.d); render(); break;
    case 'sucday': { const D=ui.setup.d, c=D.custom, d=+t.dataset.d; if(c[d]&&c[d].length) delete c[d]; else c[d]=['chest','back']; fixBld(D); render(); } break;
    case 'sucgrp': { const D=ui.setup.d, c=D.custom, d=+t.dataset.d, a2=c[d]||(c[d]=[]), i=a2.indexOf(t.dataset.g); if(i>-1){ if(a2.length>1) a2.splice(i,1); else { toast('Each training day needs at least one muscle group. Tap the day to make it a rest day.'); break; } } else a2.push(t.dataset.g); render(); } break;
    case 'sulim': case 'sufoc': { const arr= a==='sulim'? ui.setup.d.limits: ui.setup.d.focus, i=arr.indexOf(t.dataset.v); if(i>-1) arr.splice(i,1); else arr.push(t.dataset.v); render(); } break;
    case 'supre': { const P=GEAR_PRESETS[t.dataset.v], U=ui.setup; U.gear=cleanGearSet(U.gear.id,clone(P)); U.tpl=t.dataset.v; eqReset(); render(); } break;
    case 'sutog': { const nm=$('#sugname'), g=ui.setup.gear; if(nm) g.name=nm.value; eqKeep(t.dataset.v); gearPut(g,t.dataset.v,!hasEq(g,t.dataset.v)); render(); } break;
    case 'sukeep': ui.setup.keep=t.dataset.v==='1'; render(); break;
    case 'subf': ui.setup.bfMode='pic'; ui.setup.bf= ui.setup.bf===+t.dataset.v? 0: +t.dataset.v; render(); break;
    case 'suexpbf': setupRead(); ui.setup.bfOpen=!ui.setup.bfOpen; render(); break;
    case 'page': openPage(t.dataset.v); break;
    case 'wph': lineTo(t.dataset.v); break;
    case 'traintab': ui.trainTab=t.dataset.v||'plan'; if(ui.view!=='plan'){ go('plan'); break; } render(); window.scrollTo(0,0); break;
    case 'tryopen': openTryPreview(t.dataset.sid); break;
    case 'tryapply': applyTrySession(t.dataset.sid); break;
    case 'actopen': ui.act=null; openActivityLogger(t.dataset.d2||ui.date); break;
    case 'actpick': if(ui.act){ ui.act.k=t.dataset.k; ui.act.step='preset'; openActivityLogger(ui.act.d); } break;
    case 'actpre': if(ui.act){ ui.act.pre=t.dataset.p; ui.act.effort='normal'; ui.act.step='preview'; openActivityLogger(ui.act.d); } break;
    case 'actback': if(ui.act){ ui.act.step= ui.act.step==='preview'&&ui.act.k!=='custom'? 'preset': 'pick'; openActivityLogger(ui.act.d); } break;
    case 'acteff': if(ui.act){ ui.act.effort=t.dataset.v; openActivityLogger(ui.act.d); } break;
    case 'actcust': if(ui.act){ ui.act.k='custom'; ui.act.custName=ui.act.q||''; ui.act.step='custom'; openActivityLogger(ui.act.d); } break;
    case 'actarea': if(ui.act){ ui.act.area=t.dataset.v; openActivityLogger(ui.act.d); } break;
    case 'actdur': if(ui.act){ ui.act.dur=+t.dataset.v||60; openActivityLogger(ui.act.d); } break;
    case 'actcprev': if(ui.act){ const inp=$('#actcn'); if(inp) ui.act.custName=inp.value; ui.act.k='custom'; ui.act.effort='normal'; ui.act.step='preview'; openActivityLogger(ui.act.d); } break;
    case 'actapply': applyActivity(t.dataset.mode==='1'); break;
    case 'actdel': removeActivity(t.dataset.d2||ui.date,t.dataset.aid); break;
    case 'htab': { const v=t.dataset.v==='diet'? 'diet': 'workout'; if(ui.homeTab!==v){ ui.homeTab=v; render(); } } break;
    case 'foodopen': ui.food=null; openFoodLogger(t.dataset.d2||ui.date, t.dataset.tab||'add'); break;
    case 'foodtab': if(ui.food){ ui.food.tab=t.dataset.v||'add'; openFoodLogger(ui.food.d,ui.food.tab); } break;
    case 'foodmeal': if(ui.food){ ui.food.meal=t.dataset.v||'snk'; openFoodLogger(ui.food.d,ui.food.tab); } break;
    case 'foodmult': if(ui.food){ ui.food.mult=+t.dataset.v||1; openFoodLogger(ui.food.d,ui.food.tab); } break;
    case 'foodadd': if(ui.food){ const f=FOODS[+t.dataset.i]; if(f){ const m=ui.food.mult||1; addFoodItem(ui.food.d,{n:m===1?f.n:`${f.n} (${m}×)`,m:ui.food.meal,cal:Math.round(f.cal*m),p:Math.round(f.p*m),c:Math.round(f.c*m),f:Math.round(f.f*m),qty:m}); } } break;
    case 'foodrec': if(ui.food){ const f=recentFoods()[+t.dataset.i]; if(f){ const m=ui.food.mult||1; addFoodItem(ui.food.d,{n:f.n,m:ui.food.meal,cal:Math.round(f.cal*m),p:Math.round(f.p*m),c:Math.round(f.c*m),f:Math.round(f.f*m),qty:m}); } } break;
    case 'foodcust': if(ui.food){ const n=($('#fcn')&&$('#fcn').value.trim())||'Quick entry', p=Math.max(0,parseFloat($('#fcp')&&$('#fcp').value)||0), c=Math.max(0,parseFloat($('#fcc')&&$('#fcc').value)||0), f=Math.max(0,parseFloat($('#fcf')&&$('#fcf').value)||0);
      const rawCal=parseFloat($('#fccal')&&$('#fccal').value), cal= !isNaN(rawCal)&&rawCal>=0? Math.round(rawCal): Math.round(p*4+c*4+f*9);
      if(cal>0||p>0||c>0||f>0){ addFoodItem(ui.food.d,{n,m:ui.food.meal,cal,p,c,f,qty:1}); ui.food.tab='log'; openFoodLogger(ui.food.d,'log'); } else toast('Enter calories or at least one macro.'); } break;
    case 'fooddel': removeFoodItem(t.dataset.d2||ui.date, t.dataset.fid); break;
    case 'wateradd': addWaterOz(t.dataset.d2||ui.date, +t.dataset.oz||8); break;
    case 'dietmode': { const v=t.dataset.v; if(['off','simple','full'].includes(v)){ const u=snapshot(); S.prof.dietMode=v; persist(); render(); toast(`Diet mode: ${v==='off'?'off':v==='simple'?'simple (calories & protein)':'full macros'}.`,u); } } break;
    case 'wlog': { const inp=$('#winp'); const raw=inp? parseFloat(inp.value): NaN; if(!isNaN(raw)) logWeighIn(fromU(raw)); } break;
    case 'wdel': { const dt=t.dataset.d2; if(dt&&Array.isArray(S.weighIns)){ const u=snapshot(); S.weighIns=S.weighIns.filter(x=>x.d!==dt); persist(); render(); toast('Weigh-in removed.',u); } } break;
    case 'sunext': setupRead(); suStep(ui.setup,1); render(); window.scrollTo(0,0); break;
    case 'suback': setupRead(); suStep(ui.setup,-1); render(); window.scrollTo(0,0); break;
    case 'sudone': setupRead(); finishSetup(); break;
    case 'suskip': S.prof.done=1; delete S.prof.legacy; ui.setup=null; persist(); render(); break;
  }
});
// smooth horizontal swipe on the Home Workout | Diet hero window (locks direction so vertical page scroll stays natural)
{ let hd=null;
  document.addEventListener('pointerdown',e=>{ const vp=e.target.closest&&e.target.closest('.hdeck-vp'); if(!vp||e.button>0) return;
    const tr=$('.hdeck-track',vp); if(!tr) return;
    hd={vp, tr, x0:e.clientX, y0:e.clientY, t0:performance.now(), w:vp.clientWidth||360, base: ui.homeTab==='diet'? -1: 0, mode:0, dx:0}; });
  document.addEventListener('pointermove',e=>{ if(!hd) return; const dx=e.clientX-hd.x0, dy=e.clientY-hd.y0;
    if(!hd.mode){ if(Math.abs(dx)<9&&Math.abs(dy)<9) return;
      if(Math.abs(dx)>Math.abs(dy)*1.15){ hd.mode=1; hd.tr.classList.add('drag'); for(const p of $$('.hpane',hd.tr)) p.classList.remove('peek'); }
      else { hd=null; return; } }
    if(hd.mode===1){ e.preventDefault(); hd.dx=dx; let pct=hd.base*100+dx/hd.w*100;
      if(pct>0) pct*=.28; else if(pct<-100) pct=-100+(pct+100)*.28;
      hd.tr.style.transform=`translate3d(${pct}%,0,0)`; } }, {passive:false});
  let hdBlockClick=0;
  document.addEventListener('click',e=>{ if(performance.now()<hdBlockClick&&e.target.closest&&e.target.closest('.hdeck-vp')){ e.preventDefault(); e.stopPropagation(); } },true);
  const hdEnd=()=>{ if(!hd) return; const cur=hd; hd=null; if(cur.mode!==1) return;
    hdBlockClick=performance.now()+280;
    cur.tr.classList.remove('drag'); const dt=Math.max(1,performance.now()-cur.t0), vx=cur.dx/dt;
    let next= cur.base===0? ((cur.dx<-cur.w*.2||vx<-.35)? 'diet': 'workout'): ((cur.dx>cur.w*.2||vx>.35)? 'workout': 'diet');
    cur.tr.style.transform=`translate3d(${next==='diet'?-100:0}%,0,0)`;
    const done=()=>{ ui.homeTab=next; const dk=cur.vp.closest('.hdeck'); if(dk) dk.dataset.tab=next;
      const ps=$$('.hpane',cur.tr); if(ps[0]) ps[0].classList.toggle('peek',next==='diet'); if(ps[1]) ps[1].classList.toggle('peek',next!=='diet');
      render(); };
    setTimeout(done,220); };
  document.addEventListener('pointerup',hdEnd); document.addEventListener('pointercancel',hdEnd); }
/* a sideways swipe on Today's lineup moves between the parts of the workout. It's its own track, apart from the Workout and Diet
   card above it, so a swipe here never turns that one. Which part you land on is decided the moment you let go: its pill lights up
   then, and the rows finish sliding (lineTo, today.js) */
{ let L=null, block=0;
  // five moves show at once; the fade under them goes once you've scrolled to the last
  document.addEventListener('scroll',e=>{ const p=e.target; if(p.classList&&p.classList.contains('lpane')) p.toggleAttribute('data-end',p.scrollTop+p.clientHeight>=p.scrollHeight-4); },{capture:true,passive:true});
  document.addEventListener('pointerdown',e=>{ const vp=e.target.closest&&e.target.closest('.lvp'); if(!vp||e.button>0) return; const tr=$('.ltrack',vp); if(!tr||+tr.dataset.n<2) return;
    L={id:e.pointerId,vp,tr,n:+tr.dataset.n,at:+tr.dataset.at,x:e.clientX,y:e.clientY,t:performance.now(),w:vp.clientWidth||340,on:false,dx:0}; });
  document.addEventListener('pointermove',e=>{ if(!L||e.pointerId!==L.id) return; const dx=e.clientX-L.x, dy=e.clientY-L.y;
    if(!L.on){ if(Math.abs(dx)<9&&Math.abs(dy)<9) return; if(Math.abs(dx)<=Math.abs(dy)*1.15){ L=null; return; } L.on=true; L.tr.classList.add('drag'); }
    L.dx=dx; const end=(L.at===0&&dx>0)||(L.at===L.n-1&&dx<0); L.tr.style.transform=`translate3d(${-100*L.at+(end? dx*.28: dx)/L.w*100}%,0,0)`; });
  const up=e=>{ if(!L||e.pointerId!==L.id) return; const c=L; L=null; if(!c.on) return; block=performance.now()+300;
    const v=c.dx/Math.max(1,performance.now()-c.t), step= e.type==='pointercancel'? 0: c.dx<-c.w*.2||v<-.35? 1: c.dx>c.w*.2||v>.35? -1: 0, to=Math.max(0,Math.min(c.n-1,c.at+step));
    if(c.tr.isConnected) lineTo($$('.lpane',c.tr)[to].dataset.ph); };
  document.addEventListener('pointerup',up); document.addEventListener('pointercancel',up);
  document.addEventListener('click',e=>{ if(performance.now()<block&&e.target.closest&&e.target.closest('.lvp')){ e.preventDefault(); e.stopPropagation(); } },true); }
// minutes sliders: the number and hint follow your finger; the plan updates when you let go
// a due date or birth date in the life stage editor; and in setup, picking sex shows or hides that editor
document.addEventListener('change',e=>{ const r=e.target; if(r.id==='susex'&&ui.setup){ setupRead(); render(); return; }
  if(!r.dataset||!r.dataset.lfo) return; const f=r.dataset.f, v=DATERE.test(r.value)? r.value: ''; if(!['due','born'].includes(f)) return;
  if(r.dataset.lfo==='su'){ const d=ui.setup&&ui.setup.d; if(!d) return; setupRead(); (d.life2||(d.life2=lifeDraft(S.prof)))[f]=v; render(); }
  else { const L=lifeDraft(S.prof); L[f]=v; lifeSave(L); render(); reSheet(openLifeStage); } });
// the name of something else you train or play
document.addEventListener('input',e=>{ const r=e.target; if(!r.dataset||!r.dataset.tro) return; const f=r.dataset.f; if(!['discO','sportO'].includes(f)) return; const v=r.value.slice(0,30);
  if(r.dataset.tro==='su'){ if(ui.setup) ui.setup.d[f]=v; } else { S.prof[f]=v.trim(); persist(); } });
document.addEventListener('input',e=>{ const r=e.target; if(!r.dataset||!r.dataset.life) return; const v=+r.value, b=lifeBand(v), w=r.closest('.lifes');
  r.style.setProperty('--p',(v-1)/9*100+'%'); r.style.setProperty('--lc',b.c); const c=$('.lifec',w); if(c) c.outerHTML=lifeCard(v); });
document.addEventListener('input',e=>{ const r=e.target; if(!r.dataset||!r.dataset.range) return; const v=+r.value, w=r.closest('.tsl'); r.style.setProperty('--p',minsPct(v)+'%'); $('output',w).textContent=v; $('small',w).textContent=minsHint(v); });
document.addEventListener('change',e=>{
  const t=e.target, a=t.dataset.act;
  if(a){ const lm=/^(su|pd)(lact|bone|rti)$/.exec(a); if(lm){
      if(lm[1]==='su'&&ui.setup){ const d=ui.setup.d; setupRead(); if(lifeTap(d.life2||(d.life2=lifeDraft(S.prof)),lm[2],t)) render(); }
      else { const L=lifeDraft(S.prof); if(lifeTap(L,lm[2],t)){ lifeSave(L); render(); reSheet(openLifeStage); } } return; } }
  if(t.dataset&&t.dataset.life){ const v=+t.value, P=t.dataset.life;
    if(P==='su'&&ui.setup){ ui.setup.d.life=v; ui.setup.d.move=moveOfLife(v); render(); }
    else if(P==='pl'){ const u=snapshot(); S.prof.life=v; S.prof.move=moveOfLife(v); if(v<5) S.prof.lifeT=[]; persist(); render(); reSheet(openLife); toast(`Your days: ${lifeBand(v).n.toLowerCase()}.`,u,lifeBand(v).a); }
    return; }
  if(t.dataset&&t.dataset.range){ const v=+t.value, k=t.dataset.range;
    if(k==='bld'&&ui.bld){ ui.bld.mins=v; fixBld(); render(); }
    else if(k==='su'&&ui.setup){ ui.setup.d.mins=v; fixBld(ui.setup.d); }
    else if(k==='day'){ ui.dayT=v; reSheet(()=>openDay(t.dataset.d2)); }
    else if(k==='dxm'){ const d=t.dataset.d2; setDx(d,'mins',v===S.prof.mins? null: v); render(); reSheet(()=>openTodayAdj(d)); }
    else if(k==='amins'){ const u=snapshot(); S.prof.mins=v; persist(); render(); reTop(); toast(`Workouts are about ${v} minutes now.`,u); }
    else if(k==='wo'&&ui.wiz){ ui.wiz.mins=v; ui.wiz.name=''; render(); }
    return; }
  if(a==='wt'){ const [L,i]=findItem(t.dataset.lo,t.dataset.id); if(L&&i>-1){ L.items[i].wt=t.value; persist(); render(); } }
  else if(a==='sound'){ S.sound=t.checked; persist(); if(S.sound){ unlockAudio(); sfx('go'); } }
  else if(a==='geartips'){ S.prof.showGearTips=t.checked?1:0; persist(); render(); }
  else if(a==='gsflag') gearAct(a,t);
  else if(a==='gearown'){ const g=S.gear.sets[ui.loSel]; if(g){ g.own=t.checked?1:0; persist(); render(); } }
  else if(a==='calest'){ S.prof.showCalorieEstimates=t.checked?1:0; persist(); render(); }
  else if(a==='burncred'){ S.prof.burnCredit=t.checked?1:0; persist(); render(); }
  else if(a==='impactov'){ S.prof.impactOv=t.checked?1:0; unlockUpcoming(); persist(); render(); reTop(); }
  else if(a==='teenmode'){ const u=snapshot(); S.prof.teenMode=t.checked?1:0; unlockUpcoming(); persist(); render(); toast(t.checked?'Teen Mode on: 8 to 15 reps, and food for growing.':'Teen Mode off.',u); }
  else if(a==='seniormode'){ const u=snapshot(); const age=+S.prof.age||0; if(t.checked){ S.prof.seniorMode=1; S.prof.seniorOff=0; } else { S.prof.seniorMode=0; S.prof.seniorOff=age>=60?1:0; } unlockUpcoming(); persist(); render(); toast(t.checked?'Senior Mode on.':'Senior Mode off.',u); }
  else if(a==='dxnewgear'){ const d=t.dataset.d2||ui.adjD||ui.date, on=t.checked?1:0, u=snapshot(); setDx(d,'newGear',on?null:0); render(); reSheet(()=>openTodayAdj(d)); toast(on?'Prioritizing newly available gym gear for unstarted lifts.':'Keeping your usual baseline lifts today.',u); }
  else if(a==='eqnewgear'){ if(ui.eq){ ui.eq.newGear=t.checked?1:0; reSheet(()=>openEquip(ui.eq.d)); } }
  else if(a==='lgoal'){ S.light.goal=t.checked; persist(); render(); }
  else if(a==='l4'){ S.light.every4=t.checked; if(t.checked&&!AUTO()) S.light.start=wkStart(todayISO()); persist(); render(); reTop(); }
  else if(a==='libfit'){ ui.libAll=!t.checked; render(); }
  else if(a==='woname'){ const L=S.loadouts[t.dataset.lo]; if(L){ L.name=(t.value.trim()||L.name).slice(0,24); persist(); render(); } }
  else if(a==='wizrot'){ if(ui.wiz) ui.wiz.rot=t.checked; }
  else if(a==='tplname'){ const T=S.weeks[t.dataset.w]; if(T){ T.name=(t.value.trim()||T.name).slice(0,24); persist(); render(); } }
  else if(a==='daylight'){ const dt=t.dataset.d2, r=planOf(dt), u=snapshot(); S.overrides[dt]={lo:r.lo, light:t.checked?1:0}; persist(); render(); reSheet(()=>openDay(dt)); toast(`${nice(dt)} ${t.checked?'is a light day':'is back to full sets'}.`,u); }
  else if(t.id==='loname'){ const v=t.value.trim().slice(0,24); if(v){ loEdit(g=>{ g.name=v; if(g.icon==='custom') g.icon=guessIcon(v); }); } }
  else if(t.id==='bfpct'||t.id==='bwaist'||t.id==='bneck'||t.id==='bhip') buildInput(t);
  else if(a==='bkfile'&&t.files&&t.files[0]){ t.files[0].text().then(restoreBackup); }
  else if(t.closest('.buildc')) saveBody();
});
// typing a body fat % or tape measurement (waist, neck, hip): the figure follows as you type
function buildInput(t){ if(t.id==='bfpct'){ const v=parseFloat(t.value); if(v>=3&&v<=60){ S.body.bf=Math.round(v*10)/10; S.body.bfm='pct'; bodyChanged(true); } return; }
  let v=parseFloat(t.value); if(S.unit==='kg') v/=2.54;
  if(t.id==='bwaist'&&v>=20&&v<=70){ S.body.waistIn=Math.round(v*4)/4; if(S.body.bfm!=='navy') S.body.bfm='waist'; bodyChanged(true); }
  else if(t.id==='bneck'&&v>=9&&v<=30){ S.body.neckIn=Math.round(v*4)/4; S.body.bfm='navy'; bodyChanged(true); }
  else if(t.id==='bhip'&&v>=24&&v<=75){ S.body.hipIn=Math.round(v*4)/4; S.body.bfm='navy'; bodyChanged(true); } }
document.addEventListener('input',e=>{ const t=e.target;
  if(t.id==='bfpct'||t.id==='bwaist'||t.id==='bneck'||t.id==='bhip'){ clearTimeout(buildInput.t); buildInput.t=setTimeout(()=>buildInput(t),250); return; }
  if(t.id==='actq'&&ui.act){ ui.act.q=t.value; const el=$('#actlist'); if(el) el.innerHTML=actGridHTML(ui.act.d,ui.act.q); return; }
  if(t.id==='actcn'&&ui.act){ ui.act.custName=t.value; return; }
  if(t.id==='foodq'&&ui.food){ ui.food.q=t.value; const el=$('#foodlist'); if(el) el.innerHTML=foodListHTML(ui.food.q,ui.food.mult||1); return; }
  if(t.id==='pq'){ ui.libQ=t.value; $('#plist').innerHTML=pickList(); }
  else if(t.id==='eqq'){ ui.eqq=t.value; eqDraw(); }
  else if(t.id==='lq'){ ui.libQ=t.value; $('#lres').innerHTML=libResults(); } });
document.addEventListener('submit',e=>{ if(e.target.id==='rnf'){ e.preventDefault(); const L=S.loadouts[e.target.dataset.lo], v=$('#rnv').value.trim().slice(0,24); if(L&&v){ L.name=v; persist(); } closeAll(); render(); } });
$('#sheet').addEventListener('click',e=>{ if(e.target.id==='sheet') closeAll(); });
// an address typed by hand: a tab, or a page from the Menu with the Menu under it
function route(){ let h=location.hash.slice(1); h={home:'today',train:'plan',health:'progress',workout:'today',week:'plan',stats:'plan',month:'progress',settings:'prefs'}[h]||h; ui.nav= PAGE_N[h]? [{v:'menu'}]: []; ui.sub=0; ui.view= VIEWS[h]&&h!=='sub'? h: 'today'; ui.live=null; NAV.p=0;
  if(HERO&&HERO.sel()) HERO.choose(null); navSync(); closeAll(); render(); window.scrollTo(0,0); editLeft(); }
// a save from before Spotter's plan: keep every day already trained exactly as it was, take your training days from your
// main week, then switch to Spotter's plan (your own workouts stay, one tap away on the Plan page)
// saves from before the Spotter plan: keep every logged day exactly as it was, then switch to the dynamic plan
function migrateMode(){ if(S.mode!=='new') return; if(!S.prof.dow.length){ const w=(S.weeks[S.wmain]||{days:[]}).days, ds=w.map((x,i)=>x?i:-1).filter(i=>i>=0); if(ds.length){ S.prof.dow=ds; S.prof.days=ds.length; } }
  S.mode='custom'; const t0=todayISO(); for(const d in S.progress) if(d<=t0&&logCount(S.progress[d])) lockDay(d,true); S.mode='auto'; persist(); }
/* startup: saved data that couldn't be read while loading is read again now that every part of the app exists; then old
   saves are brought up to date (migrateMode, freezePast) with saving held, and checked: if most logged days went missing on
   the way, or anything throws, the stored copy is left exactly as it was (LOADERR, a copy in KEY+':rescue') and the app
   shows what it could read without saving. Only a clean load is saved, once, and then the copy kept safe is dropped. */
function bootData(){
  const fail=e=>{ LOADERR=e; HOLDSAVE=false; keepRescue(LOADRAW); try{ S=sanitize(LOADRAW? JSON.parse(LOADRAW): null); }catch(_){ S=sanitize(null); }
    BUILD=calcBuild(S.body,false); GENV++; console.error('Spotter could not open your saved data; it is kept safe on this device.', e); };
  if(LOADERR){ try{ S=sanitize(JSON.parse(LOADRAW)); LOADERR=null; }catch(e){ return fail(e); } }
  HOLDSAVE=true;
  try{ if(LOADRAW){ const raw=JSON.parse(LOADRAW), had=loggedDays(raw), kept=loggedDays(S);
         if((raw.prof&&raw.prof.done&&!S.prof.done)||(had>=3&&kept<had/2)) throw new Error(`Saved data lost most of its workouts while loading (${kept} of ${had} days)`); }
       migrateMode(); freezePast(); claimUnlocks(); }
  catch(e){ return fail(e); }
  HOLDSAVE=false; BUILD=calcBuild(S.body,false); GENV++;
  if(saveLocal()) dropRescue(); }
bootData(); applyLook();
// opening or reloading always lands on Home, whatever was on screen before. A workout under way waits there behind Continue, with
// its stopwatch stopped where it was when the app was last open
ui.view='today'; navSync();
for(const d of [addD(todayISO(),-1),todayISO()]){ const X=(S.progress[d]||{}).xt; if(X&&X.c){ X.t[X.c]=Math.max(0,Math.floor((Math.min(Date.now(),Math.max(X.sn||0,S.updatedAt||0,X.at))-X.at)/1000)); X.c=''; X.at=0; delete X.sn; } }
if(!S.prof.done) startSetup(); else { render(); window.scrollTo(0,0); }
initDb();
// local testing only: lets the test scripts read app state when the page is opened from a file
if(location.protocol==='file:') window.__t=c=>eval(c);
