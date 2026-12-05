# Multi-stage Cloud Run Dockerfile for PETH (Place Explainer for Transit & Heritage)
FROM node:20-alpine AS builder
WORKDIR /app

COPY package.json package-lock.json* ./
RUN npm ci || npm install

COPY . .
RUN npm run build

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=8080

COPY --from=builder /app/package.json ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/data ./data
COPY --from=builder /app/prompts ./prompts
COPY --from=builder /app/server ./server
COPY --from=builder /app/src/types ./src/types
COPY --from=builder /app/src/utils/transit.ts ./src/utils/transit.ts
COPY --from=builder /app/server.ts ./server.ts

EXPOSE 8080
CMD ["npx", "tsx", "server.ts"]
