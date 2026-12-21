import * as THREE from 'three/webgpu';
import type { RenderSurface } from '../../../../engine/renderer/renderSurface';
import { stemHeightCm, type FlowerDef, type FlowerGroup } from '../../../items/flowerCatalog';
import { buildPlantGeometry, createPlantMaterial, plantLengthM, plantVariant } from './plantLibrary';

const PICTURE_PX = 224;
const TURNING_PX = 480;
const SECONDS_PER_TURN = 5;
const VIEW_FROM_ABOVE = 0.3; // radians

/** How much of the plant's height the picture shows, from the top down. Blooms get a close-up. */
const SHOWN: Partial<Record<FlowerGroup, number>> = { focal: 0.52, secondary: 0.6, line: 0.8 };

/**
 * Small pictures of the plants for the menu, taken from the same 3D models that go in the vase,
 * so a picture always shows exactly what the player is about to add.
 */
export class PlantPortraits {
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
  private readonly tilt = new THREE.Group();
  private readonly material = createPlantMaterial();
  private readonly pictures = new Map<string, HTMLCanvasElement>();
  private turningPlant: { plant: THREE.Mesh; group: FlowerGroup; canvas: HTMLCanvasElement } | null = null;

  constructor(private readonly surface: RenderSurface) {
    this.scene.background = new THREE.Color(0xf6ecdf);
    this.scene.add(new THREE.HemisphereLight(0xfff4e0, 0xb59a7a, 1.6));
    const sun = new THREE.DirectionalLight(0xfff1d6, 2.2);
    sun.position.set(0.6, 1.4, 1.6);
    this.scene.add(sun, this.tilt);
    this.tilt.rotation.x = VIEW_FROM_ABOVE;
    this.camera.position.z = 4;
  }

  /** The picture of a flower in one of its colors. Always the same element, so it can only be in one place. */
  picture(flower: FlowerDef, color = 0): HTMLCanvasElement {
    const variant = plantVariant(flower, color, 0);
    const key = `${flower.id}:${variant}`;
    let picture = this.pictures.get(key);
    if (!picture) {
      picture = this.take(flower, variant);
      this.pictures.set(key, picture);
    }
    return picture;
  }

  /** A second copy of a picture, to show in another place at the same time. */
  copy(flower: FlowerDef, color = 0): HTMLCanvasElement {
    const original = this.picture(flower, color);
    const copy = original.ownerDocument.createElement('canvas');
    copy.width = original.width;
    copy.height = original.height;
    copy.getContext('2d')?.drawImage(original, 0, 0);
    return copy;
  }

  /** Takes the first picture of every flower, pausing now and then so the loading screen keeps moving. */
  async prepare(flowers: readonly FlowerDef[], onProgress: (fraction: number) => void): Promise<void> {
    for (const [i, flower] of flowers.entries()) {
      this.picture(flower);
      if (i % 6 !== 5) continue;
      onProgress((i + 1) / flowers.length);
      await new Promise((resolve) => setTimeout(resolve));
    }
  }

  /** A larger picture of one flower that keeps turning all the way around. Only one turns at a time; null stops it. */
  turning(flower: FlowerDef | null, color = 0): HTMLCanvasElement | null {
    this.turningPlant?.plant.geometry.dispose();
    this.turningPlant = null;
    if (!flower) return null;
    const plant = this.build(flower, plantVariant(flower, color, 0));
    const canvas = this.draw(plant, flower.group, TURNING_PX);
    this.turningPlant = { plant, group: flower.group, canvas };
    return canvas;
  }

  /** Draws the next moment of the turning picture, if there is one. Call before drawing the world. */
  update(seconds: number, reducedMotion: boolean): void {
    if (!this.turningPlant || reducedMotion) return;
    const { plant, group, canvas } = this.turningPlant;
    plant.rotation.y = (plant.rotation.y + (seconds / SECONDS_PER_TURN) * Math.PI * 2) % (Math.PI * 2);
    this.draw(plant, group, TURNING_PX, canvas);
  }

  private build(flower: FlowerDef, variant: number): THREE.Mesh {
    return new THREE.Mesh(buildPlantGeometry(flower.id, plantLengthM(stemHeightCm(flower, 'medium')), variant), this.material);
  }

  private take(flower: FlowerDef, variant: number): HTMLCanvasElement {
    const plant = this.build(flower, variant);
    try {
      return this.draw(plant, flower.group, PICTURE_PX);
    } finally {
      plant.geometry.dispose();
    }
  }

  private draw(plant: THREE.Mesh, group: FlowerGroup, pixels: number, into?: HTMLCanvasElement): HTMLCanvasElement {
    this.tilt.add(plant);
    const { min, max } = plant.geometry.boundingBox!;
    // A turning plant shows its depth as its width at some point, so leave room for both.
    const side = pixels === TURNING_PX ? Math.max(max.x, -min.x, max.z, -min.z) : Math.max(max.x, -min.x);
    const half = Math.max(side * 2 * 1.06, (max.y - min.y) * (SHOWN[group] ?? 0.9)) / 2;
    // Center the frame on the part below the top of the plant, allowing for the tilt.
    const top = new THREE.Vector3(0, max.y, 0).applyEuler(this.tilt.rotation).y;
    this.camera.position.y = top - half * 0.88;
    try {
      return this.surface.snapshot(this.scene, this.camera, half * 1.04, pixels, into);
    } finally {
      this.tilt.remove(plant);
    }
  }

  dispose(): void {
    this.turning(null);
    this.material.dispose();
    this.pictures.clear();
  }
}
