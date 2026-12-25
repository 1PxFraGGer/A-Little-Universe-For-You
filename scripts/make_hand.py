"""Sculpts one stylised hand from smooth-blended capsules and writes public-domain geometry to src/assets/models/hand.glb"""
import numpy as np, trimesh
from skimage import measure
def cap(P,a,b,ra,rb):
    a=np.array(a,float);b=np.array(b,float);ba=b-a;pa=P-a
    h=np.clip((pa@ba)/(ba@ba),0,1);return np.linalg.norm(pa-h[...,None]*ba,axis=-1)-(ra+(rb-ra)*h)
def smin(a,b,k): h=np.clip(.5+.5*(b-a)/k,0,1);return b+(a-b)*h-k*h*(1-h)
lo=np.array([-2.0,-.75,-.85]);hi=np.array([2.0,.45,1.05]);st=.026
ax=[np.arange(l,h,st) for l,h in zip(lo,hi)];P=np.stack(np.meshgrid(*ax,indexing='ij'),-1).astype(np.float32)
def ell(c,r): q=(P-np.array(c))/np.array(r);n=np.linalg.norm(q,axis=-1);return (n-1)*min(r)
d=cap(P,(.12,0,-.24),(.80,.02,-.27),.155,.125)
for z in(-.09,.08,.24): d=smin(d,cap(P,(.10,.0,z*.8),(.84-abs(z)*.10,.03,z),.165,.128),.10)
d=smin(d,cap(P,(.1,-.04,.2),(.42,-.06,.32),.15,.12),.12)           # thumb mound
wr=smin(cap(P,(-1.99,.0,-.02),(-.5,.0,0),.27,.185),cap(P,(-1.99,0,.10),(-.5,0,.07),.25,.165),.1)
d=smin(d,smin(wr,cap(P,(-.5,0,.03),(.1,0,.0),.185,.18),.12),.16)
def finger(base,L,yaw,curl,r):
    global d
    p=np.array(base,float);a=0;
    for i,(l,c) in enumerate(zip(L,curl)):
        a+=c;dirv=np.array([np.cos(a)*np.cos(yaw),-np.sin(a),np.sin(yaw)*np.cos(a)]);q=p+dirv*l
        s=cap(P,p,q,r*(1-.09*i),r*(1-.09*(i+1)));d=smin(d,s,.055 if i==0 else .028);p=q
finger((.86,.035,-.285),(.30,.19,.15),-.10,(.10,.32,.26),.088)
finger((.92,.045,-.095),(.37,.24,.17),-.03,(.06,.30,.25),.099)
finger((.91,.040,.095),(.35,.23,.17),.03,(.04,.26,.24),.098)
finger((.85,.030,.275),(.31,.20,.16),.10,(.02,.24,.22),.096)
finger((.30,-.05,.34),(.30,.25,.19),.85,(.20,.10,.10),.118)
v,f,_,_=measure.marching_cubes(d,0,spacing=(st,)*3);v+=lo
m=trimesh.Trimesh(v,f[:,::-1],process=True)
trimesh.smoothing.filter_taubin(m,iterations=12)
try: m=m.simplify_quadric_decimation(face_count=9000)
except Exception as e: print('no decimate',e)
if m.volume<0:m.invert()
_=m.vertex_normals;m.export('src/assets/models/hand.glb');print(len(m.vertices),len(m.faces),m.bounds)
