"""Lleva al juego lo que dibuja el motor de arte: fotogramas, mapas, láminas, pedazos y medidas."""
import os, tempfile
import json,os,sys,shutil,glob,math,base64
import numpy as np,cv2
from PIL import Image
ORI=os.environ.get('JUEGO',os.path.join(os.path.dirname(os.path.abspath(__file__)),'luchadores','juego')); RA=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..'); AS=f'{RA}/src/assets'; PA=f'{RA}/public/arte'; DI=f'{RA}/src/features/animation/dibujos'; PPU=290
TALLA=dict(gato=1.16,caballo=1.15,ajolote=1.16,perro=1.18,cuervo=1.17,panda=1.17,oso=1.22,mono=1.17,tigre=1.20,pulpo=1.17,rana=1.17)
IDS=list(TALLA); FONDOS=dict(normal=('#e8eef5','#4f86b5'),aereo=('#7ac4e8','#1c4a7a'),agarre=('#d9c8ff','#5b3a9c'),remate=('#ffee5a','#e0243c'),especial=('#9fe8ff','#1f4fd0'),super=('#ffc4e2','#c81f5a'),definitivo=('#fff6a0','#6a2fd8'),oculto=('#ff6a5a','#3a0f1c'),base=('#f2ead8','#8d8aa8'),fatality=('#e8545a','#2a0c18'))
TIPO=lambda k:'definitivo' if k=='ult' else k if k in('super','oculto') else 'especial' if k[:2]=='sp' else 'remate' if k[:3]=='end' else 'agarre' if k[:5]=='throw' else 'aereo' if k in('ap','ak') else 'normal' if k in('lp','hp','lk','hk','fhp','bhp','fhk','bhk','dlp','dhp','dlk','dhk') else 'base'
hexa=lambda h:np.float32([int(h[i:i+2],16) for i in(5,3,1)])
def rayos(a,b,W,H,sem):
  r=np.random.default_rng(sem); yy,xx=np.mgrid[0:H,0:W].astype(np.float32); an=np.arctan2(yy/H-.45,xx/W-.6); d=np.hypot(yy/H-.45,xx/W-.6); ru=cv2.resize(r.random((1,40)).astype(np.float32),(720,1),interpolation=cv2.INTER_LINEAR)[0]; ra=ru[((an+math.pi)/6.2832*719).astype(int)]; v=np.clip((d-.08-.34*ra)/.05,0,1)[...,None]; w=np.clip((d-.34-.30*ra[:,::-1])/.04,0,1)[...,None]; im=hexa(a)*(1-v)+hexa(b)*v; return im*(1-.5*w)
def pega(im,f,x,y,k,op=1.):
  a=cv2.imread(f,-1); a=cv2.resize(a,None,fx=k,fy=k,interpolation=cv2.INTER_AREA); h,w=a.shape[:2]; H,W=im.shape[:2]; x,y=int(round(x)),int(round(y)); x0,y0,x1,y1=max(0,x),max(0,y),min(W,x+w),min(H,y+h)
  if x1<=x0 or y1<=y0: return
  s=a[y0-y:y1-y,x0-x:x1-x].astype(np.float32); al=s[...,3:]/255*op; im[y0:y1,x0:x1,:3]=im[y0:y1,x0:x1,:3]*(1-al)+s[...,:3]*al
  if im.shape[2]==4: im[y0:y1,x0:x1,3:]=np.maximum(im[y0:y1,x0:x1,3:],al*255)
def cuadro(im,n,D,fr,W,H,vista,x0=0):
  """Coloca un fotograma en un recuadro de `vista` = (centro x, centro y, alto en unidades)."""
  t,i,x,y,rot=fr; m=D['imgs'][i]['m']; k=H/vista[2]/PPU; px=x0+W/2+(x-vista[0])*H/vista[2]-m[2]*k; py=H/2-(y-vista[1])*H/vista[2]-(m[1]-m[3])*k; f=f'{ORI}/{n}/cuadros/{i}.webp'
  if abs(rot%360)>4:
    a=cv2.imread(f,-1).astype(np.float32); a[...,:3]*=a[...,3:]/255; h,w=a.shape[:2]; c=(m[2],h-m[3]-.98*PPU); L=int(math.hypot(h,w)*1.1); M=cv2.getRotationMatrix2D(c,rot,1); M[:,2]+=(L/2-c[0],L/2-c[1]); b=cv2.warpAffine(a,M,(L,L)); b[...,:3]/=np.maximum(b[...,3:]/255,1e-3); g=os.path.join(tempfile.gettempdir(),'_rot.png'); cv2.imwrite(g,b.clip(0,255).astype(np.uint8)); cx=x0+W/2+(x-vista[0])*H/vista[2]; cy=H/2-(y+.98-vista[1])*H/vista[2]; sub=im[:,x0:x0+W]; pega(sub,g,cx-x0-L/2*k,cy-L/2*k,k); return
  sub=im[:,x0:x0+W]; pega(sub,f,px-x0,py,k)
def en(c,t):
  o=c['f'][0]
  for q in c['f']:
    if q[0]<=t+1e-6: o=q
  return o
def lee(f):   # los gestos de la historia no llevan la capa de abajo
  return open(f,'rb').read() if os.path.exists(f) or not('/bajo/' in f or '/luz/' in f or '/volumen/' in f) else b''
ESCENA={'victory','taunt','intro','derrota','headless','maimed','fat1','fat2','habla','habla-e','habla-t','habla-f','rie','sorpresa','piensa','pena','amor','harto','llora','presume','zukon'}
def tomo(k):
  """0 = se ve en cualquier pelea, 1 = golpes, 2 = escenas."""
  return 2 if k in ESCENA else 0 if k.split('-')[0] in('idle','walk','crouch','jump','land','dash','block','hit','launched','down','getup','dizzy','held','folded','kneel','whirl','charge','gaze','run','v','r') else 1
def caras(n):
  """Las caras que hablan: 16 emociones por 5 bocas en un solo archivo que la historia pide cuando le toca a ese personaje."""
  M=json.load(open(f'{ORI}/{n}/caras.json')); ind={}; bol=[]
  for em,L in M.items():
    q=[open(f'{ORI}/{n}/caras/{em}-{i}.webp','rb').read() for i in range(5)]; bol+=q; ind[em]=dict(s=[len(b) for b in q],o=L[0]['o'],b=L[0]['b'],h=L[0]['h'])
  open(f'{PA}/caras-{n}.js','w').write(f'__caras("{n}",{json.dumps(ind,separators=(",",":"))},"'+base64.b64encode(b''.join(bol)).decode()+'");\n')
def personaje(n):
  D=json.load(open(f'{ORI}/{n}/datos.json')); ta=TALLA[n]; imgs=[]
  for im in D['imgs']: imgs.append(dict(m=im['m'],z=[v if v==999 else round(v/PPU*100) for v in im['z']],c=[round(v*ta) if j%4==2 else round(v) if j%4==3 else round(v/PPU*100) for j,v in enumerate(im['c'])]))
  # los fotogramas viajan en tres tomos por personaje: lo de siempre, sus golpes, y sus escenas con los huesos; lo que hace falta para verlo en otro color va aparte. Mismo orden que src/shared/lib/arte.ts
  os.makedirs(PA,exist_ok=True); [os.remove(f) for f in glob.glob(f'{PA}/{n}.js')+glob.glob(f'{PA}/{n}-*.js')]
  B={k:[lee(f'{ORI}/{n}/{k}/{i}.webp') for i in (range(len(imgs)) if k not in('huesos','rotos') else D['huesos'])] for k in('cuadros','zonas','volumen','bajo','huesos','rotos','tonos','luz')}; paq={k:[len(b) for b in q] for k,q in B.items()}; tomos=[2]*len(imgs)
  for t in(1,0):
    for k,c in D['clips'].items():
      if tomo(k)==t:
        for q in c['f']: tomos[q[1]]=t
  libros={f'{n}-{t+1}':[b for k in('cuadros','zonas','volumen','bajo') for b,g in zip(B[k],tomos) if g==t]+(B['huesos']+B['rotos'] if t==2 else []) for t in range(3)}; libros[f'{n}-tintes']=B['tonos']+B['luz']
  for nom,bol in libros.items(): open(f'{PA}/{nom}.js','w').write(f'__arte("{nom}","'+base64.b64encode(b''.join(bol)).decode()+'");\n')
  json.dump(dict(imgs=imgs,clips=D['clips'],huesos=D['huesos'],paquete=paq,tomos=tomos),open(f'{DI}/{n}.json','w'),separators=(',',':')); d=f'{AS}/{n}'; shutil.rmtree(d,ignore_errors=True)
  for k in('laminas','pedazos','primeros'): shutil.copytree(f'{ORI}/{n}/{k}',f'{d}/{k}')
  caras(n)
  for f in glob.glob(f'{ORI}/{n}/*.webp'): shutil.copy(f,d)
  os.makedirs(f'{d}/iconos')
  for k,c in D['clips'].items():
    if k in('idle-b','idle-c','idle-f','idle-a','idle-m','gaze','whirl','headless','maimed','hit-belly','hit-arm','hit-leg','held','folded','kneel','hit-neck','cubre','cubre2','fat1','fat2','charge','intro'): continue
    fin=3. if c['m'] else 1.; fr=en(c,1.02 if c['m'] else .42); a,b=FONDOS[TIPO(k)]; im=rayos(a,b,128,128,len(n)*31+len(k)*7); vx,vy=fr[2]+.30,1.08+fr[3]*.6; cuadro(im,n,D,fr,128,128,(vx,vy,2.55)); cv2.imwrite(f'{d}/iconos/{k}.webp',im.clip(0,255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,84])
  for k,o in(('fatal1','fat1'),('fatal2','fat2')): a,b=FONDOS['fatality']; im=rayos(a,b,128,128,len(n)*9+len(o)); c=D['clips'][o]; cuadro(im,n,D,en(c,.40),128,128,(.30,1.1,2.4)); cv2.imwrite(f'{d}/iconos/{k}.webp',im.clip(0,255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,84])
if __name__=='__main__':
  ids=sys.argv[1].split(',') if len(sys.argv)>1 else IDS; M=json.load(open(f'{ORI}/medidas.json')); os.makedirs(f'{DI}/pedazos',exist_ok=True); os.makedirs(f'{DI}/laminas',exist_ok=True)
  for n in ids: personaje(n); json.dump(M['pedazos'][n],open(f'{DI}/pedazos/{n}.json','w'),separators=(',',':')); print(n)
  json.dump(M['laminas'],open(f'{DI}/laminas/medidas.json','w'),separators=(',',':')); json.dump(M['visceras']['visceras'],open(f'{DI}/pedazos/visceras.json','w'),separators=(',',':')); shutil.rmtree(f'{AS}/visceras',ignore_errors=True); shutil.copytree(f'{ORI}/visceras',f'{AS}/visceras')
  if os.path.isdir(f'{ORI}/siluetas'): shutil.rmtree(f'{AS}/siluetas',ignore_errors=True); shutil.copytree(f'{ORI}/siluetas',f'{AS}/siluetas',ignore=shutil.ignore_patterns('*.json'))
  if os.path.exists(f'{ORI}/efectos/medidas.json'):
    shutil.rmtree(f'{AS}/efectos',ignore_errors=True); shutil.copytree(f'{ORI}/efectos',f'{AS}/efectos',ignore=shutil.ignore_patterns('*.json')); shutil.copy(f'{ORI}/efectos/medidas.json',f'{RA}/src/features/rendering/objetos.json')
