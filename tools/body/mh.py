import numpy as np, gzip, json, os
# where the MakeHuman data is: the anny/data/mpfb2 folder of `pip download anny --no-deps` (CC0 1.0), unzipped
D=os.environ.get('MH_DATA','/tmp/annyx/anny/data/mpfb2/')
def load_obj():
    V=[];F=[];g=None
    for l in open(D+'3dobjs/base.obj'):
        if l.startswith('v '): V.append([float(x) for x in l.split()[1:4]])
        elif l.startswith('g '): g=l.split()[1]
        elif l.startswith('f '):
            F.append((g,[int(t.split('/')[0])-1 for t in l.split()[1:]]))
    return np.array(V),F
_c={}
def target(p):
    if p in _c: return _c[p]
    d=np.zeros((NV,3))
    for l in gzip.open(D+'targets/'+p+'.target.gz','rt'):
        if l.startswith('#') or not l.strip(): continue
        a=l.split(); d[int(a[0])]=[float(x) for x in a[1:4]]
    _c[p]=d; return d
V0,F0=load_obj(); NV=len(V0)
BODY=[f for g,f in F0 if g=='body']
JG=json.load(open(D+'mesh_metadata/basemesh_vertex_groups.json'))
def grp(n): return np.concatenate([np.arange(a,b+1) for a,b in JG[n]])
def body(sex='male',muscle=.5,weight=.5,prop=.5,extra=()):
    v=V0.copy()
    for r in ('african','asian','caucasian'): v+=target(f'macrodetails/{r}-{sex}-young')/3
    m=[('minmuscle',max(0,1-2*muscle)),('averagemuscle',1-abs(2*muscle-1)),('maxmuscle',max(0,2*muscle-1))]
    w=[('minweight',max(0,1-2*weight)),('averageweight',1-abs(2*weight-1)),('maxweight',max(0,2*weight-1))]
    for a,x in m:
        for b,y in w:
            if x*y>0:
                v+=x*y*target(f'macrodetails/universal-{sex}-young-{a}-{b}')
                if prop>.5: v+=x*y*(2*prop-1)*target(f'macrodetails/proportions/{sex}-young-{a}-{b}-idealproportions')
    for p,k in extra: v+=k*target(p)
    return v
def joint(v,n): return v[grp('joint-'+n)].mean(0)
