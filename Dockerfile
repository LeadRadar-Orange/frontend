# syntax=docker/dockerfile:1

# The Vite build served by `vite preview`, which also proxies /api with the same settings as `npm run dev`
# (vite.config.ts), so the browser sees one origin. Runtime: API_PROXY_TARGET. Build: VITE_MODE, VITE_ORG_NAME.

ARG NODE_VERSION=22

FROM node:${NODE_VERSION}-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --no-audit --no-fund

# `docker compose --profile dev up dev`: Vite with HMR, sources bind-mounted over /app.
FROM deps AS dev
ENV NODE_ENV=development
EXPOSE 5173
CMD ["node_modules/.bin/vite", "--host", "0.0.0.0", "--port", "5173", "--strictPort"]

FROM deps AS runtime
COPY . .
# production, or mock for a self-contained demo (the API is served in the browser by MSW, no backend needed).
ARG VITE_MODE=production
ARG VITE_ORG_NAME=
ENV VITE_ORG_NAME=${VITE_ORG_NAME}
RUN npm run build -- --mode "${VITE_MODE}"
ENV API_PROXY_TARGET=https://api.leadradar.business
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1:8080/ >/dev/null || exit 1
CMD ["node_modules/.bin/vite", "preview", "--host", "0.0.0.0", "--port", "8080", "--strictPort"]
