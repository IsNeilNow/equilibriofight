"""Onomatopeyas rotuladas a pincel: cada letra tiene su tamaño, giro y mordida de tinta. Dos dibujos por palabra para que vibren. python3 scripts/arte/onoma.py"""
import os, tempfile
import cv2, numpy as np, math, os, sys, cairocffi as cairo
from multiprocessing import Pool
from fontTools.ttLib import TTFont
from fontTools.pens.basePen import BasePen
OUT='src/assets/onoma/'; W,H,Q=640,330,2; F={'pincel':TTFont('scripts/arte/fuentes/pincel-seco.ttf')}
hx=lambda h:tuple(int(h[i:i+2],16)/255 for i in(1,3,5)); G=lambda i,s:cv2.GaussianBlur(i,(0,0),s); ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
class P(BasePen):
  def __init__(s,gs,c): super().__init__(gs); s.c=c
  def _moveTo(s,p): s.c.move_to(*p)
  def _lineTo(s,p): s.c.line_to(*p)
  def _curveToOne(s,a,b,d): s.c.curve_to(*a,*b,*d)
  def _closePath(s): s.c.close_path()
# palabra: fuente, colores (arriba, abajo), perfil de tamaños, inclinación, fondo
E_=dict(estalla=lambda u:.82+.36*abs(2*u-1),crece=lambda u:.72+.5*u,mengua=lambda u:1.22-.45*u,panza=lambda u:.80+.42*math.sin(u*math.pi),pareja=lambda u:1.)
W_=dict(
 paf=('¡PAF!','pincel','#fff3b0','#ffc217','crece',-7,'picos'),tac=('¡TAC!','pincel','#ffffff','#ffd23c','mengua',6,'rayas'),pum=('¡PUM!','pincel','#ffe27a','#ffac17','panza',-5,'picos'),
 crack=('¡CRACK!','pincel','#ffffff','#ffc91b','estalla',-8,'grieta'),bam=('¡BAM!','pincel','#ffd23c','#f0321c','crece',-9,'picos'),pom=('¡POOOM!','pincel','#ffc62a','#d3121e','panza',4,'picos'),tras=('¡TRÁS!','pincel','#fff3b0','#ffb317','mengua',-10,'rayas'),
 zas=('¡ZAS!','pincel','#e9fbff','#3fb4ff','crece',-14,'rayas'),slam=('¡SLAM!','pincel','#ffffff','#5aa8ff','mengua',-6,'picos'),fuaa=('¡FUAAA!','pincel','#ffffff','#7fe0ff','crece',-12,'rayas'),
 pumba=('¡PUMBA!','pincel','#ffe9b0','#c99d39','panza',3,'nube'),cataplum=('¡CATAPLÚM!','pincel','#ffe9b0','#b98a29','mengua',7,'nube'),toc=('TOC','pincel','#ffffff','#8fc4ff','pareja',5,'nube'),tonk=('¡TONK!','pincel','#ffffff','#6fa8ff','crece',-4,'nube'),crash=('¡CRASH!','pincel','#ffffff','#ffbb28','estalla',-7,'grieta'),
 splash=('¡SPLASH!','pincel','#ff5a4a','#8c0713','panza',-6,'sangre'),raj=('¡RAAAJ!','pincel','#ff6a5a','#a30714','crece',-12,'sangre'),chof=('¡CHOF!','pincel','#ff7a6a','#a80a18','mengua',5,'sangre'),
 contra=('¡CONTRA!','pincel','#ffffff','#27d3e8','crece',-8,'rayas'),perfecto=('¡PERFECTO!','pincel','#ffffff','#9be02c','panza',-5,'rayas'),parry=('¡DESVÍO!','pincel','#f6ffd8','#6fd42c','crece',-9,'picos'),guardia=('¡GUARDIA ROTA!','pincel','#ffe27a','#ff4a1c','estalla',-5,'grieta'),breaker=('¡ESCAPE!','pincel','#ffffff','#4a9cff','estalla',-7,'grieta'),max=('¡MAX!','pincel','#fff8d0','#ffbf00','crece',-9,'picos'),
 miau=('¡MIAUU!','pincel','#ffffff','#ffc843','crece',10,'nube'),craa=('¡CRAAA!','pincel','#d8d0ff','#6a4cff','crece',-12,'nube'),grumf=('¡GRUMF!','pincel','#ffffff','#7fc44a','panza',-4,'nube'),hiin=('¡HIIIN!','pincel','#fff0dc','#e09c28','mengua',-9,'nube'),auu=('¡AUUU!','pincel','#ffffff','#6fb0e8','mengua',9,'nube'),glub=('¡GLUB!','pincel','#e8d0ff','#7a3cc8','panza',5,'nube'),
 groar=('¡GROOAR!','pincel','#ffe0b0','#a8782a','panza',-7,'nube'),uhah=('¡UH-UH-AH!','pincel','#fff6c0','#3fae5c','crece',-8,'nube'),graa=('¡GRAAA!','pincel','#ffe69e','#f09d18','crece',-13,'nube'),croac=('¡CROAC!','pincel','#f4ffc8','#5cb82c','panza',-6,'nube'),plop=('¡PLOP!','pincel','#ffe0ec','#ff5a98','mengua',7,'nube'))
def lienzo(): sf=cairo.ImageSurface(cairo.FORMAT_ARGB32,W*Q,H*Q); c=cairo.Context(sf); c.scale(Q,Q); return sf,c
al=lambda sf:np.frombuffer(sf.get_data(),np.uint8).reshape(H*Q,W*Q,4)[...,3].astype(np.float32)/255
def letras(txt,font,perfil,rot,r):
  """Coloca las letras en arco, con salto y giro propios; devuelve una máscara por letra."""
  t=F[font]; gs=t.getGlyphSet(); cm=t.getBestCmap(); u=t['head'].unitsPerEm; n=len(txt); items=[]; x=0
  for i,ch in enumerate(txt):
    k=E_[perfil](i/max(1,n-1))*(.94+r.random()*.12)*(.78 if ch in'¡!' and n>5 else 1)
    if ch==' ': x+=.26*k; continue
    g=gs[cm[ord(ch)]]; w=g.width/u*k; items.append((g,x,w,k,i)); x+=w*.90
  s=min((W-96)/x,178); M=[]; tot=x*s; a0=math.radians(rot); arc=.10*(1 if rot<0 else -1)
  for g,px,w,k,i in items:
    sf,c=lienzo(); cx=(px+w/2)*s-tot/2; v=cx/(tot/2+1e-6); X=W/2+cx*math.cos(a0)*.98; Y=H*.56+cx*math.sin(a0)*.85+(v*v-.4)*arc*s+r.normal(0,.022)*s; c.translate(X,Y); c.rotate(a0*.8+v*arc*1.1+r.normal(0,.045)); c.scale(s*k/u,-s*k/u*(1.10+r.normal(0,.03))); c.transform(cairo.Matrix(1,0,.10,1,0,0)); c.translate(-g.width/2,-u*.36); g.draw(P(gs,c)); c.set_source_rgb(1,1,1); c.fill(); M.append((al(sf),(X,Y,s*k)))
  return M,s
def fondo(tipo,r,s):
  sf,c=lienzo(); cx,cy=W/2,H*.54; c.set_source_rgb(1,1,1)
  if tipo=='picos':
    n=17; 
    for i in range(n*2): a=i/n/2*TAU+r.random()*.08; R=(1 if i%2==0 else .60)*(.86+r.random()*.28); c.line_to(cx+math.cos(a)*W*.46*R,cy+math.sin(a)*H*.47*R)
    c.fill()
  elif tipo=='nube':
    for i in range(13): a=i/13*TAU; c.arc(cx+math.cos(a)*W*.33,cy+math.sin(a)*H*.24,H*(.15+r.random()*.07),0,7); c.fill()
    c.rectangle(cx-W*.3,cy-H*.24,W*.6,H*.48); c.fill()
  elif tipo=='rayas':
    for i in range(20): y=cy+(i/19-.5)*H*.86; l=W*(.28+r.random()*.20)*(1-abs(i/19-.5)*.7); h=H*(.012+r.random()*.030); o=(r.random()-.5)*60; c.move_to(cx-l+o,y); c.curve_to(cx-l*.3+o,y-h,cx+l*.3+o,y-h,cx+l+o,y-4); c.curve_to(cx+l*.3+o,y+h,cx-l*.3+o,y+h,cx-l+o,y); c.fill()
  elif tipo=='grieta':
    for i in range(15): a=i/15*TAU+r.random()*.2; R=W*.47*(.62+r.random()*.38); d=.05+r.random()*.05; m=R*.55; k=(r.random()-.5)*.34; c.move_to(cx+math.cos(a-d*3)*W*.12,cy+math.sin(a-d*3)*H*.12); c.line_to(cx+math.cos(a+k-d)*m,cy+math.sin(a+k-d)*m*.55); c.line_to(cx+math.cos(a)*R,cy+math.sin(a)*R*.52); c.line_to(cx+math.cos(a+k+d)*m,cy+math.sin(a+k+d)*m*.55); c.line_to(cx+math.cos(a+d*3)*W*.12,cy+math.sin(a+d*3)*H*.12); c.fill()
  else:
    for i in range(34):
      a=r.random()*TAU; R=r.random()**.5; x,y=cx+math.cos(a)*W*.40*R,cy+math.sin(a)*H*.33*R; q=H*(.03+.13*(1-R)*r.random()+.02); c.arc(x,y,q,0,7); c.fill()
      if i%2: l=H*(.08+r.random()*.16); c.rectangle(x-q*.22,y,q*.44,l); c.fill(); c.arc(x,y+l,q*.36,0,7); c.fill()
  return al(sf)
TAU=6.28318
def dibuja(clave,cuadro):
  txt,font,ca,cb,perfil,rot,tipo=W_[clave]; r=np.random.default_rng(sum(map(ord,clave))); M,s=letras(txt,font,perfil,rot,r); r=np.random.default_rng(cuadro*77+len(clave)); h,w=H*Q,W*Q; yy,xx=np.mgrid[0:h,0:w].astype(np.float32)
  def muerde(m,a,e,sd):   # borde de pincel: temblor suave distinto en cada cuadro
    q=np.random.default_rng(sd+cuadro*31); n=[cv2.resize(q.standard_normal((h//e+2,w//e+2)).astype(np.float32),(w,h),interpolation=cv2.INTER_CUBIC)*a for _ in'xy']; return cv2.remap(m,xx+n[0],yy+n[1],1)
  img=np.zeros((h,w,3),np.float32); A=np.zeros((h,w),np.float32); ink=np.float32(hx('#150d16')[::-1])
  def pon(m,col): nonlocal img,A; m3=m[...,None]; img=img*(1-m3)+(np.float32(col) if np.ndim(col)==1 else col)*m3; A=np.maximum(A,m)
  bg=muerde(fondo(tipo,r,s),5,22,5); sang=tipo=='sangre'; grow=lambda m,p:ss(.5,.56,1-np.clip(cv2.distanceTransform((m<.5).astype(np.uint8),cv2.DIST_L2,5)/p,0,1)*.5+(m>.5)*.0) if p else m
  gr=lambda m,p:np.clip(p+.5-cv2.distanceTransform((m<.5).astype(np.uint8),cv2.DIST_L2,5),0,1)
  c1,c2=[np.float32(hx(v)[::-1]) for v in(ca,cb)]
  if tipo in('picos','nube'):
    pon(gr(bg,9),ink); base=np.float32(hx('#fffaf0')[::-1]) if tipo=='nube' else c2*.62+np.float32([.02,.02,.08]); pon(bg,base); st=13*Q/2; gx,gy=(xx*.866+yy*.5)%st-st/2,(-xx*.5+yy*.866)%st-st/2; d=np.hypot((xx-w/2)/w,(yy-h*.54)/h); rad=st*.52*np.clip((d-.12)*2.4,0,1); pon(np.clip(rad+.5-np.hypot(gx,gy),0,1)*bg,ink if tipo=='nube' else c1*.9)
  elif sang: pon(gr(bg,8),ink); pon(bg,np.float32(hx('#7a0612')[::-1])); hl=np.clip(bg-np.roll(np.roll(bg,-9,0),-7,1),0,1); pon(G(hl,1.2)*.8,np.float32(hx('#e8323a')[::-1]))
  else: pon(bg,ink)
  U=np.zeros((h,w),np.float32)
  for m,_ in M: U=np.maximum(U,m)
  Um=muerde(U,2.4,9,1); sd=cv2.warpAffine(Um,np.float32([[1,0,11],[0,1,13]]),(w,h)); ext=np.max([cv2.warpAffine(Um,np.float32([[1,0,k*1.6],[0,1,k*1.9]]),(w,h)) for k in range(0,11)],0)
  pon(gr(ext,15),ink); 
  if tipo in('rayas','grieta','picos'): pon(np.clip(gr(ext,21)-gr(ext,15),0,1),np.float32(hx('#fff8ea')[::-1])); pon(np.clip(gr(ext,26)-gr(ext,21),0,1),ink)
  pon(ext,c2*.45*np.float32([1.1,.9,.9]))
  for m,(X,Y,k) in M:
    m=muerde(m,2.2,9,2); pon(gr(m,6.5),ink); t=np.clip((yy/Q-(Y-k*.40))/(k*.72),0,1); band=ss(.50,.56,t+.05*np.sin(xx/34+cuadro)); col=c1*(1-band)[...,None]+c2*band[...,None]; col=col*(1-.22*ss(.78,.82,t)[...,None]); pon(m,col)
    st=9*Q/2; gx,gy=(xx+yy)%st-st/2,(xx-yy)%st-st/2; rad=st*.46*np.clip(1-np.abs(t-.46)/.20,0,1); pon(np.clip(rad+.5-np.hypot(gx,gy),0,1)*m*(t<.52),c2)
    hi=np.clip(m-np.roll(np.roll(m,7,0),6,1),0,1); hi=G(hi,.8)*(t<.62); pon(np.clip(hi*1.2,0,1)*m,np.float32([1,1,1]))
    dry=cv2.resize(np.random.default_rng(int(X)+cuadro).random((h//3,w//46)).astype(np.float32),(w,h),interpolation=1); pon((dry>.93)*m*ss(.7,.95,t)*.8,ink)   # cerdas secas del pincel
  for i in range(12 if tipo!='nube' else 6):   # salpicaduras
    a=r.random()*TAU; R=.40+r.random()*.10; x,y,q=w*(.5+math.cos(a)*R),h*(.54+math.sin(a)*R*.95),(2+r.random()**2*9)*Q/1.4; m=np.clip(q+.5-np.hypot((xx-x)*(1+.3*r.random()),yy-y),0,1); pon(m,np.float32(hx('#8c0713')[::-1]) if sang else ink)
  P_=np.dstack([img*A[...,None],A]); P_=cv2.resize(P_,(W,H),interpolation=cv2.INTER_AREA); P_[...,:3]/=np.maximum(P_[...,3:],1/255.); return (np.clip(P_,0,1)*255).astype(np.uint8)
def job(k): o=np.hstack([dibuja(k,0),dibuja(k,1)]); cv2.imwrite(OUT+k+'.webp',o,[cv2.IMWRITE_WEBP_QUALITY,82]); return k,o[:,:W]
if __name__=='__main__':
  os.makedirs(OUT,exist_ok=True)
  with Pool(2) as p: R_=p.map(job,sys.argv[1:] or list(W_))
  T=[cv2.resize((o[...,:3]*(o[...,3:]/255.)+np.float32([150,170,120])*(1-o[...,3:]/255.)).astype(np.uint8),(320,165),interpolation=3) for _,o in R_]; T+=[T[0]*0]*((-len(T))%5); cv2.imwrite(os.path.join(tempfile.gettempdir(),'onoma.jpg'),np.vstack([np.hstack(T[i:i+5]) for i in range(0,len(T),5)]))
