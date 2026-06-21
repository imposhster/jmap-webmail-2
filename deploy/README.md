# Rollout runbook — webmail + Nextcloud app (midfieldhq.com)

End-to-end rollout for a Docker-on-Ubuntu host already running Authentik
(`auth.midfieldhq.com`), Nextcloud (`cloud.midfieldhq.com`), and Stalwart
(`mail.midfieldhq.com`). Each stage has a validation gate — don't move on until
it passes, so auth issues stay isolated from embedding issues.

```
Authentik provider  ─►  Stalwart trusts Authentik  ─►  Deploy webmail
        │                                                     │
        └──────────────────►  Gate 1: standalone  ◄───────────┘
                                      │
                          Install Nextcloud app
                                      │
                          Gate 2: embedded (zero-click)
                                      │
                              Roll out to users
```

> **Build from this branch.** The default `docker-compose.yml` at the repo root
> uses the upstream image, which lacks this fork's features. Use `deploy/`
> (it builds from source).

## 1. Authentik
Create the provider + application per [AUTHENTIK.md](AUTHENTIK.md).

## 2. Stalwart
Add the OIDC directory and activate it per [STALWART.md](STALWART.md). Confirm
discovery is reachable from the Stalwart container.

## 3. Deploy the webmail
Pick a host (`webmail.midfieldhq.com`) and front it with your existing reverse
proxy + TLS (HTTPS is required — PKCE needs a secure context).

```bash
git fetch origin claude/jmap-webmail-oauth-mfa-adegrl
git checkout claude/jmap-webmail-oauth-mfa-adegrl
cd deploy
cp .env.example .env
# edit .env (it's pre-filled for midfieldhq.com; review OAUTH_AUDIENCE note)
docker compose up -d --build
```
Point `webmail.midfieldhq.com` at the container (published on `127.0.0.1:3000`,
or attach it to your proxy network — see comments in `docker-compose.yml`).

Health check:
```bash
curl -fsS https://webmail.midfieldhq.com/api/health
```

## 4. ✅ Gate 1 — standalone
Browse to `https://webmail.midfieldhq.com` → redirect to Authentik → MFA →
inbox loads. This proves webmail ↔ Authentik ↔ Stalwart independently of
Nextcloud. Common failures:
- 401 from JMAP after login → Stalwart `requireAudience`/`claimUsername` mismatch
  (see STALWART.md).
- Stuck at IdP / no token → Authentik redirect-URI regex or scopes.

## 5. Nextcloud app
```bash
# from a checkout of this branch on the Nextcloud host
sudo cp -r nextcloud-app/jmapwebmail /var/www/nextcloud/custom_apps/
sudo chown -R www-data:www-data /var/www/nextcloud/custom_apps/jmapwebmail
sudo -u www-data php /var/www/nextcloud/occ app:enable jmapwebmail
sudo -u www-data php /var/www/nextcloud/occ config:app:set jmapwebmail webmail_url --value="https://webmail.midfieldhq.com"
```
If Nextcloud runs in a container, run the `occ` commands inside it (e.g.
`docker exec -u www-data <nextcloud> php occ …`) and mount/copy the app into the
container's `custom_apps`.

## 6. ✅ Gate 2 — embedded
Log into Nextcloud → click **Webmail** in the nav → brief spinner → inbox, zero
clicks. If you see the "Sign in with SSO" button instead, silent SSO was
skipped — almost always the Authentik consent mode (use implicit-consent). The
one-click popup still works meanwhile.

## 7. Roll out + rollback
- **Pilot** with one user through both gates before announcing.
- **Rollback is non-destructive at every layer:**
  - Nextcloud entry: `occ app:disable jmapwebmail`
  - Webmail: `docker compose down` (Stalwart + Nextcloud untouched)
  - Your existing IMAP / Nextcloud Mail path keeps working throughout.

## Updating later
```bash
cd deploy
git pull
docker compose up -d --build
```
For the Nextcloud app, re-copy `nextcloud-app/jmapwebmail` and run
`occ maintenance:repair` (or just re-enable) if `appinfo/info.xml` changed.
