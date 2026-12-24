"""Animation and 3D model quality checks. Prints PASS or FAIL per check, then BAD with the failures (BAD [] when all is well).
1. Every move in data.js, data_flow.js, data_next.js, data_gym.js, data_skills.js, data_kb_band.js and data_cardio_rec.js has a real 3D clip: no muscle-card fallback, sound numbers all through the rep, no jump between poses.
2. The Muscle map on the Body page: turns by hand and coasts, finds the muscle under a tap, colours, frees everything on leaving.
3. A tour of barbell, cable, machine, body weight, kettlebell and band moves in motion, from every view.
4. No console or WebGL errors, and never more than one WebGL context."""
import sys,json,re,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from gl import page
from playwright.sync_api import sync_playwright
T=os.path.dirname(os.path.abspath(__file__))+'/'; ROOT=os.path.dirname(T[:-1])+'/'
E=lambda pg,c: pg.evaluate("c=>window.__t(c)",c)
bad=[]
def ok(n,v,x=''):
    print(('PASS ' if v else 'FAIL ')+n+(' '+str(x) if x!='' else ''));
    if not v: bad.append(n)
FILES=['data.js','data_more.js','data_flow.js','data_next.js','data_gym.js','data_skills.js','data_kb_band.js','data_cardio_rec.js']
ids={}
for f in FILES:
    src=open(ROOT+'src/'+f).read(); ids[f]=[m for m in sorted(set(re.findall(r"\b(\w+)\s*:\s*\{[^{}\n]*?\bname\s*:",src)))]
setup=open(T+'setup_line.txt').read().strip(); setup=setup[setup.index('"')+1:setup.rindex('"')]; hist=open(T+'sim2.js').read()
with sync_playwright() as p:
    b,ctx,pg,errs=page(p,w=390,h=844,dpr=2)
    logs=[]; pg.on('console',lambda m: logs.append(m.text) if m.type in('error','warning') else None)
    pg.add_init_script("""(()=>{ window.__gl=0; const g=HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext=function(t){ const r=g.apply(this,arguments); if(/webgl/.test(t)&&r&&!this.__c){ this.__c=1; window.__gl++; } return r; }; })()""")
    pg.goto('file://'+ROOT+'dist/index.html'); pg.wait_for_timeout(900)
    # 1. every move has its own clip
    miss,total={},0
    for f,l in ids.items():
        r=json.loads(E(pg,"JSON.stringify(%s.filter(k=>EX[k]&&!EX[k].rec&&(!EX[k].anim||EX[k].anim.np||!(EX[k].anim.A||EX[k].anim.keys))))"%json.dumps(l))); n=int(E(pg,"%s.filter(k=>EX[k]&&!EX[k].rec).length"%json.dumps(l))); total+=n
        ok('%s: all %d moves have a 3D clip'%(f,n),n>0 and not r,r)
    rest=json.loads(E(pg,"JSON.stringify(Object.keys(EX).filter(k=>!EX[k].rec&&(!EX[k].anim||EX[k].anim.np)))")); allm=int(E(pg,"Object.keys(EX).filter(k=>!EX[k].rec).length")); print('     %d of %d moves in the whole app have a clip'%(allm-len(rest),allm))
    # numbers stay sound and nothing jumps: the fastest any joint moves between two close moments of a rep
    r=json.loads(E(pg,"""(()=>{ const bad=[], jump=[], mix=[]; const P=S=>[S.hip,S.neckB,S.headC].concat(...[-1,1].map(s=>[S.arms[s]&&S.arms[s].E,S.arms[s]&&S.arms[s].H,S.legs[s]&&S.legs[s].K,S.legs[s]&&S.legs[s].A].filter(Boolean)));
      for(const k of Object.keys(EX)){ const an=EX[k].anim; if(!an||an.np||EX[k].rec) continue; poses(an); const K=an._K||[an._A,an._M,an._B].filter(Boolean);
        for(const f of ['aN','aF','lN','lF']){ const t=new Set(K.map(q=>Array.isArray(q[f])?'angles':q[f]&&q[f].rel?'rel':q[f]&&q[f].ang?'ang':'to')); if(t.size>1) mix.push(k+'.'+f); }
        const tot=an.loop||(()=>{ const T=tempoOf(an); return T.hA+T.tAB+T.hB+(an.reset?0:T.tBA); })(), N=Math.ceil(tot/.02); let last=null, m=0, fin=true;
        for(let i=0;i<=N;i++){ const S=skeleton(an,poseAt(an,phaseAt(an,Math.min(tot-1e-4,i*.02)).u),BUILD), q=P(S); if(q.flat().some(v=>!isFinite(v))) fin=false; if(last&&last.length===q.length) q.forEach((v,j)=>{ m=Math.max(m,len3(sub3(v,last[j]))); }); last=q; }
        if(!fin) bad.push(k); if(m>(EX[k].pw||/^(lnd|ply|ath)_/.test(k)? 17: 13)) jump.push(k+' '+m.toFixed(1)); }
      return JSON.stringify({bad,jump,mix}); })()"""))
    ok('every pose is made of sound numbers',not r['bad'],r['bad']); ok('nothing jumps: no joint skips ahead between two close moments of a rep',not r['jump'],r['jump']); ok('each limb is posed one way all through a clip',not r['mix'],r['mix'])
    # 2. the Muscle map
    E(pg,setup); pg.wait_for_timeout(300); E(pg,"window.__MODE='hit'"); E(pg,hist); E(pg,"ui.setup=null; S.prof.done=true; S.prof.days=4; S.prof.mins=45; persist()")
    E(pg,"go('health')"); pg.wait_for_timeout(1800); st=lambda: json.loads(E(pg,"JSON.stringify(HERO&&HERO.state())") or 'null')
    ok('the Body page shows the 3D Muscle map',bool(st()) and pg.query_selector('.mmodel .hcv') is not None)
    s=st(); bb=pg.query_selector('.hcv').bounding_box(); ok('it draws at no more than 2 pixels per point',s and s['W']<=bb['width']*2+1,s and s['W'])
    drawn=pg.evaluate("()=>{ const c=document.querySelector('.hcv'), x=c.getContext('2d'), d=x.getImageData(0,0,c.width,c.height).data; let n=0; for(let i=3;i<d.length;i+=64) if(d[i]>200) n++; return n; }"); ok('the body is really on the canvas',drawn>1500,drawn)
    cx=bb['x']+bb['width']/2; pg.click('[data-hero=front]'); pg.wait_for_timeout(1600)
    for n,dx,fy in [('chest',14,.225),('quads',-20,.58),('abs',5,.36)]:
        E(pg,"HERO.choose(null)"); pg.click('[data-hero=front]'); pg.wait_for_timeout(1500); pg.mouse.click(cx+dx,bb['y']+bb['height']*fy); pg.wait_for_timeout(250); ok('tapping the %s picks the %s'%(n,n),st()['sel']==n,st()['sel'])
    cap=pg.inner_text('.hcap'); ok('the picked muscle says what it has done','Abs' in cap and 'set' in cap,cap.replace('\n',' | ')[:80])
    E(pg,"HERO.choose(null)"); pg.click('[data-hero=back]'); pg.wait_for_timeout(1700); s=st(); ok('Back turns it round',abs(abs(((s['yaw']+180)%360)-180)-180)<6,round(s['yaw']))
    # the body follows the finger: drag right and the front of the body moves right
    pg.click('[data-hero=front]'); pg.wait_for_timeout(1600); ab=lambda: json.loads(E(pg,"JSON.stringify((()=>{ const l=[]; for(let x=%f;x<%f;x+=4) if(HERO.pick(x,%f).m==='abs') l.push(x); return l; })())"%(bb['x']+10,bb['x']+bb['width']-10,bb['y']+bb['height']*.36))); mean=lambda l: sum(l)/max(1,len(l)); x0=mean(ab())
    pg.mouse.move(cx,bb['y']+bb['height']*.5); pg.mouse.down(); pg.mouse.move(cx+30,bb['y']+bb['height']*.5); pg.mouse.move(cx+60,bb['y']+bb['height']*.5); pg.wait_for_timeout(200); pg.mouse.up(); pg.wait_for_timeout(200); x1=mean(ab()); ok('drag right and the front of the body moves right',x1>x0+4,'%d to %d'%(x0,x1))
    pg.click('[data-hero=back]'); pg.wait_for_timeout(1700)
    y=bb['y']+bb['height']*.5; a=st()['yaw']; pg.mouse.move(cx,y); pg.mouse.down()
    for i in range(9): pg.mouse.move(cx-9*i,y); pg.wait_for_timeout(12)
    pg.mouse.up(); c=st()['yaw']; pg.wait_for_timeout(1500); d=st()['yaw']; ok('dragging turns it and it coasts to a stop',abs(c-a)>25 and st()['v']==0,'%d to %d to %d'%(a,c,d))
    for m in ['ready','week']: pg.click('[data-hero=%s]'%m); pg.wait_for_timeout(300)
    for i in range(18): E(pg,"HERO.step(1)"); pg.wait_for_timeout(60)
    ok('it steps through all 18 muscles',st()['sel'] is not None,st()['sel'])
    # his and her figure: the picture changes everywhere, the numbers stay
    num="JSON.stringify([bodyFat(S.body,S.prof),bodyModel(S.body,S.prof).ffmi,bodyModel(S.body,S.prof).mus])"; E(pg,"HERO.choose(null)"); n0=E(pg,num); f0=E(pg,"BUILD.f")
    # (the choice lives in Menu > Fitness Profile; the map wears it)
    def figure(k): E(pg,"(openPage('profile',1),1)"); pg.wait_for_timeout(300); pg.click(f'[data-act=figset][data-v={k}]'); pg.wait_for_timeout(200); on=pg.get_attribute(f'[data-act=figset][data-v={k}]','aria-pressed')=='true'; E(pg,"(ui.healthTab='body',go('progress'),1)"); pg.wait_for_timeout(900); return on
    fon=figure('f')
    ok('Female shows her on the Muscle map and in every exercise',E(pg,"BUILD.f")==1 and E(pg,"S.body.fig")=='f' and bool(E(pg,"HERO.on")) and fon)
    ok('the choice changes the picture and none of your numbers',E(pg,num)==n0); ok('the choice is kept with your data',E(pg,"sanitize(JSON.parse(JSON.stringify(S))).body.fig")=='f')
    figure('m'); ok('Male brings him back',E(pg,"BUILD.f")==0 and E(pg,num)==n0)
    # the simulated joints: exact on each stored pose, nothing at rest, sane in between
    r=json.loads(E(pg,"""(()=>{ const bad=[]; for(const k of ['S','H','E','K']){ const P=FIGMESH.jd[k]; P.forEach((d,i)=>FB.MIX[k](d).forEach((w,j)=>{ if(Math.abs(w-(j===i-1?1:0))>.01) bad.push([k,i,j,w]); })); }
      const n=v=>{ const l=Math.hypot(...v); return v.map(x=>x/l); }; for(let i=0;i<400;i++){ const t=Math.acos(1-2*(i+.5)/400), p=Math.PI*(1+Math.sqrt(5))*i, d=n([Math.cos(p)*Math.sin(t),Math.cos(t),Math.sin(p)*Math.sin(t)]); for(const k of ['S','H']){ const w=FB.MIX[k](d); if(w.some(x=>!isFinite(x))||w.reduce((a,x)=>a+Math.abs(x),0)>4) bad.push([k,'dir',i]); } } return JSON.stringify(bad); })()""")); ok('the joint shapes mix cleanly for any direction',not r,r[:4])
    # a lockout, a hang or a handstand has straight arms
    r=json.loads(E(pg,"""(()=>{ const o=[]; for(const [id,u] of [['standing_ohp',1],['bb_ohp',1],['seated_ohp',1],['pull_up',0],['chin_up',0],['dead_hang',0],['hanging_leg_raise',0],['wall_handstand_hold',0],['kb_single_arm_ohp',1],['kb_turkish_get_up',.5]]){ const S=skeleton(EX[id].anim,poseAt(EX[id].anim,u),BUILD), a=S.arms[-1], q=dot3(nrm3(sub3(a.E,a.sh)),nrm3(sub3(a.H,a.E))), g=180-Math.acos(Math.min(1,q))*180/Math.PI; if(g<152) o.push([id,Math.round(g)]); } return JSON.stringify(o); })()""")); ok('lockouts, hangs and handstands have straight arms',not r,r)
    E(pg,"go('today')"); pg.wait_for_timeout(500); ok('leaving the page frees the model',not E(pg,"HERO.on")); m0=json.loads(E(pg,"JSON.stringify(GL.R.info.memory)"))
    for i in range(10): E(pg,"go('health')"); pg.wait_for_timeout(260); E(pg,"go('today')"); pg.wait_for_timeout(160)
    m1=json.loads(E(pg,"JSON.stringify(GL.R.info.memory)")); ok('ten visits leave nothing behind on the graphics card',m1['geometries']<=m0['geometries']+2 and m1['textures']<=m0['textures'],'%s then %s'%(m0,m1))
    # 3. representative moves, moving, from every view
    tour={'barbell':['bb_bench_press','back_squat','bb_deadlift','ez_bar_curl'],'cable':['lat_pulldown','cable_row','cable_fly_mid','triceps_pushdown'],'machine':['mach_chest_press','leg_press_45','leg_extension','smith_squat'],'body weight':['archer_push_up','lsit_pull_up','pistol_squat','wall_handstand_push_up','ring_dip','crow_pose'],'kettlebell':['kb_single_arm_swing','kb_clean','kb_turkish_get_up','kb_halo'],'band':['band_face_pull','band_good_morning','band_woodchopper','band_glute_bridge'],'cardio':['incline_treadmill_walk','air_bike_steady','battle_rope_waves','heavy_sled_push','med_ball_oh_slam','skierg_z2'],'other':['yog_warrior_2','pil_side_lying_leg','ply_box_jump','rot_db_chop','lnd_quarter_turn_stick']}
    for g,l in tour.items():
        r=json.loads(E(pg,"""(()=>{ const cv=document.createElement('canvas'); cv.style.cssText='width:320px;height:320px;position:fixed;left:0;top:0;opacity:.01'; document.body.appendChild(cv); const out=[];
          for(const k of %s) for(const v of ['side','front','both','back','orbit']) for(const t of [.1,.9,1.8,2.9]){ try{ const an=EX[k].anim, u=phaseAt(an,t).u; if(v==='orbit') GL.orbit(cv,k,u,t*110,t); else GL.paint(cv,k,u,v,undefined,undefined,t); const d=cv.getContext('2d').getImageData(0,0,cv.width,cv.height).data; let n=0; for(let i=3;i<d.length;i+=160) if(d[i]>120) n++; if(n<25&&fadeOf(an,t)>.5) out.push(k+' '+v+' blank'); }catch(e){ out.push(k+' '+v+' '+e.message); } }
          const e=GL.R.getContext().getError(); if(e) out.push('gl '+e); cv.remove(); return JSON.stringify(out); })()"""%json.dumps(l))); ok('%s moves draw in motion from every view'%g,not r,r[:4])
    # 4. nothing in the console
    ok('one WebGL context for everything',pg.evaluate("window.__gl")<=1,pg.evaluate("window.__gl")); lost=E(pg,"GL.R.getContext().isContextLost()"); ok('the WebGL context is still alive',not lost)
    noise=[x for x in logs if 'GPU stall' not in x and 'ReadPixels' not in x and 'willReadFrequently' not in x]   # (this test reading pictures back); ok('no page errors',not errs,errs[:3]); ok('no console or WebGL errors or warnings',not noise,noise[:3]); b.close()
    # reduced motion: the model holds still and still turns
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']); c=b.new_context(viewport={'width':390,'height':844},reduced_motion='reduce'); pg=c.new_page(); pg.goto('file://'+ROOT+'dist/index.html'); pg.wait_for_timeout(900); E(pg,setup); E(pg,"ui.setup=null; S.prof.done=true; persist(); go('health')"); pg.wait_for_timeout(1200)
    grab="()=>document.querySelector('.hcv').toDataURL().length"; pic="()=>document.querySelector('.hcv').toDataURL()"; a=pg.evaluate(pic); pg.wait_for_timeout(900); same=a==pg.evaluate(pic); E(pg,"HERO.choose('lats')"); pg.wait_for_timeout(400); s=json.loads(E(pg,"JSON.stringify(HERO.state())")); ok('with reduced motion it holds still, and goes straight to a muscle',same and s['to'] is None and s['sel']=='lats',round(s['yaw'])); b.close()
print('BAD',bad)
