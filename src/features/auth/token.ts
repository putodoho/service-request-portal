/**
 * Access-token source for API calls.
 *
 * Day 4 replaces this stub with the real OIDC token from the auth context;
 * keeping the lookup behind one function means the swap touches one file.
 */
export function getAccessToken(): string | null {
  return 'dev-token';
}
