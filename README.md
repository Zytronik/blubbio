# blubb.io

Multiplayer bubble-shooter. `apps/web` (Angular, Vercel), `apps/api` (NestJS, DigitalOcean),
`packages/shared`.

## Run locally

1. Create `apps/api/.env` from `.env.example` with the **dev** database.
2. `npm install && npm run dev`: game on http://localhost:4200, API docs on http://localhost:3000/api.

`npm run lint`, `typecheck`, `test`, `build`; Storybook with `npm run storybook -w web`.

Old versions: branches `archive/v1-live` and `archive/v2-remake`. Game design and history:
[docs/game-design.md](docs/game-design.md). Hosting and releases:
[docs/deployment.md](docs/deployment.md). Code rules: [AGENTS.md](AGENTS.md).
