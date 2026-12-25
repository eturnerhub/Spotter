"""Home as the one place a workout starts, the lineup you swipe, the Menu as a tab, and the week's dots (Dec 24, third pass).
python3 tests/launchpad_checks.py [home,start,menu,back,week,copy,sizes]   (all of them by default)
 home   no food line under the workout when Diet is a swipe away; the lineup slides between the parts of the workout, by finger or
        by tapping a pill, without ever turning the Workout and Diet card, and nothing under it moves by a pixel
 start  opening or reloading always lands on Home with Continue on the card; the X does too; nothing on Train or Health starts one;
        the Menu and Equipment take you back where you were
 menu   a tab like the others; every row opens a full page at its top, with the same bar that stays put and hides what's under it
 back   the phone's own back swipe does what the back button does, two pages deep, and never leaves the app; fast taps too
 week   one bordered section around seven separate cards; a day's dot means the same thing on Home (twice) and on Train
 copy   what the banner says about the weight; the dumbbell on the Equipment button
 sizes  four screens: nothing cut, nothing sideways"""
import os as _os, sys, re; _T=_os.path.dirname(_os.path.abspath(__file__)); sys.path.insert(0,_T)
_want=(sys.argv[1].split(',') if len(sys.argv)>1 else []); sys.argv=[sys.argv[0]]
from overhaul_checks import E,J
from screens_checks import fresh
from chapters_checks import RATIO
from playwright.sync_api import sync_playwright
bad=[]
def ok(c,m):
    print(('PASS ' if c else 'FAIL ')+m)
    if not c: bad.append(m[:90])
OUT=_os.path.join(_T,'out'); _os.makedirs(OUT,exist_ok=True)
def shot(pg,n): pg.screenshot(path=_os.path.join(OUT,f'lp_{n}.png'))
FULL="(S.dayx[todayISO()]={type:'full'},GENV++,persist(),go('today'),1)"
SET1="(()=>{ const d=todayISO(), it=work(itemsFor(d))[0], p=prog(d); setLog(d,it,0,{r:8,w:0,pr:8}); p.d[it.id]=1; persist(); render(); return 1; })()"
LU="(()=>{ const R=s=>document.querySelector(s).getBoundingClientRect(), tr=$('.ltrack'), on=$('.wtab.on'), p=[...document.querySelectorAll('.lpane')]; return {h:R('.wdeck').height,vh:R('.lvp').height,top:R('.hweek').top+scrollY,on:on.dataset.v,at:+tr.dataset.at,seen:(p.find(x=>!x.inert)||{dataset:{}}).dataset.ph,x:Math.round(p[+tr.dataset.at].getBoundingClientRect().left-R('.lvp').left),tab:$('.hdeck').dataset.tab,first:p.map(x=>Math.round(x.querySelector('li').getBoundingClientRect().top-R('.lvp').top)),full:p.map(x=>Math.round(x.getBoundingClientRect().height)),n:p.map(x=>x.querySelectorAll('li').length)}; })()"
def swipe(pg,sel,dx,dy=0,steps=8,hold=0):
    b=pg.query_selector(sel).bounding_box(); x=b['x']+b['width']*(.8 if dx<0 else .2); y=b['y']+b['height']*.5; pg.mouse.move(x,y); pg.mouse.down()
    for i in range(1,steps+1): pg.mouse.move(x+dx*i/steps,y+dy*i/steps); pg.wait_for_timeout(12)
    if hold: pg.wait_for_timeout(hold)
    pg.mouse.up()
SESUP="!!($('#ses')&&!$('#ses').hidden)"
def home(b):
    print('--- food, said once'); ctx,pg,errs=fresh(b); E(pg,"(S.prof.dietMode='full',1)"); E(pg,FULL); pg.wait_for_timeout(400)
    ok(J(pg,"appView().focus")=='both' and not pg.query_selector('.fuelst') and 'protein' not in J(pg,"[...document.querySelectorAll('.tview>*:not(.hdeck)')].map(e=>e.textContent).join(' ').toLowerCase()"),'both: no food line under the workout'); ok('kcal est.' in pg.inner_text('.hhero .hst'),"the workout's own estimate is still on its card")
    E(pg,"(setAppFocus('lifting_light_fuel'),persist(),go('today'),1)"); pg.wait_for_timeout(300); ok(len(pg.query_selector_all('.fuelst'))==1 and len(pg.query_selector_all('.hdt'))==0,'lifting, light on food: one line, since there is no Diet side there'); E(pg,"(setAppFocus('both'),persist(),go('today'),1)"); pg.wait_for_timeout(300)
    print('--- the lineup'); pg.query_selector('.wdeck').scroll_into_view_if_needed(); a=J(pg,LU); ph=[x.get_attribute('data-v') for x in pg.query_selector_all('.wtab')]; ok(ph==['warm','main','cardio','cool'] and a['on']=='main' and a['seen']=='main',f"four parts, on Lifting {a['n']}"); H=[a]
    ok(len(set(a['full']))==1 and len(set(a['first']))==1 and a['first'][0]<=6,f"every part is as tall as the tallest, with its rows at the top {a['full']} {a['first']}")
    swipe(pg,'.lvp',-200); on=J(pg,"$('.wtab.on').dataset.v"); pg.wait_for_timeout(350); c=J(pg,LU); H.append(c); ok(on=='cardio' and c['seen']=='cardio' and c['x']==0,f"a swipe left: Cardio, its pill lit the moment you let go ({on}, resting at {c['x']})"); ok(c['tab']=='workout','and the card above is still Workout'); shot(pg,'lineup')
    swipe(pg,'.lvp',-200); pg.wait_for_timeout(300); H.append(J(pg,LU)); swipe(pg,'.lvp',-200); pg.wait_for_timeout(300); e=J(pg,LU); H.append(e); ok(H[-2]['on']=='cool' and e['on']=='cool' and e['x']==0 and e['tab']=='workout','on to Cool-down, and one more stays there')
    for k in range(3): swipe(pg,'.lvp',200); pg.wait_for_timeout(300); H.append(J(pg,LU))
    ok([x['on'] for x in H[-3:]]==['cardio','main','warm'] and all(x['tab']=='workout' for x in H),f"and back to the start {[x['on'] for x in H[-3:]]}")
    swipe(pg,'.lvp',-200); pg.wait_for_timeout(300); swipe(pg,'.lvp',-40,hold=400); pg.wait_for_timeout(300); s=J(pg,LU); ok(s['on']=='main' and s['x']==0,'a small nudge goes back to where it was'); swipe(pg,'.lvp',-30,120); pg.wait_for_timeout(250); ok(J(pg,LU)['on']=='main','up and down is for the page')
    ok(pg.query_selector('#sheet:not([hidden])') is None,'and a swipe never opens a move')
    for p in ph: pg.click(f'.wtab[data-v={p}]'); q=J(pg,"$('.wtab.on').dataset.v"); pg.wait_for_timeout(320); x=J(pg,LU); H.append(x); ok(q==p and x['seen']==p and x['x']==0,f'tap {p}: there') if x['seen']!=p or x['x'] else None
    ok(len({x['h'] for x in H})==1 and len({x['vh'] for x in H})==1 and len({x['top'] for x in H})==1,f"nothing moved: height {sorted({x['h'] for x in H})}, This week at {sorted({x['top'] for x in H})}, over {len(H)} looks")
    tr=J(pg,"(c=>[c.transitionDuration,c.transitionTimingFunction])(getComputedStyle($('.ltrack')))"); ok(tr==['0.22s','cubic-bezier(0.22, 1, 0.36, 1)'] and J(pg,"getComputedStyle($('.lvp')).touchAction")=='pan-y',f'{tr}'); pg.click('.lpane:not([inert]) .mvr'); pg.wait_for_timeout(400); ok(pg.query_selector('#sheet:not([hidden])'),'a tap still opens the move'); E(pg,"(closeAll(),1)")
    swipe(pg,'.hdeck-vp',-220); pg.wait_for_timeout(500); d=J(pg,"[$('.hdeck').dataset.tab,ui.wph||'main']"); ok(d[0]=='diet','and the card above still swipes to Diet by itself'); E(pg,"(ui.homeTab='workout',render(),1)")
    print('--- more than five moves'); E(pg,"(()=>{ const d=todayISO(), A=itemsFor(d), m=A.filter(x=>phaseOf(x)==='main'), ks=['push_up','goblet_squat','db_curl','plank','glute_bridge','db_row','lunge'].filter(k=>EX[k]&&!m.some(x=>x.ex===k)); (S.extra[d]=S.extra[d]||[]).push(...ks.slice(0,Math.max(2,8-m.length)).map(newItem)); GENV++; persist(); go('today'); return 1; })()"); pg.wait_for_timeout(300); pg.query_selector('.wdeck').scroll_into_view_if_needed(); m=J(pg,"(()=>{ const p=$('.lpane.more'); if(!p) return null; const L=[...p.querySelectorAll('li')], b=p.getBoundingClientRect(); return {n:L.length,shown:L.filter(x=>x.getBoundingClientRect().bottom<=b.bottom+2).length,h:Math.round(b.height),scroll:p.scrollHeight>p.clientHeight+20,fade:getComputedStyle(p).maskImage.slice(0,15)}; })()")
    ok(m and m['n']>5 and 4<=m['shown']<=6 and m['scroll'] and 'linear' in m['fade'],f"five show and the rest scroll inside {m}"); E(pg,"(()=>{ const p=$('.lpane.more'); p.scrollTop=1e4; return 1; })()"); pg.wait_for_timeout(200); ok(J(pg,"getComputedStyle($('.lpane.more')).maskImage")=='none','the fade goes at the last one'); ok(not errs,f'no errors {errs[:2]}'); ctx.close()
def start(b):
    print('--- Home is where a workout starts'); ctx,pg,errs=fresh(b); E(pg,FULL); pg.wait_for_timeout(300); T=J(pg,"setsOf(work(itemsFor(todayISO())))"); go=lambda: pg.inner_text('#main [data-act=start]')
    ok(go()=='Start workout' and not J(pg,SESUP),'Start workout'); pg.click('#main [data-act=start]'); pg.wait_for_timeout(900); ok(J(pg,SESUP),'a tap opens it'); E(pg,SET1); pg.wait_for_timeout(300)
    pg.click('#ses .s-x'); pg.wait_for_timeout(800); ok(not J(pg,SESUP) and J(pg,'ui.view')=='today' and go()==f'Continue, 1 of {T} sets',f"X: saved, on Home, {go()!r}"); shot(pg,'continue')
    for how in ('reload','from the Menu','from the middle of it'):
        if how=='from the Menu': pg.click('.tab[data-go=menu]'); pg.wait_for_timeout(200); pg.click('#main [data-v=prefs]'); pg.wait_for_timeout(200)
        if how=='from the middle of it': pg.click('#main [data-act=start]'); pg.wait_for_timeout(900)
        pg.reload(); pg.wait_for_timeout(600); ok(not J(pg,SESUP) and J(pg,'[ui.view,ui.nav.length,scrollY]')==['today',0,0] and go()==f'Continue, 1 of {T} sets' and pg.get_attribute('.tab[data-go=today]','aria-current')=='page',f"reload ({how}): Home, {go()!r}")
    for v in ('plan','progress','menu','today'): pg.click(f'.tab[data-go={v}]'); pg.wait_for_timeout(250); (None if not J(pg,SESUP) else ok(False,f'{v} opened the workout'))
    ok(not J(pg,SESUP),'round every tab and back: it never opens itself')
    print('--- nowhere else'); BTN="[...document.querySelectorAll('#main button')].filter(e=>e.getClientRects().length).map(e=>[e.dataset.act||'',e.textContent.trim()]).filter(x=>/^(start|golive|trainstart|reopen)$/.test(x[0])||/^(Start|Continue|Resume)\\b/.test(x[1])||/\\bContinue$/.test(x[1]))"
    for n,js in (('Weekly plan',"(ui.trainTab='plan',go('plan'),1)"),('Switch it up',"(ui.trainTab='try',go('plan'),1)"),('Exercises',"(ui.trainTab='lib',go('plan'),1)"),('Body',"(ui.healthTab='body',go('progress'),1)"),('Progress',"(ui.healthTab='progress',go('progress'),1)"),('Fuel',"(ui.healthTab='fuel',go('progress'),1)")):
        E(pg,js); pg.wait_for_timeout(300); q=J(pg,BTN); ok(q==[] and not pg.query_selector('.trbar'),f'{n}: nothing starts a workout {q}')
    E(pg,"(ui.trainTab='plan',go('plan'),1)"); pg.wait_for_timeout(300); t=pg.inner_text('.st-now'); ok(re.search(r'today',t,re.I) and f'1 of {T} sets done' in t,f"today's card still says how far along it is {t!r}")
    for s in ('.st-now .dhd','.st-next .dhd','.st-done .dhd'): pg.click(s); pg.wait_for_timeout(250); (ok(False,f'{s} opened the workout') if J(pg,SESUP) or J(pg,'ui.view')!='plan' else None)
    ok(J(pg,'ui.view')=='plan' and len(J(pg,BTN))==0,'tapping a day opens it in place, and that is all')
    print('--- settings in the middle of a workout'); pg.click('.tab[data-go=today]'); pg.wait_for_timeout(250); pg.click('#main [data-act=start]'); pg.wait_for_timeout(900); pg.click('#ses .s-gear'); pg.wait_for_timeout(500); pg.click('#sheet .eqo:not(.on)') if pg.query_selector('#sheet .eqo:not(.on)') else None; pg.wait_for_timeout(200); pg.click('#sheet [data-act=equse]'); pg.wait_for_timeout(600); ok(J(pg,SESUP),'Equipment inside the workout: back in the workout, where you were'); pg.click('#ses .s-x'); pg.wait_for_timeout(700)
    pg.click('.tab[data-go=menu]'); pg.wait_for_timeout(200); pg.click('#main [data-v=loadouts]'); pg.wait_for_timeout(300); pg.click('.slot.wide'); pg.wait_for_timeout(200); pg.click('.dbpick button:has-text("30")'); pg.wait_for_timeout(300); pg.click('.pgbar .backb'); pg.wait_for_timeout(300); ok(J(pg,'ui.view')=='menu' and not J(pg,SESUP),'Equipment from the Menu: back to the Menu'); E(pg,"(go('today'),openPage('loadouts'),1)"); pg.wait_for_timeout(300); pg.click('.pgbar .backb'); pg.wait_for_timeout(300); ok(J(pg,'ui.view')=='today' and not J(pg,SESUP) and go().startswith('Continue'),'from Home: back to Home, with Continue'); ok(not errs,f'no errors {errs[:2]}')
    print('--- the stopwatch'); pg.click('#main [data-act=start]'); pg.wait_for_timeout(700); E(pg,"(()=>{ const p=prog(todayISO()), id=curItem(itemsFor(todayISO()),p).id; p.xt={c:id,at:Date.now()-65000,t:{}}; persist(); return 1; })()"); pg.reload(); pg.wait_for_timeout(600); x=J(pg,"S.progress[todayISO()].xt"); ok(x['c']=='' and 64<=list(x['t'].values())[-1]<=68,f"closed in the middle of a set: it waits where it was, about 65 seconds {x['t']}"); ctx.close()
PAGES={'loadouts':'Equipment & Loadouts','sched':'Weekly Schedule & Mode','focus':'Focus & Variety','profile':'Fitness Profile','safety':'Limits, Age & Adaptive Modes','looks':'Appearance & Unlocks','prefs':'Display & Coaching Preferences','data':'Data, Backups & Restore','about':'About & Wellness Disclaimer'}
BAR="""(()=>{ const h=$('.pgbar'), b=h.getBoundingClientRect(), c=getComputedStyle(h), m=/\\/ ([\\d.]+)\\)/.exec(c.backgroundColor)||/rgba\\([^)]*, ([\\d.]+)\\)/.exec(c.backgroundColor); let on=0,n=0; for(let x=3;x<innerWidth-3;x+=14) for(let y=1;y<b.bottom-1;y+=7){ n++; const e=document.elementFromPoint(x,y); if(e&&(e===h||h.contains(e))) on++; } return {top:Math.round(b.top),l:Math.round(b.left),r:Math.round(innerWidth-b.right),h:Math.round(b.height),pos:c.position,solid:m?+m[1]:1,blur:(c.backdropFilter||c.webkitBackdropFilter).slice(0,5),all:on===n,back:$('.pgbar .backb').innerText.trim(),t:$('.pgbar h1').innerText.replace(/\\s+/g,' ').trim(),y:scrollY,n:document.querySelectorAll('#main h1').length}; })()"""
def menu(b):
    print('--- the Menu is a tab'); ctx,pg,errs=fresh(b); pg.click('.tab[data-go=menu]'); pg.wait_for_timeout(350); shot(pg,'menu'); q=J(pg,"({v:ui.view,main:$('#main').contains($('[data-act=page]')),dr:!!document.querySelector('.drawer,#drawer,.drpan'),bar:$('.tabbar').getBoundingClientRect().bottom===innerHeight,cur:[...document.querySelectorAll('.tab')].filter(e=>e.getAttribute('aria-current')==='page').map(e=>e.textContent.trim()),c:getComputedStyle($('.tab[data-go=menu]')).color,o:getComputedStyle($('.tab[data-go=today]')).color,sheet:$('#sheet').hidden})")
    ok(q['v']=='menu' and q['main'] and not q['dr'] and q['bar'] and q['cur']==['Menu'] and q['c']!=q['o'] and q['sheet'],f"a full page, the tabs stay, Menu is lit, no drawer {q['cur']}"); h=[x.inner_text() for x in pg.query_selector_all('#main .sch h2')]; ok(len(h)==3 and J(pg,"[...document.querySelectorAll('#main .sch')].every(e=>!e.closest('.card'))"),f'its rows in named groups {h}')
    rows=J(pg,"[...document.querySelectorAll('#main [data-act=page]')].map(e=>[e.dataset.v,e.querySelector('b').textContent])"); ok(dict(rows)==PAGES,f'{len(rows)} rows')
    print('--- every row, the same page'); pg.set_viewport_size(dict(width=390,height=560))
    for v,t in PAGES.items():
        E(pg,"(go('menu'),1)"); pg.wait_for_timeout(150); pg.mouse.wheel(0,900); pg.wait_for_timeout(120); pg.click(f'#main [data-v={v}]'); pg.wait_for_timeout(420); y0=J(pg,'ui.nav[0].top'); a=J(pg,BAR); E(pg,"(scrollTo(0,260),1)"); pg.wait_for_timeout(120); s=J(pg,BAR)
        ok(a['t']==t and a['back']=='Menu' and a['y']==0 and a['n']==1 and all(x['top']==0 and x['l']<=0 and x['r']<=0 and x['pos']=='sticky' and x['solid']>=.9 and x['all'] for x in (a,s)) and a['blur']=='blur(' and J(pg,"$('#sheet').hidden") and J(pg,"$('.tabbar').getBoundingClientRect().bottom===innerHeight"),f"{t}: from {y0}px down, opens at the top; the bar stays, {a['h']}px, nothing shows through") 
        pg.click('.pgbar .backb'); pg.wait_for_timeout(200); r=J(pg,'[ui.view,scrollY]'); (None if r[0]=='menu' and abs(r[1]-y0)<=2 else ok(False,f'{t}: back to the Menu where you left it {r} {y0}'))
    pg.set_viewport_size(dict(width=390,height=844))
    print('--- pages that change the plan'); sv=lambda: pg.evaluate("JSON.parse(localStorage['ethan-workout-v1']).prof")
    for v,sel,k in (('sched','[data-act=adow][data-v="5"]','dow'),('focus','[data-act=pdvar]:not([aria-pressed=true])','variety'),('safety','[data-act=adaptset][data-v=seated]','adapt')):
        E(pg,f"(go('menu'),openPage('{v}'),1)"); pg.wait_for_timeout(350); was=sv().get(k); g=J(pg,"(()=>{ const i=$('#main>.impact').getBoundingClientRect(), t=$('.tabbar').getBoundingClientRect(), d=$('#main>.impact .btn.mint').getBoundingClientRect(); return [Math.round(i.bottom-t.top),d.bottom<=t.top+1,Math.round(i.top)]; })()"); pg.click(f'#main {sel}'); pg.wait_for_timeout(1300); im=pg.inner_text('#main .imp').replace('\n',' '); shot(pg,'page_'+v); mid=sv().get(k); now=J(pg,f'S.prof.{k}'); pg.click('#main>.impact .btn.mint'); pg.wait_for_timeout(500); aft=sv().get(k)
        ok(abs(g[0])<=1 and g[1] and 'Undo' in im and mid==was and now!=was and aft==now and J(pg,'ui.view')=='menu' and 'Plan updated' in pg.inner_text('#toast'),f"{v}: pinned above the tabs, says what it does ({im[:70]!r}), saved when you leave"); pg.click('#toast [data-act=undo-toast]'); pg.wait_for_timeout(400); ok(sv().get(k)==was,'  and one tap takes it back')
    print('--- one deeper'); 
    for v,sel,t,bk in (('profile','[data-q=sleep]','Sleep on most nights','Profile'),('focus','[data-act=lifeopen]','Your daily life','Focus'),('safety','[data-q=limits]','Go easy on','Limits'),('data','[data-act=bkopen]','Restore a backup','Backups'),('loadouts','[data-act=lonew]','New equipment set','Equipment')):
        E(pg,f"(go('menu'),openPage('{v}'),1)"); pg.wait_for_timeout(300); pg.click(f'#main {sel}'); pg.wait_for_timeout(350); a=J(pg,BAR); ok(a['t']==t or v=='safety' and a['back']==bk and True,f"{a['t']!r}: a page too, back says {a['back']}") if a['back']==bk and J(pg,"$('#sheet').hidden") else ok(False,f'{v}: {a}'); pg.click('.pgbar .backb'); pg.wait_for_timeout(250); (None if J(pg,'ui.view')==v else ok(False,f'{v}: back went to {J(pg,"ui.view")}'))
    E(pg,"(go('menu'),openPage('profile'),1)"); pg.wait_for_timeout(300); pg.click('#main [data-q=sleep]'); pg.wait_for_timeout(300); pg.click('#main .opt:not(.on)'); pg.wait_for_timeout(300); ok(J(pg,'ui.view')=='profile' and 'Sleep' in pg.inner_text('#toast'),'picking an answer saves it and goes back')
    E(pg,"(go('menu'),openPage('safety'),1)"); pg.wait_for_timeout(300); pg.click('#main [data-q=limits]'); pg.wait_for_timeout(300); pg.click('#main .opt'); pg.wait_for_timeout(300); pg.click('#main>.impact .btn.mint'); pg.wait_for_timeout(300); r=J(pg,"[ui.view,!!EDIT,S.prof.limits.length]"); ok(r==['safety',True,1] and len(sv()['limits'])==0,f'a joint picked one page deeper is part of the same draft {r}'); pg.click('.pgbar .backb'); pg.wait_for_timeout(400); ok(J(pg,"[ui.view,!!EDIT]")==['menu',False] and len(sv()['limits'])==1,'and saved with it')
    print('--- readable in every theme'); low={}; TH=J(pg,"Object.keys(LOOKS.theme)")
    for v in ('sched','safety','data',''):
        E(pg,f"(go('menu'),{f"openPage('{v}')," if v else ''}1)"); pg.wait_for_timeout(300)
        for t in TH:
            E(pg,f"(applyLook(Object.assign(look(),{{theme:'{t}'}})),1)"); pg.wait_for_timeout(260); x=pg.evaluate(RATIO+"('.pgbar h1,.pgbar .backb,#main .imi,#main .sch h2,#main .sch p,#main .prow b,#main .prow small,#main .pgc .note,#main .tgl small,#main .setl small,.tab span,.tab')")
            if x<4.5: low[f'{v}/{t}']=x
    E(pg,"(applyLook(look()),1)"); ok(not low,f"the bar, the names and the quiet lines are at least 4.5 to 1 in all {len(TH)} themes {low}")
    print('--- the quick ones stay sheets'); E(pg,FULL); 
    for js in ("openTodayAdj(todayISO())","openActivityLogger(todayISO())","openEquip(todayISO())"): E(pg,f"({js},1)"); pg.wait_for_timeout(250); (None if J(pg,"!$('#sheet').hidden&&ui.view==='today'") else ok(False,js)); E(pg,"(closeAll(),1)")
    ok(J(pg,"$('#sheet').hidden"),'Adjust today, Log activity and Equipment on Home'); ok(not errs,f'no errors {errs[:2]}'); ctx.close()
def back(b):
    print("--- the phone's back swipe"); ctx,pg,errs=fresh(b); V=lambda: J(pg,'[ui.view,ui.nav.length,!!$("#main h1")]'); hb=lambda: (pg.evaluate("history.back()"),pg.wait_for_timeout(350))
    pg.click('.tab[data-go=menu]'); pg.wait_for_timeout(200)
    for v in PAGES: 
        pg.click(f'#main [data-v={v}]'); pg.wait_for_timeout(250); a=V(); hb(); r=V(); (None if a[0]==v and r==['menu',0,True] else ok(False,f'{v}: {a} then {r}'))
    ok(V()==['menu',0,True],'from every page, back to the Menu'); pg.click('#main [data-v=profile]'); pg.wait_for_timeout(250); E(pg,"(scrollTo(0,900),1)"); pg.click('#main [data-q=sleep]'); pg.wait_for_timeout(300); d=V(); y=J(pg,'scrollY'); hb(); m=V(); y2=J(pg,'scrollY'); hb(); ok(d[:2]==['sub',2] and y==0 and m[:2]==['profile',1] and y2>300 and V()[:2]==['menu',0],f'two deep: one step at a time, to where you were {d} {m} {y2}')
    pg.click('.tab[data-go=plan]'); pg.wait_for_timeout(200); E(pg,"(ui.trainTab='plan',render(),1)"); pg.click('#main [data-act=editplan]'); pg.wait_for_timeout(350); ok(pg.inner_text('.pgbar .backb').strip()=='Train' and pg.inner_text('.pgbar h1')=='Weekly Schedule & Mode' and pg.get_attribute('.tab[data-go=plan]','aria-current')=='page','Edit plan on Train: the same page, and back says Train'); pg.click('#main [data-act=adow][data-v="5"]'); pg.wait_for_timeout(200); hb(); ok(V()[:2]==['plan',0] and 'Plan updated' in pg.inner_text('#toast'),'the back swipe goes to Train, and keeps what you changed'); pg.click('#toast [data-act=undo-toast]'); pg.wait_for_timeout(200)
    pg.evaluate("history.forward()"); pg.wait_for_timeout(350); ok(V()[0]=='sched','forward opens it again'); hb(); 
    print('--- fast taps'); E(pg,"(()=>{ go('menu'); openPage('sched'); go('today'); openPage('loadouts'); pageBack(); go('menu'); openPage('focus'); return 1; })()"); pg.wait_for_timeout(900); r=J(pg,'[ui.view,ui.nav.map(x=>x.v),history.state.v,history.state.nav.map(x=>x.v),NAV.p]'); ok(r==['focus',['menu'],'focus',['menu'],1],f'seven changes at once and the history still matches {r}'); hb(); ok(V()[:2]==['menu',0],'back: the Menu')
    for i in range(12): E(pg,"(openPage('prefs'),pageBack(),openPage('about'),go('menu'),1)")
    pg.wait_for_timeout(1200); r=J(pg,'[ui.view,ui.nav.length,NAV.p,history.state.nav.length]'); ok(r==['menu',0,0,0] and pg.url.startswith('file:'),f'forty eight more, and still in the app {r}')
    print('--- with something on top'); pg.click('#main [data-v=profile]'); pg.wait_for_timeout(250); pg.click('.tab[data-go=today]'); pg.wait_for_timeout(300); E(pg,FULL); pg.wait_for_timeout(200); E(pg,"(openPage('loadouts'),1)"); pg.wait_for_timeout(250); hb(); ok(V()[:2]==['today',0],'Home, page, back'); ok(not errs,f'no errors {errs[:2]}'); ctx.close()
DOTS="""(()=>{ const C=e=>{ const c=getComputedStyle(e); return c.borderTopWidth!=='0px'&&c.borderTopStyle!=='none'? 'ring': c.backgroundColor; }; const k=e=>{ const i=e.querySelector('.sdot'); return i? [i.className.replace(/.*s-/,''),C(i)]: ['rest','']; }; return %s; })()"""
def week(b):
    print('--- one section, seven cards'); ctx,pg,errs=fresh(b); E(pg,FULL); E(pg,"(ui.trainTab='plan',go('plan'),1)"); pg.wait_for_timeout(400); shot(pg,'week')
    q=J(pg,"(()=>{ const w=$('.wkc'), c=getComputedStyle(w), d=[...w.querySelectorAll('.dcds>.dcd')], r=d.map(e=>e.getBoundingClientRect()), h=w.querySelector('.sch').getBoundingClientRect(), b=w.getBoundingClientRect(); return {n:d.length,all:document.querySelectorAll('.dcd').length,in:d.every(e=>w.contains(e)),bw:c.borderTopWidth+c.borderTopStyle+c.borderLeftWidth,rad:c.borderTopLeftRadius,pad:[c.paddingLeft,c.paddingRight,c.paddingBottom],gaps:r.slice(1).map((x,i)=>Math.round(x.top-r[i].bottom)),head:h.top>b.top&&h.bottom<=r[0].top,h:w.querySelector('.sch').innerText,boxes:document.querySelectorAll('#main .wkc').length}; })()"); go=J(pg,"(go('today'),getComputedStyle($('.hhero')).borderTopLeftRadius)")
    ok(q['n']==q['all']==7 and q['in'] and q['boxes']==1 and q['bw']=='1pxsolid1px' and q['rad']==go and all(12<=float(x[:-2])<=14 for x in q['pad']),f"one border around all seven, {q['rad']} against {go} on Home, {q['pad']}"); ok(all(8<=g<=10 for g in q['gaps']),f"and the days still apart {q['gaps']}"); ok(q['head'] and re.fullmatch(r'THIS WEEK · DEC 14–20 · \d OF \d DONE',q['h']),f"its name at the top, inside {q['h']}")
    print('--- the same dot everywhere')
    S1="(()=>{ const ws=wkStart(todayISO()); return 1; })()"
    CASES=[('as it is',S1),('moved to a rest day and done there, not every set',"(()=>{ const d=addD(todayISO(),-1); S.progress={}; S.gen={}; S.dayx={}; S.missed={}; S.bonus={}; GENV++; const y=addD(wkStart(todayISO()),0), it=itemsFor(d); S.dayx[d]={type:'full'}; GENV++; const L=work(itemsFor(d)), p=prog(d); setLog(d,L[0],0,{r:8,w:20,pr:8}); p.d[L[0].id]=1; p.n='Full body'; p.t=13; GENV++; persist(); return 1; })()"),('today under way',"(S.dayx[todayISO()]={type:'full'},GENV++,"+SET1+")"),('today finished',"(()=>{ const d=todayISO(), p=prog(d); for(const it of itemsFor(d)) p.d[it.id]=it.sets; p.fin=Date.now(); persist(); return 1; })()")]
    for n,js in CASES:
        E(pg,js); E(pg,"(go('today'),1)"); pg.wait_for_timeout(300); a=J(pg,DOTS%"[...document.querySelectorAll('.dchip')].map(e=>{ const on=e.classList.contains('on'); return k(e).concat(on); })"); h=J(pg,DOTS%"[...document.querySelectorAll('.hwd')].map(k)"); E(pg,"(ui.trainTab='plan',go('plan'),1)"); pg.wait_for_timeout(250); t=J(pg,"[...document.querySelectorAll('.dcd')].map(e=>({done:'done',now:'now',missed:'moved',next:'plan',rest:'rest'})[/st-(\\w+)/.exec(e.className)[1]])")
        ok(len(a)==len(h)==len(t)==7 and [x[0] for x in a]==[x[0] for x in h]==t and all(x[2] or x[1]==y[1] for x,y in zip(a,h)),f"{n}: {t}"); 
        if n.startswith('moved'): ok(t[1]=='done','  the day it was made up on is done')
    v=J(pg,"(()=>{ const x=document.createElement('i'); document.body.append(x); const f=c=>{ x.style.color=c; return getComputedStyle(x).color; }, o=[f('var(--good)'),f('var(--accent)')]; x.remove(); return o; })()"); E(pg,"(S.progress={},S.gen={},S.missed={},GENV++,1)"); E(pg,FULL); pg.wait_for_timeout(300); E(pg,"(()=>{ const d=addD(todayISO(),-2), it=work(itemsFor(d))[0], p=prog(d); setLog(d,it,0,{r:8,w:0,pr:8}); p.d[it.id]=1; p.fin=1; p.n='Upper'; persist(); render(); return 1; })()"); pg.wait_for_timeout(200); h=dict(J(pg,DOTS%"[...document.querySelectorAll('.hwd')].map(k)")); ok(h.get('done')==v[0] and h.get('now')==v[1] and h.get('moved')=='ring' and h.get('plan') not in (None,'ring',v[0],v[1]) and h.get('rest','')=='',f"done is green, today the theme's own colour, moved a ring, to come is quiet {h}"); ok(not errs,f'no errors {errs[:2]}'); ctx.close()
def copy(b):
    print('--- what goes up next'); ctx,pg,errs=fresh(b)
    say=lambda js: J(pg,"(()=>{ const f=(L)=>{ const items=L, more=L.length; return `${L.every(x=>+x.wt>0)}`; }; "+js+" })()")
    W=[]
    for bw in (1,0):
        E(pg,"(()=>{ S.progress={}; S.gen={}; S.dayx={}; S.missed={}; const g=S.gear.sets[S.gear.def]; "+("g.has={bw:1}; g.db=[]; g.one=[]; g.icon='bw'; g.name='Bodyweight';" if bw else "g.has={db:1,bench:1}; g.db=[5,8,10,12,15,20,25,30,35,40]; g.one=[]; g.icon='home'; g.name='Home';")+" S.since='2026-10-01'; GENV++; persist(); return 1; })()")
        seen=set()
        for back_ in (14,7): E(pg,"(()=>{ for(let i=0;i<5;i++){ const d=addD(todayISO(),-%d+i); if(!planOf(d).L) continue; const p=prog(d); for(const it of itemsFor(d)){ if(phaseOf(it)!=='main') continue; for(let s=0;s<it.sets;s++) setLog(d,it,s,{r:Math.max(1,(it.reps||10)-1),w:+it.wt||0,pr:it.reps||10,s:it.sec||0}); p.d[it.id]=it.sets; } p.fin=1; p.n='W'; } GENV++; persist(); return 1; })()"%back_)
        w=J(pg,"[0,1,2,3,4,5,6,7,8,9].map(i=>addD(todayISO(),i)).filter(d=>planOf(d).L).map(d=>[(planOf(d).L.why||[]).find(t=>/ask/.test(t))||'',itemsFor(d).filter(x=>x.pg&&x.pg[0]==='more').map(x=>+x.wt||0)]).filter(x=>x[0])"); W+=[(bw,x) for x in w]
    for bw,(t,ws) in W[:12]: ok(('the weight goes up next' in t)==(bool(ws) and all(x>0 for x in ws)) and re.search(r'(the weight|the target) goes up next\.$',t),f"{'bodyweight' if bw else 'dumbbells'}: {t!r} {ws}")
    ok(any(bw and 'the target goes up next' in x[0] for bw,x in W),f'a bodyweight set is never told its weight goes up ({len(W)} banners read)')
    print('--- the Equipment button'); E(pg,"(()=>{ const g=S.gear.sets[S.gear.def]; g.icon='bw'; g.name='Bodyweight'; GENV++; persist(); return 1; })()"); E(pg,FULL); pg.wait_for_timeout(300); i=J(pg,"(()=>{ const P=q=>[...document.querySelectorAll(q+' .ic path')].map(e=>e.getAttribute('d')).join(); return [P('.hbtn[data-act=gearpick]'),P('.hbtn[data-act=actopen]'),IC.db,$('.hbtn[data-act=gearpick]').innerText]; })()"); ok(i[0]==i[2] and i[0]!=i[1] and 'Bodyweight' in i[3],f"a dumbbell, even with Bodyweight in use {i[3]!r}"); shot(pg,'bodyweight'); ok(not errs,f'no errors {errs[:2]}'); ctx.close()
CUT="""[...document.querySelectorAll('#main :is(.dcd,.prow,.prow b,.prow small,.sch h2,.sch p,.pgbar,.pgbar h1,.pgbar .backb,.wtab,.wtab b,.wname,.wrx,.chip,.opt,.bopt,.seg button,.tgl b,.tgl small,.setl,.imp,.impact .btn,.hbtn b,.hbtn small)')].filter(e=>e.getClientRects().length&&!e.closest('[inert],[aria-hidden=true]')&&getComputedStyle(e).display!=='inline'&&(e.scrollWidth>e.clientWidth+1||e.getBoundingClientRect().right>innerWidth+.5)).map(e=>e.className+':'+e.textContent.trim().slice(0,30))"""
def sizes(b):
    print('--- four screens')
    for w,h in ((320,640),(390,844),(844,390),(1280,800)):
        ctx,pg,errs=fresh(b,w,h); E(pg,FULL); out=[]
        L=[('Home',"(go('today'),1)"),('Weekly plan',"(ui.trainTab='plan',go('plan'),1)"),('Menu',"(go('menu'),1)")]+[(t,f"(go('menu'),openPage('{v}'),1)") for v,t in PAGES.items()]+[('Life',"(go('menu'),openPage('focus'),openLife(),1)"),('Joints',"(go('menu'),openPage('safety'),openPQ('limits'),1)"),('Stage',"(go('menu'),openPage('safety'),openLifeStage(),1)"),('Kind',"(go('menu'),openPage('focus'),openKind(),1)"),('Moves',"(go('menu'),openPage('profile'),openPQ('hinge'),1)")]
        for n,js in L:
            E(pg,js); pg.wait_for_timeout(300); c=J(pg,CUT); s=J(pg,"document.documentElement.scrollWidth-innerWidth"); out+=[f'{n}: {x}' for x in c]+([f'{n} scrolls sideways {s}'] if s>0 else [])
            if 'loadouts' in js: pass
            if J(pg,"!!$('.pgbar')"): E(pg,"(scrollTo(0,150),1)"); pg.wait_for_timeout(60); t=J(pg,"[Math.round($('.pgbar').getBoundingClientRect().top),innerWidth>=900?60:0,Math.min(150,document.documentElement.scrollHeight-innerHeight)]"); out+=([f'{n}: bar at {t}'] if t[2]>40 and t[0]!=t[1] else [])
        ok(not out and not errs,f"{w}x{h}: nothing cut, nothing sideways, the bar stays {out[:5]} {errs[:2]}"); ctx.close()
if __name__=='__main__':
    with sync_playwright() as p:
        b=p.chromium.launch(args=['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader'])
        for k in ('home','start','menu','back','week','copy','sizes'):
            if not _want or k in _want: globals()[k](b)
        b.close()
    print('ALL PASS' if not bad else f'{len(bad)} FAILED: {bad}'); sys.exit(bool(bad))
