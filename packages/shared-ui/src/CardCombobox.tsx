import { useMemo, useRef, useState } from 'preact/hooks';

export interface CardOption {
  name: string;
  arcana: string | null;
  suit: string | null;
}

export interface CardComboboxProps {
  value: string | null;
  onChange: (next: string | null) => void;
  cards: CardOption[];
  placeholder?: string;
  id?: string;
  disabled?: boolean;
}

export function CardCombobox({
  value, onChange, cards, placeholder = 'Search card…', id, disabled,
}: CardComboboxProps) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const filtered = useMemo(() => {
    if (!query.trim()) return cards.slice(0, 60);
    const q = query.trim().toLowerCase();
    return cards
      .map((c) => ({ c, score: c.name.toLowerCase().indexOf(q) }))
      .filter(({ score }) => score >= 0)
      .sort((a, b) => a.score - b.score || a.c.name.localeCompare(b.c.name))
      .slice(0, 60)
      .map(({ c }) => c);
  }, [query, cards]);

  function selectAt(i: number) {
    const c = filtered[i];
    if (!c) return;
    onChange(c.name);
    setQuery(c.name);
    setOpen(false);
  }

  return (
    <div class="card-combobox" data-testid="card-combobox">
      <input
        id={id}
        ref={inputRef}
        type="text"
        role="combobox"
        aria-expanded={open}
        aria-autocomplete="list"
        disabled={disabled}
        placeholder={placeholder}
        value={open ? query : (value ?? query)}
        onInput={(e) => { setQuery((e.target as HTMLInputElement).value); setOpen(true); setActiveIndex(0); }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') { e.preventDefault(); setActiveIndex((i) => Math.min(i + 1, filtered.length - 1)); }
          else if (e.key === 'ArrowUp') { e.preventDefault(); setActiveIndex((i) => Math.max(i - 1, 0)); }
          else if (e.key === 'Enter') { e.preventDefault(); selectAt(activeIndex); }
          else if (e.key === 'Escape') { setOpen(false); }
        }}
      />
      {open && filtered.length > 0 && (
        <ul class="card-combobox__list" role="listbox">
          {filtered.map((c, i) => (
            <li
              key={c.name}
              role="option"
              aria-selected={i === activeIndex}
              class={i === activeIndex ? 'is-active' : ''}
              onMouseDown={(e) => { e.preventDefault(); selectAt(i); }}
              onMouseEnter={() => setActiveIndex(i)}
            >
              <span class="card-combobox__name">{c.name}</span>
              <span class="card-combobox__meta">
                {c.arcana}{c.suit ? ` · ${c.suit}` : ''}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
