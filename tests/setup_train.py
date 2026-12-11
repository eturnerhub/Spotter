import os as _os, pathlib as _pl; _T=_os.path.dirname(_os.path.abspath(__file__)); _R=_os.path.dirname(_T); _U=_pl.Path(_R,'dist','index.html').as_uri(); _O=_os.path.join(_T,'out'); _os.makedirs(_O,exist_ok=True)
# "What do you do, or want to try?": the setup step and the Profile sheet. Taps work, answers are saved, nothing spills off screen
import sys, json; sys.path.insert(0,_T)
from gl import page
from playwright.sync_api import sync_playwright
setup=open(_os.path.join(_T,'setup_line.txt')).read().strip(); setup=setup[setup.index('"')+1:setup.rindex('"')]
def E(pg,c): return pg.evaluate("c=>window.__t(c)",c)
OFF="""(()=>{ const bad=[]; for(const el of document.querySelectorAll('.subody *, .shin *')){ const r=el.getBoundingClientRect(); if(r.width&&r.right>innerWidth+1) bad.push(el.className+':'+el.textContent.slice(0,20)); }
  for(const el of document.querySelectorAll('.trt b, .trt small, .tlv button, .sprow .seg button, .dpk .chip, .spk .chip')){ if(el.scrollWidth>el.clientWidth+1) bad.push('cut '+el.textContent.slice(0,20)); } return bad.slice(0,6); })()"""
with sync_playwright() as p:
    for w,h in [(320,568),(360,645),(390,844),(667,375)]:
        b,ctx,pg,errs=page(p,w=w,h=h,dpr=1); pg.goto(_U); pg.wait_for_timeout(600); E(pg,setup); pg.wait_for_timeout(300)
        E(pg,"(()=>{ startSetup(); ui.setup.i=SETUP.indexOf('train'); render(); })()"); pg.wait_for_timeout(250)
        for sel in ['[data-act=sudsc][data-k=calis]','[data-act=sudlv][data-k=calis][data-v=main]','[data-act=sudsc][data-k=other]','[data-act=suspt][data-k=golf]','[data-act=susdy][data-k=golf][data-v="5"]','[data-act=suspt][data-k=climb]','[data-act=suspt][data-k=other]']:
            pg.click(sel); pg.wait_for_timeout(120)
        pg.fill('#sudiscO','Rucking'); pg.fill('#susportO','Volleyball')
        bad=pg.evaluate(OFF)
        # on to the end of setup
        for i in range(20):
            if pg.query_selector('[data-act=sudone]'): break
            pg.click('[data-act=sunext]'); pg.wait_for_timeout(120)
        pg.click('[data-act=sudone]'); pg.wait_for_timeout(400)
        saved=E(pg,"JSON.stringify({disc:S.prof.disc,sports:S.prof.sports,o:[S.prof.discO,S.prof.sportO],sport:S.prof.sport,line:trainLine()})")
        E(pg,"go('profile')"); pg.wait_for_timeout(300); pg.click('[data-act=trainopen]'); pg.wait_for_timeout(300)
        pg.click('[data-act=pdsse][data-k=golf][data-v=off]'); pg.wait_for_timeout(200); pg.click('[data-act=pddsc][data-k=combat]'); pg.wait_for_timeout(200)
        bad+=pg.evaluate(OFF); pg.screenshot(path=_os.path.join(_O,f'train_sheet_{w}.png'))
        after=E(pg,"JSON.stringify([S.prof.sports.golf,S.prof.disc.combat])")
        print(w, 'spill/cut', bad or 'none', '\n  saved', saved, '\n  sheet edit', after, '| errors', errs[:2]); b.close()
