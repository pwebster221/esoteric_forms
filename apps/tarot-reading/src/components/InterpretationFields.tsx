import { SPREADS } from '../lib/spreads';
import type { SpreadSlug } from '../lib/types';

interface InterpretationFieldsProps {
  spreadType: SpreadSlug;
  values: Record<string, string>;
  onChange: (key: string, value: string) => void;
}

const KEY_LABELS: Record<string, string> = {
  main:     'Interpretation',
  external: 'External interpretation',
  internal: 'Internal interpretation',
  combined: 'Combined interpretation',
};

export function InterpretationFields({ spreadType, values, onChange }: InterpretationFieldsProps) {
  const keys = SPREADS[spreadType].interpretationKeys;
  return (
    <section class="form-section">
      <h2>Interpretation{keys.length > 1 ? 's' : ''}</h2>
      {keys.map((key) => (
        <div class="interpretation-block" key={key}>
          <label>{KEY_LABELS[key] ?? key}</label>
          <textarea
            rows={4}
            required
            value={values[key] ?? ''}
            onInput={(e) => onChange(key, (e.target as HTMLTextAreaElement).value)}
          />
        </div>
      ))}
    </section>
  );
}
