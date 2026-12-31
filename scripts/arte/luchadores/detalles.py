"""Cicatrices y bigotes a pincel: pocas líneas, puestas a propósito, sobre la cara ya terminada."""
import numpy as np, math
from anat import V,curva
from gestos import superficie
PIEL=dict(perro=(.58,.52,.86),oso=(.60,.66,.90),tigre=(.74,.80,.97),panda=(.60,.56,.86),mono=(.44,.42,.80),cuervo=(.70,.60,.86),pulpo=(.62,.86,.74),rana=(.74,.80,.97))
# puntos en coordenadas de la cabeza (x: lado de cámara, y: arriba, z: al frente) y grosor
CIC=dict(
 perro=[([(.052,.100,.06),(.060,.072,.09),(.062,.050,.10)],.0030),([(.040,.004,.15),(.048,-.022,.15),(.052,-.052,.15)],.0030)],
 oso=[([(.040,.108,.05),(.050,.080,.08),(.058,.052,.10)],.0040),([(.066,.012,.10),(.072,-.010,.10),(.074,-.034,.09)],.0034)],
 tigre=[([(.030,.092,.06),(.044,.054,.10),(.056,.030,.10)],.0040),([(.062,-.002,.10),(.070,-.026,.09),(.074,-.050,.08)],.0036),([(.056,.090,.05),(.068,.056,.08),(.076,.030,.08)],.0030),([(.080,.000,.08),(.086,-.022,.07),(.088,-.040,.06)],.0026)],
 panda=[([(.046,.096,.06),(.056,.070,.08),(.062,.048,.09)],.0038),([(.074,.004,.09),(.082,-.022,.08),(.086,-.048,.07)],.0036)],
 mono=[([(-.030,.062,.10),(.000,.040,.11),(.024,.020,.12),(.044,-.012,.11)],.0032)],
 pulpo=[([(.034,.100,.06),(.046,.070,.09),(.054,.046,.10)],.0040),([(.062,-.014,.09),(.068,-.034,.09),(.070,-.054,.08)],.0036)],
 rana=[([(.088,.040,.09),(.094,.010,.10),(.096,-.018,.11)],.0036)],
 cuervo=[([(.070,.010,.06),(.074,-.012,.06),(.072,-.036,.05)],.0032)])
BIG=dict(tigre=([(.046,-.040,.158),(.098,-.034,.160),(.158,-.050,.125)],.011,.0026),gato=([(.030,-.038,.106),(.074,-.037,.110),(.118,-.049,.090)],.010,.0012))
def cara(e,n,H,R):
  X,Y,Z=R.T; s=e.sh; q=e.q; g0,g1=e.gcab; FUERA={'tela','casco','paja','cordel','bambu','hoja','mono_','soga','oro','cresta','diente'}; hd=np.array([p for p in e.p if g0<=p[1]<=g1 and p[4]==0 and e.mats[int(p[3])]['n'] not in FUERA],np.float64); e.trazos=getattr(e,'trazos',[])
  for P,w in CIC.get(n,()):
    Q=superficie(hd,[q(*p)+Z*.02*s for p in(P[0],P[len(P)//2],P[-1])],-Z); Q=curva([Q[0],Q[1]*.45+(Q[0]+Q[2])*.275,Q[2]],12); T=[p+Z*(.0025+.010*math.sin(math.pi*i/(len(Q)-1)))*s for i,p in enumerate(Q)]; w*=s
    e.trazos.append((T,[w*.25,w*1.5,w*1.7,w*1.3,w*.10],(.10,.07,.10))); e.trazos.append((T,[w*.08,w*.85,w,w*.7,w*.02],PIEL[n]))
  if n in BIG:
    P,dy,w=BIG[n]
    for a in(-1,1):
      for i in range(3): e.trazos.append((curva([q(x*a,y-dy*i*(.6+.7*k),z) for k,(x,y,z) in enumerate(P)],12),[w*s,w*s*.8,w*s*.10],(.86,.80,.84) if n=='gato' else (.09,.06,.07)))
def boca_cerrada(e,n):
  """Con la boca cerrada solo asoman los colmillos de arriba."""
  if n not in('oso','tigre','perro','mono'): return
  g0,g1=e.gcab; I=e.info['diente']; Y=e.q(0,1,0)-e.q(0,0,0); Y/=np.linalg.norm(Y); L=[p for p in e.p if g0<=p[1]<=g1 and p[3]==I]; quita=set(); col=[]
  for p in L:
    if p[0]==0:
      d=(np.float64(p[11:14])-np.float64(p[8:11]))@Y
      if d<-.024*e.sh and p[15]<.0022*e.sh+1e-6: col.append(p); continue
    quita.add(id(p))
  for p in col: a,b=np.float64(p[8:11]),np.float64(p[11:14]); b=a+(b-a)*.74; p[11:14]=list(b); p[14]*=1.18; c=(a+b)/2; p[26:29]=list(c)
  e.p=[p for p in e.p if id(p) not in quita]
