# Deployment

| Part      | Where                                       | Why                                     |
| --------- | ------------------------------------------- | --------------------------------------- |
| `web`     | Vercel project `blubbio`, static files      | CDN for the Angular app                 |
| `api`     | DigitalOcean App Platform app `blubbio`, component `blubbio-backend` | A long-running server for websockets    |
| Postgres  | Neon, one `prod` and one `dev` database     | Connected to the Vercel project         |
| Files     | Vercel Blob, one `prod` and one `dev` store | Connected to the Vercel project         |

## Environments

| | Frontend | API | Database | Files | Deployed |
| --- | --- | --- | --- | --- | --- |
| Local | `localhost:4200` | `localhost:3000` | Neon dev | Blob dev | never (`npm run dev`) |
| Prod | `blubb.io` (Vercel) | `api.blubb.io` (DigitalOcean) | Neon prod | Blob prod | on release |

There are no preview deployments: `vercel.json` turns off Vercel's git deployments for every
branch, because a preview would call the production API. Test locally; the release workflow's
deploy hook is the only way the web app is deployed.

## Which database is used where

| Where                      | Database |
| -------------------------- | -------- |
| Production (DigitalOcean)  | `prod`   |
| Your computer              | `dev`    |

Never use the `prod` database on your computer.

## How a release goes live

1. Merge PRs into `main`. Nothing is deployed yet.
2. release-please keeps a release PR open (`chore: release x.y.z`). Merge it when you want to
   release.
3. GitHub creates the tag and the release, then runs **Deploy**: first the API on DigitalOcean
   (the image is built from `apps/api/Dockerfile`; pending migrations run when the container
   starts, and the deploy waits for the health check `/api/health`), then the web app on Vercel.

To deploy again without a new release: GitHub → Actions → **Deploy** → Run workflow.
To go back to an older version: roll back in the DigitalOcean and Vercel dashboards.

## GitHub secrets

| Secret                      | Where                    | Comes from                                        |
| --------------------------- | ------------------------ | ------------------------------------------------- |
| `RELEASE_PLEASE_TOKEN`      | repository               | fine-grained PAT: Contents + Pull requests (write) |
| `VERCEL_DEPLOY_HOOK_URL`    | environment `production` | Vercel → Settings → Git → Deploy Hooks (`main`)   |
| `DIGITALOCEAN_ACCESS_TOKEN` | environment `production` | DigitalOcean → API → Tokens (Apps: read + update) |
| `DIGITALOCEAN_APP_ID`       | environment `production` | `doctl apps list`, or the app's URL               |

## API environment variables (DigitalOcean)

| Variable                | Value                                                 |
| ----------------------- | ----------------------------------------------------- |
| `DATABASE_URL`          | prod Neon pooled URL                                  |
| `DATABASE_URL_UNPOOLED` | prod Neon unpooled URL (migrations)                   |
| `BLOB_READ_WRITE_TOKEN` | prod Blob store token                                 |
| `JWT_ACCESS_SECRET`     | `openssl rand -base64 48`                             |
| `CORS_ORIGINS`          | `https://blubb.io` (comma-separate more origins)      |
| `COOKIE_SECURE`         | `true`                                                |

## Setting up the hosts (once)

1. **DigitalOcean:** the app `blubbio` exists; its spec is mirrored in `.do/app.yaml` (without the
   secrets). Change it in the dashboard (Settings → App Spec) and update the file to match.
2. **Vercel:** in the `blubbio` project leave the root directory at the repository root (the
   build settings come from `vercel.json`) and create a Deploy Hook for `main`. `blubb.io` and
   `www.blubb.io` (redirects to `blubb.io`) are its domains.
3. **DNS** for blubb.io is at DigitalOcean (Networking → Domains): `A @ → 216.198.79.1` and
   `CNAME www → e5a83d17fff67ba5.vercel-dns-017.com` for Vercel, `api` for the App Platform app
   (managed by the app), plus the Microsoft 365 mail records. Leave those alone.
4. Add the GitHub secrets above.

If the API gets another domain than `api.blubb.io`, change `apps/web/src/environments/environment.ts`.

## Password reset links

There's no mail server. When a player writes to support from their account's email, create a link
against the prod database and send it back:

```bash
DATABASE_URL_UNPOOLED='<prod unpooled URL>' npm run user:reset-link -w api -- <username or email>
```

It's valid for 48 hours and works once. Without `DATABASE_URL_UNPOOLED` it uses the dev database
from `apps/api/.env`.
