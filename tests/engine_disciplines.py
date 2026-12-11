import os as _os, pathlib as _pl; _T=_os.path.dirname(_os.path.abspath(__file__)); _R=_os.path.dirname(_T); _U=_pl.Path(_R,'dist','index.html').as_uri(); _O=_os.path.join(_T,'out'); _os.makedirs(_O,exist_ok=True)
# disciplines and sports: what changes in two weeks of workouts for each choice
import sys, json; sys.path.insert(0,_T)
from gl import page
from playwright.sync_api import sync_playwright
setup=open(_os.path.join(_T,'setup_line.txt')).read().strip(); setup=setup[setup.index('"')+1:setup.rindex('"')]
def E(pg,c): return pg.evaluate("c=>window.__t(c)",c)
SUM="""(()=>{ GENV++; RXV=null; genFresh(); const t=todayISO(); let n=0,bw=0,wt=0,card=0,shad=0,steady=0,warm=[],cool=[],adds=[],why=[],guardHit=[],mob=0;
  for(let k=0;k<14;k++){ const d=addD(t,k), r=planOf(d); if(!r.L) continue; n++; const its=itemsFor(d);
    for(const x of its){ const e=exOf(x), ph=phaseOf(x);
      if(ph==='main'){ if(isBwMove(x.ex)) bw++; else wt++; }
      if(ph==='cardio'){ card+=(x.sec||0)*(x.sets||1)/60; if(x.ex==='shadow_boxing') shad++; if(e.kind!=='int') steady++; }
      if(ph==='warm'&&!e.cardio) mob++;
      if(ph==='warm') warm.push(x.ex); if(ph==='cool') cool.push(x.ex); }
    const A=genDay(d); if(A) for(const w of A.why) if(/builds|bodyweight skill|today goes easy/.test(w)) why.push(dayTitle(d).slice(0,3)+': '+w);
    const SG=sportGuard(d); if(SG&&A){ const hit=A.items.filter(x=>[...SG.ms].some(m=>(EX[x.ex].m[m]||0)>=.5)).map(x=>x.ex); guardHit.push(nice(d,{weekday:'short'})+'(eve)'+':'+(hit.join('/')||'none')); } }
  const top=a=>Object.entries(a.reduce((o,k)=>(o[k]=(o[k]||0)+1,o),{})).sort((a,b)=>b[1]-a[1]).slice(0,5).map(x=>x[0]+'x'+x[1]).join(' ');
  return `days ${n} | lift bw ${bw} wt ${wt} | cardio min ${card.toFixed(0)} (shadow ${shad}, steady ${steady}) | warm mobility ${mob} | warm: ${top(warm)} | cool: ${top(cool)}\\n     ${why.slice(0,5).join('\\n     ')}${guardHit.length?'\\n     guard: '+guardHit.join('  '):''}`; })()"""
CASES=[('baseline (no picks)', "S.prof.disc={}; S.prof.sports={};"),
  ('calisthenics main', "S.prof.disc={strength:'main',calis:'main'}; S.prof.sports={};"),
  ('calisthenics sprinkled', "S.prof.disc={strength:'main',calis:'some'}; S.prof.sports={};"),
  ('cardio main', "S.prof.disc={strength:'main',cardio:'main'}; S.prof.sports={};"),
  ('endurance main', "S.prof.disc={strength:'main',endurance:'main'}; S.prof.sports={};"),
  ('combat main', "S.prof.disc={strength:'main',combat:'main'}; S.prof.sports={};"),
  ('mobility main', "S.prof.disc={strength:'main',mobility:'main'}; S.prof.sports={};"),
  ('strength sprinkled, cardio main', "S.prof.disc={strength:'some',cardio:'main'}; S.prof.sports={};"),
  ('golf in season Sat', "S.prof.disc={strength:'main',cardio:'some'}; S.prof.sports={golf:{s:'in',days:[5]}};"),
  ('golf off season', "S.prof.disc={strength:'main',cardio:'some'}; S.prof.sports={golf:{s:'off',days:[]}};"),
  ('pickleball in season Tue Thu', "S.prof.disc={strength:'main',cardio:'some'}; S.prof.sports={pickle:{s:'in',days:[1,3]}};"),
  ('hiking + gardening, paused ski', "S.prof.disc={strength:'main',cardio:'some'}; S.prof.sports={hike:{s:'in',days:[6]},garden:{s:'off',days:[]},ski:{s:'pause',days:[]}};")]
with sync_playwright() as p:
    b,ctx,pg,errs=page(p,w=390,h=844,dpr=1); pg.goto(_U); pg.wait_for_timeout(600); E(pg,setup); pg.wait_for_timeout(300)
    E(pg,"(()=>{ const g=gearOf(todayISO()); Object.assign(g.has,{out:1,pullup:1,bands:1,bench:1}); S.prof.mins=45; S.prof.days=4; persist(); })()")
    for name,code in CASES:
        print(name.ljust(34), E(pg,"(()=>{"+code+" persist(); return "+SUM+"; })()"))
    print('rx why (golf in season):', E(pg,"(()=>{ S.prof.disc={strength:'main'}; S.prof.sports={golf:{s:'in',days:[5]}}; RXV=null; GENV++; return RX().why.filter(w=>/Golf|focus|Bodyweight/.test(w[1])).map(w=>w[1]+': '+w[2]).join(' || '); })()"))
    print('errs',errs[:3]); b.close()
