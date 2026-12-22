import sys; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
import numpy as np, time, flesh, cage, rest
from flesh import ss,nrm,rot,slerp
from sho import lap,fair
Z=np.array([0,0,1.])
# knee and elbow, each in its own frame: u outward, v up the limb, w to the front. way: which way the lower part folds
LIMB=dict(knee=dict(at=np.array([rest.HW0,0,0])+rest.LD*42,down=rest.LD,out=rest.LO,way=-1,deg=(45,90,140)),elbow=dict(at=np.array([rest.SW0,47.4,0])+rest.AD*30,down=rest.AD,out=rest.AO,way=1,deg=(45,90,145)))
def frame(k): L=LIMB[k]; return np.stack([L['out'],-L['down'],Z])
def turn(k,deg): return rot(np.array([1.,0,0]),np.radians(deg)*(1 if LIMB[k]['way']<0 else -1))   # +v up, so the shin going back turns about +u
def build(k,V,F,h=.8):
    V2,T2=cage.mirror(V,F); M=frame(k); n=len(V); P=(V2-LIMB[k]['at'])@M.T; T=T2[(T2<n).all(1)]; r=(11,20,11) if k=='knee' else (8,16,8)
    use=np.abs(P[T][:,:,1]).max(1)<r[1]+9; T=T[use&(np.abs(P[T][:,:,0]).max(1)<16)]
    f=flesh.Flesh(P[:n],T,[-r[0],-r[1],-r[2]],r,h); X=f.X0; u,v,w=X.T; ins=flesh.inside(X,P[:n],T); b=lambda c,R:np.linalg.norm(X-np.array(c),axis=1)<R
    if k=='knee':
        up=((np.hypot(u,w-.3)<1.7)&(v>1))|b([2.4,.8,-.6],2.2)|b([-2.4,.8,-.6],2.2)|(v>17); lo=((np.hypot(u-.3,w-.6)<1.6)&(v<-4))|b([2.1,-3.4,-.2],1.6)|b([-2.1,-3.4,-.2],1.6)|b([0,-6.5,2.2],1.1)|(v<-17); mid=b([0,.6,3.4],1.5)
    else:
        up=((np.hypot(u,w)<1.15)&(v>1))|b([2.,.3,0],1.2)|b([-2.,.3,0],1.2)|(v>13); lo=(((np.hypot(u-1.1,w)<.9)|(np.hypot(u+1.1,w)<.9))&(v<-2.6))|b([-.6,.2,-2.3],1.1)|(v<-13); mid=np.zeros(len(X),bool)
    lo&=~up; mid&=~up&~lo; f.up,f.lo,f.mid=up,lo,mid; print(k,'bones',up.sum(),lo.sum(),mid.sum(),'skin inside',(ins&(up|lo|mid)).sum()); f.pin(up|lo|mid); f.w0=ss(5,-5,v); return f
def smooth(k,P,V,L,deg,body):
    # soften the fold and round the front of the bend a little, more the further it closes
    w=V[:,2]*(-LIMB[k]['way']); v=V[:,1]; S=1. if k=='knee' else .72; near=(np.abs(V[:,0])<12*S)&body
    fold=ss(9*S,2.5*S,np.hypot(v,(w+3.2*S)*.9))*ss(25,130,deg)*.97; front=ss(9*S,2*S,np.hypot(v,(w-4*S)*.8))*ss(30,130,deg)*.5; return fair(P,L,np.maximum(fold,front)*near,3.)
def pose(k,f,deg,step=12.,last=180):
    X=f.X0.copy(); n=max(1,int(np.ceil(deg/step))); pa=None; s=1 if LIMB[k]['way']<0 else -1
    for i in range(1,n+1):
        a=deg*i/n; o=f.X0.copy(); R=turn(k,a); o[f.lo]=f.X0[f.lo]@R.T; o[f.mid]=f.X0[f.mid]@turn(k,a*.52).T; g=slerp(np.array([1.,0,0]),np.radians(a)*s,f.X0,f.w0); X=g if pa is None else X+(g-pa); pa=g; X=f.settle(X,o[f.fix],22 if i<n else last)
    return X
def run(V,F,nB,sex):
    o={}
    for k in LIMB:
        f=build(k,V,F); o[k+'_V']=f.V
        for d in LIMB[k]['deg']: t0=time.time(); o[k+str(d)]=f.skin(pose(k,f,d)); print(sex,k,d,'%.0fs'%(time.time()-t0),'moved %.4f'%f.mv,'volume',np.percentile(f.vol,[1,50,99]).round(2),flush=True)
    return o
