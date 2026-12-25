"""The brand mark (GEMINI.md item 26): one drawing in src/brand.svg, the same shapes in the header, on the welcome screen and in every app
icon, in the workout and food colors of the theme. Usage: python3 tests/brand_checks.py   (PASS or FAIL lines, then BAD [...])"""
import os as _os, sys, re, json, subprocess, tempfile; _T=_os.path.dirname(_os.path.abspath(__file__)); sys.path.insert(0,_T); _R=_os.path.dirname(_T)
from walk import U,E,person,layout
from playwright.sync_api import sync_playwright
from PIL import Image
bad=[]
def ok(c,m):
    print(('PASS ' if c else 'FAIL ')+m,flush=True)
    if not c: bad.append(m[:90])
SVG=open(_os.path.join(_R,'src','brand.svg')).read(); D=re.findall(r' d="([^"]+)"',SVG); PAGE=open(_os.path.join(_R,'dist','index.html')).read()
SEE="""s=>{ const e=document.querySelector(s); if(!e) return null; const r=e.getBoundingClientRect(), c=q=>getComputedStyle(e.querySelector(q)).stroke; return {d:[...e.querySelectorAll('path')].map(p=>p.getAttribute('d')),w:Math.round(r.width),h:Math.round(r.height),l:r.left,r:r.right,work:[c('.boot-ring-w'),c('.boot-s-w')],diet:[c('.boot-ring-d'),c('.boot-s-d')],track:c('circle'),glow:getComputedStyle(e.querySelector('g')).filter}; }"""
# every id on the page once, however many copies of the mark there are
IDS="()=>{ const n={}; for(const e of document.querySelectorAll('[id]')) n[e.id]=(n[e.id]||0)+1; return {twice:Object.keys(n).filter(k=>n[k]>1),filters:[...document.querySelectorAll('filter')].map(f=>f.id),marks:document.querySelectorAll('.spotter-mark').length}; }"
with sync_playwright() as p:
    b=p.chromium.launch(args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    ok(len(D)==4 and 'x="11" y="14.6"' not in PAGE and PAGE.count(D[2])==2,'the old dumbbell is gone, and the page has the mark twice: the header, and the one the app draws')
    for w,h in [(320,640),(390,844),(844,390),(1280,800)]:
        ctx=b.new_context(viewport={'width':w,'height':h},reduced_motion='reduce'); pg=ctx.new_page(); er=[]; pg.on('pageerror',lambda e:er.append(str(e)[:150])); pg.goto(U); pg.wait_for_function("typeof window.__t==='function'"); pg.wait_for_timeout(300); r=pg.evaluate(SEE,'.hart .spotter-mark')
        ok(r and r['d']==D and r['w']==r['h']>=140 and r['l']>=0 and r['r']<=w and r['glow']=='url("#spotter-glow")' and not layout(pg) and not er,f"welcome at {w}x{h}: the mark, {r and r['w']} px, whole, with nothing on top of anything {layout(pg)[:2] or er[:1] or ''}")
        if w==1280:
            for th,work,diet in [('synth-pulse','rgb(192, 132, 252)','rgb(34, 211, 238)'),('kinetic-carbon','rgb(192, 132, 252)','rgb(34, 211, 238)'),('daylight','rgb(139, 63, 224)','rgb(8, 145, 178)')]:
                light=th=='daylight'
                person(pg,th); pg.wait_for_timeout(200); r=pg.evaluate(SEE,'.brand .spotter-mark'); ok(r and r['d']==D and r['w']>=36 and set(r['work'])=={work} and set(r['diet'])=={diet} and r['track']==('rgba(15, 23, 42, 0.12)' if light else 'rgba(255, 255, 255, 0.09)') and r['glow']==('url("#spotter-glow-soft")' if light else 'url("#spotter-glow")'),f"{th}: the header's mark in its workout and food colors, with a {'softer glow and a darker ring' if light else 'glow'} {r and (r['work'][0],r['diet'][0],r['track'],r['glow'])}")
            pg.evaluate("document.body.style.setProperty('--accent-workout','rgb(1, 2, 3)')"); ok(set(pg.evaluate(SEE,'.brand .spotter-mark')['work'])=={'rgb(1, 2, 3)'},'change the workout color and its half of the mark follows')
            r=E(pg,"(()=>{ const h=document.createElement('div'); h.id='tiny-test'; h.innerHTML=[16,20,24,60].map(n=>brandMark(n)).join(''); document.body.appendChild(h); const v=[...h.children].map(x=>[x.getBoundingClientRect().width,getComputedStyle(x.querySelector('g')).filter]); return JSON.stringify(v); })()"); v=json.loads(r); i=pg.evaluate(IDS)
            ok([x[1]=='none' for x in v]==[True,True,False,False],f'under 24 px the mark has no glow {v}'); ok(i['marks']>=5 and not i['twice'] and i['filters']==['spotter-glow','spotter-glow-soft'],f'{i["marks"]} copies on one page share one glow, and no id is there twice {i["twice"]} {i["filters"]}')
        ctx.close()
    b.close()
print('--- the app icons'); out=tempfile.mkdtemp(); subprocess.run([sys.executable,_os.path.join(_R,'appkit','render_icons.py'),out],check=True,capture_output=True)
for n,s,solid,safe in [('icon-192.png',192,0,0),('icon-512.png',512,0,0),('maskable-512.png',512,1,1),('apple-touch-icon.png',180,1,0),('favicon-48.png',48,0,0)]:
    im=Image.open(_os.path.join(out,n)).convert('RGBA'); px=im.load(); near=lambda c,t: c[3]>250 and max(abs(c[i]-t[i]) for i in range(3))<40; W=[(x,y) for x in range(s) for y in range(s) if near(px[x,y],(192,132,252))]; C=[(x,y) for x in range(s) for y in range(s) if near(px[x,y],(34,211,238))]
    far=max((((x-s/2+.5)**2+(y-s/2+.5)**2)**.5 for x,y in W+C),default=0)/s; ok(im.size==(s,s) and len(W)>s*s*.015 and len(C)>s*s*.015 and (px[0,0][3]==255)==bool(solid) and (not safe or far<=.4),f'{n}: both halves there{", no see-through corners" if solid else ""}{", inside the circle Android may cut it to" if safe else ""} ({far:.2f})')
print('BAD',bad); sys.exit(bool(bad))
