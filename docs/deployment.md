# Deployment

| | Frontend | API | Database | Files | Deployed |
| --- | --- | --- | --- | --- | --- |
| Local | `localhost:4200` | `localhost:3000` | Neon dev | Blob dev | never (`npm run dev`) |
| Prod | `blubb.io` (Vercel) | `api.blubb.io` (DigitalOcean) | Neon prod | Blob prod | on release |

No previews: Vercel's git deployments are off (`vercel.json`). Test locally.

## Releasing

Merge PRs into `main`, then merge release-please's release PR. That tags `vX.Y.Z` and runs
**Deploy**: the API on DigitalOcean (migrations run on start), then the web app on Vercel.
Redeploy by hand: Actions → Deploy → Run workflow.

## Desktop app

`apps/desktop` is an Electron window on https://blubb.io. It holds no copy of the game: the login
cookie and passkeys only work on that address, and the page always matches the API. So a web
deploy reaches the desktop app at once, and players need a new download only for a change to
`apps/desktop` or a newer Electron.

A release also runs **Desktop app**: it packages the app for macOS, Windows and Linux, opens each
one, and adds all three to the GitHub release. The names never change, so these links always give
the latest:

- `https://github.com/Zytronik/blubbio/releases/latest/download/blubbio-mac.dmg`
- `https://github.com/Zytronik/blubbio/releases/latest/download/blubbio-windows.exe`
- `https://github.com/Zytronik/blubbio/releases/latest/download/blubbio-linux.AppImage`

They are missing for the few minutes between the release and the end of its builds. To build them
again: Actions → Desktop app → Run workflow, with the release's version (`1.38.0`).

Locally: `npm start -w desktop` opens the dev server's game (`npm run dev`), and
`npm run package -w desktop` builds the installer for your system into `apps/desktop/release`.

The builds aren't signed. macOS blocks the first start until the player allows it (System Settings
→ Privacy & Security → Open Anyway), and Windows warns (More info → Run anyway). Signing needs an
Apple Developer account and a Windows certificate; electron-builder reads both from secrets.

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
