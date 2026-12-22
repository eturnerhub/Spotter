# turns the simulated poses into small corrections: how far each point of the resting skin has to move first, so that turning it
# with the joint puts it where the soft tissue ended up
import sys; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
import numpy as np, os, sho, hip, hinge, rest
from flesh import ss,slerp,swing,nrm
RAW=os.environ.get('SPOTTER_RAW','/tmp/spotter_raw'); X1=np.array([1.,0,0])
def raw(sex,V,F,nB):
    o={}
    for n,m in (('sho',sho),('hip',hip),('hinge',hinge)):
        p=f'{RAW}/raw_{n}_{sex[0]}.npz'
        if not os.path.exists(p): os.makedirs(RAW,exist_ok=True); np.savez(p,**m.run(V,F,nB,sex))
        o[n]=dict(np.load(p))
    return o
def corrections(sex,V,F,nB,arm,fore,leg,shin,nr):
    # V: the resting body the poses were made on; arm, fore, leg, shin: how much each point turns with each joint; nr: which way the skin faces
    R=raw(sex,V,F,nB); n=len(V); V=R['sho']['V'][:n]; L=sho.lap(n,F); body=np.arange(n)<nB; J,AD,H,LD=sho.J,sho.AD,hip.H,hip.LD; al=(V-J)@AD; S=[];Hs=[];O=[];E=[];K=[]
    inb=(V[:,1]>14)&(V[:,1]<66)&(al<26)&(V[:,0]>.3)
    for k in sho.POSES:
        d=nrm(sho.dirv(*sho.POSES[k])); P=sho.smooth(R['sho'][k][:n],V,nB,L,sex,d); ax,t=swing(AD,d); D=sho.shift(d); q=J+slerp(ax,-t,P-J-arm[:,None]*D,arm)-V; S.append(np.where(inb[:,None],q,0))
    b2=np.concatenate([body,body]); M=np.array([-1,1,1.]); V2=np.concatenate([V,V*M]); L2=sho.lap(2*n,hip.both(F,V),V2); mid=np.abs(V[:,0])<1e-6; ll=(V-H)@LD; inh=(V[:,1]<18)&(ll<29)
    for k in hip.POSES:
        d=nrm(hip.dirv(*hip.POSES[k])); ax,t=swing(LD,d); back=lambda P:H+slerp(ax,-t,P-H,leg)-V
        one=hip.smooth(R['hip'][k+'_1'],V2,L2,[d,None],sex,b2); two=hip.smooth(R['hip'][k],V2,L2,[d,d],sex,b2); own=back(one[:n]); T=np.where(mid[:,None],one[:n],one[n:])*M; oth=T-V; er=back(two[:n])-own-oth; near=ss(9,3,np.abs(V[:,0]))[:,None]; own=own+er*(1-.5*near); oth=oth*near+er*.5*near
        Hs.append(np.where(inh[:,None],own,0)); O.append(np.where(inh[:,None],oth,0))
    for k,w,o in (('elbow',fore,E),('knee',shin,K)):
        Mf=hinge.frame(k); Vl=R['hinge'][k+'_V'][:n]; s=1 if hinge.LIMB[k]['way']<0 else -1; near=(np.abs(Vl[:,1])<(13 if k=='elbow' else 17))&((arm if k=='elbow' else leg)>.999)&((np.abs(Vl[:,0])<14))
        for dg in hinge.LIMB[k]['deg']:
            P=hinge.smooth(k,R['hinge'][k+str(dg)][:n],Vl,L,dg,body); q=slerp(X1,-s*np.radians(dg),P,w)-Vl; q=np.where(near[:,None],q,0)@Mf
            if k=='elbow': # the biceps shortens and thickens as the arm folds
                fr=np.degrees(np.arctan2((V-J)@rest.AO,V[:,2]+.3)); q=q+nr*((1.15 if sex=='male' else .6)*ss(15,120,dg)*ss(9,1,np.abs(al-17.5))*ss(75,20,np.abs(fr+5))*(arm>.9))[:,None]
            o.append(q)
    return dict(S=S,H=Hs,O=O,E=E,K=K)
DIRS=dict(S=[sho.AD]+[nrm(sho.dirv(*p)) for p in sho.POSES.values()],H=[hip.LD]+[nrm(hip.dirv(*p)) for p in hip.POSES.values()],E=[0]+list(hinge.LIMB['elbow']['deg']),K=[0]+list(hinge.LIMB['knee']['deg']))
