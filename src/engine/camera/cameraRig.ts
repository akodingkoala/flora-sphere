import * as THREE from 'three/webgpu';

/**
 * Fixed first-person eye at the workbench. The view never follows the pointer; it only adapts
 * its distance to portrait and landscape screens.
 */
export class CameraRig {
  readonly camera = new THREE.PerspectiveCamera(48, 1, 0.05, 30);
  private readonly basePosition = new THREE.Vector3(0, 0.46, 1.0);
  private readonly target = new THREE.Vector3(0, 0.2, 0);

  constructor() {
    this.resize(1, 1);
  }

  resize(width: number, height: number): void {
    const aspect = width / Math.max(height, 1);
    this.camera.aspect = aspect;
    // On tall, narrow screens step back so the vase and flowers still fit.
    const stepBack = aspect < 1 ? Math.min(1 / aspect, 2.2) : 1;
    this.camera.position.copy(this.basePosition);
    this.camera.position.z = this.basePosition.z * stepBack;
    this.camera.lookAt(this.target);
    this.camera.updateProjectionMatrix();
  }
}
