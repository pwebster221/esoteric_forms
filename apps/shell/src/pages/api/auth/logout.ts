import type { APIRoute } from 'astro';
import { SESSION_COOKIE, REFRESH_COOKIE, logoutUrl } from '@/lib/oidc';

export const GET: APIRoute = async ({ cookies, redirect }) => {
  cookies.delete(SESSION_COOKIE, { path: '/' });
  cookies.delete(REFRESH_COOKIE, { path: '/' });
  return redirect(logoutUrl(), 302);
};

export const POST: APIRoute = async ({ cookies, redirect }) => {
  cookies.delete(SESSION_COOKIE, { path: '/' });
  cookies.delete(REFRESH_COOKIE, { path: '/' });
  return redirect(logoutUrl(), 302);
};
