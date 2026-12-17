# Instructions for AI agents and developers

Read this first, then `README.md`, `docs/ARCHITECTURE.md` and `docs/game-design/mechanics-and-core-loop.md`. Update existing docs instead of creating competing ones.

## Where new files belong

| You are adding | Put it in |
| --- | --- |
| Bouquet rules, flower/vase data, state logic | `src/game/rules`, `src/game/items`, `src/game/states`, `src/game/session` |
| A 3D world, props, stems | `src/game/worlds/<name>/` |
| A reusable mechanism (camera, input, loop, audio, quality, animation) | `src/engine/<area>/` |
| A screen or UI component | `src/ui/screens`, `src/ui/components`, styles in `src/ui/styles` |
| Player-facing text | `src/i18n/locales/*.json` |
| Save data shape | `src/shared/saveSchema.ts` (+ migration + protocol test) |
| Wiring | `src/app/bootstrap.ts` only |
| Docs | `docs/`; decisions in `docs/decisions/NNNN-title.md` |

## Which layers may depend on each other

`shared <- i18n, persistence, engine, assets, networking <- game <- ui <- app` (see the table in ARCHITECTURE.md; `ui` may import `shared`, `i18n`, `game`, `engine`).
Only `engine/renderer`, `engine/camera/cameraRig.ts`, `engine/scene` and `game/worlds` may import Three.js, and always from `three/webgpu`.
`tests/unit/dependencyRules.test.ts` enforces this. Do not edit that test to make a change pass.

## Naming

- Files `camelCase.ts`; classes `PascalCase`; ID strings `kebab-case` (`baby-breath`); translation keys `area.name` (`guidance.add-greenery`).
- IDs used in saves, analytics and rules are stable and never translated. Renaming one is a migration.
- Tests mirror the file under test: `tests/unit/<name>.test.ts`.

## Testing requirements

- New rules and pure logic: unit tests. New screens or UI behavior: jsdom integration tests (focus, states, rapid input). New save fields: protocol tests with fixtures.
- Behavior only visible in a real browser (rendering, layout, focus across the canvas): a Playwright test in `tests/e2e`.
- Do not claim performance, device support or test coverage that was not measured or run.

## Commands that must run after changes

```bash
npm run check
```

That runs typecheck, `i18n:check`, all unit/integration/protocol tests and a production build. For rendering, layout or input changes also run the game (`npm run dev`) and, once browsers are installed, `npm run test:e2e`.

## Files that must not become monolithic

`src/app/bootstrap.ts` (wiring only; split into setup functions if it grows past about 300 lines), `workbenchWorld.ts`, `hud.ts`, `bouquetRules.ts`. The architecture test fails any file over 300 lines. Do not create a single `Game` class or global manager.

## Player-facing text

Plain language, a clear next step, nothing technical (no exceptions, IDs, status codes, paths, raw JSON). Technical detail goes to the console or the `?debug=1` overlay.

## How architectural decisions are documented

Add `docs/decisions/NNNN-short-title.md` (context, decision, consequences) when you change a layer boundary, the stack, the save format, or a rule in this file, and update ARCHITECTURE.md in the same change.
