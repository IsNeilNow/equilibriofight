"""Abre y vuelve a cerrar los tomos de un luchador (public/arte/<id>-1.js, -2, -3 y -tintes) para cambiarles algo sin volver a armar todo lo demás.
Mismo orden que empaca.py y src/shared/lib/arte.ts.
  python3 paquetes.py volumen <carpeta de la caché> [luchadores]     cambia los mapas de volumen por los que llevan profundidad (<huella>-p.webp)"""
import sys,os,json,base64,pickle
RA=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..'); PA=f'{RA}/public/arte'; DI=f'{RA}/src/features/animation/dibujos'
IDS='gato cuervo panda caballo perro oso mono tigre ajolote rana pulpo'.split(); LIBRO=('cuadros','zonas','volumen','bajo'); HUESOS=('huesos','rotos'); TINTES=('tonos','luz')
def _lee(nom): d=open(f'{PA}/{nom}.js').read(); return base64.b64decode(d[d.index('","')+3:d.rindex('")')])
def _pon(nom,bol):
  f=f'{PA}/{nom}.js'; open(f+'.tmp','w').write(f'__arte("{nom}","'+base64.b64encode(b''.join(bol)).decode()+'");\n'); os.replace(f+'.tmp',f)
def abre(n):
  """(datos, imágenes): todo lo del luchador, cada imagen en la posición de su dibujo."""
  J=json.load(open(f'{DI}/{n}.json')); p=J['paquete']; B={k:[b'']*len(p[k]) for k in LIBRO+HUESOS+TINTES}
  for t in range(3):
    d=_lee(f'{n}-{t+1}'); at=0
    for k in LIBRO:
      for i,s in enumerate(p[k]):
        if J['tomos'][i]==t: B[k][i]=d[at:at+s]; at+=s
    if t==2:
      for k in HUESOS:
        for i,s in enumerate(p[k]): B[k][i]=d[at:at+s]; at+=s
    assert at==len(d),(n,t,at,len(d))
  d=_lee(f'{n}-tintes'); at=0
  for k in TINTES:
    for i,s in enumerate(p[k]): B[k][i]=d[at:at+s]; at+=s
  assert at==len(d),(n,'tintes',at,len(d)); return J,B
def cierra(n,J,B,tintes=True):
  for t in range(3): _pon(f'{n}-{t+1}',[b for k in LIBRO for b,g in zip(B[k],J['tomos']) if g==t]+([b for k in HUESOS for b in B[k]] if t==2 else []))
  if tintes: _pon(f'{n}-tintes',[b for k in TINTES for b in B[k]])
  J['paquete']={k:[len(b) for b in B[k]] for k in LIBRO+HUESOS+TINTES}; json.dump(J,open(f'{DI}/{n}.json','w'),separators=(',',':'))
if __name__=='__main__':
  if sys.argv[1]=='volumen':
    C=sys.argv[2]; D=pickle.load(open(os.environ.get('TODO',f'{C}/../todo.pkl'),'rb'))
    for n in (sys.argv[3].split(',') if len(sys.argv)>3 else IDS):
      J,B=abre(n); a=sum(map(len,B['volumen'])); assert len(D[n])==len(J['imgs']),(n,len(D[n]),len(J['imgs'])); c=0; H=[]
      for i,q in enumerate(D[n]):
        f=f'{C}/{n}/{q[0]}-p.webp'
        if os.path.exists(f): B['volumen'][i]=open(f,'rb').read(); c+=1; H.append(i)
      J['hondos']=H; cierra(n,J,B,False); print(n,c,'de',len(D[n]),'con profundidad;',round((sum(map(len,B['volumen']))-a)/1e3),'KB más',flush=True)
