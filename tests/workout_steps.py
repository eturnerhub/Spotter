import os as _os, pathlib as _pl; _T=_os.path.dirname(_os.path.abspath(__file__)); _R=_os.path.dirname(_T); _U=_pl.Path(_R,'dist','index.html').as_uri(); _O=_os.path.join(_T,'out'); _os.makedirs(_O,exist_ok=True)
# Steps view, every step of every move at seven sizes: arrows and dots never over the figure, the words never under the switch or button, never cut, and the timer pill never touches the header
import sys, json; sys.path.insert(0,_T)
from gl import page
from playwright.sync_api import sync_playwright
setup=open(_os.path.join(_T,'setup_line.txt')).read().strip(); setup=setup[setup.index('"')+1:setup.rindex('"')]
def E(pg,c): return pg.evaluate("c=>window.__t(c)",c)
CHK="""(()=>{ const p=document.querySelector('#ses .pane:not(.peek)'), r=e=>e.getBoundingClientRect(), hit=(a,b)=>a.left<b.right-1&&a.right>b.left+1&&a.top<b.bottom-1&&a.bottom>b.top+1, bad=[];
  const cv=p.querySelector('.stage.steps canvas'), arr=[...p.querySelectorAll('.stage.steps .sarr')], dots=p.querySelector('.stage.steps .stdots'), cue=[...p.querySelectorAll('.cue.stc')].find(e=>e.offsetHeight), seg=p.querySelector('.vseg'), fl=p.querySelector('.sxl-f'), card=p.querySelector('.sxc'), tp=p.querySelector('.tpill'), hd=document.querySelector('#ses .s-band');
  if(!cv) return ['no steps']; const C=r(cv);
  for(const a of arr) if(hit(r(a),C)) bad.push('arrow over figure'); if(dots&&hit(r(dots),C)) bad.push('dots over figure');
  if(!cue||!cue.offsetHeight) bad.push('step text hidden'); else { const Q=r(cue), sp=cue.querySelector('span'); if(seg&&hit(Q,r(seg))) bad.push('text under switch'); const bt=p.querySelector('.s-act'); if(bt&&hit(Q,r(bt))) bad.push('text under button'); for(const a of arr) if(hit(r(a),Q)) bad.push('arrow over text');
    if(sp&&sp.scrollHeight>sp.clientHeight+1) bad.push('text cut'); if(Q.bottom>window.innerHeight+1) bad.push('text off screen'); }
  const F=r(fl); for(const e of [cv,...arr]) { const R=r(e); if(R.bottom>F.bottom+1||R.top<F.top-1) bad.push('figure area overflow'); }
  if(tp&&!tp.classList.contains('off')&&getComputedStyle(tp).opacity>.1&&r(tp).top<r(hd).bottom+4) bad.push('timer pill touches header');
  return bad; })()"""
with sync_playwright() as p:
  for (W,H) in [(320,568),(360,645),(390,844),(430,932),(667,375),(844,390),(1280,800)]:
    b,ctx,pg,errs=page(p,w=W,h=H,dpr=1); pg.goto(_U); pg.wait_for_timeout(600); E(pg,setup); pg.wait_for_timeout(300)
    E(pg,"(()=>{ for(let k=0;k<7;k++){ const x=addD(todayISO(),k); if(planOf(x).L){ ui.date=x; break; } } go('today'); return 0; })()"); pg.wait_for_timeout(400)
    pg.click('[data-act=start]'); pg.wait_for_timeout(2500)
    n=E(pg,"itemsFor(ui.date).length"); rep={}; checked=0
    for k in range(n):
        E(pg,f"(()=>{{ ui.active=itemsFor(ui.date)[{k}].id; ui.pane='steps'; ui.step=0; render(); return 0; }})()"); pg.wait_for_timeout(250)
        ns=E(pg,"stepUs(itemsFor(ui.date).find(x=>x.id===ui.active).ex).length")
        for s in range(ns):
            E(pg,f"(()=>{{ ui.step={s}; render(); return 0; }})()"); pg.wait_for_timeout(120); checked+=1
            for x in E(pg,CHK): rep[x]=rep.get(x,[])+[E(pg,"exOf(itemsFor(ui.date).find(x=>x.id===ui.active)).name")+f' step {s+1}']
    print(f'== {W}x{H}: {checked} steps checked,', {k:v[:3] for k,v in rep.items()} or 'clean', errs[:2]); b.close()
