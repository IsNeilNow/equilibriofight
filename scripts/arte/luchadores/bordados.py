"""Lo que hace única a cada prenda: materiales, franjas, trenzas y bordados sacados de las hojas originales."""
import numpy as np, math
from anat import *; import estampa as S
def mat(e,n,col=None,**k):
  if n in e.info: m=e.mats[e.info[n]]; m.update(k); m['col']=col or m['col']
def grupos(e,*ms):
  """Grupos hechos sobre todo de esos materiales."""
  I={e.info[m] for m in ms if m in e.info}; return sorted({int(p[1]) for p in e.p if p[3] in I and p[4]==0})
def cerca(e,gs,P):
  """De varios grupos, el que queda más cerca de un punto."""
  P=np.float64(P); c={g:np.mean([p[26:29] for p in e.p if int(p[1])==g and p[4]==0],0) for g in gs}; return min(c,key=lambda g:np.linalg.norm(c[g]-P)) if c else None
def bajo(e,L,i,largo):
  """En qué punto del muslo termina la tela, contando lo que la movió la física."""
  o=getattr(e,'obajo',[V(0,0,0)]*2)[i]; d=np.float64(L[1])-np.float64(L[0]); n=np.linalg.norm(d); return largo+float(np.dot(o,d/n))/n
def perro(e,f):
  mat(e,'negro',(47,39,38),brillo=.46); mat(e,'fuego',(46,84,158)); mat(e,'guante',(34,20,190),brillo=1.15); mat(e,'short',(36,22,182),brillo=.55,seda=1.); mat(e,'franja',(224,230,234),brillo=.2); mat(e,'bota',(38,31,32),brillo=.95); mat(e,'cuero',(30,40,66),brillo=.7)
  g=e.gpa; e.eje_tela=[]; W='#f3efe6'; R='#c4182a'
  for i,(L,s,O) in enumerate(((f.Ln,1,f.Lf),(f.Lf,-1,f.Ln))):
    H,K=np.float64(L[0]),np.float64(L[1]); ot=(O[0],O[1]); la=f.Rp[:,0]*s; b=bajo(e,L,i,.62)
    S.franja(e,g,H,K,la,.40,W,mats=['short'],otro=ot); S.franja(e,g,H,K,la,.13,R,mats=['short'],otro=ot); S.faja(e,g,H,K,b-.055,b+.3,S.liso,{1:W},mats=['short'],otro=ot)
  for A_ in((f.Ln,f.Lf)): e.eje_tela.append((np.float64(A_[0]),np.float64(A_[1]),g))
  ay=f.Rp[:,1]; c=np.float64(f.Pe)+ay*.085; gp=getattr(e,'gcin',None)
  if gp: S.faja(e,gp,c-ay*.028,c+ay*.028,0,1,S.elastico,{0:'#b9b2ae',1:None},n=1,frente=f.Rp[:,2])
  # guantes: puño blanco con dos vivos rojos; botas: vuelta blanca y franja
  for A in(f.An,f.Af):
    gp=cerca(e,[x for x in grupos(e,'franja') if x!=g],A[2]); d=u(np.float64(A[3])-np.float64(A[2])); c=np.float64(A[2])-d*.053
    if gp: S.faja(e,gp,c-d*.030,c+d*.030,.36,.64,S.liso,{1:R})
  for L in(f.Ln,f.Lf):
    gb=cerca(e,grupos(e,'bota'),L[2])
    if gb: K,A=np.float64(L[1]),np.float64(L[2]); d=u(K-A); S.faja(e,gb,A,A+d*.17,.80,1.2,S.liso,{1:W},mats=['bota'],radio=.105); S.faja(e,gb,A,A+d*.17,.60,.70,S.liso,{1:R},mats=['bota'],radio=.105)
def cuervo(e,f):
  mat(e,'piel',(54,36,28),brillo=.42); mat(e,'pluma',(54,36,28),brillo=.42); mat(e,'pico',(50,46,48),brillo=1.1); mat(e,'short',(20,13,13),brillo=.7,seda=1.); mat(e,'oro',(48,158,226),brillo=.9); mat(e,'tela',(34,22,178),brillo=.2); mat(e,'pata',(60,58,62),brillo=.8); mat(e,'una',(28,26,30),brillo=1.); mat(e,'cuerda',(158,188,206))
  g=e.gpa; O_='#f0b73a'; N_='#17151c'; e.eje_tela=[]
  for i,(L,s,O) in enumerate(((f.Ln,1,f.Lf),(f.Lf,-1,f.Ln))):
    H,K=np.float64(L[0]),np.float64(L[1]); ot=(O[0],O[1]); b=bajo(e,L,i,.62); la=f.Rp[:,0]*s
    for ce in(-.23,.23): S.franja(e,g,H,K,la,.055,O_,mats=['short','oro'],otro=ot,centro=ce)
    S.faja(e,g,H,K,b-.235,b+.30,lambda x,y:np.full_like(x,0),{0:N_},mats=['short','oro'],otro=ot); S.faja(e,g,H,K,b-.235,b-.005,S.llama,{0:None,1:O_,'orilla':O_},n=11,mats=['short','oro'],orilla=.13,otro=ot,brillo=.8)
    e.eje_tela.append((H,K,g))
  if getattr(e,'dia',None): c,ax,z=e.dia; S.faja(e,e.gdia,c-ax*.030,c+ax*.030,.0,1.,S.mongkol,{1:'#d3202c',0:'#8e1020',-1:'#3c0710',2:'#f4bd3e',3:'#8a4d10'},n=15,frente=z)
  for gc,P in getattr(e,'cordones',()):
    for a,b in zip(P[:-1:2],P[2::2]): S.faja(e,gc,a,b,-.02,1.02,lambda x,y:S.trenza(y*2.2+x*.5,np.full_like(y,.5)),{1:'#d3202c',0:'#8e1020',-1:'#3c0710'},n=2)
  for A,ga in((f.An,f.gan),(f.Af,f.gaf)):
    a,b=np.float64(A[0]),np.float64(A[1]); S.faja(e,ga,a,b,.52,.68,S.trenza,{1:'#d3202c',0:'#f0b73a',-1:'#3c0710'},n=10,mats=['tela','oro'])
  # patas: placas de escama, de la canilla a los dedos
  for L,gx in((f.Ln,f.gln),(f.Lf,f.glf)):
    A,T=np.float64(L[2]),np.float64(L[3]); gs_=[x for x in grupos(e,'pata')]; gp_=sorted(gs_,key=lambda x:np.linalg.norm(np.mean([p[26:29] for p in e.p if int(p[1])==x and p[4]==0],0)-(A*.4+T*.6)))[:1]
    for x in gp_: S.faja(e,x,A-(T-A)*.1,T+(T-A)*.9,0,1,S.escama,{0:'#2b2a30',1:None},n=3,mats=['pata'])
  # pretina: cinto dorado con el mismo hilo
  gp=getattr(e,'gcin',None)
  if gp: ay=f.Rp[:,1]; c=np.float64(f.Pe)+ay*.10; S.faja(e,gp,c-ay*.028,c+ay*.028,0,1,S.trenza,{1:'#f0b73a',0:'#b9791c',-1:'#4a2a08'},n=26,frente=f.Rp[:,2])
def _frente(d):
  """Hacia dónde mira, desde la prenda, quien ve la pantalla."""
  d=u(np.float64(d)); n=V(0,0,1)-d*d[2]; return u(n) if np.linalg.norm(n)>.12 else u(np.cross(d,V(1,0,0)))
def _belt(e,mat_,motivo,cols,n=1,frente=None,alto=.027):
  """Pinta la vuelta del cinto; las puntas se pintan cuando la física las cuelga."""
  for g1,g2,C,m in getattr(e,'nudos',[]):
    if m==mat_: ay=getattr(e,'_ay',V(0,1,0)); S.faja(e,g1,C-ay*alto,C+ay*alto,0,1,motivo,cols,n=n,frente=frente if frente is not None else V(0,0,1))
def _hilo(e,g,A,B,ts,col,mats,an=.012,otro=None,n=30):
  for t in ts: S.faja(e,g,A,B,t-an,t+an,S.puntada,{1:col},n=n,mats=mats,otro=otro)
ROJO,BLANCO,ORO,TINTA='#d3202c','#f3efe6','#f0b73a','#17151c'
def gato(e,f):
  mat(e,'negro',(32,21,24),brillo=.42); mat(e,'oreja',(116,96,196)); mat(e,'melena',(112,38,70),brillo=.2); mat(e,'melena_b',(196,104,146)); mat(e,'dobok',(224,233,239)); mat(e,'pant',(224,233,239)); mat(e,'ribete',(30,24,26),brillo=.2); mat(e,'cinta',(34,20,190),brillo=.35); mat(e,'muneq',(34,20,190),brillo=.45); mat(e,'venda',(206,224,232)); mat(e,'metal',(48,158,226),brillo=1.); mat(e,'lente',(26,18,226),brillo=1.)
  g=f.gp; ay=f.Rp[:,1]; e._ay=ay
  for L,s,O in((f.Ln,1,f.Lf),(f.Lf,-1,f.Ln)):
    H,K=np.float64(L[0]),np.float64(L[1]); ot=(O[0],O[1]); la=f.Rp[:,0]*s; S.franja(e,g,H,K,la,.21,TINTA,mats=['pant'],otro=ot); S.franja(e,g,H,K,la,.055,ROJO,mats=['pant'],otro=ot); S.faja(e,g,H,K,.425,.62,S.liso,{1:TINTA},mats=['pant'],otro=ot); _hilo(e,g,H,K,(.385,),'#8d96a0',['pant'],.0075,ot,26)
  X,Y,Z=f.Rc.T; _hilo(e,f.gs,f.Ch-Y*.30,f.Ch+Y*.30,(.455,),'#8d96a0',['dobok'],.0065,None,34)
  _belt(e,'cinta',lambda x,y:np.where((np.abs(y-.26)<.055)|(np.abs(y-.74)<.055),1,0),{1:'#8e0f1c'}); e.puntas_est={'cinta':(lambda u_,v,L:np.where((v>L-.062)&(v<L-.044)|(v>L-.032)&(v<L-.014),1,np.where((np.abs(np.abs(u_)-.52)<.08)&(v<L-.075),2,0)),{1:ORO,2:'#8e0f1c'})}
  for g_,A in zip(getattr(e,'gmu',[]),(f.An,f.Af)): d=u(np.float64(A[2])-np.float64(A[1])); n_=_frente(d); C=np.float64(A[1])+(np.float64(A[2])-np.float64(A[1]))*.80+n_*.045; S.parche(e,g_,C,np.cross(d,n_),d,.0235,S.yinyang,BLANCO,TINTA,hondo=.05)
def panda(e,f):
  mat(e,'negro',(38,29,29),brillo=.4); mat(e,'blanco',(224,230,234)); mat(e,'tunica',(50,126,54),brillo=.12); mat(e,'cuenta',(28,52,122),brillo=1.1); mat(e,'cuero',(28,42,74),brillo=.8); mat(e,'hierro',(176,170,164),brillo=1.1); mat(e,'zapato',(30,42,40),brillo=.75); mat(e,'suela',(112,160,194)); mat(e,'cordon',(150,214,226)); mat(e,'cuerda',(80,130,178)); mat(e,'bambu',(70,178,148),brillo=.6)
  PR={0:'#2f7434',1:'#36803a',2:'#418d3c',3:'#5aa548',-1:'#235c2a'}; LI='#a9d65f'; g=e.gpa; e._ay=f.Rp[:,1]      # hojas en tres verdes cercanos: se leen de cerca y no estorban de lejos
  for L,O in((f.Ln,f.Lf),(f.Lf,f.Ln)):
    H,K,A=[np.float64(p) for p in L[:3]]; S.faja(e,g,H,K,-.50,1.30,S.follaje(8),PR,n=7,mats=['tunica'],otro=(O[0],O[1])); S.faja(e,g,K,A,.10,.44,S.follaje(2),PR,n=7,mats=['tunica'],otro=(O[1],O[2]),radio=.190)
    S.faja(e,g,K,A,.335,.62,S.liso,{1:LI},mats=['tunica'],otro=(O[1],O[2]),radio=.185); S.faja(e,g,K,A,.30,.318,S.liso,{1:LI},mats=['tunica'],otro=(O[1],O[2]),radio=.185)
  for A in(f.An,f.Af):
    a,b=np.float64(A[1]),np.float64(A[2])
    for ga in((f.gan,) if A is f.An else (f.gaf,)): S.faja(e,ga,a,b,.46,1.0,S.cordel(3),{0:'#3a9040',1:'#4fae4a',2:'#2f7c38',-1:'#1c4f26'},n=6,mats=['brazal']); S.faja(e,ga,a,b,.405,.475,S.liso,{1:LI},mats=['brazal']); S.faja(e,ga,a,b,.950,1.03,S.liso,{1:LI},mats=['brazal'])
  SO={1:'#d3a262',0:'#a4713a',2:'#ecc88c',-1:'#4a2d12'}; _belt(e,'cuerda',S.soga,SO,22); e.puntas_est={'cuerda':(lambda u_,v,L:np.where(v>L-.060,np.where(v<L-.048,-1,np.where(np.mod((u_+1)*3.5+np.sin(v*60)*.12,1)<.22,-1,1)),S.soga(v*30.,u_*.5+.5)),SO)}
  for L in(f.Ln,f.Lf):
    gb=cerca(e,grupos(e,'zapato'),L[2])
    if gb: K,A=np.float64(L[1]),np.float64(L[2]); d=u(K-A); [S.faja(e,gb,A,A+d*.17,a_,b_,S.liso,{1:c_},mats=['zapato'],radio=.13) for a_,b_,c_ in((.90,1.25,'#3f9a45'),(.80,.86,LI))]
def caballo(e,f):
  mat(e,'bayo',(30,60,130),brillo=.5); mat(e,'belfo',(50,46,58),brillo=.5); mat(e,'crin',(36,28,38),brillo=.2); mat(e,'melena_b',(108,92,132)); mat(e,'chaqueta',(34,20,192),brillo=.3,seda=.9); mat(e,'pant',(22,15,15),brillo=.4,seda=1.); mat(e,'boton',(48,158,226),brillo=1.1); mat(e,'metal',(48,158,226),brillo=1.1); mat(e,'zapato',(26,20,22),brillo=.80); mat(e,'suela',(118,164,196)); mat(e,'cuero',(26,54,104),brillo=.7); mat(e,'ribete',(28,22,24)); mat(e,'cinta',(26,20,22),brillo=.4)
  q=e.q; X,Y,Z=f.Rc.T; e.eje_tela=[]; e._ay=f.Rp[:,1]
  S.faja(e,e.gc,q(0,.030,.030),q(0,-.055,.178),.675,.770,lambda x,y:np.where(np.abs(y-.5)<.46-.13*(.5+.5*np.sin(x*83.))*(.6+.4*np.sin(x*31.)),1,0),{1:'#efe3cc'},mats=['bayo','belfo'])
  S.faja(e,[e.gs,f.gt],f.Pe-f.Rp[:,1]*.05,f.Ch+Y*.24,0,1,S.flor(6),{1:'#a01020'},n=11,mats=['chaqueta']); e.eje_tela.append((np.float64(f.Pe),np.float64(f.Ch)+Y*.2,e.gs))
  g=f.gp
  for L,s,O in((f.Ln,1,f.Lf),(f.Lf,-1,f.Ln)): H,K=np.float64(L[0]),np.float64(L[1]); ot=(O[0],O[1]); la=f.Rp[:,0]*s; S.franja(e,g,H,K,la,.10,ROJO,mats=['pant'],otro=ot); S.faja(e,g,H,K,.455,.475,S.liso,{1:ORO},mats=['pant'],otro=ot); e.eje_tela.append((H,K,g))
  def pa(u_,v,L):
    a=np.abs(u_); o=np.where((a>.84)|(v>L-.019),3,0); o=np.where((np.abs(a-.72)<.035)&(v<L-.036)|((np.abs(v-(L-.036))<.0035)&(a<.755)),1,o); y=(v-(L-.105))/.052; gr=(y>=0)&(y<=1)&(a<.66); o=np.where(gr,S.greca((u_+.66)/1.32*3,np.clip(1-y,0,1)),o); fx=u_*1.05; k=np.floor(v/.085); fy=(v/.085-k-.5)*2; d=np.hypot(fx/.42,fy); fl=(v<L-.13)&(a<.6)&((np.abs(d-.72)<.10)|(d<.34*(.55+.45*np.abs(np.cos(2*np.arctan2(fy,fx/.42)))))); return np.where(fl,2,o)
  for i,p in enumerate(getattr(e,'paneles',[])): e.paneles[i]=p[:5]+(dict(p[5],estampa=(pa,{1:ORO,2:'#8e0f1c',3:TINTA},['chaqueta'],None)),)
def pulpo(e,f):
  mat(e,'gi',(224,232,238)); mat(e,'ribete',(206,219,228)); mat(e,'cinta',(30,24,28),brillo=.3); mat(e,'paja',(104,170,212),brillo=.15); mat(e,'madera',(34,62,112),brillo=.7); mat(e,'hierro',(176,170,164),brillo=1.1); mat(e,'pulpo',(80,140,50),brillo=.45); mat(e,'ventosa',(164,222,206),brillo=.6); mat(e,'metal',(48,158,226),brillo=1.)
  GR='#98a3ad'; e._ay=f.Rp[:,1]; g=f.gp
  for L,s,O in((f.Ln,1,f.Lf),(f.Lf,-1,f.Ln)):
    H,K,A=[np.float64(p) for p in L[:3]]; _hilo(e,g,K,A,(.60,.545),GR,['gi'],.008,(O[1],O[2]),30)
    if s>0: d=u(K-H); n_=f.Rp[:,0]*.86+f.Rp[:,2]*.52; n_=u(n_-d*np.dot(n_,d)); C=H*.46+K*.54+n_*.10; S.parche(e,g,C,np.cross(-d,n_),-d,.172,S.dragon(-1),TINTA,TINTA,mats=['gi'],hondo=.12)
  for ga,A in zip(f.gma,(f.An,f.Af)): S0,E0,W0=[np.float64(p) for p in A[:3]]; _hilo(e,ga,E0,W0,(.235,.185),GR,['gi'],.010,(S0,E0-(E0-S0)*.04),26)
  X,Y,Z=f.Rc.T; n_=u(Z*.86+X*.42); C=f.Ch+X*.082*f.an+Y*.045+Z*.12; S.parche(e,f.gs,C,np.cross(Y,n_),Y,.105,S.dragon(-1),TINTA,TINTA,mats=['gi'],hondo=.09)
  ho=lambda u_,v,L:np.where((np.mod(v*30,1)<.62)&(np.abs(np.abs(u_)-.80)<.028)&(v<L-.022)|(np.mod(u_*3.2,1)<.62)&(np.abs(v-(L-.022))<.0028)&(np.abs(u_)<.80),1,0)
  for i,p in enumerate(getattr(e,'paneles',[])): e.paneles[i]=p[:5]+(dict(p[5],estampa=(ho,{1:GR},['gi'],None)),)
  _belt(e,'cinta',lambda x,y:np.where(np.abs(y-.5)<.17,1,0),{1:'#c4182a'}); e.puntas_est={'cinta':(lambda u_,v,L:np.where((np.abs(u_)<.30)&(v<L-.075),1,np.where((v>L-.060)&(v<L-.044),2,0)),{1:'#c4182a',2:BLANCO})}
  if getattr(e,'som',None): C,up,z_=e.som; S.faja(e,e.gsom,C-up*.012,C+up*.150*e.sh,0,1,S.paja(9),{0:'#dcb878',1:'#c79a55',-1:'#6b4520'},n=46,mats=['paja'],frente=z_)
  for g_,A in zip(e.gm,(f.An,f.Af)):
    a,b=np.float64(A[2]),np.float64(A[3]); S.faja(e,g_,a,b,-.6,.78,S.liso,{1:'#211c22'},mats=['pulpo'],brillo=.4); S.faja(e,g_,a,b,.70,.80,S.liso,{1:'#c4182a'},mats=['pulpo'])
  for ga,A in((f.gan,f.An),(f.gaf,f.Af)): S.faja(e,ga,np.float64(A[1]),np.float64(A[2]),.80,1.3,S.liso,{1:'#211c22'},mats=['pulpo','musgo'],brillo=.4)
def oso(e,f):
  mat(e,'pardo',(34,60,112),brillo=.15); mat(e,'claro',(142,180,208)); mat(e,'malla',(196,82,18),brillo=.4,seda=.9); mat(e,'casco',(196,82,18),brillo=.8); mat(e,'ribete',(48,158,226),brillo=1.); mat(e,'bota',(32,20,184),brillo=1.); mat(e,'hierro',(176,170,164),brillo=1.1); mat(e,'cordon',(226,234,240))
  g=e.gmalla; NA='#0b2266'; e.eje_tela=[]; ax,ay,az=f.Rp.T
  cu=lambda w0,p,bo:(lambda x,y:(lambda a,w:np.where(a<w-bo,1,np.where(a<w,2,0)))(np.abs(x)*2*math.pi,w0*np.clip(1-y,0,1)**p))      # cuña: el costado oscuro se afila en la cadera
  for s in(1,-1): S.faja(e,g,f.Pe-ay*.05,f.Ch-f.Rc[:,1]*.02,.20,1.35,cu(.34,.8,.055),{1:NA,2:BLANCO},n=1,mats=['malla'],frente=ax*s)
  for L,s,O in((f.Ln,1,f.Lf),(f.Lf,-1,f.Ln)):
    H,K=np.float64(L[0]),np.float64(L[1]); ot=(O[0],O[1]); la=ax*s; S.faja(e,g,H,K,1.0,-.12,cu(.56,.62,.085),{1:NA,2:BLANCO},n=1,mats=['malla'],otro=ot,frente=la); S.faja(e,g,H,K,.475,.665,S.greca,{0:NA,1:ORO},n=11,mats=['malla'],otro=ot,radio=.182); e.eje_tela.append((H,K,g))
  for L in(f.Ln,f.Lf):
    gb=cerca(e,grupos(e,'bota'),L[2])
    if gb: K,A=np.float64(L[1]),np.float64(L[2]); d=u(K-A); S.faja(e,gb,A,A+d*.17,.84,1.3,S.liso,{1:BLANCO},mats=['bota'],radio=.13); S.faja(e,gb,A,A+d*.17,.70,.77,S.liso,{1:ORO},mats=['bota'],radio=.13)
def mono(e,f):
  mat(e,'pelo',(36,50,86),brillo=.2); mat(e,'cara',(146,178,222),brillo=.35); mat(e,'cresta',(22,172,248),brillo=.4); mat(e,'pant',(224,233,239)); mat(e,'hierro',(176,170,164),brillo=1.1); mat(e,'oro',(48,158,226),brillo=1.1); mat(e,'cuerda',(60,170,44)); mat(e,'cuerda2',(44,190,236))
  g=e.gpa; e._ay=f.Rp[:,1]; VD,AM,AZ='#1f9a3c','#f3cf2c','#1f4fd0'
  for L,s,O in((f.Ln,1,f.Lf),(f.Lf,-1,f.Ln)):
    H,K,A=[np.float64(p) for p in L[:3]]; la=f.Rp[:,0]*s
    for P_,Q_,ot in((H,K,(O[0],O[1])),(K,A,(O[1],O[2]))):
      for an,c in((.27,VD),(.165,AM),(.070,AZ)): S.franja(e,g,P_,Q_,la,an,c,mats=['pant'],otro=ot,t0=-.15 if P_ is H else -.05,t1=1.05 if P_ is H else 9)
    S.faja(e,g,K,A,.695,.99,S.liso,{1:VD},mats=['pant'],otro=(O[1],O[2]),radio=.125); _hilo(e,g,K,A,(.655,),'#8d96a0',['pant'],.007,(O[1],O[2]),28)
    if s>0: d=u(K-H); n_=f.Rp[:,2]*.72+f.Rp[:,0]*.46; n_=u(n_-d*np.dot(n_,d)); C=H*.52+K*.48+n_*.11; S.parche(e,g,C,np.cross(-d,n_),-d,.078,S.berimbau,AM,VD,mats=['pant'],hondo=.09)
  co={0:VD,1:AM,2:AZ,-1:'#15161c'}
  for m in('cuerda','cuerda2'): _belt(e,m,S.cordel(3),co,30,alto=.028)
  for A,ga in((f.An,f.gan),(f.Af,f.gaf)): S.faja(e,ga,np.float64(A[0]),np.float64(A[1]),.50,.74,S.cordel(3),co,n=9,mats=['cuerda'])
  e.puntas_est={m:(lambda u_,v,L:np.where(v>L-.052,np.where(v<L-.042,-1,np.where(np.mod((u_+1)*3.5+np.sin(v*60)*.12,1)<.22,-1,1)),S.cordel(3)(v*30+u_*.4,np.zeros_like(u_))),co) for m in('cuerda','cuerda2')}
def tigre(e,f):
  mat(e,'naranja',(18,108,236),brillo=.2); mat(e,'raya',(18,14,18)); mat(e,'blanco',(218,232,240)); mat(e,'negro',(26,19,21),brillo=.35,seda=.7); mat(e,'tela',(32,20,172),brillo=.2); mat(e,'oro',(48,158,226),brillo=1.1); mat(e,'cuero',(28,42,74))
  g=e.gpa; VI,OR,OS='#7a1322','#e2a83e','#240a10'; e.eje_tela=[]; BA={0:VI,1:OR,2:VI,3:'#fff0c8'}; e._ay=f.Rp[:,1]
  for L,s,O in((f.Ln,1,f.Lf),(f.Lf,-1,f.Ln)):
    H,K=np.float64(L[0]),np.float64(L[1]); ot=(O[0],O[1]); S.faja(e,g,H,K,-.45,.40,S.kawung(4),BA,n=7,mats=['negro'],otro=ot,brillo=.2); S.faja(e,g,H,K,.40,.55,S.tumpal,{0:OS,1:OR,2:VI},n=13,mats=['negro'],otro=ot,brillo=.2); S.faja(e,g,H,K,.55,.572,S.liso,{1:OR},mats=['negro'],otro=ot); e.eje_tela.append((H,K,g))
  if getattr(e,'dia',None): c,ax,z=e.dia; S.faja(e,e.gdia,c-ax*.021,c+ax*.021,0,1,S.parang,{1:OR,2:OS},n=18,frente=z)
  def pa(u_,v,L):
    a=np.abs(u_); y=np.clip((v-(L-.085))/.060,0,1); t=(v>L-.085)&(v<L-.025); f_=np.abs(np.mod((u_+1)*2.5,1)-.5)*2; o=np.where((a>.88)|(v>L-.014)|(np.abs(v-(L-.090))<.004),1,0); k=S.kawung(1)((u_+1)*1.5,np.mod(v/.075,1)); o=np.where((a<.80)&(v<L-.100),k,o); return np.where(t&(a<.86),np.where(f_<y*.95,1,4),o)
  for i,p in enumerate(getattr(e,'paneles',[])): e.paneles[i]=p[:5]+(dict(p[5],estampa=(pa,{0:VI,1:OR,2:VI,3:'#fff0c8',4:OS},['tela'],None)),)
  e.puntas_est={'tela':(lambda u_,v,L:np.where(np.abs(np.abs(u_)-.78)<.10,1,np.where(v>L-.02,1,0)),{1:OR})}
def ajolote(e,f):
  mat(e,'piel',(184,154,240),brillo=.45); mat(e,'mascara',(172,158,14),brillo=.9); mat(e,'malla',(172,158,14),brillo=.5,seda=.9); mat(e,'borde',(48,158,226),brillo=1.1); mat(e,'bota',(150,34,196),brillo=1.15); mat(e,'faja',(128,28,168),brillo=.8); mat(e,'branquia',(122,34,196),brillo=.4); mat(e,'fleco',(170,74,240),brillo=.35); mat(e,'suela',(236,240,244)); mat(e,'metal',(48,158,226),brillo=1.1)
  q=e.q; X,Y,Z=f.Rc.T; LE={1:'#6fe6e6',2:'#0b8792'}; e.eje_tela=[]
  S.faja(e,e.gc,q(0,.030,-.010),q(0,.170,-.030),.14,.98,S.encaje(2),{1:'#ffd3ea'},n=10,mats=['mascara'],frente=u(q(0,0,1)-q(0,0,0)))
  S.faja(e,f.gs,f.Ch-Y*.10,f.Ch+Y*.26,0,1,S.lentejuela(9),LE,n=24,mats=['malla']); g=e.gpa
  for L,s,O in((f.Ln,1,f.Lf),(f.Lf,-1,f.Ln)): H,K=np.float64(L[0]),np.float64(L[1]); ot=(O[0],O[1]); S.faja(e,[g,g-1],H,K,-.45,.40,S.lentejuela(9),LE,n=20,mats=['malla'],otro=ot); S.franja(e,g,H,K,f.Rp[:,0]*s,.11,ORO,mats=['malla'],otro=ot); e.eje_tela.append((H,K,g))
  gs_=[x for x in grupos(e,'bota')]
  for L in(f.Ln,f.Lf):
    K,A=np.float64(L[1]),np.float64(L[2]); gb=sorted(gs_,key=lambda x:np.linalg.norm(np.mean([p[26:29] for p in e.p if int(p[1])==x and p[4]==0],0)-(K*.45+A*.55)))[:1]
    for x in gb: S.faja(e,x,K,A,.20,.50,S.encaje(1),{1:'#ffe3f2'},n=7,mats=['bota']); S.faja(e,x,K,A,.505,.53,S.liso,{1:ORO},mats=['bota'])
def rana(e,f):
  mat(e,'verde',(24,48,236),brillo=.95); mat(e,'crema',(176,228,250),brillo=.55); mat(e,'faja',(72,104,20),brillo=.4,seda=.9); mat(e,'fleco_',(74,150,36),brillo=.4); mat(e,'soga',(222,234,240)); mat(e,'mono_',(28,20,22),brillo=1.); mat(e,'raya_',(24,16,66)); mat(e,'mancha_',(20,24,168)); mat(e,'venda',(206,224,232)); mat(e,'short_',(62,84,16))
  ax,ay,az=f.Rp.T; OL={1:'#e8b93c'}; C=np.float64(f.Pe)+ay*.055; S.faja(e,e.gmaw,C-ay*.058,C+ay*.058,0,1,S.seigaiha(1),OL,n=15,mats=['faja'],frente=az)
  g2,P,w,A=e.pmaw; S.tira(e,g2,P,w,ax,lambda u_,v,L:np.where((np.abs(np.abs(u_)-.86)<.055),1,np.where(np.abs(u_)<.74,S.seigaiha(1)(u_*1.35,np.mod(v/.062,1)),0)),OL,['faja'])
  if getattr(e,'delantal',0):      # solo para su entrada: el delantal bordado de gran campeón
    fu={e.info[m] for m in('papel','fleco_') if m in e.info}; gq={int(p[1]) for p in e.p if int(p[3]) in fu}; e.p=[p for p in e.p if int(p[1]) not in gq]      # los flecos y los papeles quedan guardados debajo
    e.mat('manto',(104,46,16),brillo=.25,seda=.6); e.paneles=getattr(e,'paneles',[])+[(A,ax,az,.50,1,dict(w=[.150,.168,.176,.180],mat='manto',estampa=(S.delantal,{1:ORO,2:BLANCO,3:'#d3202c',4:'#2f6fc4',5:'#1b4a96',6:'#8a5a12'},['manto'],None)))]
AZUL=dict(cuervo=(.100,.058,.030),perro=(.046,.038,.034),gato=(.100,.056,.052),panda=(.074,.054,.044),caballo=(.050,.034,.040),mono=(.030,.026,.030),oso=(.030,.026,.030),tigre=(.040,.030,.030))
def viste(n,e,f):
  fn=globals().get(n)
  if callable(fn): e.filo=1.; e.contorno=3.4; e.azul=AZUL.get(n,(.060,.044,.034)); fn(e,f)
