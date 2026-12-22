import os as _os, pathlib as _pl; _T=_os.path.dirname(_os.path.abspath(__file__)); _R=_os.path.dirname(_T); _U=_pl.Path(_R,'dist','index.html').as_uri(); _O=_os.path.join(_T,'out'); _os.makedirs(_O,exist_ok=True)
import sys, io; sys.path.insert(0,_T)
from gl import page
from playwright.sync_api import sync_playwright
from PIL import Image
setup=open(_os.path.join(_T,'setup_line.txt')).read().strip(); setup=setup[setup.index('"')+1:setup.rindex('"')]
w=int(sys.argv[1]); h=int(sys.argv[2]); out=sys.argv[3]
def E(pg,c): return pg.evaluate("c=>window.__t(c)",c)
def begin(pg):   # a move not started yet waits behind Start
    b=pg.locator('#ses .pane:not(.peek) [data-act=begin]')
    if b.count(): b.first.click(); pg.wait_for_timeout(150)
with sync_playwright() as p:
    b,ctx,pg,errs=page(p,w=w,h=h,dpr=2)
    pg.goto(_U); pg.wait_for_timeout(500); E(pg,setup); pg.wait_for_timeout(300)
    E(pg,"(()=>{ S.rest=15; let d=todayISO(); for(let k=0;k<7;k++){ if(planOf(addD(todayISO(),k)).L){ d=addD(todayISO(),k); break; } } ui.date=d; go('today'); return d; })()"); pg.wait_for_timeout(400)
    pg.click('[data-act=start]'); pg.wait_for_timeout(3300)
    shots=[]
    def snap(wait=500): pg.wait_for_timeout(wait); shots.append(Image.open(io.BytesIO(pg.screenshot())))
    E(pg,"(()=>{ const it=itemsFor(ui.date).find(x=>+x.wt>0&&x.sets>=3); ui.active=it.id; render(); return 0; })()"); snap(700)   # 1 the move with Swap
    begin(pg); pg.click('#ses .pane:not(.peek) [data-act=set]'); snap(400)                                             # 2 the rest overlay, set logged as a pill
    pg.click('#ses .sxl-p [data-act=rpick] >> nth=3'); snap(300)                             # 3 short: go lighter prompt (in the overlay)
    pg.click('#ses .sxl-p [data-act=fin2]'); pg.wait_for_timeout(400); assert E(pg,'String(!R)')=='true', 'rest should stop while finishing'
    pg.click('#ses .pane:not(.peek) [data-act=finpart]'); snap(400)                          # 4 after finishing the set lighter
    E(pg,"(()=>{ R.end=Date.now()+300; return 0; })()"); pg.wait_for_timeout(900); snap(200)  # 5 handoff window
    print('handoff label:', pg.inner_text('#rlab') if pg.query_selector('#rlab') else None)
    pg.wait_for_timeout(5300); snap(200)                                                    # 6 after handoff
    print('rest after handoff:', E(pg,"String(!!R)"), 'weight now', E(pg,"itemsFor(ui.date).find(x=>x.id===ui.active).wt"))
    pg.click('#ses [data-act=swap]'); snap(500)                                            # 7 swap sheet
    pg.click('#sheet [data-act=swask]'); pg.wait_for_timeout(300); pg.click('#sheet [data-act=swwhy][data-v=pos]'); snap(400)                             # 8 position question (or list)
    if pg.query_selector('#sheet [data-act=swcause]'):
        pg.click('#sheet [data-act=swcause][data-v=tight]'); snap(400)                     # 9 alternatives with note
    pg.evaluate("()=>{ const s=document.querySelector('#sheet .shin'); s.scrollTop=s.scrollHeight; }"); snap(300)
    pg.click('#sheet [data-act=swuse] >> nth=0'); snap(500)                                # 10 swapped
    print('mob', E(pg,"JSON.stringify(S.prof.mob)"), 'no', E(pg,"JSON.stringify(S.pref.no)"))
    # a timed move: rest hands off straight into its clock
    E(pg,"(()=>{ const its=itemsFor(ui.date), it=its.find(x=>exOf(x).type==='time'&&doneOf(S.progress[ui.date],x)<x.sets); if(!it) return 'none'; ui.active=it.id; startRest(it,1,true); R.end=Date.now()+200; render(); return it.ex; })()"); pg.wait_for_timeout(6200)
    print('timer phase after handoff:', E(pg,"T?T.phase:'none'"), E(pg,"T?T.id:''"))
    E(pg,"(()=>{ T=null; ui.active='fin'; render(); return 0; })()"); pg.wait_for_timeout(300)
    pg.click('#ses [data-act=finish]'); pg.wait_for_timeout(600)
    pg.click('[data-act=weff][data-v=hard]'); pg.click('.rvl li >> nth=0 >> .rv.dn'); pg.wait_for_timeout(300)
    pg.evaluate("()=>{ const r=document.querySelector('.rate'); r&&r.scrollIntoView({block:'center'}); }"); snap(400)     # move review
    print('left out', E(pg,"JSON.stringify(S.pref.no)"))
    print('wfb', E(pg,"JSON.stringify(S.wfb)"), 'bias', E(pg,"JSON.stringify(fbBias())"))
    W=sum(s.width for s in shots)+10*(len(shots)-1); H=max(s.height for s in shots); im=Image.new('RGB',(W,H),'white'); x=0
    for s in shots: im.paste(s,(x,0)); x+=s.width+10
    im=im.resize((im.width//2,im.height//2)); im.save(out); print(im.size, len(shots), errs[:3]); b.close()
