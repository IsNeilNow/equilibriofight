"""Lleva al juego los dibujos de unas animaciones que cambiaron, sin volver a armar todo lo demás: lo que no cambió se queda byte por byte.
  python3 cambia.py lista_de_antes.pkl lista_de_ahora.pkl clip,clip [luchadores]     (las listas son las de `exporta.py pide`; JUEGO_FINAL = carpeta del proyecto)"""
import sys,os,json,pickle
RA=os.environ.get('JUEGO_FINAL',os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','..')); sys.path.insert(0,f'{RA}/scripts/arte'); import paquetes as Q, empaca as E, exporta as X
TIPO=dict(cuadros='c',zonas='z',volumen='v',bajo='b',tonos='t',luz='m')
def lee(n,k,t):
  for s in(('m','l') if t=='luz' else (TIPO[t],)):
    f=f'{X.CACHE}/{n}/{k}-{s}.webp'
    if os.path.exists(f): return open(f,'rb').read()
  return b''
def medidas(n,r):
  """Las mismas unidades que escribe empaca.py."""
  ta=E.TALLA[n]; u=X.PPU; return dict(m=r['m'],z=[v if v==999 else round(v/u*100) for v in r['z']],c=[round(v*ta) if j%4==2 else round(v) if j%4==3 else round(v/u*100) for j,v in enumerate(r['c'])])
def cambia(n,A,N,C_,clips):
  J,B=Q.abre(n); a=[q[0] for q in A]; b=[q[0] for q in N]; assert len(a)==len(J['imgs']),(n,len(a),len(J['imgs'])); de={k:i for i,k in enumerate(a)}; en={k:i for i,k in enumerate(b)}; hueso=[a[i] for i in J['huesos']]
  C=dict(J['clips']); fuera=[]
  for c in clips:
    if c in C_: C[c]=C_[c]
  C={c:(v if c in clips else {**v,'f':[[f[0],en[a[f[1]]],*f[2:]] for f in v['f']]}) for c,v in C.items()}
  quedan=[k for k in b if any(en[k]==f[1] for c in C.values() for f in c['f'])]; assert len(quedan)==len(b),(n,'dibujos que nadie usa',len(b)-len(quedan))
  tomo={}; 
  for c in clips:
    for f in J['clips'].get(c,J['clips'].get('land'))['f']: g=J['tomos'][f[1]]
    for f in C.get(c,{'f':[]})['f']: tomo.setdefault(b[f[1]],g)
  imgs=[]; D={t:[] for t in TIPO}; tomos=[]
  for k in b:
    if k in de:
      i=de[k]; imgs.append(J['imgs'][i]); tomos.append(J['tomos'][i]); [D[t].append(B[t][i]) for t in D]
    else:
      r=json.load(open(f'{X.CACHE}/{n}/{k}.json')); imgs.append(medidas(n,r)); tomos.append(tomo[k]); [D[t].append(lee(n,k,t)) for t in D]; fuera.append(k); assert D['cuadros'][-1] and D['zonas'][-1] and D['volumen'][-1],(n,k)
  viejos=[k for k in a if k not in en]; hu=[k for k in hueso if k in en]; assert len(hu)==len(hueso) or not set(hueso)&set(clips),n
  orden=sorted(hu,key=lambda k:en[k]); pos={k:i for i,k in enumerate(hueso)}
  B2={**D,'huesos':[B['huesos'][pos[k]] for k in orden],'rotos':[B['rotos'][pos[k]] for k in orden]}
  J2={**J,'imgs':imgs,'clips':C,'huesos':[en[k] for k in orden],'tomos':tomos,'hondos':sorted(en[a[i]] for i in J.get('hondos',[]) if a[i] in en)}
  antes=sum(len(x) for v in B.values() for x in v); Q.cierra(n,J2,B2); print(n,'entran',len(fuera),'salen',len(viejos),'dibujos',len(b),round((sum(len(x) for v in B2.values() for x in v)-antes)/1e3),'KB',flush=True)
if __name__=='__main__':
  A,N=(pickle.load(open(f,'rb')) for f in sys.argv[1:3]); clips=sys.argv[3].split(','); D={d['id']:d for d in json.load(open(os.environ.get('GOLPES',os.path.join(os.path.dirname(os.path.abspath(__file__)),'golpes.json'))))}
  for n in (sys.argv[4].split(',') if len(sys.argv)>4 else N):
    if [q[0] for q in A[n]]==[q[0] for q in N[n]]: print(n,'igual'); continue
    L,C_,hu=X.pedidos(n,D[n]); assert [q[0] for q in L]==[q[0] for q in N[n]],n; cambia(n,A[n],N[n],C_,clips)
