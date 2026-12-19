# xpenses app image: builds the web PWA, then runs the Express API that serves it
# same-origin (see docs/TECH.md). Database runs in its own container (docker-compose.yml).

# --- web build: vite emits to ../server/public ---
FROM node:20-slim AS web
WORKDIR /src/web
COPY web/package.json web/package-lock.json ./
RUN npm ci
COPY web/ ./
RUN npm run build

# --- runtime ---
FROM node:20-slim
ENV NODE_ENV=production
WORKDIR /app
COPY server/package.json server/package-lock.json ./
RUN npm ci --omit=dev
COPY server/ ./
COPY --from=web /src/server/public ./public
USER node
EXPOSE 3001
# app.js has no .listen() (Passenger-style); dev-server.js is the plain listener.
CMD ["node", "dev-server.js"]
