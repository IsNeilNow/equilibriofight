import type { ReactNode } from 'react';
import { Icon, type IconName } from './Icon';

interface ButtonProps {
  readonly children: ReactNode;
  readonly onClick: () => void;
  readonly icon?: IconName;
  readonly tone?: 'principal' | 'normal';
  readonly disabled?: boolean;
  readonly autoFocus?: boolean;
}

export function SlantButton({ children, onClick, icon, tone = 'normal', disabled = false, autoFocus = false }: ButtonProps) {
  return (
    <button type="button" className={`slant slant--${tone}`} onClick={onClick} disabled={disabled} autoFocus={autoFocus}>
      {icon && <Icon name={icon} />}
      <span>{children}</span>
    </button>
  );
}

/** Marco común de las pantallas de menú. */
export function Screen({ title, onBack, children, aside }: { title: string; onBack: () => void; children: ReactNode; aside?: ReactNode }) {
  return (
    <main className="screen">
      <header className="screen__head">
        <button type="button" className="back" onClick={onBack}><Icon name="volver" /> Volver</button>
        <h1>{title}</h1>
        <div className="screen__aside">{aside}</div>
      </header>
      {children}
    </main>
  );
}

export function Slider({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) {
  return (
    <label className="slider">
      <span>{label}</span>
      <input type="range" min={0} max={1} step={0.05} value={value} onChange={(e) => onChange(Number(e.target.value))} />
      <output>{Math.round(value * 100)}</output>
    </label>
  );
}

interface Choice<T extends string | number> { readonly value: T; readonly label: string }

export function Choices<T extends string | number>({ label, options, value, onChange }: { label: string; options: readonly Choice<T>[]; value: T; onChange: (value: T) => void }) {
  return (
    <fieldset className="choices">
      <legend>{label}</legend>
      <div>
        {options.map((option) => (
          <button key={option.value} type="button" aria-pressed={option.value === value} onClick={() => onChange(option.value)}>{option.label}</button>
        ))}
      </div>
    </fieldset>
  );
}
