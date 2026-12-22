import os as _os, pathlib as _pl; _T=_os.path.dirname(_os.path.abspath(__file__)); _R=_os.path.dirname(_T); _U=_pl.Path(_R,'dist','index.html').as_uri(); _O=_os.path.join(_T,'out'); _os.makedirs(_O,exist_ok=True)
# every move from the newer library on the workout card: its own 3D figure shows (never the muscle card that stands in for a missing clip), the name fits, nothing errors. Usage: W H
import sys, json; sys.path.insert(0,_T)
from gl import page
from playwright.sync_api import sync_playwright
from PIL import Image
setup=open(_os.path.join(_T,'setup_line.txt')).read().strip(); setup=setup[setup.index('"')+1:setup.rindex('"')]
def E(pg,c): return pg.evaluate("c=>window.__t(c)",c)
W=int(sys.argv[1]); H=int(sys.argv[2])
with sync_playwright() as p:
    b,ctx,pg,errs=page(p,w=W,h=H,dpr=2); pg.goto(_U); pg.wait_for_timeout(600); E(pg,setup); pg.wait_for_timeout(300)
    E(pg,"(()=>{ for(let k=0;k<7;k++){ const x=addD(todayISO(),k); if(planOf(x).L){ ui.date=x; break; } } const g=gearOf(ui.date); Object.assign(g.has,{bands:1,chair:1,step:1}); persist(); go('today'); return 0; })()"); pg.wait_for_timeout(400)
    pg.click('[data-act=start]'); pg.wait_for_timeout(2500)
    ids=json.loads(E(pg,"JSON.stringify(Object.keys(EX_NEXT))")); shots=[]; bad=[]
    for i,k in enumerate(ids):
        r=E(pg,f"""(()=>{{ const e=EX['{k}'], ph= e.ph==='warm'? 'warm': e.ph==='cool'? 'cool': e.ph==='cardio'? 'cardio': 'main';
          const c=itemsFor(ui.date).filter(x=>phaseOf(x)===ph)[0]; if(!c) return 'no '+ph+' slot';
          (S.subs[ui.date]=S.subs[ui.date]||{{}})[c.id]='{k}'; ui.active=c.id; ui.pane='watch'; render(); return 'ok'; }})()""")
        pg.wait_for_timeout(350)
        chk=pg.evaluate("""(()=>{ const f=[...document.querySelectorAll('#ses [data-anim]')].find(e=>e.offsetParent), card=!!f&&!document.querySelector('#ses .rc-move'), t=[...document.querySelectorAll('#ses .xt h2, #ses .xt b, #ses .ttl')].find(e=>e.offsetParent);
          return {fig:card, cut: t? t.scrollWidth>t.clientWidth+1: false}; })()""")
        if r!='ok' or not chk['fig'] or chk['cut']: bad.append(f"{k}: {r} figure={chk['fig']} cut={chk['cut']}")
        if i%6==0: f=_os.path.join(_O,f'nx_{k}.png'); pg.screenshot(path=f); shots.append(f)
    # the guide sheet for one of each kind
    for k in ['pil_hundred','yog_warrior_2','ply_squat_jump','rot_thread_the_needle']:
        E(pg,f"(()=>{{ openGuide('{k}'); return 0; }})()"); pg.wait_for_timeout(400)
        if not pg.evaluate("!!document.querySelector('#sheet [data-anim]')&&!document.querySelector('#sheet .rc-move')"): bad.append('guide '+k)
        pg.screenshot(path=_os.path.join(_O,f'nx_guide_{k}.png')); E(pg,"closeSheet()"); pg.wait_for_timeout(200)
    print(f'{W}x{H}: {len(ids)} moves, problems: {bad or "none"} | errs {errs[:3]}')
    ims=[Image.open(f).crop((0,0,W*2,int(H*2))) for f in shots]; w,h=ims[0].size; cols=5; rows=(len(ims)+cols-1)//cols
    S2=Image.new('RGB',(cols*(w+10),rows*(h+10)),'white')
    for i,im in enumerate(ims): S2.paste(im,((i%cols)*(w+10),(i//cols)*(h+10)))
    S2=S2.resize((S2.width*25//100,S2.height*25//100)); S2.save(_os.path.join(_O,f'nx_cards_{W}.png')); b.close()
