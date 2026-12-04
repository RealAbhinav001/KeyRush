FROM node:22-slim AS build
WORKDIR app/
RUN corepack enable
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY client/package.json client/
COPY shared/package.json shared/
RUN pnpm install --frozen-lockfile --filter @keyrush/client...
COPY client client
COPY shared shared
RUN pnpm --filter @keyrush/client build
FROM nginx:1.28-alpine
COPY --from=build /app/client/dist /usr/share/nginx/html
COPY client/nginx.conf /etc/nginx/conf.d/default.conf