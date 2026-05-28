import type { CardItem, FormState } from './types';

const CARDS_CACHE_KEY = 'por_cards_v1';
const CARDS_CACHE_TTL_MS = 24 * 60 * 60 * 1000;

interface CardsResponse {
  cards: CardItem[];
  total: number;
}

interface CardsCache {
  fetchedAt: number;
  data: CardsResponse;
}

export async function fetchCards(): Promise<CardItem[]> {
  const raw = sessionStorage.getItem(CARDS_CACHE_KEY);
  if (raw) {
    try {
      const cached: CardsCache = JSON.parse(raw);
      if (Date.now() - cached.fetchedAt < CARDS_CACHE_TTL_MS) {
        return cached.data.cards;
      }
    } catch { /* fall through */ }
  }

  const res = await fetch('/api/cards');
  if (!res.ok) throw new Error(`fetchCards failed: ${res.status}`);
  const data = (await res.json()) as CardsResponse;
  sessionStorage.setItem(CARDS_CACHE_KEY, JSON.stringify({ fetchedAt: Date.now(), data }));
  return data.cards;
}

export interface SubmitResult {
  ok: true;
  id: string;
}
export interface SubmitFailure {
  ok: false;
  status: number;
  detail: unknown;
}

export async function submitReading(state: FormState): Promise<SubmitResult | SubmitFailure> {
  const body = {
    spread_type: state.spreadType,
    reader: state.reader,
    record_email: state.recordEmail,
    reading_date: state.readingDate,
    question: state.question,
    notes: state.notes || null,
    cards: state.cardSlots
      .filter((s) => s.card)
      .map((s) => ({
        order: s.order,
        name: s.card!,
        position: s.position,
        side: s.side,
        label: s.label,
      })),
    interpretations: state.interpretations,
  };

  const res = await fetch('/api/readings', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  if (res.ok) {
    const data = await res.json();
    return { ok: true, id: data.id };
  }
  const detail = await res.json().catch(() => ({ raw: 'unparseable' }));
  return { ok: false, status: res.status, detail };
}
