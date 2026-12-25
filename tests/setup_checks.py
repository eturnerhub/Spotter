"""Setup from the first tap to the first workout, for five people at four sizes: every answer is saved, the plan that comes out fits it, nothing
is cut off or on top of anything else, and a size or age that can't be right is asked for again. Then the food rules those answers set (never
under a safe amount, never less for someone already light), and the life stage sheet. Usage: python3 tests/setup_checks.py"""
import os as _os, sys, json; _T=_os.path.dirname(_os.path.abspath(__file__)); sys.path.insert(0,_T)
from walk import U,E,person,contrast,layout,STILL
from playwright.sync_api import sync_playwright
U=next((a[5:] for a in sys.argv if a.startswith('--at=')),U); bad=[]
def ok(c,m):
    print(('PASS ' if c else 'FAIL ')+m,flush=True)
    if not c: bad.append(m[:90])
def J(pg,c): return json.loads(E(pg,f"JSON.stringify({c})"))
SIZES=[(320,640),(390,844),(844,390),(1280,800)]
su=lambda f,v: f'[data-act=su][data-f={f}][data-v={v}]'
# each person: what they tap or type on each step, and what has to be true of the save afterwards
WHO=[
 ('30, at home, golf, a sore knee',dict(train=[su('pfocus','sports'),su('variety','explorer'),'details.more>summary','[data-act=suspt][data-k=golf]'],start=[su('exp','reg'),su('push','mid'),su('pull','none'),su('jog','ten'),'details.more>summary','[data-act=sumob][data-k=hinge][data-v=tight]'],
   days=['[data-act=sudow][data-d="5"]'],gear=['[data-act=supre][data-v=home]'],body=[('#suname','Alex'),('#sulb','150'),('#suage','30'),('select#susex','f'),'[data-act=subf] >> nth=1','[data-act=sulim][data-v=knee]','details.more>summary','[data-act=sucyc][data-v="1"]']),
  "S.prof.name==='Alex'&&S.body.lb===150&&S.prof.age===30&&S.prof.sex==='f'&&!!S.prof.sports.golf&&S.prof.limits.join()==='knee'&&S.prof.exp==='reg'&&S.prof.pull==='none'&&S.prof.mob.hinge==='tight'&&S.prof.cyc===1&&S.prof.variety==='explorer'&&S.prof.pfocus==='sports'&&S.body.bfm==='pic'&&S.prof.dow.includes(5)"),
 ('types 12, nothing but the floor',dict(start=[su('exp','new')],gear=['[data-act=supre][data-v=bw]'],body=[('#suage','12'),('#sulb','88')]),"S.prof.age===13&&teenOn()&&!calFood()&&S.body.lb===88&&!Object.keys(S.gear.sets[S.gear.def].has).some(k=>k==='db'||k==='barbell')"),
 ('a gym, own split, kilograms',dict(train=['details.more>summary','[data-act=sukind][data-v=custom]'],days=['[data-act=sucday] >> nth=0','[data-act=sucday] >> nth=3'],gear=['[data-act=supre][data-v=gym]'],body=['[data-act=unit][data-v=kg]',('#subcm','188'),('#sulb','210'),('select#susex','m'),'[data-act=suexpbf]',('#suwaist','104')]),"S.unit==='kg'&&S.mode==='custom'&&S.body.hIn===74&&Math.round(S.body.lb*KG)===210&&S.body.bfm==='waist'&&S.body.waistIn===41&&S.week.filter(Boolean).length>=2"),
 ('stretching only, 68, on their feet all day',dict(train=['details.more>summary','[data-act=sukind][data-v=stretch]'],gear=['[data-act=supre][data-v=apt]'],body=[('#suage','68')]),"S.prof.kind==='stretch'&&seniorOn()&&S.prof.age===68"),
 ('24 weeks along',dict(gear=['[data-act=supre][data-v=home]'],body=[('select#susex','f'),('#suage','31'),'details.more>summary','[data-act=sustg][data-v=preg]',('due','')]),"S.prof.stage==='preg'&&pregOn()&&Math.round(lifeStage(todayISO()).wk)===24&&limSet(todayISO()).size>0&&S.prof.eat!=='less'")]
def tap(pg,x):
    if isinstance(x,tuple):
        s,v=x
        if s=='due': s='#sudue'; v=E(pg,"addD(todayISO(),16*7)")
        if s.startswith('select'): pg.select_option(s,v)
        else: pg.fill(s,v); pg.dispatch_event(s,'change'); pg.evaluate("document.activeElement&&document.activeElement.blur()")   # (the browser marks the part of a date you're typing)
    else: pg.locator(x).first.click(timeout=4000)
    pg.wait_for_timeout(90)
def main():
    with sync_playwright() as p:
        b=p.chromium.launch(args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        for w,h in SIZES:
            print(f'--- {w}x{h}')
            for name,ans,want in WHO:
                ctx=b.new_context(viewport={'width':w,'height':h},reduced_motion='reduce'); pg=ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)[:200])); pg.goto(U); pg.wait_for_function("typeof window.__t==='function'"); pg.wait_for_timeout(300); pg.add_style_tag(content=STILL); see={}; dim={}; steps=[]
                for i in range(12):
                    st=E(pg,"ui.setup?SETUP[ui.setup.i]:''"); steps.append(st)
                    try:
                        for x in ans.get(st,[]): tap(pg,x)
                    except Exception as e: see[(st,'could not tap')]=str(e)[:160]; break
                    # the whole step, however long: a screenful at a time
                    H=pg.evaluate("document.documentElement.scrollHeight")
                    for y in range(0,max(1,H-h//2),max(200,h-120)):
                        pg.evaluate("y=>scrollTo(0,y)",y); pg.wait_for_timeout(40)
                        if w<=390:
                            for v,need,pth,t in contrast(pg,'setup '+st): dim[(st,t[:20])]=v
                    for k,pth,a,t in layout(pg): see[(st,k,pth[-70:])]=(a,t)
                    if st=='ready': break
                    pg.click('[data-act=sunext]'); pg.wait_for_timeout(120)
                n=pg.inner_text('.subody') if pg.query_selector('.subody') else ''
                if st=='ready': pg.click('[data-act=sudone]'); pg.wait_for_timeout(450)
                got=E(pg,f"!!({want})") if st=='ready' else None; again=pg.evaluate("1") and E(pg,"(()=>{ const s=sanitize(JSON.parse(localStorage[KEY])); return s.prof.done&&JSON.stringify(s.prof)===JSON.stringify(sanitize(clone(S)).prof)&&JSON.stringify(s.body)===JSON.stringify(sanitize(clone(S)).body); })()") if st=='ready' else None
                home=pg.inner_text('#main') if st=='ready' else ''
                ok(steps[0]=='welcome' and st=='ready' and got and again and not errs,f'{name}: through {len(steps)} steps, every answer saved and still there after a reload {"" if got and again else E(pg,"JSON.stringify([S.prof,S.body])")[:500]} {errs[:1] or ""}')
                ok(not see and not dim,f'  nothing cut off, on top of anything else or hard to read {list(see.items())[:3] or ""} {list(dim.items())[:3] or ""}'); ok('NaN' not in n+home and 'undefined' not in n+home and len(home)>60 and E(pg,"[0,1,2,3,4,5,6].some(i=>itemsFor(addD(todayISO(),i)).length>0)"),'  and there is a plan with exercises in it'); ctx.close()
        print('--- a size or an age that can\'t be right'); ctx=b.new_context(viewport={'width':390,'height':844},reduced_motion='reduce'); pg=ctx.new_page(); pg.goto(U); pg.wait_for_function("typeof window.__t==='function'"); toast=lambda: pg.inner_text('.toast') if pg.query_selector('.toast:not([hidden])') else ''
        E(pg,"(ui.setup.i=SETUP.indexOf('body'),render(),1)"); pics=lambda: pg.eval_on_selector_all('.bpics.su small','e=>e.map(x=>x.textContent).join()'); p0=pics(); tap(pg,('#suname','Sam')); tap(pg,('#sulb','300')); ok(pics()!=p0 and pg.input_value('#suname')=='Sam','setup: the body pictures follow the weight you type, and nothing typed is lost')
        tap(pg,('#sulb','4600')); pg.click('[data-act=sunext]'); pg.wait_for_timeout(150); ok('from 60 to 700 lb' in toast() and E(pg,"SETUP[ui.setup.i]")=='body' and pg.input_value('#sulb')=='4600','setup: 4600 lb is asked for again, instead of being dropped without a word'); tap(pg,('#sulb','460')); pg.select_option('#suft','4'); pg.select_option('#suin','2'); pg.wait_for_timeout(100); pg.click('[data-act=sunext]'); pg.wait_for_timeout(150); pg.click('[data-act=sudone]'); pg.wait_for_timeout(300)
        r=J(pg,"(()=>{ const s=sanitize(JSON.parse(localStorage[KEY])); return [s.body.lb,s.body.hIn]; })()"); ok(r==[460,50],f'460 lb and 4 ft 2 are kept as they are {r}')
        E(pg,"(go('menu'),openPage('profile'))"); pg.wait_for_timeout(200)
        for s,v,say,want in [('#blb','20','from 60 to 700',"S.body.lb===460"),('#blb','72','',"S.body.lb===72"),('#bage','9','13 and up',"S.prof.age===13&&teenOn()"),('#bage','40','',"S.prof.age===40&&!teenOn()")]:
            tap(pg,(s,v)); ok(say in toast() and E(pg,want),f'  Profile: {s[2:]} {v} {"is asked for again" if s=="#blb" and say else "sets Teen Mode" if say else "is saved"}')
        E(pg,"(ui.healthTab='fuel',go('progress'))"); pg.wait_for_timeout(200); pg.fill('#winp','9'); pg.click('[data-act=wlog]'); pg.wait_for_timeout(150); a=toast(); pg.fill('#winp','68'); pg.click('[data-act=wlog]'); pg.wait_for_timeout(150); ok('from 60 to 700' in a and E(pg,"S.body.lb===68&&sanitize(clone(S)).body.lb===68&&sanitize(clone(S)).weighIns.length===1"),'  a weigh-in: the same, and 68 lb stays 68')
        print('--- food that is never too little'); r=J(pg,"""(()=>{ const o={low:[],cut:[],n:0}; Object.assign(S.prof,{eat:'less',dietMode:'full',stage:'',lact:0,teenMode:0}); for(const h of [55,60,66,72,78]) for(const lb of [80,95,120,150,200,300,500]) for(const sex of ['m','f','x','']) for(const age of [18,40,65,90]){ S.body=Object.assign({},DEF_BODY,{hIn:h,lb}); Object.assign(S.prof,{sex,age,life:1}); GENV++; const f=foodTargets(todayISO()), light=703*lb/(h*h)<18.5; o.n++; if(f.cal<Math.min(f.maint,sex==='m'?1500:1200)-10) o.low.push([h,lb,sex,age,f.cal,f.maint]); if(light&&f.cal<f.maint-10) o.cut.push([h,lb,sex,age,f.cal,f.maint]); } return o; })()"""); ok(not r['low'],f"{r['n']} bodies eating less: never under 1,200 calories (1,500 for men), or what they burn {r['low'][:3] or ''}"); ok(not r['cut'],f"  and nobody already light for their height is given less than they burn {r['cut'][:3] or ''}"); ctx.close()
        print('--- women\'s health and life stage')
        for w,h in SIZES[:2]:
            ctx=b.new_context(viewport={'width':w,'height':h},reduced_motion='reduce'); pg=ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)[:200])); pg.goto(U); pg.wait_for_function("typeof window.__t==='function'"); person(pg,more="S.prof.eat='less'"); see={}
            def look(n):
                H=pg.evaluate("document.documentElement.scrollHeight")
                for y in range(0,max(1,H-h//2),max(200,h-160)):
                    pg.evaluate("y=>scrollTo(0,y)",y); pg.wait_for_timeout(40)
                    for k,pth,a,t in layout(pg): see[(n,k,pth[-70:])]=(a,t)
                    for v,need,pth,t in contrast(pg,n): see[(n,'hard to read',t[:20])]=v
            E(pg,"(go('menu'),openPage('safety'))"); pg.wait_for_timeout(200); pg.locator('[data-act=stageopen]').first.click(); pg.wait_for_timeout(250); look('open'); tap(pg,'[data-act=pdcyc][data-v="1"]'); look('cycle'); tap(pg,'[data-act=pdstg][data-v=preg]'); tap(pg,('#pddue',E(pg,"addD(todayISO(),84)"))); look('pregnant')
            r=J(pg,"[lifeStage(todayISO()).s,Math.round(lifeStage(todayISO()).wk),eatLess(),foodTargets(todayISO()).preg,roughOpts().some(o=>o[0]==='pc'||o[0]==='c')]"); ok(r[:4]==['preg',28,False,True],f'{w}x{h}: 28 weeks along, food is never cut back {r}')
            tap(pg,'[data-act=pdstg][data-v=post]'); tap(pg,('#pdborn',E(pg,"addD(todayISO(),-60)"))); tap(pg,'[data-act=pdclr][data-v="1"]'); look('after birth'); r=J(pg,"[lifeStage(todayISO()).s,Math.round(lifeStage(todayISO()).wk),lifeStage(todayISO()).early]"); ok(r==['post',9,True],f'  8 or 9 weeks after birth and cleared: no running or jumping yet {r}')
            tap(pg,'[data-act=pdstg][data-v=meno]'); look('menopause'); pg.go_back(); pg.wait_for_timeout(300); ok('Life stage' not in pg.inner_text('#main') and E(pg,"lifeLine()") in pg.inner_text('#main'),'  going back shows it on the page it came from'); ok(E(pg,"S.prof.stage==='meno'&&sanitize(clone(S)).prof.stage==='meno'&&sanitize(clone(S)).prof.cyc===1") and not errs,f'  saved {errs[:1] or ""}'); ok(not see,f'  nothing cut off, on top of anything else or hard to read {list(see.items())[:4] or ""}'); ctx.close()
        b.close()
    print('BAD',bad); sys.exit(bool(bad))
if __name__=='__main__': main()
