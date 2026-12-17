# 0001: Initial stack and boundaries

Date: 2026-12-15. Status: accepted.

## Context

flora sphere is a single-player, first-person, cozy bouquet simulator played in the browser on desktop and phones. It has no avatar, enemies, combat or multiplayer. See `docs/game-design/mechanics-and-core-loop.md`.

## Decisions

- **Client:** Three.js (pinned exactly) with TypeScript and Vite. Renderer: `WebGPURenderer` from `three/webgpu`, which falls back to WebGL 2 itself.
- **Package manager:** npm (what is installed on the development machine; lockfile committed).
- **Tests:** Vitest (unit, integration in jsdom, save-format protocol) and Playwright (browser).
- **Physics:** none for now. Placement is deterministic; picking will use ray tests against simple proxies. Revisit if stems must settle or collide.
- **Backend:** none for now. Settings and (later) saved bouquets use local storage with a versioned, validated format in `src/shared`. If cloud saves or sharing are added, use a small Node service with server-side validation.
- **Multiplayer:** no. `src/networking` stays empty.
- **UI:** DOM overlay styled as part of the game world (not canvas UI), with a screen manager for focus and modals.
- **Localization:** in-house ICU-style formatter (placeholders and plurals) to avoid a dependency while only English ships; revisit a full ICU library when a language needs more.
- **Layering and size limits** are enforced by a test.

## Consequences

- Simple, deterministic, testable core with a small dependency set.
- The WebGPU build of Three.js makes the bundle about 850 kB; code splitting is future work.
- Adding physics, a backend or more languages means new modules behind the existing boundaries, not rewrites.
