import type { CameraRig } from '../engine/camera/cameraRig';
import { OrbitControl } from '../engine/camera/orbitControl';
import type { InputService } from '../engine/input/inputService';
import type { WorkbenchWorld } from '../game/worlds/workbench/workbenchWorld';

/** Wires dragging and arrow keys to the vase (all the way around) and the camera (up and down). */
export function createViewControls(input: InputService, world: WorkbenchWorld, rig: CameraRig, hud: { onTurned: () => void; coveredPx: () => number }) {
  const orbit = new OrbitControl();
  input.events.on('dragStart', () => orbit.start());
  input.events.on('drag', ({ dx, dy }) => {
    orbit.drag(dx, dy);
    hud.onTurned();
  });
  input.events.on('dragEnd', () => orbit.end());
  input.events.on('nudge', ({ x, y }) => {
    orbit.nudge(x, y);
    hud.onTurned();
  });
  return {
    orbit,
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
