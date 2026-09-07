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
  spread_type: string; // open set — spreads are :Spread nodes managed in Arcanum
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

// ── Reading detail + cards-only edit (PUT /readings/{id}/cards) ─────────────
// The webhook stamps `locked` on each card slot when a saved Arcanum
// interpretation exists for that card-in-position; locked slots may not change.

export interface ReadingDetailCard {
  order: number;
  position: string | null;
  side: 'external' | 'internal' | null;
  label: string | null;
  locked: boolean;
  lock_key: string;
  card: { name: string; arcana: string | null; suit: string | null };
}

export interface ReadingDetail {
  id: string;
  spread_type: string;
  reader: string;
  record_email: string | null;
  reading_date: string;
  submitted_at: string;
  question: string | null;
  notes: string | null;
  interpretations: Record<string, string | null>;
  cards: ReadingDetailCard[];
  locked_count: number;
  oracle_saved: boolean;
  oracle_stale: boolean;
}

export type UpstreamResult<T> = { ok: true; data: T } | { ok: false; status: number; detail: unknown };

async function upstream<T>(res: Response): Promise<UpstreamResult<T>> {
  if (res.ok) return { ok: true, data: (await res.json()) as T };
  const detail = await res.json().catch(() => ({ raw: 'unparseable' }));
  return { ok: false, status: res.status, detail };
}

/** Owner-scoped read: the webhook 404s readings `userSub` does not own
 *  (admins listed in the webhook's READINGS_ADMIN_SUBS also see ownerless ones). */
export async function getReading(id: string, userSub: string): Promise<UpstreamResult<ReadingDetail>> {
  const url = `${BASE}/readings/${encodeURIComponent(id)}?user_sub=${encodeURIComponent(userSub)}`;
  const res = await fetch(url, { headers: { 'Authorization': `Bearer ${TOKEN}` } });
  return upstream<ReadingDetail>(res);
}

export interface CardsUpdateResult {
  id: string;
  changed: boolean;
  cards_linked: number;
  cards_unmatched: string[];
  oracle_invalidated: number;
}

export async function putReadingCards(
  id: string,
  cards: NativeReadingBody['cards'],
  userSub: string,
): Promise<UpstreamResult<CardsUpdateResult>> {
  const res = await fetch(`${BASE}/readings/${encodeURIComponent(id)}/cards`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${TOKEN}` },
    body: JSON.stringify({ cards, user_sub: userSub }),
  });
  return upstream<CardsUpdateResult>(res);
}

// ── Reading list (GET /readings?user_sub=…) ──────────────────────────────────

export interface ReadingListCard {
  order: number;
  position: string | null;
  side: string | null;
  label: string | null;
  name: string;
}

export interface ReadingListItem {
  id: string;
  spread_type: string;
  reader: string;
  reading_date: string;
  submitted_at: string;
  question_summary: string | null;
  card_count: number;
  cards: ReadingListCard[];
}

export interface ReadingListResponse {
  items: ReadingListItem[];
  total: number;
  limit: number;
  offset: number;
}

/** Owner-scoped list, newest first. Admin subs also receive ownerless readings. */
export async function listReadings(userSub: string, limit = 200): Promise<UpstreamResult<ReadingListResponse>> {
  const url = `${BASE}/readings?user_sub=${encodeURIComponent(userSub)}&limit=${limit}&sort=submitted_desc`;
  const res = await fetch(url, { headers: { 'Authorization': `Bearer ${TOKEN}` } });
  return upstream<ReadingListResponse>(res);
}
