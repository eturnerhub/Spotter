"""Batch 1 checks: engine stability, safety fixes and the move-to-move Ready bar (GEMINI.md items 12 and 14).
Usage: python3 tests/batch1_checks.py   (PASS or FAIL lines, then BAD [...])"""
import os as _os, pathlib as _pl, sys, json; _T=_os.path.dirname(_os.path.abspath(__file__)); _R=_os.path.dirname(_T); _U=_pl.Path(_R,'dist','index.html').as_uri(); sys.path.insert(0,_T)
from gl import page
from playwright.sync_api import sync_playwright
setup=open(_os.path.join(_T,'setup_line.txt')).read().strip(); setup=setup[setup.index('"')+1:setup.rindex('"')]
FF="""ms=>{ if(T){ T.end-=ms; if(T.start) T.start-=ms; if(T.swEnd) T.swEnd-=ms; if(T.hold) T.hold.until-=ms; }
  if(R){ if(R.up) R.st-=ms; else R.end-=ms; if(R.goEnd) R.goEnd-=ms; if(R.goAt) R.goAt-=ms; } if(ui.celeT&&ui.cele){ clearTimeout(ui.celeT); const f=ui.celeF; ui.cele=null; ui.celeF=null; if(f) f(); render(); } onTick(); return 1; }"""
ST="""(()=>{ const items=itemsFor(ui.date), cur=items.find(x=>x.id===ui.active); const pn=document.querySelector('#ses .pane:not(.peek)');
 return JSON.stringify({T:T?{id:T.id,ph:T.phase,set:T.set,hold:T.hold&&T.hold.k,paused:!!T.paused}:null,R:R?{nid:R.nid,next:R.next,left:Math.round((R.end-Date.now())/1000),go:R.go,up:!!R.up,el:R.up?Math.round((Date.now()-R.st)/1000):null,mark:R.mark||0,grn:!!R.grn}:null,
  active:ui.active,edit:ui.edit&&{id:ui.edit.id,k:ui.edit.k,auto:ui.edit.auto,adv:ui.edit.adv},done:cur?doneOf(S.progress[ui.date],cur)+'/'+cur.sets:null,
  btns:pn?[...pn.querySelectorAll('.s-act button')].map(b=>b.textContent.trim()).join(' | '):null, panel:pn?(pn.querySelector('.sxl-p')||{}).textContent.slice(0,140):null, pill:pn?(pn.querySelector('.tpill')||{}).textContent:null}); })()"""
def mk(p,w=390,h=844):
    b,ctx,pg,errs=page(p,w=w,h=h,dpr=1)
    pg.goto(_U); pg.wait_for_timeout(700)
    E(pg,setup); pg.wait_for_timeout(300)
    return b,pg,errs
def E(pg,c): return pg.evaluate("c=>window.__t(c)",c)
def ff(pg,ms): E(pg,f"({FF})({ms})"); pg.wait_for_timeout(60)
def st(pg): return json.loads(E(pg,ST))
def tap(pg,sel): pg.click(sel); pg.wait_for_timeout(120)
def start_day(pg,d):
    E(pg,f"ui.date='{d}'"); E(pg,"go('today')"); pg.wait_for_timeout(300)
    pg.click('[data-act=start]'); pg.wait_for_timeout(900)


bad=[]
def ok(c,msg):
    print(('PASS ' if c else 'FAIL ')+msg)
    if not c: bad.append(msg)
J=lambda pg,c: json.loads(E(pg,c))
with sync_playwright() as p:
    b,pg,errs=mk(p)
    # ---------- warm-ups: 2 to 3 minutes of jumping jacks become marching plus a short burst ----------
    r=J(pg,"""JSON.stringify((()=>{ S.prof.age=45; S.prof.exp='back'; S.prof.limits=[]; S.prof.jog=''; RXK=null; GENV++; const R=RX(), out=[];
      const g=gearOf(todayISO()); const save=cardioPick; cardioPick=(g2,R2,d,role,o)=> role==='warm'? 'jumping_jacks': save(g2,R2,d,role,o);
      try{ for(let k=0;k<7;k++){ const d=addD(todayISO(),k), it=itemsFor(d).filter(x=>!exOf(x).warm); if(!it.length) continue; const B=dayBlocks(d,it,gearOf(d),{});
        out.push(B.warm.filter(x=>['jumping_jacks','march_in_place'].includes(x.ex)).map(x=>[x.ex,x.sec])); } } finally { cardioPick=save; }
      return {gen:R.warm.gen,out}; })())""")
    print('   warm-ups', r)
    seen=[w for w in r['out'] if w]
    ok(r['gen']>=120 and seen and all(any(e=='march_in_place' for e,_ in w) and all(s<=60 for e,s in w if e=='jumping_jacks') for w in seen),
       'a 2 to 3 minute warm-up is marching plus a burst of jumping jacks no longer than a minute')
    ok(all(sum(s for _,s in w)==r['gen'] for w in seen), 'the warm-up keeps its full length')
    # ---------- goblet squat to reverse lunge: about 60% of the two-leg load, snapped down, bodyweight if too heavy ----------
    r=J(pg,"""JSON.stringify((()=>{ const d=todayISO(), y=addD(d,-3); S.progress[y]={d:{x:3},l:{x:[{e:'goblet_squat',r:10,w:25,pr:10},{e:'goblet_squat',r:10,w:25,pr:10},{e:'goblet_squat',r:10,w:25,pr:10}]}}; GENV++; S.updatedAt=Date.now();
      const g1={has:{db:1,bench:1},db:[8,12,25],one:[]}, g2={has:{db:1,bench:1},db:[10,15,20,25],one:[]};
      const a=guessW('reverse_lunge',d,g1,ownW('reverse_lunge',g1)), b=guessW('reverse_lunge',d,g2,ownW('reverse_lunge',g2)), c=guessW('bulgarian_split_squat',d,g1,ownW('bulgarian_split_squat',g1));
      S.progress[y].f={goblet_squat:'h'}; GENV++; S.updatedAt=Date.now(); const h=guessW('reverse_lunge',d,{has:{db:1},db:[5,6,7,8,12,25],one:[]},[5,6,7,8,12,25]);
      delete S.progress[y]; GENV++; return {a,b,c,h}; })())""")
    print('   lunge guesses', r)
    ok(r['a']==8, 'goblet squat 25 to reverse lunge with 8, 12 and 25 lb pairs: 8 lb a hand (15 lb total)')
    ok(r['b']=='bw', 'with 10 lb as the lightest pair: bodyweight first')
    ok(r['c']==8, 'the same for a Bulgarian split squat')
    ok(r['h']==6, 'a goblet squat rated hard counts for 15% less (6 lb a hand)')
    r=J(pg,"""JSON.stringify((()=>{ const d=todayISO(), g={has:{db:1,bench:1},db:[8,12,25],one:[]}; const P=presc('reverse_lunge','comp',d,g,{phase:0}); return {P,rr:repRange('comp','reverse_lunge',0),rs:repRange('comp','reverse_lunge',1),pw:repRange('comp','ath_db_push_press',0)}; })())""")
    ok(r['rr']==[8,12] and r['rs']==[6,8], f"one-leg lower lifts use 8 to 12, then 6 to 8 ({r['rr']} {r['rs']})")
    ok(r['pw']==[5,8], 'a loaded power move stays at 5 to 8 reps')
    # ---------- no steep weight drops ----------
    r=J(pg,"""JSON.stringify((()=>{ const d=todayISO(), y=addD(d,-3), g={has:{db:1,bench:1},db:[8,12,25],one:[]};
      S.progress[y]={d:{x:3},l:{x:[{e:'db_bench_press',r:9,w:25,pr:12},{e:'db_bench_press',r:9,w:25,pr:12},{e:'db_bench_press',r:8,w:25,pr:12}]}}; GENV++; S.updatedAt=Date.now();
      const P=presc('db_bench_press','anchor',d,g,{phase:0}); delete S.progress[y]; GENV++; return P; })())""")
    ok(r['wt']=='25' and r['reps']>=8, f"short of 12 at 25 lb but 8 or more clean reps: stays at 25, fewer reps ({r})")
    # ---------- pregnancy: Finish screen, food, cardio, projection ----------
    r=J(pg,"""JSON.stringify((()=>{ const keep=clone(S.prof), kb=clone(S.body); S.prof.sex='f'; S.prof.eat='less'; S.body.lb=180; S.gear.sets[S.gear.def].has.sauna=1; S.gear.sets[S.gear.def].has.coldplunge=1;
      S.prof.stage=''; RXK=null; GENV++; const d=todayISO(), it=itemsFor(d), off=recAfter(it.length?it:[{ex:'goblet_squat'}],d), f0=foodTargets(), wk0=RX().cardio.wk;
      S.prof.stage='preg'; S.prof.due=addD(d,7*15); RXK=null; GENV++; const on=recAfter(it.length?it:[{ex:'goblet_squat'}],d), f1=foodTargets(), wk1=RX().cardio.wk, pj=projectBody(3);
      S.prof.due=addD(d,7*10); const f2=foodTargets();
      const out={off:/Sauna|sauna|plunge/.test(off), on:/Sauna|sauna|steam|bath|plunge/i.test(on), f0:[f0.cal,f0.maint,f0.lose], f1:[f1.cal,f1.maint,f1.lose,f1.add], f2:[f2.cal,f2.maint,f2.add], wk0, wk1, lb:[pj[0].lb,pj[3].lb]};
      S.prof=keep; S.body=kb; RXK=null; GENV++; return out; })())""")
    print('   pregnancy', r)
    ok(r['off'] and not r['on'], 'pregnant: no sauna, steam room, hot bath or cold plunge on the Finish screen')
    ok(r['f0'][2] and r['f0'][0]<r['f0'][1], 'not pregnant, eating less: a deficit')
    ok(not r['f1'][2] and r['f1'][3]==340 and abs(r['f1'][0]-(r['f1'][1]+340))<=10, '25 weeks pregnant: what you burn plus about 340, never a deficit')
    ok(r['f2'][2]==450 and abs(r['f2'][0]-(r['f2'][1]+450))<=10, '10 weeks to go: what you burn plus about 450')
    ok(r['wk1']<r['wk0'], 'pregnant: no extra fat-loss cardio')
    ok(r['lb'][1]>=r['lb'][0]-.5, 'pregnant: no weight-loss projection')
    # ---------- adaptive time steppers ----------
    r=J(pg,"""JSON.stringify((()=>{ let s=30, n=0; const up=[]; while(s<3600&&n<80){ s=tStep(s,1,5,TMAX); up.push(s); n++; } let t=3600, m=0; const dn=[]; while(t>30&&m<80){ t=tStep(t,-1,5,TMAX); dn.push(t); m++; }
      return {n,m,up,dn,b:[tStep(52,1),tStep(300,-1),tStep(900,1),tStep(67,-1),tStep(3590,1),tStep(5,-1,5)]}; })())""")
    print('   steps up', r['up']); print('   boundaries', r['b'])
    ok(r['up'][-1]==3600 and r['n']<=41, f"30 seconds to 60 minutes in {r['n']} taps (the steps asked for: 5 s, 15 s, 1 min, 5 min)")
    q=J(pg,"JSON.stringify([[1200,1800],[600,1800],[900,3600]].map(([a,z])=>{ let s=a,n=0; while(s<z&&n<50){ s=tStep(s,1); n++; } return n; }))")
    ok(q==[2,8,9], f"from 20 minutes to 30: 2 taps; 10 to 30: 8; 15 to 60: 9 ({q})")
    ok(r['dn'][-1]==30 and sorted(r['dn'],reverse=True)==r['dn'], f"and back down in {r['m']} taps")
    ok(r['b']==[55,285,1200,60,3600,5], 'steps land on whole marks and the bands meet cleanly')
    ok(E(pg,"tLen(1800)")=='30:00' and E(pg,"tLen(45)")=='45s', 'lengths read as minutes and seconds')
    # ---------- play days: the day itself, and only main-work moves are dropped ----------
    r=J(pg,"""JSON.stringify((()=>{ const d=todayISO(), dw=dowOf(d), keep=clone(S.prof.sports); S.prof.sports={tennis:{s:'in',days:[dw]}}; GENV++;
      const g=sportGuard(d); S.prof.sports=keep; GENV++; return g? {ms:[...g.ms],why:g.why}: null; })())""")
    ok(r and any('today' in w for w in r['why']), f'playing today counts, not just tomorrow {r}')
    # ---------- skip this week leaves the usual level alone ----------
    r=J(pg,"""JSON.stringify((()=>{ S.pref.mus={}; const t=document.createElement('button'); t.dataset.act='mlvset'; t.dataset.m='chest'; t.dataset.v='-2'; document.body.appendChild(t); t.click(); t.remove();
      return {skip:(S.pref.skip||{}).chest, mus:(S.pref.mus||{}).chest||0}; })())""")
    ok(r['skip'] and r['mus']==0, f'skip this week: no permanent change to the level {r}')
    # ---------- deleting an equipment set leaves nothing pointing at it ----------
    r=J(pg,"""JSON.stringify((()=>{ const id='zz1'; S.gear.sets[id]=cleanGearSet(id,GEAR_PRESETS.bw); const ws=wkStart(todayISO()); S.weekGear[ws]=id; S.weeks[S.wmain].gear=id; S.gearTmp={g:id,to:addD(todayISO(),2)};
      ui.loSel=id; const t=document.createElement('button'); t.dataset.act='lodel'; document.body.appendChild(t); t.click(); t.click(); t.remove();
      return {gone:!S.gear.sets[id], wk:S.weekGear[ws]||null, tpl:S.weeks[S.wmain].gear||null, tmp:S.gearTmp||null}; })())""")
    ok(r['gone'] and not r['wk'] and not r['tpl'] and not r['tmp'], f'equipment deleted: weeks, templates and temporary equipment let go of it {r}')
    # ---------- the presets have room to walk or run ----------
    ok(E(pg,"!!GEAR_PRESETS.home.has.out&&!!GEAR_PRESETS.bw.has.out"), 'home and bodyweight equipment include room to walk or run')
    ok(E(pg,"!EX.lnd_lateral_hop_stick.uni&&!EX.lnd_quarter_turn_stick.uni&&!(NEED.bal_barre_squat_pulse||{}).load&&EX.jump_rope.kind==='int'"), 'catalog fixes: alternating drills, bodyweight barre pulse, jump rope intervals')
    ok(E(pg,"['ath_db_push_press','yog_downward_dog','yog_warrior_1'].every(k=>LIMITS.shoulder.ex.includes(k))&&['inchworm','burpee','yog_downward_dog'].every(k=>LIMITS.wrist.ex.includes(k))&&LIMITS.knee.ex.includes('ath_lateral_shuffle')&&!!EX.hip_flexor_stretch.risk.knee"), 'joint limits and the knee padding note')
    ok(E(pg,"!Object.values(EX).some(e=>(e.steps||[]).some(s=>/Switch sides halfway/.test(s)))"), 'no stretch says switch sides halfway')
    print('   errs', errs[:3]); b.close()

    # ---------- between moves: the next move straight away, a count-up first for the same muscle, then Ready; nothing starts by itself ----------
    # (a bonus workout today, so the checks don't depend on the weekday: goblet squat, then a timed wall sit for the same
    #  main muscle, then two more lifts)
    b,pg,errs=mk(p); d=E(pg,"todayISO()")
    E(pg,"""(()=>{ const d=todayISO(); S.bonus[d]={name:'Test',rec:0,mins:40,items:[{id:'bx1',ex:'goblet_squat',sets:3,reps:10,wt:'25'},{id:'bx2',ex:'wall_sit',sets:2,sec:30,wt:'bw'},{id:'bx3',ex:'db_rdl',sets:3,reps:10,wt:'25'},{id:'bx4',ex:'reverse_lunge',sets:2,reps:10,wt:'12'}]}; S.gen[d]={name:'Test',type:'full',mins:40,items:S.bonus[d].items}; GENV++; persist(); return 0; })()""")
    print('   bonus today', E(pg,"JSON.stringify(itemsFor(todayISO()).filter(x=>!exOf(x).warm&&!x.blk).map(x=>x.ex))")); start_day(pg,d)
    r=J(pg,"""JSON.stringify((()=>{ const items=itemsFor(ui.date).filter(x=>!exOf(x).warm&&!x.blk); const a=items[0];
      const shared=(x,y)=>Object.keys(exOf(x).m).some(m=>exOf(x).m[m]>=1&&(exOf(y).m[m]||0)>=1);
      const k=Object.keys(EX).find(k=>!EX[k].warm&&EX[k].type==='time'&&!EX[k].uni&&avail(k,gearOf(ui.date))&&Object.keys(EX[k].m).some(m=>EX[k].m[m]>=1&&(exOf(a).m[m]||0)>=1));
      (S.subs[ui.date]=S.subs[ui.date]||{})[items[1].id]=k; persist(); return {a:a.id,b:items[1].id,k,sets:a.sets}; })())""")
    print('   pair', r)
    E(pg,f"(()=>{{ ui.active='{r['a']}'; render(); for(let i=0;i<{r['sets']}-1;i++){{ setLog(ui.date,itemsFor(ui.date).find(x=>x.id==='{r['a']}'),i,{{r:10,w:0,pr:10}}); prog(ui.date).d['{r['a']}']=i+1; }} persist(); render(); return 1; }})()")
    pg.wait_for_timeout(300); pg.click('#ses .pane:not(.peek) [data-act=set]'); pg.wait_for_timeout(500); ff(pg,1500)
    s=st(pg); ok(s['R'] and s['R']['up'] and s['R']['mark']>=60 and s['R']['mark']<=90, f"next move shares a main muscle: count-up with a 60 to 90 second mark {s['R']}")
    ok(s['active']==r['b'] and s['pill'].startswith('Rested'), f"straight after the moment the next move is up, its Ready bar counting the rest first {s['active']} {s['pill']}")
    ok(E(pg,"(document.querySelector('#ses .pane:not(.peek) .tpill')||{}).tagName")=='BUTTON', 'the count-up is the Ready bar: a button, tap to start now')
    ok('Start' in (s['btns'] or ''), f"its own Start button, no rest buttons {s['btns']}")
    ff(pg,30000); s=st(pg); ok(s['active']==r['b'] and s['pill'].startswith('Rested') and not s['T'], f"half a minute on: still counting, nothing started {s['pill']}")
    pg.wait_for_timeout(500); pg.screenshot(path=_os.path.join(_T,'out','b1_countup.png'))
    ff(pg,(s['R']['mark']-s['R']['el']+1)*1000); s=st(pg); ok(not s['R'] and s['pill'].startswith('Ready') and not s['T'], f"at the mark: Ready lands, the count stops, the timed move still waits for you {s['R']} {s['T']} {s['pill']}")
    cls=E(pg,"(document.querySelector('#ses .pane:not(.peek) .sx3')||{}).className||''"); ok('tm-rdy' in cls and 'tm-pop' in cls, f'the Ready bar lands green {cls}')
    pg.wait_for_timeout(1200); pg.screenshot(path=_os.path.join(_T,'out','b1_countup_green.png'))
    ff(pg,180000); s=st(pg); ok(not s['R'] and not s['T'] and s['active']==r['b'] and s['pill'].startswith('Ready'), f"minutes later: still Ready, nothing started or moved on {s['R']} {s['T']} {s['active']}")
    tap(pg,'#ses .pane:not(.peek) .tpill.rdyb'); s=st(pg); ok(s['T'] and s['T']['ph']=='lead', f"tap Ready on a timed move: its timer counts in {s['T']}")
    E(pg,"(()=>{ stopTimed&&stopTimed(); return 1; })()") if E(pg,"typeof stopTimed==='function'") else None
    # a two-sided hold logs one side's seconds
    k2=E(pg,"Object.keys(EX).find(k=>EX[k].type==='time'&&EX[k].uni&&!EX[k].warm&&avail(k,gearOf(ui.date)))")
    if k2:
        E(pg,f"(()=>{{ const it=itemsFor(ui.date).find(x=>x.id==='{r['b']}'); (S.subs[ui.date]=S.subs[ui.date]||{{}})['{r['b']}']='{k2}'; persist(); stopRest(true); ui.active='{r['b']}'; render(); startWork('{r['b']}'); return 1; }})()")
        ff(pg,200000); ff(pg,2000); ff(pg,2000)
        r2=J(pg,f"JSON.stringify((()=>{{ const it=itemsFor(ui.date).find(x=>x.id==='{r['b']}'); return {{sec:it.sec, log:(S.progress[ui.date].l['{r['b']}']||[])[0]||null}}; }})())")
        ok(r2['log'] and r2['log'].get('s')==r2['sec'], f"two-sided hold: logged {r2['log']} against {r2['sec']} a side")
    # ---------- tired: the next lifts for the same muscle come down a step ----------
    r=J(pg,"""JSON.stringify((()=>{ const d=ui.date, items=itemsFor(d).filter(x=>!exOf(x).warm&&!x.blk&&exOf(x).type==='reps'); const src=items.find(x=>items.some(y=>y!==x&&doneOf(S.progress[d],y)===0&&Object.keys(exOf(x).m).some(m=>exOf(x).m[m]>=1&&(exOf(y).m[m]||0)>=1)));
      if(!src) return null; const tgt=items.find(y=>y!==src&&doneOf(S.progress[d],y)===0&&Object.keys(exOf(src).m).some(m=>exOf(src).m[m]>=1&&(exOf(y).m[m]||0)>=1)); const before={wt:tgt.wt,reps:tgt.reps};
      const n=damp(d,src); const after=itemsFor(d).find(x=>x.id===tgt.id); return {n,before,after:{wt:after.wt,reps:after.reps},note:dampNote(d,after),again:damp(d,src)}; })())""")
    print('   tired', r)
    if r: ok(r['n']>=1 and (r['after']['wt']!=r['before']['wt'] or r['after']['reps']==r['before']['reps']-2) and r['note'] and r['again']==0, 'a lift still to come for the same muscle comes down a step, once, with a note')
    print('   errs', errs[:3]); b.close()
print('BAD',bad)
