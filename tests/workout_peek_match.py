import os as _os, pathlib as _pl; _T=_os.path.dirname(_os.path.abspath(__file__)); _R=_os.path.dirname(_T); _U=_pl.Path(_R,'dist','index.html').as_uri(); _O=_os.path.join(_T,'out'); _os.makedirs(_O,exist_ok=True)
# the card that slides in during a swipe must match the real card once it lands, for every move. Usage: W H
import sys, json; sys.path.insert(0,_T)
from gl import page
from playwright.sync_api import sync_playwright
setup=open(_os.path.join(_T,'setup_line.txt')).read().strip(); setup=setup[setup.index('"')+1:setup.rindex('"')]
def E(pg,c): return pg.evaluate("c=>window.__t(c)",c)
W=int(sys.argv[1]); H=int(sys.argv[2])
REL="""(sel)=>{ const p=document.querySelector(sel); if(!p) return null; const P=p.getBoundingClientRect(), k=P.width/p.offsetWidth||1, o={}; o.id=p.dataset.for||'real'; for(const s of ['.sxs','.sxl','.sxf','.cue','.vseg','.s-dock']){ const e=p.querySelector(s); if(e){ const r=e.getBoundingClientRect(); o[s]=[Math.round((r.top-P.top)/k),Math.round(r.height/k)]; } } const c=p.querySelector('.cue span'); o.cueFont=c?getComputedStyle(c).fontSize:'-'; return JSON.stringify(o); }"""
with sync_playwright() as p:
    b,ctx,pg,errs=page(p,w=W,h=H,dpr=1); pg.goto(_U); pg.wait_for_timeout(600); E(pg,setup); pg.wait_for_timeout(300)
    E(pg,"(()=>{ for(let k=0;k<7;k++){ const x=addD(todayISO(),k); if(planOf(x).L){ ui.date=x; break; } } go('today'); return 0; })()"); pg.wait_for_timeout(400)
    pg.click('[data-act=start]'); pg.wait_for_timeout(3000)
    n=E(pg,"itemsFor(ui.date).length"); bad=0
    box=pg.query_selector('#ses .pane:not(.peek)').bounding_box(); y=box['y']+box['height']*.5
    for k in range(n):
        pg.wait_for_timeout(1000)
        pg.mouse.move(W-30,y); pg.mouse.down()
        for s in range(1,6): pg.mouse.move(W-30-60*s/5,y); pg.wait_for_timeout(16)
        pg.wait_for_timeout(60); nid=E(pg,"(()=>{ const its=itemsFor(ui.date), i=its.findIndex(x=>x.id===SES_A); return (its[i+1]||{id:'fin'}).id; })()"); pk=pg.evaluate(REL,f'#ses .pane.peek[data-for="{nid}"]')
        for s in range(1,5): pg.mouse.move(W-90-(W*.5)*s/4,y); pg.wait_for_timeout(16)
        pg.mouse.up(); pg.wait_for_timeout(700); rl=pg.evaluate(REL,'#ses .pane:not(.peek)')
        import json as J; a=J.loads(pk) if pk else {}; c=J.loads(rl) if rl else {}; a.pop('id',None); c.pop('id',None); same= a==c
        if not same: bad+=1; print('DIFF at', pg.inner_text('#ses .xt.on .xl')); print('  peek', pk); print('  real', rl)
    print('cards checked', n, 'mismatches', bad, 'errs', errs[:3]); b.close()
