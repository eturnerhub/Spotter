import os as _os, pathlib as _pl; _T=_os.path.dirname(_os.path.abspath(__file__)); _R=_os.path.dirname(_T); _U=_pl.Path(_R,'dist','index.html').as_uri(); _O=_os.path.join(_T,'out'); _os.makedirs(_O,exist_ok=True)
import sys; sys.path.insert(0,_T)
from gl import page
from playwright.sync_api import sync_playwright
url=_U
with sync_playwright() as p:
    b,ctx,pg,errs=page(p,w=390,h=760,dpr=2)
    ctx2=None
    pg.goto(url+'#today'); pg.evaluate('localStorage.clear()'); pg.reload(); pg.wait_for_timeout(600)
    for i in range(14):
        if pg.query_selector('[data-act=sudone]'): break
        pg.click('[data-act=sunext]'); pg.wait_for_timeout(60)
    pg.click('[data-act=sudone]'); pg.wait_for_timeout(400)
    pg.click('.dchip >> nth=0'); pg.wait_for_timeout(300); pg.click('[data-act=start]'); pg.wait_for_timeout(300)
    pg.dispatch_event('#ses .xt >> nth=2','click'); pg.wait_for_timeout(500)
    # tapping the name beside the title moves to it, and the row slides it into the middle
    pg.click('#ses .xcar .xsp.nx'); pg.wait_for_timeout(600)
    print('title centred after tap:', pg.evaluate("(()=>{ const c=document.querySelector('#ses .xcar'), b=c.querySelector('.xt.on'), r=b.getBoundingClientRect(), q=c.getBoundingClientRect(); return Math.abs((r.left+r.width/2)-(q.left+q.width/2))<3; })()"))
    name=lambda: pg.inner_text('#ses .xcar .xt.on .xl')
    print('start', name())
    box=pg.query_selector('.pane .stage').bounding_box(); y=box['y']+box['height']/2
    # slow drag halfway, screenshot mid-swipe
    pg.mouse.move(330,y); pg.mouse.down()
    for k in range(1,11): pg.mouse.move(330-k*14,y); pg.wait_for_timeout(16)
    pg.wait_for_timeout(500); pg.screenshot(path=_os.path.join(_O,'sp_sw_mid.png')); pg.mouse.up(); pg.wait_for_timeout(500)
    print('after slow 140px drag:', name())
    # fast short flick
    pg.mouse.move(300,y); pg.mouse.down(); pg.mouse.move(250,y,steps=3); pg.mouse.up(); pg.wait_for_timeout(500); print('after fast flick:', name())
    # small drag springs back
    pg.mouse.move(300,y); pg.mouse.down()
    for k in range(1,6): pg.mouse.move(300-k*8,y); pg.wait_for_timeout(40)
    pg.wait_for_timeout(200); pg.mouse.up(); pg.wait_for_timeout(400); print('after small slow drag (should stay):', name())
    # swipe right goes back one
    pg.mouse.move(60,y); pg.mouse.down()
    for k in range(1,15): pg.mouse.move(60+k*14,y); pg.wait_for_timeout(16)
    pg.mouse.up(); pg.wait_for_timeout(500); print('after swipe right:', name())
    # 360 view
    pg.click('[data-act=sview][data-v=orbit]'); pg.wait_for_timeout(1500); pg.screenshot(path=_os.path.join(_O,'sp_spin1.png'))
    sb=pg.query_selector('.stage.orbit').bounding_box(); cy=sb['y']+sb['height']/2
    pg.mouse.move(200,cy); pg.mouse.down(); pg.mouse.move(80,cy,steps=8); pg.mouse.up(); pg.wait_for_timeout(400)
    print('still on same exercise after spin drag:', name()); pg.screenshot(path=_os.path.join(_O,'sp_spin2.png'))
    print(errs[:3] or 'ok'); b.close()
