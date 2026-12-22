import os as _os, pathlib as _pl; _T=_os.path.dirname(_os.path.abspath(__file__)); _R=_os.path.dirname(_T); _U=_pl.Path(_R,'dist','index.html').as_uri(); _O=_os.path.join(_T,'out'); _os.makedirs(_O,exist_ok=True)
import sys; sys.path.insert(0,_T)
from gl import page
from playwright.sync_api import sync_playwright
setup=open(_os.path.join(_T,'setup_line.txt')).read().strip(); setup=setup[setup.index('"')+1:setup.rindex('"')]
def E(pg,c): return pg.evaluate("c=>window.__t(c)",c)
def begin(pg):   # a move not started yet waits behind Start
    b=pg.locator('#ses .pane:not(.peek) [data-act=begin]')
    if b.count(): b.first.click(); pg.wait_for_timeout(150)
W=int(sys.argv[1]); H=int(sys.argv[2]); O=_os.path.join(_O,f'flow_{W}_')
CUR="()=>{ const b=document.querySelector('#ses .xcar .xt.on .xl'); return b? b.innerText: ''; }"
with sync_playwright() as p:
    b,ctx,pg,errs=page(p,w=W,h=H,dpr=2); pg.goto(_U); pg.wait_for_timeout(600); E(pg,setup); pg.wait_for_timeout(300)
    E(pg,"(()=>{ const t=todayISO(), dt=dowOf(t); S.prof.dow=[0,2,3,4,5].map(i=>(dt+i)%7).sort(); S.prof.days=5; S.since=addD(t,-20); persist(); ui.date=t; go('today'); return 0 })()"); pg.wait_for_timeout(400)
    pg.click('[data-act=start]'); pg.wait_for_timeout(3400)
    pg.screenshot(path=O+'a_warm.png'); print('on:', pg.evaluate(CUR), '| sec:', pg.inner_text('#ssec').replace('\n',' '))
    begin(pg); pg.wait_for_timeout(1200); pg.screenshot(path=O+'b_lead.png')
    E(pg,"(()=>{ T.end=Date.now()+300; return 0})()"); pg.wait_for_timeout(500); E(pg,"(()=>{ T.end=Date.now()+T.total*400; return 0})()"); pg.wait_for_timeout(600); pg.screenshot(path=O+'c_work.png')
    print('work pill:', pg.inner_text('#ses .tpill').replace('\n',' '))
    # to the first lift
    for i in range(12):
        cur=E(pg,"(()=>{ const its=itemsFor(ui.date), p=S.progress[ui.date]||{d:{}}; const c=curItem(its,p); return c? exOf(c).warm? 'warm': 'lift': 'fin'; })()")
        if cur!='warm': break
        E(pg,"(()=>{ T=null; const its=itemsFor(ui.date), p=prog(ui.date), c=curItem(its,p); p.d[c.id]=c.sets; persist(); stopRest(true); ui.edit=null; ui.active=null; renderSes(); return 0})()"); pg.wait_for_timeout(150)
    pg.wait_for_timeout(700); pg.screenshot(path=O+'d_lift.png'); print('lift:', pg.evaluate(CUR), '| sec:', pg.inner_text('#ssec').replace('\n',' '))
    begin(pg); pg.click('#ses .pane:not(.peek) [data-act=set]'); pg.wait_for_timeout(900); pg.screenshot(path=O+'e_rest.png'); print('rest pill:', pg.inner_text('#ses .tpill').replace('\n',' '), '| panel:', bool(pg.query_selector('#ses .sx3.m-log .sdone')))
    chips=pg.query_selector_all('#ses .sxl-p [data-act=rpick]'); print('rep chips:', len(chips)); chips[1].click(); pg.wait_for_timeout(500); pg.screenshot(path=O+'f_picked.png')
    E(pg,"(()=>{ R.end=Date.now()+5000; onTick(); return 0})()"); pg.wait_for_timeout(2300); pg.screenshot(path=O+'g_fin.png'); print('fin class:', pg.evaluate("()=>document.querySelector('#ses .sx3').className"))
    pg.wait_for_timeout(2900); pg.screenshot(path=O+'h_go.png'); print('go pill:', pg.inner_text('#ses .tpill').replace('\n',' '))
    pg.wait_for_timeout(1400); pg.screenshot(path=O+'i_next.png'); print('after:', pg.evaluate("()=>document.querySelector('#ses .sx3').className"), '| R', E(pg,"String(!!R)"), '| stats', pg.inner_text('#ses .sxs').replace('\n',' '))
    # last set of the move: a count-up between moves, and half a minute on the next move comes up (Batch 1)
    E(pg,"(()=>{ const its=itemsFor(ui.date), p=prog(ui.date), c=curItem(its,p); p.d[c.id]=c.sets-1; persist(); renderSes(); return 0})()"); pg.wait_for_timeout(300)
    was=pg.evaluate(CUR); begin(pg); pg.click('#ses .pane:not(.peek) [data-act=set]'); pg.wait_for_timeout(900); pg.screenshot(path=O+'j_lastrest.png')
    print('between moves pill:', pg.inner_text('#ses .pane:not(.peek) .tpill').replace('\n',' '))
    E(pg,"(()=>{ if(R&&R.up) R.st=Date.now()-31000; onTick(); return 0})()"); pg.wait_for_timeout(250); pg.screenshot(path=O+'k_slide.png'); pg.wait_for_timeout(700)
    print('last of', was, '-> title now', pg.evaluate(CUR), '| sec', pg.inner_text('#ssec').replace('\n',' ')); pg.screenshot(path=O+'l_nextmove.png')
    pg.wait_for_timeout(4800)
    # the sets done so far
    E(pg,"(()=>{ const its=itemsFor(ui.date), p=prog(ui.date); const c=curItem(its,p); p.d[c.id]=1; setLog(ui.date,c,0,{r:c.reps,w:+c.wt||0}); persist(); render(); return 0})()"); pg.wait_for_timeout(300)
    pg.click('#ses .sxt-s'); pg.wait_for_timeout(700); pg.screenshot(path=O+'m_log.png'); print('log rows:', len(pg.query_selector_all('#ses .slg')))
    pg.click('#ses .slg'); pg.wait_for_timeout(500); pg.screenshot(path=O+'n_edit.png'); print('editor:', bool(pg.query_selector('#ses .sxl-p .qedit')))
    pg.click('#ses [data-act=qok]'); pg.wait_for_timeout(300); pg.click('#ses .sdh [data-act=logv]'); pg.wait_for_timeout(600)
    # a swipe in progress: the names follow
    box=pg.query_selector('#ses .pane').bounding_box(); x0=box['x']+box['width']*.8; y0=box['y']+box['height']*.45
    pg.mouse.move(x0,y0); pg.mouse.down(); 
    for k in range(8): pg.mouse.move(x0-k*20,y0); pg.wait_for_timeout(16)
    pg.wait_for_timeout(100); pg.screenshot(path=O+'o_drag.png'); pg.mouse.move(x0-220,y0); pg.mouse.up(); pg.wait_for_timeout(900); pg.screenshot(path=O+'p_swiped.png'); print('swiped to', pg.evaluate(CUR))
    # a timed move done one side then the other
    E(pg,"""(()=>{ const d=ui.date; const k=Object.keys(EX).find(k=>EX[k].type==='time'&&EX[k].uni&&EX[k].ph==='cool'); (S.extra[d]=S.extra[d]||[]).push({id:'tuni1',ex:k,sets:2,sec:30,reps:0,wt:'bw'}); persist(); stopRest(true); ui.active='tuni1'; render(); return 0; })()""")
    pg.wait_for_timeout(800); pg.screenshot(path=O+'q_timedidle.png')
    E(pg,"(()=>{ startWork('tuni1'); T.end=Date.now()+(T.half+.2)*1000; return 0; })()"); pg.wait_for_timeout(1300); pg.screenshot(path=O+'r_switch.png'); print('switch pill:', pg.inner_text('#ses .tpill').replace('\n',' '))
    pg.click('#ses [data-act=tpause]'); pg.wait_for_timeout(500); pg.screenshot(path=O+'s_paused.png'); print('paused buttons:', [x.inner_text() for x in pg.query_selector_all('#ses .s-ctl button')])
    print('errs',errs[:3]); b.close()
