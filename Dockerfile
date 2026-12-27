FROM node:22-bookworm-slim

# OpenSSL & CA certs are required for Prisma PostgreSQL TLS connections
RUN apt-get update -y \
  && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*

# Non-root user required by Hugging Face Spaces (uid 1000)
RUN useradd -m -u 1000 user

WORKDIR /app

COPY --chown=user:user package.json ./
COPY --chown=user:user scripts ./scripts
COPY --chown=user:user shared ./shared
COPY --chown=user:user backend ./backend
COPY --chown=user:user frontend ./frontend

RUN mkdir -p /app/backend/uploads && chown -R user:user /app

USER user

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
