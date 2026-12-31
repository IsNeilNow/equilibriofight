import type { ReactNode } from 'react';

export type IconName = 'historia' | 'versus' | 'practica' | 'lista' | 'controles' | 'galeria' | 'opciones' | 'creditos' | 'volver' | 'jugar' | 'candado' | 'gota' | 'girar' | 'corazon' | 'enlace' | 'copiar' | 'fuego' | 'torre';

/** Iconos de trazo grueso y esquinas cortadas, dibujados para el juego. */
const PATHS: Readonly<Record<IconName, ReactNode>> = {
  historia: <><path d="M7 4h11l2 3v13H9l-2-3z" /><path d="M7 4 4 6v3h3M11 9h5M11 13h5M11 17h3" /></>,
  versus: <><path d="m4 4 12 12M20 4 8 16M13 17l4-4M7 13l4 4M4 20l3-3M20 20l-3-3" /></>,
  practica: <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1.4" fill="currentColor" /></>,
  lista: <><path d="M5 6h3v3H5zM5 15h3v3H5zM12 7h8M12 17h8M12 12h5" /></>,
  controles: <><path d="M7 7h10l4 9-3 3-4-4h-4l-4 4-3-3z" /><path d="M8 10v4M6 12h4M15 11h.1M17 13h.1" /></>,
  galeria: <><path d="M4 7h13v13H4z" /><path d="M8 7V4h12v12h-3M4 17l4-4 4 4 2-2 3 3" /></>,
  opciones: <><path d="M4 7h9M17 7h3M4 12h3M11 12h9M4 17h7M15 17h5" /><circle cx="15" cy="7" r="2" /><circle cx="9" cy="12" r="2" /><circle cx="13" cy="17" r="2" /></>,
  creditos: <path d="m12 3 2.6 5.8 6.4.7-4.8 4.3 1.4 6.2L12 16.8 6.4 20l1.4-6.2L3 9.5l6.4-.7z" />,
  volver: <path d="M20 12H5m6-7-7 7 7 7" />,
  jugar: <path d="M7 4v16l13-8z" fill="currentColor" />,
  candado: <><path d="M5 11h14v9H5zM8 11V8a4 4 0 0 1 8 0v3" /></>,
  torre: <path d="M7 21V8l-2-1V3h3v2h2.500V3h3v2H16V3h3v4l-2 1v13zM10.500 21v-4a1.500 1.500 0 0 1 3 0v4" />,
  gota: <path d="M12 3c4 6 6 8 6 12a6 6 0 0 1-12 0c0-4 2-6 6-12z" fill="currentColor" />,
  fuego: <><path d="M12.500 2c.5 4.500 6.500 6.500 6.500 12.500a7 7 0 0 1-14 0c0-3 1.500-5 3-6.500 0 2.500 1 3.500 2 3.500 2-2.500 0-5.500 2.500-9.500z" /><path d="M12 13c2 2 2.500 3 2.500 4.500a2.500 2.500 0 0 1-5 0c0-1.500 1.500-2.500 2.500-4.500z" fill="currentColor" stroke="none" /></>,
  corazon: <><circle cx="12" cy="12" r="9" /><path d="M12 3a9 9 0 0 0 0 18 4.500 4.500 0 0 0 0-9 4.500 4.500 0 0 1 0-9z" fill="currentColor" /></>,
  enlace: <><path d="M3 5h7v7H3zM14 12h7v7h-7z" /><path d="M5 15v4h6M19 9V5h-6M9 21l2-2-2-2M15 3l-2 2 2 2" /></>,
  copiar: <><path d="M8 8h12v12H8z" /><path d="M5 16H4V4h12v1" /></>,
  girar: <path d="M4 12a8 8 0 1 0 3-6M7 2v5h5" />,
};

export function Icon({ name, size = 24 }: { name: IconName; size?: number }) {
  return (
    <svg className="icon" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinejoin="miter" strokeLinecap="square" aria-hidden="true">
      {PATHS[name]}
    </svg>
  );
}
