import os as _os, pathlib as _pl; _T=_os.path.dirname(_os.path.abspath(__file__)); _R=_os.path.dirname(_T); _U=_pl.Path(_R,'dist','index.html').as_uri(); _O=_os.path.join(_T,'out'); _os.makedirs(_O,exist_ok=True)
# every long move name in the row of names: never over another name, the muscle line or the progress bar, at rest or mid-swipe
import sys, json; sys.path.insert(0,_T)
from gl import page
from playwright.sync_api import sync_playwright
setup=open(_os.path.join(_T,'setup_line.txt')).read().strip(); setup=setup[setup.index('"')+1:setup.rindex('"')]
def E(pg,c): return pg.evaluate("c=>window.__t(c)",c)
CHK="""(names)=>{ const its=itemsFor(ui.date), k=its.findIndex(x=>x.id===ui.active), ids=[its[k-1],its[k],its[k+1]].map(x=>x&&x.ex), keep=ids.map(i=>i&&EX[i].name), bad=[];
  const R=e=>e.getBoundingClientRect(), hit=(a,b,pad=0)=> a.left<b.right-pad&&a.right>b.left+pad&&a.top<b.bottom-pad&&a.bottom>b.top+pad;
  for(const [a,bn,c] of names){ if(ids[0]) EX[ids[0]].name=a; EX[ids[1]].name=bn; if(ids[2]) EX[ids[2]].name=c; CMEM.clear(); render(); carMeasure(); carLay();
    const car=document.querySelector('#ses .xcar'), big=car.querySelector('.xt.on'), sm=[...car.querySelectorAll('.xsp.pv,.xsp.nx')].filter(e=>e.style.visibility!=='hidden'&&+e.style.opacity>.05), sub=document.querySelector('#ses .xsub'), hd=document.querySelector('#ses .s-tt');
    const B=R(big), C=R(car), why=[];
    for(const s of sm){ const S=R(s); if(hit(B,S,1)) why.push('small pill over title'); const pgb=R(document.querySelector('#ses .s-prog')); if(S.top<pgb.bottom) why.push('small pill into progress bar'); if(S.left<C.left-1||S.right>C.right+1) why.push('small pill off edge'); if(hit(S,R(sub),1)) why.push('small pill over muscles'); const l=s.querySelector('.xl'); if(l.scrollWidth>l.clientWidth+1||l.scrollHeight>l.clientHeight+1) why.push('small pill text cut'); }
    for(const ch of sub.children){ if(hit(B,R(ch),1)) why.push('title over muscles: '+ch.className); }
    if(B.top<R(document.querySelector('#ses .s-prog')).bottom) why.push('title into progress bar'); if(B.left<C.left-1||B.right>C.right+1) why.push('title off edge');
    const l=big.querySelector('.xl'); if(l.scrollWidth>l.clientWidth+1||l.scrollHeight>l.clientHeight+1) why.push('title text cut');
    for(const dr of [.1,.2,.3,.4,.45,.55,.6,.7,.8,.9,-.2,-.4,-.45,-.6]){ CAR.drag=dr; carLay(); const vis=[...car.querySelectorAll('.xt,.xsp')].filter(e=>e.style.visibility!=='hidden'&&+e.style.opacity>.12);
      for(let i=0;i<vis.length;i++) for(let j=i+1;j<vis.length;j++){ if(hit(R(vis[i]),R(vis[j]),2)) why.push('names cross mid-swipe'); }
      for(const e of vis){ const r=R(e); if(r.bottom>R(sub.firstElementChild).top+1) why.push('mid-swipe name over muscles'); if(r.top<R(document.querySelector('#ses .s-prog')).bottom-1) why.push('mid-swipe name into progress bar'); } }
    CAR.drag=0; carLay();
    if(why.length) bad.push(bn+' ['+a+' | '+c+']: '+[...new Set(why)].join(', ')); }
  ids.forEach((i,q)=>{ if(i) EX[i].name=keep[q]; }); render(); return bad; }"""
sizes=[(320,640),(360,740),(390,844),(430,932),(844,390),(1280,800)]
with sync_playwright() as p:
  for (w,h) in sizes:
    b,ctx,pg,errs=page(p,w=w,h=h,dpr=1); pg.goto(_U); pg.wait_for_timeout(600); E(pg,setup); pg.wait_for_timeout(300)
    E(pg,"(()=>{ for(let k=0;k<7;k++){ const x=addD(todayISO(),k); if(planOf(x).L){ ui.date=x; break; } } go('today'); return 0; })()"); pg.wait_for_timeout(400)
    pg.click('[data-act=start]'); pg.wait_for_timeout(3300)
    E(pg,"(()=>{ const its=itemsFor(ui.date); ui.active=its[4].id; render(); return 0; })()"); pg.wait_for_timeout(800)
    names=sorted(set(E(pg,"JSON.stringify(Object.values(EX).map(e=>e.name))") and json.loads(E(pg,"JSON.stringify(Object.values(EX).map(e=>e.name))"))),key=len,reverse=True)
    L=names[:30]; S=names[-6:]
    combos=[(L[(i+1)%len(L)],n,L[(i+2)%len(L)]) for i,n in enumerate(L)]+[(S[i%len(S)],n,S[(i+1)%len(S)]) for i,n in enumerate(L[:12])]+[(L[i],S[i%len(S)],L[i+1]) for i in range(10)]
    bad=E(pg,"("+CHK+")("+json.dumps(combos)+")")
    print(f'== {w}x{h}: {len(bad)} of {len(combos)} bad'); [print('  ',x) for x in bad[:12]]
    b.close()
  print('longest:', L[:6])
