# Stalwart setup: trust Authentik tokens

The webmail forwards an Authentik access token to Stalwart's JMAP endpoint on
`mail.midfieldhq.com`. Stalwart must be configured to validate it.

Configure an **OIDC directory** (Settings → Authentication → Directories → add,
type **OIDC**), then point the **Authentication** singleton at it (Settings →
Authentication → General → `directoryId`).

Equivalent config object:

```json
{
  "@type": "Oidc",
  "description": "Authentik",
  "issuerUrl": "https://auth.midfieldhq.com/application/o/webmail/",
  "requireAudience": "webmail",
  "requireScopes": ["openid", "email"],
  "claimUsername": "preferred_username",
  "usernameDomain": "midfieldhq.com",
  "claimName": "name"
}
```

Notes:

- **`requireAudience`** defaults to `"stalwart"`. Authentik sets the token's
  `aud` to the **client id** (`webmail`), so set this to `"webmail"` — otherwise
  every token is rejected. (Alternatively, add a custom mapping in Authentik to
  include `stalwart` in `aud`, but matching the client id is simpler.)
- **`claimUsername`** (`preferred_username`) must resolve to the same account
  identity Stalwart knows. If your Stalwart logins are bare usernames, keep
  `usernameDomain`; if they're full email addresses, ensure `preferred_username`
  carries the address (or switch the claim to `email`).
- Stalwart validates JWTs **offline** via the provider's JWKS (from discovery),
  falling back to the userinfo endpoint for opaque tokens. Setting a **Signing
  Key** on the Authentik provider gives you fast offline JWT validation.

Validate Authentik's discovery is reachable from the Stalwart host:

```bash
curl -fsS https://auth.midfieldhq.com/application/o/webmail/.well-known/openid-configuration | head
```

Reference: <https://stalw.art/docs/auth/backend/oidc/>
