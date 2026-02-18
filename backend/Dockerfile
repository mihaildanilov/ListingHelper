FROM node:20-alpine AS builder

ENV NODE_ENV=build
ENV DATABASE_URL=postgresql://dummy:dummy@localhost:5432/dummy

USER node
WORKDIR /home/node

COPY --chown=node:node package*.json ./
RUN npm ci --include=dev

COPY --chown=node:node . .

RUN npx prisma generate && \
    npm run build && \
    npm prune --omit=dev

# ---

FROM node:20-alpine AS production

ARG NODE_ENV=production
ARG PORT
ARG DATABASE_URL
ARG TELEGRAM_BOT_TOKEN
ARG TELEGRAM_ADMIN_CHAT_IDS
ARG RSS_FEED_URL
ARG CORS_ORIGINS
ARG LOG_LEVEL

ENV NODE_ENV=$NODE_ENV \
    PORT=$PORT \
    DATABASE_URL=$DATABASE_URL \
    TELEGRAM_BOT_TOKEN=$TELEGRAM_BOT_TOKEN \
    TELEGRAM_ADMIN_CHAT_IDS=$TELEGRAM_ADMIN_CHAT_IDS \
    RSS_FEED_URL=$RSS_FEED_URL \
    CORS_ORIGINS=$CORS_ORIGINS \
    LOG_LEVEL=$LOG_LEVEL

USER node
WORKDIR /home/node

COPY --from=builder --chown=node:node /home/node/package*.json ./
COPY --from=builder --chown=node:node /home/node/node_modules/ ./node_modules/
COPY --from=builder --chown=node:node /home/node/dist/ ./dist/
COPY --from=builder --chown=node:node /home/node/prisma/ ./prisma/
COPY --from=builder --chown=node:node /home/node/prisma.config.ts ./prisma.config.ts

EXPOSE 3000

CMD ["npm", "run", "start:prod"]
