# Librea SARUS de la nave insignia: borra rótulo y emblema de origen, pinta SARUS y el rayo, enciende ventanas y toberas.
# Trabaja en espacio de objeto (posición de cada texel), con el alzado lateral a 900 px por unidad como en ortho*.jpg.
import numpy as np, cv2
S=2048; K=3                                     # K: supermuestreo del alzado
alb=cv2.imread('glb/tex0.jpeg');mr=cv2.imread('glb/tex1.png');nm=cv2.imread('glb/tex2.png')
t=np.load('texel.npz');pos,nor,cov=t['pos'],t['nor'],t['cov']
print('MR medio B(metal) G(rug):',mr[cov][:,0].mean(),mr[cov][:,1].mean())
px=900+900*pos[...,0]; py=400-900*pos[...,1]     # px común a los dos costados (proa a la derecha); babor es el espejo
side=cov&(np.abs(nor[...,2])>0.6)&(np.abs(pos[...,2])>0.06)
est=side&(nor[...,2]>0); bab=side&(nor[...,2]<0)
pz=lambda x:1800-x
# ── 1 · borrar ──
g=cv2.cvtColor(alb,cv2.COLOR_BGR2GRAY)
borra=np.zeros((S,S),bool)
borra|=est&((px-1129)**2+(py-453)**2<64**2)
borra|=est&(px>1212)&(px<1420)&(py>455)&(py<550)
borra|=bab&((px-pz(690))**2+(py-458)**2<66**2)
bg=cv2.medianBlur(alb,5)
m=(borra&(g>66)).astype(np.uint8);m=cv2.dilate(m,np.ones((13,13),np.uint8))*borra.astype(np.uint8)
print('texeles borrados',m.sum())
rng=np.random.default_rng(3)
ruido=cv2.GaussianBlur(rng.normal(0,1,(S,S)).astype(np.float32),(0,0),0.8)*5
def limpia(im,r=5,n=0):
    o=cv2.inpaint(im,m,r,cv2.INPAINT_TELEA).astype(np.float32)
    s=cv2.GaussianBlur(o,(0,0),3); a=cv2.GaussianBlur(m.astype(np.float32),(0,0),1.2)[...,None]
    o=o*(1-a)+(s+(ruido[...,None] if n else 0))*a
    return o.clip(0,255)
alb=limpia(alb,5,1);mr=limpia(mr);nm=limpia(nm)
mr[...,1]=np.clip(mr[...,1]*1.25+42,0,255)   # casco mate: de contraluz el brillo se comía el rótulo
# ── 2 · letras del logotipo (trazadas de la portada, caja 1410 × 315) ──
s0=[[76,72],[269,72],[231,117],[104,117],[97,124],[97,140],[104,147],[236,147],[270,180],[270,240],[232,273],[30,273],[74,225],[207,225],[215,217],[215,202],[207,194],[76,194],[39,160],[39,108]]
A=[[404,72],[455,72],[566,273],[506,273],[429,130],[352,273],[292,273]]
R1=[[595,72],[797,72],[824,98],[824,164],[798,193],[757,193],[829,273],[764,273],[662,150],[762,150],[769,143],[769,124],[762,117],[595,117]]
R2=[[595,150],[650,150],[650,273],[595,273]]
Uu=[[859,72],[916,72],[916,215],[926,225],[1016,225],[1026,215],[1026,72],[1083,72],[1083,235],[1048,273],[900,273],[859,235]]
s1=[[x+1080,y] for x,y in s0]
W=int(1800*K);H=int(800*K)
def quad(src,dst): return cv2.getPerspectiveTransform(np.float32(src),np.float32(dst)*K)
QT=[[1050,414],[1446,436],[1446,537],[1050,505]]             # TL TR BR BL en el alzado de estribor
caja=[[30,72],[1350,72],[1350,273],[30,273]]
def letras(espejo):
    q=[[pz(x),y] for x,y in QT] if espejo else QT
    d=[q[1],q[0],q[3],q[2]] if espejo else q                # a babor se lee desde la proa: TL es la esquina de proa
    M=quad(caja,d);im=np.zeros((H,W),np.uint8)
    for pol in (s0,A,R1,R2,Uu,s1):
        c=cv2.perspectiveTransform(np.float32(pol)[None],M)[0];cv2.fillPoly(im,[np.round(c*16).astype(np.int32)],255,cv2.LINE_AA,4)
    return im
bolt=cv2.imread('bolt.png',cv2.IMREAD_UNCHANGED);a=bolt[...,3];ys,xs=np.where(a>200);bolt=bolt[ys.min():ys.max()+1,xs.min():xs.max()+1]
bh,bw=bolt.shape[:2]
def rayo(cx,cy=452,h=138):
    w=h*bw/bh;M=quad([[0,0],[bw,0],[bw,bh],[0,bh]],[[cx-w/2,cy-h/2],[cx+w/2,cy-h/2],[cx+w/2,cy+h/2],[cx-w/2,cy+h/2]])
    pre=cv2.GaussianBlur(bolt,(0,0),2.0);return cv2.warpPerspective(pre,M,(W,H),flags=cv2.INTER_AREA)
def muestrea(im,mask,espejo):
    X=(pz(px) if espejo else px)*K;Y=py*K
    v=cv2.remap(im,X.astype(np.float32),Y.astype(np.float32),cv2.INTER_LINEAR);return v*(mask[...,None] if v.ndim==3 else mask)
emi=np.zeros((S,S,3),np.float32);ocupa=np.zeros((S,S),np.float32)
desg=cv2.resize(cv2.GaussianBlur(rng.normal(0,1,(512,512)).astype(np.float32),(0,0),2.5),(S,S));desg/=desg.std()
fino=cv2.GaussianBlur(rng.normal(0,1,(S,S)).astype(np.float32),(0,0),0.9);fino/=fino.std()
gast=np.clip(0.97-0.10*np.clip(desg-0.9,0,2)-0.30*(desg*0.6+fino*0.8>2.1),0.4,1)     # pintura con desgaste leve
for mask,esp,cx in ((est,False,968),(bab,True,pz(968))):
    L=cv2.GaussianBlur(letras(esp),(0,0),1.1);v=muestrea(L,mask,esp).astype(np.float32)/255*gast
    c=np.float32([196,214,222])*(0.97+0.03*desg[...,None])
    alb=alb*(1-v[...,None])+c*v[...,None];mr[...,0]=mr[...,0]*(1-v)+25*v;mr[...,1]=mr[...,1]*(1-v)+190*v
    emi+=c*v[...,None]*0.42
    B=muestrea(rayo(cx),mask,esp).astype(np.float32);w=B[...,3]/255*gast
    alb=alb*(1-w[...,None])+B[...,:3]*w[...,None];mr[...,1]=mr[...,1]*(1-w)+95*w
    emi+=B[...,:3]*w[...,None]*0.4;ocupa=np.maximum(ocupa,np.maximum(v,w))
# ── 3 · la banda marfil de proa, también a babor ──
lat=cv2.imread('ortho1.jpg');zb=bab&(px>1446)&(px<1576)&(py>378)&(py<600)
src=cv2.remap(lat,px.astype(np.float32),py.astype(np.float32),cv2.INTER_LINEAR).astype(np.float32)
clar=np.clip((src.mean(-1)-95)/40,0,1)*zb;clar=cv2.GaussianBlur(clar.astype(np.float32),(0,0),0.8)[...,None]
alb=alb*(1-clar)+(src*0.75+alb*0.25)*clar
# ── 4 · ventanas: cubiertas habitadas, a tramos (en unidades de la nave; 1 u ≈ 1.150 m) ──
def h(a,b,s=0.0): return np.modf(np.abs(np.sin(a*127.1+b*311.7+s*74.7)*43758.5453))[0]
CX,CY=0.0068,0.0085
x,y,z=pos[...,0],pos[...,1],pos[...,2]
fr=cov&(np.abs(nor[...,2])>0.7);cu=x/CX+400;cv_=y/CY+400;ix,iy=np.floor(cu),np.floor(cv_);fx,fy=cu-ix-0.5,cv_-iy-0.5
sg=(z>0)*7.0
tram=np.floor((ix+np.floor(h(iy,sg,1)*17))/11)
viva=(h(tram,iy,2+sg)>0.70)&(h(np.floor(iy/2),sg,5)>0.30);enc=h(ix,iy,3+sg)>0.22
forma=np.clip((0.30-np.abs(fx))/0.16+0.5,0,1)*np.clip((0.2-np.abs(fy))/0.14+0.5,0,1)
popa=x<-0.62;libre=(cv2.dilate(ocupa,np.ones((9,9)))<0.05)&~(zb|(est&(px>1446)&(px<1576)))
marco=(px>1040)&(px<1450)&(py>405)&(py<545)&side
v=forma*viva*enc*fr*libre*~popa*~marco*(np.abs(y)<0.26)
frio=(h(tram,iy,9)>0.8)[...,None]
emi+=np.where(frio,np.float32([255,226,190]),np.float32([120,190,255]))*(v*(0.55+0.45*h(ix,iy,4)))[...,None]
# ── 5 · toberas ──
at=nor[...,0]<-0.6;az=np.abs(z)
def dcaja(y0,y1,z0,z1,x0,x1):
    r=(y1-y0)*0.42;dy=np.maximum(np.abs(y-(y0+y1)/2)-(y1-y0)/2+r,0);dz=np.maximum(az-(z1-r),0);d=np.hypot(dy,dz)-r
    d=np.maximum(d,z0-az);return np.clip(-d/0.012,0,1)*(at&(x>x0)&(x<x1))
tob=np.maximum.reduce([dcaja(0.051,0.112,0.014,0.092,-1,-0.8),dcaja(-0.148,-0.101,0.014,0.068,-1,-0.8),dcaja(-0.084,-0.004,0.085,0.165,-0.66,-0.63)])
print('tobera texeles',(tob>0).sum())
emi+=np.float32([255,190,95])*(tob**0.6)[...,None]*0.95+np.float32([255,255,255])*(tob**3)[...,None]*0.5
# sangrado fuera de las islas: el mipmap no arrastra negro
def sangra(im):
    im=im.clip(0,255).astype(np.uint8);k=~cov;_,lab=cv2.distanceTransformWithLabels(k.astype(np.uint8),cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL)
    ys,xs=np.where(cov);lut=np.zeros((lab.max()+1,2),int);lut[lab[ys,xs]]=np.stack([ys,xs],1);q=lut[lab];return im[q[...,0],q[...,1]]
for n,im in (('albedo',alb),('mr',mr),('normal',nm),('emis',emi)): cv2.imwrite(f'glb/n_{n}.png',sangra(im))
