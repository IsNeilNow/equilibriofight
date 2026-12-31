"""python3 escribe_tintes.py salida.json [ids]   Aprende las 44 variaciones y las guarda como las lee el juego.
Cada rampa son bloques de 193 bytes: la fila (color, o 16+color cuando va con su luz aparte) y 64 tonos RGB de la tinta a la luz."""
import os; os.environ.setdefault('OMP_NUM_THREADS','1')
import sys,json,base64,time
from concurrent.futures import ProcessPoolExecutor
import numpy as np, tintes as T, colores as Co, variaciones as Va, coreo as K, exporta as X
# la muestra de la selección con sus colores de siempre: pelaje y ropa
MUESTRA=dict(gato=('#7d52b4','#f4efe6'),cuervo=('#2f5cb0','#d3202c'),panda=('#f4f1ea','#36803a'),caballo=('#a4502a','#c01422'),perro=('#5a5560','#be1422'),oso=('#8a4a2c','#1252c4'),mono=('#7a4a34','#f8ac16'),tigre=('#ec6c12','#ac1420'),ajolote=('#f09ab8','#0e9eac'),rana=('#ec3018','#24964a'),pulpo=('#328c50','#eee8e0'))
def supuesta(viejo,nuevo):
  """Para un color que casi no se ve: de la tinta al color nuevo y de ahí a la luz."""
  a,b=Co.hexa(viejo),Co.hexa(nuevo); l0=max(.04,float(a@Co.LU)); x=np.linspace(0,1,T.N)[:,None]; return np.where(x<=l0,T.INK*(1-x/l0)+b*(x/l0),b+(1-b)*np.clip((x-l0)/(1-l0),0,1)*.8).astype(np.float32)
def empaca(n,r,toca,osc,nuevos,nom):
  o=bytearray()
  for k in sorted(toca):
    if not r.hay[k]: v=Co.ROLES[n][nom[k-1]][0]; r.nat[k]=r.luz[k]=supuesta(v,nuevos[v])
    for fila,R in ((k,r.nat[k]),)+(((16+k,r.luz[k]),) if k in osc else ()):
      o.append(fila); o+=(np.clip(R[:,::-1],0,1)*255+.5).astype(np.uint8).tobytes()
  return base64.b64encode(bytes(o)).decode()
GOL={d["id"]:d for d in json.load(open(os.environ.get('GOLPES',os.path.join(os.path.dirname(os.path.abspath(__file__)),'golpes.json'))))}
def uno(n):
  t=time.time(); p=Co.Paleta(n); D=X.pedidos(n,GOL[n]); R=T.aprende(n,[T.cambio(n,v[3]) for v in Va.V[n]],D)
  d=dict(osc=sum(1<<k for k in p.osc),m=list(MUESTRA[n]),v=[dict(n=v[0],e=v[1],m=list(v[2]),r=empaca(n,r,[p.nom.index(k)+1 for k in v[3]],p.osc,T.cambio(n,v[3]),p.nom)) for v,r in zip(Va.V[n],R)])
  falta=[(v[0],k) for v,r in zip(Va.V[n],R) for k in v[3] if not r.hay[p.nom.index(k)+1]]; print(n,'%.0f s'%(time.time()-t),'sin muestra:',falta,flush=True); return n,d
if __name__=='__main__':
  ids=sys.argv[2].split(',') if len(sys.argv)>2 else list(Va.V); sal=sys.argv[1]; o=json.load(open(sal)) if os.path.exists(sal) else {}
  with ProcessPoolExecutor(2) as q:
    for n,d in q.map(uno,ids): o[n]=d; json.dump(o,open(sal,'w'),ensure_ascii=False,separators=(',',':'))
