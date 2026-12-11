import os as _os, pathlib as _pl; _T=_os.path.dirname(_os.path.abspath(__file__)); _R=_os.path.dirname(_T); _U=_pl.Path(_R,'dist','index.html').as_uri(); _O=_os.path.join(_T,'out'); _os.makedirs(_O,exist_ok=True)
# swapping a cool-down move: recovery listed as its own group, and the cold-after-lifting guardrail with its two choices. Usage: W H
import sys, json; sys.path.insert(0,_T)
from gl import page
from playwright.sync_api import sync_playwright
from PIL import Image
setup=open(_os.path.join(_T,'setup_line.txt')).read().strip(); setup=setup[setup.index('"')+1:setup.rindex('"')]
def E(pg,c): return pg.evaluate("c=>window.__t(c)",c)
W=int(sys.argv[1]); H=int(sys.argv[2])
with sync_playwright() as p:
    b,ctx,pg,errs=page(p,w=W,h=H,dpr=2); pg.goto(_U); pg.wait_for_timeout(600); E(pg,setup); pg.wait_for_timeout(300)
    E(pg,"(()=>{ for(let k=0;k<7;k++){ const x=addD(todayISO(),k); if(planOf(x).L){ ui.date=x; break; } } const g=gearOf(ui.date); for(const k of REC_GEAR) g.has[k]=1; persist(); go('today'); return 0; })()"); pg.wait_for_timeout(400)
    pg.click('[data-act=start]'); pg.wait_for_timeout(2500)
    E(pg,"(()=>{ const c=itemsFor(ui.date).filter(x=>phaseOf(x)==='cool')[0]; ui.active=c.id; render(); return 0; })()"); pg.wait_for_timeout(600)
    print('lifting day:', E(pg,"String(liftDay(ui.date))"), '| next cold day:', E(pg,"nextColdDay(ui.date)"))
    pg.click('#ses .s-swap'); pg.wait_for_timeout(500); pg.click('.sheet [data-act=swwhy] >> nth=0'); pg.wait_for_timeout(600)
    pg.screenshot(path=_os.path.join(_O,'swap_list.png'))
    print('recovery rows:', E(pg,"JSON.stringify([...document.querySelectorAll('.sheet .alist li')].map(l=>l.querySelector('b').textContent+' | '+l.querySelector('small').textContent))"))
    pg.evaluate("()=>{ const b=[...document.querySelectorAll('.sheet [data-act=swuse]')].find(x=>x.dataset.ex==='rec_ice_bath'); b.scrollIntoView(); b.click(); }"); pg.wait_for_timeout(600)
    pg.screenshot(path=_os.path.join(_O,'swap_guard.png'))
    print('guard:', pg.inner_text('.sheet .swnote.guard').replace('\n',' / ') if pg.query_selector('.sheet .swnote.guard') else 'NO GUARD', '| buttons:', E(pg,"JSON.stringify([...document.querySelectorAll('.sheet .gch button')].map(b=>b.textContent))"))
    pg.click('.sheet .gch .btn.mint'); pg.wait_for_timeout(700)
    print('after apply:', pg.inner_text('#ses .xt.on .xl'), '| toast:', pg.inner_text('#toast')[:60])
    # and "keep" path
    E(pg,"(()=>{ const c=itemsFor(ui.date).filter(x=>phaseOf(x)==='cool')[1]; ui.active=c.id; render(); return 0; })()"); pg.wait_for_timeout(600)
    pg.click('#ses .s-swap'); pg.wait_for_timeout(500); pg.click('.sheet [data-act=swwhy] >> nth=0'); pg.wait_for_timeout(500)
    pg.evaluate("()=>{ [...document.querySelectorAll('.sheet [data-act=swuse]')].find(x=>x.dataset.ex==='rec_ice_bath').click(); }"); pg.wait_for_timeout(500)
    pg.click('.sheet .gch .btn.ghost'); pg.wait_for_timeout(700)
    print('after keep:', pg.inner_text('#ses .xt.on .xl'))
    print('errs',errs[:4])
    b.close()
