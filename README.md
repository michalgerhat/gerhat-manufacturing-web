# Gerhat Manufacturing

Catalog of 3D-printable designs at [gerhat.cz](https://gerhat.cz).

- `apps/web`: website (TanStack Start, TypeScript, Tailwind CSS, Radix UI)
- `apps/cms`: content management (Strapi 5)
- `packages/cms-types`: types for the CMS API, generated from the CMS schemas
- `infra`: Docker Compose and deployment

Plan and progress: [docs/PLAN.md](docs/PLAN.md). Notes for coding agents: [CLAUDE.md](CLAUDE.md).

## First-time setup

Requires Node 24 (see `.nvmrc`), pnpm 10 and Docker.

```sh
pnpm install
cp apps/cms/.env.example apps/cms/.env   # then replace the "tobemodified" secrets
pnpm db:up                               # Postgres on localhost:5433
pnpm dev                                 # web on :3000, Strapi on :1338
```

On first start, open http://localhost:1338/admin and create the admin account. Then load placeholder data and a read-only API token for the web app:

```sh
pnpm cms:seed                # writes STRAPI_URL and STRAPI_API_TOKEN to apps/web/.env
pnpm cms:seed -- --force     # reseed: deletes the catalog data first (local only!)
```

Without `apps/web/.env` the website can't reach the CMS. To set it up by hand, copy `apps/web/.env.example` and create a read-only token in Strapi admin → Settings → API Tokens.

## Development server

```sh
pnpm db:up      # if Postgres isn't running yet
pnpm dev        # website + Strapi, with hot reload
```

| What         | URL                                                 |
| ------------ | --------------------------------------------------- |
| Website      | http://localhost:3000 (redirects to `/en` or `/cs`) |
| Strapi admin | http://localhost:1338/admin                         |

The dev server is for editing, not for measuring: it serves hundreds of unbundled, unminified modules, so Lighthouse scores it around 70. Measure the production build instead (next section).

`pnpm db:down` stops Postgres; the data stays in its Docker volume.

## Production build locally

Use this to check the site as visitors get it, for example with Lighthouse. The website still needs Strapi, so keep the CMS running:

```sh
# terminal 1: Postgres + Strapi only
pnpm db:up
pnpm --filter @gerhat/cms dev

# terminal 2: build and start the website on :3000
pnpm --filter @gerhat/web build
cd apps/web
node --env-file=.env .output/server/index.mjs
```

Then open http://localhost:3000/en. For Lighthouse, use an Incognito window so browser extensions don't skew the result. Add `PORT=3001` before `node` (bash) or set `$env:PORT=3001` (PowerShell) to use another port.

`pnpm build` at the root builds everything (website, Strapi admin, types) the way CI does.

## Storybook

```sh
pnpm --filter @gerhat/web storybook          # http://localhost:6006
pnpm --filter @gerhat/web build-storybook    # static build in apps/web/storybook-static
```

Every UI component has stories with placeholder content. The accessibility panel shows axe results; the same checks run as tests (below). Storybook doesn't need the CMS.

## Checks and tests

Run these before opening a pull request; CI runs the same ones.

```sh
pnpm lint            # Biome: formatting and lint (pnpm lint:fix fixes what it can)
pnpm typecheck
pnpm test            # Vitest: unit tests + every story in headless Chromium with axe
pnpm build
pnpm test:e2e        # Playwright against the production build, desktop + mobile
```

- Playwright needs Chromium once: `pnpm --filter @gerhat/web exec playwright install chromium`.
- `pnpm test:e2e` uses the build from `pnpm build` and a mock CMS (the fixtures in `apps/web/src/mocks`), so it needs neither Postgres nor Strapi. It starts its own servers on ports 3100 and 3101.
- To watch one failing test in a browser: `pnpm --filter @gerhat/web test:e2e:headed e2e/seo.spec.ts -g "sitemap"`.
- Only unit tests (fast): `pnpm --filter @gerhat/web test:unit`.

## Working on the CMS

- Content types live in `apps/cms/src/api/*/content-types/*/schema.json`, shared components in `apps/cms/src/components`.
- After changing a schema: restart Strapi, run `pnpm cms:types` and commit the schema with the regenerated types (CI fails if they are stale). Renaming or deleting a field drops its data on deploy.
- `pnpm --filter @gerhat/cms check:locale-sync` checks that relations are copied between the language versions (needs the seeded database).

## Useful URLs on a running site

| Path             | What                                                                |
| ---------------- | ------------------------------------------------------------------- |
| `/en`, `/cs`     | Home in each language                                               |
| `/en/search?q=…` | Search results                                                      |
| `/sitemap.xml`   | Every indexable page with its language versions (from increment 09) |
| `/robots.txt`    | Crawler rules and the sitemap's address (from increment 09)         |
| `/healthz`       | Health check for Docker and deploys (answers `ok`)                  |

## Production

The site runs on a VPS behind Cloudflare and deploys from `main` through GitHub Actions. Setup, secrets, deploys, rollbacks and restoring backups: [infra/README.md](infra/README.md).

To see content changes appear locally without waiting for the one-minute cache, set the same `REVALIDATE_SECRET` in `apps/web/.env` and `apps/cms/.env`, plus `WEB_REVALIDATE_URL=http://localhost:3000/api/revalidate` in `apps/cms/.env`.

## Troubleshooting

- **Port 1338, 3000 or 5433 is taken**: another app uses it. Strapi deliberately runs on 1338 rather than its default 1337; change `PORT` in `apps/cms/.env` (and `STRAPI_URL` in `apps/web/.env`) if 1338 is taken too.
- **The website shows errors or an empty menu**: check that Strapi is running and that `apps/web/.env` has a valid token (rerun `pnpm cms:seed`).
- **e2e fails with "address already in use"**: a server from an earlier run is still on port 3100 or 3101. Stop it and run the tests again.
- **Typecheck can't find `#/paraglide/…`**: the UI messages compile into a git-ignored folder. `pnpm typecheck` does it for you, or run `pnpm --filter @gerhat/web i18n`.
