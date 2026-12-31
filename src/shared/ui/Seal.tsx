import { coverUrl } from '../lib/assets';

/** El emblema de la Fundación: el yin y yang con las astas que giran a su alrededor. Ocupa el alto de su caja. */
export function Seal({ className = '' }: { readonly className?: string }) {
  return (
    <div className={`seal ${className}`} aria-hidden="true">
      <img src={coverUrl('emblema')} alt="" draggable={false} />
    </div>
  );
}
