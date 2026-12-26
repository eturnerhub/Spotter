/* ---------- opening the app ----------
   The first script on the page: before the styles, and long before the app. Three jobs.
   1 The look. The saved theme, glow and colors are read straight from the saved data and put on <html>, so the very first thing on
     the screen is already in them. (applyLook, looks.js, does it properly once the app is up.)
   2 The opening. #boot shows the mark unlit. Its light draws itself in 580 ms while the app gets ready behind it, then it fades into
     Home. It never waits for anything but those two, and it's gone from the page after. With reduced motion the mark just sits there.
     Opened from the icon on an Android phone, the phone's own launch screen is still on top at first (see behind).
   3 The work. The app's own code is one generator (build.py wraps it), run a slice at a time so the mark keeps moving. BOOT.due()
     says when a slice has been long enough; the code then yields, and carries on after the next frame. Nothing outside startup
     needs to know about any of this.
   BOOT.soon(f): right after Home is up. BOOT.idle(g): a generator for when the phone has nothing else to do. */
window.BOOT=(()=>{
  const H=document.documentElement, KEY='ethan-workout-v1', TRACE=580, FADE=220, now=()=>performance.now(), still=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const B={raw:null,up:false,styled:true};
  // a new version can be here before the app is (a fast connection, and most files the same). It's noted, and said once Home is up (events.js)
  { const W=navigator.serviceWorker; if(W&&W.controller) W.addEventListener('controllerchange',()=>{ B.newer=true; if(B.onnewer) B.onnewer(); }); }
  /* ---- 1: the look ---- */
  try{ B.raw=localStorage.getItem(KEY)||localStorage.getItem(KEY+':rescue'); }catch(e){}
  { const r=B.raw||'', i=r.indexOf('"appearance":{'), a= i<0? '': r.slice(i,i+1500), NEEDS=/*NEEDS*/, get=k=>{ const m=new RegExp('"'+k+'":"([\\w-]+)"').exec(a); return m? m[1]: ''; };
    // (a look that needs a milestone only counts once that milestone is there)
    for(const [k,at] of [['theme','theme'],['heatPalette','heat'],['ambient','ambient'],['pattern','pattern'],['finish','finish'],['workoutAccent','work'],['dietAccent','diet']]){ const v=get(k); if(v&&(!NEEDS[v]||get(NEEDS[v]))) H.dataset[at]=v; } }

  /* ---- 2: the opening ---- */
  // T0: when the light started to draw (its first frame). plan: when it's meant to. 0 until that's known
  let el=null, T0=0, plan=0, painted=false, gone=false, files=B.files=[];
  /* An installed app on Android opens behind a launch screen of the phone's own: our icon on a plain background, standing still. Chrome
     only lets go of it once our first frame is on the screen, and then fades it over 300 ms. The light draws fastest at the start, so
     it would be all but done before anyone could see it: a finished logo, then a finished logo again. So there it waits until as good
     as nothing is left of that screen: the fade, and what a phone that's busy starting an app takes to begin it. Not after a reload
     (an update, or trying again), which has no launch screen. */
  const LAUNCH=340, behind=()=>/Android/.test(navigator.userAgent)&&!matchMedia('(display-mode: browser)').matches&&(performance.getEntriesByType('navigation')[0]||{}).type!=='reload';
  // f, once the first frame has really been on the display. The browser says when. (If it never does, a good while after it was made)
  const seen=f=>{ let on=false; const go=()=>{ if(!on){ on=true; f(); } }; try{ new PerformanceObserver((l,o)=>{ o.disconnect(); go(); }).observe({type:'paint',buffered:true}); }catch(e){} requestAnimationFrame(()=>setTimeout(go,1500)); };
  // f, once the next frame is on the screen (or soon, when the page is hidden and there are no frames)
  const CH=new MessageChannel(); let next=null; CH.port1.onmessage=()=>{ const f=next; next=null; if(f) f(); };
  const frame=f=>{ const me=next=()=>{ clearTimeout(t); f(); }, t=setTimeout(()=>{ if(next===me){ next=null; f(); } },document.hidden? 0: 150); requestAnimationFrame(()=>{ if(next===me) CH.port2.postMessage(0); }); };
  // called right under #boot. js and css: the app's own files, when it isn't all in this one page (build_app.py)
  B.show=(js,css)=>{ el=document.getElementById('boot'); files=B.files=[js,css].filter(Boolean); const c=()=>getComputedStyle(H).getPropertyValue('--canvas').trim(), bar=document.querySelector('meta[name=theme-color]');
    if(!c()) H.dataset.theme='synth-pulse'; bar.content=c();
    // each stroke hidden: one dash as long as it is, pushed back by all of that (and 4 more, so its round tip doesn't show)
    const P= still? []: [...el.querySelectorAll('.boot-path')].map(p=>{ const n=p.getTotalLength(); p.style.strokeDasharray=n+' '+(n+10); p.style.strokeDashoffset=n+4; return [p,n+4]; });
    // the light. After the first frame, and as an animation of its own: the browser skips a CSS transition that's set up before the page has
    // shown anything, and in the installed app, where this page is small and here at once, that was every time: the mark was just there
    // (it counts from when it really starts, which is the next frame, or much later on a page nobody can see yet)
    const draw=()=>{ if(gone) return; plan=now(); el.classList.add('lit'); let a=null; const on=()=>{ T0=T0||now(); }; for(const [p,n] of P){ p.style.strokeDashoffset=0; if(p.animate) a=p.animate([{strokeDashoffset:n},{strokeDashoffset:0}],{duration:TRACE,easing:'cubic-bezier(.22,1,.36,1)'}); } if(a) a.ready.then(on,on); else on(); };
    frame(()=>{ painted=true; if(!still&&behind()) seen(()=>{ plan=now()+LAUNCH; setTimeout(draw,LAUNCH); }); else draw(); if(css){ B.styled=false; const l=document.createElement('link'); l.rel='stylesheet'; l.href=css; l.onload=()=>{ B.styled=true; }; l.onerror=()=>fail(new Error('styles')); document.head.append(l); }
      if(js){ const s=document.createElement('script'); s.src=js; s.onerror=()=>fail(new Error('app')); document.body.append(s); } start(); }); };
  const leave=()=>{ if(gone) return; gone=true; const e=el; e.classList.add('out'); setTimeout(()=>e.remove(),FADE+30); after(); };

  /* ---- 3: the work ---- */
  let gen=null, it=null, t0=0, ready=0, sync=false; const SOON=[()=>{ try{ sessionStorage.removeItem('boot-again'); }catch(e){} }], IDLE=[];
  // how long a slice may be: short while the light is moving fast, longer as it settles, and as long as it likes when nothing moves, but
  // over by the time the light is due
  const slice=()=>{ const t=now()-(T0||plan); return !plan||still||document.hidden? 50: t<0? Math.max(9,Math.min(50,-t)): t<320? 9: t<TRACE? 22: 45; };
  B.due=()=> !!it&&!sync&&now()-t0>slice();
  B.run=g=>{ gen=g; if(painted) start(); };
  function start(){ if(gen&&!it&&!B.up){ it=gen(); go(); } }
  function go(){ if(!it) return; t0=now(); let r; try{ r=it.next(); }catch(e){ fail(e); return; } if(!r.done){ frame(go); return; }
    it=null; B.up=true; ready=now(); frame(end); }
  // Home is ready behind it. It goes as soon as the mark is drawn. If the light hasn't even started, it waits for that too, unless nobody is
  // looking, and never for long
  function end(){ const left= still? 0: T0? T0+TRACE-now(): document.hidden||now()-ready>3000? 0: 40; if(left>0) setTimeout(end,left); else leave(); }
  B.soon=f=>{ SOON.push(f); }; B.idle=g=>{ IDLE.push(g()); if(gone) after(); };
  const ric=window.requestIdleCallback||(f=>setTimeout(()=>f({timeRemaining:()=>8}),50)); let resting=false;
  const flush=()=>{ while(SOON.length) try{ SOON.shift()(); }catch(e){ console.error(e); } };
  function after(){ if(resting) return; resting=true; ric(function turn(d){ if(SOON.length){ flush(); ric(turn); return; }
    const t=now(), room=Math.min(12,Math.max(3,d.timeRemaining()-2)); while(IDLE.length&&now()-t<room){ let r={done:true}; try{ r=IDLE[0].next(); }catch(e){ console.error(e); } if(r.done) IDLE.shift(); }
    if(IDLE.length) ric(turn); else resting=false; },{timeout:2000}); }
  // the app didn't start. What you've logged isn't touched. Try once more by itself, with its files fresh from the web (a "not found" can
  // be remembered for a while), then say so and leave it to you: never a screen that stays up for good
  const again=async()=>{ for(const f of files) try{ await fetch(f,{cache:'reload'}); }catch(e){} location.reload(); };
  function fail(e){ if(B.up||B.failed) return; B.failed=e; it=null; setTimeout(()=>{ throw e; }); let n=0; try{ n=+sessionStorage.getItem('boot-again')||0; sessionStorage.setItem('boot-again',n+1); }catch(_){ n=1; } if(!n){ again(); return; }
    const b=document.createElement('div'); b.className='bootfail'; b.setAttribute('role','alert'); b.innerHTML='<b>Spotter couldn\'t open</b><p>What you\'ve logged is safe on this device.</p><button type="button">Try again</button>'; el.removeAttribute('aria-hidden'); el.append(b);
    // (with a connection the copy of the app kept for offline goes too, in case that's what is wrong. Without one it's all there is, so it stays)
    b.querySelector('button').onclick=async()=>{ try{ if(files.length&&(await fetch('sw.js?'+Date.now(),{cache:'no-store'})).ok){ for(const k of await caches.keys()) await caches.delete(k); for(const r of await navigator.serviceWorker.getRegistrations()) await r.unregister(); } }catch(_){} again(); }; }
  // everything at once: for the tests, which ask for the app the moment the page has loaded (window.__t, events.js)
  B.finish=()=>{ if(!B.up){ sync=true; it=it||gen(); while(!it.next().done); it=null; sync=false; B.up=true; } B.clear(); };
  B.clear=()=>{ if(el){ gone=true; el.remove(); el=null; after(); } flush(); };
  if(location.protocol==='file:'){ const me=window.__t=c=>{ B.finish(); if(window.__t===me) throw new Error('the app did not start'); return window.__t(c); }; }
  return B; })();
