# syntax=docker/dockerfile:1
# Website image. Build from the repo root:
#   docker build -f apps/web/Dockerfile -t gerhat-web .
# Runtime configuration (STRAPI_URL, STRAPI_API_TOKEN, SITE_URL, …) comes from the environment.

FROM node:24-alpine AS base
ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0
RUN corepack enable
WORKDIR /repo

FROM base AS build
# Dependencies first, so the layer is reused while only source files change.
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
RUN --mount=type=cache,id=pnpm-store,target=/root/.local/share/pnpm/store pnpm fetch
COPY . .
RUN --mount=type=cache,id=pnpm-store,target=/root/.local/share/pnpm/store \
	pnpm install --offline --frozen-lockfile --filter "@gerhat/web..."
RUN pnpm --filter @gerhat/web build

# The Nitro output is self-contained: no node_modules or pnpm at runtime.
FROM node:24-alpine
ENV NODE_ENV=production PORT=3000
WORKDIR /app
COPY --from=build --chown=node:node /repo/apps/web/.output ./.output
USER node
EXPOSE 3000
HEALTHCHECK --interval=15s --timeout=5s --start-period=10s --retries=3 \
	CMD ["node", "-e", "fetch('http://127.0.0.1:3000/healthz').then(r => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
CMD ["node", ".output/server/index.mjs"]
