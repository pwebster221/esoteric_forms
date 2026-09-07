import type { APIRoute } from 'astro';
import { getReading, putReadingCards } from '@/lib/readings-client';

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

// Read one reading for the edit form. Ownership is enforced upstream by the
// webhook from the server-trusted sub — the browser never picks the sub.
export const GET: APIRoute = async ({ params, locals }) => {
  if (!locals.userId) return new Response('Unauthorized', { status: 401 });
  const id = params.id ?? '';
  if (!id) return json({ error: 'missing_id' }, 400);
  const result = await getReading(id, locals.userId);
  if (result.ok) return json(result.data);
  return json({ status: result.status, detail: result.detail }, result.status);
};

// Cards-only edit. Body: { cards: [{order, name, position?, side?, label?}] }.
// 409 from upstream carries the locked slots (a saved interpretation exists).
export const PUT: APIRoute = async ({ params, request, locals }) => {
  if (!locals.userId) return new Response('Unauthorized', { status: 401 });
  const id = params.id ?? '';
  if (!id) return json({ error: 'missing_id' }, 400);

  let body: any;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'invalid_json' }, 400);
  }
  if (!Array.isArray(body?.cards) || body.cards.length === 0) {
    return json({ error: 'cards_required' }, 400);
  }

  const result = await putReadingCards(id, body.cards, locals.userId);
  if (result.ok) return json(result.data);
  return json({ status: result.status, detail: result.detail }, result.status);
};
