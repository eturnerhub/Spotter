import os as _os, pathlib as _pl; _T=_os.path.dirname(_os.path.abspath(__file__)); _R=_os.path.dirname(_T); _U=_pl.Path(_R,'dist','index.html').as_uri(); _O=_os.path.join(_T,'out'); _os.makedirs(_O,exist_ok=True)
# Spotter phase 1 flows: first run, migration of an older save, logging sets, gear switching, every tab
import sys, json
sys.path.insert(0,_T)
from gl import page
from playwright.sync_api import sync_playwright
URL=_U
OUT=_os.path.join(_O,'sp_')
W=int(sys.argv[1]) if len(sys.argv)>1 else 390
H=844 if W<600 else 900
DARK=len(sys.argv)>2 and sys.argv[2]=='dark'
tag=f'{W}{"d" if DARK else ""}'
LEGACY="""()=>{ const P=ethanPlan(); const up=Object.values(P.loadouts).find(L=>L.name==='Upper'), t=todayISO(), prog={};
  for(const k of [-9,-8,-6,-5,-2]){ const d=addD(t,k), r=P.week[dowOf(d)]; if(!r) continue; const L=P.loadouts[r], o={d:{}}; L.items.forEach((it,i)=>{ if(i<4) o.d[it.id]=it.sets; }); o.s=Date.now()-86400000*(-k)-3600000; o.e=o.s+2400000; prog[d]=o; }
  return {v:3, loadouts:P.loadouts, week:P.week, overrides:{}, subs:{}, mods:{}, focus:null, progress:prog,
    body:{hIn:72,lb:140,goal:155,fat:'lean',goalName:'Cruise',goalDate:'2026-12-27',focus:['legs']}, light:{goal:true,every4:false,start:''}, rest:60, sound:true, since:addD(t,-12), updatedAt:Date.now()}; }"""
def E(pg,code):
    return pg.evaluate("c=>window.__t(c)", code)
def shot(pg,name,full=False):
    pg.wait_for_timeout(350); E(pg,"paintStills(true)"); pg.wait_for_timeout(200)
    pg.screenshot(path=f'{OUT}{tag}_{name}.png', full_page=full)
def main():
 with sync_playwright() as p:
     b,ctx,pg,errs=page(p,w=W,h=H,dark=DARK,dpr=2 if W<600 else 1.25)
     # A: a new person
     pg.goto(URL); pg.wait_for_timeout(600)
     shot(pg,'a0_welcome')
     pg.click('[data-act=sunext]')
     pg.click('[data-act=sukind][data-v=full]'); pg.click('[data-act=sunext]')
     pg.click('[data-act=suspt][data-k=golf]'); pg.click('[data-act=susdy][data-k=golf][data-v="5"]'); shot(pg,'a0_train',True); pg.click('[data-act=sunext]')
     pg.click('[data-act=su][data-v=new]'); pg.click('[data-act=sunext]')
     pg.click('[data-act=su][data-f=push][data-v=mid]'); pg.click('[data-act=su][data-f=pull][data-v=none]'); pg.click('[data-act=su][data-f=jog][data-v=ten]'); pg.click('[data-act=sunext]')
     pg.click('[data-act=sumob][data-k=hinge][data-v=tight]'); shot(pg,'a1_move',True); pg.click('[data-act=sunext]')
     pg.click('[data-act=su][data-f=sleep][data-v=mid]'); E(pg,"ui.setup.d.life=3; render()"); shot(pg,'a1_life'); pg.click('[data-act=sunext]')
     shot(pg,'a2_split',True); pg.click('[data-act=sust][data-v=auto]'); pg.click('[data-act=sunext]')
     E(pg,"ui.setup.d.dayset=[0,2,4]; ui.setup.d.days=3; ui.setup.d.mins=30; render()"); shot(pg,'a3_days'); pg.click('[data-act=sunext]')
     pg.click('[data-act=supre][data-v=home]'); shot(pg,'a4_gear',True); pg.click('[data-act=sunext]')
     pg.click('[data-act=sulim][data-v=knee]'); shot(pg,'a5_limits'); pg.click('[data-act=sunext]')
     pg.click('[data-act=sunext]'); pg.wait_for_timeout(600); shot(pg,'a6_build',True); pg.click('.bpic >> nth=1'); pg.click('[data-act=sunext]'); shot(pg,'a7_ready',True)
     pg.click('[data-act=sudone]'); pg.wait_for_timeout(300); shot(pg,'a8_today')
     st=E(pg,"({prof:S.prof, gear:Object.values(S.gear.sets).map(g=>g.name), los:Object.values(S.loadouts).map(L=>L.name+': '+L.items.map(i=>i.ex).join(',')), week:S.week.map(x=>x?S.loadouts[x].name:'-')})")
     print('A', json.dumps(st,indent=0)[:900])
     # B: an older save from before profiles
     E(pg,f"localStorage.setItem(KEY, JSON.stringify(({LEGACY})()))"); pg.reload(); pg.wait_for_timeout(600)
     shot(pg,'b0_welcome')
     print('B gear', E(pg,"Object.values(S.gear.sets).map(g=>g.name+' '+JSON.stringify(g.db))"), 'prof', E(pg,"JSON.stringify(S.prof)"))
     for i in range(14):
        if pg.query_selector('[data-act=sudone]'): break
        pg.click('[data-act=sunext]'); pg.wait_for_timeout(80)
     shot(pg,'b7_ready',True)
     pg.click('[data-act=sudone]'); pg.wait_for_timeout(300)
     print('B logs', E(pg,"allLogs().map(x=>x.d+' '+x.name+' '+x.done+'/'+x.tot).join(' | ')"))
     # go to an Upper day and log sets
     d=E(pg,"(()=>{ let d=todayISO(); for(let k=0;k<7;k++){ const x=addD(todayISO(),k); if(planOf(x).L&&planOf(x).L.name==='Upper'){ d=x; break; } } return d; })()")
     E(pg,f"goDate('{d}'); go('today')"); pg.wait_for_timeout(300)
     shot(pg,'c00_overview',True)
     pg.click('[data-act=start]'); pg.wait_for_timeout(300)
     shot(pg,'c0_today')
     fid=E(pg,"itemsFor(ui.date).find(x=>!exOf(x).warm&&exOf(x).type==='reps').id"); pg.dispatch_event(f"#ses .xt[data-id='{fid}']",'click'); pg.wait_for_timeout(250)
     pg.click('#ses .pane:not(.peek) [data-act=begin]'); pg.wait_for_timeout(200); pg.click('[data-act=set]'); pg.wait_for_timeout(300); shot(pg,'c1_logged')
     def rov_edit():   # the set just done is in the card while you rest: open the full editor from it
         pg.click('#ses .pane:not(.peek) .sxl-p [data-act=qopen] >> nth=0'); pg.wait_for_timeout(150)
     def skip_rest():
         if pg.query_selector('#ses [data-act=rskip]'): pg.click('#ses [data-act=rskip]'); pg.wait_for_timeout(1500)
     rov_edit(); pg.click('[data-act=qadj][data-f=r][data-d="-1"]'); pg.click('[data-act=qadj][data-f=r][data-d="-1"]'); pg.click('[data-act=qadj][data-f=w][data-d="-1"]'); shot(pg,'c2_edited')
     pg.click('[data-act=qok]'); pg.wait_for_timeout(150); skip_rest()
     pg.click('[data-act=set]'); pg.wait_for_timeout(250); rov_edit(); pg.click('[data-act=qok]'); pg.wait_for_timeout(150); skip_rest(); pg.click('[data-act=set]'); pg.wait_for_timeout(200); shot(pg,'c3_lastset')
     print('C log', E(pg,f"JSON.stringify(S.progress['{d}'].l)"))
     rov_edit(); pg.click('[data-act=qok]'); pg.wait_for_timeout(200); shot(pg,'c4_next'); skip_rest()
     pg.dispatch_event('#ses .xt.fint','click'); pg.wait_for_timeout(500); shot(pg,'c5_finish')
     pg.click('[data-act=finish]'); pg.wait_for_timeout(300); shot(pg,'c6_finished')
     pg.click('[data-act=reopen]'); pg.wait_for_timeout(200)
     # D: equip another loadout for the day
     pg.click('#ses [data-act=gearpick]'); pg.wait_for_timeout(300); shot(pg,'d0_equip')
     pg.click('[data-act=eqpick]:has-text("Bodyweight")'); pg.wait_for_timeout(300); shot(pg,'d0b_bodyweight')
     pg.click('[data-act=equse]'); pg.wait_for_timeout(300); shot(pg,'d1_bodyweight')
     print('D items', E(pg,"itemsFor(ui.date).map(x=>x.ex+(x.auto?'*':'')+' '+x.wt).join(', ')"), '|', pg.inner_text('#toast')[:300].replace('\n',' / '))
     pg.click('[data-act=undo-toast]'); pg.wait_for_timeout(200)
     # E: every tab
     for v in ['plan','exercises','progress','profile']:
         E(pg,f"go('{v}')"); pg.wait_for_timeout(200); shot(pg,'e_'+v,True)
     E(pg,"go('today'); openDay(ui.date)"); pg.wait_for_timeout(200); pg.wait_for_timeout(200); pg.eval_on_selector('#sheet input[data-range=day]',"(el)=>{ el.value=20; el.dispatchEvent(new Event('input',{bubbles:true})); el.dispatchEvent(new Event('change',{bubbles:true})); }"); pg.wait_for_timeout(200); shot(pg,'e_plan_today',True); pg.click('[data-act=close]')
     E(pg,"closeAll(); toWeek(S.wmain)"); shot(pg,'e_build_week',True)
     E(pg,"go('exercises')"); pg.click('.excard >> nth=0'); pg.wait_for_timeout(300); shot(pg,'f_guide')
     pg.click('[data-act=close]'); E(pg,"go('profile')"); pg.click('.gcard >> nth=0'); pg.wait_for_timeout(200)
     pg.click('[data-act=lodb]'); pg.wait_for_timeout(200); shot(pg,'f_gearedit',True)
     pg.click('[data-act=lowt][data-v="15"]'); pg.wait_for_timeout(200)
     pg.click('[data-act=lonew]'); pg.wait_for_timeout(200); shot(pg,'f_newlo'); pg.click('[data-act=lotpl][data-v=hotel]'); pg.wait_for_timeout(200); shot(pg,'f_hotel',True)
     E(pg,"go('profile')")
     print('F gear', E(pg,"JSON.stringify(S.gear.sets[S.gear.def])"))
     E(pg,"startBuilder(); toDesigner()"); pg.wait_for_timeout(300); shot(pg,'f_rebuild',True)
     # a rest day and the loadouts screen at this size
     rd=E(pg,"(()=>{ for(let k=0;k<7;k++){ const x=addD(todayISO(),k); if(!planOf(x).L) return x; } return todayISO(); })()")
     E(pg,f"closeAll(); goDate('{rd}'); go('today')"); pg.wait_for_timeout(300); shot(pg,'g_rest')
     E(pg,"ui.loFrom='today'; go('loadouts')"); pg.wait_for_timeout(300); shot(pg,'g_loadouts')
     print('ERRS', errs[:6] or 'none'); b.close()

if __name__=='__main__': main()