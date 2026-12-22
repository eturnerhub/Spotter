# puts a MakeHuman body into Spotter's rest pose and bone lengths
import numpy as np, json, mh
SW0,HW0=19.35,8.5; UA,FA,TH,SH=30.,27.,42.,40.
S2=np.sqrt(.5); AD=np.array([S2,-S2,0]); AO=np.array([S2,S2,0]); LG=np.radians(10); LD=np.array([np.sin(LG),-np.cos(LG),0]); LO=np.array([np.cos(LG),np.sin(LG),0]); Z=np.array([0,0,1.])
W=json.load(open(mh.D+'rigs/standard/weights.default.json'))['weights']
def gw(pre,side='.L'):
    o=np.zeros(mh.NV)
    for k,l in W.items():
        n=k.split('.')
        if len(n)>1 and '.'+n[1]!=side: continue
        if any(k.startswith(p) for p in pre):
            for i,x in l: o[int(i)]+=x
    return o
G={'ua':gw(['upperarm']),'fa':gw(['lowerarm']),'ha':gw(['wrist','metacarpal','finger']),'th':gw(['upperleg']),'sh':gw(['lowerleg']),'ft':gw(['foot']),'to':gw(['toe'])}
tot=np.zeros(mh.NV)
for k,l in W.items():
    for i,x in l: tot[int(i)]+=x
tot[tot==0]=1
for k in G: G[k]=G[k]/tot
ss=lambda a,b,x: (lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
nrm=lambda a:a/np.linalg.norm(a)
def rotTo(a,b):
    a,b=nrm(a),nrm(b); v=np.cross(a,b); c=a@b; K=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]); return np.eye(3)+K+K@K/(1+c)
def axrot(ax,t,P):
    c,s=np.cos(t)[:,None],np.sin(t)[:,None]; return P*c+np.cross(ax,P)*s+ax*((P@ax)[:,None])*(1-c)
# opt: sizes across the bones and the trunk
OPT=dict(sxh=8.9,sxs=10.1,sz=9.0,sy=None,head=8.8,ra=9.7,rd=8.5,rf=9.9,rw=8.2,rt=9.6,rs=9.4,rft=9.0)
def rest(v,sex='male',o=None):
    o={**OPT,**(o or {})}; J=lambda n:mh.joint(v,n); hip,sho,elb,knee,ank=J('l-upper-leg'),J('l-shoulder'),J('l-elbow'),J('l-knee'),J('l-ankle')
    wri=J('l-hand'); f2,f5=J('l-finger-2-1'),J('l-finger-5-1')
    fl=v[:13380,1].min()
    # trunk
    y=v[:,1]; sy=47.4/(sho[1]-hip[1]); Y=(y-hip[1])*sy; up=np.maximum(0,y-sho[1]); Y=np.where(y>sho[1],47.4+up*(o['head']+(sy-o['head'])*np.exp(-up/.35)),Y)
    k=ss(hip[1]+.2,hip[1]+3.2,y); sx=o['sxh']*HWk(o)+(o['sxs']-o['sxh'])*k; sx=np.where(y>sho[1],o['sxs']+(o['head']*1.02-o['sxs'])*ss(sho[1]+.3,sho[1]+1.2,y),sx)
    t=np.clip((y-hip[1])/(sho[1]-hip[1]),0,1); zc=hip[2]+(sho[2]-hip[2])*t; zt=-.5-.6*t
    T=np.stack([v[:,0]*sx,Y,(v[:,2]-zc)*o['sz']+zt],1)
    # arm: line up, then roll the forearm until the palm faces forward
    A0=np.array([SW0,47.4,0.]); R1=rotTo(elb-sho,AD); lu=np.linalg.norm(elb-sho); p=(v-sho)@R1.T; d=p@AD; per=p-np.outer(d,AD); UAp=A0+np.outer(d*UA/lu,AD)+per*(o['rd']+(o['ra']-o['rd'])*ss(.15,.75,d/lu))[:,None]
    E0=A0+AD*UA; R2=rotTo(wri-elb,AD)@np.eye(3); lf=np.linalg.norm(wri-elb); q=(v-elb)@R2.T; d2=q@AD; pe=q-np.outer(d2,AD)
    rad=(f2-f5)@R2.T; rad=nrm(rad-AD*(rad@AD)); tau=np.arctan2(np.cross(AO,rad)@AD,rad@AO); tw=-tau*np.clip(d2/lf,0,1)
    pe=axrot(AD,tw,pe); FAp=E0+np.outer(d2*FA/lf,AD)+pe*(o['rf']+(o['rw']-o['rf'])*ss(.35,.94,d2/lf)-1.5*ss(.95,1.04,d2/lf))[:,None]
    # leg
    H0=np.array([HW0,0,0]); hipv=hip.copy(); R3=rotTo(knee-hip,LD); lt=np.linalg.norm(knee-hip); p=(v-hip)@R3.T; d=p@LD; per=p-np.outer(d,LD); THp=H0+np.outer(d*TH/lt,LD)+per*o['rt']
    K0=H0+LD*TH; low=ank.copy(); low[1]=fl+4.7/o['rft']; low[0]=ank[0]-(ank[1]-low[1])*0; R4=rotTo(low-knee,LD); ls=np.linalg.norm(low-knee); p=(v-knee)@R4.T; d=p@LD; per=p-np.outer(d,LD); SHp=K0+np.outer(d*SH/ls,LD)+per*o['rs']
    F0=H0+LD*82; ft=(v-low)*o['rft']; ft[:,2]*=o.get('fz',.86); FTp=F0+ft
    L=v[:,0]>=-1e-6; g=G; wt=1-g['ua']-g['fa']-g['ha']-g['th']-g['sh']-g['ft']-g['to']
    out=wt[:,None]*T+g['ua'][:,None]*UAp+(g['fa']+g['ha'])[:,None]*FAp+g['th'][:,None]*THp+g['sh'][:,None]*SHp+(g['ft']+g['to'])[:,None]*FTp
    out[~L]=T[~L]; return out,dict(tau=np.degrees(tau),elb=np.degrees(np.arccos(nrm(elb-sho)@nrm(wri-elb))))
def HWk(o): return 1.
