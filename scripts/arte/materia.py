"""De qué está hecho cada punto de cada luchador: qué tan rugoso, cuánto brilla, cuánta luz deja pasar y cuánta pelusa tiene.
No hace falta un mapa por dibujo: el color del dibujo ya dice si es pelo, cuero, satén o piel mojada. Se aprende comparando los fotogramas
con sus mapas de tonos, y queda un cubo de colores (rojo, verde, azul) que dice a qué material pertenece cada uno.
  JUEGO=<carpeta con cuadros/ y tonos/ de cada luchador> python3 scripts/arte/materia.py"""
import os,sys,json,glob,base64,numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt
AQ=os.path.dirname(os.path.abspath(__file__)); ORI=os.environ.get('JUEGO',f'{AQ}/luchadores/juego'); LADO=24; MUESTRA=90
# rugosidad, brillo, translucidez, pelusa (0 a 1)
PELO=(.80,.20,.12,.95); CABELLO=(.42,.55,.14,.60); MOJADA=(.24,.80,.70,0.); TELA=(.88,.08,.14,.35); SATEN=(.38,.52,.05,.12); LYCRA=(.47,.42,.05,.12); CUERO=(.31,.68,.04,0.); METAL=(.20,1.,0.,0.); SUELA=(.85,.08,.04,0.); VIDRIO=(.07,1.,.20,0.); CARA=(.52,.28,.62,.10); NADA=(.62,.22,.20,0.)
COMUN=dict(pelo=PELO,melena=CABELLO,crin=CABELLO,cresta=CABELLO,oro=METAL,iris=VIDRIO,ojo=VIDRIO,lentes=VIDRIO,oreja=(.58,.22,.95,.25),suela=SUELA,cuero=CUERO,bota=(.33,.62,.04,0.),guante=(.27,.78,.04,0.),short=SATEN,venda=TELA,cinto=(.66,.22,.05,.20),ribete=(.50,.34,.04,.10),faja=SATEN,cuerda=(.90,.06,.10,.30),soga=(.90,.06,.14,.30),blanco=PELO,raya=PELO,piel=MOJADA)
PROPIO=dict(
 gato=dict(dobok=TELA),
 caballo=dict(chaqueta=SATEN,pant=(.60,.26,.04,.15),negro=(.50,.34,.04,.10),rojo=SATEN,belfo=(.46,.36,.60,.12),lucero=PELO),
 ajolote=dict(mascara=(.34,.66,.05,.08),branquia=(.34,.60,1.,0.),encaje=(.70,.24,.55,.20),bota=(.30,.70,.04,0.),piel=(.30,.66,.90,0.)),
 perro=dict(fuego=PELO),
 cuervo=dict(pluma=(.40,.52,.05,.45),pico=(.31,.58,.08,0.),pata=(.50,.36,.08,0.),rojo=SATEN),
 panda=dict(negro=PELO,tunica=TELA,hojas=TELA,lima=TELA,zapato=(.50,.34,.04,.05),cuenta=(.24,.72,.10,0.),flor=(.72,.10,.85,.20),cordon=TELA),
 oso=dict(hocico=PELO,malla=LYCRA,marino=LYCRA,blanco=(.60,.25,.10,.15)),
 mono=dict(cara=CARA,pant=TELA,verde=LYCRA,amarillo=LYCRA,azul=LYCRA),
 tigre=dict(pant=(.62,.24,.04,.15),vino=SATEN,dorado=(.34,.66,.04,.05),hondo=SATEN,tela=SATEN),
 pulpo=dict(ventosa=(.20,.86,.78,0.),aleta=(.28,.70,.95,0.),gi=TELA,tinta=TELA,rojo=SATEN,paja=(.82,.10,.10,.12),madera=(.44,.42,.02,0.),cuerno=(.29,.62,.30,0.)),
 rana=dict(crema=(.27,.74,.80,0.),faja=(.62,.26,.05,.22),fleco=TELA,olas=TELA,mancha=MOJADA,raya=MOJADA,labio=(.24,.80,.80,0.),manto=TELA,dedos=(.24,.78,.95,0.),pelo=CABELLO))
NOMBRES=dict(gato='pelo melena dobok cinto lentes ribete venda oro oreja iris',caballo='pelo crin chaqueta pant negro cuero suela oro rojo belfo lucero iris',ajolote='piel bota mascara faja oro branquia encaje suela iris',perro='pelo fuego guante short blanco bota cuero suela iris',cuervo='pluma short pico pata oro rojo cuerda iris',panda='negro blanco tunica hojas lima zapato suela cuenta cuero cuerda flor venda cordon iris',oso='pelo hocico malla marino oro bota blanco venda suela iris',mono='pelo cara cresta pant verde amarillo azul venda oro iris',tigre='pelo raya blanco pant vino dorado hondo tela cuero iris',pulpo='piel ventosa aleta gi tinta rojo paja madera cuerno oro ojo iris',rana='piel crema soga faja fleco venda olas mancha raya labio pelo manto dedos iris')
def cubo(n):
  fs=sorted(glob.glob(f'{ORI}/{n}/cuadros/*.webp'),key=lambda f:int(os.path.basename(f)[:-5])); fs=fs[::max(1,len(fs)//MUESTRA)]; K=16; C=np.zeros((LADO**3,K))
  for f in fs:
    t=f.replace('/cuadros/','/tonos/')
    if not os.path.exists(t): continue
    a=np.array(Image.open(f).convert('RGBA')); z=np.array(Image.open(t).convert('RGB').resize((a.shape[1],a.shape[0]),Image.NEAREST))[...,0]; r=np.clip(np.floor(z/16+.5),0,K-1).astype(int); ok=a[...,3]>250; q=np.clip(np.round(a[ok][:,:3]/255*(LADO-1)),0,LADO-1).astype(int); np.add.at(C,(q[:,0]+LADO*(q[:,1]+LADO*q[:,2]),r[ok]),1)
  # los ojos, dientes y sangre (0) solo ganan cuando mandan de verdad; lo muy oscuro es la línea de tinta
  C[:,0]*=.6; hay=C.sum(1)>=4; m=C.argmax(1); q=m.reshape(LADO,LADO,LADO); i=distance_transform_edt(~hay.reshape(LADO,LADO,LADO),return_distances=False,return_indices=True); q=q[tuple(i)].ravel(); print(n,len(fs),'dibujos; colores vistos',int(hay.sum()),'de',LADO**3,flush=True); return q.astype(np.uint8)
if __name__=='__main__':
  o={}
  for n in sys.argv[1:] or list(NOMBRES):
    q=cubo(n); b=(q[0::2]|(q[1::2]<<4)).astype(np.uint8); o[n]=dict(c=base64.b64encode(b.tobytes()).decode(),m=[[round(v*100) for v in NADA]]+[[round(v*100) for v in PROPIO[n].get(k,COMUN.get(k,NADA))] for k in NOMBRES[n].split()])
    for k in NOMBRES[n].split(): assert k in PROPIO[n] or k in COMUN,(n,k)
  json.dump(dict(lado=LADO,de=o),open(f'{AQ}/../../src/features/characters/materia.json','w'),separators=(',',':'))
