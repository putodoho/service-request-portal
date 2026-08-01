import { UserManager, WebStorageStateStore } from 'oidc-client-ts';

/**
 * OIDC configuration. Defaults match the local Keycloak realm shipped in
 * docker-compose.yml, so `docker compose up -d` + `npm run dev` works with
 * no .env file; any standards-compliant provider can be plugged in via env.
 */
export const AUTHORITY: string =
  import.meta.env.VITE_OIDC_AUTHORITY ??
  'http://localhost:8080/realms/service-requests';

export const CLIENT_ID: string =
  import.meta.env.VITE_OIDC_CLIENT_ID ?? 'service-request-portal';

const REDIRECT_URI: string =
  import.meta.env.VITE_OIDC_REDIRECT_URI ?? `${window.location.origin}/requests`;

/**
 * A single UserManager instance shared by the AuthProvider (React tree)
 * and by non-React code (the API client's token lookup, ErrorState's
 * "sign in again" action).
 */
export const userManager = new UserManager({
  authority: AUTHORITY,
  client_id: CLIENT_ID,
  redirect_uri: REDIRECT_URI,
  post_logout_redirect_uri: window.location.origin,
  scope: 'openid profile email',
  // Session storage: tokens are gone when the tab closes, and are not
  // shared across tabs — a reasonable default for an internal tool.
  userStore: new WebStorageStateStore({ store: window.sessionStorage }),
  automaticSilentRenew: true,
});

/** Strips code/state from the URL after the redirect completes. */
export function onSigninCallback(): void {
  window.history.replaceState({}, document.title, window.location.pathname);
}
