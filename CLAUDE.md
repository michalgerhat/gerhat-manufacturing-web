# Gerhat Manufacturing – agent notes

Catalog of 3D-printable designs (en/cs). Full plan and progress: `docs/PLAN.md`.

## Layout

- `apps/web`: TanStack Start (React 19, Vite 8, Nitro), Tailwind CSS v4, Radix UI, Storybook 11.
- `apps/cms`: Strapi 5 + Postgres 18. Content model in `src/api/*/content-types/*/schema.json` and `src/components/**.json`.
- `packages/cms-types`: TypeScript types for Strapi REST responses, generated from the CMS schemas (`src/cms.gen.ts`, committed).
- `infra/docker-compose.dev.yml`: local Postgres on port **5433**.
- `infra/`: production stack (`docker-compose.prod.yml`: Caddy, web, cms, Postgres, Umami), VPS scripts and the runbook (`infra/README.md`). Images: `apps/*/Dockerfile`, built from the repo root. Deploys: `.github/workflows/deploy-*.yml` on push to `main`.
- Content changes reach the site through `apps/cms/src/revalidate.ts` → web `POST /api/revalidate` (clears caches, purges Cloudflare). New CMS data the web caches needs nothing extra; a new cache outside `cached()` must be cleared there too.
- pnpm workspaces + Turborepo. Node 24 (`.nvmrc`).

## Commands (repo root)

- `pnpm db:up` / `pnpm db:down` – local Postgres (Docker)
- `pnpm dev` – web on :3000, Strapi on **:1338** (admin at /admin; 1337 is taken by other software on the dev machine)
- `pnpm cms:seed` – placeholder data + read-only API token written to `apps/web/.env` (`-- --force` to reseed)
- `pnpm cms:types` – regenerate `packages/cms-types` after any schema change (CI fails if stale)
- `pnpm --filter @gerhat/cms check:locale-sync` – integration check of relation sync across locales (needs seeded DB)
- `pnpm build` · `pnpm typecheck` · `pnpm lint` / `pnpm lint:fix` (Biome)
- `pnpm test` – Vitest: web `unit` + `storybook` projects (stories run in headless Chromium with axe; a11y violations fail), cms-types generator
- `pnpm test:e2e` – Playwright against the production build (`apps/web/.output`); run `pnpm build` first. Runs headless and parallel, locally and in CI (`pnpm --filter @gerhat/web test:e2e:headed` is there for watching a single failing test)
- `pnpm --filter @gerhat/web storybook` – Storybook on :6006
- `pnpm --filter @gerhat/web i18n` – compile UI messages (`apps/web/messages/{en,cs}.json`) into the git-ignored `src/paraglide`

## CMS rules

- Every content type is localized (en default, cs). `slug` and structural fields are non-localized and shared by all locales.
- Strapi syncs non-localized scalars/components across locales itself, but **not `uid` or relation fields** (it treats them as per-locale whatever the schema says). `apps/cms/src/locale-sync.ts` copies shared slugs and relations (those marked `localized: false`) from English to the other locales' drafts, and `src/admin/app.ts` shows them like Strapi's own shared fields: read-only with a lock outside English.
- Saving the English version creates any missing locale as a copy. A copy still equal to the English text follows it and is published with it, until someone translates it. Existing content is backfilled on startup. `pnpm --filter @gerhat/cms check:locale-sync` covers this. **The web app must read relations (categories, tags, parent, featured categories) from the default-locale (en) published version** and only localized fields from the requested locale. Exception: relations inside localized dynamic-zone blocks (Home's design lanes) are localized with the block and read from the requested locale.
- After changing a schema: restart Strapi, run `pnpm cms:types`, commit the schema, Strapi's `types/generated` and `packages/cms-types/src/cms.gen.ts` together.
- Renaming or deleting a field drops its data on deploy. Call it out in the PR.
- Renaming an enumeration value needs a data migration, or Strapi refuses to save content still holding the old one: a TypeScript file in `apps/cms/database/migrations` (`up(knex)`), run once on the next startup from `dist`.
- The web app reads Strapi with a read-only API token, server-side only. The Public role has no permissions.

## Conventions

- Imports inside `apps/web` use `#/…` for `src/…`.
- Every page lives under `/$locale`. UI strings come from Paraglide with the route's locale passed explicitly: `m.key(inputs, { locale })`. Add new keys to both `messages/en.json` and `messages/cs.json`.
- Strapi access is server-only: `*.server.ts` modules in `apps/web/src/server`, called from route loaders through `createServerFn`. Tests and e2e use the MSW fixtures in `src/mocks` (e2e runs `e2e/strapi-mock.ts`).
- Biome formats (tabs, double quotes, 100 cols). Generated files (`*.gen.ts`) and Strapi-managed JSON are excluded.
- Every UI component gets a story; stories double as a11y tests.
- **Test what visitors do, not only what they see.** Every interactive element (link, button, menu item, form control) gets an e2e test that activates it the way a visitor does: a mouse click, plus the keyboard where it matters. The test then asserts the outcome: the URL and the page that loads, or the state change. Visibility, focus or `aria-expanded` alone prove nothing. Header dropdown links once looked fine and were focusable, but a mouse click never reached them. Navigation goes in `e2e/interactions.spec.ts`.
- Web UI work: use the `modern-web-guidance` skill (`.agents/skills/`; reinstall the local Claude symlink with `npx modern-web-guidance@latest install`). Baseline-only platform features.
- Desktop first, but mobile must never be broken (no overflow, clipping, unreachable controls).
- No generated images or copy: real content comes from the owner via the CMS. Placeholders only in seed data and Storybook fixtures.
- Repo is public: never commit `.env` or secrets; only `.env.example` with placeholders.

## Workflow

- One branch + one PR per increment (`feat/NN-name`), never commit to `main`.
- Before opening a PR: lint, typecheck, tests, build, e2e pass; check the UI on localhost at 1280/1024/768/375 in both locales, and click through every new or changed interactive element (mouse and keyboard, desktop and mobile layout).
- Order per increment: implement → self-review (`/code-review` at medium, fix what it finds) → open the PR **without reviewers** and stop for the owner's review → address the owner's feedback → only after the owner says so, request Copilot (LITE effort) and address its comments until it has none. Each Copilot review costs 13 premium requests: wait for the review to finish, handle **all** of its comments (fix or reply), push them together, then re-request **once**. Never re-request after each push or per comment. **At most 2 Copilot reviews per PR** (the first request plus one re-request): handle the second review's comments, push, and stop without re-requesting; tell the owner what was left open. The owner approves and merges; never merge or approve.
- Tick the increment in `docs/PLAN.md` in its PR.
- **No AI attribution**: no `Co-Authored-By` trailers in commits, no "Generated with …" lines in PRs or comments.
