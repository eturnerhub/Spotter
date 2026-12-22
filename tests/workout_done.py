import os as _os, pathlib as _pl; _T=_os.path.dirname(_os.path.abspath(__file__)); _R=_os.path.dirname(_T); _U=_pl.Path(_R,'dist','index.html').as_uri(); _O=_os.path.join(_T,'out'); _os.makedirs(_O,exist_ok=True)
# finishing a move: the timed set's Done turns the pill and line green and they stay on the finished card; the set tile says Complete. Usage: W H
import sys, json; sys.path.insert(0,_T)
from gl import page
from playwright.sync_api import sync_playwright
from PIL import Image
setup=open(_os.path.join(_T,'setup_line.txt')).read().strip(); setup=setup[setup.index('"')+1:setup.rindex('"')]
def E(pg,c): return pg.evaluate("c=>window.__t(c)",c)
def begin(pg):   # a move not started yet waits behind Start
    b=pg.locator('#ses .pane:not(.peek) [data-act=begin]')
    if b.count(): b.first.click(); pg.wait_for_timeout(150)
W=int(sys.argv[1]); H=int(sys.argv[2])
S="(()=>{ const p=document.querySelector('#ses .pane:not(.peek)'), x=p.querySelector('.sx3'), t=p.querySelector('.tpill'), l=document.getElementById('tbdp'); return JSON.stringify({on:document.querySelector('#ses .xt.on .xl').textContent, cls:x.className.replace('sx3 ',''), pill:t&&!t.classList.contains('off')? t.innerText.replace(/\\n/g,' ')+' '+getComputedStyle(t).backgroundColor: 'off', line:l? getComputedStyle(l).stroke+' '+(l.style.strokeDasharray||l.getAttribute('stroke-dasharray')): '-', tile:p.querySelector('.sxt-s').innerText.replace(/\\n/g,' '), btn:p.querySelector('.s-act').innerText.replace(/\\n/g,' ')}); })()"
shots=[]
def snap(pg,lbl):
    f=_os.path.join(_O,f'done_{len(shots)}.png'); pg.screenshot(path=f); shots.append((f,lbl)); print(lbl.ljust(22), E(pg,S))
with sync_playwright() as p:
    b,ctx,pg,errs=page(p,w=W,h=H,dpr=2); pg.goto(_U); pg.wait_for_timeout(600); E(pg,setup); pg.wait_for_timeout(300)
    E(pg,"(()=>{ for(let k=0;k<7;k++){ const x=addD(todayISO(),k); if(planOf(x).L){ ui.date=x; break; } } go('today'); return 0; })()"); pg.wait_for_timeout(400)
    pg.click('[data-act=start]'); pg.wait_for_timeout(2500)
    E(pg,"(()=>{ const it=itemsFor(ui.date).find(x=>exOf(x).name==='Arm circles')||itemsFor(ui.date)[1]; ui.active=it.id; render(); return 0; })()"); pg.wait_for_timeout(700)
    begin(pg); pg.wait_for_timeout(600)
    E(pg,"(()=>{ if(T.phase==='lead'){ T.end=Date.now()+50; } return 0; })()"); pg.wait_for_timeout(1200)
    E(pg,"(()=>{ const sh=(T.end-Date.now())-1400; T.end-=sh; if(T.t0!=null) T.t0-=sh; if(T.start!=null) T.start-=sh; return 0; })()"); pg.wait_for_timeout(1700)
    snap(pg,'done hold'); pg.wait_for_timeout(1000); snap(pg,'celebration'); pg.wait_for_timeout(1500); snap(pg,'after (stays)'); pg.wait_for_timeout(3000); snap(pg,'3 s later')
    # a lifting move's last set
    E(pg,"(()=>{ const it=itemsFor(ui.date).find(x=>phaseOf(x)==='main'); prog(ui.date).d[it.id]=it.sets-1; persist(); ui.active=it.id; render(); return 0; })()"); pg.wait_for_timeout(700)
    begin(pg); pg.click('#ses .pane:not(.peek) [data-act=set]'); pg.wait_for_timeout(700); snap(pg,'lift: last set'); pg.wait_for_timeout(2000); snap(pg,'lift: resting')
    E(pg,"(()=>{ stopRest(true); ui.edit=null; render(); return 0; })()"); pg.wait_for_timeout(800); snap(pg,'lift: after rest')
    ims=[Image.open(f).crop((0,0,W*2,int(H*2*.62))) for f,_ in shots]; w,h=ims[0].size; Sx=Image.new('RGB',(4*(w+12),2*(h+12)),'white')
    for i,im in enumerate(ims): Sx.paste(im,((i%4)*(w+12),(i//4)*(h+12)))
    Sx=Sx.resize((Sx.width*28//100,Sx.height*28//100)); Sx.save(_os.path.join(_O,'done_strip.png')); print('errs',errs[:3]); b.close()
