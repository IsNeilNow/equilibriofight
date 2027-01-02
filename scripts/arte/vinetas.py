"""Las viñetas de las historias. Cada crónica tiene su guion gráfico en historieta/<crónica>.py y aquí se dibujan.
python3 scripts/arte/vinetas.py gato [nombre…]      dibuja (sin nombres, las que falten)
python3 scripts/arte/vinetas.py hoja gato           una hoja de contacto para revisarlas"""
import importlib,math,os,sys,cv2,numpy as np,glob,json,re
AQUI=os.path.dirname(os.path.abspath(__file__)); sys.path[:0]=[AQUI]
import mundos as M; from mundos import *
import origenes as O; from origenes import hoguera,silla,cuarto,fogon,flor,trajinera,agua,reflejo,plato,sombrero as paja_,berimbau,piso,cono,luzde,VERDE
import mundos_figuras as MF, secundarios as S; from repertorio import K as K_
RAIZ=os.path.join(AQUI,'..','..'); SALV=os.environ.get('VINETAS',f'{RAIZ}/src/assets/vinetas')
FORMATO=dict(G=(1600,900,1.),D=(1150,900,1.),A=(1460,900,1.),B=(740,900,1.),R=(1600,696,.8625))
b0=MF.pie; ba=MF.baja; W_=W
MF.P.update(
 senala=K_({**b0,**ba},pecho=(-10,0,0),cab=(0,0,0),mn=(.10,.06,.66),cn=(1.,-.5,0),dn=(0,.1,1.),pn=(.16,.09,-.12),pf=(-.14,.09,.20)),
 ovillo=K_({**b0,**ba},h=.24,pel=(0,-6,0),pecho=(0,-26,0),cab=(0,-16,0),pn=(.10,.09,.40),rn=(.2,1.,.5),pf=(-.10,.09,.40),rf=(-.2,1.,.5),mn=(.02,-.16,.46),cn=(1.,-.3,0),dn=(-.9,0,.4),mf=(-.02,-.16,.46),cf=(-1.,-.3,0),df=(.9,0,.4)),
 tapa=K_({**b0,**ba},h=.95,pecho=(0,-16,0),cab=(0,-22,0),mn=(.07,.22,.22),cn=(1.,-.8,.2),dn=(-.1,1.,.1),fn=(0,.1,-1.),mf=(-.07,.22,.22),cf=(-1.,-.8,.2),df=(.1,1.,.1),ff=(0,.1,-1.)),
 carga2=K_({**b0,**ba},pecho=(0,6,0),cab=(0,0,0),mn=(.16,-.18,.40),cn=(1.,-.9,-.3),dn=(-.3,.2,1.),fn=(0,1.,0),mf=(-.16,-.18,.40),cf=(-1.,-.9,-.3),df=(.3,.2,1.),ff=(0,1.,0)),
 toctoc=K_({**b0,**ba},pecho=(-6,-2,0),mn=(.06,.20,.52),cn=(1.,-.7,-.1),dn=(0,.4,1.),pn=(.10,.09,-.14),pf=(-.10,.09,.14)),
 barre=K_({**b0,**ba},h=.93,pecho=(8,-16,0),cab=(0,-14,0),mn=(.14,-.08,.40),cn=(1.,-.6,-.2),dn=(-.3,-.1,1.),mf=(.02,-.34,.34),cf=(-1.,-.5,-.2),df=(.4,-.4,1.),pn=(.18,.09,-.08),pf=(-.14,.09,.14)),
 hinca=K_({**b0,**ba},h=.56,pecho=(0,-10,0),cab=(0,-4,0),pn=(.14,.09,.32),rn=(.2,.6,1.),pf=(-.12,.08,-.30),rf=(-.2,0,1.),mn=(.14,-.20,.40),cn=(1.,-.5,-.2),dn=(-.1,-.1,1.),mf=(-.14,-.24,.38),cf=(-1.,-.5,-.2),df=(.1,-.1,1.)),
 trepa=K_({**b0,**ba},h=.84,pel=(0,-10,0),pecho=(6,6,0),cab=(0,22,0),mn=(.16,.66,.30),cn=(1.,-.1,-.2),dn=(0,1.,.3),mf=(-.18,.40,.40),cf=(-1.,-.3,-.2),df=(0,1.,.3),pn=(.16,.40,.28),rn=(.7,.4,1.),pf=(-.12,.09,-.10)),
 lee=K_({**b0,**ba},cab=(0,-16,0),mn=(.11,-.10,.40),cn=(1.,-.8,-.3),dn=(-.2,.3,1.),fn=(-.2,1.,-.3),mf=(-.11,-.10,.40),cf=(-1.,-.8,-.3),df=(.2,.3,1.),ff=(.2,1.,-.3)),
 mira_arriba=K_({**b0,**ba},pecho=(0,12,0),cab=(0,26,0)),
 cruzados=K_({**b0,**ba},pecho=(0,4,0),cab=(0,0,0),mn=(-.06,-.10,.28),cn=(1.,-.8,.1),dn=(-1.,.2,.1),mf=(.06,-.14,.24),cf=(-1.,-.8,.1),df=(1.,.1,.1)),
 oreja=K_({**b0,**ba},h=.90,pecho=(10,-14,0),cab=(10,-4,10),mn=(.18,.24,.14),cn=(1.,-.5,0),dn=(-.4,1.,0),mf=(-.16,-.16,.34)),
 empuje=K_({**b0,**ba},h=.90,pel=(0,-4,0),pecho=(0,-14,0),cab=(0,4,0),mn=(.20,-.10,.60),cn=(1.,-.6,-.2),dn=(0,1.,.3),fn=(0,-.2,1.),mf=(-.20,-.10,.60),cf=(-1.,-.6,-.2),df=(0,1.,.3),ff=(0,-.2,1.),pn=(.18,.09,.18),pf=(-.14,.09,-.30)),
 acostado=K_({**b0,**ba},h=.14,pel=(0,86,0),pecho=(0,86,0),cab=(0,70,0),pn=(.10,.10,.72),rn=(.1,1.,.2),tn=(0,60),pf=(-.10,.10,.72),rf=(-.1,1.,.2),tf=(0,60),mn=(.18,-.34,.10),mf=(-.18,-.34,.10)),
)
# ───────── horas y luces: cada lugar tiñe también a quien esté parado en él ─────────
HORA=dict(
 dia=dict(t=(1.06,1.03,1.),s=1.,f=(1.,1.,1.),b=('#fff4d0',.8,-.7,.7)), noche=dict(t=(.42,.52,.88),s=.72,f=(.84,.89,1.10),b=('#c8d8ff',.9,-.6,1.)), manana=dict(t=(1.12,.96,.88),s=.95,f=(1.04,.98,.94),b=('#ffe6b8',.9,-.6,.9)),
 tarde=dict(t=(1.14,.84,.72),s=1.,f=(1.02,.92,.86),b=('#ffc070',1.,-.5,1.)), recuerdo=dict(t=(1.12,1.,.80),s=.55,f=(1.06,1.,.88),b=('#fff0c8',.8,-.6,.8),fs=.74), tinta=dict(t=(.34,.32,.50),s=.35,f=(.72,.70,.90),b=('#a890ff',1.,-.4,1.)),
 lampara=dict(t=(.92,.68,.52),s=.95,f=(1.,.88,.78),b=('#ffc070',1.,-.5,1.)), fuego=dict(t=(.86,.42,.32),s=.95,f=(1.,.78,.66),b=('#ff8a3c',1.,-.2,1.2)), lluvia=dict(t=(.52,.56,.74),s=.7,f=(.80,.84,.98),b=('#c8dcf4',.5,-.9,.9)), neon=dict(t=(.80,.62,.94),s=1.05,f=(.94,.86,1.02),b=('#ff8ae0',1.,-.5,1.)), perfecto=dict(t=(1.16,1.14,1.12),s=.62,f=(1.06,1.05,1.05),b=('#ffffff',.8,-.7,.9)), nada=dict(t=(1,1,1),s=1.,f=(1,1,1),b=None))
LUZ={}
def pon(h): LUZ.clear(); LUZ.update(HORA[h] if isinstance(h,str) else h)
def lug(n,x0,w=1500,hora='dia',y0=None,osc=1.,gente=False,borr=0.,con=1.04,espejo=False):
  def f(b):
    pon(hora); w_=min(w,1700); q=fondo(n,min(max(0,x0+(w-w_)/2),3072-w_),w_,y0,gente=gente); q=q[:,::-1].copy() if espejo else q; q=tono(q,LUZ['t'],LUZ['s'],con)*osc; b[:]=G(q,borr) if borr else q
  return f
def plano(c0,c1,hora='nada',grano=.10):
  """Fondo liso de tinta: degradado con papel."""
  def f(b): pon(hora); t=ss(0,H,yy)[...,None]; b[:]=(hx(c0)*(1-t)+hx(c1)*t)*(1-grano/2+grano*ruido(W,H,120,5,4,2.))[...,None]
  return f
def cabana(hora='lampara',c=('#7a5034','#4a2c24'),suelo=('#8a5a3a','#4a2a22'),osc=.85,sem=3):
  def f(b): pon(hora); cuarto(b,sem,c,suelo); b*=osc
  return f
def pared(c=('#b8a888','#8a7a62'),suelo=('#7a5a44','#4a342a'),y=690,hora='dia',osc=1.,sem=4):
  """Cuarto liso: pared pintada a brocha y piso de tablas."""
  def f(b):
    pon(hora); t=ss(0,y,yy)[...,None]; b[:]=(hx(c[0])*(1-t)+hx(c[1])*t)*(.90+.20*ruido(W,H,70,sem,4,1.6))[...,None]; piso(b,y,suelo,sem); b[:]=tono(b,LUZ['t'],LUZ['s'])*osc
  return f
def aldea(hora='noche',sem=3,sol=None):
  """El pueblo de la nieve: cielo, montes blancos y casas con luz."""
  def f(b):
    pon(hora); C_={'noche':('#141c3c','#3a4a80'),'manana':('#a8c8e8','#ffe8d0'),'recuerdo':('#c8c0a0','#f0e4c8'),'tarde':('#8a5a8a','#ffb88a'),'tinta':('#0e0c18','#2a2444')}.get(hora,('#7ab0e0','#d8ecf8')); t=ss(0,620,yy)[...,None]; b[:]=(hx(C_[0])*(1-t)+hx(C_[1])*t)*(.95+.1*ruido(W,H,90,sem,4,3.))[...,None]
    import cosas as C; p=Pluma(sem); r=p.r; p.forma([(-20,560),(160,360),(330,470),(560,300),(760,450),(980,330),(1200,480),(1420,340),(1640,520),(1640,900),(-20,900)],'#b8c8e8',7); p.forma([(-20,640),(300,590),(800,630),(1300,585),(1640,640),(1640,920),(-20,920)],((0,600,0,900),('#f4f8ff','#a8b8dc')),7,True)
    for x,y,k,c in((150,650,1.05,'#a88a68'),(470,620,.72,'#8a9aa8'),(1120,620,.72,'#b88a5a'),(1440,660,1.15,'#a8806a')): C.casa(p,x,y,k,c,['#8a3c2c','#5a3c5a','#6a4a2c'][int(r.integers(3))],hora in('noche','tarde'),True)
    [C.pino(p,x,y,k) for x,y,k in((310,640,.6),(640,612,.5),(960,612,.55),(1290,640,.66))]; a=p.arr(); a[...,:3]*=F(LUZ.get('t',(1,1,1)))[::-1]; sobre(b,a)
    if hora in('noche','tarde'): [halo(b,x,y-90*k,130*k,'#ffc060',.35) for x,y,k in((150,650,1.05),(470,620,.72),(1120,620,.72),(1440,660,1.15))]
  return f
def foco(x,y,r,k=.55):
  """Oscurece todo menos un círculo de atención."""
  return lambda b:b.__imul__((1-k*ss(.55,1.5,np.hypot((xx-x)/r,(yy-y)/r)))[...,None])
# ───────── gente ─────────
def _ventana(id,p,ex,alto,vuelta,caja,man,**k):
  """Un pedazo de alguien muy de cerca: solo se dibuja lo que entra en la viñeta."""
  import hashlib
  id0=id; id,x_=S.con(id); sec=id in S.S; n=S.S[id]['base'] if sec else id; q=dict(MF.P[p]) if p in MF.P else dict(MF.Z[p]); q.update(k)
  if vuelta is not None: q['vuelta']=vuelta
  llave=hashlib.md5(repr((id0,S.VER.get(id,3 if n=='pulpo' and sec else 0),p,ex,alto,caja,man,sorted((a,str(b)) for a,b in q.items()))).encode()).hexdigest()[:16]; ruta=f'{S.CAJON}/cerca-{id}-{llave}.npz'
  if os.path.exists(ruta): return np.load(ruta)['im']
  if sec: e,f,c=S.crea(id,q,ex,man); sc=alto/2.12*c['talla']; cam=S.paleta(n,S.S[id]['pal'])
  else: c=MF.Vv.C[n]; A=MF.K.pz(n,q); A['man']=man or (('guante','guante') if n=='perro' else ('palma','palma')); e,f=MF.Vv.crea(n,A,ex,manos=A['man']); h_=S.Cab(e,f,n); [S.EXTRAS[q_](h_) for q_ in x_]; sc=alto/2.12*c['talla']; cam=None
  X=MF.X; w,h,dx,dy=caja; cx=float(X.CAM[0]@f.H)+dx/sc; cy=float(X.CAM[1]@f.H)+dy/sc; P0=X.colores.Paleta
  if cam: X.colores.Paleta=lambda n_,*a,**kk:P0(n_,cam)
  try: im,_=X.pinta(e,sc,fem=c['fem'],det=max(.8,1.5*alto/1080),n=n,caja=(w,h,cx,cy))
  finally: X.colores.Paleta=P0
  im=np.clip(im*255+.5,0,255).astype(np.uint8); np.savez_compressed(ruta,im=im); return im
def g(id,p,ex,x,y,alto,gira=None,izq=False,**k):
  """Alguien de cuerpo entero con los pies en (x, y)."""
  def f(b):
    kk=dict(k); tin=kk.pop('tono',None); nl=kk.pop('oscuro',1.); sil=kk.pop('sil',None); kk.setdefault('luz',tuple(v*nl for v in LUZ.get('f',(1,1,1)))); kk.setdefault('sat',LUZ.get('fs',1.)); kk.setdefault('sombra',.5); bo=LUZ.get('b'); kk.setdefault('borde',bo if not izq or not bo else (bo[0],bo[1],bo[2],bo[3]))
    if tin: kk['tinte']=lambda im:tono(im,tin)
    if sil: kk['tinte']=O.sil(sil); kk['luz']=(1,1,1); kk['borde']=kk['borde'] if k.get('borde') else None; kk['sat']=1.
    f0=M.fig; M.fig=S.fig
    try: figura(b,id,p,ex,x,y,alto,gira=gira,izq=izq,**kk)
    finally: M.fig=f0
  return f
def c(id,ex,x,y,alto=1700,gira=None,izq=False,pose='parado',man=None,oscuro=1.,sil=None,giro=0.,alfa=1.,tono_=None,**k):
  """Acercamiento: la cabeza queda en (x, y). alto 1300 = medio cuerpo, 2200 = la pura cara."""
  def f(b):
    m=60; w,h=W+2*m,H+2*m; dx=(W/2-x)*(-1 if izq else 1); dy=(y-H/2); im=_ventana(id,pose,ex,int(alto),gira,(w,h,dx,dy),man,**k).astype(F)/255
    if izq: im=im[:,::-1]
    al=im[...,3].copy(); rgb=np.clip(tono(im[...,:3],tono_) if tono_ else im[...,:3],0,1.2); rgb=np.clip(tono(rgb,tuple(v*oscuro for v in LUZ.get('f',(1,1,1))),LUZ.get('fs',1.)),0,1.2)
    if sil: rgb=np.ones_like(rgb)*hx(sil)
    bo=LUZ.get('b')
    if bo and not sil: col,ddx,ddy,f_=bo; d=alto*.0062; e=np.clip(al-G(cv2.warpAffine(al,F([[1,0,-ddx*d],[0,1,-ddy*d]]),(w,h),borderMode=cv2.BORDER_REPLICATE),d*.5),0,1)*al; e=np.clip(e*f_*.8,0,.8)[...,None]; rgb=rgb*(1-e)+hx(col)*e
    q=np.dstack([rgb*al[...,None],al])
    if giro: q=cv2.warpAffine(q,cv2.getRotationMatrix2D((x+m,y+m),giro,1.),(w,h),flags=cv2.INTER_CUBIC)
    q=q[m:m+H,m:m+W]; a=np.clip(q[...,3:],0,1)*alfa; b[:]=b*(1-a)+np.clip(q[...,:3],0,None)*alfa
  return f
def publico(ids,x0,x1,y,alto,pose='arriba',ex='risa',sem=3,osc=.62,hacia=0,filas=1,var=.14):
  """Gente de fondo, cada quien a su modo. `hacia`: 0 al frente, 150 de espaldas."""
  def f(b):
    r=np.random.default_rng(sem); ps=pose if isinstance(pose,(list,tuple)) else [pose]; exs=ex if isinstance(ex,(list,tuple)) else [ex]
    for fi in range(filas):
      n=len(ids); k=1-.16*(filas-1-fi)
      for i in range(n): x=x0+(x1-x0)*(i+.5+(.5 if fi%2 else 0))/n+r.normal(0,14); a=alto*k*(1+r.normal(0,var)); iz=bool(r.random()<.5) if hacia==0 else False; g(ids[(i+fi*3)%n],ps[(i+fi)%len(ps)],exs[(i*3+fi)%len(exs)],x,y-(filas-1-fi)*alto*.16,a,gira=hacia or int(r.integers(8,40)),izq=iz,oscuro=osc*(.9+.1*fi),sombra=.25)(b)
  return f
# ───────── tinta, luz y clima ─────────
def dib(fn,sem=3,grano=.16,k=1.):
  """dib(lambda p: …): cosas dibujadas a pluma; toman la luz del lugar."""
  def f(b): p=Pluma(sem); fn(p); a=p.arr(grano); fl=LUZ.get('f',(1,1,1)); a[...,:3]*=F(fl)[::-1]; sobre(b,a,k)
  return f
def puro(fn,sem=3,k=1.):
  def f(b): p=Pluma(sem); fn(p); sobre(b,p.arr(0.),k)
  return f
def obj(n,x,y,k=.5,rot=0.,brillo=0.):
  """Un objeto de la historia, de los que ya salen en grande."""
  def f(b):
    im=cv2.imread(f'{RAIZ}/src/assets/objetos/{n}.webp',-1).astype(F); h,w=im.shape[:2]; im[...,:3]*=im[...,3:]/255; M_=cv2.getRotationMatrix2D((w/2,h/2),rot,k); M_[:,2]+=(x-w/2,y-h/2); q=cv2.warpAffine(im,M_,(W,H),flags=cv2.INTER_AREA)/255; a=np.clip(q[...,3:],0,1); b[:]=b*(1-a)+np.clip(q[...,:3],0,1)*F(LUZ.get('f',(1,1,1)))[::-1]
    if brillo: halo(b,x,y,w*k*.6,'#fff0b0',brillo)
  return f
def ono(n,x,y,k=.6,rot=0.):
  """Las onomatopeyas pintadas del juego."""
  def f(b): im=cv2.imread(f'{RAIZ}/src/assets/onoma/{n}.webp',-1)[:,:640].astype(F); h,w=im.shape[:2]; im[...,:3]*=im[...,3:]/255; M_=cv2.getRotationMatrix2D((w/2,h/2),rot,k); M_[:,2]+=(x-w/2,y-h/2); q=cv2.warpAffine(im,M_,(W,H),flags=cv2.INTER_AREA)/255; a=np.clip(q[...,3:],0,1); b[:]=b*(1-a)+np.clip(q[...,:3],0,1)
  return f
def sfx(t,x,y,tam,col='#fff0d0',rot=0.,tinta='#130e17',borde=.20):
  """Letra de ruido, pintada con plumón y con contorno de tinta."""
  def f(b):
    p=Pluma(3); q=p.c; q.save(); q.translate(x,y); q.rotate(rot); q.select_font_face('Permanent Marker'); q.set_font_size(tam); e=q.text_extents(t); q.move_to(-e[2]/2-e[0],-e[3]/2-e[1]); q.text_path(t); p.col(tinta); q.set_line_width(tam*borde); q.stroke_preserve(); p.col(col); q.fill(); q.restore(); sobre(b,p.arr(.10))
  return f
def luz(x,y,r,col='#ffd890',k=.4,sy=1.): return lambda b:halo(b,x,y,r,col,k,sy)
def rayo(x,y,x0,x1,y1,col='#fff0c0',k=.3): return lambda b:cono(b,x,y,x0,x1,y1,col,k)
def clima(t,k=1.,sem=5):
  def f(b):
    if t=='nieve': cae(b,int(300*k),.35,7,'#ffffff',.9,sem,3.); cae(b,int(70*k),.35,12,'#ffffff',.9,sem+1,6.)
    elif t=='ventisca': cae(b,int(700*k),1.15,70,'#f4faff',.75,sem,2.6); cae(b,int(160*k),1.15,120,'#ffffff',.85,sem+1,5.)
    elif t=='lluvia': cae(b,int(560*k),.18,56,'#c8d8f4',.7,sem,1.8); cae(b,int(120*k),.18,92,'#ecf4ff',.7,sem+1,2.8)
    elif t=='petalos': petalos(b,sem,int(40*k),1.1,((0,20,1600,840),))
    elif t=='polvo': motas(b,int(70*k),['#e8d0a0','#c8a878'],5,sem,.7)
    elif t=='brasas': motas(b,int(90*k),['#ffb040','#ff7a2a','#ffe08a'],5,sem,.95,True)
    elif t=='papel': motas(b,int(110*k),['#ffd23c','#ff5a8a','#fff0b0','#5ad0c0'],8,sem,.95)
    elif t=='ceniza': motas(b,int(120*k),['#8a8494','#c8c2cc','#5a5466'],6,sem,.85)
    elif t=='luciernagas': motas(b,int(50*k),['#ffe88a','#d8ff9a'],4,sem,1.,True)
    elif t=='burbujas': motas(b,int(60*k),['#a8e0ff','#e0f6ff'],7,sem,.8)
    elif t=='humo': n=ss(.44,.76,ruido(W,H,300,sem,5,2.)); b[:]=b*(1-(n*.55*k)[...,None])+hx('#4a4450')*(n*.55*k)[...,None]
    elif t=='niebla': n=ss(.38,.74,ruido(W,H,320,sem,5,2.6))*ss(200,800,yy); b[:]=b*(1-(n*.6*k)[...,None])+hx('#a8b8c8')*(n*.6*k)[...,None]
  return f
def rayas(x,y,col='#ffffff',n=70,r0=300,k=.9,sem=4,gordo=26):
  """Líneas de impacto hacia un punto."""
  def f(b):
    p=Pluma(sem,1); r=p.r
    for i in range(n): a=6.283*i/n+r.normal(0,.03); R=r0*(1+r.random()*.5); w=gordo*(.4+r.random()); c_,s_=math.cos(a),math.sin(a); p.forma([(x+c_*R,y+s_*R*.8),(x+c_*1500-s_*w,y+s_*1500+c_*w),(x+c_*1500+s_*w,y+s_*1500-c_*w)],col,0)
    sobre(b,p.arr(0),k)
  return f
def corre_(col='#ffffff',n=60,k=.6,ang=0.,sem=4,zona=(0,900)):
  """Líneas de velocidad."""
  def f(b):
    p=Pluma(sem,1); r=p.r
    for _ in range(n): y=zona[0]+r.random()*(zona[1]-zona[0]); x=r.random()*W; L=200+r.random()*600; p.raya([(x,y),(x+L*math.cos(ang),y+L*math.sin(ang))],2+r.random()*7,col)
    sobre(b,p.arr(0),k)
  return f
def tinte(col,k): return lambda b:b.__setitem__(slice(None),lava(b,col,k))
def osc(k): return lambda b:b.__imul__(k)
def mancha_(x,y,r,sem=3,col='#0c0812',brazos=9,k=1.):
  """Tinta viva: mancha con dedos."""
  def f(b):
    p=Pluma(sem); q=p.r; n=brazos*4; p.forma([(x+math.cos(i/n*6.283)*r*(1+(.75*q.random() if i%4==0 else -.12+.1*q.random())),y+math.sin(i/n*6.283)*r*.5*(1+(.7*q.random() if i%4==0 else -.1))) for i in range(n)],col,0,True); p.forma([(x+math.cos(a)*r*.52-r*.12,y+math.sin(a)*r*.16-r*.10) for a in np.linspace(3.5,5.6,8)]+[(x+math.cos(a)*r*.46-r*.12,y+math.sin(a)*r*.10-r*.08) for a in np.linspace(5.6,3.5,8)],'#4a3a6a',0,True,.8); sobre(b,p.arr(0),k)
  return f
def si(cond,*c_): return lambda b:[f(b) for f in c_] if cond else None
# ───────── a dibujar ─────────
def usos():
  """El formato de cada viñeta lo decide la página donde sale: así siempre llena su cuadro."""
  L=dict(g='G',d='DD',ab='AB',ba='BA',t='BBB',i='DRR',e='RRD',c='RRRR'); o={}; pr='GADRB'
  for f in glob.glob(f'{RAIZ}/src/features/story/guiones/**/*.txt',recursive=True):
    for a,ps in re.findall(r'^\[pagina (\w+) ([^\]]+)\]',open(f).read(),re.M):
      for q,fo in zip(ps.split(),L[a]): o[q]=min(o.get(q,fo),fo,key=pr.index)
  return o
USOS=usos()
HECHAS={}
def V(nombre,forma,*capas,cx=800,cy=450,vi=.28): HECHAS[nombre]=(forma,capas,cx,cy,vi)
def dibuja(cron,nombre):
  forma,capas,cx,cy,vi=HECHAS[nombre]; w,h,k=FORMATO[USOS.get(f'{cron}/{nombre}',forma)]; b=np.zeros((H,W,3),F); pon('nada')
  for f in capas: f(b)
  x=int(np.clip(cx-w/2,0,W-w)); y=int(np.clip(cy-h/2,0,H-h)); q=b[y:y+h,x:x+w]; Y,X_=np.mgrid[0:h,0:w].astype(F); d=np.hypot((X_-w/2)/(w*.62),(Y-h*.46)/(h*.68)); q=q*(1-vi*ss(.62,1.35,d))[...,None]; q=q*(.975+.05*ruido(w,h,3,77,2))[...,None]; q=(np.clip(q,0,1)*255+.5).astype(np.uint8)
  if k!=1: q=cv2.resize(q,None,fx=k,fy=k,interpolation=cv2.INTER_AREA)
  os.makedirs(f'{SALV}/{cron}',exist_ok=True); cv2.imwrite(f'{SALV}/{cron}/{nombre}.webp',q,[cv2.IMWRITE_WEBP_QUALITY,80])
def carga(cron): HECHAS.clear(); importlib.import_module(f'historieta.{cron}'); return dict(HECHAS)
def hoja(cron,nombres=None,sal=None,col=4,w=620,falta=False):
  C=[]; N=nombres or list(carga(cron))
  for n in N:
    f=f'{SALV}/{cron}/{n}.webp'
    if not os.path.exists(f): continue
    im=cv2.imread(f); h=int(w*.5625); k=min(w/im.shape[1],h/im.shape[0]); im=cv2.resize(im,None,fx=k,fy=k,interpolation=cv2.INTER_AREA); t=np.zeros((h+24,w,3),np.uint8); x=(w-im.shape[1])//2; t[24:24+im.shape[0],x:x+im.shape[1]]=im; cv2.putText(t,n,(6,18),0,.6,(255,255,255),1); C.append(t)
  while len(C)%col: C.append(np.zeros_like(C[0]))
  sal=sal or f'/tmp/sec/h-{cron}.jpg'; cv2.imwrite(sal,np.vstack([np.hstack(C[i:i+col]) for i in range(0,len(C),col)]),[1,84]); print(sal,len(C))
def _una(t): 
  cron,n=t; carga(cron) if not HECHAS or n not in HECHAS else None
  try: dibuja(cron,n); return n,os.path.getsize(f'{SALV}/{cron}/{n}.webp')//1024
  except Exception as e: import traceback; return n,traceback.format_exc()[-500:]
if __name__=='__main__':
  sys.modules['vinetas']=sys.modules['__main__']; a=sys.argv[1:]
  if a[0]=='hoja': hoja(a[1],a[2:] or None); sys.exit()
  T=carga(a[0]); import struct
  def mide(f):
    im=cv2.imread(f); return (im.shape[1],im.shape[0]) if im is not None else None
  def mal(n): f=f'{SALV}/{a[0]}/{n}.webp'; w,h,k=FORMATO[USOS.get(f'{a[0]}/{n}',T[n][0])]; m=mide(f); return m is None or abs(m[0]-w*k)>3 or abs(m[1]-h*k)>3
  N=[n for n in T if (any(re.fullmatch(p,n) for p in a[1:]) if a[1:] else mal(n))]
  from concurrent.futures import ProcessPoolExecutor
  with ProcessPoolExecutor(2) as p: [print(*r,flush=True) for r in p.map(_una,[(a[0],n) for n in N])]
