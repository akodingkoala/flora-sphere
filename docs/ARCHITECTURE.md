# Architecture

## Principles

- **Reusable mechanisms live in `engine`; flora-sphere rules live in `game`.** The engine knows nothing about flowers.
- **Trusted rules are separate from presentation.** Rules (`game/rules`) and state (`game/states`, `game/session`) never import Three.js or the DOM. Meshes and screens only display them.
- **Small modules.** Files over 300 lines fail the architecture test.
- **One composition root.** `src/app/bootstrap.ts` is the only file that knows every layer.

## Layers and who may import whom

| Layer | Purpose | May import |
| --- | --- | --- |
| `shared` | Save-data format (stable IDs only) | nothing |
| `i18n` | Message formatting, locale service, locale files | `shared` |
| `persistence` | Versioned save store | `shared` |
| `engine` | Renderer, camera, scene manager, input, time/loop, animation, audio, quality, debug | `shared` |
| `assets` | Manifest and async loader | `shared` |
| `networking` | (empty; single-player) | `shared` |
| `game` | Catalog, rules, state machine, session, worlds | `shared`, `engine` |
| `ui` | Screens, components, styles | `shared`, `i18n`, `game`, `engine` |
| `app` | Wiring | everything |

Three.js rules (also enforced):

- Only `engine/renderer`, `engine/camera/cameraRig.ts`, `engine/scene` and `game/worlds` import Three.js.
- Always import from `three/webgpu`, never from `three`, so the app has one shared Three.js instance.

Both rule sets are enforced by `tests/unit/dependencyRules.test.ts`. If it fails, move the code. Change the rules only together with this document and an entry in `docs/decisions/`.

## State ownership

| State | Owner | Notes |
| --- | --- | --- |
| Where the player is in the loop (`menu`, `arranging`, ...) | `GameStateMachine` | Illegal moves throw; `fail()` is always allowed |
| The bouquet being arranged | `BouquetSession` | Every change is reversible (Undo takes back adds and removals); emits `changed` with fresh guidance |
| Guidance codes | `game/rules/bouquetRules` | Language-independent codes, never text |
| What is on screen | `ScreenManager` + screens | Reads events; owns no game state |
| 3D objects | `WorkbenchWorld` | Rebuilt from session stems, never the source of truth |
| Settings and saved bouquets | `SaveStore` | Versioned, validated, damaged data is backed up |
| Quality tier | `QualityController` | Player choice always wins over automatic |

## Startup flow

1. Load the save, create `I18n`, apply language and text direction.
2. Show the loading screen (`state: loading`).
3. Choose a provisional quality tier from device capabilities.
4. `await createRenderSurface()` (WebGPU with automatic WebGL 2 fallback). Nothing else starts before it resolves. Failure shows a player-readable error screen (`state: failed`).
5. Build the camera rig, workbench world and scene manager; preload manifest assets.
6. Build the screens, wire events, start the loop through the renderer's animation loop, enter `menu`.

## Core loop to code

| Blueprint step | Code |
| --- | --- |
| Arrange (pick flowers) | `hud` button -> `BouquetSession.add` -> `evaluateGuidance` -> HUD + `WorkbenchWorld.syncStems` |
| Finish bouquet | `state: finishing`, HUD locks, spin tween |
| "Adding flower food" spin | `AnimationService.play` drives `WorkbenchWorld.setSpin` (about 2.2 s, instant with reduced motion) |
| Explore / Observe | `state: observing` screen; "Keep arranging" returns to `arranging`, "Start over" clears the session |

## Testing

- Unit: pure logic (rules, loop, quality, i18n, save format, loaders).
- Integration (jsdom): screen manager focus and modals, HUD flow, locale completeness, pseudolocalization.
- Protocol: save format and store behavior (`tests/protocol`).
- Architecture: dependency rules.
- Browser (`tests/e2e`, Playwright): core loop, settings focus handling, layout. Written, not yet run in CI; see [RENDERING.md](RENDERING.md) for what has and hasn't been verified.

## Known limitations

- Production bundle is about 850 kB (Three.js WebGPU build). Code-splitting the renderer is a future task.
- All art is generated in code. The plants (over 100, listed in `game/items/flowerList.ts`) are detailed models (`worlds/workbench/plants`); the room and vases are placeholders.
- No analytics, onboarding, audio files or backend yet (README steps 7, 9, 5 and 3).
