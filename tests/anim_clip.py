"""Clipping and joint check for every animated move, against the real body shape (GL.torsoDims, limb radii) and kit.
Plays each clip through its whole rep and reports, worst first:
  cord   a band, cable or machine arm passing through the torso, head, a leg or an arm
  arm    a forearm, hand or elbow inside the torso, head, a leg or the other arm
  leg    a leg inside the other leg or the torso
  weight a dumbbell, bar or kettlebell inside the body, the floor or a bench
  kit    a limb or the torso inside a bench, pad, block or wall
  floor  a joint through the floor
  joint  an elbow turned past what a shoulder can rotate, a knee bent backwards, a neck or wrist past its range
Usage: python3 tests/anim_clip.py [--heavy|--lean|--fem|--all] [--min N] [ids...]   (default build; N: smallest overlap to list, 2.5)"""
import os, sys, json
_T=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,_T)
from gl import page
from playwright.sync_api import sync_playwright
_U='file://'+os.path.join(os.path.dirname(_T),'dist','index.html')
E=lambda pg,c: pg.evaluate("c=>window.__t(c)",c)
JS=r"""(()=>{ const ids=%s, B0=%s, MIN=%s, out={};
  const TR=GL.torsoDims(B0), bw=B0.bw, dims=t=>{ const x=Math.max(0,Math.min(1,t))*20, i=Math.min(19,Math.floor(x)), k=x-i, A=TR[i], B=TR[i+1]; return [1,2,3].map(j=>A[j]+(B[j]-A[j])*k); };
  const N=2.3;
  // signed distance (+ outside, - inside) from a point to the torso and to the head
  const sdTorso=(S,p)=>{ const [t,x,z0]=onSpine(S,p); let [sd,fr,bk]=dims(t), end=0; if(t<0) end=-t*L.T-4; if(t>1) end=(t-1)*L.T;
    const zc=(fr+bk)/2, hz=(fr-bk)/2, z=z0-zc, r=Math.pow(Math.pow(Math.abs(x)/sd,N)+Math.pow(Math.abs(z)/hz,N),1/N), m=Math.hypot(x,z);
    const lat= r>=1? m*(1-1/r): -(1-r)*Math.min(sd,hz); return end>0? (lat>0? Math.hypot(lat,end): end): Math.max(lat, t<0? -9: -(1-t)*L.T-3); };
  const sdHead=(S,p)=>{ const up=nrm3(sub3(S.headC,S.neckB)), c=add3(add3(S.headC,mul3(up,-.4)),mul3(S.headAnt,bw)), d=sub3(p,c), a=dot3(d,up)/9.8, b=dot3(d,S.headAnt)/8.8, e=d[2]/7.4, r=Math.hypot(a,b,e), m=len3(d); return r>=1? m*(1-1/r): -(1-r)*7.4; };
  const segD=(p,a,b)=>{ const ab=sub3(b,a), t=Math.max(0,Math.min(1,dot3(sub3(p,a),ab)/(dot3(ab,ab)||1))); return [len3(sub3(p,add3(a,mul3(ab,t)))),t]; };
  const bL=1.0+.18*(B0.mus? B0.fat: .3), R={ua:t=>5.2-1.3*t, fa:t=>(t<.3? 4.2: 4.6-1.9*t), th:t=>(7.6-2.6*t)*bL, sh:t=>(t<.35? 5.4: 6.4-3.2*t)*1.05};
  const boxSd=(p,a,b)=>{ const q=[0,1,2].map(i=>Math.max(a[i]-p[i],p[i]-b[i])), o=Math.hypot(...q.map(v=>Math.max(0,v))), n=Math.max(...q); return n>0? o: n; };
  const kit=an=>{ const K=[]; for(const p of (an.props||[])){ const B=(n,a,b)=>K.push([n,q=>boxSd(q,a,b)]);
      if(p.b==='bench') B('bench',[p.x,BT,-13],[p.x+p.w,BT+7,13]); else if(p.b==='benchEnd') B('bench',[p.x,BT,-46],[p.x+p.w,BT+7,46]);
      else if(p.b==='step') B('step',[p.x,GY-p.h,-15],[p.x+p.w,GY,15]); else if(p.b==='wall') B('wall',[p.x,24,-40],[p.x+6,GY,40]); else if(p.b==='sidewall') B('wall',[p.x,24,p.z],[p.x+p.w,GY,p.z+6]);
      else if(p.b==='blk') B('block',[p.x,p.y,(p.z||0)-(p.d||13)],[p.x+p.w,p.y+p.h,(p.z||0)+(p.d||13)]); else if(p.b==='cable') B('tower',[p.x-5,p.top||22,(p.z||0)-9],[p.x+5,GY,(p.z||0)+9]);
      else if(p.b==='tilt'){ const g=tiltGeo(p); K.push(['pad',q=>{ const d=sub3(q,g.c), v=[Math.abs(dot3(d,g.u))-g.len/2,Math.abs(dot3(d,g.n))-g.th/2,Math.abs(d[2])-g.d], n=Math.max(...v); return n>0? Math.hypot(...v.map(x=>Math.max(0,x))): n; }]); }
      else if(p.b==='pbar') K.push(['bar',q=>Math.hypot(q[0]-p.x,q[1]-p.y)-1.4+Math.max(0,Math.abs(q[2])-42)]); } return K; };
  const tw=(S,s)=>{ const a=S.arms[s], du=nrm3(sub3(a.E,a.sh)), df=nrm3(sub3(a.H,a.E)), dn=mul3(S.tU,-1), fw=S.antU, ot=mul3(S.latU,s);
    const bend=Math.acos(Math.max(-1,Math.min(1,dot3(du,df))))*180/Math.PI, b=orth3(df,du); if(bend<18) return {bend,ok:1};
    const ax=cross3(dn,du), sn=len3(ax), cs=dot3(dn,du), ang=Math.atan2(sn,cs)*180/Math.PI, rot=v=> sn<1e-4? v: rotAx(v,mul3(ax,1/sn),ang), f0=rot(fw), o0=rot(ot), bn=nrm3(b);
    const ext=Math.atan2(dot3(bn,o0),dot3(bn,f0))*180/Math.PI, F=dot3(du,fw), O=dot3(du,ot); let lo=-95, hi=95;
    if(ang>125){ // overhead: the elbow can fold back, in over the head, or part way forward across it; not out to the side or straight forward
      const bk=-dot3(bn,fw), md=-dot3(bn,ot), up=Math.atan2(md,bk)*180/Math.PI; return {bend,ang,ext:up,ok: up>-50&&up<140, over: up<-50? -50-up: up>140? up-140: 0, oh:1}; }
    if(ang<60&&F<-.2){ lo=-120; }                                        // arm behind: turned in, hand behind the back
    const ov= ext<lo? lo-ext: ext>hi? ext-hi: 0; return {bend,ang,ext,over:ov,ok:!ov,F,O}; };
  for(const id of ids){ const an=EX[id].anim; if(!an||an.np||EX[id].rec) continue; const W={}, hit=(k,v,u,n)=>{ if(v>(W[k]?W[k][0]:MIN)) W[k]=[+v.toFixed(1),+u.toFixed(2),n||'']; };
    const K=kit(an), NF=an.cyc? 32: 24, size=DBSIZE[an.wt||'25']||7.6;
    for(let i=0;i<=NF;i++){ const u=i/NF, S=skeleton(an,poseAt(an,u),B0), A=S.arms, G=S.legs, lab=s=>s<0?'near':'far';
      const pts=(a,b,n,r,f0)=>{ const o=[]; for(let q=0;q<=n;q++){ const t=(f0||0)+(1-(f0||0))*q/n; o.push([lerp3(a,b,t),r(t),t]); } return o; };
      const legsOf=s=>G[s]? [['thigh',G[s].hipJ,G[s].K,R.th],['shin',G[s].K,G[s].A,R.sh]]: [];
      for(const s of [-1,1]){ const a=A[s], l=G[s];
        if(a){ const df=nrm3(sub3(a.H,a.E)), hand=add3(a.H,mul3(a.fd? a.fd: a.fl>.5?[1,0,0]:df,4)), P=[['elbow',pts(a.sh,a.E,4,R.ua,.6)],['forearm',pts(a.E,a.H,6,R.fa)],['hand',[[a.H,2.8],[hand,2.4]]]];
          for(const [n,ps] of P) for(const [p,r] of ps){ hit('arm '+n+'>torso',r-sdTorso(S,p),u,lab(s)); hit('arm '+n+'>head',r-sdHead(S,p),u,lab(s));
            for(const s2 of [-1,1]) for(const [ln,x,y,rr] of legsOf(s2)){ const [d,t]=segD(p,x,y); hit('arm '+n+'>'+ln,r+rr(t)-d,u,lab(s)+'/'+lab(s2)); }
            const o=A[-s]; if(o&&s<0) for(const [on,x,y,rr] of [['upper arm',o.sh,o.E,R.ua],['forearm',o.E,o.H,R.fa]]){ const [d,t]=segD(p,x,y); hit('arm '+n+'>other '+on,r+rr(t)-d,u,''); }
            for(const [kn,f] of K) if(!((kn==='bar'||kn==='block')&&n!=='elbow'&&an.db!=='pair'&&len3(sub3(p,a.H))<9)) hit('kit '+n+'>'+kn,r-f(p),u,lab(s)); hit('floor '+n,p[1]+(n==='hand'?1.2:r)-GY,u,lab(s)); }
          const T=tw(S,s); if(!T.ok) hit('joint elbow '+(T.oh?'overhead':T.ext<0?'turned in':'turned out'),T.over/4,u,lab(s)+' rot '+Math.round(T.ext)+' elev '+Math.round(T.ang)+' bend '+Math.round(T.bend));
          { const e=dot3(nrm3(sub3(a.E,a.sh)),S.antU), dn=-dot3(nrm3(sub3(a.E,a.sh)),S.tU); const back=Math.atan2(-e,dn)*180/Math.PI, ab=Math.abs(nrm3(sub3(a.E,a.sh))[2]); if(back>62&&back<140&&ab<.8) hit('joint shoulder too far back',(back-58)/4,u,lab(s)+' '+Math.round(back)); }
          { const ms=-dot3(nrm3(sub3(a.E,a.sh)),S.latU)*s; if(ms>.55) hit('joint upper arm across',(Math.asin(ms)*57.3-30)/4,u,lab(s)); }
          if(a.fl>.5){ const w=Math.acos(Math.max(-1,Math.min(1,dot3(df,[1,0,0]))))*57.3; if(w>112) hit('joint wrist',(w-105)/4,u,lab(s)+' '+Math.round(w)); } }
        if(l){ const th=nrm3(sub3(l.K,l.hipJ)), sh=nrm3(sub3(l.A,l.K)), cz=th[0]*sh[1]-th[1]*sh[0], fx=Math.acos(Math.max(-1,Math.min(1,dot3(th,sh))))*57.3, sideways=Math.abs(th[2])>.6||Math.abs(sh[2])>.6;
          if(!sideways&&cz<-.12) hit('joint knee backwards',fx/4,u,lab(s)+' '+Math.round(fx)); if(fx>158) hit('joint knee over-bent',(fx-150)/4,u,lab(s)+' '+Math.round(fx));
          const ft=nrm3(sub3(l.ball,l.heel)), ak=Math.acos(Math.max(-1,Math.min(1,dot3(ft,sh))))*57.3; if(ak<-3||ak>143) hit('joint ankle',(ak-138)/3+2,u,lab(s)+' '+Math.round(ak));
          for(const [p,r,t] of pts(l.K,l.A,6,R.sh).concat([[l.heel,3],[l.ball,2.6]])){ hit('leg shin>torso',r-sdTorso(S,p),u,lab(s)); for(const [kn,f] of K) hit('kit shin>'+kn,r-f(p),u,lab(s)); hit('floor shin',p[1]+Math.min(r,4)-GY,u,lab(s));
            if(s<0&&G[1]) for(const [ln,x,y,rr] of legsOf(1)){ const [d,q]=segD(p,x,y); hit('leg shin>other '+ln,r+rr(q)-d,u,''); } }
          for(const [p,r] of pts(l.hipJ,l.K,5,R.th,.45)){ hit('leg thigh>torso',r-sdTorso(S,p),u,lab(s)); for(const [kn,f] of K) hit('kit thigh>'+kn,r-f(p),u,lab(s)); hit('floor thigh',p[1]+r-GY,u,lab(s)); hit('leg thigh>head',r-sdHead(S,p),u,lab(s)); } } }
      { const na=Math.acos(Math.max(-1,Math.min(1,dot3(nrm3(sub3(S.headC,S.neckB)),S.tU))))*57.3; if(na>50) hit('joint neck',(na-44)/3,u,Math.round(na)+''); }
      for(let q=0;q<=8;q++){ const t=q/8, [sd,fr,bk]=dims(t), sp=spineAt(S,t), c=sp.c; for(const [n,p] of [['front',add3(c,mul3(sp.f,fr))],['back',add3(c,mul3(sp.f,bk))]]){ hit('floor torso '+n,p[1]-GY,u,''); for(const [kn,f] of K) hit('kit torso>'+kn,-f(p),u,n); } for(const [kn,f] of K) hit('kit torso>'+kn,-f(c),u,'middle'); }
      for(const [kn,f] of K) hit('kit head>'+kn,7.5-f(S.headC),u,''); hit('floor head',S.headC[1]+8-GY,u,'');
      // bands, cables, machine arms (as drawn: linePts gives a routed path where there is one)
      for(const ln of (an.lines||[])){ const k=ln.k||'cable', P=lineBends(ln)? linePts(S,ln): [ptRef(S,ln.a),ptRef(S,ln.b)], r0=ln.r||(LINEK[k]||LINEK.cable).r, rf=x=>typeof x==='string'? x: x&&x.r, ea=rf(ln.path?ln.path[0]:ln.a)||'', eb=rf(ln.path?ln.path[ln.path.length-1]:ln.b)||'';
        if(k==='pad'||k==='plate'||k==='slab'||ln.loop) continue; let tot=0; const cum=[0]; for(let q=1;q<P.length;q++) cum.push(tot+=len3(sub3(P[q],P[q-1]))); if(tot<4) continue;
        for(let q=0;q<=40;q++){ const w=tot*q/40; let j=1; while(j<P.length-1&&cum[j]<w) j++; const p=lerp3(P[j-1],P[j],(w-cum[j-1])/((cum[j]-cum[j-1])||1)), da=w, db=tot-w, nr=(e,pat)=>(pat.test(ea)&&da<e)||(pat.test(eb)&&db<e);
          if(!nr(7,/hip/)) hit('cord '+k+'>torso',r0-sdTorso(S,p),u,ea+'-'+eb); hit('cord '+k+'>head',r0-sdHead(S,p),u,ea+'-'+eb);
          for(const s of [-1,1]){ const own=new RegExp('^[HR]'+s+'$|Hc|^R(0|16)$'), low=new RegExp('^[KAB]'+s+'$');
            if(G[s]&&!nr(12,low)) for(const [ln2,x,y,rr] of legsOf(s)){ const [d,t]=segD(p,x,y); hit('cord '+k+'>'+ln2,rr(t)+r0-d,u,ea+'-'+eb); }
            if(A[s]&&!nr(9,own)) for(const [n2,x,y,rr] of [['upper arm',A[s].sh,A[s].E,R.ua],['forearm',A[s].E,A[s].H,R.fa]]){ const [d,t]=segD(p,x,y); hit('cord '+k+'>'+n2,rr(t)+r0-d,u,ea+'-'+eb+' on '+lab(s)); } } } }
      // weights
      { const Q=dbPlace(an,S,size); if(Q.length===2&&an.db==='pair'){ const hf=size*1.25+4, pw=size*.62, ends=q=>[1,-1].map(k=>add3(q.c,mul3(q.u,k*(hf-pw/2)))); for(const a1 of ends(Q[0])) for(const b1 of ends(Q[1])){ const d=sub3(b1,a1), ax=Math.abs(dot3(d,Q[0].u)), rd=Math.sqrt(Math.max(0,dot3(d,d)-ax*ax)); hit('weight dumbbells touching',Math.min(pw-ax,2*size-rd),u,''); } } }
      for(const q of dbPlace(an,S,size)){ if(q.kind==='roller') continue; const sz=q.size||(q.kind==='bar'?0:size), hf=q.half||(q.kind==='kb'?0:size*1.25+4), pw=q.pw!=null?q.pw:size*.62, WP=[];
        if(q.kind==='kb'){ WP.push(['kettlebell',q.c,q.size]); }
        else { let w1=cross3(q.u,[0,0,1]); if(len3(w1)<.2) w1=cross3(q.u,[1,0,0]); w1=nrm3(w1); const w2=cross3(q.u,w1); if(sz) for(const sg of [-1,1]) for(const e of [hf,hf-pw]) for(let k=0;k<16;k++){ const th=k/16*2*Math.PI; WP.push(['plate',add3(add3(q.c,mul3(q.u,sg*e)),add3(mul3(w1,sz*Math.cos(th)),mul3(w2,sz*Math.sin(th)))),0]); }
          for(let k=-6;k<=6;k++) WP.push(['handle',add3(q.c,mul3(q.u,k/6*(hf-pw))),1.2]); }
        const own=(q.tags||[]);
        for(const [n,p,r] of WP){ if(an.db!=='hip'&&an.db!=='barhip'&&an.db!=='barback') hit('weight '+n+'>torso',r-sdTorso(S,p),u,''); hit('weight '+n+'>head',r-sdHead(S,p),u,'');
          if(an.db!=='knee'&&an.db!=='hip'&&an.db!=='barhip') for(const s of [-1,1]) for(const [ln,x,y,rr] of legsOf(s)){ const [d,t]=segD(p,x,y); hit('weight '+n+'>'+ln,r+rr(t)-d,u,lab(s)); }
          if(n==='plate') for(const s of [-1,1]) if(A[s]){ const [d,t]=segD(p,A[s].sh,A[s].E); hit('weight plate>upper arm',R.ua(t)-d,u,lab(s)); const [d2,t2]=segD(p,A[s].E,A[s].H); if(t2<.7) hit('weight plate>forearm',R.fa(t2)-d2,u,lab(s)); }
          hit('weight '+n+'>floor',p[1]+r-GY,u,''); for(const [kn,f] of K) if(kn!=='bar') hit('weight '+n+'>'+kn,r-f(p),u,''); } } }
    out[id]=W; }
  return JSON.stringify(out); })()"""
BLD={'':'BUILD',
 '--heavy':"Object.assign({},BUILD,{bw:1.32,waist:1.42,fat:.85,mus:Object.fromEntries(Object.keys(BUILD.mus).map(k=>[k,.85])),belly:1.25,key:'heavy-test'})",
 '--lean':"Object.assign({},BUILD,{bw:.95,waist:.92,fat:.2,mus:Object.fromEntries(Object.keys(BUILD.mus).map(k=>[k,.3])),key:'lean-test'})",
 '--fem':"Object.assign({},BUILD,{f:1,key:'fem-test'})"}
def run(argv):
    a=list(argv); mn=2.5
    if '--min' in a: i=a.index('--min'); mn=float(a[i+1]); del a[i:i+2]
    bl=[x for x in a if x.startswith('--')]; ids=[x for x in a if not x.startswith('--')]
    if '--all' in bl: bl=['','--heavy','--lean','--fem']
    with sync_playwright() as p:
        b,ctx,pg,errs=page(p,w=600,h=600,dpr=1); pg.goto(_U); pg.wait_for_timeout(900)
        if not ids: ids=json.loads(E(pg,"JSON.stringify(Object.keys(EX).filter(k=>EX[k].anim&&!EX[k].anim.np&&!EX[k].rec))"))
        R={x or 'default':json.loads(E(pg,JS%(json.dumps(ids),BLD[x],mn))) for x in (bl or [''])}; b.close()
    return R,errs
if __name__=='__main__':
    R,errs=run(sys.argv[1:])
    for bn,r in R.items():
        print('== build',bn); n=0
        for i,w in sorted(r.items(),key=lambda kv:-max([v[0] for v in kv[1].values()] or [0])):
            if not w: continue
            n+=1; print(f"{i}: "+'; '.join(f"{k} {v[0]}@{v[1]}{' ('+v[2]+')' if v[2] else ''}" for k,v in sorted(w.items(),key=lambda kv:-kv[1][0])))
        print(n,'of',len(r),'moves with something to look at',errs[:2])
