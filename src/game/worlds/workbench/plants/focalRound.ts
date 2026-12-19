import * as THREE from 'three/webgpu';
import { flowerStem, spray, stemLeaves } from './growth';
import { createRng, growFrame, mixColor, shade, vary, type MeshBuilder, type Rng } from './meshKit';
import { addBall, addBead, addCupBloom, addDome, addPetal, addRing, GOLDEN, hex, move, PETALS, TAU, V } from './petals';
import { addBud, addLeaf, OUTLINES } from './plantParts';
import { addRoseSprig } from './showstoppers';

export const pick = <T>(list: readonly T[], variant: number): T => list[variant % list.length]!;
const WHITE = hex(0xfffaf2);

// --- Garden rose: a wide, loose cup packed with ruffled petals --------------------------------

const GARDEN_ROSE = [[0xe0576a, 0xf7a0a4, 0xfbc4c0], [0xe9a77c, 0xf8cfae, 0xfde6d2], [0xf0dfc4, 0xfdf4e6, 0xffffff], [0xc2406f, 0xe77ba6, 0xf4a9c6]] as const;

export function buildGardenRose(b: MeshBuilder, length: number, variant: number): void {
  const rng = createRng(1000 + variant);
  const [deep, color, rim] = pick(GARDEN_ROSE, variant);
  const { path, head } = flowerStem(b, rng, length, { face: 0.75, radius: 0.0032 });
  addCupBloom(b, rng, head, {
    height: 0.054, width: 0.05, deep: hex(deep), color: hex(color), rim: hex(rim), ruffle: 0.05, across: 6, along: 10, heart: { turns: 3.4, cells: 48, height: 0.48 },
    layers: [
      { count: 4, radius: 0.42, top: 0.86, curl: 0.02, half: 1.0 },
      { count: 5, radius: 0.55, top: 0.94, curl: 0.04, half: 0.9 },
      { count: 6, radius: 0.7, top: 1.0, curl: 0.1, half: 0.8 },
      { count: 6, radius: 0.88, top: 0.98, curl: 0.18, half: 0.78 },
      { count: 6, radius: 1.06, top: 0.86, curl: 0.3, half: 0.78 },
    ],
  });
  for (let k = 0; k < 5; k++) addLeaf(b, { frame: head.clone().multiply(growFrame(V(0, -0.003, 0), (k / 5) * TAU, 1.5)), length: 0.034, width: 0.011, outline: OUTLINES.ovate, color: hex(0x5c8f3c), bend: 0.5, along: 5, across: 2, vein: 0 });
  [0.45, 0.6, 0.76].forEach((t, i) => addRoseSprig(b, rng, path, t, i * 2.5 + vary(rng, 0.2, 0.3), 3));
}

// --- Carnation: a ruffled pompom with zigzag edges on a swollen green cup ---------------------

const CARNATION = [0xfbf6ee, 0xf3a3b8, 0xc9243a, 0xf4b183] as const;

/** Also used small, several to a stem, for mini carnations. */
export function addCarnationHead(b: MeshBuilder, rng: Rng, frame: THREE.Matrix4, radius: number, color: THREE.Color, count: number, cells = 4): void {
  const green = hex(0x7fa574);
  addBud(b, frame, radius * 0.95, radius * 0.26, () => 1, shade(green, 0.85), green, 7, 2);
  const deep = mixColor(color, hex(0xc46a6a), 0.18);
  addBall(b, rng, move(frame, 0, radius * 0.75, 0), { count, size: [radius * 0.62, radius * 0.98], slim: 0.82, leanTo: 1.75, core: radius * 0.12, bend: [0.9, 0.6], heart: deep, outer: color, throat: 0.82, wild: 0.16, petal: { outline: PETALS.wedge, across: cells, along: 4, ruffle: 0.13, fringe: 0.12, cup: 0.1 } });
}

export function buildCarnation(b: MeshBuilder, length: number, variant: number): void {
  const rng = createRng(1010 + variant);
  const { path, head } = flowerStem(b, rng, length - 0.02, { face: 0.5, radius: 0.0026, low: hex(0x6f9068), high: hex(0x86a77c) });
  addCarnationHead(b, rng, head, 0.037, hex(pick(CARNATION, variant)), 62, 6);
  stemLeaves(b, rng, path, { count: 8, from: 0.3, to: 0.8, lean: 0.5, pairs: true, leaf: { length: 0.06, width: 0.0055, outline: OUTLINES.blade, color: hex(0x7d9c78), bend: 1.3, across: 2, along: 6, vein: 0 } });
}

// --- Chrysanthemum (football mum) and spider mum ----------------------------------------------

const MUM = [0xfaf6ea, 0xf2cf4a, 0xd9a3cf, 0xc9793a] as const;
export const MUM_LEAF = { outline: OUTLINES.ovate, color: hex(0x3f6f38), edgeColor: hex(0x6b9a55), teeth: 0.28, fold: 0.25, bend: 0.6, across: 4, along: 14 } as const;

export function buildChrysanthemum(b: MeshBuilder, length: number, variant: number): void {
  const rng = createRng(1020 + variant);
  const color = hex(pick(MUM, variant));
  const { path, head } = flowerStem(b, rng, length, { face: 0.5, radius: 0.0036 });
  // Every petal scoops up and inward, so the bloom closes like a ball.
  addBall(b, rng, head, { count: 170, size: [0.016, 0.034], slim: 0.36, leanTo: 2.05, core: 0.011, bend: [-1.1, -1.2], heart: mixColor(color, hex(0xd9d27a), 0.35), outer: color, petal: { outline: PETALS.strap, cup: 0.8, across: 2, along: 5 } });
  stemLeaves(b, rng, path, { count: 7, from: 0.35, to: 0.9, lean: 1.0, leaf: { ...MUM_LEAF, length: 0.06, width: 0.038 } });
}

const SPIDER = [0xc58ac4, 0xf7f3df, 0xf0cc45, 0xbfd06a] as const;

export function buildSpiderMum(b: MeshBuilder, length: number, variant: number): void {
  const rng = createRng(1030 + variant);
  const color = hex(pick(SPIDER, variant));
  const { path, head } = flowerStem(b, rng, length, { face: 0.6, radius: 0.0032 });
  addBall(b, rng, head, { count: 150, size: [0.018, 0.056], slim: 0.075, leanTo: 1.95, core: 0.007, bend: [-0.9, -0.5], heart: mixColor(color, hex(0xd8dc80), 0.5), outer: color, throat: 0.8, wild: 0.2, petal: { outline: PETALS.thread, cup: 0.5, across: 2, along: 6 } });
  stemLeaves(b, rng, path, { count: 6, from: 0.35, to: 0.88, lean: 1.0, leaf: { ...MUM_LEAF, length: 0.055, width: 0.034 } });
}

// --- Marigold: a tight dome of crinkled ruffles -----------------------------------------------

const MARIGOLD = [0xf2861d, 0xf5c524, 0xe8641a, 0xf9dd62] as const;

export function buildMarigold(b: MeshBuilder, length: number, variant: number): void {
  const rng = createRng(1040 + variant);
  const color = hex(pick(MARIGOLD, variant));
  const { path, head } = flowerStem(b, rng, length - 0.01, { face: 0.55 });
  addBud(b, head, 0.02, 0.0095, (v) => 0.5 + v * 0.5, hex(0x6b9448), hex(0x7fa955), 8, 2);
  addBall(b, rng, move(head, 0, 0.012, 0), { count: 130, size: [0.013, 0.026], slim: 0.95, leanTo: 1.85, core: 0.009, bend: [0.9, 0.7], heart: shade(color, 0.88), outer: color, throat: 0.7, wild: 0.15, petal: { outline: PETALS.wedge, ruffle: 0.16, cup: 0.2, across: 4, along: 3 } });
  stemLeaves(b, rng, path, { count: 9, from: 0.3, to: 0.85, lean: 0.9, leaf: { length: 0.048, width: 0.022, outline: OUTLINES.lance, color: hex(0x4d8039), teeth: 0.4, bend: 0.5, across: 2, along: 14, vein: 0.5 } });
}

// --- Scabiosa: a pincushion heart with bigger ruffled petals around it ------------------------

const SCABIOSA = [0x6d1130, 0xfaf5f0, 0xb39ad8, 0xf3bda6] as const;

export function buildScabiosa(b: MeshBuilder, length: number, variant: number): void {
  const rng = createRng(1050 + variant);
  const color = hex(pick(SCABIOSA, variant));
  const { path, head } = flowerStem(b, rng, length, { face: 0.7, radius: 0.0022 });
  addRing(b, rng, head, { count: 9, lean: 1.5, length: 0.034, width: 0.027, outline: PETALS.wedge, base: shade(color, 0.8), tip: color, ruffle: 0.12, fringe: 0.1, cup: 0.1, across: 6, along: 4, y: 0.006 });
  addBall(b, rng, head, { count: 85, size: [0.01, 0.021], slim: 0.75, leanTo: 1.5, core: 0.011, bend: [0.1, 0.5], heart: shade(color, 0.85), outer: color, throat: 0.75, petal: { outline: PETALS.wedge, ruffle: 0.14, across: 4, along: 2 } });
  const pin = mixColor(color, WHITE, 0.75);
  for (let k = 0; k < 46; k++) {
    const lean = 1.25 * Math.sqrt(k / 46);
    const f = head.clone().multiply(growFrame(V(0, 0.011, 0), k * GOLDEN + 0.5, lean));
    addBead(b, move(f, 0, 0.0215, 0), 0.0012, pin, 2.2, 4);
  }
  stemLeaves(b, rng, path, { count: 4, from: 0.3, to: 0.5, lean: 0.7, pairs: true, leaf: { length: 0.05, width: 0.012, outline: OUTLINES.lance, color: hex(0x6a9455), teeth: 0.35, across: 2, along: 10, vein: 0.4 } });
}

// --- Pincushion (leucospermum): a globe of curved pins on a woody stem ------------------------

const PINCUSHION = [[0xe8751f, 0xf9cf5c], [0xd8402a, 0xf58b4a], [0xf0b429, 0xfbe58e], [0xe3604f, 0xf7b27a]] as const;

export function buildPincushion(b: MeshBuilder, length: number, variant: number): void {
  const rng = createRng(1060 + variant);
  const [low, high] = pick(PINCUSHION, variant);
  const { path, head } = flowerStem(b, rng, length - 0.01, { face: 0.45, radius: 0.0038, low: hex(0x7d6b48), high: hex(0x8f9455) });
  addDome(b, rng, head, 0.017, 0.032, hex(0xb98f42), hex(0xd8c06a), 0.35, 12, 5);
  const count = 190;
  for (let k = 0; k < count; k++) {
    const f = (k + 0.5) / count;
    const lean = 0.12 + 1.75 * f ** 0.6;
    const yaw = k * GOLDEN;
    const root = V(Math.sin(yaw) * Math.sin(lean) * 0.012, 0.016 + Math.cos(lean) * 0.011, Math.cos(yaw) * Math.sin(lean) * 0.012);
    const size = vary(rng, 0.035, 0.002);
    const frame = head.clone().multiply(growFrame(root, yaw, lean));
    addPetal(b, frame, { length: size, width: 0.0019, outline: PETALS.thread, base: hex(low), tip: hex(low), bend: -0.85, cup: 1.2, across: 2, along: 4 });
    // The pin's head sits where the curved thread ends.
    const bend = -0.85;
    addBead(b, move(frame, 0, (Math.sin(bend) * size) / bend, ((1 - Math.cos(bend)) * size) / bend), 0.0015, hex(high), 2.2, 4);
  }
  stemLeaves(b, rng, path, { count: 13, from: 0.3, to: 0.93, lean: 0.6, leaf: { length: 0.05, width: 0.015, outline: OUTLINES.lance, color: hex(0x66874a), edgeColor: hex(0x8da565), fold: 0.2, bend: 0.3, across: 2, along: 6, vein: 0.4 } });
}

// --- Hydrangea: one big cloud of small four-petaled flowers -----------------------------------

const HYDRANGEA = [[0x6fa8dc, 0xc9e0a8], [0xfaf8ee, 0xdfe8b8], [0xf0a6c0, 0xf6dcc8], [0xa893dc, 0xd2d8ef]] as const;

export function addHydrangeaHead(b: MeshBuilder, rng: Rng, frame: THREE.Matrix4, radius: number, florets: number, color: THREE.Color, young: THREE.Color): void {
  addDome(b, rng, move(frame, 0, radius * 0.1, 0), radius * 0.72, radius * 1.25, hex(0x6d8f52), shade(young, 0.6), 0.25, 12, 5);
  for (let k = 0; k < florets; k++) {
    const f = (k + 0.5) / florets;
    const lean = 2.05 * f ** 0.55;
    const yaw = k * GOLDEN;
    const out = radius * vary(rng, 0.93, 0.07);
    const spot = V(Math.sin(yaw) * Math.sin(lean) * out, radius * 0.55 + Math.cos(lean) * out * 0.85, Math.cos(yaw) * Math.sin(lean) * out);
    const tone = shade(mixColor(color, young, rng() ** 1.6), vary(rng, 1, 0.07));
    const floret = frame.clone().multiply(growFrame(spot, yaw, lean + vary(rng, 0, 0.2)));
    addRing(b, rng, floret, { count: 4, lean: 1.25, length: radius * 0.24, width: radius * 0.25, base: mixColor(tone, young, 0.55), tip: tone, bend: 0.3, cup: 0.3, across: 2, along: 3, turn: rng() * TAU });
    addBead(b, floret, radius * 0.02, mixColor(young, WHITE, 0.4), 2, 4);
  }
}

export function buildHydrangea(b: MeshBuilder, length: number, variant: number): void {
  const rng = createRng(1070 + variant);
  const [color, young] = pick(HYDRANGEA, variant);
  const { path, head } = flowerStem(b, rng, length - 0.02, { face: 0.45, radius: 0.0042 });
  addHydrangeaHead(b, rng, head, 0.06, 108, hex(color), hex(young));
  stemLeaves(b, rng, path, { count: 5, from: 0.55, to: 0.95, lean: 1.15, leaf: { length: 0.088, width: 0.06, outline: OUTLINES.ovate, color: hex(0x3f7f35), edgeColor: hex(0x69a24e), teeth: 0.07, fold: 0.22, ripple: 0.03, bend: 0.7, across: 6, along: 18 } });
}

// --- Strawflower: stiff, papery, pointed petals around a golden button ------------------------

const STRAWFLOWER = [0xe8722a, 0xf6c53a, 0xe58fa6, 0xf9f2e2] as const;

export function buildStrawflower(b: MeshBuilder, length: number, variant: number): void {
  const rng = createRng(1080 + variant);
  const color = hex(pick(STRAWFLOWER, variant));
  const { path } = spray(b, rng, length, { heads: 3, from: 0.55, spread: 0.2, drop: 0.16, face: 0.8, radius: 0.0026, color: hex(0x9aa860) }, (frame, k) => {
    const size = k === 0 ? 0.034 : 0.02;
    [1.4, 1.15, 0.9, 0.62].forEach((lean, i) =>
      addRing(b, rng, frame, { count: 17 - i * 2, length: size * (1 - i * 0.16), width: size * 0.3, outline: PETALS.pointed, base: shade(color, 0.8), tip: mixColor(color, hex(0xf9d968), i * 0.12), lean, bend: -0.45, cup: 0.5, turn: i * 0.2, y: i * size * 0.035, across: 2, along: 4 }));
    addDome(b, rng, move(frame, 0, size * 0.1, 0), size * 0.3, size * 0.24, hex(0xe9a52c), hex(0xc97a1c), 0.4, 12, 4);
  });
  stemLeaves(b, rng, path, { count: 8, from: 0.28, to: 0.7, lean: 0.7, leaf: { length: 0.05, width: 0.01, outline: OUTLINES.lance, color: hex(0x7f9a5c), bend: 0.6, across: 2, along: 6, vein: 0.4 } });
}
