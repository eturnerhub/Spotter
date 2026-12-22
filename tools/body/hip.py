import sys; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
import numpy as np, time, flesh, cage, rest
from flesh import ss,nrm,rot,swing,slerp
from sho import lap,fair
H=np.array([rest.HW0,0,0.]); LD=rest.LD
def dirv(f,a): f,a=np.radians(f),np.radians(a); return np.array([np.sin(a),-np.cos(f)*np.cos(a),np.sin(f)*np.cos(a)])
POSES=dict(stand=(0,1),flex45=(45,6),flex90=(90,8),flex125=(126,12),ext=(-28,4),side=(0,48),wide=(92,48),half=(45,42),cross=(78,-20),split=(12,80),up=(60,75))
M=np.array([-1,1,1.])
def build(V,F,h=1.):
    V2,T2=cage.mirror(V,F); lowm=V[(np.abs(V[:,0])<1e-6)&(V[:,1]<8),1].min()
    out=lambda p:~flesh.inside(p+np.array([.02,0,0]),V2,T2)     # gaps on the middle line belong to one side or the other
    f=flesh.Flesh(V2,T2,[-27,-46,-19],[27,21,19],h,split=out); X=f.X0; ins=flesh.inside(X,V2,T2); fem=[]
    for s in (1,-1):
        P=X*np.array([s,1,1]); r=P-H; al=r@LD; ot=np.linalg.norm(r-np.outer(np.clip(al,0,60),LD),axis=1); tro=np.linalg.norm(P-(H+[4.2,-2.,-.6]),axis=1); fem.append((((ot<np.where(al<3,2.4,1.7))&(al>-2.5))|(tro<1.7)|(al>31))&(P[:,0]>0)&((X[:,1]<9)))
    ax=np.abs(X[:,0]); x,y,z=X.T; hf=np.minimum(np.linalg.norm(X-H,axis=1),np.linalg.norm(X-H*M,axis=1)); pel=ins&(((ax/9.8)**2+((y-6.5)/8.)**2+((z+1.2)/5.6)**2)<1)&(hf>3.2); sit=ins&(np.linalg.norm(np.stack([ax,y,z],1)-[4.6,-6.2,-3.2],axis=1)<1.9); pub=ins&(np.linalg.norm(np.stack([ax,y,z],1)-[1.2,-2.4,3.],axis=1)<1.7); top=(y>17)|(ins&(y>10)&(((ax/11.5)**2+((z)/6.)**2)<1))
    core=(pel|sit|pub|top)&~fem[0]&~fem[1]; f.fem,f.core=fem,core; print('bones',fem[0].sum(),core.sum(),'low middle %.1f'%lowm); f.pin(core|fem[0]|fem[1]); f.w0=[]
    c=np.where(core)[0][::17]; db=np.min(np.stack([np.linalg.norm(X-X[i],axis=1) for i in c]),0)
    for s in (1,-1):
        P=X*np.array([s,1,1]); r=P-H; al=r@LD; ot=np.linalg.norm(r-np.outer(np.clip(al,0,60),LD),axis=1); w=ss(-7,9,al)*np.clip(ss(-.2,1,db/(ot+db+1e-6)*1.6),0,1); w[al>14]=1; w=np.where(P[:,0]>0,w*ss(0,4,P[:,0]+np.maximum(0,-6-y)),0); f.w0.append(w)
    return f
def both(F,V):
    # the quads of the whole body: the half we have and its mirror image
    n=len(V); mid=np.abs(V[:,0])<1e-6; mp=np.where(mid,np.arange(n),np.arange(n)+n); F=np.array(F); return np.concatenate([F,np.where(F>=0,mp[np.maximum(F,0)],-1)])
def smooth(P,V2,L,ds,sex,body):
    # the seat rounds over as the hip bends, the fold in front stays soft, and the inside of the thighs runs smoothly from one to the other
    om=np.zeros(len(P)); P=P.copy()
    for d,s in zip(ds,(1,-1)):
        if d is None: continue
        q=V2*np.array([s,1,1]); r=q-H; al=r@LD; x,y,z=q.T; fl=np.degrees(np.arctan2(d[2],-d[1])) if d[2]>0 or d[1]<0 else 0; ab=np.degrees(np.arcsin(np.clip(d[0],-1,1))); on=(x>-1e-6)&(x<25)&body
        seat=ss(13,4.5,np.linalg.norm((q-[7.6,-7.5,-7.])*[1,.85,1],axis=1))*ss(10,80,fl)*.80
        wd=ss(9,14,x); fold=ss(7+4*wd,2+1.5*wd,np.abs(al+1.2+.5*wd))*ss(-6-1.5*wd,-1-3*wd,z)*ss(25,85,fl)*ss(0,3,x); side=ss(9,3,np.abs(al+2))*ss(9,13,x)*ss(20,60,ab)
        inn=ss(9,3,np.linalg.norm((q-[2.5,-9.5,0.])*[1,1,.6],axis=1))*np.maximum(ss(15,50,ab),ss(30,90,fl)*.55)*ss(-7,-3,z)
        web=ss(9.5,5,np.sqrt((x*.95)**2+((y+6.5)*.72)**2+(z*.5)**2))*ss(30,80,fl)   # between the thighs: one plain, smooth surface
        tuck=ss(8,2.5,np.sqrt(x**2+((y+3.5)*.8)**2))*ss(1,4,z)*ss(80,125,fl)*body*(1. if all(k is not None for k in ds) else .6)/sum(k is not None for k in ds); P[:,2]-=3.2*tuck; P[:,1]+=1.2*tuck   # knees to the chest: the front of the hips tucks in behind the thighs
        om=np.maximum(om,on*np.max([seat,fold,side,inn,web],0))
    o=fair(P,L,om*.96,5.); m=np.abs(V2[:,0])<1e-6; o[m,0]=np.where(all(d is not None for d in ds),0,o[m,0]); return o
def pose(f,ds,step=12.,last=160):
    # ds: where each leg points, in its own side's frame (None: stays)
    X=f.X0.copy(); sw=[swing(LD,LD if d is None else d) for d in ds]; n=max(1,int(np.ceil(max(np.degrees(t) for _,t in sw)/step))); pa=None
    for k in range(1,n+1):
        o=f.X0.copy(); g=f.X0.copy()
        for (ax,t),s,fm,w in zip(sw,(1,-1),f.fem,f.w0):
            m=np.array([s,1,1.]); P=f.X0*m; R=(H+(P-H)@rot(ax,t*k/n).T)*m; o[fm]=R[fm]; q=(H+slerp(ax,t*k/n,P-H,w))*m; g=np.where(w[:,None]>0,q,g)
        X=g if pa is None else X+(g-pa); pa=g; X=f.settle(X,o[f.fix],22 if k<n else last)
    return X
def run(V,F,nB,sex):
    f=build(V,F); o=dict(V=f.V)
    for n in POSES:
        for one in (0,1):
            t0=time.time(); d=nrm(dirv(*POSES[n])); o[n+'_1'*one]=f.skin(pose(f,[d,None if one else d])); print(sex,n,'one leg' if one else 'both','%.0fs'%(time.time()-t0),'moved %.4f'%f.mv,'volume',np.percentile(f.vol,[1,50,99]).round(2),flush=True)
    return o
