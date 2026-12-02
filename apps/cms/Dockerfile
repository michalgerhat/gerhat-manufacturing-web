# syntax=docker/dockerfile:1
# Strapi image. Build from the repo root:
#   docker build -f apps/cms/Dockerfile -t gerhat-cms .
# Secrets and database settings come from the environment at runtime (see infra/.env.example).
# Debian slim rather than Alpine: sharp and pg ship prebuilt glibc binaries.

FROM node:24-slim AS base
ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0
RUN corepack enable
WORKDIR /repo

FROM base AS build
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
RUN --mount=type=cache,id=pnpm-store,target=/root/.local/share/pnpm/store pnpm fetch
COPY . .
RUN --mount=type=cache,id=pnpm-store,target=/root/.local/share/pnpm/store \
	pnpm install --offline --frozen-lockfile --filter @gerhat/cms
# Placeholders so the config loads during the admin build; the real secrets are runtime-only.
RUN APP_KEYS=build-1,build-2 ADMIN_JWT_SECRET=build API_TOKEN_SALT=build \
	TRANSFER_TOKEN_SALT=build ENCRYPTION_KEY=build JWT_SECRET=build \
	STRAPI_TELEMETRY_DISABLED=true NODE_ENV=production \
	pnpm --filter @gerhat/cms build
# Production dependencies only, as a flat node_modules, plus the compiled app and admin.
RUN --mount=type=cache,id=pnpm-store,target=/root/.local/share/pnpm/store \
	pnpm --filter @gerhat/cms deploy --prod --legacy /out \
	&& cp -r apps/cms/dist /out/dist \
	&& mkdir -p /out/public/uploads

FROM node:24-slim
ENV NODE_ENV=production HOST=0.0.0.0 PORT=1337 STRAPI_TELEMETRY_DISABLED=true
WORKDIR /app
COPY --from=build --chown=node:node /out ./
USER node
EXPOSE 1337
# Local uploads (when R2 isn't configured) live on a volume mounted here.
VOLUME ["/app/public/uploads"]
HEALTHCHECK --interval=15s --timeout=5s --start-period=60s --retries=5 \
	CMD ["node", "-e", "fetch('http://127.0.0.1:1337/_health').then(r => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
CMD ["node", "node_modules/@strapi/strapi/bin/strapi.js", "start"]
