# syntax=docker/dockerfile:1
# OMMO practice site: one image = code + seed content + a site built from the seed at image build time.
# Runtime state lives in the DATA_DIR volume (/data): database, uploads, releases, the live site that
# admin publishes replace (/data/site), backups and the compression cache. Run exactly ONE replica.
#
#   docker build -t ommo-site .
#   docker build --build-arg BUILD_FLAGS="--production --allow-placeholders" -t ommo-site:preview .
#   docker compose up -d          (see docker-compose.yml and .env.example)
#
# The base image is pinned by digest (reproducible builds). This digest was built and run on 15 Oct 2026
# (final round, Squad B2: build, compose up, /healthz, /readyz, pages, create-admin, backup, publish). To
# take Node security updates, pull node:24-slim, check it, and replace the digest:
#   --build-arg NODE_IMAGE=node:24-slim@sha256:<digest>
ARG NODE_IMAGE=node:24-slim@sha256:a5f4366e834695d5f363b920c104953a535d3a9864d1bdf74566a0ebe01daee5

# ---------------------------------------------------------------- build: render the seed site
FROM ${NODE_IMAGE} AS build
WORKDIR /app
ENV NODE_ENV=production
# Zero runtime dependencies: nothing to install (playwright-core and axe-core are test-only).
COPY package.json package-lock.json .nvmrc ./
COPY server ./server
COPY src ./src
COPY content ./content
COPY scripts ./scripts
# The release gate: --production fails the image build while placeholders or verify flags remain.
ARG BUILD_FLAGS="--production"
RUN OMMO_OUT_DIR=/app/site-image CONTENT_SOURCE=files DATA_DIR=/tmp/build-data OMMO_CACHE_DIR=/tmp/build-cache \
      node src/build.mjs ${BUILD_FLAGS} \
 && rm -rf /tmp/build-data /tmp/build-cache

# ---------------------------------------------------------------- runtime
FROM ${NODE_IMAGE}
LABEL org.opencontainers.image.title="ommo-site" \
      org.opencontainers.image.description="OMMO practice site: static site + Node admin, partner portal and lead API"
ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=4173 \
    DATA_DIR=/data \
    SITE_DIR=../data/site \
    OMMO_CACHE_DIR=/data/cache/compress \
    TRUST_PROXY=1
WORKDIR /app
# Code is owned by root and read-only for the service user; only /data is writable.
COPY --from=build /app /app
RUN mkdir -p /data && chown node:node /data && chmod 0700 /data
USER node
VOLUME ["/data"]
EXPOSE 4173
# Liveness: /healthz answers without touching disk or the database. Readiness (/readyz) checks both.
HEALTHCHECK --interval=30s --timeout=5s --start-period=60s --retries=3 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:'+(process.env.PORT||4173)+'/healthz').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"]
# The entrypoint seeds /data/site from the image on first start and rebuilds it from the published
# content after an image upgrade, then execs the server (graceful stop on SIGTERM).
ENTRYPOINT ["sh", "/app/scripts/docker-entrypoint.sh"]
CMD ["node", "server/server.mjs"]
