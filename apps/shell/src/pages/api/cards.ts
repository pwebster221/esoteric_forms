import type { APIRoute } from 'astro';
import { fetchCards } from '@/lib/readings-client';

export const GET: APIRoute = async ({ locals }) => {
  if (!locals.userId) return new Response('Unauthorized', { status: 401 });
  try {
    const data = await fetchCards();
    return new Response(JSON.stringify(data), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (e) {
    console.error('[api/cards] upstream failure:', e);
    return new Response(JSON.stringify({ error: 'upstream_failure' }), {
      status: 502,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};
