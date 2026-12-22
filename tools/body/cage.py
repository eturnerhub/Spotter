# half-body cage: MakeHuman's own quads for the body, a smooth mannequin head on top, cut at the wrist
import sys; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
import numpy as np, mh, rest
from loops import loop,nb,Q
from scipy.ndimage import gaussian_filter, grey_opening
NECKF,WR=797,10221
def getloop(a,test):
    for m in nb[a]:
        L,ok=loop(a,m)
        if ok and test(L): return L
v0=mh.body(muscle=.78,weight=.42,prop=.75); r0,_=rest.rest(v0)
NL=getloop(NECKF,lambda L:len(L)==42 and r0[L,1].max()<62); WL=getloop(WR,lambda L:len(L)==20)
# keep the half we need, flood fill from the chest without crossing the two loops
cut=set(NL)|set(WL); X=mh.V0[:,0]; seed=min((k for k in nb if abs(X[k])<1e-4),key=lambda k:abs(r0[k,1]-30)+abs(r0[k,2]-9)); S={seed}; st=[seed]
while st:
    a=st.pop()
    for b in nb[a]:
        if b not in S and X[b]>-1e-4:
            S.add(b)
            if b not in cut: st.append(b)
FQ=[f for f in Q if all(i in S for i in f)]
# faces outside the loops can sneak in when all four corners are on a loop; none here
ids=sorted(set(i for f in FQ for i in f)); IX={k:i for i,k in enumerate(ids)}
NH=[k for k in NL if X[k]>-1e-4]; NH.sort(key=lambda k:np.arctan2(r0[k,0],r0[k,2]-1.0)); COLS=len(NH); RINGS=19
nB=len(ids)
faces=[[IX[i] for i in f] for f in FQ]
hv=lambda r,j: IX[NH[j]] if r==0 else nB+(r-1)*COLS+j
POLE=nB+(RINGS-1)*COLS
for r in range(RINGS-1):
    for j in range(COLS-1): faces.append([hv(r,j),hv(r,j+1),hv(r+1,j+1),hv(r+1,j)])
for j in range(COLS-1): faces.append([hv(RINGS-1,j),hv(RINGS-1,j+1),POLE,-1])
WLi=[IX[k] for k in WL]; WC=POLE+1
# wrist cap
for i in range(len(WLi)): faces.append([WLi[i],WLi[(i+1)%len(WLi)],WC,-1])
NVC=WC+1
TB=np.array([[t for t in ((f[0],f[1],f[2]),(f[0],f[2],f[3]))] for f in Q]).reshape(-1,3)
def cast(r,C,D):
    # farthest hit of rays from C along D with the head
    c=r[TB].mean(1); lf,lb=r[NH[0]],r[NH[-1]]; T=TB[(c[:,1]>lf[1]-.6+(lf[2]-c[:,2])*(lb[1]-lf[1])/(lf[2]-lb[2]))&(np.abs(c[:,0])<14)]; a,b,cc=r[T[:,0]],r[T[:,1]],r[T[:,2]]; e1,e2=b-a,cc-a; out=np.zeros(len(D)); s=C-a
    for i in range(0,len(D),256):
        d=D[i:i+256]; p=np.cross(d[:,None],e2[None]); det=(p*e1).sum(-1); inv=1/np.where(abs(det)<1e-9,1e-9,det); u=(p*s).sum(-1)*inv; q=np.cross(s,e1); w=(d[:,None]*q[None]).sum(-1)*inv; t=(e2*q).sum(-1)*inv
        ok=(u>=-1e-6)&(w>=-1e-6)&(u+w<=1+1e-6)&(t>0); out[i:i+256]=np.where(ok,t,0).max(1)
    return out
nA,nT=72,64
def head(r,soft=1.):
    from scipy.ndimage import grey_closing
    LP=r[NH]; c0=(LP*np.r_[.5,np.ones(COLS-2),.5][:,None]).sum(0)/(COLS-1); c0[0]=0; n0=nrm(np.array([0,LP[0,2]-LP[-1,2],LP[-1,1]*0+(LP[0,1]-LP[-1,1])*-1*0]) if 0 else np.array([0,LP[0,2]-LP[-1,2],-(LP[0,1]-LP[-1,1])]))
    C=np.array([0,68.6,1.4]); TM=.5
    def fan(a,t):
        # ring t: its centre slides up the neck into the head, then the rays lean up to the crown
        u=rest.ss(0,1,np.clip(t/TM,0,1)); c=c0+(C-c0)*np.clip(t/TM,0,1)[...,None]; n=n0*(1-u)[...,None]+np.array([0,1.,0])*u[...,None]; n/=np.linalg.norm(n,axis=-1,keepdims=True)
        f=np.stack([np.zeros_like(n[...,0]),-n[...,2],n[...,1]],-1); e=np.clip((t-TM)/(1-TM),0,1)*np.pi/2; h=np.stack([np.sin(a),np.zeros_like(a),np.zeros_like(a)],-1)+f*np.cos(a)[...,None]
        return c,h*np.cos(e)[...,None]+n*np.sin(e)[...,None]
    al=(np.arange(nA)+.5)/nA*2*np.pi; te=np.arange(nT)/(nT-1); A,Tm=np.meshgrid(al,te,indexing='ij'); O0,D=fan(A,Tm); R=np.zeros((nA,nT))
    for j in range(nT): R[:,j]=cast(r,O0[0,j],D[:,j])
    R=(R+R[::-1])/2; pad=lambda M:np.concatenate([M[-18:],M,M[:18]],0); P=pad(R)
    O=grey_opening(P,size=(13,9)); up=rest.ss(.16,.24,te)[None]; P=np.where(up>0,np.minimum(P,O+.1*1)*up+P*(1-up),P)
    az=np.abs(((al+np.pi)%(2*np.pi))-np.pi); azp=np.concatenate([az[-18:],az,az[:18]]); y=68.6+rest.ss(0,1,0)
    fr=rest.ss(np.radians(85),np.radians(50),azp)[:,None]*rest.ss(.2,.3,te)[None]*rest.ss(.78,.68,te)[None]; P=P*(1-fr)+grey_closing(P,size=(13,15))*fr
    G=gaussian_filter(P,(3.2*soft,3.4*soft),mode='nearest'); G2=gaussian_filter(P,(1.6,1.4),mode='nearest'); k=rest.ss(.34,.16,te)[None]; H=(G*(1-k)+G2*k)[18:-18]
    kp=rest.ss(.66,1,te)[None]; H=H*(1-kp)+(H[:,-1:].mean(0)+.75*rest.ss(.72,1,te)[None])*kp
    def rho(a,t):
        x=(a/(2*np.pi)*nA-.5)%nA; y=np.clip(t*(nT-1),0,nT-1.001); i=np.floor(x).astype(int); j=np.floor(y).astype(int); fx,fy=x-i,y-j; i2=(i+1)%nA; i=i%nA; j2=np.minimum(j+1,nT-1)
        return (H[i,j]*(1-fx)+H[i2,j]*fx)*(1-fy)+(H[i,j2]*(1-fx)+H[i2,j2]*fx)*fy
    f0=np.array([0,-n0[2],n0[1]]); L=LP-c0; a0=np.arctan2(L[:,0],L@f0); a0[0]=0; a0[-1]=np.pi; l0=np.linalg.norm(L,axis=1); au=np.linspace(0,np.pi,COLS); z=np.zeros(COLS); r0_=rho(a0,z); out=[]
    for k in range(1,RINGS):
        t=np.full(COLS,k/RINGS); m=rest.ss(0,.5,t); a=a0*(1-m)+au*m; c,d=fan(a,t); rr=rho(a,t)+(l0-r0_)*np.exp(-k*.8); p=c+rr[:,None]*d; p[0,0]=0; p[-1,0]=0; out.append(p)
    c,d=fan(np.zeros(1),np.ones(1)); return np.concatenate(out+[c+rho(np.zeros(1),np.ones(1))[0]*d])
nrm=lambda a:a/np.linalg.norm(a)
GN=[set() for _ in range(nB)]
for f in faces:
    if max(f)<nB:
        for x,y in zip(f,f[1:]+f[:1]): GN[x].add(y); GN[y].add(x)
_b0=r0[ids]; _fb=rest.rest(mh.body('female',.5,.5,.75),'female')[0][ids]
import scipy.sparse as sp, scipy.sparse.linalg as sl
_L=sp.lil_matrix((nB,nB))
for i in range(nB):
    if GN[i]:
        _L[i,i]=1
        for j in GN[i]: _L[i,j]-=1/len(GN[i])
_L=_L.tocsr(); _BL=(_L.T@_L).tocsr()
def fair(b,c,rad):
    # replace what's inside with the smoothest skin that joins the skin round it (mirror points on the midline keep x=0)
    I=np.where(np.linalg.norm(b-c,axis=1)<rad)[0]; B=np.setdiff1d(np.arange(nB),I); A=_BL[I][:,I]; b=b.copy(); b[I]=sl.spsolve(A.tocsc(),-(_BL[I][:,B]@b[B])); return b
def cap(b,i0,R,deg=2,Ro=2.0,k=1.):
    # lay the skin inside R on a smooth sheet fitted to the ring of skin round it
    c=b[i0]; d=np.linalg.norm(b-c,axis=1); A=np.where((d>R*.95)&(d<R*Ro))[0]; u,s_,vt=np.linalg.svd(b[A]-b[A].mean(0)); n=vt[2]; n=n if n[2]>0 else -n; e=vt[0]; f=np.cross(n,e)
    q=b-c; U,V,H=q@e/R,q@f/R,q@n; B=lambda u,v:np.stack([u**i*v**j for i in range(deg+1) for j in range(deg+1-i)],1); w=1/(d[A]/R)**2; co,*_=np.linalg.lstsq(B(U[A],V[A])*w[:,None],H[A]*w,rcond=None)
    I=d<R*1.3; W=rest.ss(R*1.3,R*.7,d[I])*k; o=b.copy(); o[I]+=((B(U[I],V[I])@co-H[I])*W)[:,None]*n; return o
_mid=np.abs(X[ids])<1e-4
_NB=sp.csr_matrix((np.concatenate([[1/len(GN[i])]*len(GN[i]) for i in range(nB)]),(np.concatenate([[i]*len(GN[i]) for i in range(nB)]),np.concatenate([sorted(GN[i]) for i in range(nB)]))),shape=(nB,nB))
_side=np.array([sum(1 for j in GN[i] if not _mid[j]) for i in range(nB)])
_gd=np.where(_mid,0,99)
for _k in range(1,5):
    for _i in range(nB):
        if _gd[_i]==99 and any(_gd[_j]==_k-1 for _j in GN[_i]): _gd[_i]=_k
def modest(b,it=14):
    # between the legs: only the strip along the middle line is eased, so the thighs and seat keep their shape
    b=b.copy(); x,y,z=b.T; lo=b[_mid,1][(b[_mid,2]>-4)&(b[_mid,2]<8)&(b[_mid,1]<5)].min(); w=np.choose(np.minimum(_gd,4),[1,.85,.5,.2,0])*rest.ss(lo-2.2,lo-.2,y)*rest.ss(6,-1,y)*np.where(z>4,rest.ss(10,6,z),1)
    for _ in range(it):
        a=_NB@b; a[_mid,0]=0; b=b+(a-b)*(.5*w)[:,None]
    return b
# the whole body (this half and its mirror image) for smoothing across the middle line
_mp=np.where(_mid,np.arange(nB),np.arange(nB)+nB); _Lf=sp.lil_matrix((2*nB,2*nB))
for i in range(nB):
    for own in (0,1):
        a=i if not own else _mp[i]
        if own and _mid[i]: continue
        q=set((_mp[j] if own else j) for j in GN[i])|(set(_mp[j] for j in GN[i]) if _mid[i] else set())
        if q:
            _Lf[a,a]=1
            for j in q: _Lf[a,j]=-1/len(q)
_Lf=_Lf.tocsr(); _BLf=(_Lf.T@_Lf).tocsr()
def ease(b,w,k=6.):
    # run the skin smoothly through wherever w is near 1, and leave it alone where w is 0
    m2=np.concatenate([b,b*[-1,1,1]]); W=np.concatenate([w,w]); W[nB:][_mid]=0; I=np.where(W>.002)[0]; Bm=(_Lf.T@sp.diags(W)@_Lf)*k; d=(1-W)**3+2e-4; M=(Bm+sp.diags(d)).tocsr(); O=np.setdiff1d(np.arange(2*nB),I); r=(d[:,None]*m2)[I]-M[I][:,O]@m2[O]; m2[I]=sl.spsolve(M[I][:,I].tocsc(),r); o=m2[:nB]; o[_mid,0]=0; return o
def sheet(b,i0,R,deg=2,Ro=2.):
    # cap(), then spread the points out evenly on that sheet: the mesh is folded over itself there
    c=b[i0].copy(); m2=np.concatenate([b,b*[-1,1,1]]); d=np.linalg.norm(m2-c,axis=1); A=np.where((d>R*.95)&(d<R*Ro))[0]; u,s_,vt=np.linalg.svd(m2[A]-m2[A].mean(0)); n=vt[2]; n=n if n[2]>0 else -n; e=vt[0]; f=np.cross(n,e)
    B=lambda u,v:np.stack([u**i*v**j for i in range(deg+1) for j in range(deg+1-i)],1); q=m2-c; U,V,H=q@e/R,q@f/R,q@n; w=1/(d[A]/R)**2; co,*_=np.linalg.lstsq(B(U[A],V[A])*w[:,None],H[A]*w,rcond=None)
    W=rest.ss(R*1.3,R*.7,d); H=H+(B(U,V)@co-H)*W; I=np.where((d<R*.72)&(_Lf.diagonal()>0))[0]; O=np.setdiff1d(np.arange(len(m2)),I); Lp=_Lf[I]; K=Lp[:,I].tocsc(); g=sl.splu(K); U[I]=g.solve(-(Lp[:,O]@U[O])); V[I]=g.solve(-(Lp[:,O]@V[O])); H[I]=B(U[I],V[I])@co
    o=(c+np.outer(U*R,e)+np.outer(V*R,f)+np.outer(H,n))[:nB]; o[_mid,0]=0; return np.where((W[:nB]>0)[:,None],o,b)
def spot(b,c,R,z=1.): return rest.ss(R,R*.45,np.linalg.norm((b-c)*[1,1,z],axis=1))
def plain(b,sex):
    # a mannequin's skin: no nipples or navel, soft collarbones, nothing between the legs
    f=sex=='female'; b=modest(b,2 if f else 14); x,y,z=b.T
    b=sheet(sheet(b,NIPI,2.9 if f else 2.5,3 if f else 2,2.3),NAVI,2.6,2,2.2); w=np.zeros(nB)
    neck=rest.ss(1.2,3,x)*rest.ss(13,9,x)*rest.ss(44.5,47,y)*rest.ss(56,52,y)*rest.ss(1,3,z)*.86
    w=np.maximum(w,neck)
    if f: w=np.maximum(w,rest.ss(26,29,y)*rest.ss(36.5,33,y)*rest.ss(5,7.5,z)*rest.ss(17,14,x)*.45); w=np.maximum(w,rest.ss(26.5,29.5,y)*rest.ss(41,37,y)*rest.ss(4,7,z)*rest.ss(6.5,3,x)*.7)
    return ease(b,w*.97)
_len=np.array([np.mean([np.linalg.norm(_fb[i]-_fb[j]) for j in GN[i]]) if GN[i] else 9 for i in range(nB)])
_c=[i for i in range(nB) if 26<_fb[i,1]<42 and 4<_fb[i,0]<14 and _fb[i,2]>5]; NIPI=min(_c,key=lambda i:_len[i])
_c=[i for i in range(nB) if 6<_b0[i,1]<20 and _b0[i,0]<1.2 and _b0[i,2]>4]; NAVI=min(_c,key=lambda i:_len[i]+abs(_b0[i,0]))
def cage(sex='male',muscle=.5,weight=.5,prop=.75,o=None,extra=(),soft=1.):
    v=mh.body(sex,muscle,weight,prop,extra); r,_=rest.rest(v,sex,o); b=r[ids].copy(); b=plain(b,sex); b[np.abs(X[ids])<1e-4,0]=0
    h=head(r,soft); w=b[WLi].mean(0)[None]+rest.AD*.4; return np.concatenate([b,h,w])
def mirror(P,F):
    F=np.array(F); n=len(P); mid=np.abs(P[:,0])<1e-6; mp=np.where(mid,np.arange(n),np.arange(n)+n); P2=P.copy(); P2[:,0]*=-1
    T=np.array([t for f in F for t in ([(f[0],f[1],f[2])]+([(f[0],f[2],f[3])] if f[3]>=0 else []))]); return np.concatenate([P,P2]),np.concatenate([T,mp[T][:,::-1]])
