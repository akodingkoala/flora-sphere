import * as THREE from 'three/webgpu';
import { pick } from './focalRound';
import { simpleStem, spike, spray, stemLeaves } from './growth';
import { createRng, curve, growFrame, mixColor, shade, vary, type MeshBuilder, type Rng } from './meshKit';
import { addBead, addPetal, addRing, hex, move, PETALS, TAU, V } from './petals';
import { addBud, addLeaf, branchPoints, addStem, OUTLINES } from './plantParts';

const WHITE = hex(0xfffdf6);
const BUD = curve([0, 0.45], [0.5, 1], [1, 0.12]);
const LANCE_LEAF = { outline: OUTLINES.lance, color: hex(0x4f8038), bend: 0.5, across: 2, along: 6, vein: 0.4 } as const;

// --- Snapdragon: puffy two-lipped blooms packed up the stem, green buds at the tip ------------

const SNAPDRAGON = [0xf0577e, 0xf7943e, 0xf9dd62, 0xa8305e] as const;

export function buildSnapdragon(b: MeshBuilder, length: number, variant: number): void {
  const rng = createRng(1200 + variant);
  const color = hex(pick(SNAPDRAGON, variant));
  const light = mixColor(color, WHITE, 0.45);
  const stem = simpleStem(b, rng, length * 1.12, 0.0032, 0.016);
  const green = hex(0x86ad5a);
  spike(b, rng, stem, { count: 46, from: 0.42, lean: [1.25, 0.35], crowd: 1.15 }, (frame, f) => {
    if (f > 0.68) return addBud(b, frame, 0.013 * (1.5 - f), 0.0048 * (1.4 - f), BUD, green, mixColor(green, color, 0.95 - f), 5, 3);
    const s = 0.023 * (1.12 - f * 0.65);
    // A short tube, two upright lips behind and three rounded ones rolling down in front.
    addBud(b, frame, s * 0.6, s * 0.27, (v) => 0.6 + v * 0.4, mixColor(color, green, 0.3), color, 6, 1);
    const mouth = move(frame, 0, s * 0.5, 0);
    for (const side of [-1, 1]) addPetal(b, mouth.clone().multiply(growFrame(V(0, 0, -s * 0.12), Math.PI + side * 0.5, 0.35)), { length: s * 0.72, width: s * 0.7, base: color, tip: color, bend: 1.1, ruffle: 0.09, across: 4, along: 3 }, side);
    for (const side of [-1, 0, 1]) addPetal(b, mouth.clone().multiply(growFrame(V(0, 0, s * 0.1), side * 0.85, 0.55)), { length: s * 0.75, width: s * 0.62, base: light, tip: color, bend: 1.7, ruffle: 0.07, across: 4, along: 3 }, side);
    addBead(b, move(mouth, 0, s * 0.02, s * 0.12), s * 0.2, mixColor(light, hex(0xf8d84a), 0.55), 1.6, 5);
    return undefined;
  });
  stemLeaves(b, rng, stem, { count: 14, from: 0.16, to: 0.46, lean: 0.75, leaf: { ...LANCE_LEAF, length: 0.048, width: 0.01 } });
}

// --- Delphinium and larkspur: airy spires of open, five-petaled stars -------------------------

const DELPHINIUM = [[0x4a62d4, 0xf6f2e4], [0x8fb8ec, 0xffffff], [0x7a45b8, 0x2c2136], [0xfaf7ee, 0xe9edc0]] as const;

function addStarFloret(b: MeshBuilder, rng: Rng, frame: THREE.Matrix4, size: number, color: THREE.Color, eye: THREE.Color): void {
  addRing(b, rng, frame, { count: 5, length: size, width: size * 0.78, base: shade(color, 0.85), tip: mixColor(color, WHITE, 0.12), lean: 1.15, bend: 0.2, cup: 0.35, across: 2, along: 4, turn: rng() * TAU });
  addRing(b, rng, frame, { count: 3, length: size * 0.42, width: size * 0.34, base: eye, tip: eye, lean: 0.4, across: 2, along: 2, turn: rng() });
  // The spur that gives larkspur its name points back behind the flower.
  addBud(b, frame.clone().multiply(new THREE.Matrix4().makeRotationX(Math.PI * 0.8)), size * 0.75, size * 0.11, (v) => 1 - v * 0.8, color, shade(color, 0.8), 4, 1);
}

export function buildDelphinium(b: MeshBuilder, length: number, variant: number): void {
  const rng = createRng(1210 + variant);
  const [color, eye] = pick(DELPHINIUM, variant);
  const c = hex(color);
  const stem = simpleStem(b, rng, length * 1.2, 0.0032, 0.014);
  const green = hex(0x7fa659);
  spike(b, rng, stem, { count: 44, from: 0.34, lean: [1.15, 0.45], wild: 0.15, crowd: 1.1 }, (frame, f) => {
    const reach = 0.02 * (1.15 - f);
    addBud(b, frame, reach, 0.0007, () => 1, green, green, 3, 1);
    const end = move(frame, 0, reach, 0);
    if (f > 0.74) addBud(b, end, 0.011 * (1.6 - f), 0.0044 * (1.5 - f), BUD, mixColor(c, green, f), c, 5, 3);
    else addStarFloret(b, rng, end, 0.0195 * (1.12 - f * 0.45), shade(c, vary(rng, 1, 0.08)), hex(eye));
  });
  stemLeaves(b, rng, stem, { count: 6, from: 0.16, to: 0.36, lean: 0.9, leaf: { length: 0.052, width: 0.034, outline: OUTLINES.ovate, color: hex(0x4f8038), teeth: 0.55, across: 2, along: 10, bend: 0.5, vein: 0.5 } });
}

const LARKSPUR = [0x6a3fc0, 0xf3a9c4, 0xfaf6ee, 0x7d9be6] as const;

export function buildLarkspur(b: MeshBuilder, length: number, variant: number): void {
  const rng = createRng(1220 + variant);
  const color = hex(pick(LARKSPUR, variant));
  const green = hex(0x86ad5e);
  const main = simpleStem(b, rng, length * 1.16, 0.0022, 0.018);
  const spires = [{ path: main, from: 0.46, count: 30 }];
  for (const [k, t] of [0.3, 0.4].entries()) spires.push({ path: addStem(b, branchPoints(main, t, k * 2.6 + rng(), 0.42, length * 0.6, 0.35), 0.0013, 0.0006, green, green, 4, 5), from: 0.35, count: 18 });
  for (const spire of spires) {
    spike(b, rng, spire.path, { count: spire.count, from: spire.from, lean: [1.0, 0.35], wild: 0.2 }, (frame, f) => {
      const end = move(frame, 0, 0.009 * (1.2 - f), 0);
      if (f > 0.7) addBud(b, end, 0.008 * (1.6 - f), 0.003 * (1.5 - f), BUD, green, mixColor(color, green, 0.4), 4, 2);
      else addStarFloret(b, rng, end, 0.0125 * (1.1 - f * 0.4), shade(color, vary(rng, 1, 0.08)), mixColor(color, WHITE, 0.5));
    });
  }
  // Thread-fine leaves in little tufts.
  stemLeaves(b, rng, main, { count: 34, from: 0.15, to: 0.6, lean: 0.8, wild: 0.4, leaf: { length: 0.034, width: 0.0016, outline: OUTLINES.needle, color: hex(0x6b9a4a), across: 2, along: 3, vein: 0 } });
}

// --- Gladiolus: sword leaves and big ruffled trumpets, all facing the same way ----------------

const GLADIOLUS = [[0xf47fa6, 0xfff3ea], [0xe9553a, 0xf8c25a], [0xfdfaf2, 0xe6ecb4], [0x8a4bb5, 0xf2e3f4]] as const;

export function buildGladiolus(b: MeshBuilder, length: number, variant: number): void {
  const rng = createRng(1230 + variant);
  const [color, throat] = pick(GLADIOLUS, variant);
  const c = hex(color);
  const green = hex(0x6f9c49);
  const stem = simpleStem(b, rng, length * 1.25, 0.0038, 0.012);
  const count = 15;
  for (let k = 0; k < count; k++) {
    const f = k / (count - 1);
    const at = stem.getPointAt(0.4 + f * 0.6);
    const side = (k % 2 === 0 ? -1 : 1) * vary(rng, 0.62, 0.08);
    const frame = growFrame(at, side, 1.0 - f * 0.62);
    const size = 0.044 * (1.05 - f * 0.6);
    // Every flower sits in a green sheath.
    addLeaf(b, { frame, length: size * (0.7 + f * 0.35), width: size * 0.34, outline: OUTLINES.lance, color: green, bend: -0.3, fold: 0.7, across: 2, along: 4, vein: 0 });
    if (f > 0.62) addBud(b, frame, size * 0.95, size * 0.15, BUD, green, mixColor(green, c, 1.1 - f), 5, 3);
    else {
      const open = 1 - f * 0.9;
      const paint = (u: number, v: number) => mixColor(hex(throat), mixColor(c, WHITE, u * u * 0.2), v * 2.4 - 0.7);
      for (const inner of [0, 1]) addRing(b, rng, move(frame, 0, size * 0.2, 0), { count: 3, length: size * 0.95, width: size * 0.74, base: c, tip: c, paint, lean: 0.3 + open * 0.25, bend: open * 1.1, cup: 0.25, ruffle: 0.05, across: 4, along: 5, turn: inner * (Math.PI / 3) });
      addBud(b, frame, size * 0.75, size * 0.02, () => 1, WHITE, WHITE, 3, 1);
    }
  }
  for (const [k, yaw] of [0.6, 3.6, 5.0].entries()) addLeaf(b, { frame: growFrame(V(0, 0.02, 0), yaw, 0.07 + k * 0.06), length: length * (0.95 - k * 0.18), width: 0.0165, outline: OUTLINES.blade, color: hex(0x4b8038), bend: 0.16, fold: 0.6, across: 2, along: 8, vein: 0.5 });
}

// --- Liatris: feathery plumes that open from the top down -------------------------------------

const LIATRIS = [0xb355cf, 0xfbf7f2, 0x9a3fc0, 0xd08ae0] as const;

export function buildLiatris(b: MeshBuilder, length: number, variant: number): void {
  const rng = createRng(1240 + variant);
  const color = hex(pick(LIATRIS, variant));
  const green = hex(0x5c8a3e);
  const stem = simpleStem(b, rng, length * 1.2, 0.003, 0.01);
  spike(b, rng, stem, { count: 74, from: 0.34, lean: [1.1, 0.5], wild: 0.12 }, (frame, f) => {
    if (f < 0.38) return addBud(b, frame, 0.0085, 0.0034 + f * 0.002, BUD, green, mixColor(green, color, 0.35 + f), 5, 3);
    for (let n = 0; n < 11; n++) {
      const thread = frame.clone().multiply(growFrame(V(0, 0.002, 0), n * 2.4, vary(rng, 0.6, 0.45)));
      addBud(b, thread, vary(rng, 0.0165, 0.003) * (1.15 - f * 0.35), 0.0005, (v) => 1 - v * 0.6, shade(color, 0.8), mixColor(color, WHITE, 0.25), 3, 1);
    }
    return undefined;
  });
  stemLeaves(b, rng, stem, { count: 46, from: 0.1, to: 0.62, lean: 0.75, taper: 0.35, leaf: { length: 0.06, width: 0.0032, outline: OUTLINES.blade, color: green, bend: 0.7, across: 2, along: 4, vein: 0 } });
}

// --- Stock: plump, double, ruffled blooms crowded on a thick stem -----------------------------

const STOCK = [0x8a4bc4, 0xfcf8ef, 0xf4a0b8, 0xf6cf9a] as const;

export function buildStock(b: MeshBuilder, length: number, variant: number): void {
  const rng = createRng(1250 + variant);
  const color = hex(pick(STOCK, variant));
  const green = hex(0x9ab58a);
  const stem = simpleStem(b, rng, length * 1.1, 0.004, 0.012, hex(0x6f9560), hex(0x93b07c));
  spike(b, rng, stem, { count: 40, from: 0.46, lean: [1.25, 0.3], wild: 0.15 }, (frame, f) => {
    if (f > 0.75) return addBud(b, move(frame, 0, 0.006, 0), 0.01, 0.0034, BUD, green, mixColor(green, color, 0.3), 5, 3);
    const s = 0.0185 * (1.1 - f * 0.4);
    addBud(b, frame, 0.011, 0.0009, () => 1, green, green, 3, 1);
    const head = move(frame, 0, 0.009, 0);
    const tone = shade(color, vary(rng, 1, 0.07));
    const petal = { width: s * 0.85, base: shade(tone, 0.8), tip: tone, ruffle: 0.12, cup: 0.15, across: 4, along: 2 };
    addRing(b, rng, head, { ...petal, count: 5, length: s, lean: 1.35, bend: 0.2, wild: 0.2 });
    addRing(b, rng, head, { ...petal, count: 4, length: s * 0.8, lean: 0.7, bend: 0.6, turn: 0.5, wild: 0.2 });
    return undefined;
  });
  stemLeaves(b, rng, stem, { count: 11, from: 0.16, to: 0.46, lean: 0.7, leaf: { length: 0.075, width: 0.015, outline: OUTLINES.blade, color: hex(0x7f9f74), bend: 0.8, across: 2, along: 6, vein: 0.5 } });
}

// --- Bells of Ireland: rings of green shells, each with a tiny white flower inside ------------

export function buildBellsOfIreland(b: MeshBuilder, length: number, variant: number): void {
  const rng = createRng(1260 + variant);
  const stem = simpleStem(b, rng, length * 1.14, 0.0034, 0.024, hex(0x86ab52), hex(0xa8c86a));
  const lime = hex(0x9ac653);
  const pale = hex(0xcfe59a);
  spike(b, rng, stem, { count: 72, ring: 6, from: 0.28, lean: [1.25, 0.6], wild: 0.12 }, (frame, f) => {
    const s = 0.0225 * (1.05 - f * 0.72);
    b.sheet(
      10,
      3,
      (u, v) => {
        const r = s * (0.16 + 0.6 * v ** 0.8) * (1 + (v === 1 ? 0.06 * Math.cos(u * Math.PI * 5) : 0));
        return { p: V(Math.cos(u * Math.PI) * r, s * 0.72 * v, Math.sin(u * Math.PI) * r), c: mixColor(shade(lime, 0.72), v > 0.9 ? pale : lime, v) };
      },
      { frame, wrap: true },
    );
    if (f < 0.75) addBud(b, frame, s * 0.62, s * 0.13, BUD, pale, WHITE, 4, 2);
  });
}

// --- Foxglove: nodding, freckled bells --------------------------------------------------------

const FOXGLOVE = [[0xd977b8, 0xfbe6f0], [0xfaf6ee, 0xf2edc8], [0xf2a27a, 0xfbe0a0], [0xf0e08c, 0xfaf3cc]] as const;

export function buildFoxglove(b: MeshBuilder, length: number, variant: number): void {
  const rng = createRng(1270 + variant);
  const [color, inside] = pick(FOXGLOVE, variant);
  const c = hex(color);
  const green = hex(0x7fa356);
  const stem = simpleStem(b, rng, length * 1.2, 0.0034, 0.014);
  const bell = curve([0, 0.3], [0.2, 0.62], [0.6, 0.86], [0.85, 1], [1, 1.28]);
  spike(b, rng, stem, { count: 34, from: 0.36, lean: [2.0, 0.8], wild: 0.12 }, (frame, f) => {
    const s = 0.033 * (1.08 - f * 0.75);
    addRing(b, rng, frame, { count: 4, length: s * 0.4, width: s * 0.28, outline: PETALS.pointed, base: green, tip: green, lean: 0.8, across: 2, along: 2 });
    if (f > 0.78) return addBud(b, frame, s, s * 0.25, BUD, green, mixColor(green, c, 0.4), 5, 3);
    b.sheet(
      9,
      5,
      (u, v) => {
        const front = (1 + Math.cos(u * Math.PI)) / 2;
        const r = s * 0.29 * bell(v);
        return { p: V(Math.sin(u * Math.PI) * r, s * v * (1 + 0.16 * front * v), Math.cos(u * Math.PI) * r), c: mixColor(shade(c, 0.95), hex(inside), v ** 4 * (0.5 + 0.5 * front)) };
      },
      { frame, wrap: true },
    );
    for (let n = 0; n < 4; n++) addBead(b, move(frame, vary(rng, 0, s * 0.14), s * vary(rng, 0.85, 0.12), s * 0.2), s * 0.035, shade(c, 0.45), 1.5, 4);
    return undefined;
  });
  stemLeaves(b, rng, stem, { count: 7, from: 0.14, to: 0.36, lean: 0.9, leaf: { length: 0.07, width: 0.024, outline: OUTLINES.ovate, color: hex(0x58883f), teeth: 0.06, bend: 0.6, across: 4, along: 10 } });
}

// --- Lupine: rings of pea-shaped blooms above hand-shaped leaves ------------------------------

const LUPINE = [[0x5a6fd8, 0xe9ecfb], [0xe67fae, 0xfdf0e6], [0x8656c8, 0xd9c2f0], [0xf0c84a, 0xfbeaa6]] as const;

export function buildLupine(b: MeshBuilder, length: number, variant: number): void {
  const rng = createRng(1280 + variant);
  const [color, light] = pick(LUPINE, variant);
  const c = hex(color);
  const green = hex(0x7fa659);
  const stem = simpleStem(b, rng, length * 1.16, 0.0032, 0.012);
  spike(b, rng, stem, { count: 108, ring: 6, from: 0.4, lean: [1.2, 0.35], wild: 0.1 }, (frame, f) => {
    const s = 0.0155 * (1.08 - f * 0.6);
    const tone = mixColor(c, green, Math.max(0, f - 0.8) * 3);
    const bloom = move(frame, 0, 0.004, 0);
    addBud(b, bloom, s, s * 0.27, BUD, shade(tone, 0.85), tone, 5, 3);
    if (f < 0.8) addPetal(b, bloom.clone().multiply(growFrame(V(0, s * 0.15, -s * 0.12), Math.PI, 0.12)), { length: s * 0.95, width: s * 0.85, base: hex(light), tip: mixColor(hex(light), c, f), bend: 0.75, across: 2, along: 3 });
  });
  for (let k = 0; k < 5; k++) {
    const stalk = addStem(b, branchPoints(stem, 0.14 + k * 0.045, k * 2.4, 0.85, 0.045, 0.6), 0.001, 0.0008, green, green, 4, 3);
    const hub = stalk.getPointAt(1);
    for (let n = 0; n < 8; n++) addLeaf(b, { frame: growFrame(hub, (n / 8) * TAU + k, 1.15), length: 0.032, width: 0.0082, outline: OUTLINES.spoon, color: hex(0x568a41), bend: 0.4, across: 2, along: 4, vein: 0.5 });
  }
}

// --- Amaranth: soft, seedy, upright plumes ----------------------------------------------------

const AMARANTH = [0xc9776a, 0xa32546, 0xd9a05c, 0x8a3a5a] as const;

/** Fluffy rope of tiny seeds along a path; also used for hanging amaranthus and rumex. */
export function addSeedRope(b: MeshBuilder, rng: Rng, path: THREE.CatmullRomCurve3, o: { count: number; from: number; radius: number; seed: number; color: THREE.Color; tip?: THREE.Color }): void {
  spike(b, rng, path, { count: o.count, from: o.from, lean: [1.3, 0.7], wild: 0.5 }, (frame, f) => {
    const r = o.radius * (1.1 - f * 0.65) * (0.82 + 0.3 * Math.sin(f * 40));
    const tone = shade(mixColor(o.color, o.tip ?? o.color, f), vary(rng, 1, 0.16));
    addBud(b, move(frame, 0, r * vary(rng, 0.35, 0.25), 0), o.seed * vary(rng, 2.5, 0.6), o.seed * 1.1, BUD, shade(tone, 0.8), tone, 3, 2);
  });
}

export function buildAmaranth(b: MeshBuilder, length: number, variant: number): void {
  const rng = createRng(1290 + variant);
  const color = hex(pick(AMARANTH, variant));
  const red = hex(0xa8685a);
  const { path, branches } = spray(b, rng, length * 1.12, { heads: 7, from: 0.42, spread: 0.13, drop: 0.36, face: 0, radius: 0.0032, color: red }, () => undefined);
  addSeedRope(b, rng, path, { count: 190, from: 0.48, radius: 0.0125, seed: 0.0021, color });
  for (const branch of branches) addSeedRope(b, rng, branch, { count: 60, from: 0.3, radius: 0.0085, seed: 0.0018, color });
  stemLeaves(b, rng, path, { count: 8, from: 0.25, to: 0.55, lean: 0.9, leaf: { length: 0.055, width: 0.021, outline: OUTLINES.lance, color: hex(0x5c8740), edgeColor: hex(0x9a6a52), bend: 0.6, across: 4, along: 7 } });
}
