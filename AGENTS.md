# AGENTS.md

Rules for AI agents. Anything not here: read the code.

## Project

blubb.io, a multiplayer bubble-shooter. English UI. Turborepo, npm workspaces, Node 26.

- `apps/api`: NestJS 12, REST under `/api` (Swagger at `/api`), socket.io, TypeORM + Postgres
  (Neon), Vercel Blob. Long-running Docker container on DigitalOcean.
- `apps/web`: Angular 22 zoneless, NgRx SignalStore, Panda CSS, on Vercel. Dev server proxies
  `/api` and `/socket.io` to :3000; in production the API is `environment.apiUrl`.
- `packages/shared`: types and rules for both apps. Plain TypeScript, no framework imports.

## Commands

Root: `npm run dev` (migrates first), `build`, `typecheck`, `lint`, `lint:fix`, `format`.
Storybook: `npm run storybook -w web`. npm only; never edit `package-lock.json` by hand. API
config: `apps/api/.env` (see `.env.example`); never commit secrets.

## Code

- Explicit return types; no `any` (use `unknown` and narrow); no `oxlint-disable` without a reason.
- Comments only for what code can't say. JSDoc on DTO fields and controller methods (Swagger).
- Everything crossing the network has a shared type in `packages/shared`; change it first.

## Accounts

- Roles `user` and `guest`, no spectators: every screen but `/welcome` and `/reset-password`
  needs a session.
- Users: 15-min access JWT in memory, rotating refresh token in the httpOnly cookie
  `blubbio_refresh`. Guests: 12-h JWT, nothing stored, kept in `sessionStorage`.
- Usernames unique regardless of case, not starting with `Guest-`. Email optional, unverified.
- No mail server: `npm run user:reset-link -w api -- <name or email>` makes a reset link.
- Guards: `JwtAuthGuard` (any session), `UserAuthGuard` (users only), `@CurrentUser()`.

## API

- One module per feature. Request DTOs `*.body.ts` / `*.query.ts` implement the shared type;
  responses `*.response.ts`.
- Schema only via migrations (`npm run migration:generate -w api -- src/database/migrations/<Name>`),
  snake_case names, entities listed in `ENTITIES`. Never point local dev at prod.

## Web

- Standalone, `OnPush`, signals, `inject()`, `@if` / `@for`.
- Panda: styles in the class, bound with `[class]`; static style objects, recipe variants up front.
  Tokens only (semantic for colors), no margins, every `@pandacss/eslint-plugin` rule on.
- Reusable components in `ui/` and `forms/` have stories; no network in stories.

## Git & releases

- Conventional Commits (`feat(web): …`), scopes `api web shared ci deps`. No AI co-author lines.
- Branch `<type>/<name>`, PR into `main`, squash merge. Never push to `main`.
- release-please versions everything; never edit versions or `CHANGELOG.md`. A release deploys
  the API, then the web app (`docs/deployment.md`).

Before finishing: `lint`, `typecheck` and `build` pass.
