# three hands from the MakeHuman hand: open, relaxed, closed round a bar. y: wrist to fingertips, z: back of the hand, x: thumb side
import sys; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
import numpy as np, mh, rest, cage
from loops import loop
S=7.2
v=mh.body(muscle=.7,weight=.4,prop=.75); J=lambda n:mh.joint(v,n); nrm=lambda a:a/np.linalg.norm(a)
W=rest.W; w0=J('l-hand'); 
# the wrist: middle of the wrist loop, set back a little from the joint
Y=nrm(J('l-finger-3-1')-w0); X=J('l-finger-2-1')-J('l-finger-5-1'); X=nrm(X-Y*(X@Y)); Zb=np.cross(X,Y)
# back of the hand: away from where the fingers curl
cur=J('l-finger-3-4')-J('l-finger-3-1'); Zb=Zb if cur@Zb<0 else -Zb
M=np.stack([X,Y,Zb],1); hand=(np.linalg.det(M)); L=lambda p:(p-w0)@M*S
P0=L(v)
# the bit of forearm that comes with the hand runs straight on from it
_R=rest.rotTo(L(J('l-elbow')),np.array([0,-1.,0])); _w=(rest.G['fa'])[:,None]; P0=P0*(1-_w)+(P0@_R.T)*_w
stub=cage.getloop(10530,lambda l:len(l)==20)   # a few rings up the forearm
inside=set(cage.ids); fa=(rest.G['fa']+rest.G['ha']); d=((cage.r0-np.array([rest.SW0,47.4,0.]))@rest.AD)
F=[f for f in cage.Q if all(mh.V0[i,0]>0 and fa[i]>.8 and d[i]>50.5 for i in f)]
ids=sorted(set(i for f in F for i in f)); IX={k:i for i,k in enumerate(ids)}; F=[[IX[i] for i in f] for f in F]
JN=lambda i,k:L(J(f'l-finger-{i}-{k}'))
def wt(pre):
    o=np.zeros(mh.NV)
    for k,l in W.items():
        if k.endswith('.L') and any(k.startswith(p) for p in pre):
            for i,x in l: o[int(i)]+=x
    return o[ids]
WF={(i,k):wt([f'finger{i}-{k}']) for i in range(1,6) for k in (1,2,3)}
rot=rest.rotTo
def pose(dirs,tw=0):
    # dirs[(finger,bone)]: the direction each bone should point
    p=P0[ids]; out=p*(1-sum(WF.values()))[:,None]
    for i in range(1,6):
        base=JN(i,1); pos=base.copy()
        for k in (1,2,3):
            a,b=JN(i,k),JN(i,k+1); ln=np.linalg.norm(b-a); D=nrm(np.array(dirs[i,k],float)); R=rot(b-a,D) if (i,k) in dirs else np.eye(3)
            if i>1:
                # keep the knuckle axis level so the finger bends like a hinge
                ax=np.array([1,0,0.]); up0=nrm(np.cross(nrm(b-a),ax)); u1=R@up0; ut=nrm(np.cross(ax,D)*-1) if False else nrm(np.cross(D,ax)); ang=np.arctan2(np.cross(u1,ut)@D,u1@ut); c,s=np.cos(ang),np.sin(ang); K=np.array([[0,-D[2],D[1]],[D[2],0,-D[0]],[-D[1],D[0],0]]); R=(np.eye(3)+s*K+(1-c)*K@K)@R
            out+=WF[i,k][:,None]*((p-a)@R.T+pos); pos=pos+D*ln
    return out
def flex(ang,sp): # ang: how far each bone has turned toward the palm, sp: sideways lean
    a=np.radians(ang); return [np.sin(sp),np.cos(a)*np.cos(sp),-np.sin(a)*np.cos(sp)]
def mk(A,spread,th):
    d={}
    for n,i in enumerate((2,3,4,5)):
        for k in (1,2,3): d[i,k]=flex(A[n][k-1],np.radians(spread[n]))
    for k in (1,2,3): d[1,k]=th[k-1]
    return d
OPEN=mk([[3,5,7]]*4,[5,1,-4,-10],[[.72,.62,-.32],[.52,.82,-.2],[.42,.9,-.1]])
RELAX=mk([[18,42,58],[24,52,70],[28,58,78],[30,60,80]],[3,0,-3,-6],[[.55,.72,-.42],[.28,.86,-.42],[.12,.88,-.45]])
GRIP=mk([[54,116,172],[58,120,176],[58,120,178],[56,120,178]],[3,0,-3,-6],[[.36,.62,-.70],[-.30,.52,-.80],[-.80,.32,-.36]])
GR=(7.0,-2.35)
def build():
    o={}
    for n,D in (('open',OPEN),('relax',RELAX),('grip',GRIP)):
        p=pose(D); y=p[:,1]; k=rest.ss(2.2,-.6,y); c=np.array([p[np.abs(y+1)<1.,0].mean(),p[np.abs(y+1)<1.,2].mean()]); s=1+.15*k-.12*rest.ss(-1.2,-3.6,y); p[:,0]=c[0]+(p[:,0]-c[0])*s-c[0]*k; p[:,2]=c[1]+(p[:,2]-c[1])*s-c[1]*k; o[n]=p
    return o,F
