# JMAP Webmail — Nextcloud app

A thin Nextcloud app that adds a **Webmail** entry to the Nextcloud navigation
(alongside Files, Mail, Talk…) and embeds a self-hosted
[JMAP webmail](../../README.md) client in a full-bleed frame inside the
Nextcloud chrome.

Unlike Nextcloud's built-in **Mail** app (IMAP), this talks JMAP directly to a
Stalwart server and supports OAuth2/OIDC SSO with MFA (e.g. Authentik in front
of Stalwart).

## How it works

This app does **not** reimplement the webmail. It is a wrapper:

1. The webmail is deployed separately (Docker/Node — see the repo root README).
2. This app registers a navigation entry and renders the webmail in an
   `<iframe>` that fills the Nextcloud content area.
3. The app relaxes Nextcloud's CSP for the configured webmail origin
   (`addAllowedFrameDomain`) so the frame can load.
4. The webmail, in turn, must allow being framed by your Nextcloud origin via
   the `FRAME_ANCESTORS` environment variable.

SSO login works inside the frame, without a second login:

- **Zero-click (silent):** when embedded, the webmail first attempts a silent
  `prompt=none` authorization in a hidden iframe. If you already have a session
  at the IdP (the same Authentik that signs you into Nextcloud), the webmail
  logs in automatically with no clicks.
- **One-click (popup) fallback:** if a silent login isn't possible, the webmail
  opens the IdP in a **popup** (IdP login pages refuse to be framed), where MFA
  is completed. The embedded webmail then picks up the session from the shared
  refresh-token cookie. No top-level redirect away from Nextcloud.

The silent path requires the IdP, Nextcloud, and webmail to share a registrable
domain (e.g. `auth.example.com` / `cloud.example.com` / `mail.example.com`) so
the IdP session cookie is sent in the silent request. If they're on unrelated
domains, the silent step is skipped and the one-click popup is used instead.

## Install

1. Copy the `jmapwebmail` directory into your Nextcloud `apps/` (or
   `custom_apps/`) directory:

   ```bash
   cp -r nextcloud-app/jmapwebmail /var/www/nextcloud/custom_apps/
   chown -R www-data:www-data /var/www/nextcloud/custom_apps/jmapwebmail
   ```

2. Enable it:

   ```bash
   sudo -u www-data php occ app:enable jmapwebmail
   ```

   (or via **Apps → Your apps** in the web UI).

## Configure

1. **Settings → Administration → JMAP Webmail** — set the **Webmail URL**
   (e.g. `https://webmail.example.com`). You can also set it from the CLI:

   ```bash
   sudo -u www-data php occ config:app:set jmapwebmail webmail_url --value="https://webmail.example.com"
   ```

2. On the **webmail deployment**, allow embedding from your Nextcloud origin:

   ```env
   FRAME_ANCESTORS=https://cloud.example.com
   ```

   (Space- or comma-separate multiple origins.)

3. Recommended for seamless SSO: point **both** Nextcloud and the webmail at the
   same IdP (Authentik). Use Nextcloud's official `user_oidc` app, and configure
   the webmail per the repo root README (`OAUTH_ONLY`, `OAUTH_ISSUER_URL`, …).
   A single IdP login then covers both.

## Notes

- The webmail must be served over **HTTPS** (PKCE/SSO requires a secure
  context), and on an origin distinct from Nextcloud.
- Allow pop-ups for your Nextcloud origin in the browser, or the in-frame SSO
  login cannot open the IdP window.
- Minimum Nextcloud version: 28.
