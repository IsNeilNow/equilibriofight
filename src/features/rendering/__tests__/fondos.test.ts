import { describe, expect, it } from 'vitest';
import { hasBackdrop } from '../../../shared/lib/assets';
import { SHEET } from '../fondos/aire';
import recortes from '../fondos/capas.json';
import { PLACES } from '../fondos/lugares';
import { cuelga, hilera, nearness, soga, vela, type Zone } from '../fondos/zonas';
import { STAGES } from '../stages';

const boxes = recortes as unknown as Readonly<Record<string, Readonly<Record<string, readonly number[]>>>>;

describe('profundidad de los fondos', () => {
  it('lo de los pies va con la pelea y el horizonte se queda quieto', () => {
    const depths = { horizon: 500, wall: 640 };
    expect(nearness(depths, SHEET.middle, SHEET.ground)).toBeCloseTo(1);
    expect(nearness(depths, SHEET.middle, 100)).toBeCloseTo((640 - 500) / (SHEET.ground - 500));
    expect(nearness(depths, SHEET.middle, 930)).toBeGreaterThan(1);
  });
  it('en un cuarto, las paredes se acercan hacia los lados', () => {
    const depths = { horizon: 430, wall: 470, side: 7, roof: 5.6 };
    const at = (x: number): number => nearness(depths, x, 430);
    expect(at(SHEET.middle + 900)).toBeGreaterThan(at(SHEET.middle + 500));
    expect(at(SHEET.middle - 900)).toBeCloseTo(at(SHEET.middle + 900));
  });
  it.each(STAGES.map((stage) => [stage.id, stage] as const))('%s tiene varias distancias, movimiento propio y luz', (id, stage) => {
    const place = PLACES[id];
    expect(place, 'sin lugar').toBeDefined();
    const layers = [hasBackdrop(`${id}-lejos`), hasBackdrop(id), hasBackdrop(`${id}-frente`), ...Object.keys(place.pieces ?? {}).map((piece) => hasBackdrop(`${id}~${piece}`))];
    expect(layers.filter(Boolean).length).toBeGreaterThanOrEqual(3);
    const zones = [...(place.base ?? []), ...(place.far ?? []), ...(place.props ?? []), ...(place.front ?? []), ...Object.values(place.pieces ?? {}).flatMap((piece) => piece.zones ?? [])];
    expect(zones.length + (place.extras?.length ?? 0)).toBeGreaterThanOrEqual(3);
    expect(stage.sun.toward).toBeGreaterThan(0);
    expect(stage.sun.dense).toBeLessThanOrEqual(1);
    expect(hasBackdrop(`${id}-vista`), 'falta la vista completa').toBe(true);
  });
  it('cada elemento recortado tiene su lámina, su medida y su lugar', () => {
    for (const [id, place] of Object.entries(PLACES)) for (const piece of Object.keys(place.pieces ?? {})) {
      expect(hasBackdrop(`${id}~${piece}`), `${id}~${piece}`).toBe(true);
      expect(boxes[id]?.[piece], `medida de ${id}~${piece}`).toHaveLength(4);
    }
  });
});

describe('lo que se mueve en los fondos', () => {
  const sway = (zone: Zone, x: number, y: number): number => { const [dx, dy] = zone.sway!(x, y); return Math.hypot(dx, dy); };
  it('lo que cuelga no se despega de donde está sujeto', () => {
    expect(sway(cuelga(500, 100, 60, 200, 0.1), 500, 100)).toBeCloseTo(0);
    expect(sway(cuelga(500, 100, 60, 200, 0.1), 500, 300)).toBeGreaterThan(15);
    expect(sway(hilera(0, 50, 900, 150, 12), 400, 50)).toBeCloseTo(0);
  });
  it('la vela se infla y el mástil no se dobla', () => {
    const zone = vela(1536, 100, 700, 400, 20);
    for (const y of [120, 250, 390, 420]) expect(sway(zone, 1536, y)).toBeCloseTo(0);
    expect(sway(zone, 1536 + 340, 390)).toBeGreaterThan(15);
  });
  it('la cuerda del ring solo vibra con los golpes y sus puntas siguen fijas', () => {
    const zone = soga(100, 400, 900, 420, 9);
    expect(zone.sway!(500, 410)[3]).toBeLessThan(0);
    expect(sway(zone, 100, 410)).toBeCloseTo(0);
  });
});
