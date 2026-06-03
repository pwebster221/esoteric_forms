const BASE = process.env.READINGS_API_BASE_URL ?? 'https://readings.dubtown-server.us';
const TOKEN = process.env.READINGS_API_TOKEN ?? '';

export interface CardItem {
  name: string;
  arcana: string | null;
  suit: string | null;
  order: number | null;
}

export interface CardsResponse {
  cards: CardItem[];
  total: number;
}

let _cardsCache: { fetchedAt: number; data: CardsResponse } | null = null;
const CARDS_TTL_MS = 60 * 60 * 1000;

export async function fetchCards(): Promise<CardsResponse> {
  if (_cardsCache && Date.now() - _cardsCache.fetchedAt < CARDS_TTL_MS) {
    return _cardsCache.data;
  }
  const res = await fetch(`${BASE}/cards`);
  if (!res.ok) throw new Error(`fetchCards failed: ${res.status}`);
  const data = (await res.json()) as CardsResponse;
  _cardsCache = { fetchedAt: Date.now(), data };
  return data;
}

export interface NativeReadingBody {
  spread_type: 'single_card' | 'three_card' | 'five_card_ruler_domains' | 'ten_card_inner_outer';
  reader: string;
  record_email: string;
  record_sub?: string;
  reading_date: string;
  question: string;
  notes?: string | null;
  cards: Array<{
    order: number;
    name: string;
    position?: string | null;
    side?: 'external' | 'internal' | null;
    label?: string | null;
  }>;
  interpretations: Record<string, string>;
}

export interface NativeReadingResult {
  id: string;
  cards_linked: number;
  cards_unmatched: string[];
}

export async function postNativeReading(
  body: NativeReadingBody,
): Promise<{ ok: true; data: NativeReadingResult } | { ok: false; status: number; detail: unknown }> {
  const res = await fetch(`${BASE}/readings/native`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${TOKEN}`,
    },
    body: JSON.stringify(body),
  });
  if (res.ok) {
    return { ok: true, data: (await res.json()) as NativeReadingResult };
  }
  const detail = await res.json().catch(() => ({ raw: 'unparseable' }));
  return { ok: false, status: res.status, detail };
}
