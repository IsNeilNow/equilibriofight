"""Las cuatro variaciones de color de cada luchador. Cada una sale de un animal real o de una tela con historia, y se distingue de las demás de un vistazo.
nombre, energía (el color con que brilla), dos colores para su muestra y qué cambia."""
V=dict(
 gato=[
  ('Nieve','#5fd0ff',('#efe9e4','#1f3f8f'),dict(pelo='#efe9e4',melena='#5fa8cf',dobok='#1f3f8f',cinto='#e0a020',lentes='#f0a818',oreja='#f0a8b8',iris='#3aa0e0')),
  ('Canela','#ff9a3a',('#c06a2c','#17181f'),dict(pelo='#b8622a',melena='#3a2a26',dobok='#1c1d26',ribete='#d9a02a',cinto='#1f8a5a',lentes='#2fd08a',oreja='#f0b090',iris='#7ad04a')),
  ('Neón','#ff5ac8',('#6f7a92','#e0409a'),dict(pelo='#6f7a92',melena='#e0409a',dobok='#f6d0e2',ribete='#3a2350',cinto='#7a2fc0',lentes='#ff4fb0',oreja='#f7b3c8',iris='#b6f04a')),
  ('Jade','#3df0a8',('#5a3a2a','#1fa07a'),dict(pelo='#5a3a2a',melena='#1fa07a',dobok='#0f5a48',ribete='#e9d9a8',cinto='#f2ead6',lentes='#8af0c0',oreja='#c08a70',iris='#f0c040'))],
 caballo=[
  ('Palomina','#4aa0ff',('#d9a24e','#1c46a8'),dict(pelo='#d9a24e',crin='#f2e6c8',chaqueta='#1c46a8',pant='#e9e4da',negro='#22305c',rojo='#d9a02a',belfo='#8a6a50')),
  ('Tordilla','#b88aff',('#d8d9de','#5a2a8a'),dict(pelo='#d8d9de',crin='#8a93a6',chaqueta='#5a2a8a',pant='#2a2140',negro='#2a2140',cuero='#4a3a66',oro='#d0d7e0',rojo='#c9a0f0',belfo='#6a6672',lucero='#ffffff',iris='#4a90c0')),
  ('Azabache','#3df0a0',('#2a2a33','#0f7a5a'),dict(pelo='#30303a',crin='#c02434',chaqueta='#0f7a5a',pant='#f0ead8',negro='#143a30',rojo='#f0b73a',belfo='#1c1a20',cuero='#7a5a30',iris='#d0a020')),
  ('Alazana','#ffd24a',('#c9682e','#f1ece2'),dict(pelo='#c0622c',crin='#eccf8a',chaqueta='#f1ece2 #d9c9a8 #d9a02a',pant='#b01c2a',negro='#7a1420',rojo='#f0b73a',belfo='#6a3a2c',cuero='#8a2a24'))],
 ajolote=[
  ('Dorada','#ffd84a',('#f6cf5a','#7a3fd0'),dict(piel='#f6cf5a',bota='#6a2fb0',mascara='#7a3fd0',faja='#4a2190',oro='#f3efe6',branquia='#e8641c',encaje='#f0dcff',iris='#5a2a90')),
  ('Silvestre','#9af04a',('#5d7a4a','#e8a21c'),dict(piel='#66854f',bota='#d0551c',mascara='#e8a21c',faja='#8a2f10',oro='#f3efe6',branquia='#8a3f9a',encaje='#fff0c8',iris='#e0a020')),
  ('Eclipse','#4ae0ff',('#3d4560','#1fb8d8'),dict(piel='#465070',bota='#14a0c4',mascara='#e8edf3',faja='#14607a',branquia='#2ac0e8',encaje='#c8f8ff',iris='#60e0ff')),
  ('Carmesí','#ff4a4a',('#f7ece8','#b81420'),dict(piel='#f7ece8',bota='#b81420',mascara='#24222c',faja='#6a0c14',branquia='#d82434',encaje='#ffd8d4',iris='#c01828'))],
 perro=[
  ('Chocolate','#4a9aff',('#5a3524','#1c4fb4'),dict(pelo='#5a3524',fuego='#d9a066',guante='#1c4fb4',short='#1c4fb4',bota='#efe9df',iris='#e0b040')),
  ('Acero','#a8c4ff',('#6b7486','#e0a81c'),dict(pelo='#6b7486',fuego='#d8c4a8',guante='#e0a81c',short='#1b1c24',blanco='#f0c040',iris='#7ad0f0')),
  ('Arena','#4ae07a',('#c9a878','#1f8a4c'),dict(pelo='#c9a878',fuego='#f0dcb8',guante='#1f8a4c',short='#1f8a4c',bota='#a81a28',cuero='#5a2a1c')),
  ('Campeón','#b070ff',('#ece7df','#6a2fb0'),dict(pelo='#ece7df',fuego='#c98f6a',guante='#6a2fb0',short='#6a2fb0',blanco='#f0c040',bota='#3a1a66',iris='#5aa0e0'))],
 cuervo=[
  ('Cuervo blanco','#ffcf6a',('#ece9e6','#1c3fa8'),dict(pluma='#ece9e6',short='#1c3fa8',pico='#e8932a',pata='#d08a3a',rojo='#1c4fc4',iris='#40a0e8')),
  ('Quetzal','#3df08a',('#14805a','#b01c22'),dict(pluma='#14805a',short='#b01c22',pico='#e0b030',pata='#9a8440',rojo='#f3efe6',iris='#ffe04a')),
  ('Fénix','#ff7a2a',('#b02418','#f0b030'),dict(pluma='#b02418',pico='#f0b030',pata='#d08a2a',rojo='#f07a1c',iris='#fff04a')),
  ('Tormenta','#4ae8e8',('#8a93a3','#0f7a86'),dict(pluma='#8a93a3',short='#0f6a78',oro='#d8dee8',rojo='#12a0ac',pico='#3a3844',iris='#4ae8e8'))],
 panda=[
  ('Qinling','#5aa8ff',('#6b452c','#24508f'),dict(negro='#6b452c',blanco='#f0dfc0',tunica='#24508f',hojas='#4a86cc',lima='#e8c65a',cuenta='#1c3a6a',zapato='#2a2f48')),
  ('Otoño','#ff8a2a',('#8a2c14','#c8641c'),dict(negro='#8a2c14',blanco='#f7e6cf',tunica='#c8641c',hojas='#e08a24',lima='#ffd45a',cuenta='#5a1a0c',zapato='#4a2418')),
  ('Ciruelo','#ff6ab8',('#3a2450','#b8357a'),dict(negro='#42295a',blanco='#fbeaf0',tunica='#b8357a',hojas='#f07ab0',lima='#ffd6e8',cuenta='#7a1f5a',zapato='#3a2040')),
  ('Caligrafía','#ff5a4a',('#eae6e0','#2b2d36'),dict(tunica='#33353f',hojas='#8f949f',lima='#d3202c',cuerda='#c02430',cuenta='#b01c22',zapato='#1c1c22',cordon='#d3202c'))],
 oso=[
  ('Polar','#8adcff',('#ece8e0','#c01f2c'),dict(pelo='#ece8e0',hocico='#cfd8e2',malla='#c01f2c',marino='#3c0a14',bota='#1c4fb4',iris='#3a80c0')),
  ('Baribal','#ffc83a',('#2b2b33','#e0a81c'),dict(pelo='#2f2f38',hocico='#c9985e',malla='#e0a81c',marino='#8a5a0c',oro='#17151c',bota='#17151c',iris='#e0a020')),
  ('Plata','#ff5a5a',('#8b8f98','#1d1f2a'),dict(pelo='#8b8f98',hocico='#dcdee2',malla='#22242f',marino='#a81a28',oro='#e0303a',blanco='#c8ccd6',iris='#e0a040')),
  ('Miel','#5af07a',('#d9a04a','#14703c'),dict(pelo='#d9a04a',hocico='#f7e6bf',malla='#14703c',marino='#0a3a20',bota='#f0ece2',iris='#4a8a3a'))],
 mono=[
  ('Tití dorado','#ff8a3a',('#e07a1c','#1d2a52'),dict(pelo='#d8741c',cara='#7a4a3c',cresta='#c01c24',pant='#1d2a52',verde='#e8e2d6',amarillo='#f0b73a',azul='#c01c24',iris='#ffd04a')),
  ('Nevado','#6ab8ff',('#d8d4cc','#2a7ae0'),dict(pelo='#d8d4cc',cara='#e0786a',cresta='#2a7ae0',pant='#641826',verde='#f3efe6',amarillo='#2a7ae0',azul='#f0b73a',iris='#5a3a1c')),
  ('Azabache','#ffe04a',('#26262e','#e8b81c'),dict(pelo='#2b2b34',cara='#9a929e',cresta='#2ad060',pant='#e8b81c',verde='#1a1a22',amarillo='#2ab050',azul='#1a1a22',iris='#e05a2a')),
  ('Mandril','#d07aff',('#6a6a3a','#7a2fb0'),dict(pelo='#74743e',cara='#4a86d0',cresta='#e0304a',pant='#6a2a9c',verde='#f0b73a',amarillo='#e0304a',azul='#3ac0e0',iris='#ffb43a'))],
 tigre=[
  ('Tigre blanco','#8ad8ff',('#eceae6','#1c4fb4'),dict(pelo='#eceae6',blanco='#ffffff',pant='#16244a',vino='#1c4fb4',dorado='#c8d6ea',hondo='#0c1a3a',tela='#1c4fb4',iris='#4ac0f0')),
  ('Pantera','#ffc04a',('#33323c','#b01c2a'),dict(pelo='#3a3944',raya='#0b0a0e',blanco='#77757f',pant='#7a1420',vino='#a81a28',dorado='#f0c040',tela='#d8a01c',iris='#ffe04a')),
  ('Dorado','#5af0a0',('#e8c48a','#1f7a56'),dict(pelo='#e8c48a',raya='#a8622a',blanco='#fff6e4',pant='#14503c',vino='#1f7a56',dorado='#f0d080',hondo='#0a2a20',tela='#1f7a56',iris='#3a9a5a')),
  ('Maltés','#ff9a4a',('#5f7f9f','#d9641c'),dict(pelo='#5f7f9f',raya='#16202e',blanco='#dfe8f0',pant='#e4dccb',vino='#d9641c',dorado='#fff0d0',hondo='#8a3208',tela='#d9641c',iris='#ffb43a'))],
 rana=[
  ('Toro','#7af04a',('#4f9a2c','#c01c28'),dict(piel='#4f9a2c',crema='#f2efc0',faja='#7a1420',fleco='#c01c28',mancha='#2f6a1c',raya='#17300f',labio='#356f1e',dedos='#8ac85a')),
  ('Dardo azul','#4a9aff',('#1c5ae0','#e0a81c'),dict(piel='#1c5ae0',crema='#a8dcff',faja='#c8901c',fleco='#f0c83a',olas='#fff0c0',mancha='#0c1c5a',raya='#0a0f2a',labio='#143a9a',dedos='#4a8af0',iris='#ffb43a')),
  ('Dardo dorado','#ffd23a',('#f0b41c','#4a1f8a'),dict(piel='#f0b41c',crema='#fff3c8',faja='#4a1f8a',fleco='#7a3fd0',mancha='#6a4a08',raya='#2c2008',labio='#b87c10',dedos='#f7d060',iris='#d0301c')),
  ('Ciruela','#c07aff',('#7a3fa8','#0f7a7a'),dict(piel='#7a3fa8',crema='#f0d8ff',faja='#0f6a6a',fleco='#2ab0a8',mancha='#4a1f70',raya='#220a3a',labio='#5a2a85',dedos='#a878d8',iris='#b6f04a'))],
 pulpo=[
  ('Abismo','#4aa0ff',('#2a5fb8','#1b1c26'),dict(piel='#2a5fb8',ventosa='#b8d8f7',aleta='#1c3a7a',gi='#20212c #20212c #6a6470',tinta='#e8a82c',rojo='#f3efe6',ojo='#ffe08a')),
  ('Coral','#ff7a4a',('#d8502c','#1f2f5c'),dict(piel='#d8502c',ventosa='#ffd8c0',aleta='#8a2414',gi='#1f2f5c #1f2f5c #7f90c0',tinta='#ead9b8',rojo='#f0b73a',ojo='#f0f0a0',iris='#2a1a40')),
  ('Anillos azules','#ffe04a',('#e0b84a','#2a8ae0'),dict(piel='#e0b84a',ventosa='#2a8ae0',aleta='#8a6418',gi='#3a2a5a #3a2a5a #9a86c8',tinta='#f0c040',rojo='#2a8ae0',iris='#1c4fa0')),
  ('Fantasma','#e08aff',('#cfc3e0','#7a1c2a'),dict(piel='#cfc3e0',ventosa='#f7c8d8',aleta='#8a78b0',gi='#7a1c2a #7a1c2a #c87a84',tinta='#f3d8a0',rojo='#17151c',paja='#5a5060',madera='#3a2f44',ojo='#ff6a7a',iris='#4a0a1a'))])
