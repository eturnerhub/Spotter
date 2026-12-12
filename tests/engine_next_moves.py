import os as _os, pathlib as _pl; _T=_os.path.dirname(_os.path.abspath(__file__)); _R=_os.path.dirname(_T); _U=_pl.Path(_R,'dist','index.html').as_uri(); _O=_os.path.join(_T,'out'); _os.makedirs(_O,exist_ok=True)
# the newer library (data_next.js): which moves each discipline and sport brings, crisp power reps, nothing counted that shouldn't be,
# and limits, pregnancy swaps and notes doing their jobs
import sys, json; sys.path.insert(0,_T)
from gl import page
from playwright.sync_api import sync_playwright
setup=open(_os.path.join(_T,'setup_line.txt')).read().strip(); setup=setup[setup.index('"')+1:setup.rindex('"')]
def E(pg,c): return pg.evaluate("c=>window.__t(c)",c)
SUM="""(()=>{ GENV++; RXV=null; genFresh(); const t=todayISO(), NX=new Set(Object.keys(EX_NEXT)), used={}, bad=[], NO=new Set(window.__NO||[]), notes=new Set(); let pw=0, pwBad=0, ncVol=0;
  for(let k=0;k<14;k++){ const d=addD(t,k), r=planOf(d); if(!r.L) continue; const its=itemsFor(d);
    for(const x of its){ if(NX.has(x.ex)) used[x.ex]=(used[x.ex]||0)+1; if(NO.has(x.ex)) bad.push(x.ex);
      if(EX[x.ex].pw&&!x.blk){ pw++; if(!(x.reps>=5&&x.reps<=8)) pwBad++; } const n=riskNote(x.ex); if(n) notes.add(x.ex+': '+n.slice(0,60));
      if(EX[x.ex].nc){ const o={}; addVol(o,x,1); ncVol+=Object.values(o).reduce((a,b)=>a+b,0); } } }
  const A=Object.entries(used).sort((a,b)=>b[1]-a[1]).map(([k,v])=>k+'x'+v);
  return `${A.length} new moves: ${A.slice(0,9).join(' ')}\\n     power sets ${pw} (outside 5 to 8 reps: ${pwBad}) | weekly sets counted from jumps/landings: ${ncVol} | SET-ASIDE MOVES USED: ${bad.length? [...new Set(bad)].join(','): 'none'}${notes.size? '\\n     notes: '+[...notes].slice(0,3).join(' / '): ''}`; })()"""
LIMK="LIMITS.knee.ex"; LIMB="LIMITS.back.ex"
CASES=[('nothing new picked',"{disc:{strength:'main',cardio:'some'},sports:{}}",'[]'),
  ('yoga main',"{disc:{strength:'main',yoga:'main'},sports:{}}",'[]'),
  ('yoga sprinkled in',"{disc:{strength:'main',yoga:'some'},sports:{}}",'[]'),
  ('dance main',"{disc:{strength:'main',dance:'main'},sports:{}}",'[]'),
  ('athletic main',"{disc:{strength:'main',athletic:'main'},sports:{}}",'[]'),
  ('golf in season',"{disc:{strength:'main'},sports:{golf:{s:'in',days:[5]}}}",'[]'),
  ('tennis + court sports',"{disc:{strength:'main'},sports:{tennis:{s:'in',days:[2]},court:{s:'off',days:[]}}}",'[]'),
  ('paddling (rotational core)',"{disc:{strength:'main'},sports:{paddle:{s:'off',days:[]}}}",'[]'),
  ('athletic main + bad knee',"{disc:{strength:'main',athletic:'main',yoga:'some'},sports:{court:{s:'off',days:[]}},limits:['knee']}",LIMK),
  ('tennis + bad back',"{disc:{strength:'main',yoga:'some'},sports:{tennis:{s:'off',days:[]}},limits:['back']}",LIMB),
  ('pregnant 26 wk, athletic + yoga',"{disc:{strength:'main',athletic:'main',yoga:'main'},sports:{tennis:{s:'off',days:[]}},stage:'preg',due:addD(todayISO(),98)}","[...JUMPS,...SUPINE,...PRONE]")]
with sync_playwright() as p:
    b,ctx,pg,errs=page(p,w=390,h=844,dpr=1); pg.goto(_U); pg.wait_for_timeout(600); E(pg,setup); pg.wait_for_timeout(300)
    E(pg,"(()=>{ const g=gearOf(todayISO()); Object.assign(g.has,{out:1,pullup:1,bands:1,bench:1,chair:1,step:1}); S.prof.mins=45; S.prof.days=4; persist(); })()")
    for name,st,no in CASES:
        print(name.ljust(32), E(pg,f"(()=>{{ Object.assign(S.prof,{{limits:[],stage:'',due:''}},{st}); window.__NO={no}; persist(); return {SUM}; }})()"))
    print('baseline swaps offer no new moves:', E(pg,"(()=>{ Object.assign(S.prof,{disc:{strength:'main'},sports:{},limits:[],stage:''}); persist(); const NX=new Set(Object.keys(EX_NEXT)); return ['goblet_squat','db_bench_press','plank','one_arm_row'].every(k=>!alts(k,14).some(([x])=>NX.has(x))); })()"))
    print('athletic on: squat swaps still skip uncounted jumps:', E(pg,"(()=>{ S.prof.disc={strength:'main',athletic:'main'}; persist(); return !alts('goblet_squat',20).some(([x])=>EX[x].nc); })()"))
    print('errs',errs[:3]); b.close()
