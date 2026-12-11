import os as _os, pathlib as _pl; _T=_os.path.dirname(_os.path.abspath(__file__)); _R=_os.path.dirname(_T); _U=_pl.Path(_R,'dist','index.html').as_uri(); _O=_os.path.join(_T,'out'); _os.makedirs(_O,exist_ok=True)
# cycle and life stage: two weeks of plans for each stage, checked against its rules
import sys, json; sys.path.insert(0,_T)
from gl import page
from playwright.sync_api import sync_playwright
setup=open(_os.path.join(_T,'setup_line.txt')).read().strip(); setup=setup[setup.index('"')+1:setup.rindex('"')]
def E(pg,c): return pg.evaluate("c=>window.__t(c)",c)
SUM="""(()=>{ GENV++; RXV=null; genFresh(); const t=todayISO(), bad=[], cnt={sets:0,days:0,gentle:0,pf:0,ups:0,warm:{},card:{},cool:{},adds:[]};
  const NO=new Set(window.__NO||[]);
  for(let k=0;k<14;k++){ const d=addD(t,k), r=planOf(d); if(!r.L) continue; cnt.days++; if(r.L.name==='Gentle recovery') cnt.gentle++;
    const its=itemsFor(d);
    for(const x of its){ const ph=phaseOf(x); if(NO.has(x.ex)) bad.push(nice(d,{weekday:'short'})+':'+x.ex); if(x.ex==='rec_pelvic_floor') cnt.pf++;
      if(ph==='main') cnt.sets+=+x.sets||0; if(x.pg&&x.pg[0]==='up') cnt.ups++;
      const b= ph==='warm'? cnt.warm: ph==='cardio'? cnt.card: ph==='cool'? cnt.cool: null; if(b) b[x.ex]=(b[x.ex]||0)+1; }
    if(r.L.rx){ for(const k2 of [...(r.L.rx.mob||[]),...(r.L.rx.str||[])]){ if(NO.has(k2)) bad.push(nice(d,{weekday:'short'})+':'+k2); if(k2==='rec_pelvic_floor') cnt.pf++; } }
    const A=genDay(d); if(A) for(const w of A.why) if(/steady and upright|Cramps|low-energy/.test(w)) cnt.adds.push(w.slice(0,70)); }
  const top=o=>Object.entries(o).sort((a,b)=>b[1]-a[1]).slice(0,4).map(x=>x[0]+'x'+x[1]).join(' ');
  const R=RX(); return `days ${cnt.days} (gentle ${cnt.gentle}) | work sets ${cnt.sets} | weight ups ${cnt.ups} | pelvic floor ${cnt.pf} | bursts ${R.cardio.ints} | BROKEN RULES ${bad.length? bad.slice(0,6).join(' '): 'none'}\\n     warm ${top(cnt.warm)} | cardio ${top(cnt.card)} | cool ${top(cnt.cool)}${cnt.adds.length? '\\n     '+[...new Set(cnt.adds)].slice(0,3).join(' / '): ''}\\n     reason: ${(R.why[0]||[])[1]||''}: ${((R.why[0]||[])[2]||'').slice(0,150)}`; })()"""
NOW="todayISO()"
CASES=[('no stage','{}','[]'),
  ('pregnant, 10 weeks',"{stage:'preg',due:addD(todayISO(),30*7)}","HEATX.concat(COLDX)"),
  ('pregnant, 26 weeks',"{stage:'preg',due:addD(todayISO(),14*7)}","[...HEATX,...COLDX,...SUPINE,...PRONE,...JUMPS]"),
  ('after birth, 3 weeks, not cleared',"{stage:'post',born:addD(todayISO(),-21),clear:0}","['inchworm',...PRONE,...JUMPS,...RUNS]"),
  ('after birth, 8 weeks, cleared',"{stage:'post',born:addD(todayISO(),-56),clear:1}","[...JUMPS,...RUNS]"),
  ('after birth, 20 weeks, cleared',"{stage:'post',born:addD(todayISO(),-140),clear:1}","[]"),
  ('menopause',"{stage:'meno'}","[]")]
with sync_playwright() as p:
    b,ctx,pg,errs=page(p,w=390,h=844,dpr=1); pg.goto(_U); pg.wait_for_timeout(600); E(pg,setup); pg.wait_for_timeout(300)
    E(pg,"(()=>{ const g=gearOf(todayISO()); Object.assign(g.has,{out:1,pullup:1,bands:1,bench:1,sauna:1,coldplunge:1,foam:1}); S.prof.mins=45; S.prof.days=4; S.prof.jog='twenty'; persist(); })()")
    for name,st,no in CASES:
        print(name.ljust(32), E(pg,f"(()=>{{ Object.assign(S.prof,{{stage:'',due:'',born:'',clear:0}},{st}); window.__NO={no}; persist(); return {SUM}; }})()"))
    # period cramps today
    print('period cramps today'.ljust(32), E(pg,"""(()=>{ Object.assign(S.prof,{stage:'',cyc:1}); persist(); const d=todayISO(); let x=d; for(let k=0;k<7;k++){ x=addD(d,k); if(genDay(x)) break; }
      const before=itemsFor(x).filter(i=>phaseOf(i)!=='warm').map(i=>i.ex+'x'+i.sets).join(','); roughSet(x,'pc'); GENV++; genFresh(); const its=itemsFor(x);
      const out=`${nice(x,{weekday:'short'})} cardio ${its.filter(i=>phaseOf(i)==='cardio').map(i=>i.ex)} | cool ${its.filter(i=>phaseOf(i)==='cool').map(i=>i.ex).join(',')} | why ${genDay(x).why.find(w=>/Cramps/.test(w))?'yes':'NO'} | options ${roughOpts().map(o=>o[0]).join(',')}`;
      roughSet(x,''); S.prof.cyc=0; persist(); return out+' | options off '+roughOpts().map(o=>o[0]).join(','); })()"""))
    print('errs',errs[:3]); b.close()
