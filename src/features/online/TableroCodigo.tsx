import { useEffect, useRef, type CSSProperties } from 'react';
import { cleanCode, CODE_LENGTH } from './codigo';

/** Las cinco letras de la sala, cada una en su mancha de tinta. */
export function CodeTiles({ code, live = false }: { code: string; /** Se están escribiendo: la que sigue parpadea. */ live?: boolean }) {
  return (
    <span className="codigo" aria-hidden="true">
      {Array.from({ length: CODE_LENGTH }, (_, i) => <b key={i} data-llena={i < code.length} data-sigue={live && i === Math.min(code.length, CODE_LENGTH - 1)} style={{ '--i': i } as CSSProperties}>{code[i] ?? ''}</b>)}
    </span>
  );
}

/** Para teclear o pegar el código: el campo de verdad está debajo de las manchas. */
export function CodeField({ code, onChange, autoFocus = false }: { code: string; onChange: (code: string) => void; autoFocus?: boolean }) {
  const field = useRef<HTMLInputElement>(null);
  useEffect(() => { if (autoFocus) field.current?.focus(); }, [autoFocus]);
  return (
    <label className="campo-codigo">
      <CodeTiles code={code} live />
      <input ref={field} value={code} onChange={(e) => onChange(cleanCode(e.target.value))} aria-label="Código de la sala" autoComplete="off" autoCapitalize="characters" spellCheck={false} inputMode="text" />
    </label>
  );
}
