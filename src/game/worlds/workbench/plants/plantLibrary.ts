import * as THREE from 'three/webgpu';
import { abs, attribute, float, fract, mix, smoothstep, vertexColor } from 'three/tsl';
import { buildBabyBreath, buildEucalyptus, buildFern, buildLavender } from './foliage';
import { MeshBuilder } from './meshKit';
import { buildDahlia, buildRose, buildTulip } from './showstoppers';

type PlantBuilder = (b: MeshBuilder, lengthM: number, variant: number) => void;

/** One entry per flower ID in game/items/flowerCatalog.ts (a test checks none is missing). */
const BUILDERS: Readonly<Record<string, PlantBuilder>> = {
  rose: buildRose,
  tulip: buildTulip,
  dahlia: buildDahlia,
  lavender: buildLavender,
  'baby-breath': buildBabyBreath,
  eucalyptus: buildEucalyptus,
  fern: buildFern,
};

/** Each plant grows in this many slightly different forms, so a bouquet never looks copy-pasted. */
export const PLANT_VARIANTS = 4;

/** Builds one plant from its root at y = 0 up to about `lengthM`. */
export function buildPlantGeometry(flowerId: string, lengthM: number, variant: number): THREE.BufferGeometry {
  const build = BUILDERS[flowerId];
  if (!build) throw new Error(`No plant model for flower "${flowerId}". Add one in plants/plantLibrary.ts.`);
  const b = new MeshBuilder();
  build(b, lengthM, variant);
  return b.build();
}

/** Vertex colors plus leaf veins that are drawn by the material, so they stay crisp without extra triangles. */
export function createPlantMaterial(): THREE.MeshStandardNodeMaterial {
  const material = new THREE.MeshStandardNodeMaterial({ roughness: 0.62, side: THREE.DoubleSide });
  const vein = attribute<'vec3'>('vein', 'vec3');
  const across = abs(vein.x);
  const midrib = smoothstep(0.09, 0.02, across);
  const branches = smoothstep(0.1, 0.02, abs(fract(vein.y.mul(7).sub(across.mul(1.3))).sub(0.5))).mul(0.45);
  const strength = midrib.max(branches).mul(vein.z);
  const base = vertexColor();
  const color = mix(base.rgb, base.rgb.mul(1.5).add(0.03), strength.mul(float(0.7)));
  material.colorNode = color;
  // Petals and leaves are thin enough to glow a little with the light behind them.
  material.emissiveNode = color.mul(0.16);
  return material;
}

/** Caches plant shapes: each flower variant is built once, then shared by every stem that uses it. */
export class PlantLibrary {
  readonly material = createPlantMaterial();
  private readonly geometries = new Map<string, THREE.BufferGeometry>();

  geometry(flowerId: string, lengthM: number, variant: number): THREE.BufferGeometry {
    const key = `${flowerId}:${variant}`;
    let g = this.geometries.get(key);
    if (!g) {
      g = buildPlantGeometry(flowerId, lengthM, variant);
      this.geometries.set(key, g);
    }
    return g;
  }

  dispose(): void {
    for (const g of this.geometries.values()) g.dispose();
    this.geometries.clear();
    this.material.dispose();
  }
}
