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
RUN npx turbo run build --filter=api \
  && npm prune --omit=dev --workspace api --workspace @blubbio/shared --workspace @blubbio/game

FROM node:26-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/package.json ./
COPY --from=build /app/node_modules node_modules
COPY --from=build /app/packages/shared packages/shared
COPY --from=build /app/packages/game packages/game
COPY --from=build /app/apps/api apps/api
WORKDIR /app/apps/api
USER node
EXPOSE 3000
# Pending migrations first, then the API. A failed migration stops the deploy.
CMD ["sh", "-c", "npm run migration:deploy && exec node dist/main.js"]
