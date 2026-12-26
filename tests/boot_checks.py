"""Opening the app (GEMINI.md item 27): the opening screen in the saved look from the first frame, the light really drawing, in the
installed app and behind an Android phone's own launch screen too, gone by itself, never in the way of a tap; no 3D until a figure is
wanted; nothing saved before the data is checked; and the installed app: from this device, offline, and through an update.
All at 390x844. Usage: python3 tests/boot_checks.py [look open phone lazy flat save broken app update]"""
import os as _os, sys, json, re, shutil, tempfile, subprocess, threading, functools, http.server, io, time; _T=_os.path.dirname(_os.path.abspath(__file__)); sys.path.insert(0,_T); _R=_os.path.dirname(_T)
from walk import U,LINE,SIM
from playwright.sync_api import sync_playwright
from PIL import Image
bad=[]; WHAT=[a for a in sys.argv[1:] if not a.startswith('-')] or ['look','open','phone','lazy','flat','save','broken','app','update']; KEY='ethan-workout-v1'
def ok(c,m):
    print(('PASS ' if c else 'FAIL ')+m,flush=True)
    if not c: bad.append(m[:90])
ARGS=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']; VIEW=dict(viewport={'width':390,'height':844})
E=lambda pg,c: pg.evaluate("c=>window.__t(c)",c)
# watches the page open from the inside: how it looks on the first frame, how far the light has drawn in every frame there really was, when it's
# ready, when the opening screen lets go and leaves, every WebGL canvas made, every save
WATCH="""(()=>{ const W=window.__w={gl:[],saves:[],long:0,seen:[],light:[]}, now=()=>performance.now(); let L=null;
 const gc=HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext=function(k,...a){ if(/webgl/.test(k)) W.gl.push(now()); return gc.call(this,k,...a); };
 const si=Storage.prototype.setItem; Storage.prototype.setItem=function(k,v){ if(k.startsWith('ethan-workout')) W.saves.push([now(),k,!!(window.BOOT&&BOOT.up)]); return si.call(this,k,v); };
 const look=()=>{ const h=document.documentElement, o={}; for(const k of ['theme','heat','ambient','pattern','finish','work','diet']) o[k]=h.dataset[k]||''; return o; };
 const f=()=>{ const b=document.getElementById('boot'); if(b&&!W.first){ const s=getComputedStyle(b), P=[...b.querySelectorAll('.boot-path')], c=document.elementFromPoint(195,120); W.first={t:now(),look:look(),bg:s.backgroundColor,bar:document.querySelector('meta[name=theme-color]').content,covers:b.contains(c),w:getComputedStyle(P[0]).stroke,d:getComputedStyle(P[1]).stroke,
      P:P.map(p=>{ const q=getComputedStyle(p); return {len:p.getTotalLength(),dash:parseFloat(q.strokeDasharray)||0,off:parseFloat(q.strokeDashoffset)||0}; }),word:!!b.querySelector('.word path')}; }
   if(b&&!b.classList.contains('out')){ const P=[...b.querySelectorAll('.boot-path')]; L=L||P.map(p=>p.getTotalLength()+4); const d=P.map((p,i)=>1-(parseFloat(getComputedStyle(p).strokeDashoffset)||0)/L[i]), a=P[0].getAnimations()[0]; W.light.push([now(),Math.min(...d),Math.max(...d),+getComputedStyle(b.querySelector('.boot-off')).opacity]);
     if(a&&!W.anim) W.anim=P.map(p=>{ const t=p.getAnimations()[0].effect.getTiming(); return [t.duration,t.easing]; }); }
   // the opening screen itself, frame after frame: where the mark and the word are, their colors, and the light behind them. One entry, if nothing ever moves
   if(b&&!b.classList.contains('out')){ const g=q=>{ const e=b.querySelector(q), r=e.getBoundingClientRect(), s=getComputedStyle(e); return [r.x,r.y,r.width,r.height,s.filter]; }, s=getComputedStyle(b), l=getComputedStyle(b,'::before'), k=JSON.stringify([g('.spotter-mark'),g('.spotter-mark g'),g('.word'),getComputedStyle(b.querySelector('.word')).color,getComputedStyle(b.querySelector('circle')).stroke,s.backgroundColor,l.backgroundImage,l.opacity,l.backgroundSize]); if(!W.seen.includes(k)) W.seen.push(k); }
   if(window.BOOT&&BOOT.up&&!W.up) W.up=now(); if(b&&b.classList.contains('out')&&!W.out){ W.out=now(); W.shut=getComputedStyle(b).pointerEvents; const q=document.querySelector('#main button:not([hidden])'), r=q&&q.getBoundingClientRect(), h=r&&document.elementFromPoint(r.left+r.width/2,r.top+r.height/2); W.tappable=!!h&&!b.contains(h); }
   if(W.first&&!b){ W.gone=now(); W.last=look(); W.body=['theme','heat','ambient','pattern','finish','work','diet'].map(k=>document.body.dataset[k]||'').join(); return; } requestAnimationFrame(f); }; requestAnimationFrame(f); })()"""
def page(b,save=None,init='',**k):
    ctx=b.new_context(**VIEW,**k); pg=ctx.new_page(); er=[]; pg.on('pageerror',lambda e:er.append(str(e)[:200])); pg.on('console',lambda m:er.append(m.text[:200]) if m.type=='error' else 0)
    if save is not None: pg.add_init_script("if(!localStorage['%s']&&location.protocol!=='about:') localStorage.setItem('%s',%s);"%(KEY,KEY,json.dumps(save if isinstance(save,str) else json.dumps(save,separators=(',',':')))))
    pg.add_init_script(WATCH+';'+init); return ctx,pg,er
def opened(pg): pg.wait_for_function("window.__w&&__w.gone",timeout=20000); return pg.evaluate("(__w.painted=(performance.getEntriesByType('paint')[0]||{}).startTime,__w)")
def light(r):
    """the light, from the frames that were really shown: when it started, how many of them it moved in, and whether it ended whole with the grey lines gone"""
    F=r['light']; at=next((t for t,lo,hi,_ in F if hi>.01),0); return {'at':at,'frames':len([1 for t,lo,hi,_ in F if .01<lo and hi<.985]),'dark':[round(hi,2) for t,lo,hi,o in F if t<at and (hi>.001 or o<1)],'whole':F[-1][1]>.999 and F[-1][3]<.1,'first':F[0]}
SITE=[]
def site():
    """the installed app, served. What's true of the one-file page isn't always true of this: it's small and here at once, so everything happens earlier"""
    if not SITE: D=tempfile.mkdtemp(); build(D); SITE.append(serve(D)[2])
    return SITE[0]
def install(b,s,init='',**k):
    ctx,pg,er=page(b,s,init=init,**k); pg.goto(site()); opened(pg); pg.wait_for_function('navigator.serviceWorker.controller'); pg.wait_for_timeout(400); pg.close(); pg=ctx.new_page(); pg.on('pageerror',lambda e:er.append(str(e)[:200])); pg.add_init_script(WATCH+';'+init); er.clear(); return ctx,pg,er
CSS=open(_os.path.join(_R,'src','looks.css')).read(); canvas=lambda th: re.search(r'\[data-theme=%s\]\{[^}]*?--canvas:(#\w{6})'%th,CSS)[1]; rgbs=lambda h:'rgb(%d, %d, %d)'%tuple(int(h[i:i+2],16) for i in (1,3,5))
MILE={k:'2026-01-05' for k in ('w10','w25','block1','pr10','weeks6','sets500','cardio300','stretch25','w50','weeks12','lb100k','sets1000','pr25','w100')}
def saved(b,look=None,n=24,rest=False):
    """someone who trains every day (or, rest, not today), with n days behind them, as the app itself saved it"""
    ctx,pg,er=page(b); pg.goto(U); pg.wait_for_function("typeof window.__t==='function'"); E(pg,LINE); E(pg,"(S.prof.dietMode='full',S.prof.dow=%s,S.prof.days=S.prof.dow.length,persist(),%s(%d,{part:9}),1)"%("[0,1,2,3,4,5,6].filter(i=>i!==dowOf(todayISO()))" if rest else "[0,1,2,3,4,5,6]",SIM,n))
    if look: E(pg,"(Object.assign(S.appearance,%s),persist(),1)"%json.dumps(look))
    s=pg.evaluate("localStorage['%s']"%KEY); ctx.close(); return s

def look(b):
    print('--- the first frame is already in your look')
    base=json.loads(saved(b,n=3)); B={'heatPalette':'classic-ember','ambient':'lush','pattern':'smooth','finish':'satin','workoutAccent':'','dietAccent':'','earned':MILE}
    for nm,ap,th,w,d in [('a new person, Synth Pulse',None,'synth-pulse','#C084FC','#22D3EE'),('Synth Pulse',dict(B,theme='synth-pulse'),'synth-pulse','#C084FC','#22D3EE'),('Daylight',dict(B,theme='daylight'),'daylight','#8B3FE0','#0891B2'),
        ('Arctic Glass, a low glow, a grid and a gold edge',dict(B,theme='arctic-glass',ambient='subtle',pattern='tactical-grid',finish='brushed-gold',heatPalette='plasma-violet'),'arctic-glass','#7FDDF2','#A8E8D4'),
        ('Daylight in orange and pink',dict(B,theme='daylight',workoutAccent='orange',dietAccent='pink'),'daylight','#A84A06','#C01F6B'),('Solar Flare, saved but not earned',dict(B,theme='solar-flare',earned={}),'synth-pulse','#C084FC','#22D3EE'),('a theme there is no more',dict(B,theme='gone-fishing'),'synth-pulse','#C084FC','#22D3EE')]:
        ctx,pg,er=page(b,None if ap is None else dict(base,appearance=ap)); pg.goto(U); r=opened(pg); f=r['first']; can=canvas(th)
        ok(f['covers'] and f['look']['theme']==th and f['bg']==rgbs(can) and f['bar'].upper()==can.upper() and f['w']==rgbs(w) and f['d']==rgbs(d) and f['word'],f"{nm}: {f['look']['theme']} from the first frame, the phone's bar too {(f['bg'],f['w'],f['d'])}")
        ok(f['look']==r['last'] and r['body']==','.join(r['last'].values()) and len(r['seen'])==1 and not er,f"   and nothing about it changes when the app takes over {[(k,v,r['last'][k]) for k,v in f['look'].items() if v!=r['last'][k]]} {er[:1]}"); ctx.close()

def open_(b):
    print('--- the light draws, then lets go'); S={t:saved(b,{'theme':t}) for t in ('synth-pulse','daylight')}
    for where in ('installed','one page'):
        for t,s in S.items():
            ctx,pg,er=install(b,s) if where=='installed' else page(b,s); pg.goto(site() if where=='installed' else U); r=opened(pg); f=r['first']; P=f['P']; l=light(r); nm=f'{where}, {t}'
            ok(len(P)==4 and all(abs(p['dash']-p['len'])<.1 and abs(p['off']-p['len']-4)<.1 for p in P) and r.get('anim')==[[580,'cubic-bezier(0.22, 1, 0.36, 1)']]*4,f"{nm}: four strokes, each hidden by exactly its own length, 580 ms {r.get('anim',['no light'])[:1]}")
            ok(l['frames']>=6 and 0<l['at']-f['t']<220 and l['first'][2]<.002 and l['first'][3]==1 and l['whole'],f"it really draws: from the grey mark, starting {l['at']-f['t']:.0f} ms after the first frame, moving in {l['frames']} frames, whole at the end")
            ok(r['out']-l['at']>=540 and r['out']-max(r['up'],l['at']+580)<260,f"it leaves once both are done: Home ready {r['up']-f['t']:.0f} ms after the first frame, leaving at {r['out']-f['t']:.0f}"); ok(r['shut']=='none' and r['tappable'] and r['gone']-r['out']<700,f"while it fades a tap already lands on Home, and it's off the page {r['gone']-r['out']:.0f} ms later")
            pg.click('.hhero [data-act=start]',timeout=3000); pg.wait_for_selector('#ses:not([hidden])'); ok(not er,f'the first tap starts the workout, no errors {er[:2]}'); ctx.close()
    ctx,pg,er=install(b,S['synth-pulse'],reduced_motion='reduce'); pg.goto(site()); r=opened(pg); f=r['first']; ok(not r.get('anim') and all(p['off']==0 for p in f['P']) and f['covers'],'reduced motion: the mark is just there, whole'); ok(r['out']-r['up']<150 and not er,f"and it leaves as soon as Home is ready ({r['out']-r['up']:.0f} ms) {er[:1]}"); ctx.close()
    # a tab opened in the background gets no frames: it still opens
    ctx,pg,er=page(b,S['synth-pulse'],init="Object.defineProperty(document,'hidden',{get:()=>true}); window.requestAnimationFrame=()=>0;"); pg.goto(U); pg.wait_for_function("window.BOOT&&BOOT.up&&!document.getElementById('boot')",timeout=15000,polling=100); ok(not er,f'opened in a hidden tab, with no frames at all, it still gets there {er[:1]}'); ctx.close()

# an installed app's window on an Android phone (its browser says it isn't a tab)
ANDROID='Mozilla/5.0 (Linux; Android 15; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Mobile Safari/537.36'
OWN="{ const mm=window.matchMedia.bind(window); window.matchMedia=q=>q==='(display-mode: browser)'? {matches:false,media:q,addEventListener(){}}: mm(q); }"
def phone(b):
    print("--- behind an Android phone's own launch screen"); s=saved(b); k=dict(user_agent=ANDROID,is_mobile=True,has_touch=True)
    ctx,pg,er=install(b,s,init=OWN,**k); pg.goto(site()+'?icon'); r=opened(pg); l=light(r)
    # Chrome lets go of that screen when the first frame is on the display, and fades it over 300 ms
    ok(l['at']-r['painted']>=340 and l['at']-r['painted']<700 and not l['dark'] and l['frames']>=6 and l['whole'],f"the light waits for it to go: nothing drawn until {l['at']-r['painted']:.0f} ms after the first frame was shown, then it moves in {l['frames']} frames {l['dark'][:2]}")
    ok(r['out']-max(r['up'],l['at']+580)<260 and r['tappable'] and not er,f"and then it leaves like anywhere else ({r['out']-l['at']:.0f} ms after the light started) {er[:1]}")
    pg.reload(); r=opened(pg); l=light(r); ok(0<l['at']-r['first']['t']<220 and l['frames']>=6,f"after a reload (an update) there is no such screen, and no wait: {l['at']-r['first']['t']:.0f} ms"); ctx.close()
    ctx,pg,er=install(b,s,**k); pg.goto(site()); r=opened(pg); l=light(r); ok(0<l['at']-r['first']['t']<220,f"nor in a browser tab on the same phone: {l['at']-r['first']['t']:.0f} ms"); ctx.close()
    ctx,pg,er=install(b,s,init=OWN,reduced_motion='reduce',**k); pg.goto(site()+'?icon'); r=opened(pg); ok(not r.get('anim') and r['out']-r['up']<150,f"with reduced motion it doesn't wait either ({r['out']-r['up']:.0f} ms after Home was ready)"); ctx.close()
    # its window isn't an app's yet when the page starts, only by the first frame
    ctx,pg,er=install(b,s,init="{ const mm=window.matchMedia.bind(window); let on=false; requestAnimationFrame(()=>{ on=true; }); window.matchMedia=q=>q==='(display-mode: browser)'? {matches:!on,media:q,addEventListener(){}}: mm(q); }",**k); pg.goto(site()+'?icon'); r=opened(pg); l=light(r); ok(l['at']-r['painted']>=340 and l['frames']>=6,f"told late that it's an installed app, it still waits: {l['at']-r['painted']:.0f} ms"); ctx.close()
    ctx,pg,er=page(b,s,init=OWN+"Object.defineProperty(document,'hidden',{get:()=>true}); window.requestAnimationFrame=()=>0;",**k); pg.goto(U); pg.wait_for_function("window.BOOT&&BOOT.up&&!document.getElementById('boot')",timeout=15000,polling=100); ok(not er,f'and with nobody looking it still opens {er[:1]}'); ctx.close()
    # the still picture on that screen is our own first frame: the same mark, unlit, at the same size (the phone draws it 275 dp wide)
    im=Image.open(_os.path.join(_R,'appkit','icons','launch-768.png')).convert('RGB'); bg=im.getpixel((0,0)); on=im.point(lambda v:v).load(); xs=[x for x in range(768) for y in range(0,768,3) if on[x,y]!=bg]; w=(max(xs)-min(xs)+1)*275/768
    ctx,pg,er=page(b,s,init="let B; Object.defineProperty(window,'BOOT',{get:()=>B,set:v=>{ B=v; B.run=()=>{}; }}); HTMLElement.prototype.animate=SVGElement.prototype.animate=()=>{};",device_scale_factor=3); pg.goto(U); q=pg.evaluate("()=>{ const o=document.querySelector('#boot circle.boot-off'), r=o.getBoundingClientRect(), m=document.querySelector('#boot svg').getBoundingClientRect(); return [r.width+3.8*m.width/100,r.y+r.height/2,document.querySelectorAll('#boot .boot-off').length]; }"); ok(abs(q[0]-w)<1.5 and abs(q[1]-422)<6 and q[2]==3 and '#%02x%02x%02x'%bg==canvas('synth-pulse').lower(),f"its still picture is our first frame, unlit: {w:.0f} wide there, {q[0]:.0f} here, and in the middle ({q[1]:.0f} of 844)"); ctx.close()

PAINTED="q=>{ const c=document.querySelector(q); if(!c||c.width<60) return false; const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data; let n=0; for(let i=3;i<d.length;i+=40) if(d[i]>200) n++; return n>300; }"
def lazy(b):
    print('--- 3D waits until a figure is wanted'); s=saved(b)
    def cold():
        ctx,pg,er=page(b,s); pg.goto(U); opened(pg); a=pg.evaluate("[typeof THREE,__w.gl.length]"); pg.wait_for_timeout(700); c=pg.evaluate("[typeof THREE,__w.gl.length]"); return ctx,pg,er,a,c
    ctx,pg,er,a,c=cold(); ok(a==['undefined',0] and c==['undefined',0],f'opening to Home: no 3D library and no WebGL canvas {a} {c}'); t=pg.evaluate("performance.now()")
    pg.click('nav [data-go=progress]'); pg.click('[data-act=healthtab][data-v=body]'); pg.wait_for_function(PAINTED,arg='.hcv',timeout=15000); ok(pg.evaluate("[typeof THREE,__w.gl.length]")==['object',1] and not er,f"Health, Body: one WebGL canvas, the model is up in {pg.evaluate('performance.now()')-t:.0f} ms {er[:2]}"); ctx.close()
    ctx,pg,er,a,c=cold(); t=pg.evaluate("performance.now()"); pg.click('.hhero [data-act=start]'); pg.wait_for_function(PAINTED,arg='#ses .stage canvas.figc',timeout=15000); ok(pg.evaluate("__w.gl.length")==1 and not er,f"starting a workout: one WebGL canvas, the figure is moving in {pg.evaluate('performance.now()')-t:.0f} ms {er[:2]}"); ctx.close()
    ctx,pg,er,a,c=cold(); pg.wait_for_timeout(4500); ok(pg.evaluate("__w.gl.length")==0,'left alone on Home it never starts the renderer'); pg.click('nav [data-go=plan]'); pg.click('[data-act=traintab][data-v=lib]'); pg.wait_for_function("[...document.querySelectorAll('.excard canvas.figc')].filter(c=>c.dataset.done).length>4",timeout=15000); ok(not er,f'the exercise list: its pictures fill in {er[:2]}'); ctx.close()
    ctx,pg,er=page(b,saved(b,rest=True)); pg.goto(U); opened(pg); n=pg.evaluate("document.querySelectorAll('#main canvas.figc').length"); pg.wait_for_timeout(2500); ok(n>2 and pg.evaluate("__w.gl.length")==0,f"a rest day: {n} stretches further down Home, and still nothing 3D"); pg.evaluate("document.querySelector('#main canvas.figc').scrollIntoView({block:'center'})"); pg.wait_for_function("[...document.querySelectorAll('#main canvas.figc')].filter(c=>c.dataset.done).length>2",timeout=15000); ok(pg.evaluate("__w.gl.length")==1 and not er,f'scroll to them and they fill in {er[:2]}'); ctx.close()

def flat(p):
    print("--- a device that can't draw in 3D"); b=p.chromium.launch(args=['--no-sandbox','--disable-gpu','--disable-software-rasterizer','--disable-3d-apis']); s=saved(b); ctx,pg,er=page(b,s); pg.goto(U); opened(pg)
    pg.click('nav [data-go=progress]'); pg.click('[data-act=healthtab][data-v=body]'); pg.wait_for_selector('.hstage.flat svg',timeout=15000); ok(True,'the Body page has the flat body'); pg.click('nav [data-go=today]'); pg.click('.hhero [data-act=start]'); pg.wait_for_selector('#ses .stage svg.figsvg',timeout=15000); ok(not pg.query_selector('#ses canvas.figc') and not [e for e in er if 'WebGL' not in e],f"and a workout has the flat figure {[e for e in er if 'WebGL' not in e][:2]}")
    r=json.loads(E(pg,"""(()=>{ const o=[]; let n=0; for(const k in EX) if(!EX[k].rec&&!(EX[k].anim||{}).np){ n++; for(const u of [0,.5,1]){ const s=figSVG(k,u,'','both'); if(/NaN|Infinity|undefined/.test(s)||!/class="bf/.test(s)){ o.push(k); break; } } } const h=[...document.querySelectorAll('#ses .figsvg .h1,#ses .figsvg .h2,#ses .figsvg .h3')].map(e=>getComputedStyle(e).fill); return JSON.stringify([n,o,h.length,h.filter(c=>c==='rgb(0, 0, 0)').length]); })()""")); ok(r[0]>300 and not r[1] and r[2] and not r[3],f'{r[0]} exercises drawn flat, every one whole and in color {r[1:]}'); b.close()

def save(b):
    print("--- what you've logged, while it opens"); s=saved(b); days=json.loads(s)['progress']
    ctx,pg,er=page(b,s); pg.goto(U); r=opened(pg); pg.wait_for_timeout(300); r=pg.evaluate("__w"); early=[x for x in r['saves'] if not x[2]]; n=json.loads(pg.evaluate("localStorage['%s']"%KEY)); ok(not early and r['saves'] and n['progress'].keys()==days.keys() and not er,f"nothing is written until Home is up, then once ({len(r['saves'])} saves, {len(early)} early), and all {len(days)} days are there {er[:1]}"); ctx.close()
    # closed halfway, at many different moments, on a slow phone: the stored text is exactly what it was
    ctx=b.new_context(**VIEW); pg=ctx.new_page(); pg.goto(U.replace('index.html','../tests/setup_line.txt')); pg.evaluate("([k,s])=>localStorage.setItem(k,s)",[KEY,s]); c=ctx.new_cdp_session(pg); c.send('Emulation.setCPUThrottlingRate',{'rate':4}); same=0; N=14
    for i in range(N):
        pg.goto(U,wait_until='commit'); pg.wait_for_timeout(40+i*45); up=pg.evaluate("!!(window.BOOT&&BOOT.up)"); pg.goto(U.replace('index.html','../tests/setup_line.txt')); z=pg.evaluate("k=>localStorage[k]",KEY); same+= z==s if not up else json.loads(z)['progress'].keys()==days.keys()
    ok(same==N,f'closed at {N} different moments while opening: the stored text is untouched ({same} of {N})'); ctx.close()
    ctx,pg,er=page(b,s[:len(s)//2]); pg.goto(U); opened(pg); ok('saved data' in pg.inner_text('#main').lower() and pg.evaluate("localStorage['%s']"%KEY)==s[:len(s)//2],"saved data that is cut off: Home says so, and it isn't written over"); ctx.close()

class H(http.server.SimpleHTTPRequestHandler):
    gone=()
    def log_message(s,*a): pass
    def end_headers(s): s.send_header('Cache-Control','max-age=600'); super().end_headers()
    def do_GET(s):
        del s.headers['If-Modified-Since']   # two versions made in the same second look the same to this server. The real one goes by what's in the file
        if any(g in s.path for g in s.gone): s.send_error(404); return
        super().do_GET()
def serve(D,port=0):
    h=type('H2',(H,),{}); srv=http.server.ThreadingHTTPServer(('127.0.0.1',port),functools.partial(h,directory=D)); threading.Thread(target=srv.serve_forever,daemon=True).start(); return srv,h,f'http://localhost:{srv.server_address[1]}/'
def build(D,sub=None):
    """the installed app, with the tests' way in left open. sub: (from, to) in the app's code, for a second version that's different"""
    src=_R
    if sub: src=tempfile.mkdtemp(); [shutil.copytree(_os.path.join(_R,x),_os.path.join(src,x)) for x in ('dist','appkit','vendor')]; shutil.copy(_os.path.join(_R,'build_app.py'),src); q=_os.path.join(src,'dist','index.html'); t=open(q).read(); assert t.count(sub[0])==1; open(q,'w').write(t.replace(*sub))
    r=subprocess.run([sys.executable,_os.path.join(src,'build_app.py'),D,'--test'],capture_output=True,text=True); assert r.returncode==0,r.stderr[-400:]
def broken(b):
    print("--- the app's own file doesn't arrive"); D=tempfile.mkdtemp(); build(D); srv,h,W=serve(D); h.gone=('app.',); s=saved(b); ctx,pg,er=page(b,s); pg.goto(W); pg.wait_for_selector('.bootfail',timeout=15000); ok("couldn't open" in pg.inner_text('.bootfail') and pg.evaluate("localStorage['%s']"%KEY)==s,f"it tries again by itself, then says so, with what you've logged untouched: {pg.inner_text('.bootfail').replace(chr(10),' ')}")
    h.gone=(); pg.click('.bootfail button'); pg.wait_for_function("window.BOOT&&BOOT.up&&!document.getElementById('boot')",timeout=15000); ok(pg.is_visible('.hhero [data-act=start]'),'and Try again opens it once the file is there'); srv.shutdown(); ctx.close()
    # and the 3D library: a workout still opens and works, it's asked for now and then instead of without a stop, and the figure comes when it does
    srv,h,W=serve(D); h.gone=('three',); seen=[]; h.do_GET=lambda s2: (seen.append(s2.path),H.do_GET(s2))[1]; ctx,pg,er=page(b,s); pg.goto(W); opened(pg); pg.click('.hhero [data-act=start]'); pg.wait_for_timeout(5500); seen.clear(); pg.wait_for_timeout(9000); n=len([x for x in seen if 'three.min' in x and '?' not in x]); up=pg.is_visible('#ses .xcar .xt.on'); h.gone=(); pg.wait_for_function(PAINTED,arg='#ses .stage canvas.figc',timeout=15000); ok(1<=n<=4 and up and not [e for e in er if 'three' not in e and '404' not in e],f'no 3D library yet: the workout opens all the same, asks for it {n} times in 9 sec, and the figure comes with it {[e for e in er if "three" not in e and "404" not in e][:2]}'); srv.shutdown(); ctx.close()

def app(b):
    print('--- installed: from this device, and with no signal'); D=tempfile.mkdtemp(); build(D); srv,h,W=serve(D); s=saved(b,{'theme':'daylight','workoutAccent':'coral'}); ctx,pg,er=page(b,s); ext=[]; pg.on('request',lambda r: ext.append(r.url) if r.url.startswith('http') and not r.url.startswith(W) else 0); pg.goto(W); opened(pg); pg.evaluate("navigator.serviceWorker.ready.then(()=>1)"); pg.wait_for_function("navigator.serviceWorker.controller"); pg.wait_for_timeout(300)
    n=pg.evaluate("async()=>{ const o=[]; for(const k of await caches.keys()) o.push([k,(await (await caches.open(k)).keys()).length]); return o; }"); size=_os.path.getsize(_os.path.join(D,'index.html')); ok(len(n)==1 and n[0][1]==len([f for _,_,fs in _os.walk(D) for f in fs])-1 and size<40000,f'every file is kept, and the page itself is {size//1024} KB {n}')
    seen=[]; H.do_GET_=H.do_GET; h.do_GET=lambda s2: (seen.append(s2.path),H.do_GET(s2))[1]; pg.reload(); r=opened(pg); ok(not [x for x in seen if 'sw.js' not in x] and r['first']['look']['theme']=='daylight' and not er,f"opened again: nothing asked of the web but whether there's a new version {seen[:3]}"); ok(len(r['seen'])==1,f"and the opening screen holds still while the app's styles come in {r['seen'][:2] if len(r['seen'])>1 else ''}"); srv.shutdown(); srv.server_close(); er.clear()
    pg.reload(); r=opened(pg); ok(r['first']['look']['work']=='coral' and pg.is_visible('.hhero [data-act=start]') and r['gl']==[],'no signal: it opens the same, in your colors'); pg.click('nav [data-go=progress]'); pg.click('[data-act=healthtab][data-v=body]'); pg.wait_for_function(PAINTED,arg='.hcv',timeout=15000); ok(pg.evaluate("document.fonts.check('700 20px Archivo')") and not [e for e in er if 'sw.js' not in e and 'ERR_' not in e] and not ext,f"and the 3D model, the font and everything else are here too {er[:2]} {ext[:2]}"); ctx.close()

def update(b):
    print('--- a new version'); D,D2=tempfile.mkdtemp(),tempfile.mkdtemp(); build(D); build(D2,("Welcome to Spotter</h1>","Welcome to Spotter 2</h1>")); srv,h,W=serve(D); s=saved(b); ctx,pg,er=page(b,s); pg.goto(W); opened(pg); pg.wait_for_function("navigator.serviceWorker.controller"); V=lambda: pg.evaluate("caches.keys()"); v1=V(); js=lambda: pg.evaluate("document.querySelector('script[src^=app]').getAttribute('src')"); j1=js()
    def swap(F):
        for f in _os.listdir(D): q=_os.path.join(D,f); shutil.rmtree(q) if _os.path.isdir(q) else _os.remove(q)
        shutil.copytree(F,D,dirs_exist_ok=True)
    # half of it: one file isn't the one the new version was made with
    D3=tempfile.mkdtemp(); shutil.copytree(D2,D3,dirs_exist_ok=True); open(_os.path.join(D3,next(f for f in _os.listdir(D3) if f[:4]=='app.' and f[-3:]=='.js')),'a').write('\n// not this one'); swap(D3); seen=[]; h.do_GET=lambda s2: (seen.append(s2.path),H.do_GET(s2))[1]; pg.reload(); opened(pg); pg.wait_for_timeout(4000); pg.reload(); opened(pg); ok([x for x in seen if x.startswith('/app.') and '.js?v=' in x] and V()==v1 and js()==j1 and pg.is_visible('.hhero [data-act=start]') and pg.evaluate("document.querySelector('#toast').hidden"),f'a new version with one wrong file is turned down, and the one here carries on {V()}'); er.clear()
    swap(D2); pg.reload(); opened(pg); same=js()==j1; pg.wait_for_selector('#toast:not([hidden]) .btn',timeout=15000); t=pg.inner_text('#toast'); ok(same and 'update' in t.lower(),f'it opens at once in the version that is here, then says there is a new one: {t.replace(chr(10)," / ")}'); pg.screenshot(path=_os.path.join(_T,'out','boot_update.png')); pg.click('#toast .btn'); pg.wait_for_function("j=>{ const s=document.querySelector('script[src^=app]'); return s&&s.getAttribute('src')!==j&&window.BOOT&&BOOT.up&&!document.getElementById('boot'); }",arg=j1,timeout=15000); pg.wait_for_timeout(500)
    ok(V()!=v1 and len(V())==1 and json.loads(pg.evaluate("localStorage['%s']"%KEY))['progress'].keys()==json.loads(s)['progress'].keys() and not er,f'Update opens it: only its files are kept, and every logged day is there {V()} {er[:2]}'); pg.wait_for_timeout(1500)
    # left open: coming back to it after a while looks too, and coming straight back doesn't
    D4=tempfile.mkdtemp(); build(D4,("Welcome to Spotter</h1>","Welcome to Spotter 3</h1>")); swap(D4); seen=[]; h.do_GET=lambda s2: (seen.append(s2.path),H.do_GET(s2))[1]; back="()=>document.dispatchEvent(new Event('visibilitychange'))"; pg.evaluate(back); pg.wait_for_timeout(1500); n=len(seen); pg.evaluate("()=>{ const n=Date.now.bind(Date); Date.now=()=>n()+2*36e5; }"); pg.evaluate(back); pg.wait_for_selector('#toast:not([hidden]) .btn',timeout=15000); ok(n==0 and 'update' in pg.inner_text('#toast').lower(),'left open for two hours, it looks when you come back, without opening it again'); pg.click('#toast .btn'); pg.wait_for_timeout(400); opened(pg); j3=js()
    # so quick that it's here before the app is: the app starts only once the new version has taken over
    D5=tempfile.mkdtemp(); build(D5,("Welcome to Spotter</h1>","Welcome to Spotter 4</h1>")); swap(D5); p2=ctx.new_page(); p2.add_init_script("""let B, here=false; navigator.serviceWorker.addEventListener('controllerchange',()=>{ here=true; }); Object.defineProperty(window,'BOOT',{get:()=>B,set:v=>{ B=v; const run=v.run; v.run=g=>{ let n=0; const t=setInterval(()=>{ if(here||++n>120){ clearInterval(t); window.__here=here; run(g); } },50); }; }})"""); p2.goto(W); p2.wait_for_function("window.BOOT&&BOOT.up&&!document.getElementById('boot')",timeout=20000)
    try: p2.wait_for_selector('#toast:not([hidden]) .btn',timeout=8000); t=p2.inner_text('#toast')
    except Exception: t='nothing'
    ok(p2.evaluate('window.__here') and 'update' in t.lower(),f'and one that arrives before the app is up is said as well: {t.replace(chr(10)," / ")}'); p2.close(); pg.reload(); opened(pg); j3=js()
    srv.shutdown(); srv.server_close(); pg.reload(); opened(pg); ok(js()==j3!=j1 and pg.is_visible('.hhero [data-act=start]'),'and it opens with no signal'); ctx.close()

with sync_playwright() as p:
    b=p.chromium.launch(args=ARGS)
    for w in WHAT:
        if w=='flat': flat(p)
        else: {'look':look,'open':open_,'phone':phone,'lazy':lazy,'save':save,'broken':broken,'app':app,'update':update}[w](b)
    b.close()
print('BAD',bad); sys.exit(bool(bad))
