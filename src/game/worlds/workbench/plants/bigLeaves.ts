import * as THREE from 'three/webgpu';
import { createRng, curve, growFrame, mixColor, shade, vary, type MeshBuilder, type Rng } from './meshKit';
import { hex, TAU, V } from './petals';
import { addLeaf, addStem, OUTLINES, type LeafOptions } from './plantParts';

interface BigLeaf extends Partial<Omit<LeafOptions, 'frame' | 'color' | 'edgeColor' | 'length' | 'width'>> {
  color: number;
  edge: number;
  /** Leaf length and width, as a share of the plant's length. */
  length: number;
  width: number;
  /** Bare stalk below the leaf, as a share of the plant's length. */
  stalk: number;
  count: number;
  /** How far the leaves lean apart, in radians. */
  spread: number;
  stalkRadius?: number;
  stalkColor?: number;
  /** Deep cuts between the veins, like monstera. */
  cuts?: { count: number; depth: number; sweep: number };
  mark?: (rng: Rng, color: THREE.Color, edge: THREE.Color) => (u: number, v: number) => THREE.Color;
}

const PADDLE = curve([0, 0.1], [0.12, 0.55], [0.4, 1], [0.7, 0.92], [0.9, 0.5], [1, 0]);
const SWORD = curve([0, 0.45], [0.2, 0.8], [0.5, 1], [0.8, 0.7], [1, 0]);

/** One or a few big leaves on stalks. `n` keeps every species' random numbers apart. */
const BIG: Readonly<Record<string, BigLeaf>> = {
  aspidistra: { color: 0x2d6a34, edge: 0x4d9048, length: 0.86, width: 0.25, stalk: 0.3, count: 1, spread: 0.05, outline: OUTLINES.lance, bend: 0.55, fold: 0.2, ripple: 0.015, across: 8, along: 18, vein: 0.25, mark: stripes(0.94, 9) },
  'banana-leaf': { color: 0x2c7232, edge: 0x5fa548, length: 0.95, width: 0.36, stalk: 0.22, count: 1, spread: 0.04, stalkRadius: 0.0038, stalkColor: 0x9cbc5c, outline: PADDLE, bend: 0.5, fold: 0.22, ripple: 0.02, across: 8, along: 20, vein: 1 },
  cordyline: { color: 0x2b6532, edge: 0x5b9a48, length: 0.82, width: 0.2, stalk: 0.2, count: 3, spread: 0.2, outline: OUTLINES.lance, bend: 0.5, fold: 0.35, across: 6, along: 14, vein: 0.5 },
  alocasia: { color: 0x2c5c38, edge: 0x4b8250, length: 0.66, width: 0.52, stalk: 0.62, count: 1, spread: 0.05, stalkRadius: 0.0034, outline: OUTLINES.heart, lobe: 0.36, bend: 0.5, fold: -0.12, ripple: 0.02, across: 12, along: 18, vein: 1.2 },
  'lemon-philodendron': { color: 0xc3d43c, edge: 0xdfe96a, length: 0.66, width: 0.3, stalk: 0.45, count: 2, spread: 0.3, outline: OUTLINES.ovate, lobe: 0.06, bend: 0.5, fold: 0.15, across: 6, along: 14, vein: 0.7 },
  dieffenbachia: { color: 0x2d6a34, edge: 0x3f8040, length: 0.62, width: 0.3, stalk: 0.45, count: 2, spread: 0.3, outline: OUTLINES.ovate, bend: 0.45, fold: 0.15, across: 12, along: 22, vein: 0.4, mark: (rng, color) => (u) => (rng() < 0.3 && Math.abs(u) < 0.85 ? hex(0xe6ebb4) : shade(color, vary(rng, 1, 0.08))) },
  'lemon-dieffenbachia': { color: 0xcfdf52, edge: 0x2f6f34, length: 0.64, width: 0.34, stalk: 0.45, count: 2, spread: 0.3, outline: OUTLINES.ovate, bend: 0.45, fold: 0.12, across: 12, along: 16, vein: 0.3, mark: (rng, color, edge) => (u, v) => (Math.abs(u) > 0.82 || Math.abs(u) < 0.05 || v > 0.95 ? edge : shade(color, vary(rng, 1, 0.07))) },
  'snake-plant': { color: 0x6f9a6c, edge: 0x2f5a3c, length: 1.0, width: 0.1, stalk: 0.06, count: 3, spread: 0.14, outline: SWORD, bend: 0.1, fold: 0.4, across: 4, along: 40, vein: 0, mark: (rng, color, edge) => (u, v) => mixColor(color, edge, Math.sin(v * 62 + Math.sin(u * 4 + v * 9) * 1.4) * 0.6 + vary(rng, 0.35, 0.15)) },
  monstera: { color: 0x27652f, edge: 0x3f8640, length: 0.64, width: 0.62, stalk: 0.56, count: 1, spread: 0.05, stalkRadius: 0.0032, outline: curve([0, 0.72], [0.2, 1], [0.45, 0.94], [0.75, 0.62], [1, 0]), lobe: 0.28, bend: 0.45, fold: -0.1, cuts: { count: 6, depth: 0.64, sweep: 0.26 }, vein: 0.4 },
  'philodendron-xantal': { color: 0x2b6a33, edge: 0x4a8d42, length: 0.7, width: 0.62, stalk: 0.48, count: 1, spread: 0.05, outline: curve([0, 0.7], [0.2, 1], [0.5, 0.86], [0.8, 0.5], [1, 0]), lobe: 0.16, bend: 0.5, fold: 0.12, cuts: { count: 9, depth: 0.86, sweep: 0.38 }, vein: 0.3 },
  'philodendron-xanadu': { color: 0x2f7236, edge: 0x559a48, length: 0.56, width: 0.3, stalk: 0.42, count: 3, spread: 0.36, outline: curve([0, 0.5], [0.25, 1], [0.6, 0.85], [0.85, 0.5], [1, 0]), lobe: 0.06, bend: 0.5, fold: 0.15, cuts: { count: 7, depth: 0.6, sweep: 0.26 }, vein: 0.3 },
};

function stripes(dark: number, count: number): NonNullable<BigLeaf['mark']> {
  return (_rng, color, edge) => (u, v) => shade(mixColor(color, edge, u * u * 0.5 + v * 0.25), Math.sin(u * count) > 0 ? 1 : dark);
}

/** Like addLeaf, but with notches cut from the edge toward the middle. */
function addCutLeaf(b: MeshBuilder, frame: THREE.Matrix4, length: number, width: number, o: BigLeaf): void {
  const { count, depth, sweep } = o.cuts!;
  const { outline = PADDLE, bend = 0.5, fold = 0.1, lobe = 0, vein = 0.4 } = o;
  const color = hex(o.color);
  const edge = hex(o.edge);
  const place = [0.02, 0.3, 0.66, 0.86];
  b.sheet(
    8,
    count * 4,
    (u, _v, _i, j) => {
      const group = Math.floor(j / 4);
      const part = j % 4;
      const v = j === count * 4 ? 1 : (group + place[part]!) / count;
      const notch = part === 3 && v < 0.94 ? 1 - depth : part === 1 ? 1 : 0.93;
      const half = (width / 2) * outline(v) * notch;
      const across = Math.abs(u);
      const s = (v + sweep * across * notch * (1.15 - v)) * length - lobe * length * Math.sin(Math.PI * across * 0.85) * (1 - v) ** 3;
      const a = (s / length) * bend;
      const lift = -across * half * fold;
      return {
        p: V(u * half, (Math.sin(a) * length) / bend - Math.sin(a) * lift, ((1 - Math.cos(a)) * length) / bend + Math.cos(a) * lift),
        c: mixColor(color, edge, across * 0.5 + v * 0.25),
      };
    },
    { frame, vein },
  );
}

function buildBigLeaf(b: MeshBuilder, length: number, variant: number, o: BigLeaf, seed: number): void {
  const rng = createRng(3000 + seed * 10 + variant);
  const color = hex(o.color);
  const edge = hex(o.edge);
  const stalkColor = hex(o.stalkColor ?? 0x6a9a48);
  for (let k = 0; k < o.count; k++) {
    const yaw = (k / o.count) * TAU + vary(rng, 0.2, 0.3);
    const lean = o.spread * (k === 0 && o.count > 1 ? 0.35 : 1) + vary(rng, 0, 0.04);
    const size = vary(rng, 1 - k * 0.07, 0.04);
    const root = growFrame(V(0, 0, 0), yaw, lean);
    const tall = length * o.stalk * size;
    const r = o.stalkRadius ?? 0.0028;
    addStem(b, [V(0, 0, 0), V(0, tall * 0.5, vary(rng, 0, 0.004)), V(0, tall, 0)].map((p) => p.applyMatrix4(root)), r, r * 0.75, stalkColor, stalkColor, 6, 5);
    // One big leaf shows its face to the room; several fan out around the middle.
    const blade = root.clone().multiply(growFrame(V(0, tall, 0), o.count === 1 ? -yaw : 0, o.count === 1 ? -0.42 : 0.05));
    const leafLength = length * o.length * size;
    const leafWidth = length * o.width * size;
    if (o.cuts) addCutLeaf(b, blade, leafLength, leafWidth, o);
    else {
      const { color: _c, edge: _e, mark, stalk: _s, count: _n, spread: _p, ...leaf } = o;
      addLeaf(b, { ...leaf, frame: blade, length: leafLength, width: leafWidth, outline: o.outline ?? PADDLE, color, edgeColor: edge, ...(mark ? { paint: mark(rng, color, edge) } : {}) });
    }
  }
}

/** Builders for every species in BIG, by flower id. */
export const BIG_LEAF_BUILDERS = Object.fromEntries(
  Object.entries(BIG).map(([id, spec], seed) => [id, (b: MeshBuilder, length: number, variant: number) => buildBigLeaf(b, length, variant, spec, seed)]),
);
