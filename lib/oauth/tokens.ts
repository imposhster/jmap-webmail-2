/**
 * Default OAuth scopes requested during the authorization-code (PKCE) flow.
 *
 * `offline_access` is included so the IdP returns a refresh token — the app
 * relies on refresh tokens for silent token renewal and session restore.
 * Some IdPs (notably Authentik) will NOT issue a refresh token unless this
 * scope is requested. Override with the OAUTH_SCOPES env var if your provider
 * uses different scope names.
 */
export const DEFAULT_OAUTH_SCOPES = 'openid email profile offline_access';

/**
 * @deprecated Prefer the runtime-configurable `oauthScopes` from `useConfig()`.
 * Kept as the fallback default when no OAUTH_SCOPES env var is set.
 */
export const OAUTH_SCOPES = DEFAULT_OAUTH_SCOPES;

export const REFRESH_TOKEN_COOKIE = 'jmap_rt';
