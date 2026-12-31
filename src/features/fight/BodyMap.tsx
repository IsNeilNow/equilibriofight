import { memo } from 'react';
import { ZONE_IDS, type ZoneId } from '../combat/anatomy';

/** Cuerpo de peleador visto de frente, un trazo por zona. El lado izquierdo es el derecho en espejo. */
const SHAPES: Readonly<Record<string, string>> = {
  cabeza: 'M23.500 9.500c0-5.500 2.800-8.500 6.500-8.500s6.500 3 6.500 8.500c0 4.500-2.600 7.500-6.500 7.500s-6.500-3-6.500-7.500Z',
  cuello: 'M26 16.500c2.500 1.500 5.500 1.500 8 0l2 4.800c-4 1-8 1-12 0Z',
  torso: 'M18 22.500c4-2 8-2 12-.800 4-1.200 8-1.200 12 .800 1.200 5.500-.800 11-3.800 15.700H21.800c-3-4.700-5-10.200-3.800-15.700Z',
  abdomen: 'M22.300 39.500h15.400c-.300 4-.200 7.500 1.300 11.300-5.500 2.700-12.500 2.700-18 0 1.500-3.800 1.600-7.300 1.300-11.300Z',
  brazo: 'M16.700 22.500c-5-.500-8 3.500-8.500 8.700l-1.400 7c2.200 2.300 5.700 2.500 8 .300 1.200-5 2.700-9.500 1.900-16Z',
  antebrazo: 'M6.500 40c2.300 2 5.500 2.200 8 .300.400 3.500-.700 7-2 10.200-1.500 1-3.700 1-5 0-1.400-3.500-1.700-7-1-10.500Z',
  mano: 'M7.300 52c1.700.900 3.700.900 5.200 0l1.500 4.500c-.800 3.800-6.700 4-7.700.300Z',
  muslo: 'M20.800 52.500c2.700 1.300 5.500 1.800 8.700 1.900.300 5.600-1.200 11-3.200 15.600h-6c-2-6-2-12 .500-17.500Z',
  pierna: 'M20.200 71.500h6.200c1.300 4.500.200 9-1.300 13h-4c-1.700-4.200-2.700-8.700-.900-13Z',
  pie: 'M21 86h4.300l1.200 5h-9c.200-2.300 1.700-4 3.500-5Z',
};
/** Pectorales y abdominales: solo dan volumen. */
const MUSCLES = 'M30 23.500v12M20.500 31c3 2.800 6.500 3 9.500 1.200 3 1.800 6.500 1.600 9.500-1.200M30 40.500v10M25 43.500h10M25 47h10';
/** Dónde se dibuja la fractura de cada zona. */
const CRACK_AT: Readonly<Record<string, readonly [number, number]>> = { cabeza: [30, 9], cuello: [30, 19], torso: [30, 29], abdomen: [30, 45], brazo: [12, 31], antebrazo: [10, 45], mano: [10, 56], muslo: [24, 61], pierna: [23, 77], pie: [23, 89] };
const crackOf = (zone: ZoneId): string => { const [x, y] = CRACK_AT[zone.replace(/-[ab]$/, '')]!; return `M${x - 5} ${y - 2}l3 -2 1.500 4 2.500 -3 1.500 4 2.500 -3`; };
const NAMES: Readonly<Record<string, string>> = { h: 'herida', r: 'rota', p: 'perdida' };
const shapeOf = (zone: ZoneId): string => SHAPES[zone.replace(/-[ab]$/, '')]!;

/** Estado del cuerpo zona por zona, junto al retrato. */
export const BodyMap = memo(function BodyMap({ body }: { body: string }) {
  const worst = ZONE_IDS.map((zone, i) => [zone, NAMES[body[i]!]] as const).filter(([, state]) => state);
  return (
    <svg className="body" viewBox="0 0 60 93" role="img" aria-label={worst.length ? worst.map(([zone, state]) => `${zone} ${state}`).join(', ') : 'Cuerpo sano'}>
      {ZONE_IDS.map((zone, i) => <path key={zone} d={shapeOf(zone)} data-state={body[i]} {...(zone.endsWith('-b') && { transform: 'matrix(-1 0 0 1 60 0)' })} />)}
      {ZONE_IDS.map((zone, i) => body[i] === 'r' && <path key={`x-${zone}`} className="body__crack" d={crackOf(zone)} {...(zone.endsWith('-b') && { transform: 'matrix(-1 0 0 1 60 0)' })} />)}
      <path className="body__muscles" d={MUSCLES} />
    </svg>
  );
});
