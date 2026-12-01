# blubb.io

A multiplayer bubble-shooter web game.

| Folder            | What                                    | Local URL                 |
| ----------------- | --------------------------------------- | ------------------------- |
| `apps/web`        | The game (Angular, Panda CSS)           | http://localhost:4200     |
| `apps/api`        | API and websockets (NestJS, Postgres)   | http://localhost:3000/api |
| `packages/shared` | Types and rules used by both            |                           |

The earlier versions are archived on the branches `archive/v1-live` (the version that was live,
former `main`) and `archive/v2-remake` (the unreleased remake, former `develop`).

## Run it locally

1. Copy `apps/api/.env.example` to `apps/api/.env` and fill it in (dev database, a random
   `JWT_ACCESS_SECRET`, the dev Blob token).
2. Run:

```bash
npm install
npm run dev
```

`npm run dev` runs pending database migrations first. Swagger UI: http://localhost:3000/api.

## Commands

| Command             | What it does                       |
| ------------------- | ---------------------------------- |
| `npm run dev`       | Start everything                   |
| `npm run lint`      | Check the code (`lint:fix` to fix) |
| `npm run typecheck` | Check the types                    |
| `npm run build`     | Build everything                   |
| `npm run storybook -w web` | Storybook on http://localhost:6006 |

## More

- Going live, releases and hosting: [docs/deployment.md](docs/deployment.md)
- Code rules (also for AI agents): [AGENTS.md](AGENTS.md)
