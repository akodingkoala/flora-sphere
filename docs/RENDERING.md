# Rendering, quality tiers and performance

## Renderer

- Three.js is **pinned to an exact version** (`package.json`: `three`, currently 0.187.0). Upgrade deliberately and re-run the checks below.
- The game uses `WebGPURenderer` from `three/webgpu`. It selects a WebGPU backend when available and falls back to its WebGL 2 backend on its own. There is no hand-written WebGPU detection and no second renderer.
- All renderer access goes through one interface, `RenderSurface` (`engine/renderer/renderSurface.ts`). Scenes and game code never branch on the backend. The active backend is shown in the developer overlay and mirrored on `document.body.dataset.backend`.
- Start-up is asynchronous: `await renderer.init()` completes before the loop, resize, input, UI or asset upload start.
- Developer switch: `?debug=1&renderer=webgl` forces the WebGL 2 path (`forceWebGL`) so it can be tested on a machine that has WebGPU. There is no product reason to force it today.
- Antialiasing is fixed when the renderer starts. Render scale, pixel ratio and shadows change live with the quality tier.

## Failure handling

| Situation | Player sees |
| --- | --- |
| Renderer cannot start | "Your device can't show the workbench" with Try again; saved bouquets are safe |
| Device/context lost | "The picture paused" with Try again (reloads the page; in-place recovery is not implemented) |
| Asset load failure | Generic error screen with Try again |
| Anything unexpected before the app is ready | Last-resort error text from the locale file |

## Capability matrix (verified vs not)

Verified = exercised in the built-in browser during development on one machine (WebGPU backend and forced WebGL 2). Not a device matrix.

| Feature | Status |
| --- | --- |
| Standard materials, lights | Works on WebGPU and WebGL 2 |
| Shadows (basic) | Works on both; soft tier not compared |
| Render targets, post-processing, video textures, skinning, particles, picking, WebXR, custom shaders | Not used yet; test when first added |
| Device/context loss | Handler wired; never triggered in testing |
| Screenshots | Manual only |
| Real mobile hardware, Safari, Firefox | Not tested (emulated phone viewport only) |

Custom shader work must use Three.js Shading Language / node materials so it runs on both backends. Do not add `ShaderMaterial`, `RawShaderMaterial` or `onBeforeCompile` without proving an equivalent path and visual parity.

## Quality profiles

Defined as data in `engine/quality/profiles.ts` (Low, Balanced, High, Ultra): render scale, pixel-ratio cap, antialiasing, shadow mode and size, target FPS, draw-call and triangle budgets, particle density.

**The draw-call and triangle numbers are planning hypotheses, not measurements.** Replace them with measured per-device budgets when real art exists. Initial planning guidance: under 500 draw calls is a strong target, 500-1,000 needs observation, over 2,000 needs evidence on target hardware.

Selection and adaptation (`capabilities.ts`, `qualityController.ts`):

- The starting tier comes from device memory, CPU cores and pointer type, not user-agent strings. Ultra is never chosen automatically.
- The player can pick a tier in Settings. An explicit choice always wins and disables automatic changes.
- Automatic steps: slower than 1.3x the frame budget for 2 s steps down; faster than 0.6x the budget for 10 s steps up (never above High); 5 s minimum between changes; no upgrades during the finishing sequence.
- The first 3 s after start (and after returning from the background) are ignored, as are frames over 1 s, because shader compiling and throttled pages are not real rendering cost. Found by running the game: a throttled pane at about 1 fps used to push a powerful machine down to Low.

Ultra may add visual detail but must never reveal information or mechanics unavailable on Low.

## Observations, not benchmarks

Plants are single meshes with vertex colors and one shared material (`worlds/workbench/plants`), so each stem costs one draw call, plus one for its shadow. A test caps every plant at 10,000 triangles. In the developer overlay, shadows included, a 7-stem bouquet showed 21 draw calls and about 96,000 triangles; 15 stems showed 37 and about 197,000. The preview pane ran at the same rate with an empty vase as with 15 stems, so it says nothing about real devices. On WebGL 2 the pane reported about 120 fps once; the same pane measured about 1 fps while hidden. WebGPU and WebGL 2 have **not** been compared under controlled conditions (same build, route, resolution, warm-up), so no backend is claimed faster.

## What to measure before claiming performance

CPU and GPU frame time, frame pacing, draw calls, triangles, material and shader cost, overdraw, shadows, post-processing, texture bandwidth and uploads, animation, memory and loading, on real low-end phones, mid-range phones, integrated-GPU laptops and desktops, for WebGPU and WebGL 2 separately. Use `renderer.info` counters plus browser profiler captures for quiet, dense, high-motion, transparent, shadow-heavy, particle-heavy and UI-overlay states. For every optimization, capture the same build and route before and after, check visual parity, and report the bottleneck that moved, not only triangle counts.

Preferred tools when scenes grow: `InstancedMesh`, `BatchedMesh`, merged static geometry, shared geometry and materials, KTX2 textures, LOD, bounded pools, explicit disposal. Do not merge objects that need independent selection, animation or material behavior without measuring.

## Known limitations

- Bundle is about 850 kB (the WebGPU build of Three.js); split the renderer into its own chunk when load time matters.
- No Low/Balanced/High/Ultra asset variants exist yet because there are no real assets; tiers currently change render scale, pixel ratio and shadows only.
