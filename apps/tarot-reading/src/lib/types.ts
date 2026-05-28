export type SpreadSlug =
  | 'single_card'
  | 'three_card'
  | 'five_card_ruler_domains'
  | 'ten_card_inner_outer';

export type Side = 'external' | 'internal';

export interface CardItem {
  name: string;
  arcana: string | null;
  suit: string | null;
}

export interface FormCardSlot {
  order: number;
  position: string | null;
  side: Side | null;
  card: string | null;
  label: string | null;        // free-text per-card label (three_card only)
  hasLabelInput: boolean;
}

export interface FormState {
  reader: string;
  recordEmail: string;
  readingDate: string;
  question: string;
  notes: string;
  spreadType: SpreadSlug;
  cardSlots: FormCardSlot[];
  interpretations: Record<string, string>;  // 'main' for 1/3/5; 'external'/'internal'/'combined' for 10
}
