import * as THREE from 'three/webgpu';
import { pick } from './focalRound';
import { simpleStem, stemLeaves, type LeafRun } from './growth';
import { createRng, mixColor, shade, vary, type MeshBuilder } from './meshKit';
import { addBead, hex, move } from './petals';
import { addStem, branchPoints, OUTLINES, sideFrame, type LeafOptions } from './plantParts';

/**
 * Most florist greenery is the same thing with different numbers: a woody stem, some side twigs,
 * and one kind of leaf. Each entry in LEAFY below describes one species.
 */
interface LeafyBranch {
  seed: number;
  leaf: { outline: keyof typeof OUTLINES; length: number; width: number } & Partial<Omit<LeafOptions, 'outline' | 'length' | 'width' | 'color' | 'edgeColor' | 'frame'>>;
  color: number;
  edge?: number;
  /** A second leaf color mixed in at random, for silvery or bronzed foliage. */
  second?: number;
  stem?: number;
  radius?: number;
  /** Leaves on the main stem, where they start, and how far they stand away from it. */
  leaves: number;
  from?: number;
  lean?: number;
  pairs?: boolean;
  taper?: number;
  wild?: number;
  twigs?: { count: number; from: number; to: number; lean: number; reach: number; leaves: number; lift?: number };
  /** Cream or lime edge, or freckles. */
  pattern?: { kind: 'edge' | 'spots'; color: number; amount: number };
  beads?: { color: number; radius: number; perTwig: number; stretch?: number };
  /** Height of the main stem compared with the plant's length. */
  tall?: number;
  sway?: number;
}

const LEAFY: Readonly<Record<string, LeafyBranch>> = {
  'baby-eucalyptus': { seed: 1, leaf: { outline: 'coin', length: 0.015, width: 0.0145, bend: 0.2, fold: 0.1, across: 2, along: 5, vein: 0.2 }, color: 0x6f978a, second: 0xb4cfc6, stem: 0x9a7a62, leaves: 44, from: 0.3, lean: 1.1, pairs: true, taper: 0.45, twigs: { count: 6, from: 0.3, to: 0.62, lean: 0.42, reach: 0.56, leaves: 28, lift: 0.5 }, tall: 1.2 },
  'seeded-eucalyptus': { seed: 2, leaf: { outline: 'ovate', length: 0.05, width: 0.028, bend: 0.5, fold: 0.15, vein: 0.4 }, color: 0x5f8a6c, second: 0x93b79c, stem: 0x8a7a52, leaves: 13, from: 0.35, lean: 1.0, taper: 0.6, twigs: { count: 5, from: 0.36, to: 0.75, lean: 0.75, reach: 0.42, leaves: 6 }, beads: { color: 0xa9bf8a, radius: 0.0026, perTwig: 34 }, tall: 1.12 },
  'willow-eucalyptus': { seed: 3, leaf: { outline: 'lance', length: 0.082, width: 0.0115, bend: 1.5, fold: 0.15, across: 2, along: 8, vein: 0.35 }, color: 0x6a9079, second: 0xa3bda6, stem: 0xa08a6a, leaves: 20, from: 0.3, lean: 0.95, taper: 0.7, twigs: { count: 4, from: 0.36, to: 0.7, lean: 0.6, reach: 0.5, leaves: 10 }, tall: 1.15 },
  'parvifolia-eucalyptus': { seed: 4, leaf: { outline: 'lance', length: 0.021, width: 0.0068, bend: 0.3, across: 2, along: 4, vein: 0.2 }, color: 0x55765a, second: 0x7f9a72, stem: 0x8a5f48, leaves: 38, from: 0.28, lean: 0.8, pairs: true, taper: 0.6, twigs: { count: 9, from: 0.26, to: 0.78, lean: 0.62, reach: 0.44, leaves: 24 }, tall: 1.12 },
  'gunnii-eucalyptus': { seed: 5, leaf: { outline: 'ovate', length: 0.031, width: 0.0125, bend: 0.2, across: 2, along: 5, vein: 0.3 }, color: 0x5c8069, second: 0x9dba9c, stem: 0x9a7a5a, leaves: 26, from: 0.3, lean: 0.75, taper: 0.6, twigs: { count: 6, from: 0.3, to: 0.7, lean: 0.45, reach: 0.5, leaves: 16, lift: 0.5 }, tall: 1.2 },
  'france-bleu-eucalyptus': { seed: 6, leaf: { outline: 'coin', length: 0.0125, width: 0.0095, bend: 0.2, across: 2, along: 4, vein: 0 }, color: 0x56786e, second: 0x86a79c, stem: 0x7a5a4c, leaves: 40, from: 0.35, lean: 0.9, taper: 0.6, twigs: { count: 12, from: 0.34, to: 0.85, lean: 0.75, reach: 0.34, leaves: 24 }, tall: 1.05 },
  'israeli-ruscus': { seed: 10, leaf: { outline: 'ovate', length: 0.058, width: 0.03, bend: 0.25, fold: 0.2, vein: 0.6 }, color: 0x2f6b30, edge: 0x4f8f44, leaves: 17, from: 0.28, lean: 0.8, taper: 0.7, twigs: { count: 2, from: 0.34, to: 0.48, lean: 0.5, reach: 0.5, leaves: 8 }, tall: 1.12 },
  'italian-ruscus': { seed: 11, leaf: { outline: 'lance', length: 0.034, width: 0.0115, bend: 0.4, fold: 0.15, across: 2, along: 6, vein: 0.3 }, color: 0x2c6232, edge: 0x4a8a48, leaves: 34, from: 0.2, lean: 1.0, taper: 0.7, twigs: { count: 7, from: 0.26, to: 0.78, lean: 0.7, reach: 0.34, leaves: 13 }, tall: 1.25, sway: 0.05 },
  pittosporum: { seed: 12, leaf: { outline: 'spoon', length: 0.05, width: 0.019, bend: 0.6, fold: 0.1, vein: 0.6 }, color: 0x3f7f35, edge: 0x6ba84e, stem: 0x7a6a4a, leaves: 12, from: 0.4, lean: 0.9, twigs: { count: 5, from: 0.4, to: 0.75, lean: 0.6, reach: 0.36, leaves: 11 }, tall: 1.0 },
  'variegated-pittosporum': { seed: 13, leaf: { outline: 'spoon', length: 0.046, width: 0.0185, bend: 0.6, fold: 0.1, across: 6, vein: 0.3 }, color: 0x5b8f4a, pattern: { kind: 'edge', color: 0xf0ecc2, amount: 0.72 }, stem: 0x7a6a4a, leaves: 11, from: 0.4, lean: 0.9, twigs: { count: 5, from: 0.4, to: 0.75, lean: 0.6, reach: 0.36, leaves: 10 }, tall: 1.0 },
  'silver-queen-pittosporum': { seed: 14, leaf: { outline: 'ovate', length: 0.024, width: 0.0135, bend: 0.3, ripple: 0.06, across: 4, along: 6, vein: 0.2 }, color: 0x8fa877, pattern: { kind: 'edge', color: 0xf4f0dc, amount: 0.7 }, stem: 0x4a3a34, leaves: 20, from: 0.35, lean: 0.9, twigs: { count: 7, from: 0.34, to: 0.8, lean: 0.7, reach: 0.38, leaves: 13 }, tall: 1.05 },
  podocarpus: { seed: 15, leaf: { outline: 'needle', length: 0.072, width: 0.0062, bend: 0.75, fold: 0.1, across: 2, along: 6, vein: 0.6 }, color: 0x2f6a34, second: 0x5c9a48, stem: 0x6f7a42, leaves: 52, from: 0.24, lean: 0.8, taper: 0.7, twigs: { count: 3, from: 0.32, to: 0.6, lean: 0.75, reach: 0.46, leaves: 28 }, tall: 1.05 },
  cocculus: { seed: 16, leaf: { outline: 'lance', length: 0.08, width: 0.027, bend: 0.45, fold: 0.2, vein: 1 }, color: 0x2a5f2c, edge: 0x4a8a3f, leaves: 13, from: 0.3, lean: 0.7, taper: 0.75, twigs: { count: 2, from: 0.36, to: 0.5, lean: 0.6, reach: 0.44, leaves: 7 }, tall: 1.08 },
  nagi: { seed: 17, leaf: { outline: 'ovate', length: 0.047, width: 0.019, bend: 0.3, fold: 0.15, vein: 0.5 }, color: 0x2b6336, edge: 0x4d9150, leaves: 18, from: 0.28, lean: 1.0, pairs: true, taper: 0.6, twigs: { count: 5, from: 0.3, to: 0.7, lean: 0.8, reach: 0.38, leaves: 10 }, tall: 1.05 },
  brillantina: { seed: 18, leaf: { outline: 'spoon', length: 0.034, width: 0.0185, bend: 0.4, fold: 0.15, vein: 0.5 }, color: 0x4f9a3a, edge: 0x8cc45a, leaves: 18, from: 0.36, lean: 0.8, pairs: true, taper: 0.7, twigs: { count: 6, from: 0.34, to: 0.72, lean: 0.5, reach: 0.4, leaves: 10 }, tall: 1.08 },
  salal: { seed: 19, leaf: { outline: 'ovate', length: 0.07, width: 0.046, bend: 0.5, fold: 0.15, teeth: 0.03, vein: 1 }, color: 0x3a7530, edge: 0x659c48, stem: 0x8a5a48, leaves: 12, from: 0.38, lean: 1.0, taper: 0.8, twigs: { count: 3, from: 0.4, to: 0.62, lean: 0.7, reach: 0.34, leaves: 6 }, tall: 1.0 },
  olive: { seed: 20, leaf: { outline: 'lance', length: 0.046, width: 0.0092, bend: 0.3, across: 2, along: 5, vein: 0.4 }, color: 0x6f8a52, second: 0xb9c6a4, stem: 0x948a72, leaves: 28, from: 0.26, lean: 0.75, pairs: true, taper: 0.65, twigs: { count: 5, from: 0.3, to: 0.7, lean: 0.6, reach: 0.44, leaves: 14 }, beads: { color: 0x5f7a34, radius: 0.0042, perTwig: 2, stretch: 2.8 }, tall: 1.15 },
  huckleberry: { seed: 21, leaf: { outline: 'ovate', length: 0.026, width: 0.0145, bend: 0.2, fold: 0.15, across: 2, along: 5, vein: 0.5 }, color: 0x2f6f33, second: 0x4f8f42, stem: 0x7a4f3a, leaves: 24, from: 0.28, lean: 1.0, taper: 0.7, twigs: { count: 9, from: 0.28, to: 0.82, lean: 0.8, reach: 0.4, leaves: 14 }, tall: 1.08 },
  myrtle: { seed: 22, leaf: { outline: 'ovate', length: 0.027, width: 0.0115, bend: 0.1, fold: 0.3, across: 2, along: 4, vein: 0.5 }, color: 0x3b7a38, edge: 0x66a04e, stem: 0x7d6a48, leaves: 44, from: 0.24, lean: 0.5, pairs: true, taper: 0.6, twigs: { count: 6, from: 0.28, to: 0.62, lean: 0.35, reach: 0.52, leaves: 24, lift: 0.5 }, tall: 1.2 },
  hebe: { seed: 23, leaf: { outline: 'spoon', length: 0.027, width: 0.0125, bend: 0.25, fold: 0.2, across: 2, along: 5, vein: 0.4 }, color: 0x2d5f2f, edge: 0x4f8a3c, leaves: 30, from: 0.4, lean: 0.75, pairs: true, taper: 0.8, twigs: { count: 7, from: 0.4, to: 0.8, lean: 0.6, reach: 0.34, leaves: 18 }, tall: 0.98 },
  ligustrum: { seed: 24, leaf: { outline: 'ovate', length: 0.048, width: 0.026, bend: 0.4, fold: 0.25, vein: 0.5 }, color: 0x225a2b, edge: 0x3d8240, stem: 0x7a6a4a, leaves: 18, from: 0.34, lean: 0.9, pairs: true, twigs: { count: 4, from: 0.36, to: 0.7, lean: 0.65, reach: 0.4, leaves: 10 }, tall: 1.06 },
  photinia: { seed: 25, leaf: { outline: 'lance', length: 0.056, width: 0.021, bend: 0.4, fold: 0.25, teeth: 0.05, vein: 0.5 }, color: 0x8a2a28, second: 0x5c5a2a, stem: 0x7a3a30, leaves: 14, from: 0.36, lean: 0.8, twigs: { count: 5, from: 0.38, to: 0.75, lean: 0.6, reach: 0.36, leaves: 9 }, tall: 1.04 },
  croton: { seed: 26, leaf: { outline: 'lance', length: 0.07, width: 0.03, bend: 0.5, fold: 0.15, across: 8, along: 14, vein: 0.3 }, color: 0x2a5a26, pattern: { kind: 'spots', color: 0xf0d43a, amount: 0.3 }, leaves: 15, from: 0.42, lean: 0.9, tall: 1.0 },
  'feather-acacia': { seed: 27, leaf: { outline: 'needle', length: 0.018, width: 0.0046, bend: 0.2, across: 2, along: 3, vein: 0 }, color: 0x55807c, second: 0x8aaeaa, stem: 0x7f9088, leaves: 60, from: 0.3, lean: 0.85, pairs: true, taper: 0.8, twigs: { count: 11, from: 0.26, to: 0.88, lean: 0.85, reach: 0.3, leaves: 46 }, tall: 1.12 },
};

function beadCluster(b: MeshBuilder, rng: () => number, path: THREE.CatmullRomCurve3, spec: NonNullable<LeafyBranch['beads']>, stem: THREE.Color): void {
  for (let k = 0; k < spec.perTwig; k++) {
    const t = spec.perTwig > 6 ? 0.55 + 0.45 * (k / spec.perTwig) : vary(rng, 0.6, 0.25);
    const frame = sideFrame(path, t, k * 2.4 + rng(), vary(rng, 1.0, 0.5));
    const reach = vary(rng, 0.0105, 0.005);
    addStem(b, [0, 0.5, 1].map((s) => new THREE.Vector3(0, reach * s, 0).applyMatrix4(frame)), 0.0004, 0.0004, stem, stem, 3, 1);
    addBead(b, move(frame, 0, reach, 0), spec.radius * vary(rng, 1, 0.2), shade(hex(spec.color), vary(rng, 1, 0.12)), spec.stretch ?? 2, 5);
  }
}

function buildLeafy(b: MeshBuilder, length: number, variant: number, o: LeafyBranch): void {
  const rng = createRng(2000 + o.seed * 10 + variant);
  const color = hex(o.color);
  const stem = hex(o.stem ?? 0x5f8a42);
  const radius = o.radius ?? 0.0025;
  const main = simpleStem(b, rng, length * (o.tall ?? 1.1), radius, o.sway ?? 0.018, shade(stem, 0.85), stem);
  const marks = o.pattern ? hex(o.pattern.color) : color;
  const paint = o.pattern
    ? (u: number, v: number) => {
        const { kind, amount } = o.pattern!;
        if (kind === 'spots') return rng() < amount ? marks : shade(color, 0.9 + v * 0.2);
        return mixColor(color, marks, Math.abs(u) > amount - 0.12 ? 1 : 0);
      }
    : undefined;
  const run = (path: THREE.CatmullRomCurve3, count: number, from: number): void => {
    const base: LeafRun = {
      count, from, to: 1, lean: o.lean ?? 0.8, pairs: o.pairs ?? false, taper: o.taper ?? 0.8, wild: o.wild ?? 0.22,
      leaf: { ...o.leaf, outline: OUTLINES[o.leaf.outline], color, edgeColor: hex(o.edge ?? o.color).multiplyScalar(o.edge ? 1 : 1.15), ...(paint ? { paint } : {}) },
    };
    if (o.second === undefined) return stemLeaves(b, rng, path, base);
    // Two passes in two tones, the second set slotted between the first.
    const other = hex(o.second);
    const half = Math.ceil(count / 2);
    stemLeaves(b, rng, path, { ...base, count: half });
    stemLeaves(b, rng, path, { ...base, count: count - half, from: from + 0.5 / count, leaf: { ...base.leaf, color: mixColor(color, other, pick([0.8, 0.65, 0.95, 0.75], variant)), edgeColor: other } });
    return undefined;
  };
  run(main, o.leaves, o.from ?? 0.3);
  const t = o.twigs;
  for (let k = 0; t && k < t.count; k++) {
    const at = t.from + ((t.to - t.from) * k) / Math.max(1, t.count - 1);
    const reach = length * t.reach * vary(rng, 1 - (k / t.count) * 0.3, 0.08);
    const path = addStem(b, branchPoints(main, at, k * 2.4 + vary(rng, 0, 0.3), t.lean * vary(rng, 1, 0.12), reach, t.lift ?? 0.35), radius * 0.55, radius * 0.25, stem, stem, 4, 5);
    run(path, t.leaves, 0.2);
    if (o.beads) beadCluster(b, rng, path, o.beads, stem);
  }
  if (o.beads) beadCluster(b, rng, main, o.beads, stem);
}

/** Builders for every species in LEAFY, by flower id. */
export const LEAFY_BUILDERS = Object.fromEntries(
  Object.entries(LEAFY).map(([id, spec]) => [id, (b: MeshBuilder, length: number, variant: number) => buildLeafy(b, length, variant, spec)]),
);
