# The API image for DigitalOcean App Platform. Build context: the repository root.
#   docker build -f apps/api/Dockerfile .

FROM node:26-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/
COPY packages/shared/package.json packages/shared/
COPY packages/game/package.json packages/game/
# npm checks every workspace in the lockfile, so the other apps' package.json files come along.
COPY apps/web/package.json apps/web/
COPY apps/desktop/package.json apps/desktop/
# Only the workspaces the API needs; the web app's dependencies stay out of the image.
RUN npm ci --workspace api --workspace @blubbio/shared --workspace @blubbio/game \
  --include-workspace-root
COPY turbo.json ./
COPY packages/shared packages/shared
COPY packages/game packages/game
COPY apps/api apps/api
RUN npx turbo run build --filter=api
# One program with everything in it, compiled to machine code. It only holds the files the build
# finds, so what's read at run time is an --asset: the API docs' page.
COPY --from=oven/bun:1.5.0-alpine /usr/local/bin/bun /usr/local/bin/bun
RUN cd apps/api \
  && bun compile dist/start.js --asset ../../node_modules/swagger-ui-dist --outfile /out/api

FROM alpine:3.23
RUN apk add --no-cache libstdc++
COPY --from=build /out/api /usr/local/bin/api
USER nobody
EXPOSE 3000
# Runs pending migrations first, then the API. A failed migration stops the deploy.
CMD ["api"]
