const OAUTH_RETURN_KEY = 'partydial_oauth_return';

export function getSafeReturnPath(fallback = '/'): string {
  if (typeof window === 'undefined') return fallback;
  try {
    const saved = window.localStorage.getItem(OAUTH_RETURN_KEY);
    if (saved && saved.startsWith('/') && !saved.startsWith('//') && !saved.startsWith('/auth/callback')) {
      return saved;
    }
  } catch {
    // ignore storage errors
  }
  return fallback;
}

export function clearSafeReturnPath(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(OAUTH_RETURN_KEY);
  } catch {
    // ignore storage errors
  }
}

/**
 * Initiates Google OAuth2 via Appwrite's token flow (`createOAuth2Token`)
 * instead of cookie-only `createOAuth2Session`, so third-party cookie
 * restrictions on localhost / Safari / mobile browsers never drop the session.
 */
export async function startGoogleOAuth(returnPath?: string): Promise<void> {
  if (typeof window === 'undefined') return;

  const { account } = await import('@/lib/appwrite');
  const { OAuthProvider } = await import('appwrite');

  const targetReturn =
    returnPath && returnPath.startsWith('/')
      ? returnPath
      : `${window.location.pathname}${window.location.search}` || '/';

  try {
    window.localStorage.setItem(OAUTH_RETURN_KEY, targetReturn);
  } catch {
    // ignore storage errors
  }

  // Clear any stale/incompatible session before starting a fresh OAuth login
  try {
    await account.deleteSession('current');
  } catch {
    // ignore when no active session exists
  }

  const origin = window.location.origin;
  const callbackUrl = `${origin}/auth/callback`;
  const failureUrl = `${origin}/auth/callback?oauth_error=1`;

  await account.createOAuth2Token({
    provider: OAuthProvider.Google,
    success: callbackUrl,
    failure: failureUrl,
  });
}
