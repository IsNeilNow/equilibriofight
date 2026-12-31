"""De dónde viene cada golpe: mira cómo se mueve el puño, el pie o la cabeza que pega justo antes del contacto.
De ahí sale cómo reacciona quien lo recibe. python3 trayectos.py salida.json"""
import os
import sys,json,numpy as np, coreo as K, vivos as Vv, fisica as Fi, tinta
D={d['id']:d for d in json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'golpes.json')))}; CAM=np.array(tinta.camara((0,.02,1)))
def puntas(n,P):
  f=Fi.molde(n,P); c=lambda p:CAM@np.float64(p); return dict(mano_a=c(f.An[2]),mano_b=c(f.Af[2]),pie_a=c(f.Ln[2]),pie_b=c(f.Lf[2]),cabeza=c(f.H),codo_a=c(f.An[1]),codo_b=c(f.Af[1]),rodilla_a=c(f.Ln[1]),rodilla_b=c(f.Lf[1])),c(f.Pe)
def rumbo(n,m,c):
  F=c['f']; i=next((k for k,x in enumerate(F) if x[0]>=.999),None)
  if i is None: return None
  j=max(0,i-1)
  while j>0 and F[i][0]-F[j][0]<.16: j-=1
  A,pa=puntas(n,F[j][1]); B,pb=puntas(n,F[i][1]); pun=m in('lp','hp','fhp','bhp','dlp','dhp','ap'); fin=lambda q:B[q]+np.float64((float(F[i][3][0]),float(F[i][3][1]),0))-A[q]-np.float64((float(F[j][3][0]),float(F[j][3][1]),0)); k=max([q for q in B if not(pun and q[:3] in('pie','rod'))],key=lambda q:B[q][0]-pb[0]+.55*np.linalg.norm(fin(q))+(.10 if q[:3] in('man','pie') else 0)); a,b=A[k],B[k]; a=a+np.float64((float(F[j][3][0]),float(F[j][3][1]),0)); b=b+np.float64((float(F[i][3][0]),float(F[i][3][1]),0)); v=b-a; L=np.linalg.norm(v)+1e-6; x,y,z=v/L; giro=abs(float(F[i][1].get('vuelta',0))-float(F[j][1].get('vuelta',0)))
  bajo=b[1]<.42; gira=abs(float(np.float64(F[i][1]['pel'])[0]))>44 and k[:3]=='pie' and b[1]>.95      # patada circular: la cadera va de lado
  t='barrida' if bajo and k[:3]=='pie' and(abs(z)>.4 or giro>60 or m in('dhk',)) else 'abajo' if y<-.42 else 'lado' if gira and y<.80 else 'arriba' if y>.58 else 'lado' if abs(z)>.58 or giro>70 else 'recto'; return t,k,round(x,2),round(y,2),round(z,2),round(giro)
if __name__=='__main__':
  O={}
  for n in Vv.IDS:
    o=K.clips(n,D[n]); mv=[m['id'] for m in D[n]['moves']]; O[n]={}; T=[]
    for m in mv+['contra']:
      if m not in o: continue
      r=rumbo(n,m,o[m]); 
      if r: O[n][m]=r[0]; T.append(f'{m}:{r[0]}({r[1]} {r[2]},{r[3]},{r[4]} g{r[5]})')
    print(n,' '.join(T),flush=True)
  json.dump(O,open(sys.argv[1],'w'),separators=(',',':'),sort_keys=True)
