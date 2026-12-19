import * as THREE from 'three/webgpu';

const HIGHEST_VIEW = 1.3; // radians above the horizon: almost straight down
const LOWEST_VIEW = -0.1;
const LOWEST_EYE_M = 0.06; // never dips below the table top
const COMFORTABLE_TOP_M = 0.48; // anything taller needs a step back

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
  /** Pixels hidden at the right edge by a panel, now and where it is heading. */
  private covered = 0;
  private wantedCovered = 0;

  constructor() {
    this.resize(1, 1);
  }

  resize(width: number, height: number): void {
    this.width = width;
    this.height = Math.max(height, 1);
    this.frame();
  }

  /** Tells the camera that a panel hides this many pixels at the right; the bouquet glides into the space left over. */
  setCovered(pixels: number): void {
    this.wantedCovered = Math.min(pixels, this.width * 0.7);
  }

  private frame(): void {
    const { width, height, covered } = this;
    this.camera.aspect = width / height;
    // On tall, narrow screens step back so the vase and flowers still fit.
    const aspect = (width - covered) / height;
    const stepBack = aspect < 1 ? Math.min(1 / aspect, 2.5) : 1;
    const rise = this.basePosition.y - this.targetHeight;
    const back = this.basePosition.z * stepBack;
    this.distance = Math.hypot(rise, back);
    this.normalView = Math.atan2(rise, back);
    if (covered > 0) this.camera.setViewOffset(width, height, covered / 2, 0, width, height);
    else this.camera.clearViewOffset();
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
    this.wantedExtraHeight = Math.max(0, meters - COMFORTABLE_TOP_M);
  }

  update(seconds: number): void {
    const shift = this.wantedCovered - this.covered;
    if (shift !== 0) {
      this.covered = Math.abs(shift) < 0.5 ? this.wantedCovered : this.covered + shift * (1 - Math.exp(-9 * seconds));
      this.frame();
    }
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
