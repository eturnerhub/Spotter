"""Pack A gym animations (src/anim_gym.js): every exercise id in src/data_gym.js has a real 3D clip, the clips hold together,
and drawing them makes no page, console or WebGL errors.
Usage: python3 tests/anim_pack_a_checks.py [sections]   sections: comma list of data_gym.js section numbers to require
(1 chest, 2 back and lats, 3 shoulders, 4 quads and glutes, 5 hamstrings and calves, 6 biceps and forearms, 7 triceps,
8 core and bracing); default all. Prints PASS or FAIL lines, writes tests/out/anim_pack_a_*.png (sample in the app's
guide), then BAD [...]."""
import os, re, sys, json
_T=os.path.dirname(os.path.abspath(__file__)); _R=os.path.dirname(_T); sys.path.insert(0,_T)
from gl import page
from playwright.sync_api import sync_playwright
_U='file://'+os.path.join(_R,'dist','index.html'); _O=os.path.join(_T,'out'); os.makedirs(_O,exist_ok=True)
want=set(int(x) for x in sys.argv[1].split(',')) if len(sys.argv)>1 else set(range(1,9))
# which section of data_gym.js each new move sits in (the numbered headers)
src=open(os.path.join(_R,'src','data_gym.js')).read(); body=src[src.index('const EX_GYM = {'):src.index('const NEED_GYM')]
SEC={}; cur=0
for line in body.split('\n'):
    m=re.match(r'/\* =+ (\d+)\. ',line)
    if m: cur=int(m.group(1)); continue
    m=re.match(r'^([a-z0-9_]+):\{',line)
    if m: SEC[m.group(1)]=cur
UPG=re.findall(r'(?m)^  ([a-z0-9_]+):\{slot:',src[src.index('const EX_UPGRADES'):src.index('const NEED_UPGRADES')])
bad=[]
def ok(c,msg):
    print(('PASS ' if c else 'FAIL ')+msg)
    if not c: bad.append(msg)
E=lambda pg,c: pg.evaluate("c=>window.__t(c)",c)
# per move: does it have a real clip, and do its poses hold together through the rep
CHECK="""(()=>{ const out={}, ids=%s;
  for(const id of ids){ const ex=EX[id], an=ex&&ex.anim, r=out[id]={has:!!an, np:!!(an&&an.np), own:typeof ANIM_GYM!=='undefined'&&!!ANIM_GYM[id], nan:0, floor:[], pad:[], err:''};
    if(!an||an.np) continue;
    try{ const pads=(an.props||[]).filter(p=>p.b==='tilt').map(tiltGeo), bench=(an.props||[]).filter(p=>p.b==='bench');
      for(let k=0;k<=20;k++){ const u=k/20, S=skeleton(an,poseAt(an,u),BUILD), pts={hip:S.hip,neck:S.neckB,head:S.headC};
        for(const s of [-1,1]){ const a=S.arms[s], l=S.legs[s]; if(a){ pts['elbow'+s]=a.E; pts['hand'+s]=a.H; } if(l){ pts['knee'+s]=l.K; pts['heel'+s]=l.heel; pts['toe'+s]=l.toe; pts['ankle'+s]=l.A; } }
        for(const [n,p] of Object.entries(pts)){ if(!p.every(Number.isFinite)){ r.nan++; continue; }
          // nothing goes through the floor (the head and torso stay well above it)
          if(p[1]>GY+1.5) r.floor.push(n+'@'+u.toFixed(2)+':'+p[1].toFixed(1)); }
        // the spine (hip to neck) never sinks into a pad or a flat bench it rests on
        for(const [n,p] of [['hip',S.hip],['neck',S.neckB],['mid',lerp3(S.hip,S.neckB,.5)]]){
          for(const g of pads){ const d=sub3(p,[g.c[0],g.c[1],g.c[2]]), a=dot3(d,g.u), b=dot3(d,g.n);
            if(Math.abs(a)<g.len/2-2&&Math.abs(p[2]-g.c[2])<g.d&&b>-g.th/2-5&&b<g.th/2) r.pad.push(n+'@'+u.toFixed(2)); }
          for(const q of bench) if(p[0]>q.x+2&&p[0]<q.x+q.w-2&&p[1]>BT-4&&p[1]<GY) r.pad.push(n+' bench@'+u.toFixed(2)); } }
    }catch(e){ r.err=String(e); } }
  return JSON.stringify(out); })()"""
# draw every clip: the two-view still at three points of the rep, the side and front views, the 360 turn, and the flat (SVG) drawing
PAINT="""(()=>{ const ids=%s, fails=[]; const cv=document.createElement('canvas'); cv.style.cssText='width:360px;height:220px;position:fixed;left:0;top:0'; document.body.appendChild(cv);
  for(const id of ids){ try{ for(const u of [0,.5,1]) GL.paint(cv,id,u,'both'); GL.paint(cv,id,.5,'side'); GL.paint(cv,id,.5,'front');
      for(const y of [0,90,180,270]) GL.orbit(cv,id,.5,y); for(const m of ['both','side','front']){ const s=figSVG(id,.5,'',m); if(!s||/NaN|undefined/.test(s)) fails.push(id+' svg '+m); } }
    catch(e){ fails.push(id+': '+e); } }
  cv.remove(); const gl=GL.R&&GL.R.getContext&&GL.R.getContext(), ge=gl? gl.getError(): 0; return JSON.stringify({fails, glerr:ge, glok:GL.ok}); })()"""
with sync_playwright() as p:
    b,ctx,pg,errs=page(p,w=430,h=932,dpr=1); cons=[]
    pg.on('console',lambda m: cons.append(m.text) if m.type in ('error','warning') else None)
    pg.goto(_U); pg.wait_for_timeout(900)
    ids=json.loads(E(pg,"JSON.stringify(Object.keys(EX_GYM))")); nsec={}
    for i in ids: nsec[SEC.get(i,0)]=nsec.get(SEC.get(i,0),0)+1
    ok(len(ids)==80 and set(ids)==set(SEC), f"data_gym.js holds the 80 new moves, each under a numbered section {len(ids)} {dict(sorted(nsec.items()))}")
    req=[i for i in ids if SEC.get(i) in want]
    R=json.loads(E(pg,CHECK%json.dumps(ids+UPG)))
    miss=[i for i in req if not R[i]['has'] or R[i]['np'] or not R[i]['own']]
    ok(not miss, f"every required move ({len(req)} in sections {sorted(want)}) has its own clip in anim_gym.js, none falling back to the muscle card; missing {miss}")
    done=[i for i in ids if R[i]['own'] and not R[i]['np']]
    print(f"   clips: {len(done)} of {len(ids)} Pack A moves animated")
    stray=json.loads(E(pg,"JSON.stringify(Object.keys(ANIM_GYM).filter(k=>!(k in EX_GYM)))"))
    ok(not stray, f"anim_gym.js holds only ids from data_gym.js {stray}")
    upg=[i for i in UPG if not R[i]['has'] or R[i]['np']]
    ok(not upg and len(UPG)==21, f"the 21 upgraded older moves keep their own clips {upg}")
    for k in ('err','nan'):
        x={i:R[i][k] for i in done if R[i][k]}; ok(not x, f"poses build cleanly through the rep ({k}) {x}")
    x={i:R[i]['floor'][:3] for i in done if R[i]['floor']}; ok(not x, f"nothing goes through the floor {x}")
    x={i:R[i]['pad'][:3] for i in done if R[i]['pad']}; ok(not x, f"the spine never sinks into a bench or pad {x}")
    P=json.loads(E(pg,PAINT%json.dumps(done)))
    ok(P['glok'], 'WebGL renderer is on (the 3D path is what was drawn)')
    ok(not P['fails'], f"every clip draws in all views (two-view, side, front, 360, flat) {P['fails'][:4]}")
    ok(P['glerr']==0, f"no WebGL error after drawing them all ({P['glerr']})")
    # a sample through the app itself: the exercise guide for barbell, Smith, cable, machine, bench and bodyweight moves
    sample=[i for i in ['bb_incline_bench','smith_incline_press','cable_fly_mid','mach_chest_press','tbar_chest_row','back_ext_45','leg_press_45','hack_squat',
            'mach_hip_thrust','seated_leg_curl','preacher_curl','bayesian_cable_curl','ez_skullcrusher','cable_pallof_press','cable_chop_high_low','trap_bar_deadlift'] if i in done]
    for i in sample:
        E(pg,f"openGuide('{i}')"); pg.wait_for_timeout(450)
    pg.wait_for_timeout(300); pg.screenshot(path=os.path.join(_O,'anim_pack_a_guide.png'))
    shown=E(pg,"(()=>{ const c=document.querySelector('canvas.figc'); return !!c&&c.width>2; })()")
    ok(shown, f"the guide draws the last sample's 3D figure ({sample[-1] if sample else None})")
    ok(not errs, f"no page errors {errs[:3]}")
    # (the headless software GL driver posts a performance note, "GPU stall due to ReadPixels", once the test has read back a few
    # hundred frames in a row; it does the same for the existing moves, so only that note is let through)
    cw=[c for c in cons if re.search(r'WebGL|GL_|error',c,re.I) and not re.search(r'GL Driver Message \(OpenGL, Performance.*ReadPixels',c)]
    ok(not cw, f"no console or WebGL errors or warnings {cw[:3]}")
    b.close()
print('BAD',bad)
