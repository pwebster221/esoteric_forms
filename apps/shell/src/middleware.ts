import { defineMiddleware } from 'astro:middleware';
import { validateToken, isExpired, refreshTokens, SESSION_COOKIE, REFRESH_COOKIE } from '@/lib/oidc';

// Everything is protected except auth endpoints, the login page, and static form bundles.
const PUBLIC_PATHS = ['/api/auth/login', '/api/auth/callback', '/api/auth/logout', '/login'];

function isPublic(pathname: string): boolean {
  return PUBLIC_PATHS.some((p) => pathname === p) || pathname.startsWith('/forms/');
}

export const onRequest = defineMiddleware(async ({ url, cookies, locals, redirect }, next) => {
  if (isPublic(url.pathname)) return next();

  let token = cookies.get(SESSION_COOKIE)?.value;
  let payload = token ? await validateToken(token) : null;

  // Expired access token — try silent refresh
  if (payload && isExpired(payload)) {
    const refresh = cookies.get(REFRESH_COOKIE)?.value;
    if (refresh) {
      try {
        const tokens = await refreshTokens(refresh);
        cookies.set(SESSION_COOKIE, tokens.access_token, {
          httpOnly: true, secure: import.meta.env.PROD, sameSite: 'lax', path: '/', maxAge: 60 * 60,
        });
        if (tokens.refresh_token) {
          cookies.set(REFRESH_COOKIE, tokens.refresh_token, {
            httpOnly: true, secure: import.meta.env.PROD, sameSite: 'lax', path: '/', maxAge: 60 * 60 * 24 * 7,
          });
        }
        token = tokens.access_token;
        payload = await validateToken(token);
      } catch {
        payload = null;
      }
    } else {
      payload = null;
    }
  }

  // No valid access token — try refresh as fallback
  if (!payload) {
    const refresh = cookies.get(REFRESH_COOKIE)?.value;
    if (refresh) {
      try {
        const tokens = await refreshTokens(refresh);
        cookies.set(SESSION_COOKIE, tokens.access_token, {
          httpOnly: true, secure: import.meta.env.PROD, sameSite: 'lax', path: '/', maxAge: 60 * 60,
        });
        if (tokens.refresh_token) {
          cookies.set(REFRESH_COOKIE, tokens.refresh_token, {
            httpOnly: true, secure: import.meta.env.PROD, sameSite: 'lax', path: '/', maxAge: 60 * 60 * 24 * 7,
          });
        }
        payload = await validateToken(tokens.access_token);
      } catch {
        payload = null;
      }
    }
  }

  if (!payload) {
    return redirect(`/api/auth/login?redirect=${encodeURIComponent(url.pathname + url.search)}`, 302);
  }

  locals.userId = payload.sub;
  locals.username = payload.name;
  locals.email = payload.email;

  return next();
});
