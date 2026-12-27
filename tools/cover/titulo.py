import cv2, numpy as np
im=cv2.imread('/home/claude/sarus2026/cover-title.webp')
x0,x1,y0,y1=340,1250,108,366
c=im[y0:y1,x0:x1]; c=cv2.resize(c,None,fx=2,fy=2,interpolation=cv2.INTER_LANCZOS4); b=cv2.GaussianBlur(c,(0,0),1.6); c=cv2.addWeighted(c,1.55,b,-.55,0)
f=c.astype(np.float32); m=f.max(2); H,W=m.shape
yy,xx=np.mgrid[0:H,0:W]; X=xx/2+x0; Y=yy/2+y0
# Tierra: por debajo del limbo, y su resplandor azul, fuera (los rayos son dorados)
azul=(f[:,:,0]>f[:,:,2]*1.05); limbo=550-(X-395)*(550-300)/(1235-395)
f_l=np.clip((limbo-26-Y)/18,0,1); m=np.where(azul&(X>1120),m*f_l,m); m=np.where((X>1120)&(Y>limbo+2),0,m)
# anillo a la izquierda
m=np.where((X<395)&(Y>300)&azul,0,m); m=np.where(X<362,m*np.clip((X-345)/15,0,1),m)
a=np.clip((m-20)*2.3,0,255); 
# estrellas sueltas del fondo: componentes pequeñas fuera
n,l,s,_=cv2.connectedComponentsWithStats((a>14).astype(np.uint8),connectivity=8)
for i in range(1,n):
    if s[i,4]<90: a[l==i]=0
e=np.clip(np.minimum(np.minimum(yy,H-1-yy),np.minimum(xx,W-1-xx))/14,0,1); a=a*e
col=np.clip(f*255/np.maximum(a,1)[:,:,None]*np.where(a<255,1,1)[:,:,None],0,255); col=np.where((a>=254)[:,:,None],np.clip(f,0,255),col)
o=np.dstack([col,a]).astype(np.uint8); cv2.imwrite('/home/claude/cab/titulo.png',o)
from PIL import Image
i=Image.open('/home/claude/cab/titulo.png'); i.save('/home/claude/sarus2026/cover-sarus.webp',quality=90,method=6); print(i.size)
bg=np.full((H,W,3),(70,40,25),np.float32); k=o[:,:,3:]/255.; cv2.imwrite('/home/claude/cab/t.jpg',bg*(1-k)+o[:,:,:3]*k)
# limpieza: restos del anillo (izquierda) y de la Tierra (derecha); el rayo izquierdo es el derecho en espejo
o=cv2.imread('/home/claude/cab/titulo.png',cv2.IMREAD_UNCHANGED); o[425:,:530]=0; o[405:,1290:1555]=0; o[:, :252]=0; o[474:]=0; o[428:,:530]=0; o[428:,1285:]=0
d=o[:,1558:1770].copy()[:,::-1]; o[:,1810-1770:1810-1558]=d; o[:,1772:]=0
Image.fromarray(cv2.cvtColor(o,cv2.COLOR_BGRA2RGBA)).save('/home/claude/sarus2026/cover-sarus.webp',quality=90,method=6)
k=o[:,:,3:]/255.; cv2.imwrite('/home/claude/cab/t.jpg',(bg*(1-k)+o[:,:,:3]*k).astype(np.uint8))
# últimos restos tenues junto a los extremos de la línea inferior y tras la última S
a=o[:,:,3]; z=np.zeros_like(a,bool); z[380:474,252:330]=1; z[380:474,1230:1558]=1; a[z&(a<110)]=0; a[428:,1277:1558]=0
Image.fromarray(cv2.cvtColor(o,cv2.COLOR_BGRA2RGBA)).save('/home/claude/sarus2026/cover-sarus.webp',quality=92,method=6)
bg=np.full((H,W,3),(120,90,70),np.float32); k=o[:,:,3:]/255.; cv2.imwrite('/home/claude/cab/t.jpg',(bg*(1-k)+o[:,:,:3]*k).astype(np.uint8))
# y los dos bordes verticales azules en la costura de los rayos
f=o.astype(int); azul=(f[:,:,0]>f[:,:,2]+8); z=np.zeros(o.shape[:2],bool); z[330:474,225:262]=1; z[330:474,1548:1590]=1; print('restos', int((z&azul&(o[:,:,3]>0)).sum())); o[z&azul]=0
Image.fromarray(cv2.cvtColor(o,cv2.COLOR_BGRA2RGBA)).save('/home/claude/sarus2026/cover-sarus.webp',quality=92,method=6)
w=np.full((H,W,3),225,np.float32); k=o[:,:,3:]/255.; cv2.imwrite('/home/claude/cab/t.jpg',(w*(1-k)+o[:,:,:3]*k).astype(np.uint8))
