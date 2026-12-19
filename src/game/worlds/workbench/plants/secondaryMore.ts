import * as THREE from 'three/webgpu';
import { pick } from './focalRound';
import { spray, stemLeaves, flowerStem } from './growth';
import { alongFrame, createRng, curve, growFrame, mixColor, shade, vary, type MeshBuilder, type Rng } from './meshKit';
import { addBead, addDome, addPetal, addRing, addStamens, GOLDEN, hex, move, PETALS, V } from './petals';
import { addBud, addLeaf, addStem, OUTLINES } from './plantParts';

const WHITE = hex(0xfffdf6);
const GREEN = hex(0x7ba552);
const YELLOW = hex(0xf3cf3f);

// --- Alstroemeria: wide outer petals and narrow, tiger-striped inner ones ---------------------

const ALSTROEMERIA = [0xf19bb8, 0xf9cf3a, 0xfaf4ec, 0xf0843c] as const;

export function buildAlstroemeria(b: MeshBuilder, length: number, variant: number): void {
  const rng = createRng(1500 + variant);
  const color = hex(pick(ALSTROEMERIA, variant));
  const stripe = hex(0x6b1f2c);
  const striped = (u: number, v: number) => (v > 0.35 && v < 0.85 && Math.abs(Math.abs(u) - 0.5) < 0.1 && rng() < 0.75 ? stripe : mixColor(v < 0.75 ? hex(0xf9dc6a) : color, color, v * 0.8));
  const { path } = spray(b, rng, length, { heads: 6, from: 0.72, spread: 0.17, drop: 0.12, face: 1.2, radius: 0.0028 }, (frame, k) => {
    if (k === 5) return addBud(b, frame, 0.026, 0.006, curve([0, 0.5], [0.6, 1], [1, 0.2]), GREEN, color, 6, 4);
    const base = mixColor(color, hex(0xc9d88a), 0.4);
    addRing(b, rng, frame, { count: 3, length: 0.036, width: 0.026, outline: PETALS.wedge, base, tip: color, lean: 0.5, bend: 0.75, cup: 0.35, across: 4, along: 6 });
    addRing(b, rng, frame, { count: 3, length: 0.037, width: 0.0145, outline: PETALS.pointed, base, tip: color, paint: striped, lean: 0.4, bend: 0.8, cup: 0.4, across: 8, along: 7, turn: Math.PI / 3, y: 0.001 });
    addStamens(b, rng, frame, { count: 5, lean: 0.3, length: 0.025, thread: mixColor(color, WHITE, 0.4), tip: hex(0x7a6a4a) });
    return undefined;
  });
  stemLeaves(b, rng, path, { count: 12, from: 0.35, to: 0.74, lean: 1.0, leaf: { length: 0.064, width: 0.0125, outline: OUTLINES.lance, color: hex(0x5a9440), bend: 0.5, across: 2, along: 6, vein: 0.5 } });
}

// --- China aster and tiny Monte Casino asters -------------------------------------------------

const ASTER = [0x6b3fb0, 0xf07aa8, 0xfaf6f0, 0xc92a4a] as const;

export function buildAster(b: MeshBuilder, length: number, variant: number): void {
  const rng = createRng(1510 + variant);
  const color = hex(pick(ASTER, variant));
  const { path, branches } = spray(b, rng, length, { heads: 6, from: 0.36, spread: 0.23, drop: 0.28, face: 0.8 }, (frame) => {
    const ray = { count: 22, width: 0.0042, outline: PETALS.strap, base: shade(color, 0.85), tip: color, cup: 0.4, across: 2, along: 3, radius: 0.005, wild: 0.1 };
    addRing(b, rng, frame, { ...ray, length: 0.019, lean: 1.4 });
    addRing(b, rng, frame, { ...ray, length: 0.0165, lean: 1.1, turn: 0.14, y: 0.001 });
    addRing(b, rng, frame, { ...ray, count: 18, length: 0.0125, lean: 0.8, bend: -0.2, turn: 0.07, y: 0.002 });
    addDome(b, rng, frame, 0.0072, 0.0058, YELLOW, hex(0xe3a82a), 0.35, 10, 4);
    for (let k = 0; k < 7; k++) addLeaf(b, { frame: move(frame, 0, -0.002, 0).multiply(growFrame(V(0, 0, 0), k * 0.9, 1.7)), length: 0.015, width: 0.0045, outline: OUTLINES.lance, color: hex(0x5f9645), bend: 0.3, across: 2, along: 3, vein: 0 });
  });
  for (const stem of [path, ...branches]) stemLeaves(b, rng, stem, { count: 5, from: 0.25, to: 0.8, lean: 0.8, leaf: { length: 0.036, width: 0.014, outline: OUTLINES.ovate, color: hex(0x4f8038), teeth: 0.25, across: 2, along: 8, vein: 0.5 } });
}

const MONTE_CASINO = [0x7a6ad8, 0xfdfbf6, 0xf0a6c4, 0xa884dc] as const;

export function buildMonteCasino(b: MeshBuilder, length: number, variant: number): void {
  const rng = createRng(1520 + variant);
  const color = hex(pick(MONTE_CASINO, variant));
  const twig = hex(0x6f8f48);
  const daisy = (frame: THREE.Matrix4) => {
    addRing(b, rng, frame, { count: 11, length: vary(rng, 0.0088, 0.001), width: 0.0026, outline: PETALS.strap, base: color, tip: color, lean: 1.25, bend: 0.1, across: 2, along: 2, radius: 0.0014 });
    addBead(b, frame, 0.0021, YELLOW, 1.2, 5);
  };
  const { path, branches } = spray(b, rng, length, { heads: 8, from: 0.28, spread: 0.2, drop: 0.34, face: 0.3, radius: 0.0022, color: twig }, daisy);
  for (const stem of [path, ...branches]) {
    for (let k = 0; k < 6; k++) {
      const t = 0.5 + k * 0.085;
      const start = stem.getPointAt(Math.min(1, t));
      const yaw = k * GOLDEN + rng();
      const out = V(Math.sin(yaw), 1.2, Math.cos(yaw)).normalize();
      const end = start.clone().addScaledVector(out, vary(rng, 0.021, 0.005));
      addStem(b, [start, start.clone().lerp(end, 0.5), end], 0.0005, 0.0004, twig, twig, 3, 1);
      daisy(alongFrame(end, out.clone().add(V(0, 0, 0.3)), rng()));
    }
    stemLeaves(b, rng, stem, { count: 9, from: 0.2, to: 0.95, lean: 0.8, leaf: { length: 0.02, width: 0.0026, outline: OUTLINES.needle, color: hex(0x55843c), across: 2, along: 2, vein: 0 } });
  }
}

// --- Ornamental kale: a frilly rosette, bright in the heart -----------------------------------

const KALE = [[0x9a4fb4, 0x7fa07a], [0xfbf6e0, 0x86ab74], [0xe58ab4, 0x7fa07a], [0xcfe08e, 0x6f9c52]] as const;

export function buildKale(b: MeshBuilder, length: number, variant: number): void {
  const rng = createRng(1530 + variant);
  const [heart, outer] = pick(KALE, variant);
  const { head } = flowerStem(b, rng, length - 0.005, { face: 0.75, radius: 0.0062, low: hex(0x9cae84), high: hex(0xb7c49c) });
  const count = 30;
  for (let k = 0; k < count; k++) {
    const f = k / (count - 1);
    const size = 0.02 + 0.031 * f ** 0.7;
    const lean = 0.1 + 1.3 * f ** 0.8;
    const leaf = mixColor(hex(heart), hex(outer), (f - 0.5) * 2.2);
    const edge = mixColor(leaf, f > 0.6 ? hex(heart) : WHITE, 0.35);
    const wave = k * 1.7;
    addPetal(b, head.clone().multiply(growFrame(V(0, 0.016 * (1 - f), 0), k * GOLDEN, lean)), { length: size, width: size * 1.15, outline: PETALS.round, base: mixColor(leaf, WHITE, 0.3), tip: leaf, paint: (u, v) => mixColor(mixColor(mixColor(leaf, WHITE, 0.4), leaf, v * 2), edge, Math.max(Math.abs(u), v) ** 6), bend: -0.35 + f * 0.4, cup: 0.45, ruffle: 0.075, waves: 15, across: 16, along: 5 }, wave);
  }
}

// --- Mini cymbidium: small orchids along an arching stem --------------------------------------

const CYMBIDIUM = [[0xb9cf62, 0xc23a52], [0xfaf7ec, 0xe9a6b8], [0xe79ab0, 0xa82c4c], [0xe9c74a, 0xb5482a]] as const;

function addOrchid(b: MeshBuilder, rng: Rng, frame: THREE.Matrix4, size: number, color: THREE.Color, lip: THREE.Color): void {
  addRing(b, rng, frame, { count: 5, length: size, width: size * 0.5, outline: PETALS.round, base: mixColor(color, WHITE, 0.2), tip: color, lean: 1.2, bend: -0.1, cup: 0.3, across: 4, along: 5, turn: Math.PI / 5, wild: 0.05 });
  addPetal(b, frame.clone().multiply(growFrame(V(0, 0.001, 0), 0, 0.55)), { length: size * 0.75, width: size * 0.62, base: hex(0xfbf3d4), tip: lip, paint: (_u, v) => mixColor(hex(0xfbf3d4), lip, v * 2 - 0.8), bend: 1.3, cup: 0.8, ruffle: 0.06, across: 4, along: 5 });
  addBud(b, frame, size * 0.36, size * 0.09, curve([0, 0.8], [1, 0.9]), mixColor(color, WHITE, 0.4), WHITE, 5, 2);
}

export function buildCymbidium(b: MeshBuilder, length: number, variant: number): void {
  const rng = createRng(1540 + variant);
  const [color, lip] = pick(CYMBIDIUM, variant);
  const green = hex(0x8fa850);
  const path = addStem(b, [V(0, 0, 0), V(-0.006, length * 0.5, 0), V(0.002, length * 0.9, 0.004), V(0.03, length * 1.14, 0.02)], 0.0034, 0.0018, hex(0x6f8f42), green, 6, 12);
  const count = 11;
  for (let k = 0; k < count; k++) {
    const f = k / (count - 1);
    const start = path.getPointAt(0.4 + 0.6 * f);
    const side = k % 2 === 0 ? -1 : 1;
    const out = V(side * vary(rng, 0.85, 0.1), 0.35, 0.75).normalize();
    const end = start.clone().addScaledVector(out, 0.02 * (1.1 - f * 0.5));
    addStem(b, [start, start.clone().lerp(end, 0.5).add(V(0, 0.002, 0)), end], 0.0012, 0.0012, green, hex(color), 4, 2);
    const frame = alongFrame(end, V(side * 0.45, 0.15, 1));
    if (k > count - 3) addBud(b, frame, 0.017, 0.006, curve([0, 0.5], [0.5, 1], [1, 0.1]), green, hex(color), 6, 3);
    else {
      // Roll each orchid upright, so its lip hangs at the bottom.
      addOrchid(b, rng, frame.multiply(new THREE.Matrix4().makeRotationY(uprightRoll(frame))), 0.029 * (1.05 - f * 0.25), hex(color), hex(lip));
    }
  }
}

/** Angle that turns a sideways-facing frame until its +Z side points down. */
function uprightRoll(frame: THREE.Matrix4): number {
  const x = new THREE.Vector3();
  const z = new THREE.Vector3();
  frame.extractBasis(x, new THREE.Vector3(), z);
  return Math.atan2(-x.y, -z.y);
}
