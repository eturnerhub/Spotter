import os as _os, pathlib as _pl; _T=_os.path.dirname(_os.path.abspath(__file__)); _R=_os.path.dirname(_T); _U=_pl.Path(_R,'dist','index.html').as_uri(); _O=_os.path.join(_T,'out'); _os.makedirs(_O,exist_ok=True)
# cycle and life stage: the Profile sheet, period choices in "How's today going?", the pregnancy warning row, and the setup section
import sys; sys.path.insert(0,_T)
from gl import page
from playwright.sync_api import sync_playwright
from PIL import Image
setup=open(_os.path.join(_T,'setup_line.txt')).read().strip(); setup=setup[setup.index('"')+1:setup.rindex('"')]
E=lambda pg,c: pg.evaluate("c=>window.__t(c)",c)
OFF="""(()=>{ const bad=[]; for(const el of document.querySelectorAll('.subody *, .shin *')){ const r=el.getBoundingClientRect(); if(r.width&&r.right>innerWidth+1) bad.push(el.className+':'+el.textContent.slice(0,20)); }
  for(const el of document.querySelectorAll('.shin button, .subody button, .shin b, .shin small')){ if(el.scrollWidth>el.clientWidth+1) bad.push('cut '+el.textContent.slice(0,24)); } return bad.slice(0,6); })()"""
with sync_playwright() as p:
    for w,h in [(320,568),(390,844)]:
        b,ctx,pg,errs=page(p,w=w,h=h,dpr=2); pg.goto(_U); pg.wait_for_timeout(600); E(pg,setup); pg.wait_for_timeout(300)
        E(pg,"go('profile')"); pg.wait_for_timeout(300); pg.click('[data-act=stageopen]'); pg.wait_for_timeout(400)
        pg.click('[data-act=pdcyc][data-v="1"]'); pg.wait_for_timeout(200); pg.click('[data-act=pdstg][data-v=preg]'); pg.wait_for_timeout(300)
        pg.fill('#pddue','2027-03-20'); pg.dispatch_event('#pddue','change'); pg.wait_for_timeout(400)
        bad=pg.evaluate(OFF); pg.screenshot(path=_os.path.join(_O,f'st_sheet_{w}.png'))
        print(w,'sheet',bad, E(pg,"JSON.stringify(lifeDraft(S.prof))+' | '+lifeLine()"))
        pg.click('[data-act=pdstg][data-v=post]'); pg.wait_for_timeout(300); pg.fill('#pdborn','2026-11-01'); pg.dispatch_event('#pdborn','change'); pg.wait_for_timeout(300)
        bad=pg.evaluate(OFF); pg.screenshot(path=_os.path.join(_O,f'st_post_{w}.png')); print(w,'post',bad, E(pg,"lifeLine()"))
        E(pg,"closeSheet(); Object.assign(S.prof,{stage:'preg',due:'2027-03-20'}); persist(); GENV++; go('today')"); pg.wait_for_timeout(400)
        print(w,'today stop row', pg.evaluate("[...document.querySelectorAll('.crow b')].map(e=>e.textContent).filter(t=>/When to stop/.test(t)).length"))
        print(w,'pregnant hides period choices', E(pg,"roughOpts().map(o=>o[0]).join(',')"))
        E(pg,"Object.assign(S.prof,{stage:''}); persist(); GENV++; render()"); pg.wait_for_timeout(300)
        pg.click('[data-act=rough]'); pg.wait_for_timeout(400); pg.click('[data-act=roughv][data-v=pc]'); pg.wait_for_timeout(700)
        bad=pg.evaluate(OFF); pg.screenshot(path=_os.path.join(_O,f'st_rough_{w}.png')); print(w,'rough',bad)
        E(pg,"closeSheet(); startSetup(); ui.setup.i=SETUP.indexOf('body'); render()"); pg.wait_for_timeout(300)
        pg.select_option('#susex','f'); pg.wait_for_timeout(300)
        pg.click('[data-act=sustg][data-v=meno]'); pg.wait_for_timeout(300)
        bad=pg.evaluate(OFF); pg.screenshot(path=_os.path.join(_O,f'st_setup_{w}.png'),full_page=True); print(w,'setup',bad, E(pg,"JSON.stringify(ui.setup.d.life2)+' sex '+ui.setup.d.sex"))
        print('errs',errs[:3]); b.close()
