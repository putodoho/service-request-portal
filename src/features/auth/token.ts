import { User } from 'oidc-client-ts';
import { AUTHORITY, CLIENT_ID } from './authConfig';

/**
 * Access-token source for API calls.
 *
 * Reads the OIDC user synchronously from session storage (the store used
 * by our UserManager) so the API client stays free of React context.
 * Vitest runs use a fixed token accepted by the MSW handlers.
 */
export function getAccessToken(): string | null {
  if (import.meta.env.MODE === 'test') return 'test-token';
  const stored = window.sessionStorage.getItem(
    `oidc.user:${AUTHORITY}:${CLIENT_ID}`,
  );
  if (!stored) return null;
  try {
    return User.fromStorageString(stored).access_token ?? null;
  } catch {
    return null;
  }
}
