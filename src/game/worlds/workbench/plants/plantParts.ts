import * as THREE from 'three/webgpu';
import { alongFrame, curve, mixColor, shade, type MeshBuilder } from './meshKit';

/** Leaf outlines: half-width (0..1) from the base to the tip. */
export const OUTLINES = {
  /** Long blade, like a tulip leaf. */
  blade: curve([0, 0.3], [0.2, 0.72], [0.5, 1], [0.75, 0.78], [0.92, 0.32], [1, 0]),
  /** Classic pointed leaf, widest near the base, like a rose leaf. */
  ovate: curve([0, 0.06], [0.1, 0.6], [0.35, 1], [0.65, 0.72], [0.85, 0.26], [0.95, 0.06], [1, 0]),
  /** Nearly a circle with a soft point, like silver dollar eucalyptus. */
  coin: curve([0, 0.08], [0.1, 0.62], [0.3, 0.95], [0.5, 1], [0.72, 0.84], [0.9, 0.48], [1, 0.04]),
  /** Widest past the middle, like pittosporum. */
  spoon: curve([0, 0.1], [0.3, 0.42], [0.62, 1], [0.82, 0.86], [0.94, 0.44], [1, 0]),
  /** Long and even with a soft point, like ruscus. */
  lance: curve([0, 0.08], [0.15, 0.58], [0.4, 1], [0.65, 0.84], [0.88, 0.34], [1, 0]),
  /** Wide shoulders for heart-shaped leaves; use it with `lobe`. */
  heart: curve([0, 0.62], [0.14, 0.94], [0.3, 1], [0.6, 0.72], [0.85, 0.28], [1, 0]),
  /** Narrow sliver. */
  needle: curve([0, 0.4], [0.35, 1], [0.7, 0.7], [1, 0]),
} as const;

export interface LeafOptions {
  frame: THREE.Matrix4;
  length: number;
  width: number;
  outline: (v: number) => number;
  color: THREE.Color;
  /** Color at the tip and edges. Defaults to a slightly lighter `color`. */
  edgeColor?: THREE.Color;
  /** How far the leaf arches over, in radians from base to tip. */
  bend?: number;
  /** Depth of the fold along the middle (0 = flat). */
  fold?: number;
  /** Size of the saw teeth on the edge (0 = smooth). */
  teeth?: number;
  /** Up-and-down ripple of the edge. */
  ripple?: number;
  vein?: number;
  across?: number;
  along?: number;
  /** Pushes the base edges back past the stalk, making a heart shape (0 = none). */
  lobe?: number;
  /** Replaces the plain color, for spotted and two-tone leaves. */
  paint?: (u: number, v: number) => THREE.Color;
}

/** A leaf that starts at the frame's origin, grows along +Y and arches over toward +Z. */
export function addLeaf(b: MeshBuilder, o: LeafOptions): void {
  const { length, width, outline, color, bend = 0.5, fold = 0.25, teeth = 0, ripple = 0, vein = 1, across = 4, along = 10, lobe = 0, paint } = o;
  const edge = o.edgeColor ?? shade(color, 1.18);
  b.sheet(
    across,
    along,
    (u, v, _i, j) => {
      const atEdge = Math.abs(u) > 0.99;
      const tooth = atEdge && teeth > 0 && j % 2 === 1 ? teeth * Math.min(1, outline(v) * 1.6) : 0;
      const half = (width / 2) * (outline(v) + tooth);
      const s = v * length + tooth * width * 0.25 - lobe * length * Math.sin(Math.PI * Math.min(1, Math.abs(u) * 0.85)) * (1 - v) ** 3;
      // Walk along an arc so the leaf keeps its length however much it bends.
      const along1 = bend === 0 ? s : (Math.sin((s / length) * bend) * length) / bend;
      const out = bend === 0 ? 0 : ((1 - Math.cos((s / length) * bend)) * length) / bend;
      const lift = -Math.abs(u) * half * fold + Math.sin(v * 13 + u * 2) * ripple * width * u * u;
      const angle = v * bend;
      const p = new THREE.Vector3(u * half, along1 - Math.sin(angle) * lift, out + Math.cos(angle) * lift);
      return { p, c: paint ? paint(u, v) : mixColor(color, edge, u * u * 0.5 + v * 0.4) };
    },
    { frame: o.frame, vein },
  );
}

/** A round stem following points, from `radius0` at the start to `radius1` at the end. Returns its path. */
export function addStem(b: MeshBuilder, points: THREE.Vector3[], radius0: number, radius1: number, color0: THREE.Color, color1 = color0, sides = 6, steps = 10): THREE.CatmullRomCurve3 {
  const path = new THREE.CatmullRomCurve3(points);
  const frames = path.computeFrenetFrames(steps, false);
  b.sheet(
    sides,
    steps,
    (u, v, _i, j) => {
      const r = radius0 + (radius1 - radius0) * v;
      const p = path
        .getPointAt(v)
        .addScaledVector(frames.normals[j]!, Math.cos(u * Math.PI) * r)
        .addScaledVector(frames.binormals[j]!, Math.sin(u * Math.PI) * r);
      return { p, c: mixColor(color0, color1, v) };
    },
    { wrap: true },
  );
  return path;
}

/** Pointed or rounded bud along +Y: `profile` gives its radius from base to tip. */
export function addBud(b: MeshBuilder, frame: THREE.Matrix4, length: number, radius: number, profile: (v: number) => number, color0: THREE.Color, color1: THREE.Color, sides = 5, rings = 3): void {
  b.sheet(
    sides,
    rings,
    (u, v) => ({
      p: new THREE.Vector3(Math.cos(u * Math.PI) * radius * profile(v), v * length, Math.sin(u * Math.PI) * radius * profile(v)),
      c: mixColor(color0, color1, v),
    }),
    { frame, wrap: true },
  );
}

/** Frame at distance `t` (0..1) along a stem, pointing away from it at angle `lean` on side `roll`. */
export function sideFrame(path: THREE.CatmullRomCurve3, t: number, roll: number, lean: number): THREE.Matrix4 {
  return alongFrame(path.getPointAt(t), path.getTangentAt(t), roll).multiply(new THREE.Matrix4().makeRotationX(lean));
}

/** Points for a side branch that leaves `path` at `t` and curves back up toward the light. */
export function branchPoints(path: THREE.CatmullRomCurve3, t: number, roll: number, lean: number, length: number, lift = 0.35): THREE.Vector3[] {
  const frame = sideFrame(path, t, roll, lean);
  const start = path.getPointAt(t);
  const mid = new THREE.Vector3(0, length * 0.5, 0).applyMatrix4(frame);
  const end = new THREE.Vector3(0, length, 0).applyMatrix4(frame);
  end.y += length * lift * 0.5;
  return [start, mid, end];
}
