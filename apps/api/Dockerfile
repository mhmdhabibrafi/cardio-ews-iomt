# Multi-stage Dockerfile for Fastify Backend API
FROM node:22-alpine AS builder
WORKDIR /app
RUN npm install -g pnpm

COPY pnpm-workspace.yaml package.json ./
COPY packages/ ./packages/
COPY services/llm-service/ ./services/llm-service/
COPY apps/api/ ./apps/api/
COPY rules/ ./rules/

RUN pnpm install --frozen-lockfile || pnpm install
RUN pnpm --filter @cardio-ews/shared-types run build
RUN pnpm --filter @cardio-ews/validation run build
RUN pnpm --filter @cardio-ews/rule-engine run build
RUN pnpm --filter @cardio-ews/llm-service run build
RUN pnpm --filter @cardio-ews/api run build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/packages ./packages
COPY --from=builder /app/services/llm-service ./services/llm-service
COPY --from=builder /app/apps/api/dist ./apps/api/dist
COPY --from=builder /app/apps/api/package.json ./apps/api/package.json
COPY --from=builder /app/rules ./rules

EXPOSE 4000
CMD ["node", "apps/api/dist/index.js"]
