# Authentik setup for the webmail

Create one **OAuth2/OpenID Provider** and one **Application** on
`auth.midfieldhq.com`. MFA is enforced by the user's normal Authentik
authentication flow, so it's inherited automatically — the same MFA you already
get when logging into Nextcloud.

## Provider (OAuth2/OpenID Provider)

| Field | Value |
|------|-------|
| Name | `webmail` |
| Authorization flow | **default-provider-authorization-implicit-consent** (no consent screen — required for zero-click silent SSO) |
| Client type | **Public** (PKCE; no client secret) |
| Client ID | `webmail` (must match `OAUTH_CLIENT_ID`) |
| Redirect URIs / Origins | **Regex**: `https://webmail\.midfieldhq\.com/[a-z]{2}/auth/callback` |
| Signing Key | select a certificate (so access tokens are **JWTs** Stalwart can validate offline) |
| Scopes | `openid`, `email`, `profile`, `offline_access` |
| Subject mode | `Based on the User's hashed ID` (default is fine) |
| Include claims in id_token | on |
| Issuer mode | **Each provider has a different issuer** (per-application) |

The per-application issuer yields:
`https://auth.midfieldhq.com/application/o/webmail/` — this is your
`OAUTH_ISSUER_URL` and Stalwart's `issuerUrl`.

> `offline_access` is what makes Authentik return a **refresh token**; without it
> the webmail can't silently renew or restore sessions.

## Application

| Field | Value |
|------|-------|
| Name | `Midfield Mail` |
| Slug | `webmail` (must match the issuer path above) |
| Provider | the provider created above |
| Launch URL | `https://webmail.midfieldhq.com` (optional) |

If you gate apps with policies, bind your MFA/access policy here too — though MFA
already happens during the Authentik login itself.

## How this lines up with Stalwart

Stalwart's OIDC directory validates the bearer token the webmail forwards. The
defaults that matter (see `deploy/STALWART.md`):

- `requireAudience` defaults to `"stalwart"`. Authentik stamps `aud` with the
  **client id** (`webmail`), so set Stalwart's `requireAudience` to `"webmail"`.
- `requireScopes` defaults to `["openid", "email"]` — satisfied by the scopes above.
- `claimUsername` defaults to `"preferred_username"` — Authentik provides it.

## Silent (zero-click) SSO checklist

For the hidden-iframe `prompt=none` flow to log users in with no clicks:

- Use the **implicit-consent** authorization flow (above).
- Keep IdP/host/webmail on the same registrable domain (`*.midfieldhq.com`) —
  already true for your setup — so the Authentik session cookie is sent.
- Set `FRAME_ANCESTORS=https://cloud.midfieldhq.com` on the webmail.

If silent ever can't run, the webmail falls back to a one-click popup.
