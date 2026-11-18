# Dockerfile for Ingestion Service
FROM node:22-alpine AS builder
WORKDIR /app
RUN npm install -g pnpm

COPY pnpm-workspace.yaml package.json ./
COPY packages/ ./packages/
COPY services/ingestion/ ./services/ingestion/

RUN pnpm install --frozen-lockfile || pnpm install
RUN pnpm --filter @cardio-ews/shared-types run build
RUN pnpm --filter @cardio-ews/validation run build
RUN pnpm --filter @cardio-ews/ingestion run build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/packages ./packages
COPY --from=builder /app/services/ingestion/dist ./services/ingestion/dist
COPY --from=builder /app/services/ingestion/package.json ./services/ingestion/package.json

CMD ["node", "services/ingestion/dist/index.js"]
