import sys; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
import mh,rest,numpy as np
from collections import defaultdict
v=mh.body(muscle=.78,weight=.42,prop=.75); r,_=rest.rest(v)
Q=[tuple(f) for f in mh.BODY]; E2F=defaultdict(list); nb=defaultdict(set)
for i,f in enumerate(Q):
    for a,b in zip(f,f[1:]+f[:1]): E2F[frozenset((a,b))].append(i); nb[a].add(b); nb[b].add(a)
def step(a,b):
    # carry on straight through b: the edge at b that shares no face with a-b
    fs=set(E2F[frozenset((a,b))]); c=[x for x in nb[b] if x!=a and not (set(E2F[frozenset((b,x))])&fs)]
    return c[0] if len(nb[b])==4 and len(c)==1 else None
def loop(a,b,mx=400):
    L=[a,b]
    while len(L)<mx:
        c=step(L[-2],L[-1])
        if c is None: return L,False
        if c==a: return L,True
        L.append(c)
    return L,False
if __name__=='__main__':
    mid=[k for k in nb if abs(v[k,0])<1e-4 and 50<r[k,1]<62]
    for k in sorted(mid,key=lambda k:r[k,1]):
        for m in nb[k]:
            if v[m,0]>1e-3 and step(m,k) is not None:
                L,ok=loop(k,m)
                if ok: print('neck',k,'y %.1f z %.1f'%(r[k,1],r[k,2]),'n',len(L),'y range %.1f %.1f'%(r[L,1].min(),r[L,1].max()))
    ha=rest.G['ha']+rest.G['fa']; seen=set()
    d=(r-(np.array([rest.SW0,47.4,0.])))@rest.AD
    for k in nb:
        if v[k,0]>0 and 48<d[k]<62 and (rest.G['fa'][k]+rest.G['ha'][k])>.9 and k not in seen:
            for m in nb[k]:
                L,ok=loop(k,m)
                if ok and len(L)<40 and abs(d[L].max()-d[L].min())<5 and not (set(L)&seen):
                    seen|=set(L); print('wrist',k,'n',len(L),'d %.1f..%.1f'%(d[L].min(),d[L].max())); break
