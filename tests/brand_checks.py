"""The brand mark and the two section colors (GEMINI.md item 26): one drawing in src/brand.svg, the same shapes everywhere it's shown and in
every app icon, in the theme's workout and food colors or the ones picked in Appearance & Unlocks, which also reach Home and the browser
tab's icon and are still there after a reload. Usage: python3 tests/brand_checks.py   (PASS or FAIL lines, then BAD [...])"""
import os as _os, sys, re, json, subprocess, tempfile; _T=_os.path.dirname(_os.path.abspath(__file__)); sys.path.insert(0,_T); _R=_os.path.dirname(_T)
from walk import U,E,person,layout,contrast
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
    ok(len(D)==4 and 'x="11" y="14.6"' not in PAGE and PAGE.count(D[2])==3,"the old dumbbell is gone, and the page has the mark three times: the header, the one the app draws, and the tab's icon")
    for w,h in [(320,640),(390,844),(844,390),(1280,800)]:
        ctx=b.new_context(viewport={'width':w,'height':h},reduced_motion='reduce'); pg=ctx.new_page(); er=[]; pg.on('pageerror',lambda e:er.append(str(e)[:150])); pg.goto(U); pg.wait_for_function("typeof window.__t==='function'"); pg.wait_for_timeout(300); r=pg.evaluate(SEE,'.hart .spotter-mark')
        ok(r and r['d']==D and r['w']==r['h']>=140 and r['l']>=0 and r['r']<=w and r['glow']=='url("#spotter-glow")' and not layout(pg) and not er,f"welcome at {w}x{h}: the mark, {r and r['w']} px, whole, with nothing on top of anything {layout(pg)[:2] or er[:1] or ''}")
        if w==1280:
            for th,work,diet in [('synth-pulse','rgb(192, 132, 252)','rgb(34, 211, 238)'),('kinetic-carbon','rgb(120, 178, 255)','rgb(159, 227, 234)'),('daylight','rgb(139, 63, 224)','rgb(8, 145, 178)')]:
                light=th=='daylight'
                person(pg,th); pg.wait_for_timeout(200); r=pg.evaluate(SEE,'.brand .spotter-mark'); ok(r and r['d']==D and r['w']>=36 and set(r['work'])=={work} and set(r['diet'])=={diet} and r['track']==('rgba(15, 23, 42, 0.12)' if light else 'rgba(255, 255, 255, 0.09)') and r['glow']==('url("#spotter-glow-soft")' if light else 'url("#spotter-glow")'),f"{th}: the header's mark in its workout and food colors, with a {'softer glow and a darker ring' if light else 'glow'} {r and (r['work'][0],r['diet'][0],r['track'],r['glow'])}")
            r=E(pg,"(()=>{ const h=document.createElement('div'); h.id='tiny-test'; h.innerHTML=[16,20,24,60].map(n=>brandMark(n)).join(''); document.body.appendChild(h); const v=[...h.children].map(x=>[x.getBoundingClientRect().width,getComputedStyle(x.querySelector('g')).filter]); return JSON.stringify(v); })()"); v=json.loads(r); i=pg.evaluate(IDS)
            ok([x[1]=='none' for x in v]==[True,True,False,False],f'under 24 px the mark has no glow {v}'); ok(i['marks']>=5 and not i['twice'] and i['filters']==['spotter-glow','spotter-glow-soft'],f'{i["marks"]} copies on one page share one glow, and no id is there twice {i["twice"]} {i["filters"]}')
        ctx.close()
    print('--- Section & Logo Colors, by tapping (390x844)')
    THEMES=['synth-pulse','kinetic-carbon','warm-forge','daylight','ultraviolet','arctic-glass','solar-flare','emerald-volt']; COL=['violet','magenta','pink','coral','orange','amber','cyan','sky','indigo','silver']
    css=open(_os.path.join(_R,'src','looks.css')).read(); C={t:dict(re.findall(r'--c-(\w+):(#\w{6})',css[css.index(k):css.index('}',css.index(k))])) for t,k in (('dark','[data-theme]{--c-'),('daylight','[data-theme=daylight]{--c-'))}; rgbs=lambda h:'rgb(%d, %d, %d)'%tuple(int(h[i:i+2],16) for i in (1,3,5))
    ctx=b.new_context(viewport={'width':390,'height':844},reduced_motion='reduce',has_touch=True); pg=ctx.new_page(); er=[]; pg.on('pageerror',lambda e:er.append(str(e)[:150])); pg.on('console',lambda m:er.append(m.text[:150]) if m.type=='error' else 0); pg.goto(U); pg.wait_for_function("typeof window.__t==='function'"); person(pg)
    NOW="""()=>{ const s=getComputedStyle(document.body), g=q=>{ const e=document.querySelector(q); return e? getComputedStyle(e): null; }, m=[...document.querySelectorAll('.spotter-mark')].map(e=>[getComputedStyle(e.querySelector('.boot-ring-w')).stroke,getComputedStyle(e.querySelector('.boot-s-w')).stroke,getComputedStyle(e.querySelector('.boot-ring-d')).stroke,getComputedStyle(e.querySelector('.boot-s-d')).stroke].join('|')); return {w:s.getPropertyValue('--accent-workout').trim(),d:s.getPropertyValue('--accent-diet').trim(),marks:[...new Set(m)],n:m.length,tab:decodeURIComponent(document.querySelector('#favicon').href)}; }"""
    def worn(w,d,what):
        r=pg.evaluate(NOW); ok(r['w'].lower()==w.lower() and r['d'].lower()==d.lower() and r['n'] and r['marks']==['|'.join([rgbs(w)]*2+[rgbs(d)]*2)] and r['tab'].lower().count(w.lower())==2 and r['tab'].lower().count(d.lower())==2,f"{what}: the page, {r['n']} logos and the tab's icon {(r['w'],r['d'])}")
    def tap(q): pg.locator(q).first.scroll_into_view_if_needed(); pg.locator(q).first.tap(); pg.wait_for_timeout(150)
    tap('nav [data-go=menu]'); tap('[data-act=page][data-v=looks]'); pg.wait_for_selector('.acx'); worn('#C084FC','#22D3EE',"Synth Pulse's own pair")
    sz=pg.evaluate("[...document.querySelectorAll('.acb,.acx .chip')].map(e=>{ const r=e.getBoundingClientRect(); return [r.width,r.height]; })"); ok(len(sz)==22 and min(min(x) for x in sz)>=36 and min(x[1] for x in sz[1:11])>=44 and min(x[0] for x in sz[1:11])>=44,'ten colors a side, each big enough to tap')
    tap('.acb[data-k=work][data-v=orange]'); worn(C['dark']['orange'],'#22D3EE','workout in orange'); tap('.acb[data-k=diet][data-v=pink]'); worn(C['dark']['orange'],C['dark']['pink'],'food in pink')
    ok(E(pg,"JSON.stringify([S.appearance.workoutAccent,S.appearance.dietAccent])")=='["orange","pink"]' and pg.evaluate("[...document.querySelectorAll('.acb[aria-pressed=true]')].map(e=>e.dataset.k+' '+e.dataset.v)")==['work orange','diet pink'],'both picks saved, and shown as picked')
    pg.reload(); pg.wait_for_function("typeof window.__t==='function'"); pg.wait_for_timeout(500); worn(C['dark']['orange'],C['dark']['pink'],'after a reload')
    HOME="()=>{ const c=(q,p)=>{ const e=document.querySelector(q); return e? getComputedStyle(e)[p]: ''; }; return {w:c('.hdt:not(.d) .ic','color'),d:c('.hdt.d .ic','color'),aw:c('.hhero:not(.dhero) .hbtn .ic','color'),ad:c('.dhero .hbtn .ic','color'),go:c('.hhero:not(.dhero) .btn.go','backgroundImage'),food:c('.dhero .btn.dgo','backgroundImage')}; }"
    a=pg.evaluate(HOME); tap('.hdt.d'); pg.wait_for_timeout(300); z=pg.evaluate(HOME); o,k=rgbs(C['dark']['orange']),rgbs(C['dark']['pink']); ok(a['w']==o and a['aw']==o and z['d']==k and z['ad']==k and o in a['go'] and k in z['food'],f'Home: the switch, the icons and the big button of each side {a} {z}')
    E(pg,"(S.appearance.theme='daylight',applyLook(),persist(),openPage('looks'),1)"); pg.wait_for_timeout(300); worn(C['daylight']['orange'],C['daylight']['pink'],'the same picks on Daylight, in their deeper shades')
    tap('.acx [data-k=work][data-v=""]'); tap('.acx [data-k=diet][data-v=""]'); worn('#8B3FE0','#0891B2','Match theme on both: the pair Daylight has'); ok(E(pg,"JSON.stringify([S.appearance.workoutAccent,S.appearance.dietAccent,document.body.hasAttribute('data-work'),document.documentElement.hasAttribute('data-diet')])")=='["","",false,false]','and nothing left behind')
    r=json.loads(E(pg,"""(()=>{ const t=v=>{ const c=JSON.parse(JSON.stringify(S)); if(v===undefined){ delete c.appearance.workoutAccent; delete c.appearance.dietAccent; } else if(v==='gone') delete c.appearance; else c.appearance.workoutAccent=c.appearance.dietAccent=v; const s=sanitize(c).appearance; return s.workoutAccent===''&&s.dietAccent===''&&!!s.theme; }; return JSON.stringify([undefined,'gone','red','#c084fc','',5,null,{},[],'constructor','__proto__'].map(t)); })()""")); ok(all(r),f'an older save, or a color Spotter does not have, opens as Match theme {r}')
    worst=[]; 
    for t,w,d in [(t,'','') for t in THEMES]+[(t,COL[i],COL[-1-i]) for t in ('synth-pulse','daylight') for i in range(10)]:
        E(pg,f"(Object.assign(S.appearance,{{theme:'{t}',workoutAccent:'{w}',dietAccent:'{d}'}}),Object.keys(LOOK_NEEDS).forEach(k=>S.appearance.earned[LOOK_NEEDS[k]]=todayISO()),applyLook(),1)")
        for nm,go in [('home',"(ui.homeTab='workout',go('today'),1)"),('diet',"(ui.homeTab='diet',go('today'),1)"),('looks',"(openPage('looks'),1)")]:
            E(pg,go); pg.wait_for_timeout(120); pg.evaluate("s=>{ if(s==='looks'){ document.querySelector('.acx').closest('section').scrollIntoView({block:'start'}); scrollBy(0,-20); } else scrollTo(0,0); }",nm); pg.wait_for_timeout(60); worst+=[(t,w,d,nm,x) for x in contrast(pg)+layout(pg)]
    ok(not worst,f'every word reads on every pair and every pick, and nothing overlaps {worst[:3]}'); ok(not er,f'no errors {er[:2]}'); ctx.close()
    ctx=b.new_context(viewport={'width':320,'height':640},reduced_motion='reduce'); pg=ctx.new_page(); pg.goto(U); pg.wait_for_function("typeof window.__t==='function'"); person(pg); E(pg,"(openPage('looks'),1)"); pg.wait_for_timeout(300); pg.evaluate("()=>{ document.querySelector('.acx').closest('section').scrollIntoView({block:'start'}); scrollBy(0,-20); }"); r=pg.evaluate("[...document.querySelectorAll('.acw>span')].filter(e=>e.scrollWidth>e.clientWidth+1).length"); ok(not layout(pg) and not r,f'the picker fits a 320 px phone {layout(pg)[:2]}'); ctx.close()
    b.close()
print('--- the app icons'); out=tempfile.mkdtemp(); subprocess.run([sys.executable,_os.path.join(_R,'appkit','render_icons.py'),out],check=True,capture_output=True)
for n,s,solid,safe in [('icon-192.png',192,0,0),('icon-512.png',512,0,0),('maskable-512.png',512,1,1),('apple-touch-icon.png',180,1,0),('favicon-48.png',48,0,0)]:
    im=Image.open(_os.path.join(out,n)).convert('RGBA'); px=im.load(); near=lambda c,t: c[3]>250 and max(abs(c[i]-t[i]) for i in range(3))<40; W=[(x,y) for x in range(s) for y in range(s) if near(px[x,y],(192,132,252))]; C=[(x,y) for x in range(s) for y in range(s) if near(px[x,y],(34,211,238))]
    far=max((((x-s/2+.5)**2+(y-s/2+.5)**2)**.5 for x,y in W+C),default=0)/s; ok(im.size==(s,s) and len(W)>s*s*.015 and len(C)>s*s*.015 and (px[0,0][3]==255)==bool(solid) and (not safe or far<=.4),f'{n}: both halves there{", no see-through corners" if solid else ""}{", inside the circle Android may cut it to" if safe else ""} ({far:.2f})')
print('BAD',bad); sys.exit(bool(bad))
