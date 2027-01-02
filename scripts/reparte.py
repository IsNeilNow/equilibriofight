"""Hace la entrega: tres .zip que se descomprimen en el mismo lugar.

    npm run build:single && cp dist-single/index.html JUGAR.html && python3 scripts/reparte.py [carpeta de salida]

La parte 1 es el juego; la 2, los dibujos de los cinco que se desbloquean y los otros colores de todos; la 3, las viñetas y las voces de la
historia, las torres, el Infierno y los encuentros. Las marcas parte-2.js y parte-3.js dicen de qué entrega son. La lista sale de src/shared/lib/partes.ts,
la misma que lee el juego.
"""
import json, os, re, sys, zipfile, zlib

RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
SALIDA = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.join(RAIZ, '..'))
LIMITE = 400 * 1024 * 1024
FUERA_DIR = {'node_modules', 'dist', 'dist-single', '__pycache__', '.vite', '.git'}
FUERA_FIN = ('.so', '.tsbuildinfo', '.pyc', '.zip')

version = json.load(open(f'{RAIZ}/package.json'))['version']
lista = re.search(r"PART_TWO:[^=]*= \[([^\]]*)\]", open(f'{RAIZ}/src/shared/lib/partes.ts').read()).group(1)
segunda = re.findall(r"'(\w+)'", lista)
de_segunda = {f'public/arte/{a}.js' for n in segunda for a in (f'{n}-1', f'{n}-2', f'{n}-3', f'caras-{n}')} | {'public/arte/parte-2.js'}
de_segunda |= {f'public/arte/{f}' for f in os.listdir(f'{RAIZ}/public/arte') if f.endswith('-tintes.js')}
de_tercera = {f'public/sonido/{f}' for f in os.listdir(f'{RAIZ}/public/sonido') if f.startswith('v-') and f != 'v-pelea.js'} | {'public/arte/parte-3.js'}
de_tercera |= {f'public/arte/vinetas/{f}' for f in os.listdir(f'{RAIZ}/public/arte/vinetas')}
for n in (2, 3):
    marca = f'{RAIZ}/public/arte/parte-{n}.js'
    open(marca + '.tmp', 'w').write(f"window.__parte{n}='{version}';\n")
    os.replace(marca + '.tmp', marca)


def archivos():
    for carpeta, dirs, nombres in os.walk(RAIZ):
        dirs[:] = sorted(d for d in dirs if d not in FUERA_DIR and not (d == 'juego' and carpeta.endswith('luchadores')))
        for nombre in sorted(nombres):
            ruta = os.path.relpath(os.path.join(carpeta, nombre), RAIZ).replace(os.sep, '/')
            # las imágenes sueltas ya van en public/arte/imagenes.js y public/arte/fondos; npm run dev las saca solo
            if nombre.endswith(FUERA_FIN) or (ruta.startswith('src/assets/') and nombre.endswith('.webp')) or os.path.islink(f'{RAIZ}/{ruta}'):
                continue
            yield ruta


# Los dibujos y voces van como texto en base64. El .zip normal pierde un 3 % buscando repeticiones que no hay;
# con el filtro de zlib y toda su memoria pesan lo mismo que las imágenes sueltas. Lo abre cualquier descompresor.
if hasattr(zipfile, '_get_compressor'):
    zipfile._get_compressor = lambda tipo, nivel=None: zlib.compressobj(9, zlib.DEFLATED, -15, 9, zlib.Z_FILTERED) if tipo == zipfile.ZIP_DEFLATED else None


def empaca(nombre, rutas):
    destino = f'{SALIDA}/{nombre}'
    with zipfile.ZipFile(destino, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        for ruta in rutas:
            z.write(f'{RAIZ}/{ruta}', f'equilibriofight/{ruta}')
    peso = os.path.getsize(destino)
    print(f'{nombre}: {len(rutas)} archivos, {peso / 1e6:.1f} MB')
    if peso > LIMITE:
        sys.exit(f'{nombre} pasa del límite de envío ({LIMITE / 1e6:.0f} MB)')


todo = list(archivos())
faltan = (de_segunda | de_tercera) - set(todo)
if faltan:
    sys.exit(f'Faltan archivos: {sorted(faltan)}')
empaca('EquilibrioFight-1.zip', [r for r in todo if r not in de_segunda | de_tercera])
empaca('EquilibrioFight-2.zip', [r for r in todo if r in de_segunda])
empaca('EquilibrioFight-3.zip', [r for r in todo if r in de_tercera])
