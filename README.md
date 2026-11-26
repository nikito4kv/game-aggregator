<h1 align="center">Game Aggregator</h1>

<p align="center">A TypeScript monorepo that pulls game catalogs from several external providers, maps their different formats to one model, and serves them to a React frontend. One failing provider never takes the others down.</p>

<p align="center">
  <img alt="CI" src="https://github.com/nikito4kv/game-aggregator/actions/workflows/ci.yml/badge.svg">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white">
  <img alt="Express 5" src="https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white">
  <img alt="React 19" src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black">
  <img alt="Playwright" src="https://img.shields.io/badge/e2e-Playwright-2EAD33?logo=playwright&logoColor=white">
</p>

<p align="center"><img src="docs/screenshots/02-sync-both-aggregators.png" width="860" alt="Game catalog after a sync: five game cards and a status line with the result for each provider"></p>

## What it does

- **Imports games from several providers.** Each provider has its own URL, HTTP method and payload shape. Two are included: one returns a flat snake_case array via `POST`, the other wraps `{ data: [...] }` and is called with `GET`.
- **Maps everything to one `Game` model.** A provider-specific adapter validates every item and converts it, so the rest of the code never sees raw provider data.
- **Keeps good items when a few are bad.** A malformed item is skipped and counted as `rejected`; the valid ones are still saved.
- **Reports a result per provider.** A sync call returns `ok` (with `synced` and `rejected` counts) or `failed` (with a reason) for each provider separately.
- **Serves a small REST API.** Paginated list with category and name filters, a single game, a launch link, and a sync trigger for all providers or just one.
- **Shows it in a React app.** A game catalog with a sync button, a game card with a launch link, and two pages (`/casino`, `/live`) that render the same board with differently branded buttons.

## Why it's interesting

- **Provider isolation.** `GameResolver` turns any error from a provider into a `failed` result instead of throwing, so one dead provider does not break the sync of the others. Concurrent syncs of the same provider share one in-flight request instead of hitting it twice.
- **Adapters at the edge.** An abstract `AdapterGameSyncService` owns the timeout (`AbortSignal.timeout`), error translation and item filtering; a new provider only implements `fetchGames()` and `adapt()`.
- **Types that stop mistakes.** The resolver's registered provider names are tracked in its generic parameter, so `resolver.sync('typo')` does not compile; `GameId` is a branded type, so an arbitrary string cannot be passed where an id is expected.
- **One contract package for both sides.** `packages/game-contracts` holds the zod schemas (request, response, `SyncResult` union) that the API validates against and the frontend consumes; type-level tests pin them down.
- **A repository abstraction with an in-memory implementation.** Upsert by `(aggregator, externalId)` is O(1) and keeps ids stable. A PostgreSQL schema and the swap plan are written down in an [ADR](docs/adr/0001-in-memory-repository.md); the runtime needs no database or Docker.
- **Local stand-ins for the providers.** `npm run dev:aggregators` starts two fake provider servers, so the demo and the e2e tests run with no external network.

## Tech stack

| Layer     | Tools                                                                |
| --------- | -------------------------------------------------------------------- |
| Backend   | Node.js, Express 5, TypeScript, zod                                  |
| Frontend  | React 19, Vite, TanStack Query, Tailwind CSS 4, SCSS modules         |
| Contracts | zod schemas in a shared workspace package                            |
| Tests     | Vitest, supertest, Testing Library, MSW, Playwright                  |
| Tooling   | npm workspaces, ESLint (typescript-eslint), Prettier, GitHub Actions |

## Screenshots

The interface strings are in Russian. All games, providers and URLs on the screenshots come from the bundled stand-ins and are made up.

**Catalog with a seeded game, before any sync**

<img src="docs/screenshots/01-catalog-initial.png" width="860" alt="Catalog with one seeded game and a red sync button">

**Launching a game from its card (the link is a demo URL)**

<img src="docs/screenshots/03-game-launch.png" width="860" alt="Game card showing an open-game link after pressing Play">

**The same board on the second page, with the green button from the context**

<img src="docs/screenshots/04-live-page-green-button.png" width="860" alt="Live page where all buttons are green">

**Partial failure: provider A synced (one bad item rejected), provider B is down**

<img src="docs/screenshots/05-sync-partial-failure.png" width="860" alt="Status line showing provider A result and provider B unreachable, with games from A in the catalog">

## Quick start

Needs Node.js 24 (the version CI uses) and npm.

```bash
git clone https://github.com/nikito4kv/game-aggregator.git
cd game-aggregator
npm ci
```

Run three processes in three terminals:

```bash
npm run dev:aggregators   # fake providers on :4101 and :4102
npm run dev               # API on http://localhost:3001
npm run dev:web           # frontend on http://localhost:5173
```

Open http://localhost:5173 and press the sync button. If you skip the fake providers, the app still starts and every sync returns `failed` per provider, which is a handy way to see the error isolation.

A detailed description of the API and the design (in Russian) is in [docs/README.ru.md](docs/README.ru.md).

## API

```text
GET  /games             list; query: limit (1-100, default 50), offset, category, search
GET  /games/:id         one game
POST /games/:id/launch  launch link
POST /games/sync        sync all providers, or one: { "aggregator": "aggregator-a" }
```

```json
[
  { "status": "ok", "aggregator": "aggregator-a", "synced": 2, "rejected": 1 },
  { "status": "failed", "aggregator": "aggregator-b", "reason": "aggregator-b unreachable" }
]
```

## Project structure

```
apps/
  api/
    src/games/        resolver, sync services, adapters, repository, router
    src/container.ts  composition root: wires repository, providers and URLs
    db/schema.sql     PostgreSQL schema for a future repository implementation
    tests/            unit, adapter, API and integration tests
  web/
    src/entities/     game card, board, API hooks (TanStack Query)
    src/brands/       red and green button sets for the two pages
    src/shared/ui/    components context: useComponents()
packages/game-contracts/  zod schemas and types shared by API and web
e2e/                      Playwright scenarios
scripts/                  fake provider servers for the demo and e2e
docs/                     ADR, Russian README, screenshots
```

## Tests & quality

```bash
npm run typecheck   # contracts build + tsc for every workspace
npm run lint        # ESLint, zero warnings allowed
npm test            # unit and component tests with coverage gates
npm run test:e2e    # builds, then runs Playwright against real processes
npm run verify      # everything above plus format check and build (what CI runs)
```

Currently 50 unit and component tests (API 37, web 10, contracts 3) and 3 Playwright scenarios; the API and the web app each enforce 80% line and branch coverage. The e2e scenarios start the fake providers, the built API and the built frontend as separate processes, and cover: catalog and launch on both pages, syncing both providers and seeing the imported games, and the error state when the API is down.

## Status & roadmap

A working demo of the architecture, not a production service: data lives in memory and is lost on restart, the launch link is a demo URL, there is no authentication or background scheduling, and the provider URLs are set in the composition root.

- A `PostgresGameRepository` implementing the existing `Repository` abstraction, based on `db/schema.sql`.
- Provider URLs and timeouts from environment configuration.
- Scheduled background sync instead of a manual button.
- English strings next to the Russian ones in the UI.

## License

MIT. See [LICENSE](LICENSE).

---

Built by [Nikita Lapa](https://github.com/nikito4kv) · built with an AI-assisted workflow
