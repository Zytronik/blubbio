# AGENTS.md

Rules for AI agents in this repo. Details not listed here: read the code.

## Project

blubb.io: a multiplayer bubble-shooter web game. English UI. Turborepo, npm workspaces, Node 26 (LTS).

- `apps/api`: NestJS 11, REST under `/api` (Swagger UI `/api`, JSON `/api-json`), websockets with
  socket.io, TypeORM + Postgres (Neon), uploads to Vercel Blob. Runs as a long-lived server on
  DigitalOcean App Platform (Docker), not serverless.
- `apps/web`: Angular 21 zoneless, NgRx SignalStore, Panda CSS. Hosted on Vercel. Dev server
  :4200 proxies `/api` and `/socket.io` to :3000; in production the API is on its own origin
  (`src/environments/environment.ts`).
- `packages/shared` (`@blubbio/shared`): types, DTO shapes, constants and every rule both apps
  need; tsup to CJS + ESM. Plain TypeScript only: no decorators, no `@nestjs/*`, `@angular/*`,
  `class-validator`, `class-transformer` imports.

## Commands

From the root: `npm run dev` (runs pending migrations first), `build`, `typecheck`, `lint`,
`lint:fix`, `format`; one workspace: `npx turbo run <task> --filter=api|web|@blubbio/shared`.
Storybook: `npm run storybook -w web`. npm only; never hand-edit `package-lock.json`. API config is `apps/api/.env` (`.env.example`);
never commit `.env` files or secrets.

## Code rules (Oxlint in CI, `--deny-warnings`)

- Every function and method declares its return type (callbacks to typed parameters exempt).
- No `any`, also implicit (`JSON.parse`, caught errors): use `unknown` and narrow.
- No `oxlint-disable` without a written reason.
- Comments only for what code can't say (why, constraints, units); no restating names. JSDoc on
  `*.body.ts` / `*.query.ts` / `*.response.ts` fields and controller methods stays (Swagger).
- Prettier: single quotes, 100 columns.

## API ↔ client contract

- Every object crossing the network, REST or websocket, has a shared type exported from
  `packages/shared/src/index.ts`. No inline types in controllers, gateways or client calls; never
  redefine a shared type in an app. Change the shared type first, then both apps.

## Accounts and sessions

- Two roles: `user` (registered) and `guest`. No spectators: every screen but `/welcome` and
  `/reset-password` needs a session (`sessionGuard`).
- Users: access JWT (15 min) in memory (`AuthStore`), refresh token `<id>.<secret>` sha256-hashed
  in `refresh_tokens`, httpOnly cookie `blubbio_refresh` on `/api/auth`, rotated on each refresh.
- Guests: `POST /api/auth/guest` gives `Guest-<name>` and a 12-hour JWT (`sub` `guest:<uuid>`),
  nothing stored; the web app keeps it in `sessionStorage` for the tab. They can't refresh.
- Usernames are unique regardless of case (`username_key`), can't start with `Guest-`. Email is
  optional and unverified: only for support and password resets.
- There's no mail server: `npm run user:reset-link -w api -- <username or email>` prints a reset
  link (48 h, one use), which support sends to the player. Resetting logs out every device.
- Guards: `JwtAuthGuard` (users and guests), `UserAuthGuard` (users only); `@CurrentUser()`.

## Database

- Schema changes only via migrations (`synchronize` off): change the entity, run
  `npm run migration:generate -w api -- src/database/migrations/<Name>`, review, commit together.
  Migrations never run from the app: `npm run dev` locally, the container's start command on
  DigitalOcean.
- Entities listed explicitly in `ENTITIES`. Explicit snake_case names for columns, indexes and
  constraints.
- Two databases: dev (local + previews) and prod. Never point local development at prod.

## API (`apps/api`)

- One module per feature folder; helpers in `common/`. Errors are Nest HTTP exceptions.
- Request DTOs `*.body.ts` / `*.query.ts` (class-validator, `implements` the shared type);
  responses `*.response.ts`. The Swagger CLI plugin (`nest-cli.json`) documents them from their
  types and JSDoc; `@ApiProperty()` only where it can't infer (enums, unions).
- Allowed web origins come from `CORS_ORIGINS`, for REST and websockets alike.

## Web (`apps/web`)

- Standalone, `OnPush`, signals (`input`, `model`, `computed`, `linkedSignal`, `resource`,
  `effect`), `inject()`, `@if` / `@for`, no zone.js.
- API calls use `environment.apiUrl` as their origin.

## Styling (Panda CSS)

- `styled-system/` is generated (git-ignored). Templates can't call `css()`: create styles in the
  class and bind `[class]`. Style objects are static literals; for runtime variants call the
  recipe per variant up front.
- Theme in `apps/web/theme/`: `tokens.ts` (raw), `semantic-tokens.ts` (what components use),
  text/layer styles, `global-css.ts`, `recipes/`. Each menu and game mode has its color
  (`mode.*`).
- Lint: every rule of `@pandacss/eslint-plugin` 2.x is on (`apps/web/.oxlintrc.json`). Shorthand
  properties; logical properties only; no margins (space with `gap` and padding); no
  `!important`; a `textStyle` instead of several font properties; tokens for every value, colors
  only through semantic tokens. Style each element with its own class, no descendant selectors:
  for a parent's state put `group` on the parent and use `_groupHover` and friends.

## Storybook

Storybook 10 (`apps/web/.storybook/`). Every reusable component in `ui/` and `forms/` has a
`*.stories.ts` with one story per meaningful state; screens and components that only make sense
with the API or only compose others have none. `src/stories/` holds the foundations (colors,
recipes). Sample data and pictures come from `src/stories/`, never from the network.

## Git

- Conventional Commits: `<type>(<scope>): <summary>`; types `feat fix refactor perf test docs
  style build ci chore`; scopes `api web shared ci deps` (none for cross-repo); imperative,
  lowercase, no period, < 72 chars. Body: what, why, how. No AI co-author lines.
- Branches `<type>/<kebab-description>`. Never push to `main`; PRs are squash-merged.

## Releases & deployment

- release-please: one repo version (root `package.json`, `APP_VERSION`); `fix` → patch, `feat` →
  minor, `!` → major. Never edit versions, `CHANGELOG.md` or the manifest by hand.
- A merged release PR tags `vX.Y.Z` and deploys: the API to DigitalOcean (Docker,
  `apps/api/Dockerfile`, `.do/app.yaml`), then the web app to Vercel. Details:
  `docs/deployment.md`.

## Before you finish

`npm run lint` (zero warnings), `npm run typecheck` and `npm run build` pass; work on a branch
and open a PR.
