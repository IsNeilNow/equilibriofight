# EquilibrioFight

Juego de pelea 2D hecho con React, TypeScript estricto y three.js (solo como compositor plano; no hay modelos 3D).

## Jugar

- **Sin instalar nada:** el juego viene en tres archivos, `EquilibrioFight-1.zip`, `EquilibrioFight-2.zip` y `EquilibrioFight-3.zip`. Descomprime los tres en el mismo lugar (si pregunta, combina las carpetas) y abre `JUGAR.html` con doble clic (Chrome, Edge o Firefox). No lo saques de su carpeta: los dibujos, la música y las voces están al lado, en `public/`.
- **Con toda la tarjeta gráfica:** abre `JUGAR en Windows.bat`, `JUGAR en Mac.command` o `JUGAR en Linux.sh`, que están junto a `JUGAR.html`. Buscan Chrome, Edge o Brave y le piden que use la tarjeta de alto rendimiento; no instalan nada ni cambian la configuración. Ese navegador guarda su propio avance: si ya tenías partidas, llévalas con Opciones → *Guardar copia de todo*.
- Al abrir hay una pantalla de carga: deja listos los pinceles, los sombreados, las voces y todas las técnicas antes de la portada, para que nada se detenga después (`src/features/flow/arranque.ts`). Si el navegador está pintando con el procesador, ahí mismo lo dice y explica cómo encender la tarjeta.
- La parte 2 lleva los dibujos de Marc, Ryder, La Muerte Rosa, Neil y Maestro Andre y los otros colores de todos; la 3, las viñetas y las voces de la historia, las torres, el Infierno y los encuentros. Si cada .zip quedó en su propia carpeta, una junto a la otra, el juego también la encuentra; si falta, lo dice al abrir.
- **Desde el código** (Node 22.12 o superior, de [nodejs.org](https://nodejs.org)):

```bash
npm run dev          # la primera vez instala solo lo que falte y abre http://localhost:5173
npm test             # pruebas del motor, la historia y los candados
npm run build        # versión para subir a un servidor, en dist/
npm run build:single # rehace JUGAR.html, en dist-single/index.html (junta antes las imágenes)
npm run reparte      # lo anterior y además hace los tres .zip de la entrega, junto a esta carpeta
```

Las imágenes sueltas (menús, escenarios, retratos) viajan una sola vez, juntas en `public/arte/imagenes.js`. `npm run dev`, `npm test` y `npm run build` las sacan solos a `src/assets/` la primera vez; a mano: `node scripts/imagenes.mjs saca`. Si cambias alguna, `npm run build:single` las vuelve a juntar.

## Publicar en la web

Cada vez que se sube un cambio a la rama `main`, GitHub compila el juego y lo publica en GitHub Pages (`.github/workflows/pages.yml`). La versión web lleva los dibujos, las caras y los sonidos en binario (`scripts/web.ts`): pesa unos 980 MB y GitHub admite 1 GB, así que conviene vigilar el tamaño al agregar personajes.

## Peleadores y candados

Cuatro están desde el principio: Lucy, Kure, Zac y Tatti. Los otros siete salen en la selección como silueta con candado y se abren de uno en uno, cada quien con su propia hazaña:

| Peleador | Se abre con | O ganando en total |
| --- | --- | --- |
| Pam Pam | 3 peleas ganadas | 3 |
| Adán | 15 agarres conectados | 10 |
| Marc | un combo de 9 golpes | 16 |
| Ryder | 5 peleas ganadas sin perder un combate | 24 |
| La Muerte Rosa | 6 sentencias | 32 |
| Neil | una crónica terminada | 40 |
| Maestro Andre | subir la torre de 11 pisos en Difícil o más | no hay atajo |

En línea también cuentan, si ganaste tú. Una pelea abre a uno, nunca a varios: si dio para más, los demás quedan formados y salen al terminar las siguientes. La meta que sigue, con cuánto falta, se ve en la selección, en la victoria y al acabar un capítulo. Los agarres y los combos cuentan aunque pierdas; las peleas de práctica, no. Quien ya jugaba conserva a los que tenía. Las reglas están en `src/features/progreso/desbloqueo.ts`.

Para abrirlos todos de una vez, teclea `viper` en la pantalla de selección.

**Lo que se guarda** (partidas, candados y ajustes) queda en tres sitios del navegador: memoria local, base interna y una cookie. Si se borra uno, el juego lo repara con los otros. Para llevarte todo a otra computadora: Opciones → *Guardar copia de todo*. La lógica está en `src/shared/lib/guardado.ts` y `src/features/progreso/`.

## Controles

| Acción | Jugador 1 | Jugador 2 |
| --- | --- | --- |
| Moverse, saltar, agacharse | A D W S | Flechas |
| Puño ligero / fuerte | U / I | Num 1 / 2 |
| Patada ligera / fuerte | O / P | Num 4 / 5 |
| Agarre | J | Num 7 |
| Bloqueo | K | Num 8 |
| Especial | L | Num 9 |
| Burla | H | Num 3 |
| Pausa | Esc | Esc |

Sin teclado numérico, el jugador 2 puede usar la fila 1-9. Las teclas se cambian en Opciones. Hay soporte de mando.

- **Seis especiales** con `L` (o su gesto): solo, adelante, atrás, abajo, abajo y adelante, abajo y atrás.
- **Definitivo:** puño fuerte + patada fuerte, con 3 barras.
- **Especial EX:** mantén bloqueo durante el especial (1 barra).
- **Rompe-combos:** 2 barras mientras te golpean.
- **Bloqueo perfecto:** bloquea en los 6 frames previos al golpe.
- **Contraataque:** después de un bloqueo perfecto, puño fuerte. Cada quien responde con su propio golpe.

- **Súper:** dos veces abajo y adelante + un botón (1 barra). Si entra el primer golpe, empieza su cinemática: todo en blanco y negro menos la sangre.
- **Modo MAX:** bloqueo + agarre (1 barra, 9 segundos): +20 % de daño y cancelas un especial en otro.
- **Superespecial oculto:** cada personaje tiene uno. Solo sale en modo MAX, con dos barras y la vida en rojo. La lista de movimientos da una pista hasta que lo descubras.

Los menús también se manejan con flechas o con el control (cruceta, A/✕ acepta, B/○ vuelve).

La lista completa por personaje, con vista previa animada, está en el menú y en la pausa.

## Jugar en línea

En el menú, **Jugar en línea**. Una persona elige *Crear sala* y le toca un código de cinco letras; la otra lo escribe en *Entrar a una sala*. Cada quien pelea en su pantalla, con los controles del jugador 1.

- Los dos necesitan internet y la misma versión del juego. No hay que instalar nada ni crear cuentas.
- Las dos computadoras se buscan por dos caminos gratuitos a la vez (el directorio público de [PeerJS](https://peerjs.com) y tableros de [Nostr](https://nostr.com) con [Trystero](https://github.com/dmotz/trystero)) y sirve el primero que conteste. En cuanto se encuentran hablan directo entre ellas: por ahí solo pasan los botones, los nombres y lo que cada quien elige. Hablar directo quiere decir que cada computadora ve la dirección de internet de la otra, como en cualquier videollamada directa: comparte el código solo con quien quieras jugar.
- Quien abre la sala elige el mapa y sus reglas de violencia y tiempo; si a alguno de los dos no le gustan los desmembramientos, las sentencias o las escenas, no salen para ninguno.
- No hay pausa: con `Esc` se abre un menú, pero la pelea sigue.
- Algunas redes (de escuelas, oficinas o ciertos celulares) no dejan que dos computadoras hablen directo. Si pasa, el juego lo dice: suele bastar con cambiar de red.

Cómo está hecho (`src/features/online/`): las dos computadoras corren la misma pelea, cuadro por cuadro, con los mismos botones (`compas.ts`). Lo que aprieta cada quien vale unos cuadros después, lo justo para que alcance a llegar al otro lado; esa demora se ajusta sola según la red. Cada segundo comparan una huella del estado y, si se separaron, quien abrió la sala manda el bueno (`duelo.ts`). `redes.ts` las encuentra, `enlace.ts` abre los dos canales y `sala.ts` lleva quién está, qué eligió y cuándo arranca.

## Cinco colores por luchador

En la selección, debajo del nombre están sus cinco colores: el original y cuatro variaciones, cada una con su nombre (Nieve, Quetzal, Tigre blanco…). Se eligen con clic o toque, con `C` en el teclado (`Mayús + C` hacia atrás) o con Y/△ en el control. El juego recuerda el último que usaste con cada uno.

Dos iguales nunca salen del mismo color: el que ya lleva uno queda apagado para el otro. El color cambia el pelaje, la ropa, el retrato, la energía, la cinemática del súper y hasta los pedazos de las sentencias. En las crónicas todos salen con sus colores de siempre.

- `src/features/characters/tintes.ts`: nombres, energía y tabla de cada variación. Los datos (`tintes.json`) los escribe `escribe_tintes.py`.
- Cada dibujo sabe a qué color pertenece cada punto (`tonos`) y cuánta luz le toca a lo oscuro (`luz`); el juego lo repinta al vuelo en `rendering/tintaShader.ts` y, para retratos y láminas, en `shared/lib/tinte.ts`. Esos datos van aparte, en `public/arte/<luchador>-tintes.js`, y solo se piden cuando alguien usa otro color.
- Para cambiar una variación: `scripts/arte/luchadores/variaciones.py`.

## Modo historia

Trece crónicas con voces: una por luchador (un origen, 8 capítulos y tres finales), **Los que rompen, los que guardan** (9 capítulos con todos; se abre al terminar dos) y **La Marea Negra** (8 capítulos; se abre al terminar la anterior).

- La primera vez se abre con el **prólogo** (qué es el Pergamino, qué se gana y quiénes vienen). Con `Saltar` se omite lo que sea. Todos se vuelven a ver en la Sala de logros.
- Se cuenta **como historieta**: más de setecientas viñetas repartidas en páginas de uno a cuatro cuadros, que se van descubriendo con cada cosa que se dice, mezcladas con las escenas animadas. Los personajes que no pelean (maestras, hermanos, vecinos, público) tienen su propio dibujo y su retrato al hablar.
- **Automático o con clic:** se pregunta antes de empezar la historia y se cambia cuando sea, en la barra de la escena o en Opciones. En automático nunca se pasa de línea hasta que la voz termina; con clic, espera a que tú avances.
- Cada capítulo es escena, motivo, pelea y escena: antes de pelear, el narrador dice por qué pelea cada uno. Todo se puede omitir.
- Solo se juegan las crónicas de quienes ya abriste. Las dos campañas piden, además, que estén abiertos todos los que pelean en ellas. En las escenas: Enter, clic o A/✕ avanza; `Historial` enseña lo que ya se dijo; Esc pausa.
- Se guarda solo en cada paso, en tres partidas. La memoria es del navegador y de la carpeta donde está el juego: si vas a mover el juego o cambiar de navegador, usa **Guardar copia** y después **Abrir una copia**.
- Tres estrellas por capítulo: ganar, no perder combates y terminar con vida o con un superespecial.
- Si pierdes, vuelves con más vida, y puedes bajar la dificultad ahí mismo.

### Los tres finales

El premio del torneo es la última hoja del Pergamino: lo que escriba quien gane, amanece cierto. A qué final se llega depende de la dificultad **más baja** con la que ganaste una pelea en esa vuelta:

| Final | Dificultad | Qué pasa |
| --- | --- | --- |
| I. El deseo | Fácil o Normal | se queda a vivir en el mundo que escribió |
| II. El regreso | Difícil | lo borra y vuelve |
| III. La verdad | Experto o Leyenda | no escribe nada y cierra la herida que traía desde el origen |

Para buscar otro final: en la lista de capítulos, **Otra vuelta**. Los que ya viste se quedan en la **Sala de logros**. Las láminas de los mundos están en `src/assets/mundos/` y se vuelven a dibujar con `python3 scripts/arte/mundos.py [luchador…]`. Las de los dos momentos de cada quien, el que lo marcó (`origen`) y el que se lo quitó de encima (`verdad`), están en `src/assets/laminas/` y salen de `python3 scripts/arte/origenes.py [gato-origen…]`.

## Las torres

De 5, 9 y 11 pisos, una de cada una por peleador: 33 crónicas cortas que se sueñan y se responden una pregunta. No tocan la historia principal. La de 9 aguanta cinco caídas y trae condiciones en algunos pisos; la de 11, tres caídas, y hasta arriba te esperas tú. Están en `src/features/torre/` y sus textos en `src/features/story/guiones/torres/`.

## Infierno

Se abre con los 33 finales. Once círculos, una sola vida que no se rellena del todo y nadie guarda la partida. Usa una dificultad propia, por encima de Leyenda.

## Logros

Cerca de cincuenta, unos a la vista y otros ocultos (los ocultos solo dan una pista). Con los finales, los orígenes y las torres, se ven en la **Sala de logros**. Las reglas están en `src/features/logros/logros.ts`.

### Escribir o cambiar la historia

Los guiones son texto en `src/features/story/guiones/*.txt`. Si algo está mal escrito, el juego dice el archivo y la línea.

```
=== Título | Subtítulo            empieza un capítulo (=== ORIGEN | Título · nota, y === FIN I, FIN II y FIN III | Título)
[motivo "Por qué pelea." "Por qué pelea el otro."]   obligatorio en cada capítulo
[lugar muelle atardecer lluvia]   lugar + dia, atardecer, noche, amanecer, recuerdo, tinta + clima
                                  y la luz de los mundos: perfecto, cena, guerra, oro, hielo, fiesta, niebla, hondo
[escribe gato "Que nadie…"]       alguien escribe en la última hoja (o `todos`)
[mundo gato "Donde nadie se cae"]  la lámina del mundo que amaneció, a pantalla completa
[lamina gato origen]               el momento que marcó a alguien (o `verdad`), a pantalla completa mientras siguen hablando; se quita con [quita]
[musica muelle]                   [silencio] la quita
[pon gato -1]                     ya está ahí; [entra perro 1.3] llega caminando
[pon nino=pulpo 0.6 chico "Tako"] otro nombre; chico, grande, sombra, herido, atras, canas, tono:150
[camara cara gato]                cara, cerca, bajo, dos, plano, lejos, suelo
[viaja gato pasillo noche]        viene corriendo desde el fondo del lugar
[ataca oso perro hk cae]          un golpe coreografiado; respuesta: (nada) lo encaja, cae o bloquea
[corre caballo -1] [salta mono 2] entra o cruza corriendo; salta
gato: Hola.                       sin marca, la cara sale del texto y del carácter
gato(harto): Ajá.                 grita, rie, calma, serio, alegre, enojo, triste, llora, sorpresa, miedo, picaro, duda, pena, amor, harto, orgullo
[signo oso corazon]               gota vena corazon duda alerta puntos nota foco alma brillo nube sueno; [signo todos gota]
[fondo flores oso] [fondo nada]   el lugar se borra y queda el ánimo: rayos flores tormenta brillos sombra hielo
[gag disco]                       chistes con su sonido y su pausa: disco grillos redoble trombon fanfarria
[zukon perro]                     se cae de espaldas y se levanta; [zukon todos]
@Voz: Fuera de cuadro.            > Narración.
[pagina ab gato/rincon gato/libro]  página de historieta: un cuadro (g), dos (d ab ba), tres (t i e) o cuatro (c). Cada cosa que se dice
                                  descubre el cuadro que sigue; se quita con [quita]. Mientras está abierta puede hablar cualquiera
[vineta perro:mirada cuervo:grito perro:grito "¡Texto!"]   página de manga en tinta: tres cuadros con mirada, grito o dolor
[objeto carta "Texto"] [quita]    también: [cae x] [levanta x] [hace x hk] [va x 1] [sale x] [aura x] [tiembla] [destello] [titulo "..."]
--- perro bangkok herido luz:noche   la pelea. Reglas: herido contrarreloj resiste unico furia gigante viento, +1; `mono+oso` relevos; `gato~` su sombra
```

## Cuerpo, huesos rotos y remates

El cuerpo tiene 16 zonas (cabeza, cuello, torso, abdomen y, por lado, brazo, antebrazo, mano, pierna, pantorrilla y pie). Cada zona acumula su propio daño: sana, herida, rota o perdida. La silueta junto al retrato lo muestra.

- **Pega donde duele:** una zona herida recibe hasta 40 % más de daño. Si golpeas con una parte herida, haces hasta 40 % menos. El aviso sale bajo la barra de vida.
- **Se ve por dentro:** al romperse una zona, una radiografía enseña cómo se agrieta y se parte ese hueso o cómo sangra ese órgano. Los golpes sobre algo ya lastimado lo dejan ver un instante por una lente.

- **Perder un miembro en la pelea:** el rival tiene 40 % de vida o menos, el miembro ya recibió 12 % de su vida en daño y entra un golpe de 80 o más. Se corta por el codo o la rodilla, como máximo dos por combate. Cabeza, torso y cortes altos quedan para las sentencias.
- **Qué cambia:** sin antebrazo no hay agarres y sus golpes llegan cortos; sin pantorrilla se camina despacio, no hay carrera y la caja baja se estrecha. Las piezas se quedan en el suelo y se patean al caminar. En el siguiente combate el cuerpo vuelve completo.
- **Historia:** en las peleas marcadas como limpias nadie pierde partes.
- **Opciones:** sangre, intensidad de efectos, desmembramientos, daño visible, sentencias y escenas de los definitivos, cada uno por separado.

### La sangre

- **En el cuerpo** (`harm` y `bleed` en `rendering/tintaShader.ts`) se comporta según lo que la recibe, con el mismo mapa de materiales de la luz: en el **pelo** se mete entre las hebras, las oscurece y las junta en mechones; la **tela** la absorbe por el tejido, sin brillo; en la **piel mojada**, el cuero y el metal queda encima, escurre en hilos con su gota y refleja la luz. Sale clara y se va secando.
- **Los tajos** se abren con su labio de carne viva y chorrean; los **cortes** enseñan músculo, grasa, hueso con médula y vasos, y todo alrededor queda empapado.
- **Fuera del cuerpo** (`rendering/sangre.ts` y `effects.ts`): salpicaduras que se rasgan en hilos y cuentas, gotas que rebotan, manchas con los dedos hacia donde iba el golpe, charcos que avanzan solos, lente que escurre y pedazos bañados.
- Las formas se pintan una sola vez: `python3 scripts/arte/sangre.py` dibuja la huella y `sangre.c` calcula la altura del líquido con la tensión de la orilla y cuánta luz lo atraviesa. Sin tarjeta gráfica, las heridas de cada dibujo se calculan en chico y solo cuando algo cambia.

La lógica está en `combat/anatomy.ts`; los límites son constantes en ese archivo y en `trySever` (`combat/engine.ts`). `combat/disciplines.ts` guarda el papel y el rasgo de cada arte marcial (los luchadores agarran en pleno combo, la pateadora encadena patadas, el boxeador se recupera antes…) y `combat/ai.ts` hace que la computadora pelee según ese papel.

## La sentencia

El remate del combate. Cuando el rival queda mareado y el narrador grita «¡Ejecútalo!», haz el gesto (está en la lista de movimientos, dos por peleador). Corre por fases, con los controles apagados:

`idle → dramatic_zoom → attack → impact_slowmo → victory`

- `combat/sentencia.ts`: las reglas, en funciones puras. Cada golpe de la escena avisa si es de los fuertes y cuál es el último.
- `fight/useSentenceSequence.ts` lleva el reloj de la fase con un solo ciclo que se limpia solo, y `fight/SentenceOverlay.tsx` pone la viñeta, el destello, la sacudida y el letrero.
- `characters/tiempos.ts`: primero el golpe y luego el daño. En el guion cada paso dice en qué instante entra un golpe; quien pega sale antes, lo que tarda ese movimiento en llegar, y los golpes fuertes se quedan un instante en cámara lenta.
- `rendering/alcance.ts`: en el impacto, quien pega se acomoda unos centímetros hasta tocar de verdad a ese rival, sea flaco o ancho. Vale para toda la pelea, en las 121 combinaciones.
- `rendering/camaraSentencia.ts`: la cámara baja hasta el piso cuando el golpe va a las piernas, y gira alrededor de los dos. Son los mismos dibujos: cada uno trae la profundidad de la escultura con la que se entintó (`scripts/arte/luchadores/profundidad.py`).

## Quien pierde no se rinde

Si nadie dicta sentencia, el que cayó se incorpora y dice una de sus doce frases, con voz, y no repite ninguna hasta haberlas dicho todas. En línea las dos pantallas dicen la misma. Maestro Andre es el único que habla al ganar: le tiende la mano a su rival, y el rival contesta. Con cualquier golpe se pasa de largo. Las frases están en `src/features/characters/caidos.json`; para cambiar una hay que volver a grabarla (`scripts/sonido/voces.py … pelea`).

## Los saltos

Cada quien salta según su peso y su arte marcial (`JUMP_PROFILES` y `BACKWARD` en `combat/saltos.ts`):

| | Hacia atrás | Giro máximo |
| --- | --- | --- |
| Lucy, taekwondo | paso atrás en guardia, con la rodilla arriba | 12° |
| Kure | planea | 0° |
| Tatti, Zac, Ryder, Maestro Andre | repliegue corto sin bajar la guardia | 0° |
| Pam Pam, Adán, Neil | brinco bajo que cae a plomo | 0° |
| La Muerte Rosa, lucha libre | arco con el pecho al cielo; no da la vuelta | 30° |
| Marc, capoeira | una sola voltereta | 360° |

El giro va escrito en cada dibujo, no se suma cuadro a cuadro: al caer, al recibir un golpe o al empezar una sentencia, el cuerpo ya está derecho. Hay pruebas de todo esto.

## Los golpes: sonido, sangre y chispas

El motor dice de cada golpe con cuánta fuerza entró (`light`, `medium`, `heavy`, `brutal`) y por dónde venía. De ahí salen la pausa, el sonido y lo que se ve.

- `audio/combatAudio.ts`: ligero seco, medio con cuerpo, fuerte grave, bloqueo sordo, y crítico y sentencia en capas. Cada golpe tiene su propia fuente, así que un combo no corta nada, y entre dos iguales cambian la toma, el tono y el volumen. Los archivos están en `public/sounds/sfx/`: si cambias uno por otro con el mismo nombre, corre `npm run golpes` y también sonará al abrir `JUGAR.html` con doble clic. Si falta alguno, se hace al momento con osciladores y ruido (`audio/sintesis.ts`).
- `rendering/HitEffects.ts`: destello, sangre hacia donde iba el puño, cámara que se deja llevar y chispas con aire al bloquear. Los números de cada fuerza están en `SPLASH`.
- `rendering/FlameAura.ts`: el fuego de la energía. Nace de la silueta del dibujo y sube solo; más alto en modo MAX y en la sentencia.

## Los súper

Cada peleador tiene una escena propia en `src/features/combat/supers.ts`. Se escribe como un guion de cine: `take` es una toma, `hit` un golpe suyo (los impactos caen solos en el frame en que llega el puño o el pie) y `grab` una llave en la que el rival viaja en las manos. El definitivo y el oculto usan el mismo sistema.

- `rendering/noir.ts`: el blanco y negro con trama de manga. Todo material pasa por él, salvo los de sangre.
- `rendering/cinema.ts`: fondos de tinta, primeros planos (mirada, grito y dolor) y la mancha del último golpe.
- Cada primer plano suena según quién es y por qué grita: la mirada es un gruñido entre dientes; el grito cambia si es un súper, un definitivo, un oculto o un remate; el dolor lo pone el que lo recibe (`face` en `audio/audioEngine.ts`).
- En Opciones se pueden apagar las escenas; entonces el súper pega como una ráfaga normal.

## Gráficos: luz, profundidad y fondos vivos

| Calidad gráfica (Opciones) | Qué enciende |
| --- | --- |
| Automática | Mide la computadora al abrir y elige sola uno de los cuatro niveles; si la pelea no va fluida, baja uno |
| Mínima | Para equipos sin tarjeta gráfica. La luz viene ya pintada en cada dibujo y en cada fondo: se ve casi igual y no cuesta nada por cuadro |
| Baja | Lo mismo, con dibujos más grandes y menús a 60 cuadros |
| Media | La luz se calcula en vivo: volumen, sombras suaves, lámparas que alumbran, niebla y cáusticas en movimiento |
| Alta | Además: resplandor, mapeo de tono y más resolución |

Todos los niveles pintan a la resolución de la pantalla. Si la pelea va lenta, el juego achica un poco la imagen (`rendering/ritmo.ts`); los dibujos y la velocidad no cambian.

### Los once efectos de luz

Van encima del dibujo, sin repintarlo. Cada punto de un luchador sabe de qué está hecho (`characters/materia.json`, lo aprende `scripts/arte/materia.py` de sus propios colores): qué tan áspero es, cuánto brilla, si deja pasar la luz y si tiene pelo.

| Efecto | Dónde está |
| --- | --- |
| Ruido procedural | `shared/lib/ruido.ts`: poros, hebras y grano de pigmento, sin imágenes |
| Mapa de normales | El tomo `volumen` de cada luchador; en los fondos, el relieve se saca de la pintura |
| Mapa de rugosidad | `materia.json` en los cuerpos; `floor` en `rendering/stages.ts` para los pisos |
| Oclusión ambiental | Pliegues, axilas, pies y rincones: `rendering/luzCuerpo.ts` y `rendering/fondos/revelado.ts` |
| Sombras direccionales suaves | `rendering/sombras.ts`: del sol de cada lugar y de cada lámpara; en Mínima y Baja, la silueta tendida |
| Dispersión subsuperficial | Orejas, membranas, branquias y dedos se encienden por dentro a contraluz |
| Reflejo planar | El lugar entero y los luchadores en el piso, más borroso mientras más áspero |
| Cáusticas de agua | `rendering/causticas.ts`; pintadas en la lámina en Mínima y Baja |
| Luz de borde Fresnel | El filo que dan el cielo y los letreros en el contorno del cuerpo |
| Niebla volumétrica | `rendering/bruma.ts`: rayos que los cuerpos cortan al pasar |
| Resplandor emisivo | Faroles, fuego y energía: `rendering/acabado.ts` y los halos de `revelado.ts` |

En Mínima y Baja esas cuentas se hacen una sola vez, al cargar: las de los luchadores en un hilo aparte (`shared/lib/revelador.worker.ts`, con el cálculo en WebAssembly: `scripts/luz/revelador.c`, que se compila con `python3 scripts/luz/compila.py`) y las de los fondos en `rendering/fondos/revelado.ts`.

### Para que corra en cualquier computadora

- `shared/lib/equipo.ts`: la medición y lo que enciende cada nivel (píxeles por cuadro, tamaño de los dibujos, cuántos se quedan en la memoria de video).
- Los dibujos de cada luchador van en tres tomos (`public/arte/<luchador>-1.js`, `-2`, `-3`): lo que usa siempre, sus golpes, y sus escenas con los huesos. `shared/lib/arte.ts` trae solo el tomo que hace falta y `rendering/carrete.ts` sube a la tarjeta solo los dibujos que se van a ver, un poco antes de que toquen.
- Cada escenario viaja aparte, en `public/arte/fondos/`, y se carga al entrar.
- Los menús animados saltan cuadros en los niveles bajos (`sceneFps`); la pelea nunca pierde pasos: el motor avanza siempre a 60 por segundo.
- Antes de cada pelea se ensayan sus escenas en un lienzo diminuto (`rendering/ensayo.ts`): sombreados traducidos, imágenes subidas y remates con sus piezas listos. Por eso el remate, su repetición y la victoria no se detienen.
- `scripts/arte/contornos.py` mide hasta dónde llega cada figura en 14 franjas: lo transparente de alrededor no se pinta.
- Los paquetes grandes se leen de dos en dos y cada trozo de memoria se suelta en cuanto se usa (`free` en `shared/lib/bytes.ts`). Con menos de 8 GB de memoria, los dibujos se guardan un poco más chicos.

- **Sombras suaves** (`rendering/sombras.ts`): salen de la silueta real de cada pose. Son nítidas en los pies y se difuminan hacia la cabeza, y caen hacia donde manda la luz de cada lugar (`sun` en `rendering/stages.ts`).
- **Oclusión ambiental:** en los pliegues del cuerpo (la mide el motor de dibujo y la guarda en el tomo `volumen` de cada luchador), donde los pies tocan el piso y donde un cuerpo tapa a otro.
- **Cáusticas** (`rendering/causticas.ts`): una malla de rayos cruza un agua con olas y se junta en el fondo. Solo aparecen donde hay agua: Casa de la Marea, Fondo del Mar, La Compuerta, el pantano…
- **Mapeo de tono** (`rendering/acabado.ts`): la curva no toca los colores del dibujo; solo frena las luces que pasan de blanco para que conserven su color.
- **Luces de color:** cada escenario tiene dos, una por lado (`neon` y `glow`). Pesan más de noche, casi nada en un recuerdo y nada en el mundo de tinta (`NEON_BY_MOOD`). El fuego y la energía alumbran el piso y los cuerpos.
- **Reflejos:** en los pisos que brillan (`floor` en `rendering/stages.ts`) se reflejan el lugar y los cuerpos.

### Fondos vivos

Cada uno de los 21 lugares está separado en capas, y cada punto sabe a qué distancia está: al mover o acercar la cámara, lo cercano corre más que lo lejano. Todo está en `rendering/fondos/`:

- `lugares.ts`: qué tiene cada lugar. `depths` dice dónde están el horizonte y la pared; `pieces`, los elementos sueltos y su cercanía (1 = plano de pelea, 0 = infinito); `extras`, lo que vuela, humea o alumbra.
- `zonas.ts`: los movimientos que se le pueden dar a una parte de la lámina: `cuelga`, `planta`, `tela`, `vela`, `hilera`, `soga`, `agua`, `luz`… Las medidas van en píxeles de la lámina (3072 × 960).
- `vivos.ts`: aves, peces, humo, niebla, haces de luz, chorros, ruedas y copos. `clima.ts`: lluvia, pétalos y brasas en dos profundidades.

```bash
python3 scripts/arte/capas.py muelle     # separa la lámina en capas con el mismo dibujo y la misma tinta
python3 scripts/arte/frentes.py muelle   # primer plano desenfocado
python3 scripts/arte/vistas.py muelle    # la imagen completa y quieta que usan los menús
```

## Saltos, agarres y reacciones

- **Cada quien salta según lo que pesa** (`combat/saltos.ts`): cuánto se agacha, qué tan alto y lejos llega, cuánto tarda en subir y en caer, y cuánto tarda en reponerse al tocar el piso. Los mismos números usa el motor de dibujo en `scripts/arte/luchadores/saltos.py`, así que el cuerpo y la trayectoria siempre coinciden. Lucy cae en cuatro apoyos sin ruido; Adán hace temblar el piso.
- **…y se levanta a su manera** (`scripts/arte/luchadores/tumbos.py`): Lucy de un latigazo, Marc rodando por las manos, Pam Pam meciéndose como tentetieso, Zac apoyado en el guante, Adán en cuatro patas. El ligero rebota al caer; el pesado se queda pegado al piso.
- **Agarres** (`combat/llaves.ts`): cada llave es un guion de momentos: con qué mano o pierna lo sujeta, de qué parte del cuerpo, cuánto gira y dónde se estrella. El cuerpo del rival va en las manos cuadro por cuadro, con los pies en el piso hasta que lo levantan, y el brazo del lado de la cámara lo cruza por delante (`clutch` en `rendering/SpriteFighter.ts`). `victima.py` dibuja las posturas de quien lo sufre. Dos de ellas no se animan: `v-nuca` y `v-codo` son una escala de alturas, y el juego toma el dibujo que deja la nuca o la muñeca justo donde están las manos del otro; si lo bajan, se dobla, y si lo suben, se estira. Una prueba revisa que las manos toquen lo que sujetan, con todos contra todos.
- **Reacciones:** `scripts/arte/luchadores/trayectos.py` mide en los dibujos por dónde viaja cada puño y cada pie (de frente, de lado, de abajo, de arriba o al ras) y lo guarda en `combat/trayectos.json`; con eso la cabeza sale hacia donde la mandó el golpe, una barrida lo tira ahí mismo, de costado, y un aturdimiento largo termina en tambaleo.
- **En la lista de movimientos** cada golpe, agarre y combo se ve completo contra una sombra de tinta: `moveset/demo.ts` hace la jugada con el motor de la pelea y la repite.

### Manos y pies que sí pisan

- `scripts/arte/luchadores/acrobacias.py`: los movimientos en que el cuerpo da la vuelta (el aú, la bananeira, el tornillo, la mariposa de wushu…). Cada llave dice qué mano o qué pie carga el peso; el lugar del cuerpo sale de ahí, no al revés.
- `scripts/arte/luchadores/mecanica.py`: todos los demás golpes. La fuerza sube del piso a la cadera, de la cadera al pecho y del pecho a la mano o al pie; el talón de atrás se levanta cuando la cadera entra; el pie que carga se queda plantado o da un paso; y lo que salta sube y baja en parábola.
- `rendering/apoyo.ts`: ya en la pelea, lo que está apoyado no patina entre un dibujo y el siguiente.

### Dibujar una técnica

Todo lo de los peleadores está en `scripts/arte/luchadores/`:

- `repertorio.py`: unas 125 posturas clave de cuerpo entero (pelvis, pecho, cabeza, manos, codos, pies y rodillas).
- `propios.py`: el repertorio propio de cada quien; ningún golpe se comparte entre dos peleadores.
- `coreo.py`: qué posturas lleva cada golpe de cada peleador, con su expresión, y las guardias, reacciones, victorias y remates.
- `saltos.py`: el despegue, el vuelo y la caída de cada quien. `tumbos.py`: cómo rebota y cómo se levanta. `victima.py`: cómo se ve el cuerpo sujetado, volteado o golpeado desde cada lado. `trayectos.py`: por dónde viaja cada golpe.
- `vivos.py`: huesos, proporciones y topes de cada articulación. Codos, cuello y espalda no pasan de lo que da un cuerpo.
- `estampa.py` y `bordados.py`: telas, franjas, trenzas y bordados de cada luchador, pintados en coordenadas del cuerpo para que sigan la pose. `piezas10.py`: corona y hombreras de hojas, muñequeras, sombrero tejido, bastón de dragón. `golpes10.py` y `golpes15.py`: golpes en cinco tiempos (carga, cadera, contacto, seguimiento, regreso), el contraataque y la derrota de cada quien.
- `colores.py`: los colores con nombre de cada luchador. `variaciones.py`: sus cuatro variaciones. `tintes.py` y `escribe_tintes.py`: comparan dibujos hechos en los dos colores y aprenden cómo pasar de uno a otro sin volver a dibujar.
- `figuras.py`, `anat.py`: músculos, ropa, cabezas y colores. `interior.py`: esqueleto y órganos.
- `ropa.py`: la tela envuelve al cuerpo y manos y piernas se separan de lo que no deben atravesar. `audita.py` lo mide cuadro por cuadro.
- `fisica.py`: cintos, faldones, colas, pelo, listones y cadenas se simulan a 240 pasos por segundo dentro de cada animación: pesan, frenan con el aire y chocan con piernas y cadera. `pliegues.py` traza las arrugas de cada prenda.
- `pelaje.py` y `pelo.cpp`: el pelo de cada animal, uno por uno (largo, peinado y mechones según la especie; plumas en el cuervo). Los que no tienen pelo —rana, pulpo y ajolote— no lo llevan. `detalles.py`: cicatrices y bigotes.
- `gestos.py`, `habla.py`: las caras y los gestos de la historia. `bustos.py`: retratos que hablan, primeros planos y siluetas de la portada.
- `scripts/arte/vinetas.py`: las viñetas. Cada crónica tiene su guion gráfico en `historieta/<crónica>.py`; `python3 scripts/arte/vinetas.py gato` dibuja las que falten y `… hoja gato` hace una hoja para revisarlas. `secundarios.py` y `gente.py`: los personajes que no pelean; `cosas.py`: la utilería.
- `tinta.py` y `esc3.cpp`: convierten la escultura en dibujo 2D con contorno y sombras. `volumen.py`: hacia dónde mira cada punto y cuánto lo tapa el propio cuerpo.

```bash
cd scripts/arte/luchadores
g++ -O3 -march=native -mprefer-vector-width=512 -ffast-math -fopenmp -shared -fPIC -fpermissive -w esc3.cpp -o esc.so -lm
g++ -O3 -march=native -ffast-math -shared -fPIC -std=c++17 pelo.cpp -o pelo.so -lm
python3 exporta.py oso && python3 extras.py oso   # fotogramas con su volumen; después láminas, retratos y pedazos
python3 bustos.py caras oso && python3 bustos.py primeros oso && python3 bustos.py siluetas
python3 escribe_tintes.py ../../../src/features/characters/tintes.json oso   # solo si cambian sus colores
cd ../../.. && npm run assets -- oso              # lo empaqueta para el juego
```

Entre un dibujo y el siguiente, el juego sigue meciendo la tela, el pelo y las colas (`drift` en `rendering/tintaShader.ts`): `exporta.py` guarda en `zonas` qué tan suelto va cada punto.

`golpes.json` guarda la duración de cada golpe para repartir los dibujos. Si cambias tiempos en `characters/`, actualízalo.

## Letra, escrituras y emblema

- `scripts/arte/pincel.py`: la letra propia del juego, descrita por los trazos que daría la mano. Saca dos cortes («Pincel» para lo chico, «Pincel Seco» para lo grande), los brochazos y el sello rojo 균형, «equilibrio».
- `scripts/arte/escrituras.py`: el arte marcial de cada peleador en la escritura de su origen (`src/features/characters/escritura.ts`): 태권도, มวยไทย, 太極拳, 武術, 相撲, 柔術, سيلت, ΠΑΛΗ y los carteles de BOXING, CAPOEIRA y LUCHA LIBRE.
- `scripts/arte/sello.py`: el emblema, el yin y yang con sus astas, a partir de `emblema.json`.
- `scripts/arte/ui.py logo` y `scripts/arte/onoma.py`: el logotipo y las onomatopeyas con la misma letra.

## Fundación Equilibrio

La historia usa ideas de la Fundación Deportiva Equilibrio (Colombia, 2009): el sistema VIPER de la cobra, la rosa 강인함, el yin-yang con sus astas 조화, la pirámide y el lema. Hay una pantalla propia en el menú (`src/features/fundacion/`) y un escenario, el *Club Equilibrio*.

## Sonido

```bash
python3 scripts/sonido/efectos.py && python3 scripts/sonido/golpes.py   # efectos de menús, especiales y ambiente
CC0=<grabaciones> python3 scripts/sonido/impactos.py                     # los golpes de la pelea, a public/sounds/sfx/
ST3=<modelo> python3 scripts/sonido/narrador.py public/sounds/announcer  # el narrador
python3 scripts/sonido/musica.py                                        # 26 temas en tres capas: tema, ritmo y furia
ST3=<modelo> OIDO=<whisper-base> NISQA=<repositorio NISQA> python3 scripts/sonido/voces.py <salida>   # voces actuadas, sin conexión
FUENTES=<grabaciones> CED=<modelo CED> python3 scripts/sonido/gritos.py <salida>                       # gritos de personas y animales
python3 scripts/sonido/empaca.py <salida>                               # los lleva a public/sonido/
```

Lo que **hablan** se graba sin conexión con [Supertonic 3](https://github.com/supertone-inc/supertonic) (código MIT; modelo con licencia OpenRAIL-M):

- `voces.py`: el reparto. Cada personaje tiene su voz, su garganta, su ritmo y su manera de decir según la emoción de la línea. La línea se dice entera, sin pegar pedazos, y la garganta más grande o más chica sale como en una cinta, sin deformar la voz ni ponerle eco.
- `motorvoz.py`: graba cuatro tomas de cada línea.
- `oido.py`: escoge la mejor con tres jurados: [NISQA-TTS](https://github.com/gabrielmittag/NISQA), una red entrenada con lo que la gente opina de voces sintéticas y que califica de 1 a 5 qué tan humana suena; Whisper, que escribe lo que oye para comprobar que se entiende, y la entonación, que tiene que moverse como pide la emoción.

El **narrador** (`audio/announcer.ts` y el gancho `useAnnouncer`) habla solo en español y nunca se encima: lo que se le pide se forma y sale en orden. Sus frases son archivos sueltos en `public/sounds/announcer/`; si falta uno, lo dice la voz en español del navegador.

Lo que **gritan** no es sintético: `gritos.py` toma grabaciones de personas y de animales de verdad, las lleva al tono de cada peleador, hace que su bestia siga la fuerza de la voz y elige la mezcla que un reconocedor de sonidos (CED) oye más como grito, rugido o quejido. De ahí salen los esfuerzos sin palabras, los quejidos, los KO y lo que suena cuando una cara llena la pantalla. Autores y licencias: `scripts/sonido/CREDITOS.md`.

Cada línea se identifica por su texto: si cambias un diálogo, vuelve a correr `voces.py` y solo graba lo nuevo; mientras tanto, esa línea sale sin voz.

## Estructura

```
src/
  features/
    animation/    clips y medidas de los dibujos
    characters/   tipos y datos de los 11 luchadores (roster/)
    combat/       motor puro: entrada, colisión, daño por zonas, estilos, IA, cinemáticas y pruebas
    rendering/    dibujo 2D, luz, sombras, heridas, sangre, radiografías, súper a pantalla completa y 21 escenarios vivos (fondos/)
    fight/        sesión de pelea, HUD, pausa y controles
    moveset/      lista de movimientos y vistas previas
    menu/         menú con escenas vivas, luchadores, mapas, opciones y controles
    flow/         portada, transiciones, carga «VS» y victoria
    story/        guiones, escenas, partidas guardadas, reglas y torre
    progreso/     candados y presentación de peleadores nuevos
    fundacion/    pantalla de la Fundación Equilibrio
    audio/        música en capas, efectos, ambientes y voces
  shared/         utilidades, guardado y componentes comunes
  assets/<id>/    arte de cada personaje
public/arte/      fotogramas de cada peleador
public/sonido/    música y voces, en paquetes
public/sounds/    golpes (`sfx/`) y narrador (`announcer/`), archivos sueltos que se pueden cambiar
scripts/          generación de recursos
```
