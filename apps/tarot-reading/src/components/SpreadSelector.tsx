import { SPREADS } from '../lib/spreads';
import type { SpreadSlug } from '../lib/types';

interface SpreadSelectorProps {
  value: SpreadSlug;
  onChange: (next: SpreadSlug) => void;
}

export function SpreadSelector({ value, onChange }: SpreadSelectorProps) {
  return (
    <section class="form-section">
      <h2>Spread</h2>
      <select
        value={value}
        onChange={(e) => onChange((e.target as HTMLSelectElement).value as SpreadSlug)}
      >
        {Object.values(SPREADS).map((s) => (
          <option key={s.slug} value={s.slug}>{s.label}</option>
        ))}
      </select>
    </section>
  );
}
