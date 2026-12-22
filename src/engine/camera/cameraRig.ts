import * as THREE from 'three/webgpu';
import { ZoomControl } from './zoomControl';

const HIGHEST_VIEW = 1.3; // radians above the horizon: almost straight down
const LOWEST_VIEW = -0.1;
const LOWEST_EYE_M = 0.06; // never dips below the table top
const COMFORTABLE_TOP_M = 0.48; // anything taller needs a step back
const NARROWEST_ASPECT = 0.62; // narrower than this, the sides of a full bouquet would be cut off
const ZOOM_STEP = 1.35; // one press of a zoom button

/**
 * The player's eye at the workbench. It moves up and down when the player drags, and adapts its
 * distance to portrait and landscape screens. Turning around the bouquet is done by turning the
 * vase (see WorkbenchWorld.setTurn), so the room always stays behind it.
 */
export class CameraRig {
  readonly camera = new THREE.PerspectiveCamera(48, 1, 0.05, 30);
  private readonly basePosition = new THREE.Vector3(0, 0.46, 1.0);
  private readonly targetHeight = 0.2;
  private readonly target = new THREE.Vector3(0, this.targetHeight, 0);
  private distance = 1;
  private normalView = 0;
  private tilt = 0;
  private extraHeight = 0;
  private wantedExtraHeight = 0;
  private width = 1;
  private height = 1;
  /** Pixels hidden at each side by panels, now and where they are heading. */
  private covered = { left: 0, right: 0 };
  private wantedCovered = { left: 0, right: 0 };
  private subjectTop = 0;
  private readonly zoom = new ZoomControl();

  constructor() {
    this.resize(1, 1);
  }

  resize(width: number, height: number): void {
    this.width = width;
    this.height = Math.max(height, 1);
    this.frame();
  }

  /** Tells the camera how many pixels panels hide at each side; the bouquet glides into the space left over. */
  setCovered(sides: { left: number; right: number }): void {
    const right = Math.min(sides.right, this.width * 0.7);
    this.wantedCovered = { left: Math.min(sides.left, (this.width - right) * 0.5), right };
  }

  /** Where the middle of the free space is, in pixels from the left. */
  private get freeMiddle(): number {
    return (this.width + this.covered.left - this.covered.right) / 2;
  }

  /** Zooms around a spot on screen, in pixels from the top left. Above 1 zooms in. */
  zoomBy(factor: number, x: number, y: number): void {
    this.zoom.by(factor, x - this.freeMiddle, y - this.height / 2);
  }

  /** One step in (1) or out (-1) around the flowers, for buttons and keys. */
  zoomStep(direction: number): void {
    this.camera.updateMatrixWorld();
    const flowers = new THREE.Vector3(0, this.subjectTop * 0.7, 0).project(this.camera);
    this.zoomBy(ZOOM_STEP ** direction, ((flowers.x + 1) / 2) * this.width, ((1 - flowers.y) / 2) * this.height);
  }

  resetZoom(): void {
    this.zoom.reset();
  }

  private frame(): void {
    const { width, height, covered } = this;
    this.camera.aspect = width / height;
    // On tall, narrow screens step back so the vase and flowers still fit.
    const aspect = (width - covered.left - covered.right) / height;
    const stepBack = Math.min(Math.max(NARROWEST_ASPECT / aspect, 1), 2.5);
    const rise = this.basePosition.y - this.targetHeight;
    const back = this.basePosition.z * stepBack;
    this.distance = Math.hypot(rise, back);
    this.normalView = Math.atan2(rise, back);
    // Zooming shows a smaller piece of the same picture, with the vase in the middle of the free area.
    const { zoom, panX, panY } = this.zoom;
    this.camera.setViewOffset(width, height, width / 2 - this.freeMiddle / zoom + panX, height / 2 - height / (2 * zoom) + panY, width / zoom, height / zoom);
    this.camera.updateProjectionMatrix();
    this.place();
  }

  /** -1 = lowest view, 0 = normal, 1 = looking down from above. */
  setTilt(tilt: number): void {
    if (tilt === this.tilt) return;
    this.tilt = tilt;
    this.place();
  }

  /** Tells the camera how tall the subject is; it eases back and up to keep all of it in view. */
  setSubjectTop(meters: number): void {
    this.subjectTop = meters;
    this.wantedExtraHeight = Math.max(0, meters - COMFORTABLE_TOP_M);
  }

  update(seconds: number): void {
    let shifting = false;
    for (const side of ['left', 'right'] as const) {
      const shift = this.wantedCovered[side] - this.covered[side];
      if (shift === 0) continue;
      shifting = true;
      this.covered[side] = Math.abs(shift) < 0.5 ? this.wantedCovered[side] : this.covered[side] + shift * (1 - Math.exp(-9 * seconds));
    }
    const zooming = this.zoom.update(seconds, this.width, this.height);
    if (shifting || zooming) this.frame();
    const gap = this.wantedExtraHeight - this.extraHeight;
    if (gap === 0) return;
    this.extraHeight = Math.abs(gap) < 0.0005 ? this.wantedExtraHeight : this.extraHeight + gap * (1 - Math.exp(-4 * seconds));
    this.place();
  }

  private place(): void {
    const distance = this.distance * (1 + this.extraHeight * 2);
    this.target.y = this.targetHeight + this.extraHeight * 0.5;
    const lowest = Math.max(LOWEST_VIEW, Math.asin((LOWEST_EYE_M - this.target.y) / distance));
    const limit = this.tilt < 0 ? lowest : HIGHEST_VIEW;
    const angle = this.normalView + (limit - this.normalView) * Math.abs(this.tilt);
    this.camera.position.set(0, this.target.y + Math.sin(angle) * distance, Math.cos(angle) * distance);
    this.camera.lookAt(this.target);
  }
}
