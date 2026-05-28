import type { APIRoute } from 'astro';
import { buildAuthUrl, pkceVerifierCookie, pkceStateCookie } from '@/lib/oidc';

export const GET: APIRoute = async ({ cookies, url, redirect }) => {
  const returnTo = url.searchParams.get('redirect') ?? '/';
  const { url: authUrl, state, codeVerifier } = buildAuthUrl();

  const cookieOpts = {
    httpOnly: true,
    secure: import.meta.env.PROD,
    sameSite: 'lax' as const,
    path: '/',
    maxAge: 60 * 10,
  };

  cookies.set(pkceVerifierCookie, codeVerifier, cookieOpts);
  cookies.set(pkceStateCookie, state, cookieOpts);
  cookies.set('por_return_to', returnTo, cookieOpts);

  return redirect(authUrl, 302);
};

export const POST: APIRoute = async ({ redirect }) => redirect('/api/auth/login', 302);
