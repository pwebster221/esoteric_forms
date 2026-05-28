import { CardSlot } from './CardSlot';
import type { CardOption } from '@esoteric-forms/shared-ui';
import type { FormCardSlot, Side } from '../lib/types';

interface CardGridProps {
  slots: FormCardSlot[];
  cards: CardOption[];
  onCardChange: (order: number, name: string | null) => void;
  onLabelChange: (order: number, label: string) => void;
}

export function CardGrid({ slots, cards, onCardChange, onLabelChange }: CardGridProps) {
  const sides = new Set<Side>(slots.map((s) => s.side).filter((s): s is Side => s !== null));

  if (sides.size === 0) {
    return (
      <div class="card-grid card-grid--flat">
        {slots.map((slot) => (
          <CardSlot key={slot.order} slot={slot} cards={cards}
                    onCardChange={onCardChange} onLabelChange={onLabelChange} />
        ))}
      </div>
    );
  }

  return (
    <div class="card-grid card-grid--two-sided">
      {(['external', 'internal'] as Side[]).map((side) => (
        <div class="card-grid__column" key={side}>
          <h3>{side === 'external' ? 'External' : 'Internal'}</h3>
          {slots.filter((s) => s.side === side).map((slot) => (
            <CardSlot key={slot.order} slot={slot} cards={cards}
                      onCardChange={onCardChange} onLabelChange={onLabelChange} />
          ))}
        </div>
      ))}
    </div>
  );
}
