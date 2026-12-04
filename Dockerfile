FROM node:22-bookworm-slim AS builder

RUN apt-get update \
  && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY package.json package-lock.json ./
COPY prisma ./prisma

# Install ALL deps including devDeps — explicitly override NODE_ENV so Coolify's
# build-arg injection cannot skip devDependencies installation
RUN NODE_ENV=development npm install --no-audit --no-fund

COPY . .

# Build with NODE_ENV=production only at build stage — not passed as ARG/ENV earlier
RUN npx prisma generate && NODE_ENV=production npm run build

# ---- runtime image ----
FROM node:22-bookworm-slim

RUN apt-get update \
  && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY --from=builder /app/package.json /app/package-lock.json ./
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/.output ./.output

# Production-only deps + generate Prisma client for the linux/amd64 engine
ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=3000

RUN npm install --omit=dev --no-audit --no-fund && npx prisma generate \
  && chown -R node:node /app

USER node

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:' + (process.env.PORT || 3000) + '/api/health').then((r) => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["sh", "-c", "npx prisma migrate deploy && node .output/server/index.mjs"]
