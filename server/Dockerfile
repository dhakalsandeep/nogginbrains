# Build context must be the repo root (see docker-compose.yml).
# Stages: deps → build → runtime.

FROM node:22-bookworm-slim AS base
RUN corepack enable && corepack prepare pnpm@11.6.0 --activate
# libssl3 is required by Prisma's bundled engine on Debian-slim.
RUN apt-get update && apt-get install -y --no-install-recommends \
      openssl ca-certificates \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /app
RUN corepack enable && corepack prepare pnpm@11.6.0 --activate
WORKDIR /app

# ---- Dependencies ----
# pnpm-workspace.yaml declares `allowBuilds` for Prisma, bcrypt, and
# esbuild, which pnpm 11 needs to run their postinstall (native bindings).
FROM base AS deps
COPY pnpm-workspace.yaml package.json pnpm-lock.yaml ./
COPY server/package.json ./server/
COPY shared/package.json ./shared/
RUN pnpm install --frozen-lockfile \
      --filter @nogginbrains/server... \
      --filter @nogginbrains/shared...

# ---- Build ----
FROM deps AS build
COPY tsconfig.base.json ./
COPY shared/ ./shared/
COPY server/ ./server/
RUN pnpm --filter @nogginbrains/shared build
RUN pnpm --filter @nogginbrains/server exec prisma generate
RUN pnpm --filter @nogginbrains/server build

# ---- Runtime ----
# Minimal image with only production deps and compiled output.
# pnpm deploy with --legacy uses the flat node_modules layout (instead
# of pnpm's symlink-based virtual store), which the server can run
# without an injected deps dir.
FROM base AS runtime
ENV NODE_ENV=production
COPY --from=build /app /app
RUN pnpm deploy --filter @nogginbrains/server --prod --legacy /app/deploy
WORKDIR /app/deploy
EXPOSE 4000
CMD ["node", "dist/index.js"]
