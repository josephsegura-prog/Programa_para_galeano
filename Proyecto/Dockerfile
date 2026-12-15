FROM node:22-alpine AS build

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

FROM nginx:1.30-alpine3.24 AS production

RUN apk upgrade --no-cache busybox

ENV PORT=10000
ENV NGINX_ENVSUBST_FILTER=^(PORT)$

COPY nginx/default.conf.template /etc/nginx/templates/default.conf.template
COPY --chmod=755 nginx/40-supabase-config.sh /docker-entrypoint.d/40-supabase-config.sh
RUN sed -i 's/\r$//' /docker-entrypoint.d/40-supabase-config.sh
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 10000
