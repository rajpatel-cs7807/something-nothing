# syntax=docker/dockerfile:1
#
# The frontend: the Vite build served by unprivileged nginx, which also proxies /api
# to the backend so the browser only ever sees one origin (no CORS, SameSite=Strict
# cookies keep working).
#
# Needs the site content from the backend as a second build context, because the
# type check covers tests that validate it:
#   docker build -t something-nothing-frontend \
#       --build-context content=backend/src/main/resources/content frontend
# (docker compose passes it automatically.) Tests aren't run here: run npm run check first.

# --- Build ---------------------------------------------------------------------
FROM node:22-alpine AS build
WORKDIR /src/frontend
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . ./
# Same relative path as in the repo, so the test imports resolve.
COPY --from=content . /src/backend/src/main/resources/content/
RUN npm run build

# --- Runtime -------------------------------------------------------------------
# Runs as the "nginx" user (uid 101) and listens on 8080, not 80.
FROM nginxinc/nginx-unprivileged:1-alpine
COPY nginx/default.conf.template /etc/nginx/templates/default.conf.template
COPY nginx/security-headers.conf /etc/nginx/snippets/security-headers.conf
COPY --from=build /src/frontend/dist /usr/share/nginx/html
# Where the API lives; the default matches the compose service name.
ENV BACKEND_URL=http://backend:8080
EXPOSE 8080
