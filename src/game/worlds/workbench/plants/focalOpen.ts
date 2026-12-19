import * as THREE from 'three/webgpu';
import { pick } from './focalRound';
import { flowerStem, spray, stemLeaves } from './growth';
import { alongFrame, createRng, curve, growFrame, mixColor, shade, vary, type MeshBuilder, type Rng } from './meshKit';
import { addBall, addBead, addDome, addRing, addStamens, GOLDEN, hex, move, PETALS, TAU, V } from './petals';
import { addBud, addLeaf, addStem, OUTLINES } from './plantParts';

const WHITE = hex(0xffffff);
const BLACK = hex(0x1c1820);
const POLLEN = hex(0xf0c238);

// --- Anemone: silky petals around a near-black button with a ring of dark threads -------------

const ANEMONE = [0xf6c9d4, 0xfdfbf7, 0x7b5fc0, 0xc92438] as const;

export function buildAnemone(b: MeshBuilder, length: number, variant: number): void {
  const rng = createRng(1100 + variant);
  const color = hex(pick(ANEMONE, variant));
  const { head } = flowerStem(b, rng, length, { face: 1.0, radius: 0.0028 });
  const pale = mixColor(color, WHITE, 0.6);
  const petal = { length: 0.044, width: 0.042, base: pale, tip: color, cup: 0.35, ruffle: 0.035, across: 6, along: 7, wild: 0.1 };
  addRing(b, rng, head, { ...petal, count: 6, lean: 1.25, bend: 0.1, turn: 0.4 });
  addRing(b, rng, head, { ...petal, count: 5, lean: 1.0, bend: 0.15, length: 0.039, y: 0.002 });
  addDome(b, rng, move(head, 0, 0.003, 0), 0.0085, 0.0105, BLACK, shade(BLACK, 1.6), 0.4);
  addStamens(b, rng, move(head, 0, 0.003, 0), { count: 58, lean: 1.2, length: 0.0165, thread: BLACK, tip: BLACK, bead: 0.0009 });
  // A frilly green collar just below the bloom.
  for (let k = 0; k < 9; k++) addLeaf(b, { frame: move(head, 0, -0.016, 0).multiply(growFrame(V(0, 0, 0), k * 0.7, 1.1)), length: vary(rng, 0.03, 0.006), width: 0.009, outline: OUTLINES.lance, color: hex(0x5f9645), teeth: 0.5, across: 2, along: 8, vein: 0.3 });
}

// --- Gerbera and sunflower --------------------------------------------------------------------

const GERBERA = [[0xf7b79c, 0xfbe9d8, 0], [0xf2689a, 0xf9b8ce, 1], [0xf6902c, 0xfbd08a, 0], [0xd7263a, 0xee7a6a, 1]] as const;

/** Also used small for mini gerberas. */
export function addGerberaHead(b: MeshBuilder, rng: Rng, head: THREE.Matrix4, radius: number, color: THREE.Color, inner: THREE.Color, darkEye: boolean, petals = 24): void {
  const ray = { width: radius * 0.24, outline: PETALS.strap, base: mixColor(color, inner, 0.5), tip: color, cup: 0.35, across: 2, along: 5, wild: 0.06 };
  addRing(b, rng, head, { ...ray, count: petals, length: radius, lean: 1.42, bend: 0.1 });
  addRing(b, rng, head, { ...ray, count: petals, length: radius * 0.94, lean: 1.25, bend: 0.15, y: radius * 0.03, turn: Math.PI / petals });
  addRing(b, rng, head, { count: petals + 8, length: radius * 0.4, width: radius * 0.08, outline: PETALS.strap, base: inner, tip: inner, lean: 0.95, bend: 0.3, y: radius * 0.03, across: 2, along: 2, radius: radius * 0.14 });
  const eye = darkEye ? hex(0x2b1a20) : hex(0xb9b255);
  addDome(b, rng, head, radius * 0.27, radius * 0.16, darkEye ? hex(0x4a2b2c) : hex(0xd8cf6a), eye, 0.35);
  addBud(b, move(head, 0, -radius * 0.2, 0), radius * 0.22, radius * 0.22, (v) => 0.35 + v * 0.65, hex(0x7ba257), hex(0x8db566), 8, 2);
}

export function buildGerbera(b: MeshBuilder, length: number, variant: number): void {
  const rng = createRng(1110 + variant);
  const [color, inner, dark] = pick(GERBERA, variant);
  const { head } = flowerStem(b, rng, length, { face: 1.15, radius: 0.0034, nod: 0.024, high: hex(0x9abf74) });
  addGerberaHead(b, rng, head, 0.05, hex(color), hex(inner), dark === 1, 26);
}

const SUNFLOWER = [[0xf7b81c, 0xe39410], [0xf7c93a, 0xf0a51c], [0xd8791c, 0x8d2f14], [0xfbe08a, 0xf2c23c]] as const;

export function buildSunflower(b: MeshBuilder, length: number, variant: number): void {
  const rng = createRng(1120 + variant);
  const [tip, base] = pick(SUNFLOWER, variant);
  const { path, head } = flowerStem(b, rng, length, { face: 1.1, radius: 0.0048, nod: 0.026 });
  const ray = { count: 21, length: 0.042, width: 0.0165, outline: PETALS.pointed, base: hex(base), tip: hex(tip), cup: 0.5, across: 2, along: 6, radius: 0.019, wild: 0.12 };
  addRing(b, rng, head, { ...ray, lean: 1.45, bend: 0.15 });
  addRing(b, rng, head, { ...ray, lean: 1.2, bend: 0.3, length: 0.037, turn: 0.15, y: 0.002 });
  addDome(b, rng, head, 0.0245, 0.009, hex(0x5a3416), hex(0x2c1c12), 0.45, 26, 9);
  // Seeds spiral out from the center.
  for (let k = 0; k < 130; k++) {
    const r = 0.0225 * Math.sqrt((k + 0.5) / 130);
    addBead(b, move(head, Math.sin(k * GOLDEN) * r, 0.0085 - (r / 0.0245) ** 2 * 0.005, Math.cos(k * GOLDEN) * r), 0.0011, k > 85 ? hex(0x9a6420) : hex(0x3a2616), 2.4, 4);
  }
  addRing(b, rng, move(head, 0, -0.002, 0), { count: 14, length: 0.034, width: 0.013, outline: PETALS.pointed, base: hex(0x5d8a3a), tip: hex(0x7fae4e), lean: 1.65, bend: -0.2, radius: 0.012, across: 2, along: 4 });
  stemLeaves(b, rng, path, { count: 4, from: 0.4, to: 0.85, lean: 1.0, leaf: { length: 0.078, width: 0.062, outline: OUTLINES.heart, lobe: 0.16, color: hex(0x4b8035), edgeColor: hex(0x78a752), teeth: 0.07, bend: 0.8, across: 6, along: 14 } });
}

// --- Poppy: crinkled tissue-paper petals on a thin, curving stem ------------------------------

const POPPY = [0xe8452a, 0xf7a531, 0xf7b9a0, 0xfdf6e8] as const;

export function buildPoppy(b: MeshBuilder, length: number, variant: number): void {
  const rng = createRng(1130 + variant);
  const color = hex(pick(POPPY, variant));
  const { head } = flowerStem(b, rng, length, { face: 0.95, radius: 0.0021, nod: 0.03, wobble: 0.014, high: hex(0x8f9c5c) });
  const petal = { width: 0.07, outline: curve([0, 0.2], [0.35, 0.72], [0.7, 1], [0.9, 0.84], [1, 0.45]), base: mixColor(color, hex(0xf5e08a), 0.45), tip: color, ruffle: 0.06, cup: 0.55, across: 10, along: 7, wild: 0.06 };
  addRing(b, rng, head, { ...petal, count: 2, length: 0.046, lean: 1.05, bend: -0.25, turn: 0.2 });
  addRing(b, rng, head, { ...petal, count: 2, length: 0.043, lean: 0.85, bend: -0.2, turn: 0.2 + Math.PI / 2, y: 0.002 });
  addStamens(b, rng, head, { count: 70, lean: 0.95, length: 0.0165, thread: hex(0xf3dc7a), tip: POLLEN, bead: 0.0013 });
  addBud(b, head, 0.013, 0.0052, curve([0, 0.6], [0.6, 1], [0.95, 0.8], [1, 0]), hex(0x9db65e), hex(0xc8d07a), 8, 4);
}

// --- Coneflower: rays that hang back from a spiky orange cone ---------------------------------

const CONEFLOWER = [0xd9679c, 0xf8f3e6, 0xe9733f, 0xf2c94c] as const;

export function buildConeflower(b: MeshBuilder, length: number, variant: number): void {
  const rng = createRng(1140 + variant);
  const color = hex(pick(CONEFLOWER, variant));
  const { path, head } = flowerStem(b, rng, length, { face: 0.7, radius: 0.003 });
  addRing(b, rng, head, { count: 15, length: 0.04, width: 0.0125, outline: PETALS.strap, base: shade(color, 0.85), tip: color, lean: 1.55, bend: 0.55, cup: -0.35, radius: 0.01, across: 2, along: 6, wild: 0.12 });
  addDome(b, rng, head, 0.0165, 0.02, hex(0x9a4a1c), hex(0x7a3a14), 0.3);
  for (let k = 0; k < 120; k++) {
    const lean = 1.6 * Math.sqrt((k + 0.5) / 120);
    const f = head.clone().multiply(growFrame(V(Math.sin(k * GOLDEN) * Math.sin(lean) * 0.0145, Math.cos(lean) * 0.018, Math.cos(k * GOLDEN) * Math.sin(lean) * 0.0145), k * GOLDEN, lean * 0.75));
    addBud(b, f, 0.0065, 0.0012, (v) => 1 - v * 0.95, hex(0xa8481a), k < 40 ? hex(0xb8b04a) : hex(0xf39a35), 3, 1);
  }
  stemLeaves(b, rng, path, { count: 5, from: 0.3, to: 0.7, lean: 0.8, leaf: { length: 0.066, width: 0.021, outline: OUTLINES.lance, color: hex(0x4a7a38), bend: 0.6, across: 4, along: 8, vein: 0.7 } });
}

// --- Calla lily: one smooth sheet wrapped into a funnel around a yellow spike -----------------

const CALLA = [[0xfdfaf2, 0xe5ecc4], [0xf6cf3c, 0xc9d06a], [0xe0702c, 0xf2b04a], [0x7d2f6c, 0x9a9a5c]] as const;

export function buildCalla(b: MeshBuilder, length: number, variant: number): void {
  const rng = createRng(1150 + variant);
  const [color, throat] = pick(CALLA, variant);
  const { head } = flowerStem(b, rng, length - 0.012, { face: 0.3, radius: 0.0042, nod: 0.012, wobble: 0.01, high: hex(0x86b25a) });
  const flare = curve([0, 0.0042], [0.25, 0.0062], [0.55, 0.0115], [0.8, 0.0185], [1, 0.03]);
  b.sheet(
    30,
    14,
    (u, v) => {
      // u = 0 is the tall back of the funnel; u = -1 and 1 overlap low at the front.
      const angle = u * Math.PI * 1.1;
      const back = (1 + Math.cos(Math.min(1, Math.abs(u)) * Math.PI)) / 2;
      const point = Math.exp(-((u / 0.11) ** 2));
      const tall = 0.034 + 0.034 * back ** 0.9 + 0.013 * point;
      const r = flare(v) * (0.72 + 0.28 * back) + 0.007 * point * v ** 4 + (u > 0 ? 0.0009 : 0) * v;
      const y = tall * v - 0.009 * v ** 7 * (1 - point * 0.4);
      return { p: V(Math.sin(angle) * r, y, -Math.cos(angle) * r), c: mixColor(hex(throat), hex(color), v * 1.8) };
    },
    { frame: head },
  );
  addBud(b, move(head, 0, 0.012, -0.001), 0.033, 0.0029, curve([0, 0.8], [0.6, 1], [0.92, 0.7], [1, 0.1]), hex(0xe8b92c), POLLEN, 8, 5);
}

// --- Lily: six long petals curling back, freckled, with rust-colored pollen -------------------

const LILY = [[0xf08cb4, 0xffffff], [0xfdfaf4, 0xe9f0c8], [0xf5a02c, 0xf8c860], [0xd23a6e, 0xf6c0d2]] as const;

function addLily(b: MeshBuilder, rng: Rng, head: THREE.Matrix4, size: number, color: THREE.Color, edge: THREE.Color): void {
  const freckle = shade(color, 0.55);
  const paint = (u: number, v: number) => mixColor(v > 0.15 && v < 0.5 && rng() < 0.2 && Math.abs(u) < 0.7 ? freckle : mixColor(hex(0xc9d88a), color, v * 5), edge, u * u * 0.75);
  for (const [k, slim] of [0.34, 0.46].entries()) {
    addRing(b, rng, head, { count: 3, length: size, width: size * slim, outline: PETALS.pointed, base: color, tip: color, paint, lean: 0.75, bend: 1.15, cup: 0.35, ruffle: 0.02, across: 6, along: 10, turn: k * (Math.PI / 3), y: k * 0.001 });
  }
  for (let k = 0; k < 6; k++) {
    const f = head.clone().multiply(growFrame(V(0, 0, 0), (k / 6) * TAU + 0.5, 0.36));
    addBud(b, f, size * 0.66, size * 0.011, () => 1, hex(0xc9d88a), hex(0xdfe6b4), 3, 1);
    addBead(b, move(f, 0, size * 0.64, 0).multiply(new THREE.Matrix4().makeRotationX(1.2)), size * 0.028, hex(0x9a3f16), 4.5, 4);
  }
  addBud(b, head, size * 0.78, size * 0.016, (v) => (v > 0.9 ? 1.9 : 1), hex(0xb9cc7a), hex(0x8a5a6a), 4, 4);
}

export function buildLily(b: MeshBuilder, length: number, variant: number): void {
  const rng = createRng(1160 + variant);
  const [color, edge] = pick(LILY, variant);
  const { path } = spray(b, rng, length, { heads: 5, from: 0.62, spread: 0.24, drop: 0.16, face: 1.3, radius: 0.0034 }, (frame, k) => {
    if (k === 0 || k > 2) {
      const tall = k === 0 ? 0.046 : 0.038;
      addBud(b, frame, tall, 0.0075, curve([0, 0.5], [0.45, 1], [0.85, 0.6], [1, 0.1]), hex(0x8fae5a), mixColor(hex(color), hex(0xb7c77a), 0.4), 6, 5);
    } else addLily(b, rng, frame, 0.064, hex(color), hex(edge));
  });
  stemLeaves(b, rng, path, { count: 13, from: 0.28, to: 0.9, lean: 0.85, leaf: { length: 0.07, width: 0.013, outline: OUTLINES.lance, color: hex(0x3f7833), bend: 0.6, across: 2, along: 7, vein: 0.4 } });
}

// --- Anthurium: a glossy, heart-shaped shield with an upright spike ---------------------------

const ANTHURIUM = [[0xd2202e, 0xf0d25c], [0xfaf4ee, 0xe9c6b0], [0xb7cf52, 0xe2d98a], [0xf08aa6, 0xf4e2b4]] as const;

export function buildAnthurium(b: MeshBuilder, length: number, variant: number): void {
  const rng = createRng(1170 + variant);
  const [color, spadix] = pick(ANTHURIUM, variant);
  const { path } = flowerStem(b, rng, length, { face: 0.9, radius: 0.0028, nod: 0.012, high: hex(0x7fa352) });
  const c = hex(color);
  const end = path.getPointAt(1);
  addLeaf(b, { frame: alongFrame(end, V(0.1, 0.85, -0.5)), length: 0.078, width: 0.08, outline: OUTLINES.heart, lobe: 0.34, color: c, edgeColor: shade(c, 1.12), bend: 0.4, fold: -0.16, ripple: 0.02, across: 12, along: 16, vein: 0.5 });
  addBud(b, alongFrame(end.clone().add(V(0, 0, -0.001)), V(0.06, 1, 0.42)), 0.046, 0.0036, curve([0, 0.9], [0.5, 1], [0.9, 0.7], [1, 0.1]), hex(spadix), shade(hex(spadix), 1.12), 8, 6);
}

// --- Freesia: cups lined up along an arching tip ----------------------------------------------

const FREESIA = [[0xfdfaf0, 0xf5dd7a], [0xe2477c, 0xf9d48a], [0xf4b52a, 0xf08a2a], [0xa58be0, 0xf6f0e0]] as const;

/** A six-petaled trumpet; also used for agapanthus and stephanotis style florets. */
export function addTrumpet(b: MeshBuilder, rng: Rng, frame: THREE.Matrix4, size: number, color: THREE.Color, throat: THREE.Color, open = 0.35, petals = 6, along = 5): void {
  addRing(b, rng, frame, { count: petals, length: size, width: size * (petals > 5 ? 0.46 : 0.5), base: throat, tip: color, paint: (u, v) => mixColor(throat, mixColor(color, WHITE, u * u * 0.15), v * 2.2 - 0.35), lean: open * 0.35, bend: open * 2.4, cup: 0.5, across: 2, along });
}

export function buildFreesia(b: MeshBuilder, length: number, variant: number): void {
  const rng = createRng(1180 + variant);
  const [color, throat] = pick(FREESIA, variant);
  const green = hex(0x7ba04c);
  const main = addStem(b, [V(0, 0, 0), V(0.004, length * 0.5, 0), V(0, length * 0.8, 0)], 0.0024, 0.0017, hex(0x55803c), green, 6, 6);
  for (const [k, turn] of [0.2, 2.5].entries()) {
    const top = length * (k === 0 ? 1 : 0.82);
    const side = V(Math.sin(turn), 0, Math.cos(turn));
    const from = main.getPointAt(k === 0 ? 1 : 0.72);
    const comb = addStem(b, [from, V(0, top * 0.9, 0).addScaledVector(side, 0.012), V(0, top, 0).addScaledVector(side, 0.042), V(0, top * 0.985, 0).addScaledVector(side, 0.12)], 0.0015, 0.0007, green, green, 5, 10);
    const flowers = 8;
    for (let n = 0; n < flowers; n++) {
      const t = 0.32 + (n / (flowers - 1)) * 0.68;
      const lean = side.clone().multiplyScalar(0.25 + n * 0.08).add(V(vary(rng, 0, 0.12), 1, vary(rng, 0, 0.12)));
      const frame = alongFrame(comb.getPointAt(t), lean, rng() * TAU);
      if (n < 4) {
        addTrumpet(b, rng, frame, 0.042 - n * 0.002, hex(color), hex(throat), 0.5 - n * 0.07);
        addStamens(b, rng, frame, { count: 3, lean: 0.15, length: 0.023, thread: WHITE, tip: WHITE });
      } else addBud(b, frame, 0.025 - n * 0.0022, 0.0042 - (n - 4) * 0.0006, curve([0, 0.4], [0.6, 1], [1, 0.15]), green, n < 6 ? mixColor(hex(color), green, 0.3) : green, 5, 3);
    }
  }
  for (let k = 0; k < 3; k++) addLeaf(b, { frame: growFrame(V(0, length * 0.15, 0), k * 2.1 + rng(), 0.12 + k * 0.06), length: length * 0.6, width: 0.009, outline: OUTLINES.blade, color: hex(0x5f9440), bend: 0.3, fold: 0.5, across: 2, along: 6, vein: 0 });
}

// --- Butterfly ranunculus: glossy open cups dancing on a branching stem -----------------------

const BUTTERFLY = [0xf6a58a, 0xfbe27a, 0xf3c3cf, 0xa83254] as const;

export function buildButterflyRanunculus(b: MeshBuilder, length: number, variant: number): void {
  const rng = createRng(1190 + variant);
  const color = hex(pick(BUTTERFLY, variant));
  const { path, branches } = spray(b, rng, length, { heads: 7, from: 0.35, spread: 0.24, drop: 0.36, face: 0.8, radius: 0.0024 }, (frame, k) => {
    if (k > 4) return addBud(b, frame, 0.013, 0.0065, curve([0, 0.4], [0.5, 1], [1, 0.1]), hex(0x8fae5a), color, 6, 3);
    const petal = { length: 0.026, width: 0.026, base: shade(color, 0.85), tip: mixColor(color, WHITE, 0.2), cup: 0.4, across: 4, along: 4, bend: -0.1 };
    addRing(b, rng, frame, { ...petal, count: 6, lean: 1.25 });
    addRing(b, rng, frame, { ...petal, count: 5, lean: 0.95, length: 0.022, turn: 0.5, y: 0.001 });
    addBall(b, rng, frame, { count: 14, size: [0.004, 0.005], slim: 0.5, leanTo: 1.4, core: 0.002, heart: hex(0x5c6f34), outer: hex(0x7d8a3e), petal: { across: 2, along: 1 } });
    addStamens(b, rng, frame, { count: 20, lean: 1.0, length: 0.0095, thread: hex(0x8a7a3a), tip: hex(0x4a3a2a) });
    return undefined;
  });
  for (const stem of [path, ...branches.slice(0, 3)]) stemLeaves(b, rng, stem, { count: 3, from: 0.3, to: 0.6, lean: 0.7, leaf: { length: 0.036, width: 0.01, outline: OUTLINES.lance, color: hex(0x5f9645), teeth: 0.45, across: 2, along: 8, vein: 0.3 } });
}
