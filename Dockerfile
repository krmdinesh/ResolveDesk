FROM node:22-bookworm-slim AS frontend-build

WORKDIR /frontend

COPY frontend/package*.json ./

RUN npm ci

COPY frontend/ ./

RUN npm run build

FROM node:22-bookworm-slim

WORKDIR /app

COPY backend/package*.json ./

RUN npm ci --omit=dev

COPY --chown=node:node backend/ ./

COPY --from=frontend-build --chown=node:node /frontend/dist ./public

ENV NODE_ENV=production
ENV SERVE_FRONTEND=true
ENV PORT=10000

USER node

EXPOSE 10000

CMD ["node", "server.js"]