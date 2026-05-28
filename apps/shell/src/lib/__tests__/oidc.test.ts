import { describe, it, expect, vi, beforeEach } from 'vitest';
import { buildAuthUrl, pkceVerifierCookie, pkceStateCookie } from '../oidc';

describe('buildAuthUrl', () => {
  beforeEach(() => {
    vi.stubEnv('AUTHENTIK_BASE_URL', 'https://auth.pathsofreverence.com');
    vi.stubEnv('AUTHENTIK_CLIENT_ID', 'test-client-id');
    vi.stubEnv('AUTHENTIK_REDIRECT_URI', 'https://pathsofreverence.com/api/auth/callback');
    vi.stubEnv('AUTHENTIK_APP_SLUG', 'por-hub');
  });

  it('returns a url containing the authorization endpoint', () => {
    const { url } = buildAuthUrl();
    expect(url).toContain('auth.pathsofreverence.com/application/o/authorize/');
  });

  it('includes PKCE code_challenge and state in the url', () => {
    const { url, state, codeVerifier } = buildAuthUrl();
    expect(url).toContain('code_challenge=');
    expect(url).toContain('code_challenge_method=S256');
    expect(url).toContain(`state=${state}`);
    expect(codeVerifier.length).toBeGreaterThan(40);
  });

  it('includes required OIDC scopes (including offline_access for refresh tokens)', () => {
    const { url } = buildAuthUrl();
    expect(url).toContain('scope=openid+email+profile+offline_access');
  });
});

describe('cookie name constants', () => {
  it('exports expected cookie name constants', () => {
    expect(pkceVerifierCookie).toBe('por_pkce');
    expect(pkceStateCookie).toBe('por_state');
  });
});
