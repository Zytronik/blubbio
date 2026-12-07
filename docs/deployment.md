# Deployment

|       | Frontend            | API                           | Database  | Files     | Deployed              |
| ----- | ------------------- | ----------------------------- | --------- | --------- | --------------------- |
| Local | `localhost:4200`    | `localhost:3000`              | Neon dev  | Blob dev  | never (`npm run dev`) |
| Prod  | `blubb.io` (Vercel) | `api.blubb.io` (DigitalOcean) | Neon prod | Blob prod | on release            |

No previews: Vercel's git deployments are off (`vercel.json`). Test locally.

## Releasing

Merge PRs into `main`, then merge release-please's release PR. That tags `vX.Y.Z` and runs
**Deploy**: the API on DigitalOcean (migrations run on start), then the web app on Vercel.
Redeploy by hand: Actions → Deploy → Run workflow.

## Secrets

GitHub: `RELEASE_PLEASE_TOKEN` (repo); `DIGITALOCEAN_ACCESS_TOKEN`, `DIGITALOCEAN_APP_ID`,
`VERCEL_DEPLOY_HOOK_URL` (environment `production`).

DigitalOcean app `blubbio` (spec mirrored in `.do/app.yaml`): `DATABASE_URL`,
`DATABASE_URL_UNPOOLED`, `BLOB_READ_WRITE_TOKEN`, `JWT_ACCESS_SECRET`, `CORS_ORIGINS`,
`COOKIE_SECURE`.

DNS for blubb.io is at DigitalOcean: `@` and `www` point to Vercel, `api` to the app. Leave the
Microsoft 365 mail records alone.

## Password reset links

No mail server. When a player writes to support from their account's email:

```bash
DATABASE_URL_UNPOOLED='<prod unpooled URL>' npm run user:reset-link -w api -- <name or email>
```

The link works once, for 48 hours.
