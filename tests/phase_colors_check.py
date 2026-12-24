"""The colours of the four parts of a session (GEMINI.md items 16 and 18): the tokens, where they're used, the
room's own light, a look that never changes from the first set to the last, the calm rest, and real text contrast measured from the pixels on screen.
Usage: python3 tests/phase_colors_check.py [W H]   (PASS or FAIL lines, screenshots in tests/out/pc_*.png, then BAD [...])"""
import os as _os, sys, io, json, re, colorsys; _T=_os.path.dirname(_os.path.abspath(__file__)); sys.path.insert(0,_T)
import pathlib as _pl; _R=_os.path.dirname(_T); _U=_pl.Path(_R,'dist','index.html').as_uri(); _os.makedirs(_os.path.join(_T,'out'),exist_ok=True)
import numpy as np
from PIL import Image
from gl import page, THREE
from playwright.sync_api import sync_playwright
setup=open(_os.path.join(_T,'setup_line.txt')).read().strip(); setup=setup[setup.index('"')+1:setup.rindex('"')]
W,H=(int(sys.argv[1]),int(sys.argv[2])) if len(sys.argv)>2 else (390,844)
bad=[]
def ok(c,msg):
    print(('PASS ' if c else 'FAIL ')+msg)
    if not c: bad.append(msg)
P='#ses .pane:not(.peek) '
WANT={'warmup':('#F2C94C','#F7D978','#8F6800'),'lifting':('#E65363','#F48A96','#A82034'),'cardio':('#F28430','#FAA868','#B04A04'),'cooldown':('#4EC3F7','#8AD9FC','#0B6696')}
GLOW={'warmup':'#E5A924','lifting':'#D6384E','cardio':'#E06214','cooldown':'#1E9CE0'}
KEY={'warm':'warmup','main':'lifting','cardio':'cardio','cool':'cooldown'}
FF="""ms=>{ if(T){ T.end-=ms; if(T.start) T.start-=ms; if(T.swEnd) T.swEnd-=ms; if(T.hold) T.hold.until-=ms; } if(R){ if(R.up) R.st-=ms; else R.end-=ms; if(R.goEnd) R.goEnd-=ms; if(R.goAt) R.goAt-=ms; } onTick(); return 1; }"""
def E(pg,c): return pg.evaluate("c=>window.__t(c)",c)
def J(pg,c): return json.loads(E(pg,f"JSON.stringify({c})"))
def ff(pg,ms): E(pg,f"({FF})({ms})"); pg.wait_for_timeout(80)
def tap(pg,sel,ms=250): pg.click(sel); pg.wait_for_timeout(ms)
def new(b,scheme='dark',motion='no-preference',scale=2):
    ctx=b.new_context(viewport={'width':W,'height':H},device_scale_factor=scale,has_touch=W<900,is_mobile=W<900,color_scheme=scheme,reduced_motion=motion)
    ctx.route('https://cdn.jsdelivr.net/npm/three@0.149.0/build/three.min.js', lambda r: r.fulfill(status=200, content_type='application/javascript', body=THREE))
    pg=ctx.new_page(); errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)[:300])); pg.on('console',lambda m: errs.append(m.text) if m.type=='error' else None)
    pg.goto(_U); pg.wait_for_timeout(700); E(pg,setup); pg.wait_for_timeout(200)
    items=[{'id':'sqat01','ex':'goblet_squat','sets':3,'reps':10,'wt':'25'},{'id':'bnch01','ex':'db_bench_press','sets':2,'reps':10,'wt':'25'},{'id':'rowx01','ex':'one_arm_row','sets':3,'reps':10,'wt':'25'}]
    E(pg,"(()=>{ const d=todayISO(); S.bonus[d]={name:'Test',rec:0,mins:40,items:%s}; S.gen[d]={name:'Test',type:'full',mins:40,items:S.bonus[d].items}; GENV++; ui.date=d; const c=itemsFor(d).find(x=>phaseOf(x)==='cardio'); (S.subs[d]=S.subs[d]||{})[c.id]='shadow_boxing'; (S.mods[d]=S.mods[d]||{})[c.id]={sets:3,sec:30}; persist(); go('today'); return 1; })()"%json.dumps(items)); pg.wait_for_timeout(300)
    return ctx,pg,errs
def openses(pg): pg.click('[data-act=start]'); pg.wait_for_timeout(300); E(pg,"(document.querySelector('.sesburst')||{click(){}}).click(),1"); pg.wait_for_timeout(500)
def setph(pg,ph,lifted=0,wait=900):
    """on the first move of a part, everything before it done; `lifted`: how many sets of the lifting are in"""
    E(pg,"""(()=>{ const d=ui.date,p=prog(d); T=null; stopRest(true); delete p.xt; const L=['warm','main','cardio','cool'], n=L.indexOf('%s'); p.d={}; p.l={}; let k=%d; for(const x of itemsFor(d)){ const i=L.indexOf(phaseOf(x)); if(i<n) p.d[x.id]=x.sets; else if(i===1&&n===1){ const q=Math.min(k,x.sets); if(q) p.d[x.id]=q; k-=q; } }
      persist(); ui.active=itemsFor(d).find(x=>phaseOf(x)==='%s'&&doneOf(p,x)<x.sets).id; ui.edit=null; ui.logv=null; render(); return 1; })()"""%(ph,lifted,ph)); pg.wait_for_timeout(wait)
def begin(pg):
    if pg.locator(P+'[data-act=begin]').count(): tap(pg,P+'[data-act=begin]',200)
    if J(pg,'!!T'): ff(pg,6000); ff(pg,1500)
    pg.wait_for_timeout(1500)
def rest(pg):
    if J(pg,'!!T'): ff(pg,31000); ff(pg,1500)
    else: tap(pg,P+'[data-act=set]')
    pg.wait_for_timeout(2100)
hx=lambda s: s.strip().upper()
OP="+getComputedStyle(document.querySelector('#ses .pane:not(.peek) .sxh')).opacity"
# the lit things: the timer pill, the progress line, the card's rim, the big button, the name you're on and the muscle dots
NEON="""(()=>{ const g=(s,p)=>{ const e=document.querySelector(s); return e? getComputedStyle(e,p||null): null; }, P='#ses .pane:not(.peek) ', t=g(P+'.tpill'), b=g('#ses .s-prog i'), h=g(P+'.sxh','::before'), n=g(P+'.s-go'), x=g('#ses .xcar .xt.on'), d=g('#ses .xsub .sxw-m i','::before');
  return {pill:t&&t.display!=='none'&&t.visibility!=='hidden'&&document.querySelector(P+'.tpill').offsetWidth? {w:parseFloat(t.borderTopWidth),line:t.borderTopColor,sh:t.boxShadow}: null,bar:b.backgroundColor,barsh:b.boxShadow,rim:h.boxShadow,spot:h.backgroundImage,go:n.backgroundImage,gosh:n.boxShadow,pillname:x.boxShadow,dots:d?d.boxShadow:''}; })()"""
# everything that makes up the look of the screen at work
LOOK="""(()=>{ const g=(s,p,k)=>{ const e=document.querySelector(s); return e? getComputedStyle(e,p||null)[k]: ''; }, P='#ses .pane:not(.peek) ';
  return {wash:g('#ses','::before','opacity')+g('#ses','::before','backgroundImage')+g('#ses','::before','color'),slate:g('#ses','::after','opacity'),glow:g(P+'.sxh','','opacity'),rim:g(P+'.sxh','::before','boxShadow')+g(P+'.sxh','::before','backgroundImage'),card:g(P+'.sxc','','backgroundImage')+g(P+'.sxc','','borderTopColor'),go:g(P+'.s-go','','backgroundColor')+g(P+'.s-go','','boxShadow'),name:g('#ses .xcar .xt.on','','boxShadow'),line:g('#ses .s-prog i','','boxShadow')}; })()"""
def room(pg):
    """the light in the room itself: patches with nothing on them, behind the header, beside the card and under the buttons"""
    k=J(pg,"(()=>{ const h=document.querySelector('#ses .s-band').getBoundingClientRect(), c=document.querySelector('#ses .pane:not(.peek) .sxc').getBoundingClientRect(), i=document.querySelector('#ses .iconb').getBoundingClientRect(); return {hb:h.bottom,x:i.right,cy:c.top+c.height*.6}; })()"); a=png(pg); f=lambda x,y,w,h: [round(float(v),1) for v in a[int(y*2):int((y+h)*2),int(x*2):int((x+w)*2)].reshape(-1,3).mean(0)]
    return {'top':f(k['x']+8,30,18,14),'mid':f(1,k['cy'],3,40),'foot':f(6,H-8,W-12,5)}
def cols(v):
    """every colour in a computed value, as r g b a from 0 to 1"""
    o=[]
    for m in re.finditer(r'(rgba?|color)\(([^)]*)\)',v):
        n=[float(x) for x in re.findall(r'(?<![a-z-])-?[\d.]+(?:e-?\d+)?',m[2])]; k=1 if m[1]=='color' else 255
        if len(n)>=3: o.append([n[0]/k,n[1]/k,n[2]/k,n[3] if len(n)>3 else 1])
    return o
csat=lambda v: colorsys.rgb_to_hsv(*[min(1,max(0,x)) for x in cols(v)[0][:3]])[1]
accs=lambda h: [int(h[i:i+2],16)/255 for i in (1,3,5)]
near=lambda v,q: all(abs(a-b)<.02 for a,b in zip(cols(v)[0],q))
near_=lambda c,q: all(abs(a-b)<.02 for a,b in zip(c,q))
def lit(v,plain=False): return any(c[3]>.05 and csat_(c)>.5 and max(c[:3])>.4 for c in cols(v))
csat_=lambda c: colorsys.rgb_to_hsv(*[min(1,max(0,x)) for x in c[:3]])[1]
TOK="""(sel=>{ const e=document.querySelector(sel), c=getComputedStyle(e), g=k=>c.getPropertyValue(k).trim(); return {ph:e.dataset.phase,accent:g('--phase-accent'),ink:g('--phase-ink'),light:g('--phase-ink-light'),glow:g('--phase-glow'),tint:g('--phase-tint'),surface:g('--phase-surface'),border:g('--phase-border'),fg:g('--phase-btn-fg')}; })"""
def png(pg): return np.asarray(Image.open(io.BytesIO(pg.screenshot())).convert('RGB')).astype(float)
def sat(a): m=a.max(-1); return float(((m-a.min(-1))/np.maximum(m,1)).mean())
# how much light the glow adds in the strip round the card's lower half
def glow(pg):
    r=J(pg,"(()=>{ const k=document.querySelector('#ses .pane:not(.peek) .sxc').getBoundingClientRect(); return [k.left,k.top+k.height*.55,k.right,k.bottom]; })()"); a=png(pg); s=2; x0,y0,x1,y1=[int(v*s) for v in r]
    L=np.concatenate([a[y0:y1-60,x0+4:x0+20].reshape(-1,3),a[y0:y1-60,x1-20:x1-4].reshape(-1,3)]); return [round(float(v),1) for v in L.mean(0)]
# anything lit in the app's blue: a strong blue as a fill, a border or text (the muscle group dots, the navy room and the cool-down's own blue aside)
BLUE="""(()=>{ const cv=document.createElement('canvas').getContext('2d',{willReadFrequently:true}), px=c=>{ cv.clearRect(0,0,1,1); cv.fillStyle='#000'; cv.fillStyle=c; cv.fillRect(0,0,1,1); const d=cv.getImageData(0,0,1,1).data; return [...d]; };
  const isb=c=>{ if(!c||c==='none') return false; const [r,g,b,a]=px(c); if(a<60) return false; const mx=Math.max(r,g,b), mn=Math.min(r,g,b); return b===mx&&b>150&&(mx-mn)/mx>.42; }; const o=[];
  for(const e of document.querySelectorAll('ROOT *')){ if(e.closest('canvas,.sxw-m,.figsvg,.peek,[data-phase=cooldown]')) continue; const r=e.getBoundingClientRect(); if(!r.width||!r.height) continue; for(const ps of [null,'::before','::after']){ const c=getComputedStyle(e,ps); if(ps&&(c.content==='none'||c.content==='normal')) continue; if(c.visibility==='hidden') continue;
    const L=[['fill',c.backgroundColor],['edge',parseFloat(c.borderTopWidth)?c.borderTopColor:''],['text',!ps&&[...e.childNodes].some(n=>n.nodeType===3&&n.nodeValue.trim())?c.color:''],['line',e.namespaceURI.includes('svg')?c.stroke:'']]; for(const [k,v] of L) if(isb(v)) o.push(k+' '+v+' '+(e.className.baseVal??e.className)+(ps||'')); if(/7B9BFF|123, ?155, ?255/i.test(c.backgroundImage+c.boxShadow)) o.push('glow '+(e.className.baseVal??e.className)+(ps||'')); } } return [...new Set(o)].slice(0,8); })()"""
# a colour bar along one side: a thick border on one side only, or a thin strip pinned to an edge, in a part's colour
BARS="""(()=>{ const o=[]; for(const e of document.querySelectorAll('ROOT *')){ const c=getComputedStyle(e), w=['Top','Right','Bottom','Left'].map(k=>parseFloat(c['border'+k+'Width'])||0), r=e.getBoundingClientRect(); if(!r.width) continue; if(Math.max(...w)>=2&&Math.min(...w)<Math.max(...w)-1) o.push('border '+e.className+' '+w); 
  for(const ps of ['::before','::after']){ const q=getComputedStyle(e,ps); if(q.content==='none'||q.position!=='absolute') continue; const a=parseFloat(q.width), b=parseFloat(q.height), bg=q.backgroundColor; if(/rgba\\(0, 0, 0, 0\\)|transparent/.test(bg)&&q.backgroundImage==='none') continue; if(r.height>40&&r.width>80&&((a<=6&&b>r.height*.7)||(b<=6&&a>r.width*.7))) o.push('strip '+e.className+ps); } } return o; })()"""
TXT="""(()=>{ const o=[], w=document.createTreeWalker(document.querySelector('ROOT'),4); let n; while(n=w.nextNode()){ const t=n.nodeValue.trim(); if(!t) continue; const e=n.parentElement, c=getComputedStyle(e); if(e.closest('svg,.sr,.peek,#live')||c.visibility==='hidden') continue; let op=1; for(let x=e;x;x=x.parentElement) op*=+getComputedStyle(x).opacity; if(op<.06) continue;
  const g=document.createRange(); g.selectNodeContents(n); const r=g.getBoundingClientRect(); if(r.width<2||r.height<2||r.bottom<1||r.top>innerHeight-1||r.right<1||r.left>innerWidth-1) continue; const m=document.elementFromPoint(Math.min(innerWidth-1,Math.max(0,r.left+r.width/2)),Math.min(innerHeight-1,Math.max(0,r.top+r.height/2))); if(m&&!(m===e||m.contains(e)||e.contains(m))&&c.pointerEvents!=='none') continue;
  o.push({t:t.slice(0,30),x:r.left,y:r.top,w:r.width,h:r.height,s:parseFloat(c.fontSize),b:+c.fontWeight}); } return o; })()"""
def lum(a): a=a/255.; a=np.where(a<=.03928,a/12.92,((a+.055)/1.055)**2.4); return a@np.array([.2126,.7152,.0722])
def contrast(pg,root='#ses'):
    """every piece of text on screen, drawn and then not drawn: the difference is the text, what's left is what's behind it"""
    E(pg,"(holdSes(true),1)"); pg.wait_for_timeout(60); L=J(pg,TXT.replace('ROOT',root)); A=png(pg)
    pg.evaluate("()=>{ const s=document.createElement('style'); s.id='notext'; s.textContent='html *{color:transparent!important;-webkit-text-fill-color:transparent!important;text-shadow:none!important;transition:none!important}'; document.head.append(s); }"); pg.wait_for_timeout(80); B=png(pg)
    pg.evaluate("()=>document.getElementById('notext').remove()"); E(pg,"(holdSes(false),1)"); pg.wait_for_timeout(700); n=0; low=[]
    for e in L:
        x0,y0=max(0,int(e['x']*2)),max(0,int(e['y']*2)); a,b=(q[y0:int((e['y']+e['h'])*2)+1,x0:int((e['x']+e['w'])*2)+1] for q in (A,B))
        if not a.size: continue
        d=np.abs(a-b).sum(2)>24
        if d.sum()<6: continue
        la,lb=lum(a),lum(b); r=float(np.percentile(((np.maximum(la,lb)+.05)/(np.minimum(la,lb)+.05))[d],96)); n+=1; need=3 if e['s']>=24 or (e['s']>=18.6 and e['b']>=700) else 4.5
        if r<need: low.append(f"{e['t']} {r:.2f}<{need}")
    return n,low
def aa(pg,name,root='#ses'): n,low=contrast(pg,root); ok(n>3 and not low,f'{name}: all {n} pieces of text pass AA {low}')
def cr(a,b): f=lambda h: lum(np.array([int(h[i:i+2],16) for i in (1,3,5)],float)); a,b=sorted((float(f(a)),float(f(b))),reverse=True); return (a+.05)/(b+.05)
with sync_playwright() as p:
    b,_c,_p,_e=page(p,w=W,h=H,dpr=1); _c.close()
    ctx,pg,errs=new(b)
    CANVAS=J(pg,"getComputedStyle(document.body).getPropertyValue('--canvas').trim()")   # the room before any light, in the theme that's on
    print('--- Home')
    tabs=J(pg,"[...document.querySelectorAll('.wtab')].map(t=>[t.dataset.phase,getComputedStyle(t).getPropertyValue('--phase-accent').trim(),getComputedStyle(t).getPropertyValue('--phase-ink').trim(),'#'+getComputedStyle(t.querySelector('b')).color.match(/\\d+/g).slice(0,3).map(x=>(+x).toString(16).padStart(2,'0')).join('')])"); ok([t[0] for t in tabs]==list(WANT) and all(hx(t[1])==WANT[t[0]][0] and hx(t[2])==hx(t[3]) for t in tabs),f"Today's lineup: one tab for each part, in its colour {tabs}")
    E(pg,"(document.querySelector('.wflow').scrollIntoView({block:'center'}),1)"); pg.wait_for_timeout(500); tap(pg,'[data-act=wph][data-v=main]',400); ok(not J(pg,BLUE.replace('ROOT','.wflow')),f"no blue on the Lifting tab {J(pg,BLUE.replace('ROOT','.wflow'))}"); pg.screenshot(path=_os.path.join(_T,'out',f'pc_home_{W}.png'))
    for v in KEY: tap(pg,f'[data-act=wph][data-v={v}]',400); aa(pg,f'Home, {v}','.wdeck')
    openses(pg)
    print('--- each part of the workout')
    for k,ph in KEY.items():
        setph(pg,k); t=J(pg,TOK+"('#ses')"); ok(t['ph']==ph and hx(t['accent'])==WANT[ph][0] and hx(t['ink'])==WANT[ph][1] and hx(t['light'])==WANT[ph][2] and hx(t['glow'])==GLOW[ph] and t['tint'] and t['surface'] and t['border'],f"{ph}: data-phase on the workout, with its accent, ink, glow and tint {t['accent']} {t['ink']} {t['glow']} {t['tint'][:44]}")
        c=J(pg,"['.sx3','.xcar .xt.on','.xcar .xsp.nx'].map(s=>{ const e=document.querySelector('#ses .pane:not(.peek) '+s)||document.querySelector('#ses '+s); return e&&e.dataset.phase; })"); ok(c[0]==ph and c[1]==ph and c[2],f'and on its card and its pills {c}')
        btn=J(pg,"(()=>{ const e=document.querySelector('#ses .pane:not(.peek) .s-go'), c=getComputedStyle(e), h=v=>'#'+v.match(/\\d+/g).slice(0,3).map(x=>(+x).toString(16).padStart(2,'0')).join('').toUpperCase(); return [e.textContent.trim(),h(c.backgroundColor),h(c.color),parseFloat(c.fontSize),+c.fontWeight]; })()"); ok(btn[0]=='Start' and btn[1]==WANT[ph][0],f'Start is in its colour {btn}'); need=3 if btn[3]>=18.6 and btn[4]>=700 else 4.5; ok(cr(btn[1],btn[2])>=need,f'with text you can read on it: {cr(btn[1],btn[2]):.1f} to 1')
        aa(pg,f'{ph}, ready'); bl=J(pg,BLUE.replace('ROOT','#ses')); (ok(not bl,f'{ph}: no blue left in it {bl}') if ph!='cooldown' else None); pg.screenshot(path=_os.path.join(_T,'out',f'pc_{k}_ready_{W}.png'))
        begin(pg); g1=glow(pg); aa(pg,f'{ph}, working'); bl=J(pg,BLUE.replace('ROOT','#ses')); (ok(not bl,f'{ph}, working: no blue either {bl}') if ph!='cooldown' else None); pg.screenshot(path=_os.path.join(_T,'out',f'pc_{k}_work_{W}.png'))
        o1=J(pg,OP); ok(o1>.9,f"{ph}: the working glow is on ({o1})"); N=J(pg,NEON); q=accs(WANT[ph][0])
        ok(N['pill']['w']==1 and '0px 0px 0px 0.5px inset' in N['pill']['sh'] and near(N['pill']['line'],q) and N['pill']['sh'].count(' 8px ')>=1 and N['pill']['sh'].count(' 20px ')>=1 if N['pill'] else ph=='lifting',f"{ph}: the timer is a crisp 1.5px line with a tight and a soft halo")
        ok(near(N['bar'],q) and '0px 0px 10px' in N['barsh'],f"{ph}: the progress line is lit, with a tight halo"); ok(N['rim'].count('inset')>=2 and len(cols(N['rim']))>=4 and 'gradient' in N['spot'],f"{ph}: a 1px rim with light either side, and a pool behind the figure"); ok('gradient' in N['go'] and 'inset' in N['gosh'] and '6px 22px' in N['gosh'],f"{ph}: the big button has its top rim and its light underneath")
        ok('22px' not in N['pillname'] and lit(N['pillname']),f"{ph}: the move you're on has a halo"); ok(not N['dots'] or lit(N['dots']),f"{ph}: and so do the muscle dots")
        ok(not J(pg,BARS.replace('ROOT','#ses')),f"{ph}: no colour bars along a side {J(pg,BARS.replace('ROOT','#ses'))}")
        if k in('main','cardio'):
            s1=sat(png(pg)); rest(pg); st=J(pg,"document.querySelector('#ses').dataset.state"); g2=glow(pg); s2=sat(png(pg)); o2=J(pg,"+getComputedStyle(document.querySelector('#ses .pane:not(.peek) .sxh')).opacity"); pg.screenshot(path=_os.path.join(_T,'out',f'pc_{k}_rest_{W}.png'))
            R=J(pg,NEON); ok(not lit(R['pill']['sh'],True) and not lit(R['barsh']) and not lit(R['gosh'],True) and not lit(R['dots']) and csat(R['bar'])<.45 and csat(R['pill']['line'])>.1,f"{ph}: resting, no halos anywhere; only the timer's thin line keeps a hint {R['pill']['line'][:40]}")
            ok(st=='rest' and o2<.05,f'{ph}: resting, the glow is gone ({o1} to {o2})'); ok(g1[0]-g2[0]>6,f'measurably: the red light at the edge of the card drops {g1} to {g2}')
            b2=J(pg,"['.s-go','.xt.on'].map(s=>{ const e=document.querySelector('#ses .pane:not(.peek) '+s)||document.querySelector('#ses .xcar '+s), v=getComputedStyle(e).backgroundColor, m=v.startsWith('color(')? v.match(/[\\d.]+/g).slice(0,3).map(x=>x*255): v.match(/[\\d.]+/g).slice(0,3).map(Number); return m.map(Math.round); })"); hs=[colorsys.rgb_to_hsv(*[v/255 for v in c]) for c in b2]; ok(all(q[1]<.6 and q[2]<.62 for q in hs),f'Skip rest and the title go to a quiet neutral {b2}')
            tc=J(pg,"getComputedStyle(document.querySelector('#ses .pane:not(.peek) .tbd-p')).stroke"); ok(bool(tc),f'the timer line keeps a hint of the part {tc}'); aa(pg,f'{ph}, resting'); ff(pg,200000); ff(pg,1500); ff(pg,1500); pg.wait_for_timeout(900)
            ok(J(pg,"+getComputedStyle(document.querySelector('#ses .pane:not(.peek) .sxh')).opacity")>.8 and J(pg,"document.querySelector('#ses').dataset.state")=='work',f'{ph}: back to work, the colour is back')
    print('--- the same light from the first set to the last')
    G=[]
    for n in (0,4,7):
        setph(pg,'main',n); begin(pg); G.append((J(pg,"document.querySelector('#ses').style.getPropertyValue('--heat')+getComputedStyle(document.querySelector('#ses')).getPropertyValue('--heat')"),glow(pg),J(pg,LOOK))); pg.screenshot(path=_os.path.join(_T,'out',f'pc_set{n}_{W}.png'))
    ok(all(g[0]=='' for g in G),'nothing counts sets to brighten it'); ok(G[0][2]==G[1][2]==G[2][2],f'the wash, the rim, the halos and the button are the same on set 1, 5 and 8 {[k for k in G[0][2] if not G[0][2][k]==G[1][2][k]==G[2][2][k]]}'); ok(all(max(g[1][k] for g in G)-min(g[1][k] for g in G)<1.5 for k in range(3)),f'measured at the edge of the card too {[g[1] for g in G]}')
    print('--- the room has its own light')
    for k,ph in KEY.items():
        setph(pg,k); begin(pg); a=room(pg); q=accs(GLOW[ph]); base=tuple(int(CANVAS[i:i+2],16) for i in (1,3,5))
        # how much of the part's glow colour is in the picture, behind the header and round the buttons
        m={z:float(np.dot(np.array(a[z])-base,np.array([v*255 for v in q])-base)/np.sum((np.array([v*255 for v in q])-base)**2)) for z in a}
        ok(.12<=m['top']<=.34 and .08<=m['mid']<=.26,f"{ph}: a soft wash behind the header and the card, {m['top']:.0%} and {m['mid']:.0%}, {m['foot']:.0%} at the very bottom")
        if k in('main','cardio'):
            rest(pg); r={z:np.array(v)-base for z,v in room(pg).items()}; up=max(float(v.max()) for v in r.values()); col=max(float(v.max()-v.min()) for v in r.values()); w=max(float((np.array(v)-base).max()-(np.array(v)-base).min()) for v in a.values())
            ok(up<=24 and col<=10 and w>=28,f"{ph}, resting: down to a quiet slate, barely lighter than the room ({up:.0f} of 255) with almost no colour in it ({col:.0f}, from {w:.0f} at work)")
    print('--- from one part to the next')
    setph(pg,'warm'); td=J(pg,"['.s-sec','.s-prog i','.s-gear .ic'].map(s=>{ const c=getComputedStyle(document.querySelector('#ses '+s)), P=c.transitionProperty.split(', '), D=c.transitionDuration.split(', '); return Math.max(...P.map((q,i)=>/color/.test(q)? parseFloat(D[i%D.length]): 0)); })"); ok(all(.2<=v<=.28 for v in td),f'the header eases over in 200 to 280 ms, with the card {td}')
    print('--- the pulled-down list and the finish')
    setph(pg,'main',1); tap(pg,'#ses .s-grab',600); L=J(pg,"[...document.querySelectorAll('#wq .wqr')].map(r=>[r.dataset.phase,phaseOf(itemsFor(ui.date).find(x=>x.id===r.dataset.id))])"); ok(all(KEY[x[1]]==x[0] for x in L) and set(x[0] for x in L)==set(WANT),f'the list: every move carries its part {len(L)}')
    pills=J(pg,"[...document.querySelectorAll('#wq .phb')].map(e=>[e.dataset.phase,e.textContent])"); ok([x[1] for x in pills]==['Lifting','Lifting','Cardio','Cool-down','Warm-up'],f"with a soft pill where each part begins {pills}"); aa(pg,'the list','#wq'); ok(not J(pg,BARS.replace('ROOT','#wq')) and not J(pg,BLUE.replace('ROOT','#wq .wq-l')),f"no colour bars or old blue in it {J(pg,BLUE.replace('ROOT','#wq .wq-l'))}"); pg.screenshot(path=_os.path.join(_T,'out',f'pc_list_{W}.png')); tap(pg,'#wq [data-act=wqclose].btn',500)
    E(pg,"(()=>{ const d=ui.date,p=prog(d); p.d={}; const I=itemsFor(d); for(const x of I) p.d[x.id]=x.sets; const c=I.filter(x=>phaseOf(x)==='cool'); p.d[c[0].id]=0; p.d.rowx01=1; persist(); ui.active='fin'; render(); return 1; })()"); pg.wait_for_timeout(800); F=J(pg,"[...document.querySelectorAll('#ses .rcp .fph li')].map(e=>[e.dataset.phase,e.querySelector('span').textContent,e.querySelector('b').textContent.split(',')[0]])"); ok([x[0] for x in F]==list(WANT) and F[0][1:]==['Warm-up','Done'] and F[1][1:]==['Lifting','6 of 8 sets'] and F[2][1:]==['Cardio','Done'] and F[3][1]=='Cool-down' and ' of ' in F[3][2],f'the finish: how much of each part you did {F}'); aa(pg,'the finish'); ok(not J(pg,BARS.replace('ROOT','#ses')) and not J(pg,BLUE.replace('ROOT','#ses')),f"no bars or old blue on it {J(pg,BLUE.replace('ROOT','#ses'))}"); pg.screenshot(path=_os.path.join(_T,'out',f'pc_finish_{W}.png'))
    ok(not errs,f'no errors {errs[:2]}')
    print('--- light')
    lt=J(pg,"(()=>{ applyLook(Object.assign(look(),{theme:'daylight'})); const o={}; for(const k of ['warmup','lifting','cardio','cooldown']){ const e=document.createElement('i'); e.dataset.phase=k; document.body.append(e); o[k]=getComputedStyle(e).getPropertyValue('--phase-ink').trim(); e.remove(); } applyLook(); return o; })()"); ok(all(hx(lt[k])==WANT[k][2] and cr(WANT[k][2],'#FFFFFF')>=4.5 for k in WANT),f"Daylight: the inks for a light background pass on white {[(k,round(cr(WANT[k][2],'#FFFFFF'),1)) for k in WANT]}"); ctx.close()
    shots=[]
    for sch in ('light','dark'):
        ctx,pg,errs=new(b,sch); openses(pg); setph(pg,'main'); shots.append(J(pg,TOK+"('#ses')")); aa(pg,f'phone set to {sch}: lifting'); tap(pg,'#ses .s-grab',600); aa(pg,f'phone set to {sch}: the list','#wq'); ok(not errs,f'phone set to {sch}: no errors {errs[:1]}'); ctx.close()
    ok(shots[0]==shots[1],"the app's one dark look is the same whether the phone is in light or dark mode")
    ctx,pg,errs=new(b,motion='reduce'); openses(pg); setph(pg,'main'); tr=J(pg,"['#ses|::before','#ses .sxh|','#ses .s-sec|','#ses .pane:not(.peek) .s-go|'].map(q=>{ const [s,ps]=q.split('|'); return getComputedStyle(document.querySelector(s),ps||null).transitionDuration; })"); ok(all(max(float(v.strip()[:-1]) for v in t.split(','))==0 for t in tr),f'reduced motion: colours change at once {tr}'); ok(not errs,'no errors'); ctx.close()
    b.close()
print('BAD',bad)
