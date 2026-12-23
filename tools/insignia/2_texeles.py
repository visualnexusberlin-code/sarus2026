# posiciones/normales por texel (2048) y máscaras
import numpy as np
S=2048
m=np.load('mesh.npz');P,N,U,I=m['P'],m['N'],m['U'],m['I']
pos=np.zeros((S,S,3),np.float32);nor=np.zeros((S,S,3),np.float32);cov=np.zeros((S,S),bool)
uv=U*S-0.5
A=uv[I];mn=np.floor(A.min(1)-0.5).astype(int).clip(0,S-1);mx=np.ceil(A.max(1)+0.5).astype(int).clip(0,S-1)
fn=np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]]);fn/=np.linalg.norm(fn,axis=1,keepdims=True)+1e-12
for t in range(len(I)):
    a,b,c=A[t];x0,y0=mn[t];x1,y1=mx[t]
    d=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
    if abs(d)<1e-9: continue
    X,Y=np.meshgrid(np.arange(x0,x1+1),np.arange(y0,y1+1))
    w1=((X-a[0])*(c[1]-a[1])-(Y-a[1])*(c[0]-a[0]))/d;w2=((b[0]-a[0])*(Y-a[1])-(b[1]-a[1])*(X-a[0]))/d;w0=1-w1-w2
    e=0.6/max(1,np.sqrt(abs(d)))
    k=(w0>=-e)&(w1>=-e)&(w2>=-e)
    if not k.any(): continue
    q=P[I[t]];yy,xx=Y[k],X[k]
    pos[yy,xx]=w0[k][:,None]*q[0]+w1[k][:,None]*q[1]+w2[k][:,None]*q[2];nor[yy,xx]=fn[t];cov[yy,xx]=True
np.savez('texel.npz',pos=pos,nor=nor,cov=cov);print(cov.mean())
