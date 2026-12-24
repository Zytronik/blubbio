# Deployment

|       | Frontend            | API                           | Database  | Files     | Deployed              |
| ----- | ------------------- | ----------------------------- | --------- | --------- | --------------------- |
| Local | `localhost:4200`    | `localhost:3000`              | Neon dev  | Blob dev  | never (`npm run dev`) |
| Prod  | `blubb.io` (Vercel) | `api.blubb.io` (DigitalOcean) | Neon prod | Blob prod | on release            |

No previews: Vercel's git deployments are off (`vercel.json`). Test locally.

## Releasing

Merge PRs into `main`, then merge release-please's release PR. That tags `vX.Y.Z` and runs
**Deploy**: the API on DigitalOcean (migrations run on start), then the web app on Vercel. It's green
once both are live: Vercel's result is read from the status it sets on the commit.
Redeploy by hand: Actions → Deploy → Run workflow.

Browsers keep the web app's `.js` and `.css` files for a year, because their names carry a hash of
their content (`vercel.json`). One that doesn't exist answers 404 with `no-store`, so no browser
keeps `index.html` or the 404 in its place.

## Desktop app

`apps/desktop` is an Electron window on https://blubb.io. It holds no copy of the game: the login
cookie only works on that address, and the page always matches the API. So a web deploy reaches the
desktop app at once, and players need a new download only for a change to `apps/desktop` or a newer
Electron.

Every release runs **Desktop app**: it packages the app for macOS, Windows and Linux, opens each one,
and puts the files in the GitHub release `desktop`, so their links never change
(`releases/download/desktop/blubbio-mac.dmg`, `blubbio-windows.exe`, `blubbio-linux.AppImage`). A
system whose build fails keeps its last file, and the others don't wait for it. To build again:
Actions → Desktop app → Run workflow, with the newest release's tag (`v1.38.0`).

Locally: `npm start -w desktop` opens the dev server's game (`npm run dev`), and
`npm run package -w desktop` builds the installer for your system into `apps/desktop/release`.

The app opens in full screen. On Windows and Linux F11 switches to a window and back, also during a
game unless the player uses that key to play. There the window has a title bar with its buttons but
no menu, and so do windows opened from the game. When a window leaves full screen, Electron shows the
menu again if it was visible before. So the app hides the menu before the first full screen, which
the `fullscreen` option of a new window is too early for, and shows the window only then. The game's
menu is hidden, not removed: F11 is one of its shortcuts.

When the game opens a window that is already open, such as the devtools, Electron only loads it again
and leaves it where it is, maybe behind the full-screen game. So the app brings it to the front.

The app flashes its Dock or taskbar icon when a high priority notification changes the title.
macOS refuses system notifications from an app without an Apple developer signature, so there the
icon is all a player gets.

The builds aren't signed, so macOS and Windows warn at the first start, and macOS refuses the app
passkeys. So the macOS app signs in through the browser: it opens `/app-passkey` there with its
challenge, and gets the passkey's answer back as a `blubbio://passkey#…` link. The challenge's token
never leaves the app that asked, so nobody else can use that answer. Signing needs an Apple
Developer account and a Windows certificate; electron-builder reads both from secrets.

Electron can't offer passkeys inside the username field: it opens the system's passkey window at once.
So the desktop app leaves that out, and only the button asks for a passkey. On Linux there is no such
window: without a security key plugged in, nothing shows and the request stays open. So the Linux app
offers no passkeys at all. Whether a security key would work there is untested.

Installed apps run the newest web app, so these names never change: the `/app-passkey` page, the
`blubbio://` links, the `blubbio:link` event that hands one to the page, and `PasskeysInBrowser` in
the user agent, without which (1.38.0) the page hides the passkey button. macOS only sends the links
to a packaged app that was opened once, so signing in with a passkey can't finish in `npm start`.

### Discord status

The desktop app shows on Discord what a player plays. Whether it does is saved on the computer, not
in the account: only the desktop app has the choice, and other open tabs save the whole account
settings. The page writes the whole activity (`packages/shared/src/discord.ts`, sent by
`DiscordStatus`) and hands it to `window.blubbioDiscord`, a name that never changes either. The app
only passes it to the Discord app on the same computer, so new texts need no new download. Browsers
can't reach Discord, so there `DiscordStatus` never starts.

The application "blubb.io" in the Discord Developer Portal gives the name and the icon. Its
Application ID is public and lives in `discord-status.ts`; an open app keeps the ID it started with.
Private rooms show no name and no link. Discord hides a player's own buttons from them, so testing
"Join room" takes a second Discord account.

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
