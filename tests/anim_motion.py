"""Motion review for animation clips: plays each clip through one full rep at 60 frames a second and measures how fast every
joint turns. Flags whips (a segment turning far faster than the rest of its move, the elbow flipping, an angle taking the
long way round) and stiffness (nothing but the working limb moving).
Usage: python3 tests/anim_motion.py [--heavy|--lean] [ids...]   (default: every Pack A clip in ANIM_GYM, on the default build;
--heavy: a bigger, rounder body, where the arm clearance does the most work; --lean: a slim one). Prints a table and FLAGS."""
import os, sys, json
_T=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,_T)
from gl import page
from playwright.sync_api import sync_playwright
_U='file://'+os.path.join(os.path.dirname(_T),'dist','index.html')
E=lambda pg,c: pg.evaluate("c=>window.__t(c)",c)
JS="""(()=>{ const ids=%s, out={}, B0=%s; const ang=(a,b)=>{ const c=Math.max(-1,Math.min(1,dot3(nrm3(a),nrm3(b)))); return Math.acos(c)*180/Math.PI; };
  for(const id of ids){ const an=EX[id].anim; if(!an||an.np) continue;
    const dur= an.loop? an.loop: (an.hA||0)+an.tAB+(an.hB||0)+an.tBA, N=Math.round(dur*60), fr=[];
    for(let i=0;i<=N;i++){ const ph=phaseAt(an,i/60), S=skeleton(an,poseAt(an,ph.u),B0), f={t:S.tU, n:sub3(S.headC,S.neckB), tw:S.antU, hip:S.hip, ph:ph.lab};
      for(const s of [-1,1]){ const a=S.arms[s]; if(a){ f['u'+s]=sub3(a.E,a.sh); f['f'+s]=sub3(a.H,a.E); f['e'+s]=ang(sub3(a.sh,a.E),sub3(a.H,a.E)); f['h'+s]=a.H; }
        const l=S.legs[s]; if(l){ f['th'+s]=sub3(l.K,S.hip); f['sh'+s]=sub3(l.A,l.K); } } fr.push(f); }
    const segs={}, R={dur:+dur.toFixed(2), segs};
    for(const k of ['u-1','f-1','u1','f1','t','n','th-1','sh-1','th1','sh1']){ if(!fr[0][k]) continue;
      let path=0, peak=0, pf=0; const v=[]; for(let i=1;i<fr.length;i++){ const d=ang(fr[i-1][k],fr[i][k])*60; v.push(d); path+=d/60; if(d>peak){ peak=d; pf=i; } }
      // net range: the biggest angle away from the start pose
      let rng=0; for(const f of fr) rng=Math.max(rng,ang(fr[0][k],f[k]));
      segs[k]={path:+path.toFixed(1), range:+rng.toFixed(1), peak:+peak.toFixed(0), at:+(pf/60).toFixed(2), lab:fr[pf].ph}; }
    // elbow angle speed (bending and straightening) and the hand's speed in world units a second
    for(const s of [-1,1]){ if(fr[0]['e'+s]==null) continue; let pk=0, pf=0, path=0; for(let i=1;i<fr.length;i++){ const d=Math.abs(fr[i]['e'+s]-fr[i-1]['e'+s])*60; path+=d/60; if(d>pk){ pk=d; pf=i; } }
      let hp=0; for(let i=1;i<fr.length;i++){ hp=Math.max(hp,len3(sub3(fr[i]['h'+s],fr[i-1]['h'+s]))*60); }
      segs['elbow'+s]={path:+path.toFixed(1), peak:+pk.toFixed(0), at:+(pf/60).toFixed(2), hand:+hp.toFixed(0)}; }
    let hipM=0, tM=0, nM=0; for(const f of fr){ hipM=Math.max(hipM,len3(sub3(f.hip,fr[0].hip))); tM=Math.max(tM,ang(fr[0].t,f.t),ang(fr[0].tw,f.tw)); nM=Math.max(nM,ang(fr[0].n,f.n)); }
    R.body={hip:+hipM.toFixed(1), torso:+tM.toFixed(1), head:+nM.toFixed(1)}; out[id]=R; }
  return JSON.stringify(out); })()"""
with sync_playwright() as p:
    b,ctx,pg,errs=page(p,w=600,h=600,dpr=1); pg.goto(_U); pg.wait_for_timeout(900)
    args=sys.argv[1:]; bld='BUILD'
    if '--heavy' in args: bld="Object.assign({},BUILD,{bw:1.32,waist:1.42,fat:.85,mus:Object.fromEntries(Object.keys(BUILD.mus).map(k=>[k,.85])),belly:1.25,key:'heavy-test'})"
    if '--lean' in args: bld="Object.assign({},BUILD,{bw:.95,waist:.92,fat:.2,mus:Object.fromEntries(Object.keys(BUILD.mus).map(k=>[k,.3])),key:'lean-test'})"
    args=[a for a in args if not a.startswith('--')]
    ids=args or json.loads(E(pg,"JSON.stringify(Object.keys(ANIM_GYM))"))
    R=json.loads(E(pg,JS%(json.dumps(ids),bld))); b.close()
flags=[]
for i,r in R.items():
    S=r['segs']; line=[]
    for k,v in S.items():
        if k.startswith('elbow'): continue
        # a whip: the segment's peak speed against what a smooth eased sweep of its own path would need (about 3x the average)
        rep=r['dur']; avg=v['path']/max(.01,rep); ratio=v['peak']/max(1,avg)
        if v['peak']>260 and ratio>6: flags.append(f"{i}: {k} whips (peak {v['peak']}°/s at {v['at']}s '{v['lab']}', {ratio:.1f}x its average)")
        if v['range']>20 and v['path']>2.6*v['range']+40: flags.append(f"{i}: {k} takes the long way (turns {v['path']}° for a {v['range']}° range)")
    for s in ('-1','1'):
        e=S.get('elbow'+s)
        if e and e['peak']>420: flags.append(f"{i}: elbow{s} snaps ({e['peak']}°/s at {e['at']}s)")
    bd=r['body']; worst=max((v['peak'] for k,v in S.items() if not k.startswith('elbow')),default=0)
    print(f"{i:24s} dur {r['dur']:4} | hip {bd['hip']:5} torso {bd['torso']:5} head {bd['head']:5} | "+' '.join(f"{k}:{v['peak']}" for k,v in S.items() if not k.startswith('elbow')))
    if bd['hip']<1.5 and bd['torso']<2 and bd['head']<2: flags.append(f"{i}: stiff (hip {bd['hip']}, torso {bd['torso']}°, head {bd['head']}°)")
print('\nFLAGS'); [print(' ',f) for f in flags]; print(len(flags),'flags', errs[:2])
