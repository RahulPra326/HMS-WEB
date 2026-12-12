# Production image for the Angular frontend. Build context is this folder:
#   docker build -t hms/frontend Frontend/hospital-management-ui
FROM node:22-alpine AS build
WORKDIR /src
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npx ng build --configuration production

# Unprivileged nginx: runs as uid 101 and listens on 8080.
FROM nginxinc/nginx-unprivileged:stable-alpine AS final
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY docker/40-write-config.sh /docker-entrypoint.d/40-write-config.sh
COPY --from=build --chown=101:101 /src/dist/hospital-management-ui/browser/ /usr/share/nginx/html/
USER root
RUN chmod 0755 /docker-entrypoint.d/40-write-config.sh \
 && chown 101:101 /usr/share/nginx/html/config.json
USER 101
EXPOSE 8080
