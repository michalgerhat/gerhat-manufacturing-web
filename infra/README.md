# Production: VPS + Cloudflare

```
visitor ─► Cloudflare (DNS, TLS, CDN cache) ─► VPS :443 Caddy ─┬─► web     (gerhat.cz)
                                                               ├─► cms     (cms.gerhat.cz, Strapi admin)
                                                               └─► umami   (stats.gerhat.cz)
media ◄── Cloudflare R2 bucket (media.gerhat.cz)    postgres: internal network only (cms + umami)
```

- Every push to `main` that touches the web app or the CMS builds that image on GitHub Actions,
  pushes it to GHCR (`ghcr.io/michalgerhat/gerhat-web|cms`, tagged with the commit SHA and
  `latest`), copies `infra/` to `/opt/gerhat` on the VPS and runs `deploy.sh`. It waits for the
  container's health check and **rolls back** to the previous image if it fails.
- Publishing, unpublishing or deleting content in Strapi (or editing/deleting media) calls the
  website's `/api/revalidate` over the internal network. The website drops its caches (search is
  rebuilt on the next search) and purges Cloudflare. Changes are live in seconds, without a deploy.
- Nightly at 03:15 UTC `backup.sh` dumps both databases (and local uploads while R2 isn't used)
  to `/opt/gerhat/backups` (14 days) and to a private R2 bucket.

Files on the VPS (`/opt/gerhat`): `.env` (secrets, yours), `certs/` (origin certificate, yours),
`versions.env` (current image tags, written by `deploy.sh`), and the rest copied from this
folder on every deploy.

## One-time setup

### 1. VPS

Ubuntu 24.04+ on x86_64, 4 GB RAM. Log in as root (or a sudo user) **with an SSH key**, then:

```sh
ssh-keygen -t ed25519 -N "" -C "github-actions deploy" -f gerhat_deploy   # on your computer
scp infra/bootstrap.sh gerhat_deploy.pub ~/.ssh/id_ed25519.pub root@VPS:/root/
ssh root@VPS 'bash /root/bootstrap.sh "$(cat /root/gerhat_deploy.pub)" "$(cat /root/id_ed25519.pub)"'
```

(Use your own public key's file name in place of `id_ed25519.pub`.) It installs Docker, creates
the `deploy` user (key login only, no sudo), turns off password logins (root keeps key login for
system maintenance), opens only 22/80/443, enables automatic security updates, fail2ban, a 2 GB
swap file and the nightly backup. Check that `ssh deploy@VPS` works before you close the root
session.

### 2. Cloudflare (gerhat.cz)

1. **DNS** (all _Proxied_, orange cloud): `A gerhat.cz`, `A www`, `A cms`, `A stats` → the VPS IP.
2. **SSL/TLS** → mode **Full (strict)**; Edge Certificates: _Always Use HTTPS_ on, minimum TLS 1.2.
3. **SSL/TLS → Origin Server → Create certificate** (RSA, hosts `gerhat.cz, *.gerhat.cz`, 15 years).
   Save it on the VPS as `/opt/gerhat/certs/origin.pem` and the key as `origin.key`
   (`chmod 640`, owner `deploy`).
4. **Caching → Cache Rules → Create rule** "Cache HTML": _Hostname equals gerhat.cz_ →
   _Eligible for cache_; Edge TTL **"Use cache-control header if present, bypass cache if not"**;
   Browser TTL _Respect origin_. The site sets `Cache-Control` on what may be cached (pages for
   5 minutes, `robots.txt` for a day); everything else (404s, redirects per visitor, data for
   client-side navigation) sends none and is never cached.
5. Leave **off**: Bot Fight Mode (sets a cookie), Email Address Obfuscation and Rocket Loader
   (both rewrite the HTML, which breaks React hydration).
6. **API token** (My Profile → API Tokens → Custom): permission _Zone → Cache Purge → Purge_,
   zone gerhat.cz → `CLOUDFLARE_API_TOKEN`. The zone ID (domain overview page) → `CLOUDFLARE_ZONE_ID`.

Cloudflare's free plan accepts request bodies up to **100 MB**, so the media library accepts
files up to 95 MiB (≈ 99.6 MB; `apps/cms/src/utils/upload-limit.ts`). Compress longer videos
before uploading, or upload them to YouTube/Vimeo and use the video block's URL.

### 3. R2 (media and backups)

Uploaded media lives in R2, not on the VPS: Strapi passes each upload on to the bucket, and
visitors load it from `media.gerhat.cz` through Cloudflare's CDN. The VPS keeps only the
database, so a lost VPS loses no media, and the nightly backup stays small. (Without `R2_BUCKET`
uploads fall back to a Docker volume, which the backup copies in full every night: fine for
testing, not for a growing library.)

1. R2 → create bucket `gerhat-media`; Settings → **Custom Domains** → `media.gerhat.cz`.
   Then **Caching → Cache Rules → Create rule** "Cache media": _Hostname equals media.gerhat.cz_
   → _Eligible for cache_; Edge TTL _Use cache-control header if present, use default if not_;
   Browser TTL **Override origin → 1 year**. Strapi stores new uploads with
   `Cache-Control: public, max-age=31536000, immutable` (`apps/cms/config/plugins.ts`); the rule
   gives files uploaded before that the same year, where Cloudflare would otherwise tell browsers
   to check again after 4 hours. A year is safe because the website adds the file's last change
   to every media URL (`?v=…`): a replaced file, which keeps its name, still gets a new URL.
   Then **Rules → Transform Rules → Modify Response Header → Create rule** "Media CORS":
   _Hostname equals media.gerhat.cz_ → **Set static** `Access-Control-Allow-Origin` = `*`. The
   website fills feature icons with the accent colour through a CSS mask, which browsers load
   from another domain only with that header. Media is public, so any origin is fine. A header
   rule rather than the bucket's CORS policy: R2 adds its CORS headers only to requests with an
   `Origin`, and Cloudflare's cache would hand the copy without them to the next request.
2. Create bucket `gerhat-backups` (no public access). Settings → **Object lifecycle rules** →
   delete objects after e.g. 30 days.
3. R2 → Manage API tokens: one token with _Object Read & Write_ on `gerhat-media`
   (→ `R2_ACCESS_KEY_ID` / `R2_SECRET_ACCESS_KEY`), another on `gerhat-backups` only
   (→ `BACKUP_R2_*`). `R2_ACCOUNT_ID` is shown on the R2 overview page.

### 4. Secrets

On the VPS, **logged in as `deploy`** (deploys and backups run as that user, so it must own the
file): copy [`.env.example`](.env.example) to `/opt/gerhat/.env`, fill in every value
(`openssl rand -hex 32` per secret; hex, because `/`, `+` or `=` would break the database URLs), `chmod 600`. If you created it as root, run
`chown deploy:deploy /opt/gerhat/.env`. Leave `STRAPI_API_TOKEN` empty for now.
**Keep a copy of this file in a password manager**: losing `APP_KEYS`/`ENCRYPTION_KEY` makes
admin sessions and encrypted values unreadable, and the backups don't include it.

On GitHub: Settings → Environments → **production** (already created, with you as the required
reviewer and only protected branches allowed to deploy). Add its environment secrets:

| Secret            | Value                                              |
| ----------------- | -------------------------------------------------- |
| `VPS_HOST`        | the VPS IP or hostname (not the proxied gerhat.cz) |
| `VPS_SSH_KEY`     | the private key `gerhat_deploy` from step 1        |
| `VPS_KNOWN_HOSTS` | output of `ssh-keyscan -t ed25519 VPS_HOST`        |

### 5. First deploy

1. Actions → **Deploy CMS** → _Run workflow_, then **Deploy web** → _Run workflow_. Approve each
   one (see below).
2. Create your admin account from the VPS, before anyone else can open the registration page:

   ```sh
   cd /opt/gerhat && docker compose -f docker-compose.prod.yml --env-file .env --env-file versions.env \
     exec cms node node_modules/@strapi/strapi/bin/strapi.js admin:create-user \
     --firstname=… --lastname=… --email=… --password=…
   ```
3. At `https://cms.gerhat.cz/admin` → Settings → API Tokens → _Create_: type **Read-only**,
   duration _Unlimited_. Put it in `.env` as `STRAPI_API_TOKEN` and restart the website:
   `docker compose … up -d web` (same flags as above).
4. Umami at `https://stats.gerhat.cz`: log in as `admin` / `umami` and **change the password at
   once**. Then Settings → Websites → _Add website_: name `gerhat.cz`, domain `gerhat.cz`. Copy
   its **Website ID** into `.env` as `UMAMI_WEBSITE_ID` and restart the website (as in step 3).
   Pages load the tracker from `gerhat.cz/_s/script.js` and send to `gerhat.cz/_s/api/send`;
   Caddy passes both to Umami. Only `gerhat.cz` counts, so local and test copies send nothing.
   Your own visits count too: open the site once with `localStorage.setItem("umami.disabled", 1)`
   in the browser console to leave that browser out.

GHCR images: the packages are created private. The deploy logs the VPS in with the job's token
for each pull, so nothing else is needed; making them public (package settings) is optional.

## Everyday

- **Deploy**: merge to `main`, then approve. Each deploy waits for you: GitHub emails you, and
  the run in Actions shows _Review deployments_ → tick **production** → _Approve and deploy_.
  A merge that changes both apps (or `infra/`) starts two deploys, web and CMS, each approved
  on its own. Nothing is built or pushed until you approve; a waiting deploy expires after
  30 days. Re-deploy by hand: Actions → Deploy web/CMS → Run workflow (also needs approval).
- **Roll back** to an earlier image: on the VPS, `./deploy.sh web <commit-sha>`. The SHA must be
  one that service's deploy built (a CMS-only commit has no web image): see the tags in the
  GHCR package's versions. Each service keeps its current and previous image on the VPS.
- **Logs**: `docker compose -f docker-compose.prod.yml --env-file .env --env-file versions.env logs -f web`
  (or `cms`, `caddy`, …).
- **Content not updating?** `docker compose … logs cms | grep revalidate` shows failed calls; the
  website's caches also expire on their own within a minute and Cloudflare's within 5 minutes.

## Restore from a backup

```sh
cd /opt/gerhat
C="docker compose -f docker-compose.prod.yml --env-file .env --env-file versions.env"
$C stop cms umami
$C exec -T postgres dropdb -U gerhat gerhat_cms
$C exec -T postgres createdb -U gerhat gerhat_cms
$C exec -T postgres pg_restore -U gerhat -d gerhat_cms --no-owner < backups/<stamp>/gerhat_cms.dump
# Umami: the same with the database `umami`, adding --role=umami to pg_restore
# Local uploads only: $C run --rm --no-deps -T cms tar -C /app/public -xzf - < backups/<stamp>/uploads.tar.gz
$C start cms umami
```

Backups in R2: `gerhat-backups/<stamp>/…` (download with the Cloudflare dashboard or rclone).
