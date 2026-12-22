import type { CameraRig } from '../engine/camera/cameraRig';
import { OrbitControl } from '../engine/camera/orbitControl';
import type { InputService } from '../engine/input/inputService';
import type { WorkbenchWorld } from '../game/worlds/workbench/workbenchWorld';

/** Wires dragging and arrow keys to the vase (all the way around) and the camera (up, down and zoom). */
export function createViewControls(input: InputService, world: WorkbenchWorld, rig: CameraRig, hud: { onTurned: () => void; coveredPx: () => { left: number; right: number } }) {
  const orbit = new OrbitControl();
  input.events.on('dragStart', () => orbit.start());
  input.events.on('drag', ({ dx, dy }) => {
    orbit.drag(dx, dy);
    hud.onTurned();
  });
  input.events.on('dragEnd', () => orbit.end());
  input.events.on('swipe', ({ dx }) => {
    orbit.drag(dx, 0);
    hud.onTurned();
  });
  input.events.on('nudge', ({ x, y }) => {
    orbit.nudge(x, y);
    hud.onTurned();
  });
  input.events.on('zoom', ({ factor, x, y }) => rig.zoomBy(factor, x, y));
  input.events.on('zoomStep', (direction) => rig.zoomStep(direction));
  return {
    orbit,
    zoomStep: (direction: number) => rig.zoomStep(direction),
    /** Back to the view the game starts with. */
    reset(): void {
      orbit.reset();
      rig.resetZoom();
    },
    update(seconds: number): void {
      orbit.update(seconds);
      world.setTurn(orbit.turn);
      rig.setTilt(orbit.tilt);
      rig.setSubjectTop(world.bouquetTopM);
      rig.setCovered(hud.coveredPx());
      rig.update(seconds);
    },
  };
}
