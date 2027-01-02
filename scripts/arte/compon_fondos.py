"""Coloca público (dos filas que saltan) y utilería dibujada delante de cada escenario entintado. Después hay que correr cobertura.py: si no, el juego recorta lo que se salga del dibujo anterior."""
import os,sys,json,glob,cv2,numpy as np
from entinta_fondos import E,G,W,H,RA,ruido
F=np.float32; ART=os.environ.get('ARTE',os.path.join(os.path.dirname(os.path.abspath(__file__)),'luchadores','juego','fondos')); SAL=os.environ.get('SALIDA',f'{RA}/src/assets/escenarios')
ESC=1.25; ANCHO=int(W*ESC)  # el público y los objetos se guardan a 3840 px
# público: línea de los pies y tramos ocupados
PUB={'arena':(728,[(0,3072)]),'bangkok':(734,[(0,3072)]),'gimnasio':(714,[(40,1040),(1960,3030)]),'palestra':(704,[(0,1040),(1990,3072)]),'roda':(716,[(0,1040),(2030,3072)]),'tatami':(708,[(0,900),(2080,3072)])}
# utilería: (cuál, x, tamaño, dy); el suelo de los objetos queda detrás de los peleadores
UT={'dojang':[(0,610,.60,0),(1,2560,.52,0)],'bangkok':[(0,452,.58,0),(1,2620,.58,0)],'templo':[(0,905,.50,0)],'estepa':[(0,1130,.54,0),(1,2130,.54,0)],'gimnasio':[(0,640,.62,0),(1,2570,.58,0)],'tatami':[(0,1000,.62,0),(1,2010,.62,0)],'palestra':[(0,520,.62,0),(1,2560,.62,0)],'roda':[(0,560,.66,0),(1,2560,.60,0)],'arrozal':[(0,1010,.48,0),(1,2280,.62,0)],'arena':[(0,452,.58,0),(1,2620,.58,0)],'abismo':[(0,690,.62,0),(1,2440,.66,0)],'bosque':[(0,740,.60,0),(1,2330,.62,0)],'muelle':[(0,650,.60,0),(1,2490,.62,0)]}
VALLA={'gimnasio':'madera','tatami':'madera','palestra':'piedra','roda':'color'}
MG=1.6 # a cuánto más grande está dibujado el público
CUERDA={'bangkok':((200,212,220),(150,62,24),(200,212,220)),'arena':((200,212,220),(36,28,170),(200,212,220))}
def lee(f): a=cv2.imread(f,-1).astype(F)/255; return a
def gradua(im,n,claro=1.,mezcla=.35):
  """Baña el dibujo con la luz del lugar."""
  c=E[n]; fr,ca=[F(c[k])[::-1]/255 for k in('fr','ca')]; l=(im[...,:3]@F([.114,.587,.299]))[...,None]; x=im[...,:3]*(1-mezcla)+(fr*.9*(1-l)+ca*l)*l*mezcla*1.15; o=im.copy(); o[...,:3]=np.clip(x*claro*(.62+.38*c['osc']),0,1); return o
def pega(L,im,x,y):
  """Pega im (BGRA) en L (premultiplicado) con la esquina superior izquierda en x,y."""
  h,w=im.shape[:2]; x,y=int(round(x)),int(round(y)); x0,y0,x1,y1=max(0,x),max(0,y),min(L.shape[1],x+w),min(L.shape[0],y+h)
  if x1<=x0 or y1<=y0: return
  p=im[y0-y:y1-y,x0-x:x1-x]; a=p[...,3:]; d=L[y0:y1,x0:x1]; d[...,:3]=d[...,:3]*(1-a)+p[...,:3]*a; d[...,3:]=d[...,3:]*(1-a)+a
def esc(im,k): p=im.copy(); p[...,:3]*=p[...,3:]; p=cv2.resize(p,None,fx=k,fy=k,interpolation=cv2.INTER_AREA); p[...,:3]/=np.maximum(p[...,3:],1e-3); return np.clip(p,0,1)
def guarda(L,f): o=L.copy(); o[...,:3]/=np.maximum(o[...,3:],1e-3); cv2.imwrite(f,(np.clip(o,0,1)*255+.5).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,80])
def tono(im,d,s,v):
  """Varía un poco el pelaje y la ropa: el mismo vecino no sale idéntico dos veces."""
  h=cv2.cvtColor(im[...,:3],cv2.COLOR_BGR2HSV); h[...,0]=(h[...,0]+d)%360; h[...,1]*=s; h[...,2]*=v; o=im.copy(); o[...,:3]=cv2.cvtColor(h,cv2.COLOR_HSV2BGR); return o
def neon(L):
  """La noche de Bangkok: sombras moradas y la orilla encendida por los letreros, rosa a la izquierda, ámbar al centro y cian a la derecha."""
  a=L[...,3]; l=(L[...,:3]@F([.114,.587,.299]))[...,None]; c=L[...,:3]*.74+l*F([.62,.24,.46])*.46; x=np.linspace(0,1,L.shape[1]); col=np.stack([np.interp(x,[0,.12,.5,.76,1],[v/255 for v in q]) for q in((170,150,110,255,255),(90,120,170,206,206),(255,255,255,110,90))],1).astype(F)
  d=np.zeros_like(a)
  for dx,dy in((0,7),(6,4),(-6,4)): d=np.maximum(d,a-cv2.warpAffine(a,F([[1,0,dx],[0,1,dy]]),(a.shape[1],a.shape[0])))
  d=(G(np.clip(d,0,1),1.6)*a)[...,None]; o=L.copy(); o[...,:3]=np.clip(c*(1-d*.75)+col[None]*d*.8,0,1)*(a[...,None]>0); o[...,:3]=np.minimum(o[...,:3],a[...,None]); return o
def publico(n):
  y,tr=PUB[n]; r=np.random.default_rng(len(n)*13+ord(n[0])); g=[lee(f) for f in sorted(glob.glob(f'{ART}/gente-*.png'))]; ult=[]
  for fila,cap in enumerate(('a','b')):
    L=np.zeros((int(H*ESC),ANCHO,4),F); k=(.60 if fila==0 else .72)*ESC/MG; base=(y-34*(1-fila))*ESC
    for a,b in tr:
      x=a+r.uniform(-30,40)+(48 if fila else 0)
      while x<b-40:
        i=int(r.integers(len(g)))
        while i//3 in ult[-3:]: i=int(r.integers(len(g)))
        ult.append(i//3); im=esc(tono(g[i],r.uniform(-10,10),r.uniform(.70,1.),r.uniform(.85,1.05)),k*r.uniform(.92,1.08)); im=im[:,::-1] if r.random()<.5 else im; im=gradua(im,n,.60 if fila==0 else .80,.34 if fila==0 else .22); pega(L,im,x*ESC-im.shape[1]/2,base-im.shape[0]+r.uniform(2,16)); x+=r.uniform(86,120)
    guarda(neon(L) if n=='bangkok' else L,f'{SAL}/{n}-publico-{cap}.webp')
def cuerda(L,p,q,col,g=8.5):
  n=60; t=np.linspace(0,1,n); x=p[0]+(q[0]-p[0])*t; y=p[1]+(q[1]-p[1])*t+np.sin(np.pi*t)*10*ESC; P=(np.stack([x,y],1)*16).astype(np.int32)
  def tira(c,w,dy=0):
    m=np.zeros(L.shape[:2],np.uint8); cv2.polylines(m,[P+[0,int(dy*16)]],False,255,int(w),cv2.LINE_AA,4); a=m.astype(F)[...,None]/255; L[...,:3]=L[...,:3]*(1-a)+F(c)/255*a; L[...,3:]=L[...,3:]*(1-a)+a
  tira((14,8,10),g+6*ESC); tira(col,g); tira([c*.55 for c in col],3.6*ESC,g*.28); tira([min(255,c*1.25+20) for c in col],2.4*ESC,-g*.24)
def utiles(n):
  inf=json.load(open(f'{ART}/util.json')).get(n) if os.path.exists(f'{ART}/util.json') else None; suelo=(E[n]['suelo']*H+34)*ESC; L=np.zeros((int(H*ESC),ANCHO,4),F); S=np.zeros(L.shape[:2],F); po=[]
  for (i,x,k,dy) in UT[n]:
    im=lee(f'{ART}/util-{n}-{i}.png'); v=inf[i][2]; im=gradua(esc(im,k*ESC),n,.86,.24); h,w=im.shape[:2]; colg=v<0; x*=ESC
    if colg: cv2.line(L,(int(x),0),(int(x),int(suelo+v*k*ESC-h+4)),(.05,.04,.05,1.),int(4*ESC),cv2.LINE_AA)
    py=suelo+min(v,30)*k*ESC-h if not colg else suelo+v*k*ESC-h
    if not colg: a=np.where(im[int(h*.86):,:,3].max(0)>.5)[0]; cv2.ellipse(S,(int(x-w/2+(a[0]+a[-1])/2),int(suelo+2)),(int((a[-1]-a[0])*.56),int(11*ESC)),0,0,360,.62,-1,cv2.LINE_AA)
    else: cv2.ellipse(S,(int(x),int(suelo+6)),(int(w*.6),int(9*ESC)),0,0,360,.45,-1,cv2.LINE_AA)
    po.append((im,x-w/2,py,k))
  if n in VALLA:
    v=gradua(esc(lee(f'{ART}/valla-{VALLA[n]}.png'),.58*ESC),n,.80,.26); r=np.random.default_rng(4)
    for a,b in PUB[n][1]:
      x=a*ESC-8
      while x<b*ESC-20: q=v[:,:min(v.shape[1],int(b*ESC+10-x))]; po.append((q,x,suelo-v.shape[0]+9,1)); x+=v.shape[1]-2
      cv2.rectangle(S,(int(a*ESC),int(suelo-2)),(int(b*ESC),int(suelo+7)),.55,-1)
    po.sort(key=lambda t:t[3]!=1)
  S=G(S,4*ESC); L[...,3]=np.maximum(L[...,3],S); L[...,:3]+=(F([.05,.03,.04])*S[...,None])*(L[...,3:]<=S[...,None]+1e-3)
  if n in CUERDA:
    k=UT[n][0][2]; pp=300*k*ESC
    for j,(yy,c) in enumerate(zip((.55,.90,1.25),CUERDA[n])): xa,xb=UT[n][0][1]*ESC,UT[n][1][1]*ESC; Y=suelo-yy*pp; [cuerda(L,p,q,[v*.86 for v in c],13*ESC) for p,q in(((xa,Y),(xb,Y)),((-40,Y+6),(xa,Y)),((xb,Y),(ANCHO+40,Y+6)))]
  for im,x,y,k in po: pega(L,im,x,y)
  guarda(L,f'{SAL}/{n}-util.webp')
if __name__=='__main__':
  for n in (sys.argv[1].split(',') if len(sys.argv)>1 else E):
    if n in PUB: publico(n)
    if 'publico' not in sys.argv[2:]: utiles(n)   # `compon_fondos.py arena,roda publico` no toca la utilería
