import * as THREE from 'three/webgpu';

/** Seeded random numbers, so the same plant variant always grows the same way. */
export type Rng = () => number;

export function createRng(seed: number): Rng {
  let s = (seed + 1) * 0x9e3779b9;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Random number in [center - spread, center + spread]. */
export const vary = (rng: Rng, center: number, spread: number) => center + (rng() * 2 - 1) * spread;

/** Smooth curve through [position, value] points. This is how petal outlines and profiles are drawn. */
export function curve(...keys: ReadonlyArray<readonly [number, number]>): (t: number) => number {
  const slope = (i: number) => {
    const a = keys[Math.max(0, i - 1)]!;
    const b = keys[Math.min(keys.length - 1, i + 1)]!;
    return (b[1] - a[1]) / (b[0] - a[0] || 1);
  };
  return (t) => {
    if (t <= keys[0]![0]) return keys[0]![1];
    for (let i = 0; i < keys.length - 1; i++) {
      const [x0, y0] = keys[i]!;
      const [x1, y1] = keys[i + 1]!;
      if (t > x1) continue;
      const h = x1 - x0;
      const s = (t - x0) / h;
      const s2 = s * s;
      const s3 = s2 * s;
      return (2 * s3 - 3 * s2 + 1) * y0 + (s3 - 2 * s2 + s) * h * slope(i) + (3 * s2 - 2 * s3) * y1 + (s3 - s2) * h * slope(i + 1);
    }
    return keys[keys.length - 1]![1];
  };
}

/** Bunches rows toward the tip of a petal, so its rounded end is smooth without extra triangles. */
export const towardTip = (v: number) => 1 - (1 - v) ** 1.6;

export const mixColor = (a: THREE.Color, b: THREE.Color, t: number) => a.clone().lerp(b, Math.min(1, Math.max(0, t)));
export const shade = (c: THREE.Color, amount: number) => c.clone().multiplyScalar(amount);

/** Frame for something growing from `origin`: +Y is "along", leaning by `lean` toward compass angle `yaw`. */
export function growFrame(origin: THREE.Vector3, yaw: number, lean: number): THREE.Matrix4 {
  return new THREE.Matrix4()
    .makeRotationY(yaw)
    .multiply(new THREE.Matrix4().makeRotationX(lean))
    .setPosition(origin);
}

/** Like growFrame, but +Y follows a direction (the end of a branch), rolled by `roll`. */
export function alongFrame(origin: THREE.Vector3, direction: THREE.Vector3, roll = 0): THREE.Matrix4 {
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.clone().normalize());
  return new THREE.Matrix4().makeRotationFromQuaternion(q).multiply(new THREE.Matrix4().makeRotationY(roll)).setPosition(origin);
}

export interface SurfacePoint {
  p: THREE.Vector3;
  c: THREE.Color;
}

/**
 * Collects every petal, leaf and stem of one plant into a single mesh with per-vertex colors,
 * so each stem in the bouquet costs one draw call however detailed it is.
 */
export class MeshBuilder {
  private readonly positions: number[] = [];
  private readonly colors: number[] = [];
  /** x: -1..1 across the leaf, y: 0..1 along it, z: vein strength (0 = not a leaf). */
  private readonly veins: number[] = [];
  private readonly indices: number[] = [];

  /**
   * Adds a sheet of (across x along) cells. `surface(u, v)` gets u in -1..1 and v in 0..1.
   * `wrap` joins the two long edges, making a tube.
   */
  sheet(across: number, along: number, surface: (u: number, v: number, i: number, j: number) => SurfacePoint, options: { frame?: THREE.Matrix4; wrap?: boolean; vein?: number } = {}): void {
    const { frame, wrap = false, vein = 0 } = options;
    const start = this.positions.length / 3;
    const columns = wrap ? across : across + 1;
    for (let j = 0; j <= along; j++) {
      for (let i = 0; i < columns; i++) {
        const u = (i / across) * 2 - 1;
        const v = j / along;
        const { p, c } = surface(u, v, i, j);
        if (frame) p.applyMatrix4(frame);
        this.positions.push(p.x, p.y, p.z);
        this.colors.push(c.r, c.g, c.b);
        this.veins.push(u, v, vein);
      }
    }
    for (let j = 0; j < along; j++) {
      for (let i = 0; i < across; i++) {
        const next = (i + 1) % columns;
        const a = start + j * columns + i;
        const b = start + j * columns + next;
        const c = a + columns;
        const d = b + columns;
        this.triangle(a, b, d);
        this.triangle(a, d, c);
      }
    }
  }

  /** Skips triangles squashed flat at a pointed tip; they would cost time and draw nothing. */
  private triangle(a: number, b: number, c: number): void {
    const p = this.positions;
    const same = (i: number, j: number) => Math.abs(p[i * 3]! - p[j * 3]!) + Math.abs(p[i * 3 + 1]! - p[j * 3 + 1]!) + Math.abs(p[i * 3 + 2]! - p[j * 3 + 2]!) < 1e-7;
    if (!same(a, b) && !same(b, c) && !same(a, c)) this.indices.push(a, b, c);
  }

  build(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.colors, 3));
    g.setAttribute('vein', new THREE.Float32BufferAttribute(this.veins, 3));
    g.setIndex(this.indices);
    g.computeVertexNormals();
    g.computeBoundingSphere();
    g.computeBoundingBox();
    return g;
  }
}
