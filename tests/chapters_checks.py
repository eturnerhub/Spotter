"""Chapters, the Body tab, the week's cards and the two small fixes (Dec 24, second pass).
python3 tests/chapters_checks.py [heads,body,week,small,sizes]   (all of them by default)
 heads  every group of cards has its name above it, never inside: 12 to 13 px, capitals, spaced out, 24 to 28 px after the group before
        and 10 to 12 px between cards of one group. Row titles 15.5 to 16 px, one or two quiet lines under them. Session minutes are a
        pill. What Spotter changed is one card a change: what kind, old and new, one reason, one quiet button. Readable in all 8 themes
 body   the figure, the verdict and all four bars sit above the bar at the bottom of a 390x844 phone; nothing guesses the future;
        the readiness rows say what's true and each opens its own editor
 week   done, today, moved, coming up and rest each look like what they are
 small  the dumbbell weights open right under Dumbbells; the finish map and the two small maps wear the muscle colours you chose
 sizes  four screens: nothing cut, nothing sideways"""
import os as _os, sys, re; _T=_os.path.dirname(_os.path.abspath(__file__)); sys.path.insert(0,_T)
_want=(sys.argv[1].split(',') if len(sys.argv)>1 else []); sys.argv=[sys.argv[0]]
from overhaul_checks import E,J,new,log,HOME,WED
from screens_checks import fresh
from playwright.sync_api import sync_playwright
bad=[]
def ok(c,m):
    print(('PASS ' if c else 'FAIL ')+m)
    if not c: bad.append(m[:90])
OUT=_os.path.join(_T,'out'); _os.makedirs(OUT,exist_ok=True)
def shot(pg,n): pg.screenshot(path=_os.path.join(OUT,f'ch_{n}.png'))
PAGES=[('Weekly Plan',"(ui.trainTab='plan',go('plan'),1)"),('Extra Workouts',"(ui.trainTab='try',go('plan'),1)"),('Exercises',"(ui.trainTab='lib',go('plan'),1)"),('Body',"(ui.healthTab='body',go('progress'),1)"),('Progress',"(ui.healthTab='progress',go('progress'),1)"),('Nutrition',"(ui.healthTab='fuel',go('progress'),1)"),('Fitness Profile',"(openPage('profile'),1)"),('Equipment',"(openPage('loadouts'),1)")]
HEADS="""(()=>{ const out={h:[],gap:[],in:[],row:[],sub:[]}, vis=e=>e.getClientRects().length, R=e=>e.getBoundingClientRect(), S0=[...document.querySelectorAll('#main .sct')].filter(vis);
  for(const s of S0){ const h=s.querySelector('.sch h2'), c=getComputedStyle(h), fs=parseFloat(c.fontSize); out.h.push([h.textContent.trim(),fs,c.textTransform,+(parseFloat(c.letterSpacing)/fs).toFixed(3),!!h.closest('.card')]);
    const p=s.previousElementSibling; if(p&&p.classList.contains('sct')) out.gap.push(Math.round(R(s).top-R(p).bottom));
    for(const b of s.querySelectorAll(':scope>.card,:scope>.dcds>.dcd,:scope>.apl>.apc')){ const q=b.previousElementSibling; if(q&&(q.classList.contains('card')||q.classList.contains('dcd'))) out.in.push(Math.round(R(b).top-R(q).bottom)); } }
  for(const r of document.querySelectorAll('#main .prow')){ if(!vis(r)) continue; const b=r.querySelector('.zi b'), m=r.querySelector('.zi small'); out.row.push([parseFloat(getComputedStyle(b).fontSize),+getComputedStyle(b).fontWeight,parseFloat(getComputedStyle(r).paddingTop)]); if(m) out.sub.push([parseFloat(getComputedStyle(m).fontSize),Math.round(R(m).height/parseFloat(getComputedStyle(m).lineHeight)),m.textContent]); }
  return out; })()"""
# how readable a colour is on what's behind it, both as the browser paints them
RATIO="""(sel=>{ const cv=document.createElement('canvas').getContext('2d',{willReadFrequently:true}); cv.canvas.width=cv.canvas.height=1; const px=(...L)=>{ cv.clearRect(0,0,1,1); for(const c of L){ cv.fillStyle=c; cv.fillRect(0,0,1,1); } return [...cv.getImageData(0,0,1,1).data].slice(0,3); }, lum=a=>{ const f=a.map(v=>{ v/=255; return v<=.03928? v/12.92: ((v+.055)/1.055)**2.4; }); return .2126*f[0]+.7152*f[1]+.0722*f[2]; };
  let w=99; for(const e of document.querySelectorAll(sel)){ if(!e.getClientRects().length) continue; const bg=[]; for(let q=e;q;q=q.parentElement){ const c=getComputedStyle(q).backgroundColor; if(!/, 0\\)$|\\/ 0\\)$|transparent/.test(c)) bg.unshift(c); } const a=lum(px(...bg)), b=lum(px(...bg,getComputedStyle(e).color)); w=Math.min(w,(Math.max(a,b)+.05)/(Math.min(a,b)+.05)); } return +w.toFixed(2); })"""
def heads(b):
    print('--- names above their cards'); ctx,pg,errs=fresh(b); E(pg,"(S.dayx[todayISO()]={type:'full'},GENV++,persist(),1)")
    for n,js in PAGES:
        E(pg,js); pg.wait_for_timeout(350)
        if n=='Equipment':
            # its category names are buttons that open and close, in the same small capitals, each on one line with its count
            e=J(pg,"[...document.querySelectorAll('#main .eqh button')].map(b=>{ const c=getComputedStyle(b), s=b.querySelector('span'), Y=q=>s.querySelector(q).getBoundingClientRect(); return [s.textContent,parseFloat(c.fontSize),c.textTransform,Math.abs(Y('b').top-Y('em').top)<6&&Y('b').height<24?1:2,Math.round(b.getBoundingClientRect().height),!!b.closest('.card')]; })")
            ok(len(e)==9 and all(12<=x[1]<=13 and x[2]=='uppercase' and x[3]==1 and x[4]>=44 and not x[5] and re.search(r' · \d+ selected$',x[0]) for x in e),f"{n}: nine category names with their counts, on the page itself, one line each {[x for x in e if x[3]!=1][:2]}"); continue
        q=J(pg,HEADS); w=[h for h in q['h'] if not(12<=h[1]<=13 and h[2]=='uppercase' and .07<=h[3]<=.09 and not h[4])]
        ok(q['h'] and not w and all(24<=g<=28 for g in q['gap']) and all(10<=g<=12 for g in q['in']),f"{n}: {[h[0][:26] for h in q['h']][:8]}, {sorted(set(q['gap']))} px apart, {sorted(set(q['in']))} px inside {w[:2]}")
        r=[x for x in q['row'] if not(15.5<=x[0]<=16 and x[1]>=600 and 14<=x[2]<=16)]; s=[x for x in q['sub'] if x[0]!=13 or x[1]>2]
        if q['row']: ok(not r and not s,f"  {len(q['row'])} rows: a title and a quiet line {r[:2]} {s[:2]}")
        if n=='Extra Workouts': t=[x.inner_text() for x in pg.query_selector_all('#main .prow .mpill')]; ok(len(t)==len(pg.query_selector_all('#main .prow')) and all(re.fullmatch(r'\d+ min',x) for x in t),f"  minutes in a pill on every session {t[:4]}")
    print('--- what Spotter changed'); r=J(pg,"""(()=>{ const u=[{kind:'move',from:'goblet_squat',to:'bulgarian_split_squat',fromName:'Goblet squat',toName:'Bulgarian split squat',did:'25 lb × 17',why:'x',keep:'goblet_squat'}]; return autopilotReceipt? 1: 0; })()"""); E(pg,"(ui.healthTab='progress',go('progress'),1)"); pg.wait_for_timeout(300); shot(pg,'handled')
    a=J(pg,"""[...document.querySelectorAll('.apcard .apc')].map(c=>({p:c.querySelector('.appl').textContent,s:(c.querySelector('.rcl s')||{}).textContent,line:c.querySelector('.rcl s')?getComputedStyle(c.querySelector('.rcl s')).textDecorationLine:'',b:c.querySelector('.rcl b').textContent,why:c.querySelectorAll('small').length,btn:[...c.querySelectorAll('.btn')].map(x=>x.textContent+(x.classList.contains('ghost')?'':'!')),gap:c.querySelector('.btn')?Math.round(c.querySelector('.btn').getBoundingClientRect().top-c.querySelector('small').getBoundingClientRect().bottom):99,h:c.closest('.sct').querySelector('h2').textContent}))""")
    ok(a and all(x['p'] in('Step up','Auto-balance') and x['why']==1 and len(x['btn'])<=1 and x['gap']>=8 and not any('!' in y for y in x['btn']) and (not x['s'] or x['line']=='line-through') for x in a) and pg.inner_text('.apcard .aph')=='Automatic Plan Updates',f"one card a change: kind, old, new, one reason, one quiet button {a}")
    print('--- readable in every theme'); L=J(pg,"Object.keys(LOOKS.theme)"); low={}
    for n,js in (PAGES[0],PAGES[1],PAGES[3],PAGES[4]):
        E(pg,js); pg.wait_for_timeout(250)
        for t in L:
            E(pg,f"(applyLook(Object.assign(look(),{{theme:'{t}'}})),1)"); pg.wait_for_timeout(260); v=pg.evaluate(RATIO+"('#main .sch h2,#main .sch p,#main .prow small,#main .prow b,#main .mpill,#main .dpill,#main .dgs i,#main .dmin,#main .st-rest span,#main .st-missed b,#main .appl,#main .apc small,#main .rcl s,#main .hw4 small')")
            if v<4.5: low[f'{n}/{t}']=v
    ok(not low,f"names, quiet lines and pills are at least 4.5 to 1 in all {len(L)} themes {low}"); ok(not errs,f'no errors {errs[:2]}'); ctx.close()
def body(b):
    print('--- Body on one screen'); ctx,pg,errs=fresh(b); pg.click('.tab[data-go=progress]'); pg.wait_for_timeout(1200); shot(pg,'body')
    q=J(pg,"""(()=>{ const R=s=>document.querySelector(s).getBoundingClientRect(), L=[...document.querySelectorAll('.hw4 li')], r=L.map(e=>e.getBoundingClientRect()); return {st:Math.round(R('.hstage').height),n:L.map(e=>[e.querySelector('span').textContent,e.querySelector('small').textContent]),last:Math.round(Math.max(...r.map(x=>x.bottom))),nav:Math.round(R('.tabbar').top),two:r[0].top===r[1].top&&r[2].top===r[3].top&&r[2].top>r[0].top&&r[0].left===r[2].left,all:document.documentElement.scrollHeight,care:R('.care').bottom+scrollY,t:document.querySelector('.hcap').textContent}; })()""")
    ok(300<=q['st']<=330 and q['last']<q['nav'],f"the figure ({q['st']} px), the verdict and four bars all above the bottom bar: {q['last']} of {q['nav']}"); ok(q['two'] and [x[0] for x in q['n']]==['Push','Pull','Legs','Core'] and all(re.fullmatch(r'\d+/\d+',x[1]) for x in q['n']) and re.search('balanced|lighter',q['t']),f"two by two {q['n']}"); ok(q['care']<=844*1.25,f"it all ends {q['care']/844:.2f} screens down")
    t=pg.inner_text('#main'); ok('headed' not in t and 'Projection' not in t and not pg.query_selector('#main input[type=range]') and pg.evaluate("typeof window.projectBody")=='undefined','no forecast, no slider')
    print('--- the readiness rows'); rows=lambda: [x.inner_text().split('\n') for x in pg.query_selector_all('.care .prow')]
    def put(js): E(pg,"(()=>{ "+js+" GENV++; persist(); go('today'); ui.healthTab='body'; go('progress'); return 1; })()"); pg.wait_for_timeout(300); return {r[0]:r[1] for r in rows()}
    a=put("S.prof.life=5; S.prof.tight=[]; S.prof.limits=[]; S.prof.mob={};"); ok(a['Tight spots & limits']=='No joint limits' and a['Mobility Check']=='Not checked yet' and re.match(r'5/10 · \w',a['Daily activity level']),f"nothing set {a}")
    b2=put("S.prof.tight=['hams']; S.prof.mob=Object.fromEntries(Object.keys(POS).map((k,i)=>[k,i?'ok':'tight']));" if J(pg,"!!TIGHT.hams") else "S.prof.tight=[Object.keys(TIGHT)[0]]; S.prof.mob=Object.fromEntries(Object.keys(POS).map((k,i)=>[k,i?'ok':'tight']));"); ok(b2['Tight spots & limits']==J(pg,"TIGHT[S.prof.tight[0]].n") and re.fullmatch(r'3/3 checked · Bending over: tight',b2['Mobility Check']),f"set {b2}")
    for i,(want,js) in enumerate([('how active is a normal day|daily activity|normal day',None),('tight spots and limits',None),('bending over',None)]):
        pg.click(f'.care .prow:nth-child({i+1})'); pg.wait_for_timeout(450); s=pg.inner_text('#sheet').lower(); ok(re.search(want,s),f"row {i+1} opens its own editor: {s.split(chr(10))[0]!r}")
        if i==1: k=pg.query_selector('#sheet .chip[aria-pressed=false]'); v=k.get_attribute('data-v'); k.click(); pg.wait_for_timeout(300); ok(v in J(pg,"[...S.prof.tight,...S.prof.limits]") and 'Tight spots and limits' in pg.inner_text('#sheet'),f"  a tap is saved and the sheet stays ({v})")
        E(pg,"(closeAll(),1)"); pg.wait_for_timeout(250)
    pg.click('.care .prow:last-child'); pg.wait_for_timeout(400); ok(J(pg,"ui.view")=='profile' and pg.inner_text('.backb').strip()=='Health','and the last one leads to your measurements, with the way back'); ok(not errs,f'no errors {errs[:2]}'); ctx.close()
CARD="""(k=>{ const e=document.querySelector('.dcd.st-'+k); if(!e) return null; const c=getComputedStyle(e), b=e.querySelector('.dmn>b'), p=e.querySelector('.dpill'); return {h:Math.round(e.getBoundingClientRect().height),bd:c.borderTopColor+' '+c.borderTopStyle,bg:c.backgroundImage.slice(0,40),sh:c.boxShadow,t:e.innerText.replace(/\\n+/g,' | '),pill:p&&p.textContent,line:b?getComputedStyle(b).textDecorationLine:''}; })"""
def week(b):
    print('--- a card a day'); ctx,pg,errs=fresh(b); E(pg,"(S.dayx[todayISO()]={type:'full'},GENV++,persist(),ui.trainTab='plan',go('plan'),1)"); pg.wait_for_timeout(400); shot(pg,'week'); C={k:pg.evaluate(CARD+f"('{k}')") for k in ('done','missed','now','next','rest')}
    ok(all(C.values()) and not pg.query_selector('.card .dcd') and len(pg.query_selector_all('.dcd'))==7,f"seven cards on the page itself, five kinds"); h=pg.inner_text('.wkc .sch h2'); ok(re.fullmatch(r'THIS WEEK · DEC 14–20 · \d OF \d DONE',h) and pg.eval_on_selector('.wkc .sch h2','e=>e.getClientRects().length')==1,f'one line above them: {h}')
    v=J(pg,"(()=>{ const x=document.createElement('i'); document.body.append(x); const f=c=>{ x.style.color=c; return getComputedStyle(x).color; }, o={a:f('color-mix(in srgb,var(--accent) 78%,transparent)'),g:f('color-mix(in srgb,var(--good) 26%,var(--edge))')}; x.remove(); return o; })()")
    ok(C['done']['pill']=='Done' and pg.query_selector('.st-done .dpill .ic') and C['done']['bd'].startswith(v['g']) and 'gradient' in C['done']['bg'],f"done: a tick, a pill and a soft green tint {C['done']['t']!r}")
    ok(C['now']['pill']=='Today' and C['now']['bd'].startswith(v['a']) and C['now']['sh'].count('px')>4 and re.search(r'\d+ min · \d+ sets',C['now']['t']) and not pg.query_selector('.dcd .btn.go'),f"today: the theme's own border and glow {C['now']['t']!r}")
    ok(re.match(r'Moved → ',C['missed']['pill'] or '') and C['missed']['line']=='line-through' and C['missed']['h']<=56,f"moved: one slim row, {C['missed']['h']} px {C['missed']['t']!r}"); ok(re.search(r'~\d+ min',C['next']['t']) and not C['next']['pill'] and C['next']['sh']=='none',f"coming up: plain, with its minutes {C['next']['t']!r}"); ok(C['rest']['h']<=42 and 'dashed' in C['rest']['bd'] and re.search(r'^\w{3} \d+ · Rest$',C['rest']['t']),f"rest: slim and faint, {C['rest']['h']} px {C['rest']['t']!r}")
    pg.click('.st-next .dhd'); pg.wait_for_timeout(300); ok(pg.query_selector('.st-next.open .wbody'),'a tap opens the day in place'); pg.click('.st-next .dhd'); pg.wait_for_timeout(200)
    pg.click('.st-missed .dhd'); pg.wait_for_timeout(300); ok('Missed.' in pg.inner_text('.st-missed .dwhy'),f"and a moved day says why {pg.inner_text('.st-missed .dwhy')!r}"); pg.click('.st-missed .dhd'); pg.wait_for_timeout(200)
    E(pg,"(()=>{ const d=todayISO(), it=work(itemsFor(d))[0], p=prog(d); setLog(d,it,0,{r:8,w:0,pr:8}); p.d[it.id]=1; persist(); go('plan'); return 1; })()"); pg.wait_for_timeout(400); c=pg.evaluate(CARD+"('now')"); ok(c and re.search(r'1 of \d+ sets done',c['t']) and pg.query_selector('.st-now .dft .lbar'),f"under way: how far along it is, and a bar {c and c['t']!r}")
    E(pg,"(S.prof.dow=[0,2,4],S.prof.days=3,S.progress={},S.gen={},S.dayx={},S.missed={},GENV++,persist(),go('plan'),1)"); pg.wait_for_timeout(300); ok(len(pg.query_selector_all('.dcd'))==7 and not errs,f'a week with nothing logged draws too {errs[:2]}'); ctx.close()
def small(b):
    print('--- dumbbell weights'); ctx,pg,errs=fresh(b); E(pg,"(openPage('loadouts'),1)"); pg.wait_for_timeout(400); ok(J(pg,"$('#sheet').hidden") and not pg.query_selector('#main .dbw'),'closed to begin with'); pg.click('#main .eqr[data-v=db]'); pg.wait_for_timeout(500); shot(pg,'dumbbells')
    q=J(pg,"(()=>{ const R=e=>e.getBoundingClientRect(), s=$('#sheet .shin'), L=[...document.querySelectorAll('#main .eqr')].map(e=>e.querySelector('b').textContent); return [L[0],L[1],$('#sheet h2').textContent,document.querySelectorAll('#sheet .dbw').length,Math.round(innerHeight-R($('#sheet .impact')).bottom)]; })()"); ok(q[0]=='Dumbbells' and q[1]=='Kettlebells' and q[2]=='Dumbbells' and q[3]>=20 and abs(q[4])<=1,f"a sheet of its own, with every weight and Done at the bottom {q}")
    n=J(pg,"gearOf(todayISO()).pairs||[]"); pg.click('#sheet .dbw[data-v="30"]'); pg.wait_for_timeout(300); o=not J(pg,"$('#sheet').hidden"); pg.click('#sheet .impact .btn'); pg.wait_for_timeout(400); t=pg.inner_text('#main .eqr[data-v=db]'); ok(o and '30' in t,f"a tap adds a weight, the sheet stays open, and the row says so {t!r}")
    print('--- every map in the colours you chose'); PAL=J(pg,"Object.keys(LOOKS.heatPalette)"); FILL="(h=>{ const e=document.createElement('div'); e.innerHTML=h; document.body.append(e); const s=new Set([...e.querySelectorAll('.bodysvg *')].map(x=>getComputedStyle(x).fill)); e.remove(); return [...s]; })"
    HX="(()=>{ const e=document.createElement('i'); document.body.append(e); const o=[1,2,3,4].map(k=>{ e.style.color='var(--heat-'+k+')'; return getComputedStyle(e).color; }); e.remove(); return o; })()"
    got={}
    for p in PAL:
        E(pg,f"(applyLook(Object.assign(look(),{{heatPalette:'{p}'}})),1)"); got[p]=(set(J(pg,FILL+"(bodySVG({chest:1,quads:.02},1))")),J(pg,HX))
    ok(len({tuple(v[1]) for v in got.values()})==len(PAL) and all(any(x in v[0] for x in v[1]) for v in got.values()),f"all {len(PAL)} sets of colours reach the flat map")
    E(pg,"(applyLook(look()),1)")
    F="(()=>{ const hx=c=>{ const x=document.createElement('canvas').getContext('2d',{willReadFrequently:true}); x.fillStyle=c; x.fillRect(0,0,1,1); return [...x.getImageData(0,0,1,1).data].slice(0,3); }, L=[...document.querySelectorAll('%s .bodysvg [data-m],%s .bodysvg path,%s .bodysvg ellipse')], H=[1,2,3,4].map(k=>hx(getComputedStyle(document.body).getPropertyValue('--heat-'+k)||'#000')); return {fills:[...new Set(L.map(e=>getComputedStyle(e).fill))].map(hx),heat:H,html:L.length}; })()"
    E(pg,"(S.dayx[todayISO()]={type:'full'},GENV++,1)"); log(pg,'2026-12-16'); E(pg,"(delete S.progress[todayISO()].fin,persist(),ui.date=todayISO(),ui.live=ui.date,ui.ovr=null,ui.active='fin',go('today'),1)"); pg.wait_for_timeout(900)
    m=pg.query_selector('#ses .bodysvg'); ok(bool(m),'the finish has its small map'); 
    if m:
        a=J(pg,F.replace('%s','#ses')); shot(pg,'finish'); hot=[c for c in a['fills'] if max(c)-min(c)>70]; near=lambda c,H: any(all(min(H[i][k],H[i+1][k])-6<=c[k]<=max(H[i][k],H[i+1][k])+6 for k in range(3)) for i in range(3)) or min(sum(abs(c[k]-h[k]) for k in range(3)) for h in H)<20
        ok(hot and all(near(c,a['heat']) for c in hot),f"each worked muscle on it is one of the four heat colours or between two {hot[:4]}")
        E(pg,"(applyLook(Object.assign(look(),{heatPalette:'glacier-pulse'})),go('today'),1)"); pg.wait_for_timeout(300); c=J(pg,F.replace('%s','#ses')); ok(c['heat']!=a['heat'] and [x for x in c['fills'] if max(x)-min(x)>70]!=hot,'and it changes with them')
    blue=lambda L: bool(L) and all(c[2]>c[0] for c in L); hot=lambda a: [c for c in a['fills'] if max(c)-min(c)>70]
    for n,js,sel in (('the muscle page',"openMuscle('chest')",'#sheet'),('a rolling guide',"openGuide(Object.keys(EX).find(k=>EX[k].hm&&/foam/i.test(EX[k].name)))",'#sheet')):
        E(pg,f"(closeAll(),{js},1)"); pg.wait_for_timeout(500); h=hot(J(pg,F.replace('%s',sel))); ok(blue(h),f"{n} follows too: Glacier Pulse {h[:3]}")
    ok(not errs,f'no errors {errs[:2]}'); ctx.close()
CUT="""[...document.querySelectorAll('#main :is(.dcd,.apc,.prow,.hw4 li,.sch h2,.sch p,.slot,.mpill,.dpill,.appl)')].filter(e=>e.getClientRects().length&&(e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).display!=='inline'||e.getBoundingClientRect().right>innerWidth+.5)).map(e=>e.className+':'+e.textContent.trim().slice(0,30))"""
def sizes(b):
    print('--- four screens')
    for w,h in ((320,640),(390,844),(844,390),(1280,800)):
        ctx,pg,errs=fresh(b,w,h); E(pg,"(S.dayx[todayISO()]={type:'full'},GENV++,persist(),1)"); out=[]
        for n,js in PAGES:
            E(pg,js); pg.wait_for_timeout(250); c=J(pg,CUT); s=J(pg,"document.documentElement.scrollWidth-innerWidth"); out+=[f'{n}: {x}' for x in c]; out+=([f'{n} scrolls sideways {s}'] if s>0 else [])
        ok(not out and not errs,f"{w}x{h}: nothing cut, nothing sideways {out[:4]} {errs[:2]}"); ctx.close()
if __name__=='__main__':
    with sync_playwright() as p:
        b=p.chromium.launch(args=['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader'])
        for k in ('heads','body','week','small','sizes'):
            if not _want or k in _want: globals()[k](b)
        b.close()
    print('ALL PASS' if not bad else f'{len(bad)} FAILED: {bad}'); sys.exit(bool(bad))
