# how the skin moves when a joint does: the body is filled with small cells of soft tissue that keep their volume, the bones
# inside are turned to a pose, and the tissue settles round them. Used for the shoulders, hips, knees and elbows.
import sys; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
import numpy as np, ctypes, os, subprocess, time, scipy.sparse as sp
from pypardiso import PyPardisoSolver
HERE=os.path.dirname(os.path.abspath(__file__)); SO='/tmp/spotter_tissue.so'
subprocess.run(['gcc','-O3','-march=native','-ffast-math','-fopenmp','-shared','-fPIC',HERE+'/tissue.c','-o',SO,'-lm'],check=True); LIB=ctypes.CDLL(SO)
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1)); nrm=lambda a:a/np.linalg.norm(a)
def rot(ax,t): K=np.array([[0,-ax[2],ax[1]],[ax[2],0,-ax[0]],[-ax[1],ax[0],0]]); return np.eye(3)+np.sin(t)*K+(1-np.cos(t))*K@K
def swing(a,b): c=np.cross(a,b); s=np.linalg.norm(c); return (np.array([0,0,1.]),0.) if s<1e-9 else (c/s,np.arctan2(s,a@b))
def slerp(ax,t,p,w): # each point turned its own share of the way
    c,s=np.cos(t*w)[:,None],np.sin(t*w)[:,None]; return p*c+np.cross(ax,p)*s+ax*((p@ax)[:,None])*(1-c)
def inside(P,V,T,ax=2):
    # which points are inside the closed surface: crossings along one axis
    a,b=[i for i in range(3) if i!=ax]; cols,inv=np.unique(np.round(P[:,[a,b]],5),axis=0,return_inverse=True); inv=inv.ravel(); cols=cols+np.array([1.31e-4,2.17e-4]); A,B,C=V[T[:,0]],V[T[:,1]],V[T[:,2]]; out=np.zeros(len(P),bool); order=np.argsort(inv,kind='stable'); st=np.searchsorted(inv[order],np.arange(len(cols)+1))
    lo=np.minimum(np.minimum(A,B),C); hi=np.maximum(np.maximum(A,B),C); dn=(B[:,a]-A[:,a])*(C[:,b]-A[:,b])-(B[:,b]-A[:,b])*(C[:,a]-A[:,a])
    for i,(x,y) in enumerate(cols):
        t=np.where((lo[:,a]<=x)&(hi[:,a]>=x)&(lo[:,b]<=y)&(hi[:,b]>=y)&(np.abs(dn)>1e-12))[0]
        if not len(t): continue
        u=((x-A[t,a])*(C[t,b]-A[t,b])-(y-A[t,b])*(C[t,a]-A[t,a]))/dn[t]; v=((B[t,a]-A[t,a])*(y-A[t,b])-(B[t,b]-A[t,b])*(x-A[t,a]))/dn[t]; k=(u>=0)&(v>=0)&(u+v<=1); z=np.sort(A[t,ax][k]+u[k]*(B[t,ax][k]-A[t,ax][k])+v[k]*(C[t,ax][k]-A[t,ax][k])); r=order[st[i]:st[i+1]]; out[r]=np.searchsorted(z,P[r,ax])%2==1
    return out
class Flesh:
    def __init__(s,V,T,lo,hi,h=1.,ws=1.,wv=3.,split=None):
        # V,T: the closed skin. lo,hi: the box filled with cells. split(p): points on the middle plane outside the body, one copy for each side
        s.h=h; s.ws,s.wv=ws,wv; lo=np.floor(np.array(lo)/h)*h; n=np.ceil((np.array(hi)-lo)/h).astype(int); s.lo=lo; s.n=n
        gi=np.stack(np.meshgrid(*[np.arange(k) for k in n],indexing='ij'),-1).reshape(-1,3); sub=(np.stack(np.meshgrid([.17,.5,.83],[.17,.5,.83],[.17,.5,.83],indexing='ij'),-1).reshape(-1,3)); P=(gi[:,None]+sub[None]).reshape(-1,3)*h+lo
        fr=inside(P,V,T).reshape(-1,27).mean(1); vi=np.floor((V-lo)/h).astype(int); ok=((vi>=0)&(vi<n)).all(1); key=lambda q:(q[:,0]*n[1]+q[:,1])*n[2]+q[:,2]; need=np.zeros(len(gi),bool); need[key(vi[ok])]=True
        # cells the skin passes through, whole triangles included
        c=V[T].mean(1); ci=np.floor((c-lo)/h).astype(int); o2=((ci>=0)&(ci<n)).all(1); need[key(ci[o2])]=True
        use=(fr>0)|need; s.cell=np.full(len(gi),-1); s.cell[use]=np.arange(use.sum()); g=gi[use]; s.fr=np.maximum(fr[use],.06); cor=np.array([[i>>2&1,i>>1&1,i&1] for i in range(8)]); q=(g[:,None]+cor[None]); ix=(q[...,0]*(n[1]+1)+q[...,1])*(n[2]+1)+q[...,2]
        if split is not None:
            p=q.reshape(-1,3)*h+lo; on=np.abs(p[:,0])<1e-6; sp_=np.zeros(len(p),bool); sp_[on]=split(p[on]); left=np.repeat((g[:,0]*h+lo[0])<-1e-6,8); ix=ix.reshape(-1)+np.where(sp_&left,(n+1).prod(),0); ix=ix.reshape(-1,8)
        u,inv=np.unique(ix,return_inverse=True); s.C=inv.reshape(-1,8).astype(np.int32); s.nn=len(u); s.X0=np.zeros((s.nn,3)); s.X0[s.C.ravel()]=(q.reshape(-1,3)*h+lo); s.g=g; s.cen=(g+.5)*h+lo
        gp=np.array([.5-.5/np.sqrt(3),.5+.5/np.sqrt(3)]); G=np.zeros((8,8,3))
        for a in range(8):
            u_=np.array([gp[a>>2&1],gp[a>>1&1],gp[a&1]])
            for b in range(8):
                N=[u_[k] if cor[b][k] else 1-u_[k] for k in range(3)]; d=[1/h if cor[b][k] else -1/h for k in range(3)]; G[a,b]=[d[0]*N[1]*N[2],N[0]*d[1]*N[2],N[0]*N[1]*d[2]]
        s.G=G; s.w=s.fr*1.; s.fib=np.tile([1.,0,0,1],(len(g),1)); K=np.einsum('gai,gbi->ab',G,G)*(ws+wv); I=np.repeat(s.C,8,1).ravel(); J=np.tile(s.C,(1,8)).ravel(); s.K=sp.csr_matrix(((K.ravel()[None]*s.w[:,None]).ravel(),(I,J)),shape=(s.nn,s.nn)); s.vi=vi; s.ok=ok; s.V=V
        v=np.where(ok)[0]; s.sv=v; s.sc=s.cell[key(vi[v])]; f=(V[v]-lo)/h-vi[v]; s.sw=np.stack([np.prod([f[:,k] if cor[b][k] else 1-f[:,k] for k in range(3)],0) for b in range(8)],1); print('cells',len(g),'nodes',s.nn)
    def pin(s,mask):
        s.free=np.where(~mask)[0]; s.fix=np.where(mask)[0]; s.A=s.K[s.free][:,s.free].tocsr(); s.B=s.K[s.free][:,s.fix].tocsr(); s.sol=PyPardisoSolver(mtype=2); M=sp.triu(s.A).tocsr(); s.M=M; s.sol.factorize(M); print('free',len(s.free))
    def settle(s,X,XF,it=120,rho=.97,tol=1e-3):
        X=X.copy(); X[s.fix]=XF; b0=s.B@XF; R=np.zeros((s.nn,3)); vol=np.zeros(len(s.C)); p=lambda a,t:a.ctypes.data_as(ctypes.POINTER(t)); D,I=ctypes.c_double,ctypes.c_int; prev=None; w=1.; C=np.ascontiguousarray(s.C); 
        for k in range(it):
            LIB.step(len(C),p(C,I),p(s.w,D),p(s.G,D),p(X,D),D(s.ws),D(s.wv),p(s.fib,D),s.nn,p(R,D),p(vol,D)); q=s.sol.solve(s.M,np.asfortranarray(R[s.free]-b0)); x=X[s.free]; mv=np.abs(q-x).max()
            w=1. if k<10 or prev is None else (2/(2-rho*rho) if k==10 else 4/(4-rho*rho*w)); n=q if w==1. else w*(q-prev)+prev; prev=x; X[s.free]=n
            if mv<tol: break
        s.mv=mv; s.vol=vol; return X
    def skin(s,X):
        o=s.V.copy(); o[s.sv]=np.einsum('vb,vbi->vi',s.sw,X[s.C[s.sc]]); return o
