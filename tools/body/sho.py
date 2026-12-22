import sys; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
import numpy as np, time, flesh, cage, rest
from flesh import ss,nrm,rot,swing,slerp
J=np.array([rest.SW0,47.4,0.]); AD=rest.AD
def dirv(t,p): t,p=np.radians(t),np.radians(p); return np.array([np.sin(t)*np.cos(p),-np.cos(t),np.sin(t)*np.sin(p)])
smo=lambda x:(lambda t:t*t*(3-2*t))(np.clip(x,0,1))
def shift(d):
    # where the shoulder joint goes (the same rule as skeleton() in fig3d.js)
    e,f=d[1],d[2]; k=smo((e+.15)/1.05); return np.array([-2.0*k,4.8*k,(1.7*smo(f)*(1-.5*smo(e)) if f>0 else -1.5*smo(-f))])
POSES=dict(down=(6,0),side=(92,0),sideup=(135,0),over=(176,0),frontlow=(45,90),front=(90,90),frontup=(135,90),back=(48,-90),backside=(80,-35),cross=(80,128),diag=(90,45),diagup=(135,45))
def scap(d):
    # how the shoulder blade turns with the arm: up, and round the ribs
    th=np.degrees(np.arccos(-d[1])); up=np.radians(np.clip((th-35)*.40,0,54)); fw=np.radians(np.clip(d[2]*24+max(0,-d[0])*14,-16,34)); return rot(np.array([0,0,1.]),up)@rot(np.array([0,1.,0]),-fw)
def build(V,F,sex='male'):
    V2,T2=cage.mirror(V,F); f=flesh.Flesh(V2,T2,[0,13,-15],[48,68,15],1.0); keep=((f.cen-J)@AD<31); f.w*=np.where(keep,1,.02)
    X=f.X0; x,y,z=X.T; ins=flesh.inside(X,V2,T2); r=X-J; al=r@AD; ot=np.linalg.norm(r-np.outer(np.clip(al,0,60),AD),axis=1)
    hum=(ot<np.where(al<2.5,2.2,1.5))|(al>27); g=.8 if sex=='female' else 1.; rib=ins&(((x/((12.3+1.9*ss(39,30,y))*g))**2+((y-27)/24.)**2+(((z+.6)/7.6)**2 if g==1 else ((z-.6)/5.4)**2))<1); neck=ins&(np.hypot(x,z+1.8)<3.6)&(y>45); cut=(y<14.5)|(y>62)|(x<.5)
    # the shoulder blade: a plate just under the skin of the upper back, and the ledge over the joint
    bz=np.full(len(X),9.); key=np.round(X[:,:2],3); 
    from collections import defaultdict
    col=defaultdict(list)
    for i in np.where(ins)[0]: col[(key[i,0],key[i,1])].append(z[i])
    lo={k:min(v) for k,v in col.items()}; bz=np.array([lo.get((a,b),99) for a,b in key]); dep=z-bz
    pl=ins&(x>7*g)&(x<15.5*g)&(y>30)&(y<45.5)&(dep>=1.6)&(dep<=3.6)&(z<-1); led=ins&(np.linalg.norm(X-np.array([17.2,51.0,-1.5]),axis=1)<1.3)
    blade=(pl|led)&~hum; core=(rib|neck|cut)&~hum&~blade; f.hum,f.blade,f.core=hum,blade,core; print('bones',hum.sum(),blade.sum(),core.sum()); f.pin(hum|blade|core)
    # a first guess of how much each point turns with the arm
    da=ot; db=np.min(np.stack([np.linalg.norm(X-X[i],axis=1) for i in np.where(core)[0][::23]]),0); f.w0=np.clip(ss(-6,9,al)*ss(-.2,1,db/(da+db+1e-6)*1.6),0,1); f.w0[al>14]=1; return f
def bones(f,d):
    X=f.X0; ax,t=swing(AD,d); J1=J+shift(d); o=X.copy(); o[f.hum]=J1+(X[f.hum]-J)@rot(ax,t).T; o[f.blade]=J1+(X[f.blade]-J)@scap(d).T; return o,ax,t,J1
def pose(f,d1,step=14.,last=160,X=None,d0=None):
    # turn the bones a little at a time, letting the tissue settle after each step
    X=f.X0.copy() if X is None else X.copy(); d0=AD if d0 is None else d0; ax,t=swing(d0,d1); n=max(1,int(np.ceil(np.degrees(t)/step)))
    pa=None
    for k in range(1,n+1):
        d=rot(ax,t*k/n)@d0; o,a1,t1,J1=bones(f,d)
        # carry the last shape along with the bones for a head start
        g=J1+slerp(a1,t1,f.X0-J,f.w0) ; g=np.where(f.w0[:,None]>0,g*f.w0[:,None]+(f.X0+(J1-J)*f.w0[:,None])*(1-f.w0[:,None]),f.X0)
        if pa is not None: X=X+(g-pa)
        else: X=g
        pa=g; X=f.settle(X,o[f.fix],22 if k<n else last)
    return X
import scipy.sparse as sp, scipy.sparse.linalg as sl
def lap(n,F,V=None):   # V: count near neighbours for more, so a patch with small faces doesn't pinch
    F=np.array(F); E=set()
    for f in F:
        q=[i for i in f if i>=0]
        for a,b in zip(q,q[1:]+q[:1]): E.add((a,b)); E.add((b,a))
    E=np.array(list(E)); A=sp.csr_matrix((np.ones(len(E)) if V is None else 1/(np.linalg.norm(V[E[:,0]]-V[E[:,1]],axis=1)+.12),(E[:,0],E[:,1])),shape=(n,n)); d=np.asarray(A.sum(1)).ravel(); return sp.diags((d>0)*1.)-sp.diags(1/np.maximum(d,1e-3))@A
def fair(P,L,om,k=6.,off=None):
    # skin with nothing to hold it runs in the smoothest line between what's round it
    I=np.where(om>.002)[0]; B=L.T@sp.diags(np.clip(om,0,1))@L*k; b=(1-om)**3+2e-4; M=(B+sp.diags(b)).tocsr(); O=np.setdiff1d(np.arange(len(P)),I); r=(b[:,None]*(P if off is None else P+off))[I]-M[I][:,O]@P[O]; o=P.copy(); o[I]=sl.spsolve(M[I][:,I].tocsc(),r); return o
FOLD=dict(male=np.array([19.2,37.6,0.]),female=np.array([16.4,38.6,0.]))
def smooth(P,V,n,L,sex,d,F=None):
    # the armpit: as the arm comes up, the side of the chest and the arm run into each other in one line. The top: the muscle beside
    # the neck rides up to meet the arm instead of folding under it
    an=np.degrees(np.arccos(np.clip(-d[1],-1,1))); body=np.arange(len(V))<n; r=V-J; q=V-FOLD[sex]; q=np.sqrt(q[:,0]**2+(q[:,1]*np.where(q[:,1]<0,.42,1))**2+(q[:,2]*.55)**2); om=ss(15,5,q)*ss(45,105,an)*body
    c=J+np.array([-2.5,5.5,0]); q=np.linalg.norm((V-c)*[1,.8,.6],axis=1); top=ss(10.5,3.5,q)*ss(65,150,an)*body*ss(-2.5,1.5,r@rest.AO)
    q=np.linalg.norm((V-[13.5,51.5,-1.])*[.8,.9,.7],axis=1); P=P.copy(); P[:,1]+=3.6*ss(10,0,q)*ss(70,172,an)*body; q=np.linalg.norm((V-[12.5,51.5,-1.])*[.85,.9,.7],axis=1)
    om=om*(1-ss(9,5.5,np.linalg.norm(V-V[cage.NIPI],axis=1))*ss(4,7,V[:,2]))   # the front of the chest keeps the shape the tissue gave it
    return fair(P,L,np.maximum(om,np.maximum(top,ss(9.5,4,q)*ss(75,160,an)*body)),5.)
def run(V,F,nB,sex):
    # every pose: where the skin ends up, before smoothing
    f=build(V,F,sex); o=dict(V=f.V)
    for n in POSES:
        t0=time.time(); d=nrm(dirv(*POSES[n])); o[n]=f.skin(pose(f,d)); print(sex,n,'%.0fs'%(time.time()-t0),'moved %.4f'%f.mv,'volume',np.percentile(f.vol,[1,50,99]).round(2),flush=True)
    return o
