"""Compila revelador.c a WebAssembly y lo guarda como texto, para que viaje dentro del juego. Hace falta clang con wasm-ld.
  python3 scripts/luz/compila.py"""
import base64,os,subprocess,tempfile
AQ=os.path.dirname(os.path.abspath(__file__)); SAL=os.path.join(AQ,'..','..','src','shared','lib','revelador.wasm.ts')
with tempfile.TemporaryDirectory() as d:
  subprocess.run(['clang','--target=wasm32','-O3','-msimd128','-ffast-math','-nostdlib','-ffreestanding','-Wall','-Werror','-Wl,--no-entry','-Wl,--export=__heap_base','-Wl,-z,stack-size=16384','-Wl,--strip-all','-o',f'{d}/r.wasm',f'{AQ}/revelador.c'],check=True)
  datos=open(f'{d}/r.wasm','rb').read()
open(SAL,'w',encoding='utf-8').write('/** Generado por scripts/luz/compila.py a partir de scripts/luz/revelador.c. */\nexport const WASM =\n  \''+base64.b64encode(datos).decode()+'\';\n'); print(len(datos),'bytes')
