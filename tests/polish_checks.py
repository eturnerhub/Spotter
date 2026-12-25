"""The polish pass of Dec 24: colours that move with the card, one place for the done tick, and a muscle map with its own colours.
python3 tests/polish_checks.py [swipe,ticks,heat]   (all of them by default)
 swipe  a real drag, a tap on a pill and a pick from the list: data-phase and data-state change in the same instant, the header says
        the new part, and nothing drawn in a part's colour takes longer than 280 ms or waits first
 ticks  a finished move has its green tick on the pill's top left corner whether you're on it or not, nothing inside the pill
        changes, and the number is the move's own place in "Lifting 2 of 3"
 heat   the theme and the muscle map's colours are two choices: changing one leaves the other; Classic Ember and Smooth Lush
        Glow are the defaults; every stop stands out on the map's backdrop, dark and light"""
import os as _os, sys, re; _T=_os.path.dirname(_os.path.abspath(__file__)); sys.path.insert(0,_T)
_want=(sys.argv[1].split(',') if len(sys.argv)>1 else []); sys.argv=[sys.argv[0]]
from overhaul_checks import E,J,new,log,HOME,WED,go,P
from playwright.sync_api import sync_playwright
bad=[]
def ok(c,m):
    print(('PASS ' if c else 'FAIL ')+m)
    if not c: bad.append(m[:90])
OUT=_os.path.join(_T,'out'); _os.makedirs(OUT,exist_ok=True)
def shot(pg,n): pg.screenshot(path=_os.path.join(OUT,f'po_{n}.png'))
LIFT=[{'id':'push01','ex':'push_up','sets':2,'reps':10,'wt':'bw'},{'id':'yrai01','ex':'prone_y_raise','sets':2,'reps':10,'wt':'bw'},{'id':'sqat01','ex':'goblet_squat','sets':2,'reps':10,'wt':'25'}]
# on a move, with everything before it done
def at(pg,i,done=True): E(pg,"(()=>{ const d=ui.date,p=prog(d),I=itemsFor(d); T=null; stopRest(true); delete p.xt; p.d={}; p.l={}; for(let k=0;k<I.length;k++) if(k<%d||(k===%d&&%s)) p.d[I[k].id]=I[k].sets; persist(); ui.active=I[%d].id; ui.edit=null; ui.logv=null; render(); return 1; })()"%(i,i,'true' if done else 'false',i)); pg.wait_for_timeout(900)
IDX="JSON.parse(JSON.stringify({ids:itemsFor(ui.date).map(x=>x.id),ph:itemsFor(ui.date).map(phaseOf),n:SES_A}))"
# what the screen says right after the app has handled the event, then each frame until it settles
REC="""(()=>{ const s=document.querySelector('#ses'), snap=()=>({t:performance.now()-window.__t0,phase:s.dataset.phase,state:s.dataset.state,lab:(document.querySelector('#ssec span')||{}).textContent,wash:getComputedStyle(s,'::before').color,head:getComputedStyle(document.querySelector('#ssec')).color,act:SES_A,mv:!!document.querySelector('#ses .pane.drag')});
  window.__snap=snap; window.__f=[]; for(const k of ['pointerup','click']) document.addEventListener(k,()=>{ if(window.__arm!==k) return; window.__arm=''; window.__t0=performance.now(); window.__f=[snap()]; const q=()=>{ window.__f.push(snap()); if(performance.now()-window.__t0<1100) requestAnimationFrame(q); }; requestAnimationFrame(q); }); return 1; })()"""
def drag(pg,dx,steps=9):
    b=pg.query_selector(P+'.sxc').bounding_box(); x=b['x']+b['width']*(.8 if dx<0 else .2); y=b['y']+b['height']*.5
    pg.mouse.move(x,y); pg.mouse.down()
    for k in range(1,steps+1): pg.mouse.move(x+dx*k/steps,y); pg.wait_for_timeout(14)
    before=J(pg,"({phase:document.querySelector('#ses').dataset.phase,moved:document.querySelector('#ses .pane.drag')?1:0})"); pg.mouse.up(); return before
def frames(pg): pg.wait_for_timeout(1300); return pg.evaluate("window.__f")
WANT={'warm':'warmup','main':'lifting','cardio':'cardio','cool':'cooldown'}; NAME={'warm':'Warm-up','main':'Lifting','cardio':'Cardio','cool':'Cool-down'}
def judge(f,ph,what):
    a=f[0]; end=f[-1]; tc=next((x['t'] for x in f if x['wash']==end['wash'] and x['head']==end['head']),9e9); tm=next((x['t'] for x in f if x['t']>0 and not x['mv']),9e9)
    ok(a['phase']==WANT[ph] and a['lab']==NAME[ph] and a['state']==end['state'],f"{what}: {a['phase']} ({a['state']}) and \"{a['lab']}\" in the same instant, {a['t']:.0f} ms after")
    ok(all(x['phase']==WANT[ph] and x['lab']==NAME[ph] for x in f),'  and it never flickers back'); return tc,tm
def swipe(b):
    print('--- the colours go with the card'); ctx,pg,errs=new(b,None); E(pg,HOME); go(pg,LIFT); E(pg,REC); I=J(pg,IDX); ph=I['ph']; cut=[i for i in range(1,len(ph)) if ph[i]!=ph[i-1]]; ok([ph[i] for i in cut]==['main','cardio','cool'],f"a day with all four parts {ph}")
    for i in cut:
        at(pg,i-1); w=pg.query_selector(P+'.sxc').bounding_box()['width']; pg.evaluate("window.__arm='pointerup'"); q=drag(pg,-w*.5); f=frames(pg); ok(q['moved']==1 and q['phase']==WANT[ph[i-1]],f"{ph[i-1]} to {ph[i]}: while the finger is down nothing has changed yet"); tc,tm=judge(f,ph[i],'  let go'); ok(tc<=max(tm,220)+190,f"  the last colour lands {tc:.0f} ms after letting go; the card lands at {tm:.0f} ms")
        ok(J(pg,'SES_A')==I['ids'][i],'  and that move is on')
    i=cut[1]; w=pg.query_selector(P+'.sxc').bounding_box()['width']; at(pg,i); pg.evaluate("window.__arm='pointerup'"); drag(pg,w*.5); f=frames(pg); judge(f,ph[i-1],'back the other way')
    at(pg,i); q0=J(pg,"document.querySelector('#ses').dataset.phase"); pg.evaluate("window.__arm='pointerup'"); drag(pg,-14,3); pg.wait_for_timeout(500); ok(J(pg,"document.querySelector('#ses').dataset.phase")==q0 and J(pg,'SES_A')==I['ids'][i],'a drag that is let go early changes nothing')
    print('--- taps'); i=cut[0]; at(pg,i-1); pg.wait_for_timeout(600); pg.evaluate("window.__arm='click'"); pg.click(f"#ses .xsp[data-id='{I['ids'][i]}']"); judge(frames(pg),ph[i],'the pill beside it')
    at(pg,cut[0]-1); pg.wait_for_timeout(200); pg.evaluate("window.__arm='click'"); E(pg,"document.querySelector('#ses .xt[data-id=\"%s\"]').click(),1"%I['ids'][cut[2]]); judge(frames(pg),'cool','a pill further along')
    at(pg,cut[1]-1,True); pg.click('#ses .s-grab'); pg.wait_for_timeout(600); pg.evaluate("window.__arm='click'"); pg.click(f"#wq [data-act=wqgo][data-id='{I['ids'][cut[1]]}']"); f=frames(pg); ok(f[0]['phase']=='cardio' and f[0]['lab']=='Cardio','a pick from the pulled-down list')
    print('--- one quick fade'); tr="""(()=>{ const out=[], ms=x=>/ms$/.test(x)? parseFloat(x): parseFloat(x)*1000, COL=/color|shadow|background|border|stroke|fill|^all$/; let n=0; for(const e of [document.querySelector('#ses'),...document.querySelectorAll('#ses *')]){ if(e.closest('.peek,.tm-fin,.tm-go,.tm-done,.cele')) continue; for(const ps of ['','::before','::after']){ const c=getComputedStyle(e,ps||null); if(ps&&c.content==='none') continue; const P=c.transitionProperty.split(', '), D=c.transitionDuration.split(', '), W=c.transitionDelay.split(', '); P.forEach((p,i)=>{ const d=ms(D[i%D.length]), w=ms(W[i%W.length]); if(!d) return; if(COL.test(p)||(p==='opacity'&&(e.id==='ses'||e.classList.contains('sxh')))){ n++; if(d>280||w>0||p==='all') out.push([e.className||e.tagName,ps,p,d,w]); } }); } } return {n,out}; })()"""
    for i,nm in ((cut[0],'Start waiting'),(cut[0],'at work')):
        at(pg,i,False)
        if nm=='at work': pg.click(P+'[data-act=begin]'); pg.wait_for_timeout(600)
        r=J(pg,tr); ok(r['n']>15 and not r['out'],f"{nm}: {r['n']} colours that ease, all within 280 ms with no wait {r['out'][:3]}")
    s=J(pg,"['#ses::before','.s-sec','.xt.on','.s-prog i','.sxc'].map(q=>{ const [a,b]=q.split('::'), c=getComputedStyle(a==='#ses'?$('#ses'):$('#ses '+(a==='.sxc'?'.pane:not(.peek) ':'')+a),b?'::'+b:null); const i=c.transitionProperty.split(', ').findIndex(p=>/color|shadow/.test(p)); return c.transitionDuration.split(', ')[i]+' '+c.transitionTimingFunction.split(/, (?=c)/)[i]; })"); ok(set(s)=={'0.22s cubic-bezier(0.22, 1, 0.36, 1)'},f"the wash, the header, the pill, the line and the card's edge share one: {s[0]}"); ok(not errs,f'no errors {errs[:2]}'); ctx.close()
    ctx=b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,reduced_motion='reduce'); pg=ctx.new_page(); import overhaul_checks as O; pg.goto(O._U); pg.wait_for_timeout(500); E(pg,O.setup); E(pg,HOME); go(pg,LIFT); E(pg,REC); ph=J(pg,IDX)['ph']; i=[k for k in range(1,len(ph)) if ph[k]!=ph[k-1]][0]; at(pg,i-1); pg.evaluate("window.__arm='pointerup'"); drag(pg,-190); f=frames(pg); ok(f[0]['phase']=='lifting' and f[1]['wash']==f[-1]['wash'] and f[1]['head']==f[-1]['head'],'with reduced motion the colours are simply there'); ctx.close()

PILL="""id=>{ const g=(e)=>{ const c=getComputedStyle(e,'::before'), r=e.getBoundingClientRect(); return {on:e.classList.contains('on'),vis:+getComputedStyle(e).opacity>.5,tick:c.content,top:c.top,left:c.left,size:c.width,bg:c.backgroundColor,op:+c.opacity,w:e.offsetWidth,n:(e.querySelector('.xn')||{}).textContent||'',svg:!!(e.querySelector('.xn svg')),all:e.textContent,x:r.left+parseFloat(c.left),y:r.top+parseFloat(c.top)}; };
  return {big:g(document.querySelector(`#ses .xt[data-id="${id}"]`)),sm:g(document.querySelector(`#ses .xsp[data-id="${id}"]`))}; }"""
def ticks(b):
    print('--- one place for the tick'); ctx,pg,errs=new(b,WED); E(pg,HOME); go(pg,LIFT); I=J(pg,IDX); W=I['ph'].index('main')-1; good=J(pg,"(()=>{ const e=document.createElement('i'); e.style.color='var(--good)'; document.body.append(e); const c=getComputedStyle(e).color; e.remove(); return c; })()")
    for i,nm in ((W,'a warm-up'),(W+1,'a lift'),(len(I['ids'])-1,'a cool-down')):
        at(pg,i,False); a=pg.evaluate(PILL,I['ids'][i])['big']; at(pg,i,True); z=pg.evaluate(PILL,I['ids'][i]); c=z['big']
        ok(a['tick'] in('none','normal') and c['on'] and c['vis'] and '✓' in c['tick'] and c['bg']==good and c['op']==1 and c['top'].startswith('-') and c['left'].startswith('-') and '✓' not in c['all'],f"{nm} you're on, done: a green tick on its top left corner and none beside the name {c['top']} {c['left']} {c['all']!r}")
        ok(a['w']==c['w'] and a['n']==c['n'] and a['svg']==c['svg'],f"  and the pill itself doesn't change: {a['w']} px before and after"); shot(pg,'tick_'+nm.split()[-1])
        ok((z['sm']['top'],z['sm']['left'],z['sm']['size'],z['sm']['bg'])==(c['top'],c['left'],c['size'],c['bg']),'  the same tick, in the same corner, as when you\'re on another move')
        r=J(pg,"(()=>{ const e=document.querySelector('#ses .xt.on'), r=e.getBoundingClientRect(), c=getComputedStyle(e,'::before'), x=r.left+parseFloat(c.left)+parseFloat(c.width)/2, y=r.top+parseFloat(c.top); let clip=[]; for(let p=e.parentElement;p&&p.id!=='ses';p=p.parentElement){ const s=getComputedStyle(p); if(s.overflowY!=='visible'||s.overflowX!=='visible'){ const q=p.getBoundingClientRect(); if(y<q.top||x<q.left) clip.push(p.className); } } const bar=document.querySelector('#ses .s-prog').getBoundingClientRect(); return {clip,y,bar:bar.bottom,x}; })()"); ok(not r['clip'] and r['x']>8 and r['y']>=r['bar']-1,f"  nothing cuts it off {r}")
    print('--- the number is its place in the lifting')
    for k in range(3):
        for d in (False,True):
            at(pg,W+1+k,d); t=J(pg,"[document.querySelector('#ssec').textContent,document.querySelector('#ses .xt.on .xn').textContent,document.querySelector('#ses .xt.on .xl').textContent]"); ok(t[0]==f'Lifting{k+1} of 3' and t[1]==str(k+1),f"{t[2]}{', done' if d else ''}: pill {t[1]}, header {t[0].replace('Lifting','Lifting ')}")
    # the case from the workout: push-ups logged for real, then on to the next one
    at(pg,W+1,False)
    for _ in range(2):
        if pg.query_selector(P+'[data-act=begin]'): pg.click(P+'[data-act=begin]'); pg.wait_for_timeout(200)
        pg.click(P+'[data-act=set]'); pg.wait_for_timeout(300); E(pg,"(ui.celeT&&clearTimeout(ui.celeT),ui.cele=null,stopRest(true),ui.edit=null,render(),1)"); pg.wait_for_timeout(300)
    E(pg,"(ui.active='yrai01',render(),1)"); pg.wait_for_timeout(700); t=J(pg,"[document.querySelector('#ssec').textContent,document.querySelector('#ses .xt.on .xn').textContent,document.querySelector('#ses .xt.on .xl').textContent,[...document.querySelectorAll('#ses .xt')].filter(e=>e.dataset.phase==='lifting').map(e=>e.querySelector('.xn').textContent)]"); ok(t[0]=='Lifting2 of 3' and t[1]=='2' and t[3]==['1','2','3'],f"after logging push-ups: {t}"); shot(pg,'number')
    pg.click('#ses .s-grab'); pg.wait_for_timeout(600); q=J(pg,"[...document.querySelectorAll('#wq .wqr')].filter(r=>r.dataset.phase==='lifting').map(r=>r.querySelector('.wqi').textContent)"); ok([x for x in q if x!='✓']==['2','3'],f"the pulled-down list counts the same way {q}"); ok(not errs,f'no errors {errs[:2]}'); ctx.close()
    for w,h in ((320,640),(844,390)):
        ctx,pg,errs=new(b,WED,w,h); E(pg,HOME); go(pg,LIFT); at(pg,W+1,True); r=J(pg,"(()=>{ const e=document.querySelector('#ses .xt.on'), r=e.getBoundingClientRect(), c=getComputedStyle(e,'::before'), b=document.querySelector('#ses .s-prog').getBoundingClientRect(); return [c.content,Math.round(r.top+parseFloat(c.top)),Math.round(b.bottom),Math.round(r.left)]; })()"); ok('✓' in r[0] and r[1]>=r[2]-2 and r[3]>8,f"{w}x{h}: the tick is whole and under the progress line {r}"); shot(pg,f'tick_{w}'); ctx.close()

LUM="""(()=>{ const L=h=>{ const f=c=>{ c/=255; return c<=.04045? c/12.92: Math.pow((c+.055)/1.055,2.4); }, n=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)); return .2126*f(n[0])+.7152*f(n[1])+.0722*f(n[2]); }; const k=(a,b)=>{ const [x,y]=[L(a),L(b)].sort((p,q)=>q-p); return (x+.05)/(y+.05); };
  const o={}; for(const t in LOOKS.theme) for(const h in LOOKS.heatPalette){ applyLook(Object.assign(look(),{theme:t,heatPalette:h})); const s=getComputedStyle(document.body), g=x=>s.getPropertyValue(x).trim(), hs=[1,2,3,4].map(i=>g('--heat-'+i)); o[t+' '+h]={h:hs,lo:Math.min(...hs.map(x=>k(x,g('--map-in')))),same:hs.map(x=>x.toLowerCase()).join()===[0,.36,.72,1].map(v=>heatHex(v)).join(),up:hs.every((x,i)=>!i||(t==='daylight'? L(x)<L(hs[i-1]): L(x)>L(hs[i-1]))),mix:+(/([0-9.]+)%, #|([0-9.]+)%,\\s*#/.exec(g('--map-bg'))||[0,0])[1]||null,bg:g('--map-bg')}; } applyLook(); return o; })()"""
def heat(b):
    print('--- two choices, not one'); ctx,pg,errs=new(b); E(pg,HOME); AT="Object.assign({},document.body.dataset)"; d=J(pg,AT); ok(d['theme']=='synth-pulse' and d['heat']=='classic-ember' and d['pattern']=='smooth',f"out of the box: Synth Pulse, Classic Ember, Smooth Lush Glow {d}"); ok(J(pg,"[getComputedStyle(document.body,'::before').backgroundImage.includes('radial-gradient'),+getComputedStyle(document.body,'::before').opacity]")==[True,1],'and the lush glow is really there')
    E(pg,"(()=>{ for(const k in LOOK_NEEDS) S.appearance.earned[LOOK_NEEDS[k]]='2026-12-01'; persist(); return 1; })()"); h0=J(pg,"HEAT.c.map(x=>x.join())"); R=[]
    for t in J(pg,"Object.keys(LOOKS.theme)"): E(pg,f"(chooseLook('theme','{t}'),1)"); R.append((t,J(pg,"[S.appearance.heatPalette,document.body.dataset.heat,document.documentElement.dataset.heat,HEAT.c.map(x=>x.join()).join('|')]")))
    ok(all(r[1][:3]==['classic-ember']*3 for r in R) and all(r[1][3]=='|'.join(h0) for r in R if r[0]!='daylight') and [r for r in R if r[0]=='daylight'][0][1][3]!='|'.join(h0),'all 8 themes, one after another: the map stays Classic Ember (Daylight has its own deeper set of it)')
    E(pg,"(chooseLook('theme','warm-forge'),chooseLook('heatPalette','glacier-pulse'),persist(),1)"); pg.reload(); pg.wait_for_timeout(500); ok(J(pg,"[look().theme,look().heatPalette,document.body.dataset.theme,document.body.dataset.heat]")==['warm-forge','glacier-pulse']*2,'a new heat map leaves the theme alone, and both are kept after a reload')
    z=J(pg,"(()=>{ const f=A=>{ const o=JSON.parse(JSON.stringify(S)); o.appearance=A; return sanitize(o).appearance; }; return [f({theme:'warm-forge',ambient:'lush',pattern:'smooth',finish:'satin',earned:{}}),f(undefined),f({heatPalette:'nope'}),f({pattern:'matte'}),f({theme:'daylight',heatPalette:'glacier-pulse'})].map(a=>[a.theme,a.heatPalette,a.pattern]); })()"); ok(z==[['warm-forge','classic-ember','smooth'],['synth-pulse','classic-ember','smooth'],['synth-pulse','classic-ember','smooth'],['synth-pulse','classic-ember','matte'],['daylight','glacier-pulse','smooth']],f"data from before this: Classic Ember and Smooth Lush Glow unless something else was picked {z}")
    c=J(pg,LUM); lo=min(c.items(),key=lambda x:x[1]['lo']); ok(len(c)==40 and lo[1]['lo']>=3 and all(v['same'] and v['up'] for v in c.values()),f"8 themes by 5 heat maps: every stop at least 3 to 1 on the map's backdrop (lowest {lo[1]['lo']:.2f}, {lo[0]}), each a clear step from the last, and the drawing uses the same four"); m=[int(re.search(r'\) (\d+)%|(\d+)%\s*,\s*#',v['bg'].replace('color-mix','cm')).group(1) or 0) if re.search(r'\) (\d+)%',v['bg']) else int(re.search(r'(\d+)%\s*,\s*#[0-9A-Fa-f]{6}\)',v['bg']).group(1)) for v in c.values()]; ok(max(m)<=8,f"no more than {max(m)}% of the theme at the edge of the backdrop")
    print('--- where it shows'); E(pg,"(chooseLook('theme','synth-pulse'),chooseLook('heatPalette','classic-ember'),S.dayx[todayISO()]={type:'full'},GENV++,persist(),go('today'),1)"); pg.wait_for_timeout(400); HX="(sel=>[...document.querySelectorAll(sel)].map(e=>e.style.fill||e.style.background).filter(Boolean))"
    hot=lambda L:[[int(x) for x in re.findall(r'\d+',s)[:3]] for s in L]; a=hot(J(pg,HX+"('.hhero .hbody .mu')")); ok(a and all(x[0]>150 and x[2]<130 and x[0]>x[1] for x in a),'Home\'s small bodies glow in ember'); log(pg,'2026-12-16'); E(pg,"(delete S.progress[todayISO()].fin,persist(),ui.date=todayISO(),ui.live=ui.date,ui.ovr=null,ui.active='fin',go('today'),1)"); pg.wait_for_timeout(600); a=hot(J(pg,HX+"('.rcb .mu,.rcm u')")); ok(len(a)>4 and all(x[0]>150 and x[2]<130 for x in a),'so does the receipt'); E(pg,"(ui.ovr=ui.date,ui.live=null,render(),1)")
    print('--- the locker'); E(pg,"(S.appearance.earned={},S.progress={},GENV++,chooseLook('pattern','smooth'),persist(),openPage('looks',1),1)"); pg.wait_for_timeout(500); H=J(pg,"[...document.querySelectorAll('.lslot')].map(s=>[s.querySelector('h2').textContent,s.querySelector('p').textContent,s.querySelectorAll('.ltile').length,s.querySelectorAll('.ltile.lock').length])"); ok([x[0] for x in H]==['Colors','Section & Logo Colors','Muscle heat map','Background','Card finish'] and not re.search('muscle|heat|map',H[0][1],re.I) and H[2][2:]==[5,3],f"Colors talks about the app only, and the heat map has its own slot {H[:3]}")
    ok(J(pg,"[...document.querySelectorAll('.k-heatPalette .lsh')].map(e=>getComputedStyle(e).backgroundImage).filter((x,i,a)=>a.indexOf(x)===i).length")==5,'five different bars'); sv=pg.evaluate("localStorage['ethan-workout-v1']"); FILL="[...document.querySelectorAll('.lkmap .mu')].map(e=>e.style.fill).join()"; f0=J(pg,FILL); t0=pg.query_selector('.ltile[data-v=plasma-violet]'); t0.scroll_into_view_if_needed(); t0.click(); pg.wait_for_timeout(500); on=J(pg,AT); f1=J(pg,FILL); shot(pg,'try'); tx=pg.inner_text('.ltry')
    ok(on['heat']=='plasma-violet' and on['theme']=='synth-pulse' and f1!=f0 and '0 / 10 workouts' in tx,f"a locked one is tried on live {tx!r}"); pg.wait_for_timeout(5200); ok(J(pg,AT)['heat']=='classic-ember' and J(pg,FILL)==f0 and pg.evaluate("localStorage['ethan-workout-v1']")==sv,'and five seconds later it\'s Ember again, with nothing saved')
    pg.click('.ltile[data-v=glacier-pulse]'); pg.wait_for_timeout(300); pg.locator('.ltile[data-v=daylight]').scroll_into_view_if_needed(); pg.click('.ltile[data-v=daylight]'); pg.wait_for_timeout(300); ok(J(pg,"[S.appearance.theme,S.appearance.heatPalette,document.body.dataset.heat]")==['daylight','glacier-pulse','glacier-pulse'],'picked by hand: Glacier Pulse, then Daylight, and Glacier Pulse stays'); shot(pg,'daylight'); ok(not errs,f'no errors {errs[:2]}'); ctx.close()

RUN={'swipe':swipe,'ticks':ticks,'heat':heat}
if __name__=='__main__':
    with sync_playwright() as p:
        b=p.chromium.launch(args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        for k in (_want or RUN): RUN[k](b)
        b.close()
    print('BAD',bad)
