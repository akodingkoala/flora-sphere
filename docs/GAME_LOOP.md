# Game loop and states

## One loop, driven by the renderer

`GameLoop` (`engine/time/gameLoop.ts`) has no timer of its own. `RenderSurface.setLoop` registers a callback with the
renderer's animation loop, which calls `GameLoop.tick(now)`. Because the renderer initializes first and owns the loop,
simulation, asset upload, resize, input and UI cannot race renderer start-up.

Each tick:

1. **Fixed steps** (`FixedStepClock`, 60 Hz, at most 5 steps per frame, long frames clamped to 250 ms): `scenes.update(dt)`. Use this for anything that must be deterministic.
2. **Presentation time** (real frame time, clamped by `presentationSeconds`): `animation.update`, `view.update` (drag and glide). Tweens use this so a 2.2 s spin lasts about 2.2 s even at low frame rates.
3. **Render**, then feed the frame time to `QualityController`.

Pause: `GameLoop.pause()` stops simulation but keeps rendering; `resume()` resets the time base so there is no catch-up jump. The page pauses and resumes on `visibilitychange`.

## States

```
boot -> loading -> menu -> arranging -> finishing -> observing
                     ^          ^  \_______|            |
                     |__________|__________ back _______|
any state --fail()--> failed --(retry reloads the page)
```

Allowed moves are a single table in `game/states/gameStateMachine.ts`; anything else throws `InvalidTransitionError`.
`document.body.dataset.state` mirrors the current state so browser tests can assert it without private APIs.

## Finish sequence

`finishing` locks the HUD (buttons disabled, Finish shows busy), shows "Adding flower food...", spins the bouquet one turn,
then moves to `observing`. With reduced motion the spin completes instantly. Automatic quality upgrades are blocked during
`finishing` (`critical: true`).

## Reduced motion

The setting (default: follow the system) disables the finishing spin animation, camera sway, orb rotation and bouquet sway.
Nothing meaningful depends on motion.
