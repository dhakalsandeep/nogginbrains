# Web PWA. Runs Vite in dev mode (with HMR) or a static server in prod.
#
# Default command: vite dev (binds 0.0.0.0:5173, proxies /api → http://server:4000).
# For a production-style preview, override the command to:
#   sh -c "pnpm build && pnpm exec vite preview --host 0.0.0.0 --port 5173"
#
# Build context must be the repo root.

FROM node:22-bookworm-slim AS base
RUN corepack enable && corepack prepare pnpm@11.6.0 --activate
WORKDIR /app

# ---- Dependencies ----
FROM base AS deps
COPY pnpm-workspace.yaml package.json pnpm-lock.yaml ./
COPY web/package.json ./web/
COPY shared/package.json ./shared/
RUN pnpm install --frozen-lockfile \
      --filter @nogginbrains/web... \
      --filter @nogginbrains/shared...

# ---- Build shared (vite needs it via workspace symlink) ----
FROM deps AS shared
COPY tsconfig.base.json ./
COPY shared/ ./shared/
RUN pnpm --filter @nogginbrains/shared build

# ---- Runtime ----
# Vite dev server. In dev, we mount the source via bind for HMR.
FROM base AS runtime
ENV NODE_ENV=development
COPY --from=deps /app /app
COPY --from=shared /app/shared /app/shared
COPY --from=shared /app/shared/dist /app/shared/dist
COPY web/ ./web/
EXPOSE 5173
# Vite needs to listen on all interfaces so docker port-mapping works.
# The host the proxy talks to is the docker service name "server".
ENV VITE_API_URL=http://server:4000
WORKDIR /app/web
CMD ["pnpm", "exec", "vite", "--host", "0.0.0.0", "--port", "5173"]
