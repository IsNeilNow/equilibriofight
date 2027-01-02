"""El público de los lugares: los vecinos de la historia, de frente y de medio cuerpo, festejando la pelea.
SALIDA=<carpeta> python3 scripts/arte/publico.py [parte total]   deja gente-00.png… (tres por vecino); luego los acomoda compon_fondos.py"""
import os,sys,cv2,numpy as np
import secundarios as S
IDS='oveja ganso sapo zorro mapache venado cerdo gallo hwan bori naran lobo bagre elias eva brunag nok abuela nilog kla monje capataz pulgam siembra'.split()
POSES=[('arriba','risa',26),('baila','alegre',14),('palmada','risa',34),('baila2','alegre',20),('arriba','grito',8),('palmada','alegre',18)]
ALTO=640        # lo que mide de pie una persona de talla 1
CINTURA=.56     # dónde lo corta la barrera: fracción de los pies a la cabeza
def uno(k):
  i,j=divmod(k,3); p,ex,v=POSES[(i+j*2+j*(i%2))%len(POSES)]; im,a,h=S.fig(IDS[i],p,ex,ALTO,v); im=im.astype(np.float32)/255; y=int(a[1]+(h[1]-a[1])*CINTURA); im=im[:y]
  x=np.where(im[...,3].max(0)>.05)[0]; im=im[:,x[0]:x[-1]+1]; im[...,:3]/=np.maximum(im[...,3:],1e-3)   # el motor lo entrega multiplicado por su transparencia
  return (np.clip(im,0,1)*255+.5).astype(np.uint8)
if __name__=='__main__':
  a,n=(int(x) for x in(sys.argv[1:3] or (0,1))); sal=os.environ['SALIDA']; os.makedirs(sal,exist_ok=True)
  for k in range(a,len(IDS)*3,n): cv2.imwrite(f'{sal}/gente-{k:02d}.png',uno(k))
