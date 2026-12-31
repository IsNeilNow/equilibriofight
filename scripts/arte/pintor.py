"""Pintor de fondos: toma un boceto de color con luz y lo rehace a pinceladas (gouache), de brocha gorda a pincel fino, siguiendo las formas."""
import cairocffi as cairo, numpy as np, cv2, math
import sys; sys.path.insert(0,"scripts/arte")
from bg import hx, mix
W,H,G=3072,960,825
OUT='src/assets/escenarios/'
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def noise(h,w,sc,seed,asp=1):
  r=np.random.default_rng(seed); return cv2.resize(r.random((int(h/sc)+3,int(w/(sc*asp))+3)).astype(np.float32),(w,h),interpolation=2)
def fbm(h,w,sc,seed,asp=1,o=4): return sum(noise(h,w,max(2,sc/2**i),seed+i,asp)*.5**i for i in range(o))/sum(.5**i for i in range(o))
OP=dict(normal=2,atop=5,mult=14,screen=15,over=16,dodge=19)
class Boceto:
  POR_CAPAS=False      # capas.py lo enciende para guardar por separado lo que se mueve o está a otra distancia
  def __init__(s,seed=1): s.sf,s.c=s.hoja(); s.r=np.random.default_rng(seed); s.hojas={'':(s.sf,s.c)}; s.en=''
  def hoja(s): sf=cairo.ImageSurface(cairo.FORMAT_ARGB32,W,H); c=cairo.Context(sf); c.set_line_cap(1); c.set_line_join(1); return sf,c
  def capa(s,nombre=''):
    """Lo que sigue se pinta en otra hoja, con el mismo pulso; '' vuelve a la base y '*' pinta en todas (sombras y luces finales)."""
    if not Boceto.POR_CAPAS: return
    s.en=nombre
    if nombre=='*': return
    if nombre not in s.hojas: s.hojas[nombre]=s.hoja()
    s.sf,s.c=s.hojas[nombre]
  def src(s,f,a=1.0):
    if isinstance(f,str): s.c.set_source_rgba(*hx(f,a)); return
    (x0,y0,x1,y1),st=f; g=cairo.LinearGradient(x0,y0,x1,y1)
    for t,col,*al in st: g.add_color_stop_rgba(t,*hx(col,(al[0] if al else 1)*a))
    s.c.set_source(g)
  def v(s,y0,y1,*st): return ((0,y0,0,y1),[(i/(len(st)-1),c) if isinstance(c,str) else (i/(len(st)-1),*c) for i,c in enumerate(st)])
  def u(s,x0,x1,*st): return ((x0,0,x1,0),[(i/(len(st)-1),c) if isinstance(c,str) else (i/(len(st)-1),*c) for i,c in enumerate(st)])
  def op(s,o): s.c.set_operator(OP[o])
  def poly(s,pts,f,a=1.0,op='normal',soft=False):
    c=s.c; c.new_path(); n=len(pts)
    if soft:
      c.move_to(*pts[0])
      for i in range(n): p,q,r_,t=pts[i-1],pts[i],pts[(i+1)%n],pts[(i+2)%n]; c.curve_to(q[0]+(r_[0]-p[0])/6,q[1]+(r_[1]-p[1])/6,r_[0]-(t[0]-q[0])/6,r_[1]-(t[1]-q[1])/6,*r_)
    else:
      for p in pts: c.line_to(*p)
    c.close_path(); s.op(op); s.src(f,a); c.fill(); s.op('normal')
  def rect(s,x,y,w,h,f,a=1.0,op='normal'): s.poly([(x,y),(x+w,y),(x+w,y+h),(x,y+h)],f,a,op)
  def ell(s,x,y,rx,ry,f,a=1.0,op='normal',rot=0): c=s.c; c.save(); c.translate(x,y); c.rotate(rot); c.scale(rx,ry); c.new_path(); c.arc(0,0,1,0,7); c.restore(); s.op(op); s.src(f,a); c.fill(); s.op('normal')
  def line(s,pts,w,col,a=1.0,op='normal',smooth=True):
    c=s.c; c.new_path(); c.move_to(*pts[0])
    for i in range(1,len(pts)):
      if smooth: p,q,r_,t=pts[max(0,i-2)],pts[i-1],pts[i],pts[min(len(pts)-1,i+1)]; c.curve_to(q[0]+(r_[0]-p[0])/6,q[1]+(r_[1]-p[1])/6,r_[0]-(t[0]-q[0])/6,r_[1]-(t[1]-q[1])/6,*r_)
      else: c.line_to(*pts[i])
    s.op(op); s.src(col,a); c.set_line_width(w); c.stroke(); s.op('normal')
  def text(s,t,x,y,size,col,font='Noto Sans CJK KR',bold=True,rot=0,a=1.0,sx=1):
    c=s.c; c.save(); c.translate(x,y); c.rotate(rot); c.scale(sx,1); c.select_font_face(font,0,int(bold)); c.set_font_size(size); e=c.text_extents(t); c.move_to(-e[2]/2-e[0],-e[3]/2-e[1]); s.src(col,a); c.show_text(t); c.restore()
  def glow(s,x,y,r,col,a=.6,op='screen',sy=1.):
    c=s.c; c.save(); c.translate(x,y); c.scale(1,sy); g=cairo.RadialGradient(0,0,0,0,0,r); R,Gg,B,_=hx(col); [g.add_color_stop_rgba(t,R,Gg,B,a*k) for t,k in((0,1),(.18,.62),(.45,.24),(1,0))]; s.op(op); c.set_source(g); c.rectangle(-r,-r,2*r,2*r); c.fill(); c.restore(); s.op('normal')
  def fog(s,y0,y1,col,a,seed=1,sc=260):
    """Bancos de niebla horizontales con bordes rotos."""
    m=ss(.35,.75,fbm(H,W,sc,seed,4))*a; yy=np.mgrid[0:H,0:W][0]; m=m*ss(y0,y0+(y1-y0)*.45,yy)*ss(y1,y1-(y1-y0)*.35,yy); s.stamp(m,col)
  def stamp(s,m,col):
    """Vuelca una máscara numpy (0..1) de un color sobre el boceto."""
    r,g,b,_=hx(col); m=np.clip(m,0,1).astype(np.float32); q=np.dstack([m*b,m*g,m*r,m]); buf=bytearray((q*255).astype(np.uint8).tobytes()); s.c.set_source_surface(cairo.ImageSurface(cairo.FORMAT_ARGB32,W,H,buf,W*4)); s.c.paint()
  def clip(s,pts): s.c.save(); s.c.new_path(); [s.c.line_to(*p) for p in pts]; s.c.close_path(); s.c.clip()
  def unclip(s): s.c.restore()
  def arr(s):
    lee=lambda sf:np.frombuffer(sf.get_data(),np.uint8).reshape(sf.get_height(),sf.get_width(),4).astype(np.float32)/255
    return Hojas({k:lee(q[0]) for k,q in s.hojas.items()}) if len(s.hojas)>1 else lee(s.sf)
class Hojas(dict):
  """Las hojas de un escenario pintado por capas."""
def cada(f,q): return Hojas({k:f(v) for k,v in q.items()}) if isinstance(q,Hojas) else f(q)
def _en_todas(nombre,lugar):
  f=getattr(Boceto,nombre)
  def g(s,*a,**k):
    if s.en!='*': return f(s,*a,**k)
    antes=(s.sf,s.c)
    for n,q in s.hojas.items():
      s.sf,s.c=q; s.en=n; b,m=list(a),dict(k)
      if n and lugar is not None:      # en una hoja recortada la luz solo toca lo que hay pintado
        if len(b)>lugar: b[lugar]='atop'
        else: m['op']='atop'
      if n and nombre in('stamp',): continue
      f(s,*b,**m)
    s.sf,s.c=antes; s.en='*'
  setattr(Boceto,nombre,g)
for _n,_l in(('poly',3),('ell',6),('line',4),('glow',5),('stamp',None),('text',None)): _en_todas(_n,_l)
def tensor(gray,sg):
  gx=cv2.Sobel(gray,5,1,0,ksize=3); gy=cv2.Sobel(gray,5,0,1,ksize=3); G_=lambda i:cv2.GaussianBlur(i,(0,0),sg); a,b,c=G_(gx*gx),G_(gx*gy),G_(gy*gy)
  th=.5*np.arctan2(2*b,a-c)+np.pi/2; return th,np.sqrt((a-c)**2+4*b*b)
def flujo(g,sg):
  """Dirección de los trazos en cada punto."""
  th,_=tensor(g.astype(np.float32),sg); return np.cos(th).astype(np.float32),np.sin(th).astype(np.float32)
def siguiendo(m,fx,fy,n=8,paso=1.4,_=0):
  """Promedia una máscara a lo largo del trazo: la línea sale de un solo gesto."""
  yy,xx=np.mgrid[0:m.shape[0],0:m.shape[1]].astype(np.float32); o=m.astype(np.float32).copy()
  for d in(1,-1):
    for k in range(1,n+1): o+=cv2.remap(m.astype(np.float32),xx+fx*d*k*paso,yy+fy*d*k*paso,1,borderMode=1)
  return o/(2*n+1)
def gouache(q,seed=1,brushes=(30,15,8,4),jitter=.035,flat=0.0,line=.5,tint=(.16,.10,.11),keep=.30):
  """q: RGBA premultiplicada. Devuelve RGBA normal, pintada a pinceladas."""
  al=q[...,3]; rgb=q[...,:3]/np.maximum(al[...,None],1e-3)
  if al.min()<.99:                                       # extiende el color bajo los bordes transparentes
    k=(al>.6).astype(np.float32); w0=cv2.GaussianBlur(k,(0,0),14)+1e-3; f=cv2.GaussianBlur(rgb*k[...,None],(0,0),14)/w0[...,None]; rgb=np.where(k[...,None]>0,rgb,np.clip(f,0,1))
  r=np.random.default_rng(seed); near=cv2.dilate((al>.05).astype(np.uint8),np.ones((41,41)))>0
  base=cv2.GaussianBlur(rgb,(0,0),16); buf=bytearray(np.dstack([base*255,np.full((H,W),255.)]).astype(np.uint8).tobytes()); sf=cairo.ImageSurface(cairo.FORMAT_ARGB32,W,H,buf,W*4); c=cairo.Context(sf); c.set_line_cap(1); c.set_line_join(1)
  for li,R in enumerate(brushes):
    ref=cv2.GaussianBlur(rgb,(0,0),max(.8,R*.32)); th,st=tensor(cv2.cvtColor(cv2.GaussianBlur(rgb,(0,0),max(1,R*.3)).astype(np.float32),cv2.COLOR_BGR2GRAY),R*.8)
    st=ss(.0004,.004,st); wander=flat+(fbm(H,W,240,seed+li*9)-.5)*1.5; ca=np.cos(2*th)*st+np.cos(2*wander)*(1-st); sa=np.sin(2*th)*st+np.sin(2*wander)*(1-st); th=.5*np.arctan2(sa,ca)
    sf.flush(); cur=np.frombuffer(sf.get_data(),np.uint8).reshape(H,W,4)[...,:3].astype(np.float32)/255; err=cv2.GaussianBlur(np.abs(cur-ref).sum(2),(0,0),max(1,R*.4))
    step=max(3,int(R*.95)); ys,xs=np.mgrid[0:H:step,0:W:step]; ys=np.clip(ys+r.integers(-step//2,step//2+1,ys.shape),0,H-1).ravel(); xs=np.clip(xs+r.integers(-step//2,step//2+1,xs.shape),0,W-1).ravel()
    ok=near[ys,xs]&((err[ys,xs]>(.0 if li==0 else .055 if li<3 else .085))|(r.random(len(xs))<(.25 if li==1 else .05))); ys,xs=ys[ok],xs[ok]; o=r.permutation(len(xs)); ys,xs=ys[o],xs[o]
    col=ref[ys,xs]*(1+(r.random((len(xs),1))-.5)*jitter*2.4)+(r.random((len(xs),3))-.5)*jitter; col=np.clip(col,0,1); ln=R*(1.1+r.random(len(xs))*2.4); T=th[ys,xs]; lw=R*(.75+r.random(len(xs))*.7); alp=.72+r.random(len(xs))*.28
    for i in range(len(xs)):
      x,y,a,l=float(xs[i]),float(ys[i]),float(T[i]),float(ln[i]); dx,dy=math.cos(a)*l,math.sin(a)*l; x0,y0,x1,y1=x-dx,y-dy,x+dx,y+dy
      # la pincelada se detiene si cruza un borde de color
      for sgn in(0,1):
        ex,ey=(x0,y0) if sgn==0 else (x1,y1); ix,iy=min(W-1,max(0,int(ex))),min(H-1,max(0,int(ey)))
        if abs(float(ref[iy,ix].sum()-ref[ys[i],xs[i]].sum()))>.22:
          if sgn==0: x0,y0=x-dx*.25,y-dy*.25
          else: x1,y1=x+dx*.25,y+dy*.25
      b=(r.random()-.5)*R*.7 if False else 0; c.move_to(x0,y0); c.curve_to(x0+(x1-x0)*.33-dy*.12,y0+(y1-y0)*.33+dx*.12,x0+(x1-x0)*.66-dy*.12,y0+(y1-y0)*.66+dx*.12,x1,y1); c.set_source_rgba(float(col[i,2]),float(col[i,1]),float(col[i,0]),float(alp[i])); c.set_line_width(float(lw[i])); c.stroke()
  sf.flush(); p=np.frombuffer(sf.get_data(),np.uint8).reshape(H,W,4)[...,:3].astype(np.float32)/255; p=p*(1-keep)+rgb*keep
  # cerdas del pincel y grano de papel
  tx,ty=np.cos(th).astype(np.float32),np.sin(th).astype(np.float32); n=noise(H,W,1.6,seed+50); yy,xx=np.mgrid[0:H,0:W].astype(np.float32); ac=n.copy()
  for d in(1,-1):
    for k in range(1,9): ac+=cv2.remap(n,xx+tx*d*k*1.6,yy+ty*d*k*1.6,1,borderMode=1)
  ac/=17; p=p*(1+(ac-.5)[...,None]*.34)*(.985+.03*noise(H,W,1.2,seed+51))[...,None]
  if line:
    g=cv2.GaussianBlur(cv2.cvtColor(rgb.astype(np.float32),cv2.COLOR_BGR2GRAY),(0,0),1.1); fx,fy=flujo(g,4.); e=siguiendo(cv2.GaussianBlur(g,(0,0),1.5)-cv2.GaussianBlur(g,(0,0),2.7),fx,fy,8,1.4,6); ln=ss(-.013,-.028,e)*ss(.25,.5,fbm(H,W,70,seed+60)+.12); p=p*(1-ln[...,None]*line)+np.float32(tint)*ln[...,None]*line
  # borde de la capa: recorte de pincel, no de tijera
  if al.min()<.99:
    a2=cv2.remap(al,xx+(noise(H,W,14,seed+70)-.5)*3,yy+(noise(H,W,14,seed+71)-.5)*3,1,borderMode=1); al=np.minimum(a2,1)
  return np.dstack([np.clip(p,0,1),al])
def grade(o,shadow=(.0,.0,.0),gain=(1,1,1),con=1.0,sat=1.0):
  p=o[...,:3]; g=(p@np.float32([.114,.587,.299]))[...,None]; p=g+(p-g)*sat; p=.5+(p-.5)*con; p=p*np.float32(gain)+np.float32(shadow)*(1-g); return np.dstack([np.clip(p,0,1),o[...,3]])
def save(name,o,q=84,opaque=False):
  o=(np.clip(o,0,1)*255).astype(np.uint8); cv2.imwrite(OUT+name+'.webp',o[...,:3] if opaque else o,[cv2.IMWRITE_WEBP_QUALITY,q]); print(name)
