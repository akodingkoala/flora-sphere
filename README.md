# flora sphere

A cozy, first-person bouquet simulator. Try flowers, fillers, greenery and vases together on a
workbench *before* you buy them, with gentle guidance based on classic arranging rules
(thirds, color themes, odd numbers of focal flowers). There is no failure, no timer and no twist.

Design source of truth: [docs/game-design/mechanics-and-core-loop.md](docs/game-design/mechanics-and-core-loop.md).

## Status

Architecture scaffold plus a small playable bootstrap: a Three.js workbench scene, over 100 detailed flowers and greens to pick from pictures, live guidance, and the finish loop (finish bouquet, "adding flower food" spin, observe).
The flowers are modeled in code (`src/game/worlds/workbench/plants`); the room and vases are still simple placeholders. There is no backend, no analytics and no onboarding yet.

## Quick start

Requires Node.js 22 or newer.

```bash
npm install
npm run dev
```

Open the address Vite prints (http://localhost:5173). Add `?debug=1` for the developer overlay
and `?debug=1&renderer=webgl` to force the WebGL 2 path.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run check` | **Run after every change:** typecheck, i18n check, unit/integration tests, production build |
| `npm test` | Unit, integration and save-format tests (Vitest) |
| `npm run test:e2e` | Browser tests (Playwright). First run `npx playwright install chromium` |
| `npm run typecheck` | TypeScript only |
| `npm run i18n:check` | Translation keys used vs defined |
| `npm run build` / `npm run preview` | Production build / serve it |

## Layout

```
src/
  app/          composition root (wiring only)
  engine/       reusable systems: renderer, camera, scene, input, time/loop, animation, audio, quality, debug
  game/         flowerCatalog, bouquet rules, state machine, session, workbench world
  assets/       manifest + async loader
  ui/           screens, components, styles (game-styled DOM UI)
  i18n/         message formatter, service, locales/
  persistence/  versioned save store
  shared/       save format shared by client and any future backend
  networking/   intentionally empty (single-player)
tests/          unit, integration, protocol (save format), e2e
docs/           architecture and decisions
```

## Documentation

- [Architecture and dependency rules](docs/ARCHITECTURE.md)
- [Game loop and states](docs/GAME_LOOP.md)
- [Movement, animation and collision](docs/MOTION_AND_COLLISION.md)
- [UI, menus and buttons](docs/UI.md)
- [Localization](docs/LOCALIZATION.md)
- [Rendering, quality tiers and performance](docs/RENDERING.md)
- [Asset pipeline](docs/ASSET_PIPELINE.md)
- [Networking and saves](docs/NETWORKING.md)
- [Adding a feature](docs/ADDING_A_FEATURE.md)
- [Instructions for AI agents](docs/AI_INSTRUCTIONS.md)
- [Decision records](docs/decisions/)

## License

AGPL-3.0, see [LICENSE](LICENSE).
