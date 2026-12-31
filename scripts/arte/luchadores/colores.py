"""De qué color es cada parte de cada luchador, para poder cambiarlo entero sin volver a dibujarlo.
Cada luchador tiene hasta 15 colores con nombre; 0 = lo que nunca cambia (ojos, dientes, boca, metal gris, sangre)."""
import numpy as np
F=np.float32
hexa=lambda h:F([int(h[i:i+2],16) for i in(5,3,1)])/255
cod=lambda h:int(h[1:],16)
ROLES=dict(
 gato=dict(pelo='#181520',melena='#462670 #9268c4',dobok='#efe9e0 #8d96a0',cinto='#be1422 #d3202c #8e0f1c',lentes='#e2121a',ribete='#17151c #1a181e',venda='#e8e0ce',oro='#f0b73a #e29e30',oreja='#c46074',iris='#e29618'),
 caballo=dict(pelo='#823c1e',crin='#261c24 #845c6c',chaqueta='#c01422 #a01020 #8e0f1c',pant='#0f0f16',negro='#16141a #18161c #17151c',cuero='#68361a',suela='#c4a476',oro='#e29e30 #f0b73a',rojo='#d3202c',belfo='#3a2e32',lucero='#efe3cc',iris='#784618'),
 ajolote=dict(piel='#f09ab8',bota='#c42296',mascara='#0e9eac #0b8792 #6fe6e6',faja='#a81c80',oro='#e29e30 #f0b73a',branquia='#c4227a #f04aaa',encaje='#ffd3ea #ffe3f2',suela='#f4f0ec',iris='#285a96'),
 perro=dict(pelo='#26272f',fuego='#9e542e',guante='#be1422',short='#b61624 #c4182a',blanco='#f3efe6 #eae6e0 #b9b2ae #dcd6ce',bota='#201f26',cuero='#42281e',suela='#bab4aa',iris='#be6e14'),
 cuervo=dict(pluma='#1c2436',short='#0d0d14 #17151c',pico='#302e32',pata='#3e3a3c #2b2a30',oro='#f0b73a #e29e30 #f4bd3e #b9791c #8a4d10 #4a2a08',rojo='#d3202c #b21622 #8e1020 #3c0710',cuerda='#cebc9e',iris='#e2aa28'),
 panda=dict(negro='#1d1d26',blanco='#eae6e0',tunica='#36803a #2f7434 #418d3c #367e32 #235c2a #5aa548 #3a9040 #2f7c38 #4fae4a #1c4f26 #3c8434 #3f9a45',hojas='#60b03e #568c32 #2c7028 #b0d678',lima='#a9d65f',zapato='#282a1e',suela='#c2a070',cuenta='#7a341c',cuero='#4a2a1c',cuerda='#d3a262 #a4713a #4a2d12 #b28250 #ecc88c',flor='#f6f2ec',venda='#cec4ac',cordon='#e2d696',iris='#96641e'),
 oso=dict(pelo='#703c22 #462e2c',hocico='#d0b48e',malla='#1252c4',marino='#0b2266',oro='#e29e30 #f0b73a',bota='#b81420',blanco='#f3efe6 #f0eae2',venda='#cec4ac',suela='#bab4aa',iris='#965a14'),
 mono=dict(pelo='#563224',cara='#deb292',cresta='#f8ac16',pant='#efe9e0 #8d96a0',verde='#1f9a3c #2caa3c',amarillo='#f3cf2c #ecbe2c',azul='#1f4fd0',venda='#cec4ac',oro='#e29e30',iris='#aa6e1e'),
 tigre=dict(pelo='#ec6c12',raya='#120e12',blanco='#f0e8da',pant='#15131a',vino='#7a1322',dorado='#e2a83e #e29e30 #fff0c8',hondo='#240a10',tela='#ac1420',cuero='#4a2a1c',iris='#e2be28'),
 rana=dict(piel='#ec3018 #f26e3c',crema='#fae4b0',soga='#f0eade',faja='#146848 #10543e',fleco='#24964a',venda='#e8e0ce',olas='#e8b93c #f0b73a',mancha='#a81814',raya='#421018 #341216',labio='#b2281c',pelo='#16141c',manto='#102e68 #1b4a96 #2f6fc4',dedos='#f47860',iris='#e2c428'),
 pulpo=dict(piel='#328c50',ventosa='#cedea4',aleta='#1e685c #1a5646',gi='#eee8e0 #e4dbce #98a3ad',tinta='#1c181e #211c22 #17151c',rojo='#c4182a #be1e28',paja='#c79a55 #dcb878 #d4aa68 #6b4520 #8c643c',madera='#703e22 #804222 #9c703c',cuerno='#c8aa78',oro='#e29e30',ojo='#ecd660',iris='#ee5618'))
ROLES={n:{k:v.split() for k,v in d.items()} for n,d in ROLES.items()}
# colores tan oscuros que el dibujo ya no guarda su luz: se anota aparte, como si fueran claros
OSCUROS=dict(gato=('pelo','melena','ribete'),caballo=('pelo','crin','pant','negro'),perro=('pelo','bota'),cuervo=('pluma','short','pico','pata'),panda=('negro','zapato'),oso=('pelo',),mono=('pelo',),tigre=('pant','raya'),pulpo=('tinta',))
LU=F([.114,.587,.299])
class Paleta:
  def __init__(s,n,cambio=None,luz=True):
    s.n=n; s.nom=list(ROLES[n]); s.ix={h:i+1 for i,k in enumerate(s.nom) for h in ROLES[n][k]}; s.cambio=cambio or {}; s.osc={s.nom.index(k)+1 for k in OSCUROS.get(n,())}; s.luz=luz and bool(s.osc); s.gris={}; s.faltan=set()
    for k in OSCUROS.get(n,()):
      hs=ROLES[n][k]; l0=float(hexa(hs[0])@LU)
      for h in hs: s.gris[h]=min(.92,.60*(float(hexa(h)@LU)/l0)**.55)
    todos=list(s.ix); s.cods=np.array([cod(h) for h in todos],np.int64); o=np.argsort(s.cods); s.cods=s.cods[o]; s.rol=np.array([s.ix[h] for h in todos],np.uint8)[o]; s.nue=np.stack([hexa(s.cambio.get(h,h)) for h in todos])[o]; s.gr=np.array([s.gris.get(h,-1.) for h in todos],F)[o]
  def __call__(s,e,Mk,ck):
    q=np.round(ck*255).astype(np.int64); k=(q[:,2]<<16)|(q[:,1]<<8)|q[:,0]; j=np.clip(np.searchsorted(s.cods,k),0,len(s.cods)-1); si=s.cods[j]==k; r=np.where(si,s.rol[j],0).astype(np.uint8); n=ck
    if s.cambio: n=np.where(si[:,None],s.nue[j],ck).astype(F)
    l=None
    if s.luz: g=s.gr[j]; l=np.where((si&(g>=0))[:,None],g[:,None],ck).astype(F)
    return n,r,l
