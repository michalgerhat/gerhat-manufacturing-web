# Gerhat Manufacturing

Catalog of 3D-printable designs at [gerhat.cz](https://gerhat.cz).

- `apps/web`: website (TanStack Start, TypeScript, Tailwind CSS, Radix UI)
- `apps/cms`: content management (Strapi 5)
- `packages/cms-types`: types for the CMS API, generated from the CMS schemas
- `infra`: Docker Compose and deployment

Plan and progress: [docs/PLAN.md](docs/PLAN.md).

## Local development

Requires Node 24, pnpm 10 and Docker.

```sh
pnpm install
cp apps/cms/.env.example apps/cms/.env   # then replace the "tobemodified" secrets
pnpm db:up                               # Postgres on localhost:5433
pnpm dev                                 # web on :3000, Strapi on :1338
```

On first start, open http://localhost:1338/admin and create the admin account. Then, optionally, load placeholder data and a read-only API token for the web app:

```sh
pnpm cms:seed
```
