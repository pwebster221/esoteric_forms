import { CardCombobox } from '@esoteric-forms/shared-ui';
import type { CardOption } from '@esoteric-forms/shared-ui';
import type { FormCardSlot } from '../lib/types';

interface CardSlotProps {
  slot: FormCardSlot;
  cards: CardOption[];
  onCardChange: (order: number, name: string | null) => void;
  onLabelChange: (order: number, label: string) => void;
}

function positionLabel(slot: FormCardSlot): string {
  if (slot.position && slot.side) return `${slot.side} · ${slot.position}`;
  if (slot.position) return slot.position;
  return `Card ${slot.order}`;
}

export function CardSlot({ slot, cards, onCardChange, onLabelChange }: CardSlotProps) {
  const locked = slot.locked === true;
  return (
    <div class={locked ? 'card-slot card-slot--locked' : 'card-slot'} data-locked={locked ? 'true' : undefined}>
      <label class="card-slot__label">
        {positionLabel(slot)}
        {locked && (
          <span class="card-slot__lock" title="An interpretation has been saved for this card in this position. It cannot be changed.">
            interpreted · locked
          </span>
        )}
      </label>
      <CardCombobox
        value={slot.card}
        onChange={(name) => onCardChange(slot.order, name)}
        cards={cards}
        disabled={locked}
      />
      {slot.hasLabelInput && (
        <input
          class="card-slot__free-label"
          type="text"
          placeholder="Position label (optional)"
          value={slot.label ?? ''}
          disabled={locked}
          onInput={(e) => onLabelChange(slot.order, (e.target as HTMLInputElement).value)}
        />
      )}
    </div>
  );
}
