FROM node:20-trixie-slim AS server-dependencies

WORKDIR /build/server

COPY server/package.json ./
RUN npm install --omit=dev --no-audit --no-fund --fetch-retries=2 --fetch-timeout=60000


FROM node:20-trixie-slim AS runtime

ENV NODE_ENV=production \
    PORT=5000 \
    DATABASE_PATH=/app/database/tracker.db

WORKDIR /app/server

COPY server/ ./
COPY --from=server-dependencies /build/server/node_modules ./node_modules
COPY client/dist /app/client/dist

EXPOSE 5000

CMD ["node", "server.js"]
