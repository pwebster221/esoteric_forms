import type { APIRoute } from 'astro';
import { fetchSpreadDefs } from '@/lib/spreads-store';

export const GET: APIRoute = async ({ locals }) => {
  if (!locals.userId) return new Response('Unauthorized', { status: 401 });
  try {
    const spreads = await fetchSpreadDefs();
    return new Response(JSON.stringify({ spreads }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (e) {
    console.error('[api/spreads] failure:', e);
    return new Response(JSON.stringify({ error: 'spreads_failure' }), {
      status: 502,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};
