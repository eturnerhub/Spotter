import os as _os, pathlib as _pl; _T=_os.path.dirname(_os.path.abspath(__file__)); _R=_os.path.dirname(_T); _U=_pl.Path(_R,'dist','index.html').as_uri(); _O=_os.path.join(_T,'out'); _os.makedirs(_O,exist_ok=True)
# render 3D figures with the CDN script routed to the local copy of three.js
import sys
from playwright.sync_api import sync_playwright
THREE=open(_os.path.join(_R,'vendor','three.min.js')).read()
def page(p, w=1100, h=900, dark=False, dpr=1.5):
    b=p.chromium.launch(**({'executable_path':'/usr/bin/google-chrome'} if _os.path.exists('/usr/bin/google-chrome') else {}),args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    ctx=b.new_context(viewport={'width':w,'height':h},device_scale_factor=dpr,color_scheme='dark' if dark else 'light')
    ctx.route('https://cdn.jsdelivr.net/npm/three@0.149.0/build/three.min.js', lambda r: r.fulfill(status=200, content_type='application/javascript', body=THREE))
    pg=ctx.new_page(); errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)+' @ '+(e.stack or '')[:400])); pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
    return b,ctx,pg,errs
if __name__=='__main__':
    ids=sys.argv[1].split(','); us=[float(x) for x in sys.argv[2].split(',')]; out=sys.argv[3]; W=int(sys.argv[4]) if len(sys.argv)>4 else 330
    with sync_playwright() as p:
        b,ctx,pg,errs=page(p, w=(W+8)*len(us)+20, h=300*len(ids)+40)
        pg.goto(_U); pg.wait_for_timeout(500)
        ok=pg.evaluate("typeof GL!=='undefined'&&GL.ok")
        pg.evaluate("""([ids,us,W])=>{ let h=''; for(const id of ids){ h+='<div style="white-space:nowrap">'; for(const u of us) h+=`<div class="fbox" style="width:${W}px;margin:4px;display:inline-block;vertical-align:top">${figSVG(id,u,'','both')}</div>`; h+='</div>'; } document.body.innerHTML=h; document.body.style.margin='0'; }""",[ids,us,W])
        pg.wait_for_timeout(600); pg.evaluate("paintStills(true)"); pg.wait_for_timeout(300)
        pg.screenshot(path=out,full_page=True); print('GL', ok, errs[:3] or 'ok'); b.close()
