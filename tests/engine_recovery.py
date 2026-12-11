import os as _os, pathlib as _pl; _T=_os.path.dirname(_os.path.abspath(__file__)); _R=_os.path.dirname(_T); _U=_pl.Path(_R,'dist','index.html').as_uri(); _O=_os.path.join(_T,'out'); _os.makedirs(_O,exist_ok=True)
# what the engine builds with recovery gear: tools in cool-downs, heat, cold and breathing on rest and stretching days, and never cold on a lifting day
import sys, json; sys.path.insert(0,_T)
from gl import page
from playwright.sync_api import sync_playwright
setup=open(_os.path.join(_T,'setup_line.txt')).read().strip(); setup=setup[setup.index('"')+1:setup.rindex('"')]
def E(pg,c): return pg.evaluate("c=>window.__t(c)",c)
with sync_playwright() as p:
    b,ctx,pg,errs=page(p,w=390,h=844,dpr=1); pg.goto(_U); pg.wait_for_timeout(600); E(pg,setup); pg.wait_for_timeout(300)
    for label,gear,kind in [('no recovery gear','{}','full'),('foam roller + sauna + cold plunge','{foam:1,sauna:1,coldplunge:1}','full'),('massage gun + ball, body-care mode','{massagegun:1,massageball:1}','care')]:
        print('==',label, E(pg,f"""(()=>{{ const g=gearOf(todayISO()); for(const k of REC_GEAR) delete g.has[k]; Object.assign(g.has,{gear}); S.prof.kind='{kind}'; persist(); genFresh(); const out=[]; let coldLift=0;
          for(let k=0;k<7;k++){{ const d=addD(todayISO(),k), r=planOf(d);
            if(r.L){{ const its=itemsFor(d), cool=its.filter(x=>phaseOf(x)==='cool'); if(liftDay(d)&&its.some(x=>exOf(x).cold)) coldLift++;
              out.push(dayTitle(d).slice(0,12)+' ('+minsOf(its)+' min): '+cool.map(x=>exOf(x).name+(exOf(x).rec?' '+(x.sec*(exOf(x).uni?2:1))+'s':'')).join(', ')); }}
            else {{ const P=recoveryPlan(d); out.push('Rest day ('+P.mins+' min): '+P.str.map(k=>EX[k].name).join(', ')+' || why: '+P.why.slice(-2).join(' ')); }} }}
          return '\\n   '+out.join('\\n   ')+'\\n   cold on a lifting day: '+coldLift; }})()"""))
    print('== stretch-only mode, all recovery gear', E(pg,"""(()=>{ const g=gearOf(todayISO()); for(const k of REC_GEAR) g.has[k]=1; S.prof.kind='stretch'; persist(); genFresh(); const out=[];
          for(let k=0;k<4;k++){ const d=addD(todayISO(),k), r=planOf(d); if(r.L) out.push(r.L.name+' ('+minsOf(itemsFor(d))+' min): '+itemsFor(d).filter(x=>phaseOf(x)==='cool').map(x=>exOf(x).name).join(', ')); } return '\\n   '+out.join('\\n   '); })()"""))
    print('errs',errs[:3]); b.close()
