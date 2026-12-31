import { getSettings } from '../../shared/lib/settings';
import { ROSTER } from '../characters';
import { getRecord, isUnlocked, type Record_ } from '../progreso/desbloqueo';
import { CHRONICLES, getChronicle, RANKS } from '../story/cronicas';
import type { Rank } from '../story/cronicas/tipos';
import { getSlot, progressOf, SLOT_INDEXES } from '../story/partidas';
import { ALL_ENDINGS, award, getAlbum, hasEnding, hasTower, isInfernoOpen, seenEndings, type Album } from './album';

interface Tally { readonly album: Album; readonly record: Record_ }
export interface Feat {
  readonly id: string;
  readonly name: string;
  /** Qué hay que hacer. */
  readonly how: string;
  /** Los ocultos solo dicen una pista hasta que salen. */
  readonly hint?: string;
  readonly group: 'pelea' | 'historia' | 'torre' | 'infierno' | 'oculto';
  /** Cuánto se lleva y cuánto hace falta. */
  readonly progress: (tally: Tally) => readonly [number, number];
}
const IDS = ROSTER.map((c) => c.id);
const once = (done: boolean): readonly [number, number] => [done ? 1 : 0, 1];
const marked = (name: string) => ({ album }: Tally): readonly [number, number] => once(album.marks.includes(name));
const upTo = (have: number, need: number): readonly [number, number] => [Math.min(have, need), need];
const withRank = (album: Album, rank: Rank): number => IDS.filter((id) => hasEnding(id, rank, album)).length;
/** Las estrellas de la mejor partida. */
const starsBest = (): number => Math.max(0, ...SLOT_INDEXES.map((index) => CHRONICLES.reduce((sum, id) => sum + progressOf(getSlot(index), id).stars.reduce((a, b) => a + b, 0), 0)));
const starredChronicle = (): boolean => SLOT_INDEXES.some((index) => CHRONICLES.some((id) => { const { stars } = progressOf(getSlot(index), id); return stars.length >= getChronicle(id).chapters.length && stars.every((s) => s === 3); }));

export const FEATS: readonly Feat[] = [
  { id: 'primera', name: 'Zapatos afuera', how: 'Gana tu primera pelea', group: 'pelea', progress: ({ record }) => upTo(record.wins, 1) },
  { id: 'veinticinco', name: 'Ya te conocen la guardia', how: 'Gana 25 peleas', group: 'pelea', progress: ({ record }) => upTo(record.wins, 25) },
  { id: 'cien', name: 'Cien veces de pie', how: 'Gana 100 peleas', group: 'pelea', progress: ({ record }) => upTo(record.wins, 100) },
  { id: 'racha', name: 'No sueltes el ritmo', how: 'Gana 10 peleas seguidas', group: 'pelea', progress: ({ album }) => (album.marks.includes('racha') ? [10, 10] : upTo(album.streak, 10)) },
  { id: 'intacto', name: 'Ni una arruga', how: 'Gana una pelea sin perder nada de vida', group: 'pelea', progress: marked('sin-rasguno') },
  { id: 'combo', name: 'Sin respirar', how: 'Encadena un combo de 15 golpes', group: 'pelea', progress: ({ record }) => upTo(record.combo, 15) },
  { id: 'agarres', name: 'Abrazo de oso', how: 'Conecta 100 agarres', group: 'pelea', progress: ({ record }) => upTo(record.throws, 100) },
  { id: 'sentencias', name: 'Verdugo de oficio', how: 'Dicta 25 sentencias', group: 'pelea', progress: ({ record }) => upTo(record.fatalities, 25) },
  { id: 'ocultos', name: 'Lo que no está en la lista', how: 'Descubre los once golpes ocultos', group: 'pelea', progress: () => upTo(getSettings().secrets.length, 11) },
  { id: 'leyenda', name: 'Leyenda viva', how: 'Gánale a la computadora en Leyenda', group: 'pelea', progress: marked('leyenda') },
  { id: 'linea', name: 'Dos pantallas, un golpe', how: 'Gana una pelea en línea', group: 'pelea', progress: marked('en-linea') },
  { id: 'todos', name: 'La mesa completa', how: 'Abre a los once peleadores', group: 'pelea', progress: ({ record }) => upTo(IDS.filter((id) => isUnlocked(id, record)).length, 11) },

  { id: 'origenes', name: 'De dónde vienen', how: 'Mira los once orígenes', group: 'historia', progress: ({ album }) => upTo(album.origins.length, 11) },
  { id: 'deseo', name: 'Ten cuidado con lo que escribes', how: 'Llega a un final «El deseo»', group: 'historia', progress: ({ album }) => upTo(withRank(album, 0), 1) },
  { id: 'regreso', name: 'Borrón y vida nueva', how: 'Llega a un final «El regreso»', group: 'historia', progress: ({ album }) => upTo(withRank(album, 1), 1) },
  { id: 'verdad', name: 'Lo que de verdad dolía', how: 'Llega a un final «La verdad»', group: 'historia', progress: ({ album }) => upTo(withRank(album, 2), 1) },
  { id: 'trilogia', name: 'Una vida entera', how: 'Consigue los tres finales de un mismo peleador', group: 'historia', progress: ({ album }) => upTo(Math.max(0, ...IDS.map((id) => RANKS.filter((rank) => hasEnding(id, rank, album)).length)), 3) },
  { id: 'deseos', name: 'Once deseos', how: 'Consigue los once finales «El deseo»', group: 'historia', progress: ({ album }) => upTo(withRank(album, 0), 11) },
  { id: 'regresos', name: 'Once regresos', how: 'Consigue los once finales «El regreso»', group: 'historia', progress: ({ album }) => upTo(withRank(album, 1), 11) },
  { id: 'verdades', name: 'Once verdades', how: 'Consigue los once finales «La verdad»', group: 'historia', progress: ({ album }) => upTo(withRank(album, 2), 11) },
  { id: 'alianza', name: 'Los que rompen, los que guardan', how: 'Termina la campaña de la alianza', group: 'historia', progress: ({ album }) => once(album.endings.includes('alianza-0')) },
  { id: 'marea', name: 'Entre todos', how: 'Termina La Marea Negra', group: 'historia', progress: ({ album }) => once(album.endings.includes('marea-0')) },
  { id: 'estrellas', name: 'Sin una mancha', how: 'Tres estrellas en todos los capítulos de una crónica', group: 'historia', progress: () => once(starredChronicle()) },
  { id: 'cielo', name: 'Cielo despejado', how: 'Junta 150 estrellas en una partida', group: 'historia', progress: () => upTo(starsBest(), 150) },

  { id: 'torre5', name: 'El primer sueño', how: 'Sube la torre de 5 pisos', group: 'torre', progress: ({ album }) => upTo(album.towers.filter((t) => t.endsWith('-5')).length, 1) },
  { id: 'torre9', name: 'El sueño hondo', how: 'Sube la torre de 9 pisos', group: 'torre', progress: ({ album }) => upTo(album.towers.filter((t) => t.endsWith('-9')).length, 1) },
  { id: 'torre11', name: 'Hasta despertar', how: 'Sube la torre de 11 pisos', group: 'torre', progress: ({ album }) => upTo(album.towers.filter((t) => t.endsWith('-11')).length, 1) },
  { id: 'tres-torres', name: 'Veinticinco pisos', how: 'Sube las tres torres con el mismo peleador', group: 'torre', progress: ({ album }) => upTo(Math.max(0, ...IDS.map((id) => ([5, 9, 11] as const).filter((size) => hasTower(id, size, album)).length)), 3) },
  { id: 'todas-torres', name: 'Ya nadie sueña solo', how: 'Completa las 33 crónicas de la torre', group: 'torre', progress: ({ album }) => upTo(album.towers.length, 33) },
  { id: 'cumbre', name: 'La cumbre sin barandal', how: 'Sube la torre de 11 pisos en Difícil o más', group: 'torre', progress: ({ record }) => upTo(record.summits, 1) },

  { id: 'finales', name: 'Treinta y tres amaneceres', how: 'Consigue todos los finales', group: 'infierno', progress: ({ album }) => upTo(seenEndings(album), ALL_ENDINGS) },
  { id: 'puerta', name: 'La puerta de abajo', how: 'Abre el Infierno', group: 'infierno', progress: ({ album }) => once(isInfernoOpen(album)) },
  { id: 'circulo5', name: 'Mitad del pozo', how: 'Pasa el quinto círculo del Infierno', group: 'infierno', progress: ({ album }) => upTo(album.depth, 5) },
  { id: 'infierno', name: 'Subir cuesta más', how: 'Sal del Infierno', group: 'infierno', progress: ({ album }) => upTo(album.inferno.length, 1) },
  { id: 'infiernos', name: 'Ya ni quema', how: 'Sal del Infierno con tres peleadores distintos', group: 'infierno', progress: ({ album }) => upTo(album.inferno.length, 3) },

  { id: 'cuatrocientas', name: 'Cuatrocientas trece', how: 'Pierde 20 peleas y sigue jugando', hint: 'Lucy sabe cuánto enseña el piso.', group: 'oculto', progress: ({ album }) => upTo(album.losses, 20) },
  { id: 'nueve-ocho', name: 'Nueve punto ocho', how: 'Gana con casi toda la vida, pero no toda', hint: 'Hermoso. Impecable. Casi.', group: 'oculto', progress: marked('casi-perfecto') },
  { id: 'aliento', name: 'El último hilo', how: 'Gana con la vida casi en cero', hint: 'A veces basta con seguir parado.', group: 'oculto', progress: marked('ultimo-aliento') },
  { id: 'anfibio', name: '¡AN-FI-BIO!', how: 'Gánale a Neil con La Muerte Rosa', hint: 'Que no le digan pez. Mucho menos una rana.', group: 'oculto', progress: marked('anfibio') },
  { id: 'cuarta', name: 'La cuarta puerta', how: 'Gánale a Pam Pam con Zac', hint: 'Alguien lo vio por la ventana y no le abrió.', group: 'oculto', progress: marked('cuarta-puerta') },
  { id: 'primo', name: 'Primo', how: 'Pon a pelear a Adán y a Pam Pam', hint: 'Llevan siglos discutiendo el parentesco.', group: 'oculto', progress: marked('primo') },
  { id: 'nombres', name: 'Cinco nombres', how: 'Gánale a Maestro Andre con Kure', hint: 'Hay cuentas que solo una persona puede cobrar.', group: 'oculto', progress: marked('cinco-nombres') },
  { id: 'humo', name: 'El humo de esa noche', how: 'Gánale a Kure con Ryder', hint: 'Uno vio el incendio. El otro vivía ahí.', group: 'oculto', progress: marked('humo') },
  { id: 'espejo', name: 'Conque así me veo', how: 'Gánale a alguien igual a ti', hint: 'El rival más difícil ya se sabe todos tus trucos.', group: 'oculto', progress: marked('espejo') },
  { id: 'pedazos', name: '¿De quién es esto?', how: 'Desarma a un rival en tres piezas o más', hint: 'Cuenta bien lo que quedó en el piso.', group: 'oculto', progress: marked('en-pedazos') },
  { id: 'cenaste', name: '¿Cenaste?', how: 'Gana una pelea entre las dos y las cinco de la mañana', hint: 'Zac siempre hace la misma pregunta a deshoras.', group: 'oculto', progress: marked('madrugada') },
  { id: 'vibora', name: 'La víbora', how: 'Escribe la palabra secreta', hint: 'Primero mira, luego agarra, luego golpea. Se escribe con cinco letras.', group: 'oculto', progress: marked('viper') },
  { id: 'fundacion', name: 'Del débil, fuerte', how: 'Lee todo lo de la Fundación Equilibrio', hint: 'Está escrito en una pared de verdad.', group: 'oculto', progress: marked('fundacion') },
  { id: 'funcion', name: 'Función completa', how: 'Mira un origen entero sin saltarte nada', hint: 'La gente del cine se queda hasta los créditos.', group: 'oculto', progress: marked('funcion') },
  { id: 'equilibrio', name: 'Equilibrio', how: 'Consigue todos los demás logros', hint: 'No es quedarse quieto.', group: 'oculto', progress: ({ album }) => upTo(Object.keys(album.feats).filter((id) => id !== 'equilibrio').length, FEATS.length - 1) },
];
export const featById = (id: string): Feat | undefined => FEATS.find((feat) => feat.id === id);
export const progressOfFeat = (feat: Feat): readonly [number, number] => feat.progress({ album: getAlbum(), record: getRecord() });

/** Revisa qué se acaba de cumplir y lo entrega. */
export function review(): void {
  const { feats } = getAlbum();
  const tally: Tally = { album: getAlbum(), record: getRecord() };
  award(FEATS.filter((feat) => { if (feat.id in feats) return false; const [have, need] = feat.progress(tally); return have >= need; }).map((feat) => feat.id));
}
