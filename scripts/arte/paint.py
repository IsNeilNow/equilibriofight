import cv2, numpy as np, json, sys, os
from multiprocessing import Pool
A='src/assets/'; B=json.load(open('scripts/arte/recortes/boxes.json'))
N=['guardia','puno','patada','especial','herido','caido','patada-baja','patada-giro','victoria','aereo','paso-a','paso-b','rodilla-a','rodilla-b','bloqueo','agachado']
S=1.6; PAD=14
def noise(h,w,sc,seed,ang=None,asp=1):
  r=np.random.default_rng(seed); n=r.random((int(h/sc)+4,int(w/(sc*asp))+4)).astype(np.float32)
  n=cv2.resize(n,(int(w*1.5)+8,int(h*1.5)+8),interpolation=cv2.INTER_CUBIC)
  if ang is not None:
    H,W=n.shape; n=cv2.warpAffine(n,cv2.getRotationMatrix2D((W/2,H/2),ang,1),(W,H),borderMode=cv2.BORDER_REFLECT)
  y=(n.shape[0]-h)//2; x=(n.shape[1]-w)//2; return n[y:y+h,x:x+w]
def kuwahara(im,r):
  k=r+1; f=im.astype(np.float32); g=f.mean(2)
  m=cv2.boxFilter(f,-1,(k,k)); v=cv2.boxFilter(g*g,-1,(k,k))-cv2.boxFilter(g,-1,(k,k))**2
  best=None
  for dy in(-1,1):
    for dx in(-1,1):
      M=np.float32([[1,0,dx*r/2],[0,1,dy*r/2]]); hw=(im.shape[1],im.shape[0])
      mm=cv2.warpAffine(m,M,hw,borderMode=1); vv=cv2.warpAffine(v,M,hw,borderMode=1)
      if best is None: best,bv=mm,vv
      else:
        t=vv<bv; best=np.where(t[...,None],mm,best); bv=np.where(t,vv,bv)
  return best
def wob(img,amp,sc,seed):
  h,w=img.shape[:2]; yy,xx=np.mgrid[0:h,0:w].astype(np.float32)
  return cv2.remap(img,xx+(noise(h,w,sc,seed)-.5)*amp,yy+(noise(h,w,sc,seed+1)-.5)*amp,cv2.INTER_LINEAR)
ss=lambda a,b,x:np.clip((x-a)/(b-a),0,1)**2*(3-2*np.clip((x-a)/(b-a),0,1))
def paint(job):
  id,j,out=job; im=cv2.imread(f'scripts/arte/recortes/{id}-{j}.png',-1)
  if id=='pulpo' and j==7: im=im[:,::-1].copy()
  im=cv2.copyMakeBorder(im,PAD,PAD,PAD,PAD,cv2.BORDER_CONSTANT,value=(0,0,0,0))
  a=im[...,3].astype(np.float32)/255
  # relleno fuera de la silueta para no ensuciar bordes
  rgb=im[...,:3].astype(np.float32); w0=cv2.GaussianBlur(a,(0,0),6)+1e-3
  fill=cv2.GaussianBlur(rgb*a[...,None],(0,0),6)/w0[...,None]; rgb=rgb*a[...,None]+fill*(1-a[...,None])
  H,W=int(im.shape[0]*S),int(im.shape[1]*S)
  rgb=cv2.resize(np.clip(rgb,0,255),(W,H),interpolation=cv2.INTER_CUBIC); a=np.clip(cv2.resize(a,(W,H),interpolation=cv2.INTER_CUBIC),0,1); a=ss(.35,.65,a)
  seed=j*17+len(id)*101
  raw=np.clip(rgb,0,255).astype(np.uint8)
  lb=cv2.cvtColor(raw,cv2.COLOR_BGR2LAB); l0=lb[...,0].astype(np.float32)/255
  cl=cv2.createCLAHE(2.0,(6,6)).apply(lb[...,0]).astype(np.float32)/255
  l1=np.where(l0<.55,(l0*.45+cl*.55),l0); l1=np.clip(l1,0,1)**.80; lb[...,0]=(np.clip(l1,0,1)*255).astype(np.uint8)
  raw=cv2.cvtColor(lb,cv2.COLOR_LAB2BGR); rgb=raw.astype(np.float32)
  p=kuwahara(rgb,7); p=wob(p,5,9,seed); p=p*.5+rgb*.5
  L=(p@np.float32([.114,.587,.299]))/255
  # volumen: luz desde arriba-izquierda deducida de la silueta
  dist=cv2.distanceTransform((a>.5).astype(np.uint8),cv2.DIST_L2,5); hgt=cv2.GaussianBlur(np.sqrt(np.minimum(dist,60)),(0,0),7)
  gx=cv2.Sobel(hgt,cv2.CV_32F,1,0,ksize=5)/20; gy=cv2.Sobel(hgt,cv2.CV_32F,0,1,ksize=5)/20
  lit=np.clip(.5+gx*.55+gy*.95+(noise(H,W,14,seed+5)-.5)*.25,0,1)  # sube hacia dentro: arriba iluminado
  tone=np.clip(L*.62+lit*.42,0,1)
  c=p/255
  g=(c@np.float32([.114,.587,.299]))[...,None]; c=np.clip(g+(c-g)*1.16,0,1)
  shade=c*np.float32([.76,.68,.66])+np.float32([.045,.02,.015]); warm=np.clip(c*np.float32([1.03,1.08,1.10])+.02,0,1)
  sh=ss(.60,.40,tone+(noise(H,W,5,seed+9,35,5)-.5)*.16)[...,None]; hi=ss(.66,.80,tone+(noise(H,W,5,seed+11,35,5)-.5)*.14)[...,None]
  c=c*(1-sh)+shade*sh; c=c*(1-hi*.8)+warm*hi*.8
  c*= (.95+.10*noise(H,W,2.2,seed+3,-38,9))[...,None]
  # rayado
  yy,xx=np.mgrid[0:H,0:W].astype(np.float32); wv=noise(H,W,40,seed+20)*16
  def strokes(ax,ay,f,th,s): 
    return ss(th,th+.18,np.abs(np.sin((xx*ax+yy*ay+wv)*f)))*ss(.40,.52,noise(H,W,7,s,np.degrees(np.arctan2(ax,ay))*1.0,5))
  hA=strokes(.62,1,.34,.72,seed+30)*ss(.50,.34,tone)*.75; hB=strokes(1,-.5,.38,.74,seed+31)*ss(.36,.22,tone)*.8
  ink=np.float32([.075,.05,.045])
  k=(np.clip(hA*.35+hB*.9,0,1)*ss(.06,.3,L))[...,None]; c=c*(1-k*.55)+ink*k*.55
  # trama de puntos de manga: el punto crece con la sombra
  P=8.2; u=(xx*.707+yy*.707)/P; v=(xx*.707-yy*.707)/P; rr=np.hypot(u-np.round(u),v-np.round(v))
  size=np.clip((.60-tone)*1.5,0,.46)*ss(.10,.30,L); dot=ss(.07,-.07,rr-size)*(size>.05); dot=dot[...,None]
  c=c*(1-dot*.42)+c*np.float32([.42,.34,.34])*dot*.42
  # luces de estadio
  edge=lambda s:ss(16,4,dist)*1.0*(noise(H,W,6,s)>.28)
  nx=gx/(np.hypot(gx,gy)+1e-4); ny=gy/(np.hypot(gx,gy)+1e-4)
  rO=(edge(seed+40)*ss(.45,.8,-nx))[...,None]; rM=(edge(seed+41)*ss(.45,.8,nx)*ss(-.9,-.1,ny*-1+.2))[...,None]
  c=c*(1-rO*.40)+np.float32([.90,.97,1.])*rO*.40; c=c*(1-rM*.22)+np.float32([1.,.86,.70])*rM*.22
  # tinta: contornos internos por detalle + silueta, en tres pasadas movidas
  gr=cv2.GaussianBlur(cv2.cvtColor(raw,cv2.COLOR_BGR2GRAY).astype(np.float32)/255,(0,0),1.5)
  dog=cv2.GaussianBlur(gr,(0,0),1.2)-cv2.GaussianBlur(gr,(0,0),3.6); lines=ss(-.026,-.055,dog)
  lab=cv2.cvtColor(raw,cv2.COLOR_BGR2LAB).astype(np.float32); lab=cv2.GaussianBlur(lab,(0,0),2)
  e=sum(np.hypot(cv2.Sobel(lab[...,i],cv2.CV_32F,1,0),cv2.Sobel(lab[...,i],cv2.CV_32F,0,1)) for i in range(3)); lines=np.maximum(lines,ss(70,150,e)*.9)
  lines=cv2.dilate(lines,np.ones((2,2)))
  sil=np.clip(cv2.dilate(a,cv2.getStructuringElement(2,(11,11)))-cv2.erode(a,np.ones((3,3))),0,1)
  thin=np.clip(cv2.dilate(a,cv2.getStructuringElement(2,(5,5)))-cv2.erode(a,np.ones((2,2))),0,1)
  sil=sil*(.35+.65*(noise(H,W,9,seed+50)>.36)); sil=np.maximum(cv2.GaussianBlur(sil,(0,0),.7),thin)
  main=wob(np.maximum(lines*a*(.55+.45*ss(.12,.4,cv2.GaussianBlur(L,(0,0),6))),sil),4,8,seed+60)
  M=np.float32([[1,0,4],[0,1,-3]]); s2=cv2.warpAffine(wob(np.maximum(lines*a*.8,thin),12,22,seed+62),M,(W,H))*(noise(H,W,14,seed+63)>.56)*.5
  M=np.float32([[1,0,-5],[0,1,4]]); s3=cv2.warpAffine(wob(thin,18,26,seed+64),M,(W,H))*(noise(H,W,14,seed+65)>.64)*.45
  pen=np.clip(np.maximum(main,np.maximum(s2,s3)),0,1)[...,None]
  c=c*(1-pen)+ink*pen; al=np.maximum(a,pen[...,0]*ss(0,.5,pen[...,0]))
  c=np.clip(c*1.04+ (noise(H,W,1,seed+70)-.5)[...,None]*.02,0,1)
  o=np.dstack([c*255,al*255]).astype(np.uint8)
  o=cv2.resize(o,None,fx=1.35/S,fy=1.35/S,interpolation=cv2.INTER_AREA)
  cv2.imwrite(out,o,[cv2.IMWRITE_WEBP_QUALITY,86] if out.endswith('webp') else []); return o.shape
if __name__=='__main__':
  if len(sys.argv)>1:
    ids=list(B); js=[0,2,4,9]
    os.makedirs('scripts/arte/pt',exist_ok=True)
    with Pool(2) as P: P.map(paint,[(i,j,f'scripts/arte/pt/{i}-{j}.png') for i in ids for j in js[:4 if i in('gato','perro','pulpo') else 2]])
  else:
    with Pool(2) as P: P.map(paint,[(i,j,f'{A}{i}/poses/{N[j]}.webp') for i in B for j in range(16)])
