import * as THREE from 'three';
import { MoodPlate } from '../story/escena/Fondo';
import { graphics } from '../../shared/lib/equipo';
import { everyMist } from './bruma';
import { everyFlame } from './FlameAura';
import { everyFilm } from './cinema';
import { everyStamp } from './estampa';
import { everySheet } from './fondos/lamina';
import { everyStep } from './fondos/revelado';
import { everyLiving } from './fondos/vivos';
import { Pool } from './sangre';
import { SoftSpot } from './sombras';
import { everySkin } from './SpriteFighter';
import { everyInk } from './tintaViva';

/** Una muestra de todo lo que el juego puede pintar en sus 21 escenarios: con esto la tarjeta lo aprende antes de jugar, y no a media pelea. */
export function everyKind(): THREE.Group {
  const group = new THREE.Group();
  group.add(...everySheet(), ...everyLiving(), ...everyStamp(), ...everySkin(), ...everyFlame(), ...everyInk(), ...everyStep(), ...everyFilm(), new Pool(0, new THREE.Vector3(1, 1, 1)).mesh, ...(graphics().light ? everyMist() : []), new SoftSpot().mesh, new MoodPlate().mesh);
  return group;
}
