# Dockerfile for Local LLM Service
FROM node:22-alpine AS builder
WORKDIR /app
RUN npm install -g pnpm

COPY pnpm-workspace.yaml package.json ./
COPY packages/ ./packages/
COPY services/llm-service/ ./services/llm-service/

RUN pnpm install --frozen-lockfile || pnpm install
RUN pnpm --filter @cardio-ews/shared-types run build
RUN pnpm --filter @cardio-ews/validation run build
RUN pnpm --filter @cardio-ews/llm-service run build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/packages ./packages
COPY --from=builder /app/services/llm-service/dist ./services/llm-service/dist
COPY --from=builder /app/services/llm-service/package.json ./services/llm-service/package.json

CMD ["node", "services/llm-service/dist/index.js"]
