import type { SpreadSlug, FormCardSlot, ReadingDetail } from './types';

export interface SpreadDef {
  slug: SpreadSlug;
  label: string;
  slots: FormCardSlot[];
  interpretationKeys: string[];
}

export const SPREADS: Record<SpreadSlug, SpreadDef> = {
  single_card: {
    slug: 'single_card',
    label: 'Single Card',
    slots: [
      { order: 1, position: null, side: null, card: null, label: null, hasLabelInput: false },
    ],
    interpretationKeys: ['main'],
  },

  three_card: {
    slug: 'three_card',
    label: 'Three Card Spread',
    slots: [
      { order: 1, position: null, side: null, card: null, label: null, hasLabelInput: true },
      { order: 2, position: null, side: null, card: null, label: null, hasLabelInput: true },
      { order: 3, position: null, side: null, card: null, label: null, hasLabelInput: true },
    ],
    interpretationKeys: ['main'],
  },

  five_card_ruler_domains: {
    slug: 'five_card_ruler_domains',
    label: 'Five Card — Ruler & Domains',
    slots: [
      { order: 1, position: 'ruler', side: null, card: null, label: null, hasLabelInput: false },
      { order: 2, position: 'fire',  side: null, card: null, label: null, hasLabelInput: false },
      { order: 3, position: 'water', side: null, card: null, label: null, hasLabelInput: false },
      { order: 4, position: 'air',   side: null, card: null, label: null, hasLabelInput: false },
      { order: 5, position: 'earth', side: null, card: null, label: null, hasLabelInput: false },
    ],
    interpretationKeys: ['main'],
  },

  ten_card_inner_outer: {
    slug: 'ten_card_inner_outer',
    label: 'Ten Card — Inner / Outer Ruler & Domains',
    slots: [
      { order: 1,  position: 'ruler', side: 'external', card: null, label: null, hasLabelInput: false },
      { order: 2,  position: 'fire',  side: 'external', card: null, label: null, hasLabelInput: false },
      { order: 3,  position: 'water', side: 'external', card: null, label: null, hasLabelInput: false },
      { order: 4,  position: 'air',   side: 'external', card: null, label: null, hasLabelInput: false },
      { order: 5,  position: 'earth', side: 'external', card: null, label: null, hasLabelInput: false },
      { order: 6,  position: 'soul',  side: 'internal', card: null, label: null, hasLabelInput: false },
      { order: 7,  position: 'heart', side: 'internal', card: null, label: null, hasLabelInput: false },
      { order: 8,  position: 'head',  side: 'internal', card: null, label: null, hasLabelInput: false },
      { order: 9,  position: 'gut',   side: 'internal', card: null, label: null, hasLabelInput: false },
      { order: 10, position: 'ruler', side: 'internal', card: null, label: null, hasLabelInput: false },
    ],
    interpretationKeys: ['external', 'internal', 'combined'],
  },
};

export function emptySlotsFor(slug: SpreadSlug): FormCardSlot[] {
  return SPREADS[slug].slots.map((s) => ({ ...s }));
}

export function emptySlotsForDef(def: SpreadDef): FormCardSlot[] {
  return def.slots.map((s) => ({ ...s }));
}

/** Fetch the shared spread definitions from the dashboard-backed API. Falls
 *  back to the built-in SPREADS on any error so the form always renders. */
export async function fetchSpreadDefs(): Promise<Record<string, SpreadDef>> {
  try {
    const res = await fetch('/api/spreads');
    if (!res.ok) return SPREADS;
    const data = (await res.json()) as { spreads: SpreadDef[] };
    if (!Array.isArray(data.spreads) || data.spreads.length === 0) return SPREADS;
    const map: Record<string, SpreadDef> = {};
    for (const s of data.spreads) map[s.slug] = s;
    return map;
  } catch {
    return SPREADS;
  }
}

/** Slots for editing an existing reading. Uses the spread definition's slot
 *  layout when it matches the reading's card count (so labels/positions render
 *  as the intake form does), otherwise derives slots from the reading's own
 *  DREW rows — legacy readings may predate their :Spread definition. Locked
 *  slots (saved interpretation exists) come straight from the webhook. */
export function slotsForReading(reading: ReadingDetail, def: SpreadDef | undefined): FormCardSlot[] {
  const byOrder = new Map(reading.cards.map((c) => [c.order, c]));
  const usable = def && def.slots.length === reading.cards.length
    && def.slots.every((s) => byOrder.has(s.order));
  if (usable) {
    return def!.slots.map((s) => {
      const c = byOrder.get(s.order)!;
      return {
        ...s,
        card: c.card.name,
        label: c.label ?? s.label,
        // The reading's stored position/side are what the lock key was built from.
        position: c.position ?? s.position,
        side: c.side ?? s.side,
        locked: c.locked,
      };
    });
  }
  return [...reading.cards]
    .sort((a, b) => a.order - b.order)
    .map((c) => ({
      order: c.order,
      position: c.position,
      side: c.side,
      card: c.card.name,
      label: c.label,
      hasLabelInput: !c.position,
      locked: c.locked,
    }));
}
