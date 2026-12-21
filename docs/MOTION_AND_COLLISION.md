# Movement, animation and collision

Audit of the approved mechanics (`docs/game-design/mechanics-and-core-loop.md`). flora sphere is first-person with
**no visible character, enemies, combat, traversal or vehicles**, so most categories in the usual checklist do not apply.

## Movement and animation audit

| Category | Needed? | Approach |
| --- | --- | --- |
| Character/creature locomotion, jumps, traversal | No (no character) | n/a |
| Combat and interaction actions | No | Interaction is point-and-click on UI today |
| Facial / lip-sync | No | n/a |
| Looking around the bouquet | Yes | Dragging (mouse, touch, pen) or the arrow keys. `OrbitControl` holds the angle and the glide; sideways turns the vase without limit (`WorkbenchWorld.setTurn`), up/down moves the camera between just above the table and almost overhead (`CameraRig.setTilt`). The vase turns instead of the camera because the room only has one wall. The camera also eases back when tall stems would leave the view (`setSubjectTop`). Nothing follows the pointer unless the button or finger is down. Reduced motion removes the glide, not the control |
| Zooming | Yes | Scroll wheel, trackpad or two-finger pinch, the + and - keys, or the on-screen buttons. `ZoomControl` keeps the spot under the pointer in place, from 0.7x to 4x; `CameraRig` shows it as a smaller piece of the same picture, so the view angle never changes. A sideways swipe on a trackpad turns the vase |
| Finishing spin | Yes | Tween (`AnimationService`) driving one turn of the vase and bouquet; presentation only |
| Idle life (orb turn, bouquet sway) | Yes, subtle | Procedural, in `WorkbenchWorld.update`; off with reduced motion |
| Flower growth/petal motion, falling petals | Later | Authored clips or shader/particles; budget via `particleDensity` in quality profiles |
| Mechanical/vehicle motion, IK, ragdoll, cloth | No | n/a |
| Physics-driven reactions | Not now | See collision section |

**State ownership:** gameplay state (`GameStateMachine`, `BouquetSession`) decides what happens; animation only presents it.
Animation completion may *request* a state change (the spin finishing moves `finishing -> observing`) but the state machine
validates the move.

**Rules:** presentation animation uses real frame time; reduced motion jumps to the end value; animation never mutates the bouquet.

**Performance budget:** all of the above is a handful of transforms per frame (no skeletal animation yet). Budgets for real art are in [RENDERING.md](RENDERING.md).

**Tests:** `animationService.test.ts` (progress, completion, reduced motion), `gameLoop.test.ts` (presentation time), `orbitControl.test.ts` (full turns, limits, glide), `zoomControl.test.ts` (fixed point, limits), `inputService.test.ts` (drag, pinch, scroll and keys).

## Collision and hit-detection audit

| Category | Needed? | Representation |
| --- | --- | --- |
| Movement colliders, world blockers, triggers | No | No avatar to move |
| Hurtboxes, attack hitboxes, projectiles | No | n/a |
| Picking (choosing a stem/flower/vase in the scene) | Soon | Ray from the camera against simple proxy shapes (cylinders/spheres per stem), never the visual meshes |
| Placement bounds (stems inside the vase mouth) | Yes | Deterministic spiral layout (`stemPose`), no simulation |
| Dynamic props, doors, platforms, ragdoll, cloth | No | n/a |

**Decision:** no physics library for now (see `docs/decisions/0001-initial-stack.md`). Placement is deterministic, which keeps
bouquets reproducible, saveable and testable. If stems must later settle, tangle or fall, add a small library behind an
`engine/physics` interface, keep collision shapes separate from render meshes, define layers (stems, vase, table, pick rays),
use sleeping bodies, and keep gameplay state authoritative.

**Tests to add with picking:** ray hits with overlapping stems, edge-of-screen and touch picking, camera look changes during a pick,
repeat-pick prevention, portrait and landscape.
