# Dockerfile for Processing Worker
FROM node:22-alpine AS builder
WORKDIR /app
RUN npm install -g pnpm

COPY pnpm-workspace.yaml package.json ./
COPY packages/ ./packages/
COPY services/worker/ ./services/worker/
COPY rules/ ./rules/

RUN pnpm install --frozen-lockfile || pnpm install
RUN pnpm --filter @cardio-ews/shared-types run build
RUN pnpm --filter @cardio-ews/validation run build
RUN pnpm --filter @cardio-ews/rule-engine run build
RUN pnpm --filter @cardio-ews/worker run build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/packages ./packages
COPY --from=builder /app/services/worker/dist ./services/worker/dist
COPY --from=builder /app/services/worker/package.json ./services/worker/package.json
COPY --from=builder /app/rules ./rules

CMD ["node", "services/worker/dist/index.js"]
