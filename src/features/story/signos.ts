import type { SignId } from './emociones';

/** Signos dibujados a tinta. Un solo trazo sirve para el retrato (HTML) y para la escena (textura). */
const INK = '#17121c';
const wrap = (body: string): string => `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 100 100" stroke-linejoin="round" stroke-linecap="round">${body}</svg>`;
const shape = (d: string, fill: string, width = 5): string => `<path d="${d}" fill="${fill}" stroke="${INK}" stroke-width="${width}"/>`;
const line = (d: string, color: string, width: number): string => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}"/>`;
const heart = (x: number, y: number, s: number, turn: number): string => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${s})">${shape('M0 14C-24-4-17-23-7-21-2-20 0-14 0-12 1-15 4-21 9-21 19-21 22-3 0 14z', '#ff4f8b', 4.5)}${line('M-9-13c-3 1-4 5-3 8', '#ffd3e4', 4)}</g>`;
const star = (x: number, y: number, r: number): string => shape(`M${x} ${y - r}Q${x + r * 0.16} ${y - r * 0.16} ${x + r} ${y}Q${x + r * 0.16} ${y + r * 0.16} ${x} ${y + r}Q${x - r * 0.16} ${y + r * 0.16} ${x - r} ${y}Q${x - r * 0.16} ${y - r * 0.16} ${x} ${y - r}z`, '#ffdf3f', 4);

export const SIGNS_SVG: Readonly<Record<SignId, string>> = {
  gota: wrap(`${shape('M55 8C60 34 80 46 78 68 76 86 60 93 48 90 31 86 24 71 30 57 35 43 51 34 55 8z', '#8fdcff')}${line('M41 62c-3 9 1 16 9 19', '#fff', 6)}`),
  vena: wrap(`${line('M42 10c4 16-4 28-24 30M58 10c-4 16 6 28 26 28M16 62c18-4 28 6 28 26M84 60c-18-2-28 10-26 28', INK, 21)}${line('M42 10c4 16-4 28-24 30M58 10c-4 16 6 28 26 28M16 62c18-4 28 6 28 26M84 60c-18-2-28 10-26 28', '#f0283c', 11)}`),
  corazon: wrap(heart(38, 58, 1.75, -14) + heart(74, 28, 1, 16) + heart(80, 74, 0.7, -6)),
  duda: wrap(`${line('M30 34C30 6 74 6 72 36 70 54 50 50 50 66', INK, 24)}<circle cx="50" cy="87" r="11.5" fill="${INK}"/>${line('M30 34C30 6 74 6 72 36 70 54 50 50 50 66', '#ffd52e', 13)}<circle cx="50" cy="87" r="6.500" fill="#ffd52e"/>`),
  alerta: wrap(`<g transform="rotate(-9 40 50)">${shape('M28 10h22l-5 52h-12z', '#ff3b3b')}<circle cx="39" cy="82" r="9.500" fill="#ff3b3b" stroke="${INK}" stroke-width="5"/></g><g transform="rotate(10 68 50)">${shape('M60 18h18l-4 42h-10z', '#ffd52e')}<circle cx="69" cy="78" r="8" fill="#ffd52e" stroke="${INK}" stroke-width="5"/></g>`),
  puntos: wrap(`${shape('M50 14C82 14 94 30 93 47 92 66 72 76 52 76L30 94 33 73C14 69 6 58 7 45 8 28 22 14 50 14z', '#fffdf4')}<g fill="${INK}"><circle cx="30" cy="46" r="6.500"/><circle cx="50" cy="46" r="6.500"/><circle cx="70" cy="46" r="6.500"/></g>`),
  nota: wrap(`${line('M36 74V20l44-9v52', INK, 15)}<ellipse cx="25" cy="76" rx="16" ry="12.500" transform="rotate(-18 25 76)" fill="${INK}"/><ellipse cx="69" cy="65" rx="16" ry="12.500" transform="rotate(-18 69 65)" fill="${INK}"/>${line('M36 72V22l44-9v48', '#37c6ff', 6)}<ellipse cx="25" cy="76" rx="10.500" ry="7.500" transform="rotate(-18 25 76)" fill="#37c6ff"/><ellipse cx="69" cy="65" rx="10.500" ry="7.500" transform="rotate(-18 69 65)" fill="#37c6ff"/>`),
  foco: wrap(`${line('M50 2v7M14 18l6 6M86 18l-6 6M4 48h8M96 48h-8', '#ffb31a', 6)}${shape('M50 16C72 16 82 32 79 47 77 58 66 62 65 74H35C34 62 23 58 21 47 18 32 28 16 50 16z', '#ffe84a')}${line('M40 46l6 10 5-9 5 9 5-10', '#c77a00', 4)}${shape('M36 74h28v9l-6 9H42l-6-9z', '#b8b4c4')}${line('M37 82h26', INK, 4)}`),
  alma: wrap(`${shape('M12 92C30 92 22 74 32 66 18 50 22 14 52 12 84 11 90 44 76 60 66 71 52 70 46 78 40 87 30 95 12 92z', '#f4f8ff')}<path d="M38 38q6-7 12 0M62 38q6-7 12 0" fill="none" stroke="${INK}" stroke-width="5"/><ellipse cx="56" cy="53" rx="6" ry="7" fill="${INK}"/>`),
  brillo: wrap(star(42, 56, 36) + star(80, 24, 17) + star(84, 78, 11)),
  nube: wrap(`${line('M22 34c10-16 26-10 28 2 8-16 34-8 28 8 16 4 12 26-6 24-6 14-26 12-30 2-14 10-32-2-26-16-14-4-10-22 6-20z', INK, 9)}${line('M30 44c6-8 14-4 14 4s-14 8-14 0M56 46c4-8 14-6 14 2s-12 10-14-2M40 60c8-4 18 0 28-2', INK, 6)}`),
  sueno: wrap(`${line('M12 60h30L14 92h32M48 34h24L50 60h26M72 8h20L74 28h22', INK, 17)}${line('M12 60h30L14 92h32M48 34h24L50 60h26M72 8h20L74 28h22', '#b9a4ff', 8)}`),
};
export const signUrl = (id: SignId): string => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(SIGNS_SVG[id])}`;
