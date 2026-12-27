FROM node:22-bookworm-slim

# OpenSSL & CA certs are required for Prisma PostgreSQL TLS connections
RUN apt-get update -y \
  && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY --chown=node:node package.json ./
COPY --chown=node:node scripts ./scripts
COPY --chown=node:node shared ./shared
COPY --chown=node:node backend ./backend
COPY --chown=node:node frontend ./frontend

RUN mkdir -p /app/backend/uploads && chown -R node:node /app

# node:22-bookworm-slim already includes non-root user `node` (uid 1000)
USER node

# Build shared, backend (with PostgreSQL Prisma client), and frontend
RUN DB_PROVIDER=postgresql \
  DATABASE_URL="postgresql://build:build@localhost:5432/build" \
  node scripts/render-build.mjs

ENV NODE_ENV=production
ENV PORT=7860
ENV HOST=0.0.0.0
ENV SERVE_FRONTEND=true
ENV DB_PROVIDER=postgresql
ENV CLIENT_URL=*

EXPOSE 7860

CMD ["node", "scripts/render-start.mjs"]
