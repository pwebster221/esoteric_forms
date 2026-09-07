export type SpreadSlug = string;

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
  locked?: boolean;            // edit mode: a saved Arcanum interpretation exists — slot is read-only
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

/** Reading as returned by GET /api/readings/:id (webhook detail + lock state). */
export interface ReadingDetailCard {
  order: number;
  position: string | null;
  side: Side | null;
  label: string | null;
  locked: boolean;
  lock_key: string;
  card: { name: string; arcana: string | null; suit: string | null };
}

export interface ReadingDetail {
  id: string;
  spread_type: string;
  reader: string;
  reading_date: string;
  question: string | null;
  notes: string | null;
  cards: ReadingDetailCard[];
  locked_count: number;
  oracle_saved: boolean;
  oracle_stale: boolean;
}

export interface LockedSlotViolation {
  order: number;
  name: string;
  position_name: string;
  key: string;
}
