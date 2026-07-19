import type { SpreadDef } from '../lib/spreads';

interface SpreadSelectorProps {
  value: string;
  onChange: (next: string) => void;
  spreads: SpreadDef[];
}

export function SpreadSelector({ value, onChange, spreads }: SpreadSelectorProps) {
  return (
    <section class="form-section">
      <h2>Spread</h2>
      <select
        value={value}
        onChange={(e) => onChange((e.target as HTMLSelectElement).value)}
      >
        {spreads.map((s) => (
          <option key={s.slug} value={s.slug}>{s.label}</option>
        ))}
      </select>
    </section>
  );
}
