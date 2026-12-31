"""Piezas de la interfaz: se dibujan con formas simples y pasan por el mismo acabado de tinta que los personajes (paint.py)."""
import cairocffi as cairo, numpy as np, cv2, math, sys
from PIL import Image, ImageDraw, ImageFont
OUT='src/assets/interfaz/'; FONT='scripts/arte/fuentes/pincel-seco.ttf'
psrc=open('scripts/arte/paint.py').read().split("if __name__")[0]
a_=psrc.index("  id,j,out=job"); b_=psrc.index("  a=im[...,3]")
psrc=psrc[:a_]+"  id,j,out,im=job\n  im=cv2.copyMakeBorder(im,PAD,PAD,PAD,PAD,cv2.BORDER_CONSTANT,value=(0,0,0,0))\n"+psrc[b_:]
PN={}
exec(psrc.replace("B=json.load(open('scripts/arte/recortes/boxes.json'))","B={}"),PN)
noise=PN['noise']; ss=PN['ss']
INK=(.05,.045,.07)
class Lienzo:
  def __init__(s,w,h,k=1):
    s.w,s.h=w,h; s.sf=cairo.ImageSurface(cairo.FORMAT_ARGB32,w,h); s.c=cairo.Context(s.sf); s.c.set_line_join(1); s.c.set_line_cap(1); s.r=np.random.default_rng(w*7+h)
  def rough(s,pts,j=3,n=9):
    """Contorno a mano: subdivide y mueve los puntos."""
    o=[]
    for i,(x,y) in enumerate(pts):
      X,Y=pts[(i+1)%len(pts)]; m=max(1,int(math.hypot(X-x,Y-y)/(n*6)))
      for q in range(m): t=q/m; o.append((x+(X-x)*t+(s.r.random()-.5)*j,y+(Y-y)*t+(s.r.random()-.5)*j))
    return o
  def poly(s,pts,fill,ink=5):
    c=s.c; c.new_path(); [c.line_to(*p) for p in pts]; c.close_path()
    (c.set_source(fill) if not isinstance(fill,tuple) else c.set_source_rgba(*fill)); c.fill_preserve()
    if ink: c.set_source_rgba(*INK); c.set_line_width(ink); c.stroke()
    else: c.new_path()
  def grad(s,y0,y1,*st):
    g=cairo.LinearGradient(0,y0,0,y1); [g.add_color_stop_rgba(p,*col) for p,col in st]; return g
  def line(s,pts,w,col): c=s.c; c.new_path(); [c.line_to(*p) for p in pts]; c.set_source_rgba(*col); c.set_line_width(w); c.stroke()
  def clear(s,pts):
    c=s.c; c.save(); c.set_operator(cairo.OPERATOR_CLEAR); c.new_path(); [c.line_to(*p) for p in pts]; c.close_path(); c.fill(); c.restore()
  def img(s):
    a=np.frombuffer(s.sf.get_data(),np.uint8).reshape(s.h,s.w,4).astype(np.float32); al=a[...,3:]; rgb=np.where(al>0,a[...,:3]*255/np.maximum(al,1),0); return np.dstack([rgb,al]).clip(0,255).astype(np.uint8)
def save(name,im,q=88): cv2.imwrite(OUT+name+'.webp',im,[cv2.IMWRITE_WEBP_QUALITY,q]); print(name,im.shape)
def finish(name,l,seed=3,crop=0):
  im=l.img() if isinstance(l,Lienzo) else l; PN['paint'](('ui',seed,OUT+name+'.webp',im))
  if crop:
    o=cv2.imread(OUT+name+'.webp',-1); save(name,o[crop:-crop,crop:-crop])
  else: print(name)
def grain(l,x0,y0,x1,y1,col,n=16,amp=3):
  for i in range(n):
    y=y0+(y1-y0)*(i+l.r.random())/n; a,b=sorted(l.r.random(2)); xa,xb=x0+(x1-x0)*a,x0+(x1-x0)*b; ph=l.r.random()*6
    l.line([(xa+(xb-xa)*t/14,y+math.sin(ph+t*.6)*amp) for t in range(15)],1.2+l.r.random()*1.6,col)
R=lambda x0,y0,x1,y1,k=0:[(x0+k,y0),(x1,y0),(x1-k,y1),(x0,y1)]

def logo():
  """El nombre del juego a pincel: hueso y oro sobre un manchón de tinta, firmado con el sello rojo."""
  W,H=1300,640; l=Lienzo(W,H); o=np.zeros((H,W,4),np.float32); yy=np.mgrid[0:H,0:W][0].astype(np.float32); K=cv2.getStructuringElement
  def comp(o,mask,col): mk=cv2.GaussianBlur(mask.astype(np.float32),(0,0),.8)[...,None]; o[...,:3]=o[...,:3]*(1-mk)+col*mk; o[...,3:]=np.maximum(o[...,3:],mk*255); return o
  def gira(z,g): return cv2.warpAffine(z,cv2.getRotationMatrix2D((W/2,H/2),g,1),(W,H))
  def brocha(n,x,y,w,h,espejo=False): a=cv2.imread(f'src/assets/pincel/{n}.webp',-1)[...,3].astype(np.float32)/255; a=a[:,::-1] if espejo else a; a=cv2.resize(a,(w,h),interpolation=cv2.INTER_AREA); m=np.zeros((H,W),np.float32); m[y:y+h,x:x+w]=a; return m
  tinta=np.maximum(brocha('brochazo-a',10,60,1280,250),np.maximum(brocha('bloque',120,235,1080,360),brocha('brochazo-c',60,150,1100,260,True))); o=comp(o,gira(tinta,4),np.float32([18,12,13]))
  def word(t,ancho,cy,ext):
    f=ImageFont.truetype(FONT,300); b=f.getbbox(t); f=ImageFont.truetype(FONT,int(300*ancho/(b[2]-b[0]))); b=f.getbbox(t); m=Image.new('L',(W,H)); ImageDraw.Draw(m).text(((W-b[2]+b[0])/2-b[0],cy-(b[1]+b[3])/2),t,font=f,fill=255); m=gira(np.array(m).astype(np.float32)/255,4); B=(m>.4).astype(np.uint8)
    side=np.zeros_like(B)
    for d in range(ext): side=np.maximum(side,np.roll(np.roll(B,d,0),int(d*.55),1))
    return m,side,np.maximum(cv2.dilate(side,K(2,(15,15))),cv2.dilate(B,K(2,(21,21)))),b[3]-b[1]
  for t,ancho,cy,c0,c1,s0,ext in(('Equilibrio',1090,185,(240,250,255),(158,204,236),(30,24,170),15),('Fight',700,440,(110,226,255),(12,150,250),(26,20,150),22)):
    m,side,ink,alto=word(t,ancho,cy,ext); k=np.clip((yy-cy+alto*.4)/(alto*.8),0,1)[...,None]
    o=comp(o,ink,np.float32([18,12,13])); o=comp(o,side,np.float32(s0)); o=comp(o,m,np.float32(c0)*(1-k)+np.float32(c1)*k)
    hi=(cv2.erode((m>.5).astype(np.uint8),np.ones((7,7)))*(noise(H,W,5,int(ancho),86,18)>.70)*np.clip(1.5-2.2*k[...,0],0,1)).astype(np.float32)*.6; o=comp(o,hi,np.float32([255,255,255]))
  s_=cv2.imread('src/assets/pincel/sello-rojo.webp',-1).astype(np.float32); h=190; s_=cv2.resize(s_,(int(s_.shape[1]*h/s_.shape[0]),h),interpolation=cv2.INTER_AREA); x,y=1035,375; a=s_[...,3:]/255; o[y:y+h,x:x+s_.shape[1],:3]=o[y:y+h,x:x+s_.shape[1],:3]*(1-a)+s_[...,:3]*a; o[y:y+h,x:x+s_.shape[1],3:]=np.maximum(o[y:y+h,x:x+s_.shape[1],3:],s_[...,3:])
  cv2.imwrite(OUT+'logo.webp',o.clip(0,255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,90])

def botones():
  # tabla de madera lacada
  l=Lienzo(430,66); p=l.rough(R(8,8,424,58,10),4); l.poly(p,l.grad(8,58,(0,(.30,.36,.47,1)),(.5,(.17,.21,.30,1)),(1,(.09,.11,.17,1))),5); l.c.save(); l.c.new_path(); [l.c.line_to(*q) for q in p]; l.c.clip(); grain(l,12,12,420,56,(.07,.08,.13,.55),12,2); grain(l,12,10,420,24,(.62,.70,.82,.35),4,1); l.c.restore(); finish('boton',l,3,12)
  # cinturón rojo con costuras y el nudo a la derecha
  l=Lienzo(430,78); p=l.rough(R(6,12,392,62,8),4); l.poly(p,l.grad(12,62,(0,(.98,.36,.24,1)),(.45,(.82,.10,.10,1)),(1,(.46,.02,.06,1))),5)
  for y in(20,28,36,45,54): l.line([(16,y),(386,y+l.r.random()*2-1)],1.6,(.42,.02,.05,.75))
  l.poly(l.rough([(372,30),(424,6),(428,24),(392,42)],3),(.88,.14,.12,1),5); l.poly(l.rough([(374,40),(426,58),(414,74),(368,56)],3),(.66,.05,.08,1),5); l.poly(l.rough([(362,16),(392,14),(398,58),(364,62)],3),(.95,.22,.16,1),5); l.line([(370,20),(374,56)],2,(.45,.02,.05,1)); finish('boton-activo',l,4,12)
  # chapa dorada para la acción principal
  l=Lienzo(430,66); p=l.rough(R(8,8,424,58,10),4); l.poly(p,l.grad(8,58,(0,(1,.93,.62,1)),(.4,(1,.72,.20,1)),(1,(.80,.40,.06,1))),5); l.line([(26,16),(412,15)],3,(1,1,.88,.9)); finish('boton-oro',l,6,12)

def paneles():
  W=360; l=Lienzo(W,W); l.poly(l.rough([(10,10),(350,10),(350,350),(10,350)],4),(.26,.17,.12,1),6); grain(l,12,12,348,30,(.12,.07,.05,.7),5); grain(l,12,330,348,348,(.12,.07,.05,.7),5)
  for x in(16,24,336,344): l.line([(x,16+l.r.random()*8),(x,344)],2,(.12,.07,.05,.7))
  l.poly(l.rough([(32,32),(328,32),(328,328),(32,328)],3),l.grad(32,328,(0,(.13,.15,.21,1)),(1,(.085,.095,.14,1))),5)
  for x,y in((26,26),(334,26),(26,334),(334,334)): l.c.arc(x,y,13,0,7); l.c.set_source_rgba(.95,.68,.22,1); l.c.fill_preserve(); l.c.set_source_rgba(*INK); l.c.set_line_width(5); l.c.stroke(); l.c.arc(x-4,y-4,3.4,0,7); l.c.set_source_rgba(1,.97,.8,1); l.c.fill()
  finish('panel',l,7,12)
  # papel de arroz
  l=Lienzo(W,W); p=l.rough([(12,12),(348,10),(350,348),(10,350)],9,4); l.poly(p,l.grad(0,360,(0,(.98,.94,.83,1)),(1,(.90,.80,.62,1))),6); grain(l,20,20,340,340,(.70,.56,.38,.32),34,2); finish('papel',l,8,12)
  # marco del retrato
  l=Lienzo(200,200); l.poly(l.rough([(8,8),(192,8),(192,192),(8,192)],4),l.grad(8,192,(0,(1,.86,.48,1)),(.5,(.90,.55,.14,1)),(1,(.55,.27,.06,1))),6); l.poly(l.rough([(25,25),(175,25),(175,175),(25,175)],3),(.1,.1,.1,1),6); l.clear([(28,28),(172,28),(172,172),(28,172)]); finish('marco-retrato',l,9,12)

def barras():
  # vara de bambú doble con amarres: hueco transparente para la vida
  W,H=700,92; l=Lienzo(W,H)
  for y0,y1 in((8,26),(66,84)):
    l.poly(l.rough([(8,y0),(692,y0),(692,y1),(8,y1)],2),l.grad(y0,y1,(0,(.93,.80,.45,1)),(.5,(.76,.55,.24,1)),(1,(.40,.24,.10,1))),4)
    for x in range(80,680,112): l.line([(x,y0),(x+1,y1)],3.4,INK+(1,)); l.line([(x+5,y0+2),(x+6,y1-2)],1.6,(1,.94,.68,1))
  for x0,x1 in((8,34),(666,692)):
    l.poly(l.rough([(x0,4),(x1,4),(x1,88),(x0,88)],3),l.grad(4,88,(0,(.92,.22,.17,1)),(1,(.48,.03,.07,1))),5)
    for y in(14,24,34,44,54,64,74): l.line([(x0+3,y+3),(x1-3,y-3)],2.4,(.36,.02,.05,1))
  l.clear([(36,28.5),(664,28.5),(664,63.5),(36,63.5)]); finish('marco-vida',l,10,12)
  # tramo de bambú para la barra de poder
  W,H=220,70; l=Lienzo(W,H); l.poly(l.rough([(10,8),(210,8),(210,62),(10,62)],2),l.grad(8,62,(0,(.78,.90,.52,1)),(.5,(.45,.62,.25,1)),(1,(.20,.31,.13,1))),5)
  for x in(8,196): l.poly(l.rough([(x,4),(x+16,4),(x+16,66),(x,66)],2),l.grad(4,66,(0,(.88,.95,.62,1)),(.5,(.55,.70,.30,1)),(1,(.24,.35,.14,1))),4)
  l.clear([(26,22),(194,22),(194,48),(26,48)]); finish('marco-poder',l,11,12)
  def fill(name,cols,seed,h=44):
    W=760; l=Lienzo(W,h+60); l.poly([(0,0),(W,0),(W,h+60),(0,h+60)],l.grad(30,h+30,*cols),0); im=l.img().astype(np.float32); n=(noise(h+60,W,5,seed,-3,26)-.5)[...,None]; im[...,:3]=(im[...,:3]*(1+n*.55)).clip(0,255); hi=(noise(h+60,W,4,seed+2,-2,40)>.72)[...,None]*np.clip(1-(np.mgrid[0:h+60,0:W][0]-34)/14,0,1)[...,None]; im[...,:3]=im[...,:3]*(1-hi*.6)+255*hi*.6
    PN['paint'](('ui',seed,OUT+name+'.webp',im.astype(np.uint8))); o=cv2.imread(OUT+name+'.webp',-1); k=1.35; y=int((14+30)*k); o=o[y:y+int(h*k),int(60*k):int((W-40)*k),:3]; save(name,o,84)
  fill('vida',((0,(1,.96,.58,1)),(.45,(1,.74,.16,1)),(1,(.80,.34,.04,1))),12)
  fill('vida-baja',((0,(1,.62,.42,1)),(.45,(.90,.13,.10,1)),(1,(.42,.01,.05,1))),13)
  fill('vida-roja',((0,(.62,.10,.12,1)),(1,(.30,.02,.05,1))),14)
  fill('poder',((0,(.72,.97,1,1)),(.45,(.18,.66,.94,1)),(1,(.05,.27,.62,1))),15,26)
  fill('poder-max',((0,(1,1,.75,1)),(.4,(1,.62,.12,1)),(1,(.85,.12,.06,1))),16,26)
  # gong del reloj
  W=210; l=Lienzo(W,W); c=l.c
  for r,col in((98,(.80,.48,.12,1)),(80,(.96,.76,.30,1)),(68,(.13,.13,.18,1))): l.poly(l.rough([(105+math.cos(i/40*6.283)*r,105+math.sin(i/40*6.283)*r) for i in range(40)],2,50),col,6)
  for i in range(16): a=i/16*6.283; l.c.arc(105+math.cos(a)*89,105+math.sin(a)*89,4,0,7); l.c.set_source_rgba(.36,.18,.05,1); l.c.fill()
  finish('gong',l,17,12)
  for on in(0,1):
    l=Lienzo(74,74); c=l.c; A,B=((.98,.94,.82,1),(.12,.11,.16,1)) if on else ((.36,.37,.42,1),(.12,.13,.17,1)); r=29; m=37
    c.arc(m,m,r,0,7); c.set_source_rgba(*A); c.fill(); c.arc(m,m,r,math.pi/2,math.pi*1.5); c.set_source_rgba(*B); c.fill(); c.arc(m,m-r/2,r/2,0,7); c.set_source_rgba(*B); c.fill(); c.arc(m,m+r/2,r/2,0,7); c.set_source_rgba(*A); c.fill()
    for y,q in((m-r/2,A),(m+r/2,B)): c.arc(m,y,r/7,0,7); c.set_source_rgba(*q); c.fill()
    c.arc(m,m,r,0,7); c.set_source_rgba(*((.98,.70,.16,1) if on else INK)); c.set_line_width(6); c.stroke(); finish('ronda-si' if on else 'ronda-no',l,18+on,10)

def tinta():
  # pincelada seca de lado a lado (transiciones, resaltes)
  W,H=1500,300; yy,xx=np.mgrid[0:H,0:W].astype(np.float32); n=noise(H,W,3,5,-2,70); e=noise(H,W,26,6,0,3); u=xx/W; v=np.abs(yy/H-.5)*2
  body=ss(1.02,.80,v+(e-.5)*.34); ends=ss(0,.05,u+(noise(H,W,9,7,0,8)-.5)*.08)*ss(1,.80,u+(n-.5)*.42); dry=ss(.16,.5,n+ss(.95,.45,u)*.6+(1-v)*.18)
  al=np.clip(body*ends*dry,0,1); base=np.float32([26,19,20])*(1+(n-.5)*.9)[...,None]; save('trazo',np.dstack([base.clip(0,255),al*255]).astype(np.uint8),80)
  # mancha de tinta
  W=640; l=Lienzo(W,W); c=l.c; c.set_source_rgba(*INK); pts=[]
  for i in range(80): a=i/80*6.283; r=150+l.r.random()**3*140; pts.append((W/2+math.cos(a)*r,W/2+math.sin(a)*r))
  n=len(pts); c.move_to(*pts[0])
  for i in range(n): a,b,d,e=pts[i-1],pts[i],pts[(i+1)%n],pts[(i+2)%n]; c.curve_to(b[0]+(d[0]-a[0])/6,b[1]+(d[1]-a[1])/6,d[0]-(e[0]-b[0])/6,d[1]-(e[1]-b[1])/6,*d)
  c.fill()
  for i in range(70): a=l.r.random()*6.283; r=190+l.r.random()*120; c.arc(W/2+math.cos(a)*r,W/2+math.sin(a)*r,1+l.r.random()**3*13,0,7); c.fill()
  save('mancha',l.img(),80)
  # puerta corrediza de papel de arroz
  W,H=560,640; l=Lienzo(W,H); l.poly([(0,0),(W,0),(W,H),(0,H)],l.grad(0,H,(0,(.97,.92,.80,1)),(1,(.84,.73,.54,1))),0); grain(l,20,20,540,620,(.72,.60,.42,.4),40,2)
  wood=(.36,.21,.12,1)
  for x in(0,140,280,420): l.poly(l.rough([(x+4,0),(x+17,0),(x+17,H),(x+4,H)],2),wood,4)
  for y in(0,128,256,384,512): l.poly(l.rough([(0,y+4),(W,y+4),(W,y+16),(0,y+16)],2),wood,4)
  l.poly(l.rough([(0,560),(W,560),(W,H),(0,H)],3),(.27,.15,.09,1),6); grain(l,0,566,W,636,(.12,.06,.04,.7),10)
  for x0,x1 in((0,24),(536,560)): l.poly([(x0,0),(x1,0),(x1,H),(x0,H)],(.27,.15,.09,1),6)
  finish('puerta',l,21,20)
if __name__=='__main__':
  for f in (sys.argv[1:] or ['logo','botones','paneles','barras','tinta']): globals()[f]()
