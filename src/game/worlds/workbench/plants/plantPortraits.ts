import * as THREE from 'three/webgpu';
import type { RenderSurface } from '../../../../engine/renderer/renderSurface';
import { stemHeightCm, type FlowerDef, type FlowerGroup } from '../../../items/flowerCatalog';
import { buildPlantGeometry, createPlantMaterial, PLANT_VARIANTS, plantLengthM } from './plantLibrary';

const PICTURE_PX = 224;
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

  constructor(private readonly surface: RenderSurface) {
    this.scene.background = new THREE.Color(0xf6ecdf);
    this.scene.add(new THREE.HemisphereLight(0xfff4e0, 0xb59a7a, 1.6));
    const sun = new THREE.DirectionalLight(0xfff1d6, 2.2);
    sun.position.set(0.6, 1.4, 1.6);
    this.scene.add(sun, this.tilt);
    this.tilt.rotation.x = VIEW_FROM_ABOVE;
    this.camera.position.z = 4;
  }

  /** The picture for a flower when `nth` of it are already in the vase: each stem is a new variant. */
  picture(flower: FlowerDef, nth = 0): HTMLCanvasElement {
    const variant = nth % PLANT_VARIANTS;
    const key = `${flower.id}:${variant}`;
    let picture = this.pictures.get(key);
    if (!picture) {
      picture = this.take(flower, variant);
      this.pictures.set(key, picture);
    }
    return picture;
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

  private take(flower: FlowerDef, variant: number): HTMLCanvasElement {
    const geometry = buildPlantGeometry(flower.id, plantLengthM(stemHeightCm(flower, 'medium')), variant);
    const plant = new THREE.Mesh(geometry, this.material);
    this.tilt.add(plant);
    const { min, max } = geometry.boundingBox!;
    const width = Math.max(max.x, -min.x) * 2;
    const half = Math.max(width * 1.06, (max.y - min.y) * (SHOWN[flower.group] ?? 0.9)) / 2;
    // Center the frame on the part below the top of the plant, allowing for the tilt.
    const top = new THREE.Vector3(0, max.y, 0).applyEuler(this.tilt.rotation).y;
    this.camera.position.y = top - half * 0.88;
    try {
      return this.surface.snapshot(this.scene, this.camera, half * 1.04, PICTURE_PX);
    } finally {
      this.tilt.remove(plant);
      geometry.dispose();
    }
  }

  dispose(): void {
    this.material.dispose();
    this.pictures.clear();
  }
}
