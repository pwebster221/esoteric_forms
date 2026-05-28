import type { APIRoute } from 'astro';
import {
  exchangeCode,
  validateToken,
  SESSION_COOKIE,
  REFRESH_COOKIE,
  pkceVerifierCookie,
  pkceStateCookie,
} from '@/lib/oidc';
import { upsertUser } from '@/lib/profile';

export const GET: APIRoute = async ({ url, cookies, redirect }) => {
  const code          = url.searchParams.get('code');
  const returnedState = url.searchParams.get('state');
  const error         = url.searchParams.get('error');

  if (error) {
    return redirect(`/login?error=${encodeURIComponent(error)}`, 302);
  }

  const savedState   = cookies.get(pkceStateCookie)?.value;
  const codeVerifier = cookies.get(pkceVerifierCookie)?.value;
  const returnTo     = cookies.get('por_return_to')?.value ?? '/';

  if (!code || !codeVerifier || returnedState !== savedState) {
    return redirect('/login?error=invalid_state', 302);
  }

  cookies.delete(pkceVerifierCookie, { path: '/' });
  cookies.delete(pkceStateCookie,    { path: '/' });
  cookies.delete('por_return_to',    { path: '/' });

  let tokens;
  try {
    tokens = await exchangeCode(code, codeVerifier);
  } catch (e) {
    console.error('[auth/callback] token exchange failed:', e);
    return redirect('/login?error=token_exchange_failed', 302);
  }

  console.log('[auth/callback] token keys received:', Object.keys(tokens));

  const payload = await validateToken(tokens.access_token);
  if (!payload) return redirect('/login?error=invalid_token', 302);

  try {
    const profile = await upsertUser(payload);
    console.log('[auth/callback] profile upserted: sub=%s email=%s role=%s', profile.sub, profile.email, profile.role);
  } catch (e) {
    console.error('[auth/callback] profile upsert failed:', e);
  }

  const secure = import.meta.env.PROD;
  cookies.set(SESSION_COOKIE, tokens.access_token, {
    httpOnly: true, secure, sameSite: 'lax', path: '/', maxAge: 60 * 60,
  });
  if (tokens.refresh_token) {
    cookies.set(REFRESH_COOKIE, tokens.refresh_token, {
      httpOnly: true, secure, sameSite: 'lax', path: '/', maxAge: 60 * 60 * 24 * 7,
    });
  } else {
    console.warn('[auth/callback] no refresh_token in response; silent refresh will not work. Check that offline_access scope is granted by Authentik provider.');
  }

  return redirect(returnTo, 302);
};
