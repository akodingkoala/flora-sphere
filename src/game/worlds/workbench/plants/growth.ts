import * as THREE from 'three/webgpu';
import { alongFrame, shade, vary, type MeshBuilder, type Rng } from './meshKit';
import { addLeaf, addStem, sideFrame, type LeafOptions } from './plantParts';
import { GOLDEN, hex, TAU, V } from './petals';

const STEM_LOW = hex(0x55803c);
const STEM_HIGH = hex(0x7dac58);

export interface FlowerStem {
  path: THREE.CatmullRomCurve3;
  /** Where the bloom sits. +Y points out of its face. */
  head: THREE.Matrix4;
}

/** One stem with one bloom. `face` tips the bloom from looking up (0) toward looking sideways (1 = halfway). */
export function flowerStem(b: MeshBuilder, rng: Rng, length: number, o: { radius?: number; face?: number; nod?: number; low?: THREE.Color; high?: THREE.Color; wobble?: number } = {}): FlowerStem {
  const { radius = 0.003, face = 0.6, nod = 0.018, low = STEM_LOW, high = STEM_HIGH, wobble = 0.006 } = o;
  const path = addStem(b, [V(0, 0, 0), V(vary(rng, 0, wobble), length * 0.45, vary(rng, 0, wobble)), V(vary(rng, 0, wobble * 0.5), length * 0.82, nod * 0.15), V(0, length, nod)], radius, radius * 0.85, low, high, 7, 12);
  return { path, head: alongFrame(path.getPointAt(1), V(0, 1, face), vary(rng, 0, 0.5)) };
}

export interface LeafRun {
  count: number;
  from?: number;
  to?: number;
  lean?: number;
  /** Leaves grow in facing pairs instead of one at a time. */
  pairs?: boolean;
  wild?: number;
  leaf: Omit<LeafOptions, 'frame'>;
  /** Size of the last leaf compared with the first. */
  taper?: number;
}

/** Leaves up a stem, each turned away from the one below it. */
export function stemLeaves(b: MeshBuilder, rng: Rng, path: THREE.CatmullRomCurve3, o: LeafRun): void {
  const { count, from = 0.3, to = 0.75, lean = 0.8, pairs = false, wild = 0.2, leaf, taper = 0.8 } = o;
  const start = rng() * TAU;
  for (let k = 0; k < count; k++) {
    const step = pairs ? Math.floor(k / 2) : k;
    const steps = pairs ? Math.max(1, Math.ceil(count / 2) - 1) : Math.max(1, count - 1);
    const f = step / steps;
    const roll = pairs ? start + step * (Math.PI / 2) + (k % 2) * Math.PI : start + k * GOLDEN;
    const size = (1 + (taper - 1) * f) * vary(rng, 1, wild * 0.6);
    const tone = vary(rng, 1, wild * 0.5);
    addLeaf(b, {
      ...leaf,
      frame: sideFrame(path, from + (to - from) * f, roll + vary(rng, 0, wild), lean + vary(rng, 0, wild)),
      length: leaf.length * size,
      width: leaf.width * size,
      color: shade(leaf.color, tone),
      bend: (leaf.bend ?? 0.5) + vary(rng, 0, wild),
      ...(leaf.edgeColor ? { edgeColor: shade(leaf.edgeColor, tone) } : {}),
    });
  }
}

export interface Spray {
  heads: number;
  /** Where the lowest branch forks off, 0..1. */
  from?: number;
  /** How wide the heads spread, as a share of the stem length. */
  spread?: number;
  /** How much lower the outer heads sit, as a share of the stem length. */
  drop?: number;
  /** How far the heads lean outward (0 = follow the branch). */
  face?: number;
  radius?: number;
  color?: THREE.Color;
}

/** A stem that forks into several heads in a soft dome. Returns the stem and its branches. */
export function spray(b: MeshBuilder, rng: Rng, length: number, o: Spray, head: (frame: THREE.Matrix4, k: number) => void): { path: THREE.CatmullRomCurve3; branches: THREE.CatmullRomCurve3[] } {
  const { heads, from = 0.45, spread = 0.2, drop = 0.18, face = 0.5, radius = 0.0026, color = STEM_HIGH } = o;
  const path = addStem(b, [V(0, 0, 0), V(vary(rng, 0, 0.006), length * 0.5, vary(rng, 0, 0.006)), V(0, length, 0)], radius, radius * 0.55, STEM_LOW, color, 6, 8);
  const branches: THREE.CatmullRomCurve3[] = [];
  const turn = rng() * TAU;
  head(alongFrame(V(0, length, 0), V(0, 1, 0.35 * face + 0.1), rng()), 0);
  for (let k = 1; k < heads; k++) {
    const f = k / Math.max(1, heads - 1);
    const yaw = turn + k * GOLDEN;
    const reach = length * spread * Math.sqrt(0.25 + 0.75 * f) * vary(rng, 1, 0.12);
    const start = path.getPointAt(from + (0.82 - from) * (1 - f));
    const end = V(Math.sin(yaw) * reach, length * (1 - drop * f) * vary(rng, 1, 0.03), Math.cos(yaw) * reach);
    const middle = V(end.x * 0.62, start.y + (end.y - start.y) * 0.45, end.z * 0.62);
    const branch = addStem(b, [start, middle, end], radius * 0.6, radius * 0.45, color, color, 5, 5);
    branches.push(branch);
    const out = branch.getTangentAt(1).add(V(Math.sin(yaw) * face, 0, Math.cos(yaw) * face));
    head(alongFrame(end, out, rng() * TAU), k);
  }
  return { path, branches };
}

export interface Spike {
  count: number;
  from?: number;
  to?: number;
  /** Angle away from the stem for the lowest and the highest floret. */
  lean?: readonly [number, number];
  /** More than 1 puts florets in rings around the stem instead of a spiral. */
  ring?: number;
  /** Gathers florets near the tip (>1) or spaces them evenly (1). */
  crowd?: number;
  wild?: number;
}

/** Florets up a tall stem. `f` runs from 0 at the lowest floret to 1 at the tip. */
export function spike(b: MeshBuilder, rng: Rng, path: THREE.CatmullRomCurve3, o: Spike, floret: (frame: THREE.Matrix4, f: number, k: number) => void): void {
  const { count, from = 0.45, to = 1, lean = [1.3, 0.4], ring = 1, crowd = 1, wild = 0.1 } = o;
  const start = rng() * TAU;
  const steps = Math.max(1, Math.ceil(count / ring) - 1);
  for (let k = 0; k < count; k++) {
    const step = Math.floor(k / ring);
    const f = ring > 1 ? step / steps : k / Math.max(1, count - 1);
    const roll = start + (ring > 1 ? ((k % ring) / ring) * TAU + step * (Math.PI / ring) : k * GOLDEN) + vary(rng, 0, wild);
    const t = from + (to - from) * (1 - (1 - f) ** crowd);
    floret(sideFrame(path, Math.min(1, t), roll, lean[0] + (lean[1] - lean[0]) * f + vary(rng, 0, wild)), f, k);
  }
}

/** A straight-ish stem for spikes and branches. `sway` bends its tip sideways. */
export function simpleStem(b: MeshBuilder, rng: Rng, length: number, radius = 0.0028, sway = 0.012, low = STEM_LOW, high = STEM_HIGH, taper = 0.35): THREE.CatmullRomCurve3 {
  return addStem(b, [V(0, 0, 0), V(vary(rng, 0, sway * 0.5), length * 0.5, vary(rng, 0, sway * 0.4)), V(vary(rng, 0, sway), length, vary(rng, 0, sway))], radius, radius * taper, low, high, 6, 10);
}
