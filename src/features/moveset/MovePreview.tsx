import { useEffect, useRef, useState } from 'react';
import { ArtBook } from '../../shared/lib/arte';
import { dyedFrame } from '../../shared/lib/tinte';
import { Icon } from '../../shared/ui/Icon';
import { drawing, pixelSize, sampleDrawn, stripTimes } from '../animation/dibujos';
import type { Tone } from '../characters/tintes';
import type { Character } from '../characters/types';
import { DAMAGE_TIERS } from '../combat/damage';
import { usePreview } from '../rendering/usePreview';
import { demoOf, takeAt } from './demo';
import { samplePreview, type MovesetEntry } from './entries';
import { FatalityPreview } from './FatalityPreview';

type Animated = Exclude<MovesetEntry, { kind: 'fatality' }>;

function ModelStage({ character, tone, entry, damage, slow, flipped }: { character: Character; tone: Tone; entry: Animated; damage: number; slow: boolean; flipped: boolean }) {
  const container = usePreview({
    id: character.id, tone, damage, facing: flipped ? -1 : 1, speed: slow ? 0.25 : 1, restartKey: `${character.id}/${entry.id}`,
    sample: (time) => {
      const demo = demoOf(character.id, entry);
      if (!demo) return samplePreview(character, entry.clips, time);
      const { self, foe } = takeAt(demo, time);
      return { clip: self.clip, frame: self.frame, scene: { self, foe, top: demo.top, clips: demo.clips } };
    },
  });
  return <div className="stage-canvas" ref={container} />;
}

const FRAMES = 8;
/** Los cuadros de la tira son chicos: basta esta parte del dibujo original. */
const SHRINK = 0.42;
const CELL = 190;
/** Encuadre de cada cuadro de la tira, en unidades del escenario. */
const VIEW = { x: 0.2, y: 1.2, height: 3.1 } as const;
/** Altura del cuerpo alrededor de la que giran las volteretas. */
const PIVOT = 0.98;

/** Los cuadros del movimiento, uno junto a otro, sacados de los mismos dibujos de la pelea. */
function SpriteStrip({ character, tone, entry }: { character: Character; tone: Tone; entry: Animated }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const clip = entry.clips[entry.clips.length - 1]!;
  const { id } = character;
  useEffect(() => {
    let stale = false;
    const paint = async (): Promise<void> => {
      const book = new ArtBook(id);
      const poses = stripTimes(id, clip, FRAMES).map((time) => sampleDrawn(id, clip, time));
      const images = await Promise.all(poses.map(async ({ frame }) => {
        // Se descodifican ya chicos: así elegir un golpe no cuesta nada.
        const size = pixelSize(id, frame).map((side) => Math.max(1, Math.round(side * SHRINK))) as [number, number];
        const art = await book.image('cuadros', frame);
        if (tone === 0) return createImageBitmap(art, { resizeWidth: size[0], resizeHeight: size[1], resizeQuality: 'medium' });
        const [tones, light] = await Promise.all([book.image('tonos', frame), book.image('luz', frame)]);
        return dyedFrame(art, tones, light, id, tone, size);
      }));
      const ctx = canvas.current?.getContext('2d');
      if (ctx && !stale) {
        const k = CELL / VIEW.height;
        ctx.clearRect(0, 0, CELL * FRAMES, CELL);
        poses.forEach(({ frame, x, y, rot }, i) => {
          const { w, h, ax, ay } = drawing(id, frame);
          ctx.save();
          ctx.beginPath(); ctx.rect(i * CELL, 0, CELL, CELL); ctx.clip();
          ctx.translate(i * CELL + CELL / 2 + (x - VIEW.x) * k, CELL / 2 - (y + PIVOT - VIEW.y) * k);
          ctx.rotate(-rot * Math.PI / 180);
          ctx.drawImage(images[i]!, -ax * k, (PIVOT + ay - h) * k, w * k, h * k);
          ctx.restore();
        });
      }
      images.forEach((image) => image.close());
    };
    paint().catch(() => undefined);
    return () => { stale = true; };
  }, [id, clip, tone]);
  return <canvas className="strip" ref={canvas} width={CELL * FRAMES} height={CELL} role="img" aria-label={`Cuadros de ${entry.name}`} />;
}

export function MovePreview({ character, tone = 0, entry }: { character: Character; tone?: Tone | undefined; entry: MovesetEntry }) {
  const [damage, setDamage] = useState(0);
  const [slow, setSlow] = useState(false);
  const [flipped, setFlipped] = useState(false);
  if (entry.kind === 'fatality') return <div className="preview"><FatalityPreview character={character} fatality={entry.fatality} /></div>;
  return (
    <div className="preview">
      <ModelStage character={character} tone={tone} entry={entry} damage={damage} slow={slow} flipped={flipped} />
      <div className="preview__tools">
        <div className="tiers" role="group" aria-label="Nivel de daño">
          <Icon name="gota" size={18} />
          {DAMAGE_TIERS.map((tier) => (
            <button key={tier.id} type="button" aria-pressed={damage === tier.minDamage} onClick={() => setDamage(tier.minDamage)}>{tier.label}</button>
          ))}
        </div>
        <button type="button" className="tool" aria-pressed={slow} onClick={() => setSlow(!slow)}>Cámara lenta</button>
        <button type="button" className="tool" onClick={() => setFlipped(!flipped)} aria-label="Ver desde el otro lado"><Icon name="girar" size={18} /></button>
      </div>
      <SpriteStrip character={character} tone={tone} entry={entry} />
    </div>
  );
}
