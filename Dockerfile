# ─────────────────────────────
# 1. Build Stage
# ─────────────────────────────
FROM node:22-alpine AS builder

ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"

RUN corepack enable

WORKDIR /app

# Install deps (cached)
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile

# Copy full project
COPY . .

# Prisma needs a DATABASE_URL (dummy is fine for build)
ENV DATABASE_URL="postgresql://user:pass@localhost:5432/db"

# Generate Prisma client
RUN pnpm prisma generate

# Stage Prisma client into build/ BEFORE tsc-alias runs.
# tsc-alias skips alias resolution when the target path is absent from build/;
# pre-seeding the directory lets it resolve @root/generated/prisma correctly.
RUN mkdir -p build/src/generated && cp -r src/generated/prisma build/src/generated/prisma

# Build TypeScript (tsc → tsc-alias → copy-templates)
RUN pnpm build


# ─────────────────────────────
# 2. Production Stage
# ─────────────────────────────
FROM node:22-alpine

RUN apk upgrade --no-cache

ENV NODE_ENV=production
ENV PORT=5051

WORKDIR /app

# Enable pnpm
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
RUN corepack enable

# Copy only necessary files
COPY package.json pnpm-lock.yaml ./

# Install only production deps
RUN pnpm install --prod --frozen-lockfile

# Copy built app + prisma
COPY --from=builder /app/build ./build
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/prisma.config.ts ./prisma.config.ts

# Copy entrypoint
COPY docker-entrypoint.sh ./docker-entrypoint.sh
RUN chmod +x docker-entrypoint.sh

EXPOSE 5051

ENTRYPOINT ["./docker-entrypoint.sh"]
