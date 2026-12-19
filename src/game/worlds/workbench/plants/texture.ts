import * as THREE from 'three/webgpu';
import { simpleStem, spike, spray, stemLeaves } from './growth';
import { addSeedRope } from './lineFlowers';
import { createRng, curve, growFrame, mixColor, shade, vary, type MeshBuilder } from './meshKit';
import { addBead, addPetal, addRing, GOLDEN, hex, move, PETALS, TAU, V } from './petals';
import { addBud, addLeaf, addStem, branchPoints, OUTLINES, sideFrame } from './plantParts';

const BUD = curve([0, 0.45], [0.5, 1], [1, 0.12]);

// --- Hypericum, privet and doll-cluster eucalyptus: berries -----------------------------------

const HYPERICUM = [0x9ccc3c, 0xd2334a, 0xf0a58c, 0xf4e4b0] as const;

export function buildHypericum(b: MeshBuilder, length: number, variant: number): void {
  const rng = createRng(5000 + variant);
  const berry = hex(HYPERICUM[variant % HYPERICUM.length]!);
  const leaf = { length: 0.036, width: 0.017, outline: OUTLINES.ovate, color: hex(0x4f8f3a), edgeColor: hex(0x7fb557), bend: 0.4, across: 2, along: 5, vein: 0.5 };
  const { path, branches } = spray(b, rng, length, { heads: 11, from: 0.45, spread: 0.18, drop: 0.26, face: 0.2, radius: 0.0024 }, (frame) => {
    addRing(b, rng, frame, { count: 5, length: 0.0115, width: 0.0075, outline: PETALS.pointed, base: hex(0x6fa348), tip: hex(0x9ac866), lean: 1.0, bend: -0.3, across: 2, along: 3 });
    addBud(b, move(frame, 0, 0.002, 0), 0.0155, 0.0063, curve([0, 0.6], [0.35, 1], [0.7, 0.86], [0.95, 0.3], [1, 0.06]), shade(berry, 0.85), shade(berry, 1.08), 8, 6);
  });
  stemLeaves(b, rng, path, { count: 10, from: 0.3, to: 0.85, pairs: true, lean: 0.8, leaf });
  for (const stem of branches) stemLeaves(b, rng, stem, { count: 3, from: 0.35, to: 0.8, pairs: true, lean: 0.8, leaf });
}

export function buildPrivetBerry(b: MeshBuilder, length: number, variant: number): void {
  const rng = createRng(5010 + variant);
  const green = hex(0x6f9c46);
  const { path } = spray(b, rng, length * 0.9, { heads: 7, from: 0.42, spread: 0.2, drop: 0.25, face: 0, radius: 0.0026, color: green }, (frame) => {
    // Each head is a loose pyramid of small round berries.
    const axis = addStem(b, [0, 0.5, 1].map((s) => V(0, s * 0.036, 0).applyMatrix4(frame)), 0.0007, 0.0005, green, green, 3, 2);
    spike(b, rng, axis, { count: 30, from: 0.05, lean: [1.3, 0.4], wild: 0.3 }, (f, at) => addBead(b, move(f, 0, 0.013 * (1.1 - at), 0), vary(rng, 0.0031, 0.0005), shade(hex(0x7fae4a), vary(rng, 1, 0.12)), 1.9, 5));
  });
  stemLeaves(b, rng, path, { count: 12, from: 0.28, to: 0.8, pairs: true, lean: 0.9, leaf: { length: 0.044, width: 0.02, outline: OUTLINES.ovate, color: hex(0x2f6f30), edgeColor: hex(0x4f9242), bend: 0.4, across: 2, along: 6, vein: 0.5 } });
}

export function buildDollCluster(b: MeshBuilder, length: number, variant: number): void {
  const rng = createRng(5020 + variant);
  const bark = hex(0x8a6a4a);
  const { path, branches } = spray(b, rng, length * 1.05, { heads: 9, from: 0.4, spread: 0.2, drop: 0.3, face: 0, radius: 0.0028, color: bark }, () => undefined);
  for (const stem of [path, ...branches]) {
    for (let k = 0; k < 6; k++) {
      const hub = sideFrame(stem, 0.48 + k * 0.1, k * GOLDEN, 1.1);
      for (let n = 0; n < 7; n++) {
        const f = hub.clone().multiply(growFrame(V(0, 0.003, 0), n * GOLDEN, 0.15 + n * 0.14));
        addBud(b, f, vary(rng, 0.0105, 0.002), 0.0021, curve([0, 0.3], [0.55, 1], [0.75, 0.9], [1, 0.1]), hex(0x9aae62), shade(hex(0xc9d47a), vary(rng, 1, 0.1)), 4, 3);
      }
    }
  }
}

// --- Bupleurum and pennycress: see-through clouds of green ------------------------------------

export function buildBupleurum(b: MeshBuilder, length: number, variant: number): void {
  const rng = createRng(5030 + variant);
  const lime = hex(0xa3c446);
  const leaf = { length: 0.021, width: 0.019, outline: OUTLINES.coin, color: hex(0x86b044), edgeColor: hex(0xb6d063), bend: 0.3, across: 2, along: 4, vein: 0.3 };
  const { path, branches } = spray(b, rng, length, { heads: 13, from: 0.3, spread: 0.24, drop: 0.38, face: 0.3, radius: 0.0022, color: hex(0x9aba55) }, (frame) => {
    // A saucer of round bracts holding a tuft of tiny yellow flowers.
    for (let k = 0; k < 5; k++) addLeaf(b, { ...leaf, frame: frame.clone().multiply(growFrame(V(0, 0, 0), (k / 5) * TAU, 1.15)), length: 0.0165, width: 0.0135, color: lime, edgeColor: shade(lime, 1.15), bend: -0.2 });
    for (let k = 0; k < 11; k++) addBead(b, frame.clone().multiply(growFrame(V(0, 0, 0), k * GOLDEN, 0.12 * Math.sqrt(k))).multiply(new THREE.Matrix4().makeTranslation(0, 0.006, 0)), 0.0014, hex(0xe2cf3a), 1.8, 4);
  });
  for (const stem of [path, ...branches]) stemLeaves(b, rng, stem, { count: 5, from: 0.25, to: 0.88, lean: 1.0, leaf });
}

export function buildPennycress(b: MeshBuilder, length: number, variant: number): void {
  const rng = createRng(5040 + variant);
  const green = hex(0x8db552);
  const { path, branches } = spray(b, rng, length * 1.05, { heads: 12, from: 0.3, spread: 0.2, drop: 0.32, face: 0, radius: 0.0019, color: green }, () => undefined);
  for (const stem of [path, ...branches]) {
    // Flat, coin-like seed pods on threads.
    spike(b, rng, stem, { count: 23, from: 0.4, lean: [1.2, 0.5], wild: 0.25 }, (frame, f) => {
      const reach = 0.0105 * (1.15 - f * 0.6);
      addBud(b, frame, reach, 0.0003, () => 1, green, green, 3, 1);
      addPetal(b, move(frame, 0, reach * 0.9, 0), { length: 0.0062, width: 0.0054, base: hex(0x8fb84f), tip: hex(0xc3d87f), bend: 0.2, cup: 0.5, across: 2, along: 3 });
    });
  }
}

// --- Rumex and hanging amaranthus: ropes of seed ----------------------------------------------

export function buildRumex(b: MeshBuilder, length: number, variant: number): void {
  const rng = createRng(5050 + variant);
  const color = hex(0x7fa83e);
  const main = simpleStem(b, rng, length * 1.16, 0.0028, 0.03, hex(0x5f8a3a), color);
  addSeedRope(b, rng, main, { count: 260, from: 0.42, radius: 0.0135, seed: 0.0022, color, tip: hex(0xa9c65a) });
  for (let k = 0; k < 6; k++) {
    const arm = addStem(b, branchPoints(main, 0.38 + k * 0.07, k * GOLDEN, 0.42, length * (0.44 - k * 0.03), 0.35), 0.0011, 0.0006, color, color, 4, 4);
    addSeedRope(b, rng, arm, { count: 80, from: 0.15, radius: 0.0095, seed: 0.002, color, tip: hex(0xa9c65a) });
  }
}

const HANGING = [0x9dbb3f, 0x9c2440, 0xc07a58, 0x86a83a] as const;

export function buildHangingAmaranthus(b: MeshBuilder, length: number, variant: number): void {
  const rng = createRng(5060 + variant);
  const color = hex(HANGING[variant % HANGING.length]!);
  const green = hex(0x8aa04a);
  const main = addStem(b, [V(0, 0, 0), V(0, length * 0.5, -0.004), V(0, length * 0.86, 0)], 0.0032, 0.002, hex(0x6f8f42), green, 6, 6);
  for (let k = 0; k < 6; k++) {
    // Each tassel climbs a little, tips over and hangs past the rim of the vase.
    const yaw = k * GOLDEN + vary(rng, 0, 0.3);
    const out = length * vary(rng, 0.26 + (k % 3) * 0.06, 0.03);
    const start = main.getPointAt(0.82 + (k % 3) * 0.09);
    const fall = length * vary(rng, 0.62 - k * 0.04, 0.05);
    const at = (r: number, y: number) => V(Math.sin(yaw) * r, y, Math.cos(yaw) * r);
    const top = length * (1.0 - k * 0.02);
    const tassel = addStem(b, [start, at(out * 0.45, top), at(out * 0.9, top - length * 0.1), at(out * 1.05, top - fall * 0.6), at(out, top - fall)], 0.0014, 0.0007, green, color, 4, 12);
    addSeedRope(b, rng, tassel, { count: 118, from: 0.16, radius: 0.0072, seed: 0.0024, color, tip: shade(color, 1.15) });
  }
  stemLeaves(b, rng, main, { count: 6, from: 0.4, to: 0.9, lean: 0.9, leaf: { length: 0.052, width: 0.022, outline: OUTLINES.lance, color: hex(0x5f9440), bend: 0.7, across: 2, along: 6 } });
}

// --- Scabiosa pods and kangaroo paw -----------------------------------------------------------

export function buildScabiosaPod(b: MeshBuilder, length: number, variant: number): void {
  const rng = createRng(5070 + variant);
  const paper = hex(0xc9b98a);
  const { path } = spray(b, rng, length - 0.01, { heads: 3, from: 0.4, spread: 0.18, drop: 0.2, face: 0.3, radius: 0.0021 }, (frame, k) => {
    const size = k === 0 ? 1 : 0.85;
    const ball = move(frame, 0, 0.016 * size, 0);
    for (let n = 0; n < 62; n++) {
      const lean = Math.acos(1 - 2 * ((n + 0.5) / 62));
      const cup = ball.clone().multiply(growFrame(V(0, 0, 0), n * GOLDEN, lean));
      // Little parchment cups, each with a dark star in it.
      b.sheet(6, 1, (u, v) => ({ p: V(Math.cos(u * Math.PI) * 0.0048 * size * (0.3 + 0.7 * v), size * (0.0075 + 0.0075 * v), Math.sin(u * Math.PI) * 0.0048 * size * (0.3 + 0.7 * v)), c: shade(mixColor(hex(0x8a7a4a), paper, v), vary(rng, 1, 0.08)) }), { frame: cup, wrap: true });
      for (let s = 0; s < 4; s++) addBud(b, move(cup, 0, 0.0095 * size, 0).multiply(growFrame(V(0, 0, 0), (s / 4) * TAU, 0.6)), 0.0052 * size, 0.0004, () => 1, hex(0x4a3524), hex(0x6a4a30), 3, 1);
    }
  });
  stemLeaves(b, rng, path, { count: 4, from: 0.25, to: 0.5, pairs: true, lean: 0.7, leaf: { length: 0.045, width: 0.009, outline: OUTLINES.lance, color: hex(0x7a9a56), teeth: 0.35, across: 2, along: 8, vein: 0.3 } });
}

const KANGAROO = [[0xa9c04a, 0xd5de8a], [0xc23a2c, 0x6f8f3a], [0xf0a52c, 0xf6cf6a], [0xe0708a, 0xf0b7a0]] as const;

export function buildKangarooPaw(b: MeshBuilder, length: number, variant: number): void {
  const rng = createRng(5080 + variant);
  const [base, tip] = KANGAROO[variant % KANGAROO.length]!;
  const { path } = spray(b, rng, length * 0.9, { heads: 6, from: 0.5, spread: 0.2, drop: 0.2, face: 0.2, radius: 0.0025, color: hex(0x8a5a4a) }, (frame) => {
    // Velvety tubes fanned like a paw, each ending in small claws.
    for (let k = 0; k < 7; k++) {
      const tube = frame.clone().multiply(growFrame(V(0, 0, 0), k * GOLDEN, 0.25 + (k % 3) * 0.25));
      const size = vary(rng, 0.032, 0.004);
      addBud(b, tube, size, 0.0038, curve([0, 0.5], [0.5, 0.9], [0.85, 1], [1, 0.85]), hex(base), mixColor(hex(base), hex(tip), 0.5), 6, 4);
      addRing(b, rng, move(tube, 0, size * 0.96, 0), { count: 6, length: 0.0105, width: 0.0034, outline: PETALS.pointed, base: hex(tip), tip: hex(tip), lean: 0.6, bend: 1.2, radius: 0.0028, across: 2, along: 2 });
    }
  });
  stemLeaves(b, rng, path, { count: 3, from: 0.1, to: 0.3, lean: 0.3, leaf: { length: length * 0.42, width: 0.008, outline: OUTLINES.blade, color: hex(0x5f8f45), bend: 0.4, across: 2, along: 6, vein: 0 } });
}

// --- Smilax, schefflera and succulents --------------------------------------------------------

export function buildSmilax(b: MeshBuilder, length: number, variant: number): void {
  const rng = createRng(5090 + variant);
  const green = hex(0x7fae45);
  const main = addStem(b, [V(0, 0, 0), V(0.003, length * 0.5, 0), V(0, length * 0.98, 0.01)], 0.0018, 0.0011, hex(0x5f8f3a), green, 5, 6);
  const leaf = { length: 0.022, width: 0.013, outline: OUTLINES.ovate, color: hex(0x6fa83a), edgeColor: hex(0xa9d06a), bend: 0.3, across: 2, along: 4, vein: 0.4 };
  stemLeaves(b, rng, main, { count: 24, from: 0.35, to: 1, lean: 1.0, wild: 0.4, leaf });
  for (let k = 0; k < 8; k++) {
    // Vines spill over the rim and wander as they hang.
    const yaw = k * GOLDEN + rng();
    const out = length * vary(rng, 0.36, 0.08);
    const top = length * (1.0 - k * 0.05);
    const fall = length * vary(rng, 0.62, 0.1);
    const at = (r: number, y: number, twist: number) => V(Math.sin(yaw + twist) * r, Math.max(0.005, y), Math.cos(yaw + twist) * r);
    const vine = addStem(b, [main.getPointAt(0.6 + (k % 4) * 0.12), at(out * 0.5, top, 0), at(out, top - fall * 0.35, 0.25), at(out * 1.05, top - fall * 0.7, -0.1), at(out * 1.15, top - fall, 0.2)], 0.0009, 0.0005, green, green, 4, 10);
    stemLeaves(b, rng, vine, { count: 34, from: 0.12, to: 1, lean: 1.0, wild: 0.4, taper: 0.65, leaf });
  }
}

export function buildSchefflera(b: MeshBuilder, length: number, variant: number): void {
  const rng = createRng(5100 + variant);
  const main = simpleStem(b, rng, length * 0.92, 0.0032, 0.014, hex(0x6f7a42), hex(0x6f9a48));
  for (let k = 0; k < 8; k++) {
    const stalk = addStem(b, branchPoints(main, 0.46 + k * 0.077, k * GOLDEN, k === 7 ? 0.1 : 0.85, length * vary(rng, 0.21, 0.03), 0.5), 0.0012, 0.001, hex(0x6f9a48), hex(0x7fae55), 4, 4);
    const hub = stalk.getPointAt(1);
    const fingers = 8;
    // Leaflets spread from one point like the ribs of an umbrella.
    for (let n = 0; n < fingers; n++) addLeaf(b, { frame: growFrame(hub, (n / fingers) * TAU + k, vary(rng, 1.35, 0.1)), length: vary(rng, 0.044, 0.004), width: 0.0175, outline: OUTLINES.spoon, color: shade(hex(0x2c6e34), vary(rng, 1, 0.1)), edgeColor: hex(0x559a48), bend: 0.6, fold: 0.2, across: 2, along: 6, vein: 0.6 });
  }
}

const SUCCULENT = [[0x7fae8a, 0xd98a94], [0x9a8fb0, 0xc9a8c4], [0x86b87a, 0xe0c07a], [0x9cc4b4, 0xf0c8c0]] as const;

export function buildSucculent(b: MeshBuilder, length: number, variant: number): void {
  const rng = createRng(5110 + variant);
  const [base, tip] = SUCCULENT[variant % SUCCULENT.length]!;
  addStem(b, [V(0, 0, 0), V(0.002, length * 0.5, 0), V(0, length * 0.96, 0.006)], 0.0042, 0.004, hex(0x8a9a62), hex(0x9ab07a), 7, 5);
  const head = growFrame(V(0, length * 0.95, 0.006), 0, 0.6);
  for (let k = 0; k < 44; k++) {
    const f = (k + 0.5) / 44;
    const size = 0.014 + 0.028 * f ** 0.7;
    const frame = head.clone().multiply(growFrame(V(0, 0.012 * (1 - f), 0), k * GOLDEN, 0.12 + 1.35 * f ** 0.75));
    // Two sheets per leaf make it plump instead of paper-thin.
    for (const puff of [0.9, -0.5]) addPetal(b, frame, { length: size, width: size * 0.66, outline: curve([0, 0.45], [0.4, 0.82], [0.72, 1], [0.9, 0.66], [1, 0]), base: shade(hex(base), 0.85), tip: hex(tip), paint: (u, v) => mixColor(hex(base), hex(tip), Math.max(v ** 5, Math.abs(u) ** 6 * 0.7)), bend: -0.3, cup: puff, across: 4, along: 5 });
  }
}
