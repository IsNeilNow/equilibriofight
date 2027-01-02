import type { LayoutId } from '../cronicas/tipos';
import './pagina.css';

/** La hoja mide 2460 × 1000. Cada viñeta es un cuadro cortado a pulso: las calles van un poco chuecas, como en una historieta entintada. */
const CUTS: Readonly<Record<Exclude<LayoutId, 'g'>, readonly string[]>> = {
  d: ['0,0 1245,0 1195,1000 0,1000', '1275,0 2460,0 2460,1000 1225,1000'],
  ab: ['0,0 1650,0 1590,1000 0,1000', '1680,0 2460,0 2460,1000 1620,1000'],
  ba: ['0,0 780,0 840,1000 0,1000', '810,0 2460,0 2460,1000 870,1000'],
  t: ['0,0 840,0 790,1000 0,1000', '870,0 1660,0 1610,1000 820,1000', '1690,0 2460,0 2460,1000 1640,1000'],
  i: ['0,0 1290,0 1240,1000 0,1000', '1320,0 2460,0 2460,470 1296,500', '1294,530 2460,500 2460,1000 1270,1000'],
  e: ['0,0 1140,0 1164,500 0,470', '0,500 1166,530 1190,1000 0,1000', '1170,0 2460,0 2460,1000 1220,1000'],
  c: ['0,0 1245,0 1220,500 0,470', '1275,0 2460,0 2460,470 1250,500', '0,500 1219,530 1195,1000 0,1000', '1249,530 2460,500 2460,1000 1225,1000'],
};
const boxOf = (points: string): { x: number; y: number; width: number; height: number } => {
  const spots = points.split(' ').map((p) => p.split(',').map(Number) as [number, number]);
  const [xs, ys] = [spots.map((p) => p[0]), spots.map((p) => p[1])];
  const [x, y] = [Math.min(...xs), Math.min(...ys)];
  return { x, y, width: Math.max(...xs) - x, height: Math.max(...ys) - y };
};

/** Cómo se va algo que llenaba la pantalla: `tapa` = lo nuevo entra encima; `funde` = se desvanece y deja ver lo de atrás. */
export type Parting = 'tapa' | 'funde';

export interface ComicPage { readonly id: number; readonly layout: LayoutId; readonly urls: readonly string[]; /** Cuántas viñetas ya se descubrieron. */ readonly shown: number }

/** Una página de historieta: las viñetas se descubren una por una, mientras alguien cuenta. */
export function Pagina({ page, parting }: { readonly page: ComicPage; readonly parting?: Parting | undefined }) {
  const { id, layout, urls, shown } = page;
  if (layout === 'g') return <figure className="pagina pagina--g entera" data-sale={parting} style={{ '--lamina': `url("${urls[0]}")` } as React.CSSProperties} aria-hidden="true"><img src={urls[0]} alt="" /></figure>;
  return (
    <div className="pagina" data-sale={parting} aria-hidden="true">
      <svg viewBox="-14 -14 2488 1028" preserveAspectRatio="xMidYMid meet">
        <defs>{CUTS[layout].map((points, i) => <clipPath key={i} id={`corte-${id}-${i}`}><polygon points={points} /></clipPath>)}</defs>
        {/* El hueco de lo que falta por contar */}
        {CUTS[layout].map((points, i) => <polygon key={`hueco-${i}`} className="pagina__hueco" points={points} />)}
        {CUTS[layout].map((points, i) => (
          <g key={i} className="pagina__cuadro" data-lista={i < shown} data-ahora={i === shown - 1}>
            <g clipPath={`url(#corte-${id}-${i})`}><image href={urls[i]} {...boxOf(points)} preserveAspectRatio="xMidYMid slice" /></g>
            <polygon className="pagina__papel" points={points} />
            <polygon className="pagina__tinta" points={points} />
          </g>
        ))}
      </svg>
    </div>
  );
}
