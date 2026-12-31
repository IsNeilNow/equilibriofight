"""Primeros planos pasados a tinta y trama para las viñetas de la historia: negro lleno, papel y puntos en los medios tonos."""
import cv2,numpy as np,sys,os
F=np.float32
def tinta(a,paso=8.4,osc=.0):
  a=a.astype(F)/255; al=a[...,3]; L=a[...,:3]@F([.18,.42,.40]); L=np.clip(L,0,1); h,w=L.shape
  m=np.maximum(al,1e-3); G=lambda x,s:cv2.GaussianBlur(x,(0,0),s); lo=G(L*al,46)/np.maximum(G(m,46),.02)      # tono relativo a su propio material: un pelaje negro también tiene luz
  r=L/np.maximum(lo,.10); T=np.clip(.55*np.clip((r-.45)/1.15,0,1)+.45*np.clip((L-.10)/.72,0,1)+osc,0,1); T=G(T,1.1)
  # líneas: todo trazo oscuro angosto se queda negro
  fino=cv2.morphologyEx(L,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(11,11)))-L; lin=np.clip((fino-.045)/.05,0,1)
  yy,xx=np.mgrid[0:h,0:w].astype(F); c=F(np.cos(np.pi/4)); u=(xx*c+yy*c)/paso; v=(-xx*c+yy*c)/paso; d=np.hypot(u-np.floor(u)-.5,v-np.floor(v)-.5)
  k=np.clip((T-.30)/.34,0,1); rad=.74*(1-k); pun=np.clip((d-rad)/.12+.5,0,1)      # el punto crece con la sombra
  o=np.where(T<.27,0,np.where(T>.64,1,pun)).astype(F); o=np.minimum(o,1-lin); 
  borde=al-cv2.erode(al,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(7,7))); o=np.minimum(o,1-np.clip(borde*1.4,0,1))
  o=cv2.GaussianBlur(o,(0,0),.55); tin=F([18,12,13]); pap=F([214,236,248]); c3=tin+(pap-tin)*o[...,None]; return np.dstack([c3,al*255]).clip(0,255).astype(np.uint8)
if __name__=='__main__':
  ori,dst=sys.argv[1:3]
  for n in sys.argv[3:]:
    for k in('mirada','grito','dolor'):
      a=cv2.imread(f'{ori}/{n}/primeros/{k}.webp',-1); o=tinta(a); os.makedirs(f'{dst}/{n}/primeros',exist_ok=True); cv2.imwrite(f'{dst}/{n}/primeros/{k}-tinta.webp',o,[cv2.IMWRITE_WEBP_QUALITY,82]); print(n,k,o.shape,os.path.getsize(f'{dst}/{n}/primeros/{k}-tinta.webp')//1024,'KB')
