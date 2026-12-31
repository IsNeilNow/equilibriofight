"""Los once mundos: una lámina por cada realidad que escribe quien gana el torneo. python3 scripts/arte/mundos.py [id…]
Los personajes los dibuja el mismo motor del juego (luchadores/) en posturas quietas; los lugares son los escenarios de siempre con otra luz."""
import json,math,os,sys,cv2,numpy as np,cairocffi as cairo
AQUI=os.path.dirname(os.path.abspath(__file__)); RAIZ=os.path.join(AQUI,'..','..'); sys.path[:0]=[os.environ.get('MOTOR',f'{AQUI}/luchadores')]
from mundos_figuras import fig
E=f'{RAIZ}/src/assets/escenarios'; SAL=os.environ.get('SALIDA',f'{RAIZ}/src/assets/mundos'); W,H=1600,900; F=np.float32; TINTA=(.075,.055,.09)
CAPAS=json.load(open(f'{RAIZ}/src/features/rendering/fondos/capas.json'))
hx=lambda h:F([int(h[i:i+2],16) for i in(5,3,1)])/255; G=lambda a,s:cv2.GaussianBlur(a,(0,0),s); ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
yy,xx=np.mgrid[0:H,0:W].astype(F)
def ruido(w,h,e,sem,oc=4,asp=1.):
  r=np.random.default_rng(sem); o=np.zeros((h,w),F); a=1.; t=0
  for i in range(oc): k=max(1,e/2**i); o+=a*cv2.resize(r.random((int(h/k)+3,int(w/k/asp)+3)).astype(F),(w,h),interpolation=cv2.INTER_CUBIC); t+=a; a*=.55
  return o/t
def lee(f): a=cv2.imread(f,-1); return a if a.shape[2]==4 else np.dstack([a,np.full(a.shape[:2],255,np.uint8)])
def fondo(n,x0,w=1700,y0=None,capas=True,gente=True):
  """Un trozo del escenario (en sus unidades: 3072 × 960) a toda la lámina."""
  h=w*H/W; y0=960-h if y0 is None else y0; b=np.zeros((H,W,3),F)
  def pon(im,X0=0,Y0=0,X1=3072,Y1=960):
    ih,iw=im.shape[:2]; kx=(X1-X0)/iw; ky=(Y1-Y0)/ih; s=W/w; M=F([[kx*s,0,(X0-x0)*s],[0,ky*s,(Y0-y0)*s]]); im=im.astype(F); im[...,:3]*=im[...,3:]/255
    if kx*s<.8: im=G(im,.42/(kx*s))
    q=cv2.warpAffine(im,M,(W,H),flags=cv2.INTER_CUBIC); a=np.clip(q[...,3:]/255,0,1); b[:]=b*(1-a)+np.clip(q[...,:3],0,255)/255
  pon(lee(f'{E}/{n}-lejos.webp')); pon(lee(f'{E}/{n}.webp'))
  if capas:
    for k,c in CAPAS.get(n,{}).items(): pon(lee(f'{E}/{n}~{k}.webp'),*c)
  for k in(('publico-a','publico-b') if gente else ())+('util',):
    if os.path.exists(f'{E}/{n}-{k}.webp'): pon(lee(f'{E}/{n}-{k}.webp'))
  return b
def tono(b,luz,sat=1.,con=1.,sube=0.): g=(b@F([.114,.587,.299]))[...,None]; o=(g+(b-g)*sat-.5)*con+.5; return np.clip(o,0,None)*F(luz)[::-1]+sube
def lava(b,col,k): return b*(1-k)+hx(col)*k
class Pluma:
  """Tinta y color plano con pulso: para lo que no existe en ningún escenario."""
  def __init__(s,sem=1,q=2): s.q=q; s.sf=cairo.ImageSurface(cairo.FORMAT_ARGB32,W*q,H*q); s.c=cairo.Context(s.sf); s.c.scale(q,q); s.c.set_line_cap(1); s.c.set_line_join(1); s.r=np.random.default_rng(sem)
  def col(s,f,a=1.):
    if isinstance(f,str): B,Gg,R=hx(f); s.c.set_source_rgba(R,Gg,B,a); return
    (x0,y0,x1,y1),st=f; g=cairo.LinearGradient(x0,y0,x1,y1)
    for i,k in enumerate(st): B,Gg,R=hx(k); g.add_color_stop_rgba(i/(len(st)-1),R,Gg,B,a)
    s.c.set_source(g)
  def ruta(s,p,suave,cierra=True):
    c=s.c; n=len(p); c.new_path(); c.move_to(*p[0])
    for i in range(n if cierra else n-1):
      if suave:
        A=p[(i-1)%n] if cierra or i else p[0]; B=p[i]; C=p[(i+1)%n]; D=p[(i+2)%n] if cierra or i+2<n else C; c.curve_to(B[0]+(C[0]-A[0])/6,B[1]+(C[1]-A[1])/6,C[0]-(D[0]-B[0])/6,C[1]-(D[1]-B[1])/6,*C)
      else:
        A,B=p[i],p[(i+1)%n]; L=math.hypot(B[0]-A[0],B[1]-A[1]); m=max(1,int(L/46)); nx,ny=-(B[1]-A[1])/(L+1e-6),(B[0]-A[0])/(L+1e-6)
        for j in range(1,m+1): t=j/m; d=0 if j==m else s.r.normal(0,.9); c.line_to(A[0]+(B[0]-A[0])*t+nx*d,A[1]+(B[1]-A[1])*t+ny*d)
    if cierra: c.close_path()
  def forma(s,p,f,borde=5.,suave=False,a=1.):
    s.ruta(p,suave); s.col(f,a); s.c.fill_preserve() if borde else s.c.fill()
    if borde: s.col('#130e17',a); s.c.set_line_width(borde); s.c.stroke(); s.c.save(); s.c.translate(s.r.normal(0,.8),s.r.normal(0,.8)); s.ruta(p,suave); s.c.set_line_width(borde*.55); s.c.stroke(); s.c.restore()
  def caja(s,x,y,w,h,f,borde=5.,a=1.): s.forma([(x,y),(x+w,y),(x+w,y+h),(x,y+h)],f,borde,a=a)
  def elipse(s,x,y,rx,ry,f,borde=5.,a=1.,rot=0.): s.forma([(x+math.cos(t)*rx*math.cos(rot)-math.sin(t)*ry*math.sin(rot),y+math.cos(t)*rx*math.sin(rot)+math.sin(t)*ry*math.cos(rot)) for t in np.linspace(0,2*math.pi,15)[:-1]],f,borde,True,a)
  def trazo(s,p,w,f,suave=True,a=1.,borde=0.):
    if borde: s.ruta(p,suave,False); s.col('#130e17',a); s.c.set_line_width(w+borde*2); s.c.stroke()
    s.ruta(p,suave,False); s.col(f,a); s.c.set_line_width(w); s.c.stroke()
  def raya(s,p,w,f='#130e17',a=1.):
    """Trazo que nace y muere en punta."""
    p=F(p); n=24; t=np.linspace(0,1,n); k=np.linspace(0,1,len(p)); q=np.stack([np.interp(t,k,p[:,0]),np.interp(t,k,p[:,1])],1); d=np.gradient(q,axis=0); d/=np.linalg.norm(d,axis=1,keepdims=True)+1e-6; m=np.stack([-d[:,1],d[:,0]],1)*(np.sin(t*math.pi)**.6*w/2)[:,None]; s.ruta([tuple(v) for v in np.vstack([q+m,(q-m)[::-1]])],False); s.col(f,a); s.c.fill()
  def letra(s,t,x,y,tam,f,fuente='Permanent Marker',rot=0.,a=1.): c=s.c; c.save(); c.translate(x,y); c.rotate(rot); c.select_font_face(fuente); c.set_font_size(tam); e=c.text_extents(t); c.move_to(-e[2]/2-e[0],-e[3]/2-e[1]); s.col(f,a); c.show_text(t); c.restore()
  def arr(s,grano=.16,sem=3):
    a=np.frombuffer(s.sf.get_data(),np.uint8).reshape(H*s.q,W*s.q,4).astype(F)/255; a=cv2.resize(a,(W,H),interpolation=cv2.INTER_AREA); n=ruido(W,H,26,sem,4,3.)*.6+ruido(W,H,5,sem+1,2)*.4; a[...,:3]*=(1-grano/2+grano*ss(.3,.7,n))[...,None]; return a
def sobre(b,p,k=1.): a=p[...,3:]*k; b[:]=b*(1-a)+p[...,:3]*k
def figura(b,n,p,ex,x,y,alto,gira=None,izq=False,luz=(1,1,1),sat=1.,borde=None,niebla=None,sombra=.45,giro=0.,alfa=1.,tinte=None,corta=None,nieve=0.,**k):
  """Pone a alguien con los pies en (x, y). `borde`=(color, dx, dy, fuerza): luz que le pega por ese lado."""
  im,(ax,ay),_=fig(n,p,ex,alto=int(alto),vuelta=gira,**k); im=im.astype(F)/255
  if tinte: im[...,:3]=tinte(im[...,:3])
  if izq: im=im[:,::-1]; ax=im.shape[1]-ax
  m=70; im=cv2.copyMakeBorder(im,m,m,m,m,cv2.BORDER_CONSTANT); ax+=m; ay+=m; hh,ww=im.shape[:2]; al=im[...,3].copy(); rgb=np.clip(tono(im[...,:3],luz,sat),0,1.2)
  if nieve:
    r=ruido(ww,hh,22,5,3); arr=np.clip(al-cv2.warpAffine(al,F([[1,0,0],[0,1,alto*.028]]),(ww,hh)),0,1); arr=np.clip(G(arr,1.2)*ss(.30,.62,r)*1.6,0,1)*nieve; rgb=rgb*(1-arr[...,None])+hx('#eef8ff')*arr[...,None]
  if borde:
    c,dx,dy,f_=borde; d=max(1.5,alto*.0085); e=np.clip(al-G(cv2.warpAffine(al,F([[1,0,-dx*d],[0,1,-dy*d]]),(ww,hh)),d*.5),0,1)*al; e=np.clip(e*f_,0,.86)[...,None]; rgb=rgb*(1-e)+hx(c)*e*1.02; ancho=np.linspace(-1,1,ww,dtype=F)*dx; rgb*=(1+.22*np.clip(ancho,-1,1)*min(1.,f_))[...,None]
  if niebla: rgb=lava(rgb,*niebla)
  M=cv2.getRotationMatrix2D((ax,ay),giro,1.); M[0,2]+=x-ax; M[1,2]+=y-ay
  q=cv2.warpAffine(np.dstack([rgb*al[...,None],al]),F(M),(W,H),flags=cv2.INTER_CUBIC)
  if corta is not None: q*=corta[...,None]
  if sombra:
    s_=np.exp(-(((xx-x)/(alto*.26))**2+((yy-y+alto*.004)/(alto*.036))**2)*1.1)*sombra; b*=(1-s_*(1 if corta is None else corta))[...,None]
  a=np.clip(q[...,3:],0,1)*alfa; b[:]=b*(1-a)+np.clip(q[...,:3],0,None)*alfa
def halo(b,x,y,r,col,k,sy=1.): b+=hx(col)*(np.exp(-(((xx-x)/r)**2+((yy-y)/(r*sy))**2))*k)[...,None]
def cae(b,n,ang,largo,col,k,sem=1,gordo=1.2,mascara=None):
  """Lluvia o nieve que corre."""
  p=Pluma(sem,1); r=p.r
  for _ in range(n): x,y=r.random()*W*1.2-W*.1,r.random()*H; L=largo*(.5+r.random()); p.trazo([(x,y),(x+math.sin(ang)*L,y+math.cos(ang)*L)],gordo*(.5+r.random()),col,False,a=.35+.65*r.random())
  a=p.arr(0); a=a if mascara is None else a*mascara[...,None]; sobre(b,a,k)
def motas(b,n,cols,tam,sem=1,k=1.,brillo=False,zona=(0,0,W,H)):
  p=Pluma(sem,2); r=p.r
  for _ in range(n):
    x,y=zona[0]+r.random()*(zona[2]-zona[0]),zona[1]+r.random()*(zona[3]-zona[1]); t=tam*(.4+r.random()**2*1.6); c=cols[int(r.random()*len(cols))]; a=r.random()*6.3
    p.forma([(x+math.cos(a)*t,y+math.sin(a)*t),(x+math.cos(a+1.5)*t*.5,y+math.sin(a+1.5)*t*.5),(x-math.cos(a)*t,y-math.sin(a)*t),(x-math.cos(a+1.5)*t*.5,y-math.sin(a+1.5)*t*.5)],c,0 if tam<7 or brillo else 1.6,True)
  a=p.arr(0); sobre(b,a,k)
  if brillo: b+=G(a[...,:3]*a[...,3:],7)*1.3
def cierra(b,n,vi=.34,grano=.05,q=83):
  """Papel, viñeta y a su archivo."""
  d=np.hypot((xx-W/2)/(W*.62),(yy-H*.46)/(H*.66)); b=b*(1-vi*ss(.62,1.35,d))[...,None]; b=b*(1-grano/2+grano*ruido(W,H,3,77,2))[...,None]; os.makedirs(SAL,exist_ok=True); cv2.imwrite(f'{SAL}/{n}.webp',(np.clip(b,0,1)*255+.5).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,q]); print(n,os.path.getsize(f'{SAL}/{n}.webp')//1024,'KB',flush=True)
porcelana=lambda k=.62,c='#f6f1ea':(lambda im:lava(tono(im,(1,1,1),.35),c,k*.62)+(1-im.max(-1,keepdims=True))*0)
# ───────── los once ─────────
def gato():
  b=fondo('dojang',1365); b=lava(tono(b,(1.04,1.03,1.),.42,.8),'#fbf6ee',.42); halo(b,1180,250,460,'#fff6e0',.36)
  p=Pluma(4)      # el letrero que nadie va a cambiar nunca
  p.trazo([(900,-4),(900,60)],4,'#130e17'); p.trazo([(1130,-4),(1130,60)],4,'#130e17'); p.forma([(840,56),(1192,50),(1196,166),(844,172)],((0,56,0,170),('#e9c48e','#c48c50')),6); p.letra('caídas: 0',1018,110,70,'#1b1220')
  def tabla(x,y,k):
    p.trazo([(x-34*k,y),(x-30*k,y-150*k)],9*k,'#8a5a34',False,borde=3.4*k); p.trazo([(x+34*k,y),(x+30*k,y-150*k)],9*k,'#8a5a34',False,borde=3.4*k); p.forma([(x-58*k,y-262*k),(x+56*k,y-266*k),(x+58*k,y-142*k),(x-56*k,y-138*k)],((x-58*k,0,x+58*k,0),('#f3d6a2','#d8a462')),5*k); [p.raya([(x-50*k,y-(244-i*24)*k),(x,y-(248-i*24)*k),(x+50*k,y-(243-i*24)*k)],3*k,'#a8703c',.8) for i in range(5)]
  filas=[(600,330,.62,['tigre','oso','mono','panda','perro','tigre','oso']),(690,440,.86,['panda','perro','oso','mono','tigre','panda'])]
  for y,alto,k,g in filas:
    for i,_ in enumerate(g): tabla(760+i*(155 if k<.7 else 205)-(0 if k<.7 else 40),y+4,k)
    sobre(b,p.arr()); p=Pluma(5)
    for i,n in enumerate(g): figura(b,n,'firme','calma',700+i*(155 if k<.7 else 205)-(0 if k<.7 else 40),y+(14 if k<.7 else 20),alto,gira=30,tinte=porcelana(.8 if k<.7 else .62),sombra=.25)
  figura(b,'gato','mira','triste',300,880,790,gira=16,borde=('#fff4dc',1,-.6,.55),sombra=.35)
  tabla(610,900,1.6); sobre(b,p.arr()); motas(b,26,['#ffffff','#fff0d8'],5,3,.7); cierra(b,'gato',.16)
def cuervo():
  b=tono(fondo('bangkok',150,1500,gente=False),(.40,.50,.86),.7,1.05); b*=(.55+.45*ss(0,900,yy))[...,None]; p=Pluma(7)
  # pared mojada con la ventana encendida
  p.forma([(430,-20),(W+20,-20),(W+20,H+20),(430,H+20)],((430,0,W,0),('#22233f','#3a2c46','#241d33')),0); [p.raya([(440+i*97+p.r.random()*30,60+p.r.random()*760),(520+i*97,64+p.r.random()*760)],3,'#120f20',.6) for i in range(12)]
  X0,Y0,X1,Y1=520,64,1562,742; p.caja(X0-26,Y0-26,X1-X0+52,Y1-Y0+52,((0,Y0,0,Y1),('#7a4a30','#4a2a24')),7); p.caja(X0,Y0,X1-X0,Y1-Y0,((0,Y0,0,Y1),('#8a4a20','#e88a30','#c8662a')),5); sobre(b,p.arr()); d=((xx>X0+2)&(xx<X1-2)&(yy>Y0+2)&(yy<Y1-2)).astype(F)
  luz=np.exp(-(((xx-1040)/430)**2+((yy-250)/330)**2))*d; b+=hx('#ffd070')*(luz*.62)[...,None]
  p=Pluma(8); [p.caja(560+i*150,150,112,8,'#5a3020',3) or [p.caja(572+i*150+j*32,112-(j%2)*8,22,38+(j%2)*8,['#c8402c','#3f8a7a','#e8b84a','#7a4a9a'][(i+j)%4],3) for j in range(3)] for i in(0,1)]
  p.trazo([(1040,64),(1040,176)],5,'#130e17'); p.forma([(980,196),(1012,166),(1068,166),(1100,196)],'#3a5a4a',5); p.elipse(1040,210,25,28,'#fff6c0',4)
  p.caja(1300,120,150,118,'#f3e2bc',5); p.letra('Kla, 14 años',1375,214,17,'#4a2a24'); p.elipse(1375,164,24,28,'#2b3a66',3); p.trazo([(1346,140),(1404,136)],7,'#c8262c'); sobre(b,p.arr()); halo(b,1040,214,170,'#ffe08a',.9)
  tn=lambda g:(lambda im:tono(im,g,1.))
  cal=dict(luz=(1.22,.98,.78),borde=('#ffd890',0,-1,.55),sombra=0,corta=d)
  figura(b,'cuervo','mesa','risa',700,650,760,gira=-10,tinte=tn((1.1,.9,.86)),**cal); figura(b,'cuervo','mesa','alegre',1420,650,760,gira=0,izq=True,tinte=tn((.9,1.02,.86)),**cal); figura(b,'cuervo','parado','risa',1235,790,640,gira=24,izq=True,tinte=tn((.98,.94,1.16)),**cal)
  figura(b,'cuervo','suelta','grito',890,790,640,gira=30,tinte=tn((.86,1.,1.1)),**cal); 
  figura(b,'cuervo','mesa','risa',1062,652,500,gira=30,tinte=tn((1.2,1.06,.84)),**cal)
  p=Pluma(9)      # la mesa con la olla
  p.forma([(596,612),(1494,612),(1562,742),(520,742)],((0,612,0,742),('#b8683a','#6a3426')),6); [p.raya([(560+i*240,700),(760+i*240,704)],4,'#4a2420') for i in range(4)]
  p.elipse(1040,622,126,30,'#2c2a3a',6); p.forma([(914,622),(1166,622),(1140,706),(940,706)],((914,0,1166,0),('#6a6a86','#34324a')),6); p.elipse(1040,620,110,22,'#f0a040',4); [p.elipse(980+i*32,618-(i%2)*5,13,8,['#fff0c8','#d84a2a','#8ac05a','#fff0c8','#d84a2a'][i],2.5) for i in range(5)]
  for x in(690,830,1260,1400): p.elipse(x,662,48,14,'#fff6e4',4.5); p.elipse(x,658,30,8,'#ffce6a',3)
  sobre(b,p.arr()*d[...,None])
  v=ss(.44,.7,ruido(W,H,130,12,4))*np.exp(-((xx-1040-30*np.sin(yy/60))/120)**2)*ss(620,560,yy)*ss(230,420,yy)*d; b+=hx('#fff4dc')*(v*.42)[...,None]
  p=Pluma(10); p.caja(X0-30,742,X1-X0+60,34,((0,742,0,776),('#9a6040','#4a2a24')),6); sobre(b,p.arr())
  # la luz se sale por la ventana y le pega a él
  b+=hx('#ff9a40')*(np.exp(-((xx-560)/360)**2)*ss(430,900,yy)*(1-d)*.20)[...,None]
  cae(b,520,.16,46,'#b8d0ff',.75,3,1.5,1-d); figura(b,'cuervo','cede','llora',250,884,790,gira=-8,luz=(.60,.68,.98),borde=('#ffb458',1,-.15,1.),sombra=.5); cae(b,150,.16,74,'#dbe8ff',.7,9,2.2,1-d*.92); cierra(b,'cuervo',.3)
def petalos(b,sem,n,k,zonas):
  p=Pluma(sem); r=p.r
  for i in range(n):
    z=zonas[i%len(zonas)]; x,y=z[0]+r.random()*(z[2]-z[0]),z[1]+r.random()*(z[3]-z[1]); s=k*(.75+.5*r.random()); a=-.35+r.random()*.7; co,si=math.cos(a),math.sin(a)
    p.forma([(x+s*(u*co-v*si),y+s*(u*si+v*co)) for u,v in((-15,0),(-4,-9),(9,-8),(16,0),(8,2),(9,7),(-3,8))],'#ffc6d6' if r.random()<.7 else '#fff0f4',2.4*k**.5,True)
  sobre(b,p.arr(.05),.96)
def panda():
  b=fondo('templo',1080); b=lava(tono(b,(1.06,1.06,1.),.55,.82),'#f4fbef',.34); halo(b,780,330,520,'#fffbe8',.3)
  # al fondo, el único que tiene frío. Y sonríe.
  d=ss(140,132,np.hypot(xx-803,yy-515)); b=b*(1-d[...,None]*.6)+tono(b,(.5,.62,.8))*d[...,None]*.6; figura(b,'perro','firme','alegre',803,640,232,gira=30,luz=(.7,.8,1.),corta=d); cae(b,1500,.1,24,'#e4f0ff',.9,4,1.3,d)
  petalos(b,12,90,.8,((0,20,1600,640),))
  for i,(n,x) in enumerate((('cuervo',150),('mono',345),('oso',1255),('caballo',1050),('tigre',1455),('rana',548))): figura(b,n,'firme','calma' if n!='mono' else 'orgullo',x,650,470,gira=30 if x<800 else 40,izq=x>800,tinte=porcelana(.55,'#f2f8ee'),sombra=.25)
  figura(b,'panda','mesa','triste',385,850,940,gira=-14,borde=('#fffbe0',1,-.6,.5)); figura(b,'pulpo','mesa','orgullo',1180,850,960,gira=6,izq=True,tinte=porcelana(.42,'#eef6ec'),sombra=.4)
  p=Pluma(3); p.forma([(560,716),(1010,716),(1064,812),(508,812)],((0,716,0,812),('#c88a52','#8a5030')),7); p.forma([(530,812),(1044,812),(1030,846),(546,846)],'#6a3a26',7); [p.raya([(560+i*110,778),(650+i*110,782)],3.4,'#6a3a26') for i in range(4)]
  for x,k in((650,1.),(900,1.)):
    p.forma([(x-46*k,686),(x+46*k,686),(x+34*k,742),(x-34*k,742)],((x-46,0,x+46,0),('#f7fff8','#9fcfc0')),6); p.elipse(x,686,46*k,13,'#6a9a3a',5)
  p.elipse(775,706,54,40,((721,0,829,0),('#4a7a6a','#24463f')),6); p.trazo([(826,700),(858,672)],15,'#3a6458',borde=4); p.trazo([(735,672),(775,640),(815,672)],9,'#8a5a34',borde=3.4); p.elipse(775,668,11,9,'#e0b04a',4); sobre(b,p.arr())
  for x in(650,900): b+=hx('#ffffff')*(np.exp(-((xx-x-14*np.sin(yy/22))/15)**2)*ss(684,640,yy)*ss(540,650,yy)*.38)[...,None]
  # los pétalos no caen: esperan su turno
  petalos(b,13,26,1.5,((0,0,250,560),(590,0,960,420),(1420,0,1600,560),(480,860,1600,890))); cierra(b,'panda',.14)
def pelea(b,gente,luz,y,alto,sem,niebla=None,alfa=1.):
  """Multitud peleando en parejas, para el fondo."""
  r=np.random.default_rng(sem)
  for i,(x,a,pa,c,pc) in enumerate(gente): d=r.normal(0,alto*.03); figura(b,a,pa,'grito',x-alto*.16,y+d,alto,luz=luz,niebla=niebla,alfa=alfa); figura(b,c,pc,'dolor',x+alto*.20,y+d,alto,izq=True,luz=luz,niebla=niebla,alfa=alfa)
def caballo():
  b=fondo('estepa',700,gente=False); g=(b@F([.114,.587,.299]))[...,None]; b=lava(g*1.05,'#c8281c',.0)*(hx('#ff6a3a')*1.02); c=np.hypot(xx-960,(yy-330)); sol=ss(246,240,c); cielo=ss(560,470,yy); b=b*(1-(sol*cielo)[...,None])+hx('#ffb03a')*(sol*cielo)[...,None]*(1-.10*ruido(W,H,90,5))[...,None]; halo(b,960,330,620,'#ff5a20',.30,.8)
  n_=ss(.46,.72,ruido(W,H,300,8,5,1.6)); b=b*(1-(n_*ss(640,300,yy)*.78)[...,None])+hx('#3a0c16')*(n_*ss(640,300,yy)*.78)[...,None]*.7
  pelea(b,[(90,'tigre','garra','mono','golpe_cara'),(300,'cuervo','circular','oso','cuerpo1'),(520,'perro','derecha','rana','golpe_cara'),(760,'panda','palma','tigre','vuelo1'),(1120,'mono','circular','perro','golpe_cara'),(1330,'rana','tsu1','cuervo','vuelo2'),(1540,'oso','lazo','panda','golpe_cara')],(.30,.10,.12),592,190,3,('#7a1a1a',.35))
  p=Pluma(6); r=p.r
  for i in range(17): x=20+i*98+r.normal(0,18); h=230+r.random()*150; q=r.normal(0,26); p.trazo([(x,640),(x+q,640-h)],6,'#2a0d14',False); p.forma([(x+q-9,640-h),(x+q,600-h),(x+q+9,640-h)],'#e8d8c8',3)
  for x,y,k,c in((210,250,1.,'#c8202a'),(470,300,.8,'#e8a02a'),(1390,220,1.1,'#c8202a'),(1180,310,.8,'#24141c')):
    p.trazo([(x,650),(x+6,y-20)],9*k,'#4a2420',False,borde=3); p.forma([(x+6,y),(x+90*k,y-16*k),(x+190*k,y+18*k),(x+150*k,y+44*k),(x+196*k,y+84*k),(x+128*k,y+92*k),(x+112*k,y+126*k),(x+60*k,y+92*k),(x+6,y+110*k)],((x,0,x+190*k,0),(c,'#5a0c16' if c!='#24141c' else '#0c080c')),5,True)
  sobre(b,p.arr())
  pelea(b,[(150,'oso','derecha','cuervo','golpe_cara'),(430,'tigre','garraarriba','panda','cuerpo1'),(1270,'cuervo','lateral','mono','golpe_cuerpo'),(1500,'perro','upper','tigre','vuelo1')],(.74,.40,.36),744,330,5)
  hu=ss(.45,.8,ruido(W,H,260,21,5,2.))*ss(560,800,yy); b=b*(1-(hu*.5)[...,None])+hx('#a83a28')*(hu*.5)[...,None]
  figura(b,'caballo','manda','harto',800,884,740,gira=6,luz=(1.12,.92,.84),borde=('#ffb04a',.5,-.9,.9),sombra=.6)
  p=Pluma(9); p.trazo([(560,900),(596,60)],15,'#8a5a34',False,borde=5); p.forma([(584,66),(598,-10),(614,66)],'#f0e4d4',5); p.forma([(596,96),(480,80),(330,120),(396,170),(318,232),(420,240),(450,296),(520,250),(590,268)],((330,0,596,0),('#7a0c1a','#e0242c')),7,True); p.raya([(570,120),(470,130),(380,150)],9,'#5a0a14',.7); p.raya([(570,200),(480,214),(400,214)],9,'#5a0a14',.7); sobre(b,p.arr())
  motas(b,150,['#ffd060','#ff8a30','#fff0b0'],5,4,1.,True); cierra(b,'caballo',.42)
def perro():
  b=np.zeros((H,W,3),F); an=np.arctan2(yy-330,xx-800); ry=ss(.1,.6,np.sin(an*17+.4)); b[:]=hx('#8a4a10')*(1-ry[...,None])+hx('#c8801c')*ry[...,None]; halo(b,800,300,560,'#ffd860',.75)
  p=Pluma(2)
  for i,(x,h) in enumerate(((90,430),(290,480),(500,520),(800,560),(1100,520),(1310,480),(1510,430))):
    w=170; y=640; p.forma([(x-w/2,y),(x-w/2,y-h+w/2),(x-w*.36,y-h+w*.16),(x,y-h),(x+w*.36,y-h+w*.16),(x+w/2,y-h+w/2),(x+w/2,y)],((x-w/2,0,x+w/2,0),('#ffe27a','#d8962a','#7a4410')),7); p.forma([(x-w*.36,y),(x-w*.36,y-h+w*.6),(x,y-h+w*.22),(x+w*.36,y-h+w*.6),(x+w*.36,y)],((0,y-h,0,y),('#a81c24','#5a0c1a')),5); p.raya([(x,y-h+w*.3),(x,y)],6); [p.elipse(x+d*14,y-h*.36,7,7,'#ffd23c',3) for d in(-1,1)]
  p.forma([(-10,640),(W+10,640),(W+10,H+10),(-10,H+10)],((0,640,0,H),('#d8982c','#7a4410')),6)
  for i in range(4): p.forma([(420-i*70,640+i*62),(1180+i*70,640+i*62),(1210+i*70,664+i*62),(390-i*70,664+i*62)],'#ffd970',5); p.caja(390-i*70,664+i*62,820+i*140,40,((0,664+i*62,0,704+i*62),('#c88a2a','#8a5418')),5)
  p.forma([(640,640),(960,640),(1130,H+10),(470,H+10)],((470,0,1130,0),('#8a1420','#d8242c','#8a1420')),5)
  # el trono
  p.forma([(590,660),(576,250),(620,120),(690,170),(740,60),(800,130),(860,60),(910,170),(980,120),(1024,250),(1010,660)],((576,0,1024,0),('#fff0a0','#e8ac34','#8a5418')),8); p.forma([(640,640),(632,270),(690,216),(800,196),(910,216),(968,270),(960,640)],((0,200,0,640),('#c8202a','#6a0e1c')),6); [p.elipse(x,y,15,17,c,4) for x,y,c in((620,140,'#3fc0b0'),(740,84,'#e8404a'),(860,84,'#e8404a'),(980,140,'#3fc0b0'))]
  [p.elipse(690+i*73,290+j*84+(i%2)*40,6,6,'#ffd23c',2.6) for i in range(4) for j in range(4)]; p.caja(560,500,120,46,((0,500,0,546),('#fff0a0','#b87820')),6); p.caja(920,500,120,46,((0,500,0,546),('#fff0a0','#b87820')),6); p.caja(640,560,320,110,((0,560,0,670),('#a81c24','#5a0c1a')),6)
  p.forma([(618,330),(700,280),(900,280),(982,330),(1060,690),(960,720),(640,720),(540,690)],((540,0,1060,0),('#7a0c1a','#d8202c','#7a0c1a')),7,True); sobre(b,p.arr())
  figura(b,'perro','trono','harto',800,706,700,gira=46,luz=(1.1,1.03,.92),borde=('#fff0a0',0,-1,.7),sombra=.5)
  p=Pluma(3); [p.forma([(800+s*88,236),(800+s*150,250),(800+s*232,318),(800+s*262,420),(800+s*286,600),(800+s*226,610),(800+s*204,430),(800+s*170,346),(800+s*110,300)],((800-s*280,0,800+s*280,0),('#6a0c18','#d8202c') if s>0 else ('#6a0c18','#c81c28')),6,True) for s in(-1,1)]
  q=[(690,226),(740,268),(800,280),(860,268),(910,226),(972,246),(1012,290),(944,322),(872,344),(800,352),(728,344),(656,322),(588,290),(628,246)]; p.forma(q,'#fff8ec',6,True); [p.raya([(x,y),(x+3,y+17)],9) for x,y in((632,276),(676,268),(700,304),(744,298),(772,322),(812,304),(842,324),(880,292),(910,310),(944,266),(972,284))]; p.elipse(800,350,26,28,'#ffd23c',5); p.elipse(800,350,13,14,'#c8202a',3)
  sobre(b,p.arr()); im,a,h=fig('perro','trono','harto',alto=700,vuelta=46); cx,cy=800+h[0]-a[0],706+h[1]-a[1]
  p=Pluma(5); y=cy-62; p.forma([(cx-74,y),(cx-92,y-86),(cx-46,y-44),(cx-28,y-112),(cx,y-52),(cx+28,y-112),(cx+46,y-44),(cx+92,y-86),(cx+74,y)],((cx-80,0,cx+80,0),('#fff6b0','#ffc93a','#b87820')),6); p.caja(cx-76,y-8,152,26,((cx-76,0,cx+76,0),('#fff0a0','#e8a82a','#9a6018')),6); [p.elipse(cx+d,y+5,8,8,c,3) for d,c in((-46,'#3fc0b0'),(0,'#e8303a'),(46,'#3fc0b0'))]; [p.elipse(cx+d,y-88-(24 if abs(d)<40 else 0)+0,8,8,'#fff6c0',3) for d in(-28,28)]; sobre(b,p.arr())
  for n,x,y,z,iz in(('tigre',360,700,0,0),('oso',1262,704,0,1),('rana',190,790,0,0),('panda',1440,800,0,1)): figura(b,n,'reverencia','miedo',x,y,430,gira=-10,izq=bool(iz),luz=(.98,.86,.66),borde=('#ffe07a',1 if not iz else 1,-.5,.6))
  motas(b,46,['#fff0a0','#ffd23c'],5,8,.9,True)
  # afuera del palacio, el recuadro que nadie mira
  m=((xx*.42+yy)>1318).astype(F); m=G(m,.8); c=tono(fondo('calle',1500,1000,y0=380),(.46,.56,.95),.7); im=c; figura(im,'perro','mira','triste',1486,890,178,gira=14,izq=True,luz=(.72,.8,1.05),sombra=.5); cae(im,700,.14,40,'#cfe0ff',.9,5,1.5); b=b*(1-m[...,None])+im*m[...,None]; p=Pluma(6); p.trazo([(980,(1318-980*.42)),(1620,(1318-1620*.42))],13,'#130e17',False); sobre(b,p.arr()); cierra(b,'perro',.3)
def carambanos(b,sem,y0=0):
  p=Pluma(sem); r=p.r; x=-10
  while x<W+20: w=18+r.random()*46; h=40+r.random()**2*210; h=min(h,54) if 660<x<900 else h; p.forma([(x,y0-6),(x+w,y0-6),(x+w*.62,y0+h*.5),(x+w*.5,y0+h),(x+w*.3,y0+h*.4)],((0,y0,0,y0+h),('#f4fbff','#8ac4ec')),4); p.raya([(x+w*.4,y0+4),(x+w*.46,y0+h*.6)],4,'#ffffff',.9); x+=w*.86
  sobre(b,p.arr(.1),.96)
def oso():
  b=fondo('palestra',690); g=(b@F([.114,.587,.299]))[...,None]; b=(g*.72+b*.28)*(hx('#9cc8ff')*1.0); b=lava(b,'#dcefff',.10)
  nv=ss(-14,16,yy-(676+18*np.sin(xx/130)+12*np.sin(xx/47+1))); b=b*(1-nv[...,None])+(hx('#e8f4ff')*(1-.18*ss(676,900,yy))[...,None]*(.93+.1*ruido(W,H,60,4,4,4.))[...,None])*nv[...,None]
  cae(b,700,.5,9,'#ffffff',.9,6,3.4)
  k=dict(luz=(.80,.92,1.12),borde=('#e8f8ff',-.4,-1,.7),nieve=1.)
  figura(b,'pulpo','firme','triste',1330,756,560,gira=30,izq=True,**k); figura(b,'tigre','cabizbajo','harto',250,752,500,gira=10,**k); figura(b,'rana','mesa','harto',1520,790,600,gira=20,izq=True,**k)
  figura(b,'oso','abrazo','amor',800,820,655,gira=52,luz=(.98,.98,1.08),borde=('#ffffff',-.4,-1,.7),nieve=1.,sombra=.4)
  figura(b,'panda','cabizbajo','triste',470,836,560,gira=-6,**k); figura(b,'ajolote','cabizbajo','triste',1130,836,560,gira=14,izq=True,**k)
  figura(b,'perro','cabizbajo','harto',650,868,500,gira=8,**k); figura(b,'mono','cabizbajo','triste',950,872,500,gira=8,izq=True,**k)
  mo=ss(-10,18,yy-(846+16*np.sin(xx/90+2)+8*np.sin(xx/31))); b=b*(1-mo[...,None])+hx('#f2f9ff')*mo[...,None]*(.94+.08*ruido(W,H,50,14,4,4.))[...,None]
  for x,y in((690,330),(1010,420),(500,430),(1180,430)): b+=hx('#ffffff')*(np.exp(-(((xx-x)/60)**2+((yy-y)/22)**2))*ss(.35,.7,ruido(W,H,40,int(x)))*.5)[...,None]
  carambanos(b,11); cae(b,170,.5,14,'#ffffff',1.,16,7.); cierra(b,'oso',.3)
def mono():
  b=fondo('roda',690); d=ss(-130,130,(xx-800)+(yy-300)*.25); dia=tono(b,(1.12,1.,.86),1.15); noche=tono(b,(.46,.36,.82),.95,1.05); b=dia*(1-d[...,None])+noche*d[...,None]; halo(b,250,110,150,'#fff0a0',.85); halo(b,1350,110,130,'#c8c0ff',.5)
  p=Pluma(3); p.elipse(250,110,62,62,'#ffe06a',6); p.elipse(1350,110,56,56,'#f0ecff',6)
  for x,y,k,c in((1130,150,1.,'#ff5a8a'),(1510,240,.8,'#5ad0ff'),(980,90,.6,'#ffd23c'),(500,150,.7,'#ffffff')):
    for i in range(16): a=i*math.pi/8+.1; p.raya([(x+math.cos(a)*26*k,y+math.sin(a)*26*k),(x+math.cos(a)*92*k,y+math.sin(a)*92*k)],7*k,c); p.elipse(x+math.cos(a+.2)*108*k,y+math.sin(a+.2)*108*k,4*k,4*k,c,0)
  sobre(b,p.arr(.04))
  L=[('rana','baila',90,40,0),('tigre','baila2',270,20,0),('cuervo','baila',440,30,0),('panda','baila2',1180,20,1),('perro','baila',1350,30,1),('oso','baila2',1510,20,1)]
  for n,q,x,g,iz in L: figura(b,n,q,'risa',x,712,470,gira=g,izq=bool(iz),luz=(1.04,.98,.92) if x<800 else (.80,.70,1.02),borde=('#fff0a0' if x<800 else '#ff8ac0',-.5,-.8,.6))
  viejo=lambda im:lava(tono(im,(1.,1.,1.),.42,1.),'#e8e4ea',.20)
  p=Pluma(6)
  for x,y,k,c in((1010,850,1.,'#d8342c'),(1130,866,.8,'#2a8ac0')): p.forma([(x-60*k,y-150*k),(x+60*k,y-150*k),(x+44*k,y),(x-44*k,y)],((x-60*k,0,x+60*k,0),(c,'#ffd23c',c)),6); p.elipse(x,y-150*k,60*k,18*k,'#f8ecd4',6); [p.trazo([(x-56*k+i*28*k,y-140*k),(x-46*k+i*24*k,y-20*k)],3.4,'#130e17',False) for i in range(5)]
  figura(b,'mono','toca2','risa',990,864,740,gira=24,izq=True,tinte=viejo,luz=(1.,.92,1.04),borde=('#ffd890',-.6,-.8,.7))
  p.trazo([(1006,832),(1086,640),(1112,430),(1084,220),(1000,50)],13,'#8a5a34',True,borde=4.5); p.trazo([(1006,832),(1000,50)],3,'#f4ead0',False); p.elipse(1062,560,56,60,((1006,0,1118,0),('#f0b04a','#8a4a20')),6); p.elipse(1044,560,24,30,'#3a1c14',4); p.trazo([(930,470),(1046,420)],7,'#c89a5a',False,borde=3); sobre(b,p.arr())
  figura(b,'mono','baila','llora',610,872,760,gira=26,luz=(1.1,1.02,.94),borde=('#fff0a0',-.6,-.8,.6))
  motas(b,190,['#ff5a5a','#ffd23c','#3fc0b0','#5a9aff','#ff8ac0','#ffffff'],9,7); cierra(b,'mono',.28)
def hoguera(p,x0,x1,y,h,sem,n=9,borde=5.):
  """Lumbre de una sola pieza: lenguas con punta que se doblan con el viento, y adentro otra más clara."""
  r=np.random.default_rng(sem); c=p.c; w=(x1-x0)/n; L=[(x0+w*(i+.5)+r.normal(0,w*.12),h*(.45+.55*r.random())*(1-.45*abs((i+.5)/n*2-1)**2),(r.random()-.25)*w*.9) for i in range(n)]
  for k,cols,b in((1.,('#ff9a2a','#e8481c','#b8241a'),borde),(.66,('#ffd040','#ff9a2a'),0),(.36,('#fffbd0','#ffe070'),0)):
    m=(1-k)*w*.42; c.new_path(); c.move_to(x0+m,y)
    for i,(x,a,v) in enumerate(L):
      a*=k; iz=x-w*.5+m*.6; de=x+w*.5-m*.6; va=a*.16
      c.curve_to(iz-w*.10,y-a*.30,x-w*.42+v*.1,y-a*.58,x+v,y-a); c.curve_to(x+v*.2-w*.02,y-a*.70,x+w*.52,y-a*.48,de-(0 if i==n-1 else w*.04),y-(0 if i==n-1 else va))
    c.line_to(x1-m,y); c.close_path(); p.col(((0,y-h*k,0,y),cols)); c.fill_preserve() if b else c.fill()
    if b: p.col('#1a0c10'); c.set_line_width(b); c.stroke()
def tigre():
  b=fondo('arrozal',1290); b=lava(tono(b,(.92,1.,.96),.55,.8),'#b8c8be',.30); p=Pluma(2)
  # la casa que se quema, y en la puerta nadie quiere entrar primero
  hm=ss(.40,.72,ruido(W,H,150,31,5,.7)); hz=np.exp(-((xx-1190-(420-yy)*.25)/(210+(500-yy)*.34).clip(120,420))**2)*ss(620,330,yy); b=b*(1-(hm*hz*.92)[...,None])+hx('#2a222c')*(hm*hz*.92)[...,None]; halo(b,1200,360,430,'#ff7a28',.62)
  hoguera(p,880,1530,350,350,12,9)
  p.caja(930,360,540,390,((0,360,0,750),('#c8a078','#8a6448')),7); [p.trazo([(930+i*108,364),(930+i*108,748)],15,'#6a3e28',False,borde=4) for i in range(6)]; p.trazo([(930,480),(1470,480)],13,'#6a3e28',False,borde=4)
  p.forma([(840,372),(884,300),(1010,232),(1200,196),(1390,232),(1516,300),(1560,372),(1530,388),(1200,346),(870,388)],((0,196,0,388),('#6a3a34','#341c22')),8); [p.raya([(1200+(x-1200)*.62,236+abs(x-1200)*.10),(x,366-abs(x-1200)*-.03)],6,'#1c0e14') for x in range(890,1530,58)]
  for x in(966,1344): p.caja(x,510,92,92,'#ffb43a',6); hoguera(p,x+6,x+86,602,86,int(x),3,0); p.trazo([(x+46,512),(x+46,602)],6,'#3a2018',False)
  p.caja(1130,486,140,264,((0,486,0,750),('#ffd06a','#e8602a')),8); hoguera(p,1138,1262,748,200,5,4,0); p.trazo([(1110,480),(1290,480)],20,'#8a4a2c',False,borde=6)
  q_=p.arr(.12); sobre(b,q_); b+=G(q_[...,:3]*q_[...,3:]*(q_[...,2:3]>.8),26)*.42
  nb=ss(.38,.7,ruido(W,H,330,9,4,3.))*ss(560,720,yy); b=b*(1-(nb*.55)[...,None])+hx('#dfe8e0')*(nb*.55)[...,None]
  # la fila
  for i,n in enumerate(['mono','rana','panda','oso','cuervo']): figura(b,n,'firme' if i%2 else 'reverencia','calma',930-i*98,724+i*4,400,gira=-10,tinte=porcelana(.34,'#dfe8e0'),niebla=('#dfe8e0',.10),sombra=.25,borde=('#ffa84a',1,-.4,.5))
  for i,n in enumerate(['rana','mono']): figura(b,n,'firme','calma',1492+i*98,724,400,gira=-10,izq=True,tinte=porcelana(.34,'#dfe8e0'),niebla=('#dfe8e0',.10),sombra=.25,borde=('#ffa84a',1,-.4,.5))
  figura(b,'cuervo','cede','calma',1072,800,500,gira=0,luz=(1.04,1.,.94),sombra=.35,borde=('#ffa84a',.6,-.8,.7)); figura(b,'perro','cede','calma',1346,804,490,gira=0,izq=True,luz=(1.04,1.,.94),sombra=.35,borde=('#ffa84a',.6,-.8,.7))
  nb=ss(.40,.75,ruido(W,H,380,19,4,3.4))*ss(700,850,yy); b=b*(1-(nb*.45)[...,None])+hx('#e8efe8')*(nb*.45)[...,None]
  figura(b,'tigre','mira','miedo',300,884,760,gira=4,luz=(1.06,1.,.94),borde=('#ff9a3c',1,-.2,1.),sombra=.5); motas(b,70,['#ffb040','#ff7a28'],4,6,.9,True,(620,20,1600,520)); cierra(b,'tigre',.24)
def ajolote():
  b=fondo('arena',690,gente=False); b=lava(tono(b,(1.,.98,1.),.30,.75),'#cfc8d2',.36); p=Pluma(3); L=['oso','panda','cuervo','tigre','perro','mono','rana']; g=porcelana(.50,'#d8d2da')
  for f_,(y,alto,n) in enumerate(((470,300,11),(560,370,9))):
    for i in range(n):
      x=(i+.5)*W/n+(f_*30-15)
      if 640<x<960 and f_: continue
      figura(b,L[(i*3+f_*2)%7],'trono','calma',x,y+50,alto,gira=46,tinte=g,sombra=0,niebla=('#cfc8d2',.12 if f_ else .3))
  p.forma([(-10,602),(W+10,602),(W+10,680),(-10,680)],((0,602,0,680),('#e4dfe6','#a8a0ae')),6)
  for y in(430,508,586): p.trazo([(-10,y),(W+10,y+4)],11,'#f4f0f4',False,borde=4)
  for x in(150,1450): p.caja(x-22,360,44,330,((x-22,0,x+22,0),('#e8e2ea','#9a92a2')),6)
  sobre(b,p.arr()); fl=ss(676,684,yy); b=b*(1-fl[...,None])+(hx('#e6e0e8')*(1-.22*ss(680,900,yy))[...,None]*(.95+.08*ruido(W,H,70,4,4,4.))[...,None])*fl[...,None]
  halo(b,800,500,420,'#ffffff',.30)
  figura(b,'ajolote','suelta','triste',800,880,800,gira=44,borde=('#ffffff',0,-1,.6),sombra=.4)
  p=Pluma(8); r=p.r
  for i in range(17):
    x,y=60+i*92+r.normal(0,22),800+r.random()*82
    if 640<x<960: continue
    k=.8+r.random()*.5; [p.elipse(x+math.cos(a)*11*k,y+math.sin(a)*8*k,11*k,9*k,'#e8a8bc' if j%2 else '#f4c8d4',3) for j,a in enumerate(np.linspace(0,6.28,6)[:-1])]; p.elipse(x,y,7*k,6*k,'#d88aa4',3); p.trazo([(x+14*k,y+6*k),(x+58*k,y+16*k)],5*k,'#7aa07a',borde=2.4)
  sobre(b,p.arr()); cierra(b,'ajolote',.26)
def copa(p,x,y,k,c=('#fff4b0','#ffc93a','#9a6018')):
  g=((x-40*k,0,x+40*k,0),c); [p.trazo([(x+d*34*k,y-118*k),(x+d*66*k,y-112*k),(x+d*58*k,y-76*k),(x+d*26*k,y-70*k)],9*k,'#ffd24a',borde=3.4*k) for d in(-1,1)]; p.caja(x-34*k,y-16*k,68*k,16*k,g,4.6*k); p.forma([(x-10*k,y-16*k),(x-8*k,y-54*k),(x+8*k,y-54*k),(x+10*k,y-16*k)],g,4.6*k); p.forma([(x-42*k,y-132*k),(x+42*k,y-132*k),(x+34*k,y-82*k),(x,y-50*k),(x-34*k,y-82*k)],g,5*k,False); p.elipse(x,y-132*k,42*k,9*k,'#8a5418',4.4*k); p.raya([(x-24*k,y-118*k),(x-20*k,y-86*k)],7*k,'#ffffff',.9)
def rana():
  a=fondo('pantano',690,y0=-60 if False else 4,gente=False); a=tono(a,(1.22,1.02,.62),.85,1.); halo(a,800,150,620,'#ffe07a',.5); a=np.roll(a,-150,0)
  c=tono(fondo('abismo',690,gente=False,capas=False),(.52,.86,1.),.9,1.); L0=560; ola=L0+9*np.sin(xx/62)+6*np.sin(xx/23+1); m=ss(-1.5,1.5,yy-ola); b=a*(1-m[...,None])+c*(1-.45*ss(L0,H,yy))[...,None]*m[...,None]
  # abajo del mar, techos
  p=Pluma(4)
  for x,y,k,col in((210,800,1.,'#3a5a7a'),(470,850,.8,'#30506e'),(1130,846,.86,'#30506e'),(1400,796,1.05,'#3a5a7a')):
    p.caja(x-90*k,y-70*k,180*k,160*k,((0,y-70*k,0,y+90*k),('#2a4866','#142a40')),5); p.forma([(x-150*k,y-60*k),(x-96*k,y-130*k),(x+96*k,y-130*k),(x+150*k,y-60*k),(x+120*k,y-54*k),(x-120*k,y-54*k)],((0,y-130*k,0,y-54*k),(col,'#1c3450')),6); [p.raya([(x-110*k+i*36*k,y-60*k),(x-80*k+i*28*k,y-122*k)],4,'#122438') for i in range(7)]; p.caja(x-26*k,y-20*k,52*k,54*k,'#0e1e30',4)
  p.trazo([(800,900),(800,776)],10,'#4a3a3a',False,borde=4); p.forma([(764,776),(836,776),(846,716),(754,716)],((754,0,846,0),('#fff6b0','#ffc040','#c8721c')),6); p.forma([(744,716),(856,716),(800,680)],'#6a3a26',6); sobre(b,p.arr()); halo(b,800,746,150,'#ffc050',.85); halo(b,800,746,420,'#ff9a30',.22)
  motas(b,70,['#c8f0ff','#ffffff'],4,3,.6,False,(0,610,1600,880))
  p=Pluma(7); [p.trazo([(x,L0+9*math.sin(x/62)+6*math.sin(x/23+1)) for x in range(int(x0),int(x0)+210,14)],6,'#e8fbff',True,.95) for x0 in range(-20,1600,236)]
  # el círculo de barro, y encima lo que ganó
  p.forma([(260,520),(1340,520),(1400,566),(1330,612),(270,612),(200,566)],((0,520,0,612),('#e8b464','#8a5630')),8); p.trazo([(290,524),(1310,524)],20,'#f0d89a',False,borde=5); [p.raya([(320+i*56,514),(336+i*56,534)],5,'#8a6a3a') for i in range(18)]
  r=p.r; n=0; pi=[]
  for lado in(-1,1):
    for fila,(c_,y) in enumerate(((7,512),(5,470),(4,430),(3,392),(1,356))):
      for i in range(c_):
        if n<40: pi.append((800+lado*(500-(i*46+fila*23)*.92+r.normal(0,5)),y+r.normal(0,4),.62+.05*r.random())); n+=1
  for x,y,k in sorted(pi,key=lambda q:q[1]): copa(p,x,y,k)
  oro=lambda im:np.clip((im@F([.114,.587,.299]))[...,None]*1.25+.10,0,1)*hx('#ffc650')*1.1
  q=Pluma(9); [q.caja(x-90,300,180,70,((0,300,0,370),('#d8c8b0','#8a7a6a')),6) for x in()]
  for x,iz in((110,0),(1490,1)): q.caja(x-92,430,184,140,((x-92,0,x+92,0),('#d8c8b0','#7a6a5a')),6); q.letra('NEIL',x,500,50,'#4a3a30')
  sobre(b,q.arr()); figura(b,'rana','manda','orgullo',110,436,350,gira=20,tinte=oro,sombra=.2); figura(b,'rana','manda','orgullo',1490,436,350,gira=20,izq=True,tinte=oro,sombra=.2); sobre(b,p.arr())
  figura(b,'rana','cabizbajo','triste',800,548,540,gira=34,luz=(1.06,1.,.90),borde=('#fff0a0',0,-1,.7),sombra=.5); motas(b,50,['#fff0a0','#ffd23c'],5,5,.9,True,(0,0,1600,500)); cierra(b,'rana',.3)
def boceto(n,q,alto,gira,ex='calma'):
  """La misma figura cuando todavía es solo tinta sobre la hoja."""
  im,a,h=fig(n,q,ex,alto=int(alto),vuelta=gira); im=im.astype(F)/255; al=im[...,3]; g=im[...,:3]@F([.114,.587,.299]); g=g*al+(1-al); l=np.clip((G(g,5)-g)*4.6,0,1)*al; b_=np.clip(cv2.dilate(al,np.ones((3,3)))-cv2.erode(al,np.ones((5,5))),0,1); return np.clip(np.maximum(l*.9,b_),0,1),a,im
def pulpo():
  pa=(.955+.05*ruido(W,H,340,3,4))*(.965+.05*ruido(W,H,4,5,2)); b=hx('#fbf3e0')[None,None]*pa[...,None]
  # el amanecer entra como acuarela por arriba
  n=ruido(W,H,360,41,5,1.6); k=ss(.30,.70,n+.42-yy/620); b=b*(1-(k*.55)[...,None])+(hx('#ff9a6a')*(1-ss(0,260,yy))[...,None]+hx('#ffd890')*ss(0,260,yy)[...,None])*(k*.55)[...,None]; borde=np.exp(-((n+.42-yy/620-.50)/.018)**2); b*=1-(borde*.10)[...,None]*hx('#4a8aff'); halo(b,800,90,300,'#fff6d0',.35)
  q=[('gato','mira',180,820,560,24),('cuervo','brinda',395,770,480,16),('oso','suelta',590,720,470,40),('rana','parado',1010,720,440,24),('caballo','manda',1215,772,500,30),('tigre','parado',1420,826,560,24),('panda','cede',60,700,380,10),('mono','baila',1555,700,400,20),('perro','arriba',300,640,360,30),('ajolote','arriba',1320,640,370,40)]
  for i,(n_,po,x,y,al,g) in enumerate(sorted(q,key=lambda v:v[3])):
    l,a,im=boceto(n_,po,al,g,'alegre'); hh,ww=l.shape; iz=x>800; s=im.copy(); 
    if iz: l=l[:,::-1]; s=s[:,::-1]; a=(ww-a[0],a[1])
    M=F([[1,0,x-a[0]],[0,1,y-a[1]]]); L=cv2.warpAffine(np.ascontiguousarray(l),M,(W,H)); C=cv2.warpAffine(np.ascontiguousarray(np.dstack([s[...,:3]*s[...,3:],s[...,3]])),M,(W,H))
    lleno=ss(.0,.16,(yy-(y-al*(.30+.45*((i*7)%5)/4)))/al+(ruido(W,H,60,50+i,4)-.5)*.5)*C[...,3]; b=b*(1-(C[...,3]*.86)[...,None])+hx('#fdf7e8')*(C[...,3]*.86)[...,None]; b=b*(1-(lleno*.92)[...,None])+C[...,:3]*(lleno*.92)[...,None]; b=b*(1-(L*.88)[...,None])+hx('#2a2230')*(L*.88)[...,None]
  p=Pluma(5)      # la frase que está borrando
  p.letra('Que no se',330,120,104,'#2a2230',rot=-.04); p.letra('pierda nada',1270,116,104,'#2a2230',rot=.03); q_=p.arr(.3); q_[...,3]*=.62*ss(.36,.62,ruido(W,H,120,61,4,2.4)); q_=np.maximum(q_*.86,cv2.blur(q_,(1,95))*.9)
  sobre(b,q_); p=Pluma(6)
  sobre(b,p.arr(.3)); s_=np.exp(-(((xx-800)/330)**2+((yy-836)/40)**2)); b*=(1-s_*.45)[...,None]
  figura(b,'pulpo','mesa','alegre',800,850,980,gira=34,borde=('#fff0c0',0,-1,.5),sombra=.2)
  cierra(b,'pulpo',.16,.03)
if __name__=='__main__':
  for n in sys.argv[1:] or ['gato','cuervo','panda','caballo','perro','oso','mono','tigre','ajolote','rana','pulpo']: globals()[n]()
