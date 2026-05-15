# syntax=docker/dockerfile:1.7

# ─── deps ─────────────────────────────────────────────────────────────
FROM node:20.11.0-alpine AS deps
RUN apk add --no-cache libc6-compat openssl
WORKDIR /repo

RUN corepack enable && corepack prepare pnpm@9.12.0 --activate

COPY package.json pnpm-lock.yaml* pnpm-workspace.yaml turbo.json tsconfig.base.json ./
COPY apps/api/package.json ./apps/api/
COPY packages/shared/package.json ./packages/shared/
COPY packages/trust-engine/package.json ./packages/trust-engine/

RUN --mount=type=cache,id=pnpm-store,target=/root/.local/share/pnpm/store \
    pnpm install --frozen-lockfile=false

# ─── builder ──────────────────────────────────────────────────────────
FROM node:20.11.0-alpine AS builder
RUN apk add --no-cache libc6-compat openssl
WORKDIR /repo
RUN corepack enable && corepack prepare pnpm@9.12.0 --activate

COPY --from=deps /repo/node_modules ./node_modules
COPY --from=deps /repo/apps/api/node_modules ./apps/api/node_modules
COPY --from=deps /repo/packages/shared/node_modules ./packages/shared/node_modules
COPY --from=deps /repo/packages/trust-engine/node_modules ./packages/trust-engine/node_modules

COPY . .

RUN pnpm --filter @bonded-care/shared build || true \
 && pnpm --filter @bonded-care/trust-engine build || true \
 && pnpm --filter @bonded-care/api prisma:generate \
 && pnpm --filter @bonded-care/api build

# ─── runner ───────────────────────────────────────────────────────────
FROM node:20.11.0-alpine AS runner
RUN apk add --no-cache libc6-compat openssl tini wget \
 && addgroup -g 1001 -S nodejs \
 && adduser  -u 1001 -S nestjs -G nodejs
WORKDIR /app

ENV NODE_ENV=production \
    NPM_CONFIG_LOGLEVEL=warn

COPY --from=builder --chown=nestjs:nodejs /repo/apps/api/dist ./dist
COPY --from=builder --chown=nestjs:nodejs /repo/apps/api/package.json ./package.json
COPY --from=builder --chown=nestjs:nodejs /repo/apps/api/prisma ./prisma
COPY --from=builder --chown=nestjs:nodejs /repo/node_modules ./node_modules
COPY --from=builder --chown=nestjs:nodejs /repo/apps/api/node_modules ./apps/api/node_modules
COPY --from=builder --chown=nestjs:nodejs /repo/packages ./packages

USER nestjs
EXPOSE 4000

HEALTHCHECK --interval=15s --timeout=5s --start-period=20s --retries=5 \
  CMD wget -qO- http://localhost:4000/health || exit 1

ENTRYPOINT ["/sbin/tini", "--"]
CMD ["node", "dist/main.js"]
