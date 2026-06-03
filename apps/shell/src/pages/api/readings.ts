import type { APIRoute } from 'astro';
import { postNativeReading } from '@/lib/readings-client';
import type { NativeReadingBody } from '@/lib/readings-client';

export const POST: APIRoute = async ({ request, locals }) => {
  if (!locals.userId || !locals.email) {
    return new Response('Unauthorized', { status: 401 });
  }

  let body: any;
  try {
    body = await request.json();
  } catch {
    return new Response(JSON.stringify({ error: 'invalid_json' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  // Server-trusted identity — overwrite whatever the browser sent.
  body.reader = locals.username ?? body.reader ?? '';
  body.record_email = locals.email;
  body.record_sub = locals.userId;

  const result = await postNativeReading(body as NativeReadingBody);

  if (result.ok) {
    return new Response(JSON.stringify(result.data), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  }
  return new Response(JSON.stringify({ status: result.status, detail: result.detail }), {
    status: result.status,
    headers: { 'Content-Type': 'application/json' },
  });
};
