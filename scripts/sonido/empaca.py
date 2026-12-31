"""Mete la música y las voces en public/sonido/<paquete>.js para que se puedan leer también al abrir JUGAR.html con doble clic.
python3 scripts/sonido/empaca.py [carpeta con musica/ y voces/]"""
import base64,glob,json,os,sys
ORI=sys.argv[1] if len(sys.argv)>1 else 'scripts/sonido/salida'; SAL='public/sonido'; os.makedirs(SAL,exist_ok=True)
b=lambda f:base64.b64encode(open(f,'rb').read()).decode()
def escribe(n,d):
  if d: open(f'{SAL}/{n}.tmp','w').write(f'__son("{n}",{json.dumps(d,separators=(",",":"))});\n'); os.replace(f'{SAL}/{n}.tmp',f'{SAL}/{n}.js'); print(n,len(d),os.path.getsize(f'{SAL}/{n}.js')//1024,'KB')
temas=json.load(open('src/features/audio/temas.json'))
for t in temas: escribe(f'm-{t}',{k:b(f) for k,f in(('base',f'{ORI}/musica/{t}.mp3'),('ritmo',f'{ORI}/musica/{t}-ritmo.mp3'),('furia',f'{ORI}/musica/{t}-furia.mp3')) if os.path.exists(f)})
for d in sorted(glob.glob(f'{ORI}/voces/*/')): escribe('v-'+os.path.basename(d[:-1]),{os.path.basename(f)[:-4]:b(f) for f in sorted(glob.glob(f'{d}*.mp3'))})
