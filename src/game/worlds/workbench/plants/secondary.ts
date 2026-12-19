import * as THREE from 'three/webgpu';
import { addCarnationHead, addHydrangeaHead, MUM_LEAF, pick } from './focalRound';
import { addGerberaHead, addTrumpet } from './focalOpen';
import { flowerStem, simpleStem, spike, spray, stemLeaves } from './growth';
import { createRng, curve, growFrame, mixColor, shade, vary, type MeshBuilder, type Rng } from './meshKit';
import { addBall, addBead, addCupBloom, addDome, addRing, addStamens, GOLDEN, hex, move, PETALS, TAU, V, type CupLayer } from './petals';
import { addBud, addLeaf, OUTLINES } from './plantParts';
import { addRoseSprig } from './showstoppers';

const WHITE = hex(0xfffdf6);
const GREEN = hex(0x7ba552);
const YELLOW = hex(0xf3cf3f);
const BUD = curve([0, 0.45], [0.5, 1], [1, 0.12]);

// --- Spray roses and sweetheart roses ---------------------------------------------------------

const SPRAY_ROSE = [[0xc9694f, 0xf3b79c, 0xfbd9c6], [0xb82456, 0xe5487f, 0xf07ba2], [0xe6c98f, 0xfbf0d8, 0xffffff], [0x7c4a9c, 0xb98ad0, 0xd6b4e4]] as const;
const SMALL_ROSE: readonly CupLayer[] = [
  { count: 3, radius: 0.5, top: 1.0, curl: 0.03, half: 1.1 },
  { count: 4, radius: 0.72, top: 1.0, curl: 0.09, half: 1.0 },
  { count: 5, radius: 0.95, top: 0.94, curl: 0.2, half: 0.85 },
];

function addSmallRose(b: MeshBuilder, rng: Rng, frame: THREE.Matrix4, size: number, colors: readonly [number, number, number], open: boolean, fine = false): void {
  const [deep, color, rim] = colors;
  addCupBloom(b, rng, frame, { height: size * 1.25, width: size, deep: hex(deep), color: hex(color), rim: hex(rim), layers: open ? SMALL_ROSE : SMALL_ROSE.slice(0, 1), heart: { turns: 2.2, cells: fine ? 32 : 20 }, across: fine ? 6 : 4, along: fine ? 9 : 6 });
  addBud(b, move(frame, 0, -size * 0.16, 0), size * 0.36, size * 0.2, BUD, GREEN, GREEN, 6, 2);
  for (let k = 0; k < 5; k++) addLeaf(b, { frame: move(frame, 0, -size * 0.06, 0).multiply(growFrame(V(0, 0, 0), (k / 5) * TAU, open ? 1.5 : 0.5)), length: size * 0.95, width: size * 0.28, outline: OUTLINES.lance, color: hex(0x5f9140), bend: 0.5, across: 2, along: 3, vein: 0 });
}

export function buildSprayRose(b: MeshBuilder, length: number, variant: number): void {
  const rng = createRng(1300 + variant);
  const colors = pick(SPRAY_ROSE, variant);
  const { path } = spray(b, rng, length, { heads: 6, from: 0.48, spread: 0.21, drop: 0.24, face: 0.7 }, (frame, k) => addSmallRose(b, rng, frame, k > 3 ? 0.013 : 0.0215, colors, k <= 3));
  [0.38, 0.5, 0.62].forEach((t, i) => addRoseSprig(b, rng, path, t, i * 2.4 + 0.5, 3, 0.8));
}

const SWEETHEART = [[0x9c1030, 0xd62246, 0xe23a58], [0xc9587e, 0xf49ab8, 0xf9bccf], [0xe2d2ae, 0xfcf6e8, 0xffffff], [0xd9772a, 0xf7a94a, 0xfbc778]] as const;

export function buildSweetheartRose(b: MeshBuilder, length: number, variant: number): void {
  const rng = createRng(1310 + variant);
  const { path, head } = flowerStem(b, rng, length, { face: 0.5, radius: 0.0024 });
  addSmallRose(b, rng, head, 0.028, pick(SWEETHEART, variant), true, true);
  [0.42, 0.56, 0.72].forEach((t, i) => addRoseSprig(b, rng, path, t, i * 2.5, 3, 0.75));
}

// --- Ranunculus: dozens of paper-thin petals closed into a ball -------------------------------

const RANUNCULUS = [[0xd9761c, 0xf9a73a, 0xfcc365], [0xe0b7b0, 0xfbe6df, 0xffffff], [0xd85a7e, 0xf7a3b8, 0xfbc9d4], [0x5c1030, 0x8f1f48, 0xa93a62]] as const;

export function buildRanunculus(b: MeshBuilder, length: number, variant: number): void {
  const rng = createRng(1320 + variant);
  const [deep, color, rim] = pick(RANUNCULUS, variant);
  const { path, branches } = spray(b, rng, length, { heads: 2, from: 0.5, spread: 0.22, drop: 0.24, face: 1.1, radius: 0.0028 }, (frame, k) => {
    if (k > 0) {
      addBud(b, frame, 0.016, 0.0095, curve([0, 0.5], [0.45, 1], [0.85, 0.75], [1, 0.1]), GREEN, hex(color), 8, 4);
      return;
    }
    const layers = [0.3, 0.42, 0.54, 0.66, 0.78, 0.9, 1.02].map((radius, i) => ({ count: 4 + Math.min(2, i), radius, top: 0.9 + 0.1 * Math.sin((i / 6) * 2.4) - i * 0.035, curl: i === 6 ? 0.12 : 0.02, half: 0.95 }));
    addCupBloom(b, rng, frame, { height: 0.046, width: 0.033, shape: 'ball', deep: hex(deep), color: hex(color), rim: hex(rim), layers, heart: null, across: 6, along: 8, ruffle: 0.02 });
    addBall(b, rng, move(frame, 0, 0.026, 0), { count: 24, size: [0.005, 0.009], slim: 0.8, leanTo: 1.2, core: 0.004, bend: [-0.9, -0.5], heart: hex(0x8fae4a), outer: mixColor(hex(0xc9cf6a), hex(color), 0.6), petal: { across: 2, along: 2 } });
  });
  for (const stem of [path, ...branches]) stemLeaves(b, rng, stem, { count: 4, from: 0.3, to: 0.7, lean: 0.6, leaf: { length: 0.055, width: 0.014, outline: OUTLINES.lance, color: hex(0x5f9645), teeth: 0.5, bend: 0.6, across: 2, along: 10, vein: 0.3 } });
}

// --- Lisianthus: soft ruffled goblets and slim twisted buds -----------------------------------

const LISIANTHUS = [[0xd5dca0, 0xfcfaf2, 0xffffff], [0xd892a8, 0xf6bccb, 0xfde3e8], [0x4c2d84, 0x7a55b8, 0x9c7ad0], [0xe6c79c, 0xf9dcc0, 0xfdeee0]] as const;

export function buildLisianthus(b: MeshBuilder, length: number, variant: number): void {
  const rng = createRng(1330 + variant);
  const [deep, color, rim] = pick(LISIANTHUS, variant);
  const { path, branches } = spray(b, rng, length, { heads: 7, from: 0.36, spread: 0.22, drop: 0.3, face: 0.6 }, (frame, k) => {
    if (k === 0 || k > 4) return addBud(b, frame, 0.032, 0.0062, curve([0, 0.4], [0.4, 1], [0.75, 0.6], [1, 0.08]), GREEN, mixColor(hex(color), GREEN, 0.35), 6, 5);
    addCupBloom(b, rng, frame, {
      height: 0.036, width: 0.0235, shape: 'flare', deep: hex(deep), color: hex(color), rim: hex(rim), ruffle: 0.06, heart: { turns: 1.6, cells: 18 }, across: 6, along: 6,
      layers: [
        { count: 4, radius: 0.62, top: 0.95, curl: 0.08, half: 1.0 },
        { count: 5, radius: 0.95, top: 1.0, curl: 0.22, half: 0.85 },
      ],
    });
    addStamens(b, rng, move(frame, 0, 0.006, 0), { count: 5, lean: 0.3, length: 0.018, thread: YELLOW, tip: YELLOW });
    return undefined;
  });
  for (const stem of [path, ...branches]) stemLeaves(b, rng, stem, { count: stem === path ? 8 : 2, from: 0.22, to: 0.6, pairs: true, lean: 0.8, leaf: { length: 0.038, width: 0.019, outline: OUTLINES.ovate, color: hex(0x7c9f7c), edgeColor: hex(0x9dba9a), bend: 0.5, across: 2, along: 6, vein: 0.4 } });
}

// --- Mini carnations and fuzzy green dianthus -------------------------------------------------

const MINI_CARNATION = [0xf6aec0, 0xfaf6ee, 0xd02f48, 0x9a4fae] as const;

export function buildMiniCarnation(b: MeshBuilder, length: number, variant: number): void {
  const rng = createRng(1340 + variant);
  const color = hex(pick(MINI_CARNATION, variant));
  const { path, branches } = spray(b, rng, length, { heads: 7, from: 0.38, spread: 0.19, drop: 0.3, face: 0.5, radius: 0.002, color: hex(0x86a77c) }, (frame, k) => {
    if (k > 5) addBud(b, frame, 0.017, 0.0042, BUD, hex(0x7fa574), mixColor(color, GREEN, 0.3), 6, 3);
    else addCarnationHead(b, rng, frame, 0.0185, color, 20, 4);
  });
  for (const stem of [path, ...branches]) stemLeaves(b, rng, stem, { count: 4, from: 0.25, to: 0.7, pairs: true, lean: 0.5, leaf: { length: 0.036, width: 0.0032, outline: OUTLINES.blade, color: hex(0x7d9c78), bend: 1.0, across: 2, along: 4, vein: 0 } });
}

/** A ball of soft bristles. */
export function addFuzzBall(b: MeshBuilder, rng: Rng, center: THREE.Matrix4, radius: number, count: number, color: THREE.Color, tip: THREE.Color): void {
  addDome(b, rng, move(center, 0, -radius * 0.75, 0), radius * 0.72, radius * 1.5, shade(color, 0.6), shade(color, 0.7), 0.2, 10, 5);
  for (let k = 0; k < count; k++) {
    const lean = Math.acos(1 - 2 * ((k + 0.5) / count));
    const f = center.clone().multiply(growFrame(V(0, 0, 0), k * GOLDEN, lean + vary(rng, 0, 0.08)));
    addBud(b, move(f, 0, radius * 0.62, 0), radius * vary(rng, 0.46, 0.08), radius * 0.028, (v) => 1 - v * 0.7, color, tip, 3, 1);
  }
}

export function buildGreenTrick(b: MeshBuilder, length: number, variant: number): void {
  const rng = createRng(1350 + variant);
  const { path, head } = flowerStem(b, rng, length - 0.005, { face: 0.3, radius: 0.0026, wobble: 0.01 });
  addFuzzBall(b, rng, move(head, 0, 0.026, 0), 0.034, 900, hex(0x6f9f2c), hex(0xa4d04a));
  stemLeaves(b, rng, path, { count: 9, from: 0.35, to: 0.92, lean: 0.7, leaf: { length: 0.052, width: 0.0135, outline: OUTLINES.lance, color: hex(0x4f8a36), bend: 0.6, across: 2, along: 6, vein: 0.5 } });
}

// --- Pompon, cushion and cremon mums ----------------------------------------------------------

const POMPON = [0xb9cf5a, 0xfaf6ea, 0xf4cf46, 0xd79ad0] as const;

export function buildPomponMum(b: MeshBuilder, length: number, variant: number): void {
  const rng = createRng(1360 + variant);
  const color = hex(pick(POMPON, variant));
  const { path } = spray(b, rng, length, { heads: 7, from: 0.42, spread: 0.2, drop: 0.24, face: 0.4 }, (frame) =>
    addBall(b, rng, frame, { count: 58, size: [0.0055, 0.0115], slim: 0.62, leanTo: 2.2, core: 0.006, bend: [-0.9, -0.7], heart: mixColor(color, hex(0xa9bd45), 0.5), outer: color, petal: { across: 2, along: 3, cup: 0.6 } }));
  stemLeaves(b, rng, path, { count: 7, from: 0.25, to: 0.66, lean: 0.9, leaf: { ...MUM_LEAF, length: 0.046, width: 0.027 } });
}

const CUSHION = [0xd9a2d6, 0xfbf7ee, 0xc9733a, 0xf6d04e] as const;

export function buildCushionMum(b: MeshBuilder, length: number, variant: number): void {
  const rng = createRng(1370 + variant);
  const color = hex(pick(CUSHION, variant));
  const { path } = spray(b, rng, length, { heads: 7, from: 0.42, spread: 0.23, drop: 0.28, face: 0.8 }, (frame) => {
    const ray = { count: 15, width: 0.0058, outline: PETALS.strap, base: mixColor(color, WHITE, 0.3), tip: color, cup: 0.5, across: 2, along: 4, wild: 0.1 };
    addRing(b, rng, frame, { ...ray, length: 0.0235, lean: 1.2, bend: -0.2 });
    addRing(b, rng, frame, { ...ray, length: 0.0185, lean: 0.85, bend: -0.2, turn: 0.2, y: 0.001 });
    addRing(b, rng, frame, { ...ray, count: 10, length: 0.0125, lean: 0.5, bend: -0.3, turn: 0.4, y: 0.002 });
    addDome(b, rng, frame, 0.0042, 0.0075, hex(0xc6cf52), hex(0xa4bd3f), 0.3, 8, 3);
  });
  stemLeaves(b, rng, path, { count: 7, from: 0.25, to: 0.66, lean: 0.9, leaf: { ...MUM_LEAF, length: 0.046, width: 0.027 } });
}

const CREMON = [[0xe59ac4, 0x9c3f72], [0xfaf7ea, 0xb6c65a], [0xf3c838, 0xb89a2c], [0xb5402c, 0x7a5a22]] as const;

export function buildCremonMum(b: MeshBuilder, length: number, variant: number): void {
  const rng = createRng(1380 + variant);
  const [color, heart] = pick(CREMON, variant);
  const { path, head } = flowerStem(b, rng, length, { face: 0.85, radius: 0.0032 });
  addBall(b, rng, head, { count: 120, size: [0.008, 0.038], slim: 0.27, leanTo: 1.72, core: 0.006, bend: [-0.7, 0.1], heart: hex(heart), outer: hex(color), petal: { outline: PETALS.strap, across: 2, along: 4, cup: 0.5 } });
  stemLeaves(b, rng, path, { count: 7, from: 0.35, to: 0.9, lean: 1.0, leaf: { ...MUM_LEAF, length: 0.056, width: 0.034 } });
}

// --- Mini gerbera and zinnia ------------------------------------------------------------------

const MINI_GERBERA = [[0xf48bb0, 0xfbd3de, 0], [0xfbe9b0, 0xfdf6dc, 1], [0xf47c34, 0xfac07a, 1], [0xe0354a, 0xf48a7a, 0]] as const;

export function buildMiniGerbera(b: MeshBuilder, length: number, variant: number): void {
  const rng = createRng(1390 + variant);
  const [color, inner, dark] = pick(MINI_GERBERA, variant);
  const { head } = flowerStem(b, rng, length, { face: 1.15, radius: 0.0026, nod: 0.02, high: hex(0x9abf74) });
  addGerberaHead(b, rng, head, 0.033, hex(color), hex(inner), dark === 1, 18);
}

const ZINNIA = [0xf0607a, 0xf58a2c, 0xfbd24a, 0xe04a9c] as const;

export function buildZinnia(b: MeshBuilder, length: number, variant: number): void {
  const rng = createRng(1400 + variant);
  const color = hex(pick(ZINNIA, variant));
  const light = mixColor(color, hex(0xfbd06a), 0.35);
  const { path, head } = flowerStem(b, rng, length, { face: 0.9, radius: 0.003 });
  // Shingled rows, each shorter than the one below.
  [1.5, 1.28, 1.05, 0.82, 0.58].forEach((lean, i) => {
    const f = i / 4;
    addRing(b, rng, head, { count: 16 - i * 2, length: 0.036 * (1 - f * 0.5), width: 0.0135 * (1 - f * 0.3), outline: PETALS.strap, base: shade(color, 0.8), tip: mixColor(color, light, f), lean, bend: 0.12, cup: 0.35, turn: i * 0.21, y: i * 0.0018, across: 2, along: 4, wild: 0.05 });
  });
  addDome(b, rng, move(head, 0, 0.012, 0), 0.0065, 0.011, hex(0xa0521c), hex(0x8a3f1a), 0.3, 9, 4);
  for (let k = 0; k < 14; k++) addRing(b, rng, move(head, Math.sin(k * GOLDEN) * 0.0062, 0.0195, Math.cos(k * GOLDEN) * 0.0062), { count: 5, length: 0.0032, width: 0.0022, base: YELLOW, tip: YELLOW, lean: 1.1, across: 2, along: 1 });
  stemLeaves(b, rng, path, { count: 6, from: 0.3, to: 0.75, pairs: true, lean: 0.95, leaf: { length: 0.055, width: 0.023, outline: OUTLINES.ovate, color: hex(0x5a8f3f), bend: 0.5, across: 4, along: 7 } });
}

// --- Small green hydrangea --------------------------------------------------------------------

const MINI_HYDRANGEA = [[0xa9cf5e, 0xd9e9a0], [0x86b84a, 0xc3dc82], [0xc9dd8a, 0xf0f2cc], [0x9cc47c, 0xdfeab8]] as const;

export function buildMiniHydrangea(b: MeshBuilder, length: number, variant: number): void {
  const rng = createRng(1410 + variant);
  const [color, young] = pick(MINI_HYDRANGEA, variant);
  const { path, head } = flowerStem(b, rng, length - 0.01, { face: 0.45, radius: 0.0034 });
  addHydrangeaHead(b, rng, head, 0.038, 78, hex(color), hex(young));
  stemLeaves(b, rng, path, { count: 4, from: 0.55, to: 0.92, pairs: true, lean: 1.1, leaf: { length: 0.065, width: 0.042, outline: OUTLINES.ovate, color: hex(0x3f7f35), teeth: 0.07, bend: 0.7, across: 4, along: 14 } });
}

// --- Agapanthus, stephanotis and boronia ------------------------------------------------------

const AGAPANTHUS = [0x7f86e4, 0xfaf9f4, 0x5a60cc, 0xa9b2f0] as const;

export function buildAgapanthus(b: MeshBuilder, length: number, variant: number): void {
  const rng = createRng(1420 + variant);
  const color = hex(pick(AGAPANTHUS, variant));
  const { head } = flowerStem(b, rng, length - 0.015, { face: 0.12, radius: 0.0036, nod: 0.004 });
  const count = 34;
  for (let k = 0; k < count; k++) {
    const lean = 0.1 + 1.6 * Math.sqrt((k + 0.5) / count);
    const reach = vary(rng, 0.032, 0.004);
    const f = head.clone().multiply(growFrame(V(0, 0, 0), k * GOLDEN, lean));
    addBud(b, f, reach, 0.0007, () => 1, GREEN, mixColor(GREEN, color, 0.4), 3, 1);
    if (k % 5 === 4) addBud(b, move(f, 0, reach, 0), 0.019, 0.0032, BUD, color, shade(color, 0.85), 5, 3);
    else addTrumpet(b, rng, move(f, 0, reach, 0), 0.0255, color, shade(color, 0.75), 0.45, 6, 3);
  }
}

export function buildStephanotis(b: MeshBuilder, length: number, variant: number): void {
  const rng = createRng(1430 + variant);
  const { path, branches } = spray(b, rng, length, { heads: 9, from: 0.4, spread: 0.17, drop: 0.3, face: 0.8, radius: 0.0022 }, (frame) => {
    for (const side of [0, 1]) {
      const f = frame.clone().multiply(growFrame(V(0, 0, 0), side * Math.PI + rng(), side === 0 ? 0.15 : 0.7));
      addBud(b, f, 0.019, 0.0034, (v) => 1 - v * 0.35, hex(0xe9eed0), WHITE, 6, 2);
      addRing(b, rng, move(f, 0, 0.018, 0), { count: 5, length: 0.0135, width: 0.0088, outline: PETALS.pointed, base: hex(0xf3f3dc), tip: WHITE, lean: 1.2, bend: 0.35, across: 2, along: 3 });
    }
  });
  for (const stem of [path, ...branches.slice(0, 4)]) stemLeaves(b, rng, stem, { count: 4, from: 0.3, to: 0.75, pairs: true, lean: 1.0, leaf: { length: 0.048, width: 0.026, outline: OUTLINES.ovate, color: hex(0x2f6b34), edgeColor: hex(0x4c8a48), bend: 0.3, across: 4, along: 6 } });
}

const BORONIA = [0xe0309c, 0xf59ac0, 0xc9268a, 0xf7c9dc] as const;

export function buildBoronia(b: MeshBuilder, length: number, variant: number): void {
  const rng = createRng(1440 + variant);
  const color = hex(pick(BORONIA, variant));
  const main = simpleStem(b, rng, length, 0.0024, 0.014, hex(0x7d6548), hex(0x7f8a4e));
  const { branches } = spray(b, rng, length * 0.98, { heads: 6, from: 0.3, spread: 0.17, drop: 0.22, face: 0, radius: 0.0016 }, () => undefined);
  for (const stem of [main, ...branches]) {
    stemLeaves(b, rng, stem, { count: 22, from: 0.35, to: 1, lean: 0.8, wild: 0.3, leaf: { length: 0.017, width: 0.002, outline: OUTLINES.needle, color: hex(0x4f8040), across: 2, along: 2, vein: 0 } });
    // Little lanterns hanging from the twigs.
    spike(b, rng, stem, { count: 13, from: 0.45, to: 0.97, lean: [2.3, 1.7], wild: 0.3 }, (frame) =>
      addBud(b, move(frame, 0, 0.004, 0), 0.0105, 0.0048, curve([0, 0.4], [0.35, 1], [0.8, 0.9], [1, 0.6]), color, mixColor(color, WHITE, 0.2), 6, 3));
  }
}
