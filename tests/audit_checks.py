"""The audit of December 25, 2026 (GEMINI.md item 25): old and broken saves, the engine under stress, Teen Mode without calories, nothing left
running, every screen readable in three themes with nothing overlapping, and nothing fetched from the web.
Usage: python3 tests/audit_checks.py [part ...]   (parts: saves engine teen taps leaks screens offline; all of them by default. screens takes
about ten minutes, and --quick looks at fewer of them.) PASS or FAIL lines, then BAD [...]"""
import os as _os, sys, json, re, random, time, subprocess; _T=_os.path.dirname(_os.path.abspath(__file__)); sys.path.insert(0,_T); _R=_os.path.dirname(_T)
from walk import U,LINE,SIM,E,person,walk,contrast,layout,GREEN,STILL
from playwright.sync_api import sync_playwright
# --at=URL looks at another build, to see that these checks catch what they're for
U=next((a[5:] for a in sys.argv if a.startswith('--at=')),U); QUICK='--quick' in sys.argv; parts=[a for a in sys.argv[1:] if not a.startswith('--')] or ['saves','engine','teen','taps','leaks','screens','offline']
KEY='ethan-workout-v1'; bad=[]
def ok(c,m):
    print(('PASS ' if c else 'FAIL ')+m,flush=True)
    if not c: bad.append(m[:90])
def J(pg,c): return json.loads(E(pg,f"JSON.stringify({c})"))
def new(b,w=390,h=844,at=None,save=None,motion=False,**k):
    ctx=b.new_context(viewport={'width':w,'height':h},reduced_motion='no-preference' if motion else 'reduce',**k); pg=ctx.new_page(); errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e)[:200])); pg.on('console',lambda m: errs.append(m.text[:200]) if m.type=='error' else None)
    if at: pg.clock.set_fixed_time(at)
    if save is not None: ctx.add_init_script("if(!sessionStorage.put){ sessionStorage.put=1; localStorage.setItem('%s',%s); }"%(KEY,json.dumps(save)))
    pg.goto(U); pg.wait_for_function("typeof window.__t==='function'"); return ctx,pg,errs
# every page drawn once: what crashed, and any NaN or undefined in the words
PAGES="""(async()=>{ const bad=[], odd=/.{0,30}(\\bNaN\\b|undefined|\\[object|Infinity|\\bnull\\b).{0,30}/; const step=async(n,f)=>{ try{ f(); await new Promise(r=>setTimeout(r,15)); const m=document.body.innerText.match(odd); if(m) bad.push(n+': '+m[0].replace(/\\n/g,' ')); }catch(e){ bad.push(n+' threw '+e.message); } };
 for(const t of ['plan','try','lib']) await step('train '+t,()=>{ ui.trainTab=t; go('plan'); }); for(const t of ['body','progress','fuel']) await step('health '+t,()=>{ ui.healthTab=t; go('progress'); });
 for(const p of ['sched','focus','loadouts','profile','safety','prefs','looks','data','about']) await step('menu '+p,()=>{ go('menu'); openPage(p); }); await step('home',()=>go('today')); return bad; })()"""
SETS="Object.values(S.progress).reduce((a,p)=>a+Object.values(p.l||{}).reduce((q,l)=>q+l.length,0),0)"

# ---------- saves ----------
FUZZ="""(function(BASES,N,seed){ let x=seed>>>0||1; const R=()=>{ x^=x<<13; x>>>=0; x^=x>>>17; x^=x<<5; x>>>=0; return x/4294967296; }, pick=a=>a[Math.floor(R()*a.length)];
 const LONG='x'.repeat(6000), NASTY=()=>pick([null,true,false,0,-1,1.5,1e308,-1e308,Infinity,-Infinity,'','abc','5','1e9','-3','Infinity','constructor','toString','__proto__','hasOwnProperty',[],{},[null],[[]],[{}],{a:1},{e:1},'9999-99-99','0000-00-00','2026-02-31','2099-01-01',LONG,'<img src=x onerror="window.__xss=1">','2026-12-25',['constructor'],{constructor:1},99999999999]);
 const paths=o=>{ const out=[]; const go=v=>{ if(v&&typeof v==='object') for(const k of Object.keys(v)){ out.push([v,k]); if(out.length<9000) go(v[k]); } }; go(o); return out; }, errs={}, bads={}; let n=0;
 const scan=(v,p,b)=>{ if(typeof v==='number'){ if(!isFinite(v)) b.push(p+'='+v); } else if(typeof v==='string'){ if(/^(NaN|undefined|null|\\[object)/.test(v)) b.push(p+'='+v.slice(0,30)); if(v.length>400) b.push(p+' long'); } else if(v&&typeof v==='object') for(const k of Object.keys(v)){ if(/^(undefined|NaN|null)$/.test(k)) b.push(p+'/'+k); scan(v[k],p+'/'+k,b); } };
 const canon=v=> Array.isArray(v)? v.map(canon): v&&typeof v==='object'? Object.fromEntries(Object.keys(v).sort().map(k=>[k,canon(v[k])])): v;
 for(let i=0;i<N;i++){ const o=JSON.parse(pick(BASES)), P=paths(o); for(let j=0,k=1+Math.floor(R()*4);j<k;j++){ const c=R()<.35? [o,pick(Object.keys(o))]: pick(P), m=R(); if(!c) continue; if(m<.72) c[0][c[1]]=NASTY(); else if(m<.86) delete c[0][c[1]]; else c[0][pick(['constructor','__x','2026-12-26','abcd1234','NaN','9999-99-99'])]=NASTY(); }
  const raw=JSON.parse(JSON.stringify(o,(k,v)=>v===Infinity?'@@I':v===-Infinity?'@@J':v).replace(/"@@I"/g,'1e999').replace(/"@@J"/g,'-1e999')); let s; try{ s=sanitize(raw); }catch(e){ const q=e.message.slice(0,80); errs[q]=(errs[q]||0)+1; continue; }
  n++; const b=[]; scan(s,'',b); if(b.length) bads[b[0].slice(0,80)]=1; const a=JSON.stringify(canon(s)); if(a!==JSON.stringify(canon(sanitize(JSON.parse(a))))) bads['not the same when cleaned twice']=(bads['not the same when cleaned twice']||0)+1; }
 return JSON.stringify({n,errs,bads}); })"""
def saves(b):
    print('--- saves made by the last build before the overhaul'); O=json.load(open(_os.path.join(_T,'old_saves.json')))
    for name,raw in O['saves'].items():
        raw=raw if isinstance(raw,str) else json.dumps(raw); old=json.loads(raw); ctx,pg,errs=new(b,at=O['at'],save=raw,timezone_id='America/Chicago')
        days=len(old.get('progress',{})); sets=sum(len(l) for p in old.get('progress',{}).values() for l in (p.get('l') or {}).values()); lk=E(pg,"LOADERR?String(LOADERR):''"); now=J(pg,"[Object.keys(S.progress).length,%s]"%SETS); look=J(pg,"[S.appearance.theme,S.appearance.ambient,S.appearance.heatPalette,document.body.dataset.theme,document.body.dataset.heat]"); pages=E(pg,PAGES)
        ok(not lk and now==[days,sets] and not pages and not errs,f"{name}: opens, with every one of its {days} days and {sets} sets, and every page draws {lk or pages[:2] or errs[:2] or ''}")
        ok(look==['synth-pulse','lush','classic-ember','synth-pulse','classic-ember'],f"  and it starts on Synth Pulse, Smooth Lush Glow and Classic Ember {look}")
        if 'half done' in name:
            r=E(pg,"""(async()=>{ const d=todayISO(), P=S.progress[d], its=itemsFor(d), on=Object.keys(P.l||{}); go('today'); await new Promise(r=>setTimeout(r,60)); const s=document.querySelector('#main [data-act=start]'); if(s) s.click(); await new Promise(r=>setTimeout(r,500)); return JSON.stringify({lost:on.filter(id=>!its.some(x=>x.id===id)),n:on.length,open:!document.querySelector('#ses').hidden,odd:/NaN|undefined/.test(document.querySelector('#ses').innerText)}); })()"""); r=json.loads(r); ok(r['n']>0 and not r['lost'] and r['open'] and not r['odd'],f"  the workout they were in the middle of opens with all {r['n']} started exercises {r['lost']}")
        ctx.close()
    print('--- broken ones'); ctx,pg,errs=new(b); N=600 if QUICK else 2400; bases=[raw if isinstance(raw,str) else json.dumps(raw) for raw in O['saves'].values()]
    r=json.loads(E(pg,FUZZ+f"({json.dumps(bases)},{N},20261225)")); ok(r['n']==N and not r['errs'],f"{N} saves with pieces missing, wrong or absurd: every one is cleaned without a crash {r['errs'] or ''}"); ok(not r['bads'],f"  nothing impossible is left in them, and cleaning twice changes nothing {r['bads'] or ''}"); ctx.close()
    good=bases[1]; g=json.loads(good); half={**g,'loadouts':7}; ns={**g,'constructor':{'a':1},'progress':{**g['progress'],'constructor':{'l':{}}}}
    for name,raw,keep in [('cut off in the middle',good[:len(good)//2],0),('not a save at all','{"hello":"there"}',0),('a list','[]',0),('just a word','"x"',0),('empty','',0),('its workouts broken',json.dumps(half),1),('strange names in it',json.dumps(ns),1),('a number too big',good.replace('"rest":','"rest":1e999,"rest2":',1),1)]:
        ctx,pg,errs=new(b,save=raw,at=O['at'],timezone_id='America/Chicago'); up=pg.evaluate("document.querySelector('#main').innerText.length>20"); lk=E(pg,"!!LOADERR"); d=E(pg,"Object.keys(S.progress).length"); kept=pg.evaluate("k=>localStorage.getItem(k)",KEY); E(pg,"(persist(),1)"); after=pg.evaluate("k=>localStorage.getItem(k)",KEY); er=[e for e in errs if 'could not' not in e]
        ok(up and not er and (d==len(g['progress']) if keep else True) and (not lk or after==kept==raw),f"{name}: Spotter still opens{', with every logged day' if keep else ''}{', and the stored text is left alone' if lk else ''} {er[:1] or ''}"); ctx.close()
    print('--- when the phone will not save'); ctx,pg,errs=new(b); person(pg); E(pg,"(()=>{ window.__set=Storage.prototype.setItem; Storage.prototype.setItem=function(){ throw new DOMException('full','QuotaExceededError'); }; persist(); render(); })()"); pg.wait_for_timeout(600); t=pg.inner_text('#main'); ok("can't save right now" in t and 'Save a backup file' in t and "isn't letting Spotter save" in pg.inner_text('body'),'full or blocked storage: Home says so and offers a backup file')
    E(pg,"(go('menu'),openPage('data'))"); ok('Saved on this device' not in pg.inner_text('#main'),'  and the Data page no longer says it was saved'); E(pg,"(()=>{ Storage.prototype.setItem=__set; persist(); go('today'); })()"); ok("can't save right now" not in pg.inner_text('#main'),'  the notice goes when saving works again'); ctx.close()

# ---------- the engine ----------
BW={'has':{}}; MINI={'has':{'bench':1,'cable':1,'pullup':1,'bands':1},'gearConfig':{'bench':{'t':'flat'},'cable':{'t':'single'},'pullup':{'t':'door'},'bands':{'mini':['l','m']}}}
OUT={'has':{'db':1,'vest':1,'ankle_wt':1,'rope':1,'pullup':1,'dip_bar':1},'db':[5,10],'gearConfig':{'vest':{'adj':1,'w':40,'step':2.5},'ankle_wt':{'w':[5]},'rope':{'k':['std','w'],'w':[1]}}}
WHO=[dict(n='bodyweight, five limits, 15 min',p=dict(limits=['knee','shoulder','back','wrist','elbow'],mins=15),gear=BW),dict(n='bodyweight, three limits, 20 min',p=dict(limits=['knee','shoulder','wrist'],mins=20,exp='new'),gear=BW),
 dict(n='teen',p=dict(age=15,teenMode=1,mins=30)),dict(n='food only',focus='diet'),dict(n='workouts only',focus='workout'),dict(n='light on food',focus='lifting_light_fuel'),dict(n='everything',focus='both'),
 dict(n='flat bench, one stack, doorway bar, mini loops',p=dict(mins=45),gear=MINI),dict(n='flat bench and the rest, bad shoulder',p=dict(mins=30,limits=['shoulder']),gear=MINI),dict(n='outgrown weights, vest, ankle weights and rope',p=dict(exp='reg',push='top',pull='many',mins=60),gear=OUT),dict(n='outgrown, knee',p=dict(exp='reg',limits=['knee'],mins=45),gear=OUT),
 dict(n='seated',p=dict(adapt='seated',mins=30)),dict(n='seated with nothing',p=dict(adapt='seated',mins=20),gear=BW),dict(n='one arm',p=dict(adapt='one_arm',mins=30)),dict(n='10 minutes',p=dict(mins=10)),dict(n='two hours',p=dict(mins=120,exp='reg'))]
# started, and the new place has one more exercise for a muscle, ahead of the one that's already in the workout: every such pair, in every kind of day
SLOTS="""(()=>{ const d=todayISO(), had=JSON.stringify([S.dayx,S.gen,S.progress,S.gearDay]), out=[]; let n=0;
 for(const t of ['full','push','pull','legs','upper','lower','core']) if(ATYPES[t]){ const make=()=>{ S.progress={}; S.gen={}; S.gearDay={}; S.dayx={[d]:{type:t,mins:75}}; GENV++; lockDay(d,true); return S.gen[d]; };
  const G0=make(), L=G0? G0.items.filter(x=>!EX[x.ex].warm): [];
  for(let i=0;i<L.length;i++) for(let j=i+1;j<L.length;j++) if(topM(L[i].ex)===topM(L[j].ex)){ const s=L.find((x,k)=>k!==i&&k!==j&&topM(x.ex)!==topM(L[i].ex)&&FAM[x.ex]!==FAM[L[i].ex]&&FAM[x.ex]!==FAM[L[j].ex]); if(!s) continue;
   const G=make(); G.items=G.items.filter(x=>x.id!==L[i].id); S.progress[d]={l:{[s.id]:[s.sec? {e:s.ex,s:s.sec,ps:s.sec}: {e:s.ex,r:s.reps,pr:s.reps,ns:s.sets,w:s.wt==='bw'?0:+s.wt}]},d:{[s.id]:1}}; GENV++; refreshTodayGear(d); n++;
   const its=S.gen[d].items, ids=its.map(x=>x.id), two=ids.filter((x,k)=>ids.indexOf(x)!==k), same=its.find(x=>x.ex===L[j].ex);
   if(two.length) out.push(t+': '+its.filter(x=>two.includes(x.id)).map(x=>x.ex).join(' and ')+' share one id'); else if(!same||same.id!==L[j].id) out.push(t+': '+L[j].ex+' lost its slot'); else if(!its.some(x=>x.ex===L[i].ex)) out.push(t+': '+L[i].ex+' never came'); } }
 [S.dayx,S.gen,S.progress,S.gearDay]=JSON.parse(had); GENV++; return [n,out.slice(0,4)]; })()"""
SOFT=('far too short','no lifting in a workout')   # (with every limit on, or everything sore, there's only so much that's safe)
def engine(b):
    ctx,pg,errs=new(b); src=open(_os.path.join(_T,'audit_engine.js')).read()
    for title,n,seed,o in [('the people in the spec, each a few times over',len(WHO)*(1 if QUICK else 4),11,dict(more=1,who=WHO,eg=2)),('and anyone at all',40 if QUICK else 160,20261225,dict(more=1,eg=2)),('and everyone changing place halfway through a workout',60 if QUICK else 240,20261226,dict(place=1,eg=2))]:
        print('--- '+title); r=json.loads(E(pg,src+f"({n},{seed},{json.dumps(o)})")); hard={k:v for k,v in r['viol'].items() if not k.startswith(SOFT)}; soft=sum(v['n'] for k,v in r['viol'].items() if k.startswith(SOFT))
        ok(not hard,f"{n} people, {r['days']} days, {r['items']} exercises: real sets, reps and weights, equipment they have, no limit broken, nothing twice, the parts in order {({k:[v['n'],v['eg'][0][:260]] for k,v in list(hard.items())[:4]}) or ''}"); ok(soft<r['days']*.01,f"  a day much shorter than asked is rare ({soft} of {r['days']}: every limit at once, or everything sore)")
        late={k:v for k,v in r['time'].items() if v[3]>max(5,int(k)*.1)}; ok(not late,f"  minutes over what was asked, for 98 of 100 days: {({k:v[3] for k,v in r['time'].items()})}")
    print('--- a new place in the middle of a workout'); person(pg)
    E(pg,"(()=>{ S.gear.sets.t1=cleanGearSet('t1',{name:'T',icon:'gym',gv:2,has:{db:1,bench:1,bb:1,rack:1,pullup:1,cable:1,machines:1,bands:1},db:[5,10,15,20,25,30,40,50]}); S.gear.def='t1'; GENV++; })()")
    r=J(pg,SLOTS); ok(r[0]>5 and not r[1],f"an exercise that's in both versions keeps its own slot and its own sets, whatever comes in before it ({r[0]} ways) {r[1] or ''}"); E(pg,"(()=>{ S.gear.def=Object.keys(S.gear.sets).find(k=>k!=='t1'); delete S.gear.sets.t1; GENV++; })()")
    print('--- what this audit fixed')
    r=J(pg,"(()=>{ const it=itemsFor(addD(todayISO(),1)).find(x=>phaseOf(x)==='main'&&x.sets>1); const a=(S.rest=60,GENV++,itemMin(it)), z=(S.rest=0,GENV++,itemMin(it)); S.rest=60; GENV++; return [+a.toFixed(2),+z.toFixed(2)]; })()"); ok(r[1]>=r[0]*.9,f"with the rest timer off you still rest, so a set still takes its time {r} min")
    r=J(pg,"""(()=>{ const d=todayISO(), y=addD(d,-1), had=JSON.stringify(S.progress), out=[]; let n=0; for(const ex in EX){ const e=EX[ex]; if(!e.cardio||!['int','cond'].includes(e.kind)||e.type!=='time') continue; n++; S.progress={[y]:{l:{['c-'+ex]:[{e:ex,s:600,ps:600}]},d:{['c-'+ex]:1}}}; GENV++; const it=cardioItem(ex,10,d); if(it.sets*it.sec>600||it.sec>180&&it.sets>1) out.push([ex,it.sets,it.sec]); } S.progress=JSON.parse(had); GENV++; return [n,out.slice(0,4)]; })()"""); ok(r[0]>3 and not r[1],f"after a steady 10 minutes, the next bursts are short rounds again, not three times 10 minutes ({r[0]} exercises) {r[1] or ''}")
    r=E(pg,"""(async()=>{ try{ S.gear.sets.gone0001=cleanGearSet('gone0001',{name:'Gone soon',icon:'gym',has:{db:1},db:[10,20]}); openEquip(todayISO()); ui.eq='gone0001'; openEquip(todayISO()); closeAll(); delete S.gear.sets.gone0001; GENV++; persist(); go('today'); const q=document.querySelector('#main [data-act=gearpick]'); q.click(); await new Promise(r=>setTimeout(r,60)); return document.querySelector('#sheet .shin').innerText.includes('Equipment today'); }catch(e){ return e.message; } })()"""); ok(r is True,f"Equipment opens after you delete the place you were looking at {r}")
    r=E(pg,"""(async()=>{ go('menu'); openPage('loadouts'); const w=t=>new Promise(r=>setTimeout(r,t)); openGear('plates'); await w(60); openGear('bands'); await w(60); document.querySelector('#sheet [data-act=gsoff]').click(); await w(300); const r=document.querySelector('#sheet').hidden; go('today'); return r; })()"""); ok(r is True,'taking a piece off closes its setup sheet, whatever was open before it'); E(pg,"(S.gear.sets[S.gear.def].has.bench=1,GENV++,persist())")
    # (the best of four, in case the computer is busy)
    r=J(pg,f"(()=>{{ closeAll(); {SIM}(730,{{}}); let a=1e9, z=1e9; for(let i=0;i<4;i++){{ GENV++; go('today'); ui.healthTab='progress'; const t=performance.now(); go('progress'); a=Math.min(a,performance.now()-t); const u=performance.now(); persist(); z=Math.min(z,performance.now()-u); }} return [Math.round(a),Math.round(z)]; }})()"); ok(r[0]<1800 and r[1]<300,f"two years in, Progress still opens quickly ({r[0]} ms) and saving takes {r[1]} ms")
    r=J(pg,"(()=>{ S.mode='custom'; const L={id:'empty001',name:'Nothing yet',items:[]}; S.loadouts={empty001:L}; for(const w of Object.values(S.weeks)) w.days=Array(7).fill('empty001'); S.week=S.weeks[S.wmain].days; for(const k of ['progress','gen','over','bonus','dayx','mods']) S[k]={}; GENV++; ui.homeTab='workout'; go('today'); const t=document.querySelector('#main').innerText; return [/no exercises yet/.test(t),!document.querySelector('#main [data-act=start]')]; })()"); ok(all(r),f"an empty workout of your own says so, with no Start button {r}")
    ok(not errs,f'no errors {errs[:2]}'); ctx.close()

# ---------- Teen Mode ----------
CAL="""(()=>{ const out=[], re=/.{0,40}(\\bkcal\\b|calori|\\bcal\\b|\\bMETs?\\b).{0,40}/gi; for(const m of document.body.innerText.matchAll(re)) out.push(m[0].replace(/\\s+/g,' ')); for(const e of document.querySelectorAll('[aria-label],[placeholder],[title]')) for(const a of ['aria-label','placeholder','title']){ const v=e.getAttribute(a); if(v&&/kcal|calori/i.test(v)) out.push(v.slice(0,80)); } return out; })()"""
def teen(b):
    print('--- Teen Mode: not one calorie, whatever you use Spotter for'); tot=0
    for who,age,tm in [('15 years old',15,0),('switched on by hand',0,1)]:
        for foc in ['both','lifting_light_fuel','diet','workout']:
            for dm in (['full'] if QUICK else ['full','simple']):
                ctx,pg,errs=new(b); person(pg,more=f"S.prof.age={age},S.prof.teenMode={tm},S.appFocus='{foc}',S.prof.dietMode='{dm}',S.food={{}},S.acts={{}}"); hits=[]; see=lambda n: hits.extend(f'{n}: {x}' for x in E(pg,CAL)); E(pg,"(()=>{ window.__say=[]; return 1; })()")
                def step(n,js):
                    try: E(pg,'(()=>{ '+js+' })()')
                    except Exception as e: hits.append(n+' threw '+str(e)[:120])
                    pg.wait_for_timeout(25); see(n)
                step('home',"go('today')"); step('diet',"document.querySelector('[data-act=htab][data-v=diet]')?.click()")
                for t in ['body','progress','fuel']: step('health '+t,f"ui.healthTab='{t}'; go('progress')")
                for t in ['plan','try','lib']: step('train '+t,f"ui.trainTab='{t}'; go('plan')")
                for t in ['focus','profile','safety','prefs','looks','about']: step('menu '+t,f"go('menu'); openPage('{t}')")
                for n,js in [('activities',"go('today'); ui.act=null; openActivityLogger(todayISO())"),('an activity',"ui.act.k='golf' in ACT_M?'golf':ACTIVITIES[0].k; ui.act.step='preset'; openActivityLogger(todayISO())"),('its preview',"ui.act.k=ACTIVITIES[0].k; ui.act.pre=ACTIVITIES[0].pre[0].k; ui.act.step='preview'; openActivityLogger(todayISO())"),('logging it',"applyActivity(1)"),('food',"ui.food=null; openFoodLogger(todayISO(),'add')"),('adding food',"document.querySelector('[data-act=foodadd]').click()"),('your own food',"openFoodLogger(todayISO(),'custom'); document.querySelector('#fcp').value='30'; document.querySelector('[data-act=foodcust]').click()"),('the food log',"openFoodLogger(todayISO(),'log')"),('the end of a workout',"closeAll(); const d=todayISO(), P=prog(d); P.l={}; for(const it of itemsFor(d)){ P.l[it.id]=Array.from({length:it.sets},()=>it.sec? {e:it.ex,s:it.sec,ps:it.sec}: {e:it.ex,r:it.reps,pr:it.reps,ns:it.sets,w:it.wt==='bw'?0:+it.wt}); P.d[it.id]=it.sets; } P.s=Date.now()-2e6; P.fin=Date.now(); GENV++; persist(); ui.date=d; go('today')")]: step(n,js.replace("'golf' in ACT_M?'golf':ACTIVITIES[0].k","ACTIVITIES[0].k"))
                sv=J(pg,"(()=>{ const o=[]; const w=(v,p)=>{ if(v&&typeof v==='object') for(const k in v){ if(/^k?cal$/.test(k)&&v[k]>0) o.push(p+'/'+k+'='+v[k]); w(v[k],p+'/'+k); } }; w(JSON.parse(localStorage['%s']),''); return o; })()"%KEY); tot+=1
                if hits or sv or errs: ok(False,f"{who}, {foc}, {dm}: {hits[:3]} saved {sv[:3]} {errs[:1]}")
                ctx.close()
    ok(not any('years old' in x or 'by hand' in x for x in bad),f'{tot} ways of using it, 24 screens each: no calories on screen, read out, or saved')

# ---------- taps at random ----------
PICK="""r=>{ const top=[...document.querySelectorAll('#sheet:not([hidden]),.wq,#ses:not([hidden])')][0], L=[...(top||document).querySelectorAll('button,summary,select,input,[data-act],[data-hero],[data-date]')].filter(e=>{ const b=e.getBoundingClientRect(), s=getComputedStyle(e); return b.width>4&&b.height>4&&!e.disabled&&e.type!=='file'&&!/^(bkdown|bkfile)$/.test(e.dataset.act||'')&&s.visibility!=='hidden'&&s.pointerEvents!=='none'; });
 if(!L.length) return ''; const e=L[Math.floor(r[0]*L.length)], ev=n=>e.dispatchEvent(new Event(n,{bubbles:true})), pick=a=>a[Math.floor(r[1]*a.length)]; const say=(e.dataset.act||e.id||e.className||e.tagName)+' '+(e.dataset.v||e.dataset.k||'')+' '+e.textContent.trim().slice(0,20);
 if(e.tagName==='INPUT'&&e.type==='range'){ e.value=+e.min+Math.round(r[1]*(e.max-e.min)); ev('input'); ev('change'); } else if(e.tagName==='SELECT'){ e.selectedIndex=Math.floor(r[1]*e.options.length); ev('change'); } else if(e.tagName==='INPUT'&&!['checkbox','radio'].includes(e.type)){ e.value=pick(e.type==='number'? ['0','1','12','55','180','99999','-4','','3.5']: e.type==='date'? ['','2026-12-01','2027-06-01']: ['','x','<b>hi</b>','a very long name that goes on and on']); ev('input'); ev('change'); } else e.click(); return say; }"""
def taps(b):
    print('--- taps at random, anywhere they can land'); rnd=random.Random(20261225); found=[]; n=0
    for k in range(6 if QUICK else 16):
        su=k%3==0; ctx,pg,errs=new(b,*rnd.choice([(320,640),(390,844),(390,844),(844,390)])); log=[]
        if not su: person(pg,rnd.choice(['synth-pulse','daylight']),rnd.choice(['','S.prof.age=15','S.prof.adapt="seated"','S.appFocus="diet"','S.prof.limits=["knee","back"]','S.unit="kg"','S.mode="custom"','S.prof.stage="preg",S.prof.due=addD(todayISO(),100)']))
        for j in range(60 if su else 110):
            log.append(pg.evaluate(PICK,[rnd.random(),rnd.random()])); n+=1; pg.wait_for_timeout(120 if rnd.random()<.12 else 10)
            if su and j%6==5: pg.evaluate("()=>{ const q=document.querySelector('[data-act=sunext],[data-act=sudone]'); q&&q.click(); }"); log.append('next')
            odd=pg.evaluate("()=>{ const m=document.body.innerText.match(/.{0,24}(\\bNaN\\b|undefined|\\[object|Infinity).{0,24}/), o=document.documentElement.scrollWidth-innerWidth; return m? m[0]: o>1? 'wider than the screen by '+o: ''; }") if j%5==0 else ''
            if errs or odd: found.append((errs[:1] or odd,log[-4:])); break
        pg.wait_for_timeout(250); raw=pg.evaluate("k=>localStorage.getItem(k)",KEY); days=E(pg,"Object.keys(S.progress).length"); pg.reload(); pg.wait_for_function("typeof window.__t==='function'")
        if raw and (E(pg,"!!LOADERR") or E(pg,"Object.keys(S.progress).length")!=days): found.append(('did not open again',log[-4:]))
        ctx.close()
    ok(not found,f'{n} taps in {k+1} visits (a third of them in setup): no crash, no NaN, nothing off the side, and what was saved opens again {found[:3] or ""}')

# ---------- nothing left running ----------
COUNT="""(()=>{ const L=window.__L={iv:new Set(),gl:0,raf:0,pers:new Map()}, si=setInterval, ci=clearInterval, ra=requestAnimationFrame; window.setInterval=(f,...a)=>{ const i=si(f,...a); L.iv.add(i); return i; }; window.clearInterval=i=>{ L.iv.delete(i); ci(i); }; window.requestAnimationFrame=f=>{ L.raf++; return ra(f); };
 const gc=HTMLCanvasElement.prototype.getContext, seen=new WeakSet(); HTMLCanvasElement.prototype.getContext=function(k,...a){ const c=gc.call(this,k,...a); if(c&&/webgl/.test(k)&&!seen.has(c)){ seen.add(c); L.gl++; } return c; };
 const ae=EventTarget.prototype.addEventListener, re=EventTarget.prototype.removeEventListener, nm=t=>t===window?'window':t===document?'document':t===document.body?'body':t===document.documentElement?'html':t instanceof Element&&t.id? '#'+t.id: '';
 EventTarget.prototype.addEventListener=function(k,f,o){ const n=nm(this); if(n){ const q=n+' '+k; if(!L.pers.has(q)) L.pers.set(q,new Set()); L.pers.get(q).add(f); } return ae.call(this,k,f,o); }; EventTarget.prototype.removeEventListener=function(k,f,o){ const n=nm(this); if(n&&L.pers.has(n+' '+k)) L.pers.get(n+' '+k).delete(f); return re.call(this,k,f,o); }; })();"""
def lap(pg,k):
    w=lambda ms=80: pg.wait_for_timeout(ms)
    def e(c,ms=80): E(pg,'('+c+',1)'); w(ms)
    e("go('today')")
    for v in ('diet','workout'): pg.evaluate("v=>document.querySelector(`[data-act=htab][data-v=${v}]`)?.click()",v); w(120)
    for i in range(4): pg.evaluate("i=>{ const t=document.querySelectorAll('.wtab'); t[i]&&t[i].click(); }",i); w(60)
    for t in ('plan','try','lib'): e(f"ui.trainTab='{t}',ui.bview='home',go('plan')",120)
    for t in ('progress','fuel','body'): e(f"ui.healthTab='{t}',go('progress')",220)
    pg.mouse.move(190,400); pg.mouse.down(); pg.mouse.move(120,400,steps=4); pg.mouse.up(); w(150); pg.evaluate("document.querySelectorAll('[data-act=hmode]').forEach((b,i)=>i<3&&b.click())"); w(120)
    for p in ('sched','looks','profile','loadouts'): e(f"go('menu'),openPage('{p}')",110)
    e("go('today')")
    for c in ("openTodayAdj(todayISO())","openEquip(todayISO())","openGuide('goblet_squat')","openActivityLogger(todayISO())","openFoodLogger(todayISO(),'add')"): e(c,110); e("closeAll()",60)
    e("(()=>{ const d=todayISO(); ui.live=d; ui.date=d; ui.active=itemsFor(d)[0].id; render(); })()",400)
    for i in range(4): pg.evaluate("()=>{ const b=document.querySelector('#ses .xcar .xsp.nx'); b&&b.click(); }"); w(320)
    r=pg.evaluate("()=>{ const r=document.querySelector('#ses .win').getBoundingClientRect(); return [r.left+r.width*.7,r.top+r.height*.5]; }"); pg.mouse.move(*r); pg.mouse.down(); pg.mouse.move(r[0]-190,r[1],steps=6); pg.mouse.up(); w(400)
    e("openSwap(ui.active)",120); e("closeAll()",70); e("wqOpen()",280); e("wqClose()",240); e("(()=>{ const it=itemsFor(ui.date).find(x=>phaseOf(x)==='main'); ui.active=it.id; renderSes(); completeSet(it.id); })()",450); e("stopRest(true),renderSes()",120)
    e("(()=>{ const it=itemsFor(ui.date).find(x=>exOf(x).type==='time'); ui.active=it.id; renderSes(); startTimed(it.id); })()",300); e("(()=>{ T=null; stopRest(true); ui.pane='watch'; ui.sview='orbit'; renderSes(); })()",220); e("(()=>{ ui.sview='two'; ui.live=null; ui.active=null; delete S.progress[todayISO()]; GENV++; render(); })()",450)
    e(f"S.appearance.theme='{['daylight','synth-pulse','kinetic-carbon'][k%3]}',applyLook(),render()",100)
def leaks(b):
    print('--- round and round every tab, sheet and the workout'); ctx=b.new_context(viewport={'width':390,'height':844}); ctx.add_init_script(COUNT); pg=ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)[:200])); c=ctx.new_cdp_session(pg); c.send('Performance.enable'); c.send('HeapProfiler.enable'); pg.goto(U); pg.wait_for_function("typeof window.__t==='function'"); person(pg)
    def read():
        E(pg,"(S.appearance.theme='synth-pulse',applyLook(),closeAll(),ui.homeTab='workout',goDate(todayISO()),go('today'),1)"); pg.wait_for_timeout(900); [c.send('HeapProfiler.collectGarbage') for _ in range(2)]; pg.wait_for_timeout(100); m={x['name']:x['value'] for x in c.send('Performance.getMetrics')['metrics']}
        return dict(all=int(m['JSEventListeners']),nodes=int(m['Nodes']),**pg.evaluate("()=>({lasting:[...__L.pers.values()].reduce((a,s)=>a+s.size,0),timers:__L.iv.size,gl:__L.gl})"))
    for k in range(3): lap(pg,k)
    a=read(); n=3 if QUICK else 9; [lap(pg,k) for k in range(n)]; z=read()
    ok(z['lasting']<=a['lasting'] and z['all']<=a['all']+4,f"{n} more rounds add no listeners ({a['lasting']} to {z['lasting']} on the page itself, {a['all']} to {z['all']} in all)"); ok(z['nodes']<=a['nodes']*1.08+40,f"  nor page elements ({a['nodes']} to {z['nodes']})"); ok(z['gl']<=1 and z['gl']==a['gl'] and z['timers']<=a['timers'],f"  one 3D drawing surface the whole time ({z['gl']}), and no timer left ticking ({z['timers']})")
    print('--- a page with nothing moving on it asks the phone for nothing')
    for name,js in [('Home',"go('today')"),('Weekly Plan',"(ui.trainTab='plan',go('plan'))"),('Exercises',"(ui.trainTab='lib',go('plan'))"),('Body',"(ui.healthTab='body',go('progress'))"),('Progress',"(ui.healthTab='progress',go('progress'))"),('Appearance',"(go('menu'),openPage('looks'))"),('Profile',"openPage('profile')")]:
        E(pg,f'({js},1)'); pg.wait_for_timeout(2600); pg.evaluate("__L.raf=0"); pg.wait_for_timeout(700); r=pg.evaluate("__L.raf"); ok(r<=3,f'{name}: {r} animation frames asked for in 0.7 sec')
    E(pg,"(go('today'),openGuide('goblet_squat'),1)"); pg.wait_for_timeout(1200); r=pg.evaluate("()=>new Promise(done=>{ __L.raf=0; let n=0; const o=new MutationObserver(ms=>{ for(const m of ms) if(m.target===document.body) n++; }); o.observe(document.body,{childList:true}); setTimeout(()=>{ o.disconnect(); done([__L.raf,n]); },1000); })"); ok(r[0]>5 and r[1]==0,f'an exercise guide: the figure moves ({r[0]} frames) without adding anything to the page as it does ({r[1]})')
    E(pg,"(closeAll(),1)"); pg.wait_for_timeout(500); E(pg,"(openGuide('goblet_squat'),1)"); pg.wait_for_timeout(500); pg.evaluate("__L.raf=0"); pg.wait_for_timeout(500); r=pg.evaluate("__L.raf"); ok(r>3,f'  and opening it again starts it again ({r})'); ok(not errs,f'no errors {errs[:2]}'); ctx.close()

# ---------- every screen ----------
OKGREEN=re.compile(r'okw|bests|sdot|p-done|st-done|eqr\.on|\.ins\.good|t-on|sxt-s\.all|\.ok|finh|hgr|tpill|okmark|sxd|jlist|li>em|xn|svg>path|dpill|dhd|gsx|slot|bnr|tick|rcl2|starc|stx|eqo|mstate|\.on')   # done, a new best, on target, or gear you have
def screens(b):
    runs=[((390,844),t,'') for t in ('daylight','synth-pulse','kinetic-carbon')]+[(s,'synth-pulse','') for s in ((320,640),(844,390),(1280,800))]
    if QUICK: runs=[((390,844),'daylight',r'^(home|health|menu|sheet (adjust|guide|food)|workout)'),((320,640),'synth-pulse',r'^(home|train|menu|own)')]
    for (w,h),th,only in runs:
        print(f'--- {w}x{h}, {th}'); ctx,pg,errs=new(b,w,h); person(pg,th); pg.add_style_tag(content=STILL); dim={}; over={}; green={}; n=[0]; size=None if w==390 else (w,h)
        def look(pg,name):
            n[0]+=1; pg.wait_for_timeout(90)
            if name!='toast':
                for v,need,p,t in contrast(pg,name): dim.setdefault((p[-60:],t[:14]),(v,name))
            for k,p,a,t in layout(pg): over.setdefault((k,p[-90:]),(a,t,name))
            if th=='synth-pulse' and w==390:
                for p,how,t in pg.evaluate(GREEN):
                    if not OKGREEN.search(p): green.setdefault(p[-70:],(how,t,name))
        missed=walk(pg,look,only,size); ok(not missed and not errs,f'{n[0]} screens and states open {missed[:3] or errs[:2] or ""}'); ok(not dim,f'  every word is dark or light enough to read {sorted((v,k,nm) for k,(v,nm) in dim.items())[:6] or ""}'); ok(not over,f'  nothing on top of anything else, cut off, or off the side {list(over.items())[:5] or ""}')
        if th=='synth-pulse' and w==390: ok(not green,f'  green only on what is done, a new best, on target, or gear you have {list(green.items())[:5] or ""}')
        if w==390: 
            r=pg.evaluate("()=>{ const o=[]; for(const e of document.querySelectorAll('body *')){ const s=getComputedStyle(e); if(s.backgroundImage.includes('gradient')&&!s.backgroundOrigin.split(',').every(x=>x.trim()==='border-box')) o.push(e.className); } return o.slice(0,4); }"); ok(not r,f'  no card has a gradient that starts again under its edge {r or ""}')
        ctx.close()

# ---------- nothing from the web ----------
AWAY=re.compile(r'''(?:src|href)=["']https?:[^"']*|url\(["']?https?:[^)]*|@import[^;]*|(?:fetch|importScripts|WebSocket|EventSource)\(["']?(?:https?|wss?):[^"')]*''')
def offline(b):
    print('--- the page and the app'); t=open(_os.path.join(_R,'dist','index.html')).read(); ok(not AWAY.findall(t),f'dist/index.html loads nothing from the web {AWAY.findall(t)[:2]}'); left=set(re.findall(r'https?://[^\s"\'`<>)]+',t))-{'http://www.w3.org/1999/xhtml','http://www.w3.org/2000/svg','http://www.w3.org/1999/xlink'}; ok(not left,f'  and names no web address at all {list(left)[:3] or ""}')
    r=subprocess.run([sys.executable,'build.py'],cwd=_R,capture_output=True,text=True); ok(r.returncode==0 and open(_os.path.join(_R,'dist','index.html')).read()==t,f'it is the build of the source as it stands {r.stderr[-200:]}'); r=subprocess.run([sys.executable,'build_app.py'],cwd=_R,capture_output=True,text=True); ok(r.returncode==0,f'the app builds: {(r.stdout or r.stderr).strip().splitlines()[-1:]}')
    A=_os.path.join(_R,'app'); a=open(_os.path.join(A,'index.html')).read(); sw=open(_os.path.join(A,'sw.js')).read(); core=json.loads(re.search(r'FILES=(\{.*?\});',sw).group(1)); disk={_os.path.relpath(_os.path.join(p,f),A).replace(_os.sep,'/') for p,_,fs in _os.walk(A) for f in fs}-{'sw.js'}
    away=[(f,AWAY.findall(open(_os.path.join(A,f)).read())[:2]) for f in disk if f.endswith(('.html','.js','.css')) and f!='three.min.js']; away=[x for x in away if x[1]]; ok(not away and {'index.html' if f=='./' else f for f in core}==disk,f'  every file it needs is in its folder and kept for offline ({len(disk)} files) {away[:2] or ""}')
    want={x for x in re.findall(r'(?:src|href)="([^"#:{$]+)"',a)+re.findall(r"BOOT\.show\('([^']+)','([^']+)'\)",a)[0:1] for x in ([x] if isinstance(x,str) else x) if not x.startswith('data')}; ok(want<=disk and len([x for x in want if x.startswith('app.')])==2,f'  every file the page names is there {sorted(want-disk)}')
    import http.server, threading, functools
    class H(http.server.SimpleHTTPRequestHandler):
        def log_message(self,*a): pass
    s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=A)); threading.Thread(target=s.serve_forever,daemon=True).start(); url=f'http://127.0.0.1:{s.server_port}/'
    ctx=b.new_context(viewport={'width':390,'height':844}); pg=ctx.new_page(); req=[]; miss=[]; errs=[]; pg.on('request',lambda r:req.append(r.url)); pg.on('response',lambda r: miss.append(r.url) if r.status>=400 else None); pg.on('pageerror',lambda e:errs.append(str(e)[:200])); pg.goto(url); pg.wait_for_timeout(1500); pg.evaluate("navigator.serviceWorker.ready.then(()=>1)"); pg.wait_for_timeout(1200); ok(not [u for u in req if not u.startswith((url,'data:','blob:'))] and not miss and not errs,f'opened for the first time: nothing asked for outside its folder, nothing missing {miss[:2] or errs[:2] or ""}')
    s.shutdown(); s.server_close(); ctx.set_offline(True); pg.reload(); pg.wait_for_timeout(1500); ok('Welcome to Spotter' in pg.inner_text('body') and pg.evaluate("document.fonts.check('16px Archivo')&&fetch('three.min.js').then(r=>r.ok)"),'with no connection at all it opens again, 3D and font included'); ctx.close()

if __name__=='__main__':
    with sync_playwright() as p:
        b=p.chromium.launch(args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        for q in parts: t=time.time(); globals()[q](b); print(f'   ({q}: {time.time()-t:.0f} sec)',flush=True)
        b.close()
    print('BAD',bad); sys.exit(bool(bad))
