FROM node:22-slim
WORKDIR /app
RUN corepack enable
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY server/package.json server/
COPY shared/package.json shared/
RUN pnpm install --frozen-lockfile --prod --filter @keyrush/server...
COPY server server
COPY shared shared
ENV NODE_ENV=production
WORKDIR /app/server
USER node
CMD ["node", "src/server.js"]