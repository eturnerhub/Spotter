import sys; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
import numpy as np, base64, ctypes, os, subprocess, mh, rest, cage, hands
HERE=os.path.dirname(os.path.abspath(__file__)); SO='/tmp/spotter_ao.so'; subprocess.run(['gcc','-O3','-march=native','-ffast-math','-fopenmp','-shared','-fPIC',HERE+'/ao.c','-o',SO,'-lm'],check=True)
b64=lambda a:base64.b64encode(np.ascontiguousarray(a).tobytes()).decode()
NV=cage.NVC; F=np.array(cage.faces)
sh=lambda sex,m,w:cage.cage(sex,muscle=m,weight=w)
S={}
for k,sx in (('m','male'),('f','female')):
    A=sh(sx,.5,.5); S[k]=A; S[k+'L']=sh(sx,.5,0)-A; S[k+'F']=sh(sx,.5,1)-A; S[k+'M']=sh(sx,1,.5)-A; S[k+'W']=sh(sx,0,.5)-A
S['f']=S['f']-S['m']
# an even change: fat and muscle spread smoothly over the skin instead of carrying the mesh's own small folds
_A=np.array([rest.SW0,47.4,0.]); _al=(S['m']-_A)@rest.AD; _arm=(S['m'][:,0]>30)&(_al>30); _wr=np.where(_arm,rest.ss(55,45,_al),1)
for k in list(S):
    if k in ('m','f'): continue
    d=S[k].copy(); nb_=cage.GN
    for _ in range(16 if k[1] in 'FL' else 3):
        n=d.copy(); n[:cage.nB]=.45*d[:cage.nB]+.55*(cage._NB@d[:cage.nB]); n[:cage.nB][cage._mid,0]=0; d=n
    S[k]=d*_wr[:,None]
# her wrist is his at .88, like the hand
_ax=_A+np.outer(_al,rest.AD); _t=np.where(_arm,rest.ss(44,54,_al),0)[:,None]; S['f']=S['f']*(1-_t)+(S['m']-_ax)*(.88-1)*_t
for k in S: print(k,np.abs(S[k]).max().round(2))
out={}
# wrist centre on the bone line, so the hand sits square on the forearm
d=(S['m']-np.array([rest.SW0,47.4,0.]))@rest.AD; r=np.where((np.arange(NV)<cage.nB)&(d>50)&(d<56.5)&(S['m'][:,0]>40))[0]; cc=S['m'][r].mean(0)-(np.array([rest.SW0,47.4,0.])+rest.AD*d[r].mean()); print('wrist offset',cc.round(2)); arm=(S['m'][:,0]>35)&(d>32); S['m'][arm]-=(rest.ss(34,52,d[arm])[:,None]*cc)
q=lambda a,s:np.clip(np.round(a/s),-32767,32767).astype('<i2')
out['m']=b64(q(S['m'],1/300)); D={}
for k in ('f','mL','mF','mM','mW','fL','fF','fM','fW'):
    m=np.abs(S[k]).max()/127; D[k]=[round(float(m),6),b64(np.clip(np.round(S[k]/m),-127,127).astype(np.int8))]
out['d']=D
# joints: how much each point goes with the arm, the forearm, the leg, the shin, the foot and the toes
G=rest.G; nB=cage.nB; ids=cage.ids; w=np.zeros((NV,7))
for j,k in enumerate(('ua','fa','th','sh','ft','to')): w[:nB,j]=G[k][ids]+(G['ha'][ids] if k=='fa' else 0)
w[cage.WC,1]=1; R=rest.gw(['upperleg'],'.R')/rest.tot; w[:nB,2]+=R[ids]  # near the middle both legs pull; the shader shares it out
nb=cage.GN
for _ in range(2):
    n=w.copy()
    for i in range(nB):
        if nb[i]: n[i]=.5*w[i]+.5*np.mean([w[j] for j in nb[i]],0)
    w=n
P=S['m']
al=(P-np.array([rest.SW0,47.4,0.]))@rest.AD; c=lambda x:np.clip(x,0,1); fix=lambda x:np.where(x<.02,0,np.where(x>.98,1,x))
half=rest.ss(0,4.5,P[:,0]+np.maximum(0,-9.5-P[:,1])*1.2); near=rest.ss(6.5,11.5,P[:,0])*rest.ss(57,52.5,P[:,1]-.35*(P[:,0]-10)); y0=P[:,1]; arm=fix((w[:,0]+w[:,1])*np.where(al>9,1,near)); leg=fix((w[:,2]+w[:,3]+w[:,4]+w[:,5])*half); hd0=(y0>49)&(rest.ss(50,61.5,y0+np.where(P[:,2]<0,-1.2,.6))*rest.ss(10,4.6,np.abs(P[:,0])-np.where(y0>57,20,0))>.001)&(arm<.02); far=np.where(hd0,0,99)
for _k in range(1,7):
    for _i in range(nB):
        if far[_i]==99 and any(far[_j]==_k-1 for _j in nb[_i]): far[_i]=_k
arm=np.minimum(arm,np.array([0,0,.05,.13,.26,.45,.7])[np.minimum(far,6)]+(far>6)*1.); arm=fix(arm)   # beside the neck the arm's pull fades in slowly
kind=np.where(arm>leg,1,np.where(leg>0,2,0))
aL=np.zeros((NV,4)); A=kind==1; Lg=kind==2
aL[A,0]=arm[A]; aL[A,1]=np.where(arm[A]>=1,fix(w[A,1]),0); aL[A,2]=c((al[A]-1)/14); aL[A,3]=c((al[A]-33)/20)
aL[Lg,0]=leg[Lg]; aL[Lg,1]=np.where(leg[Lg]>=1,fix(w[Lg,3]+w[Lg,4]+w[Lg,5]),0); aL[Lg,2]=np.where(aL[Lg,1]>=1,fix(w[Lg,4]+w[Lg,5]),0); aL[Lg,3]=np.where(aL[Lg,2]>=1,fix(w[Lg,5]),0)
y=P[:,1]; z=P[:,2]; x=P[:,0]; hd=(kind==0)&(y>49); wh=rest.ss(50,61.5,y+np.where(z<0,-1.2,.6))*rest.ss(10,4.6,np.abs(x)-np.where(y>57,20,0)); kind=np.where(hd&(wh>.001),3,kind); aL[kind==3]=0; aL[kind==3,0]=wh[kind==3]
print('kinds',np.bincount(kind)); out['w']=b64(np.round(aL*255).astype(np.uint8)); out['k']=b64(kind.astype(np.uint8))
# what the soft tissue does at each joint (flesh.py and friends), for both bodies
import joints
def facing(V):
    V2,T2=cage.mirror(V,cage.faces); n=np.zeros_like(V2); fn=np.cross(V2[T2[:,1]]-V2[T2[:,0]],V2[T2[:,2]]-V2[T2[:,0]])
    for i in range(3): np.add.at(n,T2[:,i],fn)
    return (n/np.maximum(1e-9,np.linalg.norm(n,axis=1,keepdims=True)))[:NV]
out['j']={}
for sx,V in (('m',S['m']+.45*S['mM']),('f',S['m']+S['f']+.3*S['fM'])):
    C=joints.corrections({'m':'male','f':'female'}[sx],V,cage.faces,nB,aL[:,0]*(kind==1),aL[:,1]*(kind==1),aL[:,0]*(kind==2),aL[:,1]*(kind==2),facing(V)); o={}
    for k,ds in C.items():
        A=np.array(ds); keep=np.where(np.linalg.norm(A,axis=2).max(0)>.05)[0]; sc=[max(1e-3,float(np.abs(a[keep]).max()/127)) for a in A]; o[k]=[b64(keep.astype('<u2')),[round(x,6) for x in sc],b64(np.array([np.clip(np.round(a[keep]/x),-127,127) for a,x in zip(A,sc)]).astype(np.int8))]; print(sx,k,len(keep),'points, largest',np.abs(A).max((1,2)).round(1))
    out['j'][sx]=o
out['jd']={k:[([round(float(x),5) for x in d] if hasattr(d,'__len__') else d) for d in v] for k,v in joints.DIRS.items()}
# occlusion on the average athletic body
lib=ctypes.CDLL(SO)
def ao(V,T,mx,nr=160):
    V=np.ascontiguousarray(V,np.float32); T=np.ascontiguousarray(T,np.int32); n=np.zeros_like(V); fn=np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]])
    for i in range(3): np.add.at(n,T[:,i],fn)
    n=np.ascontiguousarray(n/np.maximum(1e-9,np.linalg.norm(n,axis=1,keepdims=True)),np.float32); i=np.arange(nr)+.5; ph=np.arccos(1-2*i/nr); th=np.pi*(1+5**.5)*i; d=np.ascontiguousarray(np.stack([np.cos(th)*np.sin(ph),np.sin(th)*np.sin(ph),np.cos(ph)],1),np.float32); o=np.zeros(len(V),np.float32)
    p=lambda a,t:a.ctypes.data_as(ctypes.POINTER(t)); lib.ao(len(V),p(V,ctypes.c_float),p(n,ctypes.c_float),len(T),p(T,ctypes.c_int),nr,p(d,ctypes.c_float),ctypes.c_float(mx),p(o,ctypes.c_float)); return o
V2,T2=cage.mirror(S['m']+.55*S['mM'],cage.faces); a=ao(V2,T2,7.)[:NV]; print('ao',a.min(),np.median(a)); out['o']=b64(np.round(np.clip(a,0,1)*255).astype(np.uint8))
F2=np.where(F<0,65535,F).astype('<u2'); out['q']=b64(F2)
h,HF=hands.build(); HF=np.array(HF); out['hq']=b64(HF.astype('<u2')); out['h']={}
for n in h:
    T=np.concatenate([HF[:,[0,1,2]],HF[:,[0,2,3]]]); aa=ao(h[n],T,3.5); out['h'][n]=[b64(np.round(h[n]*1500).astype('<i2')),b64(np.round(np.clip(aa,0,1)*255).astype(np.uint8))]
import json
js='''/* ---------- the body's shape ----------
   The measured surface of a real human body: half of it (the other half is its mirror image), plus how it changes with sex,
   muscle and fat, and three hands. Made by tools/body/export.py from the MakeHuman base mesh and targets, which are public
   domain (CC0 1.0): github.com/makehumancommunity. The face, ears and nails are smoothed off into a plain mannequin.
   Everything is packed into the strings below, so nothing is loaded from anywhere. figbody.js unpacks and dresses it. */
const FIGMESH='''+json.dumps(dict(nv=NV,nq=len(F),SW=rest.SW0,HW=rest.HW0,grip=list(hands.GR),**out),separators=(',',':'))+';\n'
open(os.path.join(HERE,'..','..','src','figmesh.js'),'w').write(js); print('bytes',len(js),'hand verts',len(h['open']),'faces',len(HF))
