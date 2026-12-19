import * as THREE from 'three/webgpu';
import { simpleStem, spike } from './growth';
import { createRng, curve, growFrame, mixColor, shade, vary, type MeshBuilder, type Rng } from './meshKit';
import { GOLDEN, hex, PETALS, V } from './petals';
import { addBud, addLeaf, addStem, branchPoints, OUTLINES, sideFrame } from './plantParts';

const TAPER = curve([0, 0.75], [0.15, 1], [0.5, 0.8], [0.85, 0.32], [1, 0.06]);
const TRIANGLE = curve([0, 1], [0.5, 0.56], [1, 0.12]);
const EVEN = curve([0, 0.6], [0.12, 1], [0.6, 0.92], [0.88, 0.5], [1, 0.12]);

interface Frond {
  yaw: number;
  lean: number;
  arch: number;
  size: number;
  pairs: number;
  /** Longest leaflet, as a share of the frond. */
  reach: number;
  /** Where leaflets start, 0..1 along the frond. */
  from?: number;
  profile?: (f: number) => number;
  sweep?: readonly [number, number];
  color: THREE.Color;
  stem: THREE.Color;
  radius?: number;
}

/** An arching rib with pairs of leaflets. `leaflet` draws one, growing along +Y of its frame. */
function frond(b: MeshBuilder, rng: Rng, base: THREE.Vector3, o: Frond, leaflet: (frame: THREE.Matrix4, length: number, f: number) => void): void {
  const { yaw, lean, arch, size, pairs, reach, from = 0.2, profile = TAPER, sweep = [1.25, 0.6], stem, radius = 0.0014 } = o;
  const frame = growFrame(base, yaw, lean);
  const at = (s: number) => V(0, (Math.sin(s * arch) * size) / arch, ((1 - Math.cos(s * arch)) * size) / arch).applyMatrix4(frame);
  addStem(b, [at(0), at(0.33), at(0.66), at(1)], radius, radius * 0.25, shade(stem, 0.85), stem, 4, 8);
  for (let n = 0; n < pairs; n++) {
    const f = n / (pairs - 1);
    const s = from + (0.99 - from) * f;
    const plane = growFrame(at(s), yaw, lean + s * arch);
    for (const side of [-1, 1]) {
      const turn = new THREE.Matrix4().makeRotationZ(-side * (sweep[0] + (sweep[1] - sweep[0]) * f + vary(rng, 0, 0.04)));
      leaflet(plane.clone().multiply(turn), size * reach * profile(f), f);
    }
  }
}

function addNeedle(b: MeshBuilder, frame: THREE.Matrix4, length: number, radius: number, color: THREE.Color, tip: THREE.Color): void {
  addBud(b, frame, length, radius, (v) => 1 - v * 0.75, color, tip, 3, 1);
}

// --- Ferns ------------------------------------------------------------------------------------

export function buildSwordFern(b: MeshBuilder, length: number, variant: number): void {
  const rng = createRng(4000 + variant);
  const green = hex(0x4f9a34);
  for (let k = 0; k < 3; k++) {
    frond(b, rng, V(0, 0, 0), { yaw: k * 2.1 + 0.5, lean: 0.03 + k * 0.1, arch: 0.35 + k * 0.1, size: length * (1.22 - k * 0.1), pairs: 36, reach: 0.095, profile: EVEN, sweep: [1.45, 1.1], color: green, stem: hex(0x7fa04a) }, (frame, size, f) =>
      addLeaf(b, { frame, length: size, width: size * 0.33, outline: OUTLINES.blade, color: mixColor(shade(green, 0.85), hex(0x8ac654), f), bend: 0.3, across: 2, along: 4, vein: 0.5 }));
  }
}

export function buildLeatherleaf(b: MeshBuilder, length: number, variant: number): void {
  const rng = createRng(4010 + variant);
  const dark = hex(0x1f5a2c);
  const light = hex(0x3f8a44);
  for (let k = 0; k < 2; k++) {
    frond(b, rng, V(0, 0, 0), { yaw: k * 2.6 + 0.3, lean: 0.06 + k * 0.16, arch: 0.45, size: length * (1.2 - k * 0.14), pairs: 11, reach: 0.36, from: 0.4, profile: TRIANGLE, sweep: [1.1, 0.75], color: dark, stem: hex(0x7a8a4a), radius: 0.0019 }, (frame, size, f) => {
      const steps = Math.max(2, Math.round(7 * (1 - f * 0.7)));
      for (let n = 0; n < steps; n++) {
        const s = (n + 0.6) / steps;
        for (const side of [-1, 1]) {
          const sub = frame.clone().multiply(new THREE.Matrix4().makeTranslation(0, size * s, 0)).multiply(new THREE.Matrix4().makeRotationZ(-side * 0.95));
          addLeaf(b, { frame: sub, length: size * 0.2 * (1.15 - s * 0.8), width: size * 0.085 * (1.15 - s * 0.6), outline: OUTLINES.ovate, teeth: 0.3, color: mixColor(dark, light, vary(rng, 0.45, 0.35)), bend: 0.2, across: 2, along: 5, vein: 0.4 });
        }
      }
      addLeaf(b, { frame, length: size * 1.05, width: size * 0.05, outline: OUTLINES.blade, color: light, bend: 0.2, across: 2, along: 4, vein: 0.4 });
    });
  }
}

/** Plumosa, sprengeri and tree fern are all asparagus ferns: threads of tiny needles. */
function buildNeedleFern(b: MeshBuilder, length: number, variant: number, o: { seed: number; plumes: number; sprigs: number; needles: number; needle: number; thick: number; arch: number; flat: boolean; dark: number; light: number; reach: number }): void {
  const rng = createRng(o.seed + variant);
  const dark = hex(o.dark);
  const light = hex(o.light);
  for (let k = 0; k < o.plumes; k++) {
    frond(b, rng, V(0, 0, 0), { yaw: k * GOLDEN + vary(rng, 0, 0.3), lean: 0.04 + k * 0.07, arch: o.arch + k * 0.12, size: length * (1.2 - k * 0.06), pairs: o.sprigs, reach: o.reach, from: 0.3, sweep: [1.2, 0.6], color: dark, stem: light, radius: 0.0011 }, (frame, size) => {
      const tilt = o.flat ? frame : frame.clone().multiply(new THREE.Matrix4().makeRotationX(vary(rng, 0, 0.8)));
      addNeedle(b, tilt, size, 0.0005, dark, light);
      for (let n = 0; n < o.needles; n++) {
        const s = (n + 0.5) / o.needles;
        const roll = o.flat ? (n % 2) * Math.PI + Math.PI / 2 : n * GOLDEN;
        const spot = tilt.clone().multiply(growFrame(V(0, size * s, 0), roll, vary(rng, 0.85, 0.2)));
        addNeedle(b, spot, length * o.needle * vary(rng, 1 - s * 0.4, 0.2), o.thick, mixColor(dark, light, rng() * 0.6), light);
      }
    });
  }
}

export const buildPlumosa = (b: MeshBuilder, length: number, variant: number) =>
  buildNeedleFern(b, length, variant, { seed: 4020, plumes: 4, sprigs: 14, needles: 12, needle: 0.05, thick: 0.0005, arch: 0.8, flat: true, dark: 0x3f8a34, light: 0x8fc46a, reach: 0.27 });
export const buildSprengeri = (b: MeshBuilder, length: number, variant: number) =>
  buildNeedleFern(b, length, variant, { seed: 4030, plumes: 5, sprigs: 11, needles: 11, needle: 0.075, thick: 0.0008, arch: 1.25, flat: false, dark: 0x4f9234, light: 0x9acb58, reach: 0.15 });
export const buildTreeFern = (b: MeshBuilder, length: number, variant: number) =>
  buildNeedleFern(b, length, variant, { seed: 4040, plumes: 6, sprigs: 10, needles: 11, needle: 0.1, thick: 0.00045, arch: 0.45, flat: false, dark: 0x1f5a3a, light: 0x4f8f62, reach: 0.22 });

// --- Conifers ---------------------------------------------------------------------------------

export function buildPine(b: MeshBuilder, length: number, variant: number): void {
  const rng = createRng(4050 + variant);
  const bark = hex(0x7a5a3c);
  const main = simpleStem(b, rng, length * 1.02, 0.0036, 0.016, shade(bark, 0.8), bark);
  const arms = [main];
  for (let k = 0; k < 4; k++) arms.push(addStem(b, branchPoints(main, 0.38 + k * 0.12, k * 2.4 + rng(), 0.6, length * 0.34, 0.5), 0.0022, 0.0012, bark, bark, 5, 4));
  for (const arm of arms) {
    spike(b, rng, arm, { count: arm === main ? 340 : 170, from: arm === main ? 0.36 : 0.2, lean: [0.85, 0.35], wild: 0.2 }, (frame) =>
      addNeedle(b, frame, vary(rng, 0.047, 0.008), 0.0005, hex(0x1f5230), hex(0x4f8a4a)));
  }
}

/** Cypress and cedar: flat sprays of scaly green cords. */
function buildScaly(b: MeshBuilder, length: number, variant: number, o: { seed: number; dark: number; light: number; arms: number; lean: number; reach: number; droop: number }): void {
  const rng = createRng(o.seed + variant);
  const dark = hex(o.dark);
  const light = hex(o.light);
  const main = simpleStem(b, rng, length * 1.12, 0.0026, 0.02, hex(0x7a5c40), dark);
  const cord = (path: THREE.CatmullRomCurve3, count: number, size: number) =>
    spike(b, rng, path, { count, from: 0.12, lean: [0.55, 0.4], wild: 0.15 }, (frame, f) => addBud(b, frame, size * (1.1 - f * 0.4), size * 0.2, (v) => 1 - v * 0.8, dark, light, 3, 1));
  for (let k = 0; k < o.arms; k++) {
    const f = k / (o.arms - 1);
    const arm = addStem(b, branchPoints(main, 0.28 + 0.62 * f, k * GOLDEN, o.lean, length * o.reach * (1.15 - f * 0.75), o.droop), 0.001, 0.0006, dark, light, 4, 4);
    cord(arm, 26, 0.009);
    for (let n = 0; n < 5; n++) {
      const frame = sideFrame(arm, 0.3 + n * 0.14, (n % 2) * Math.PI + k, 0.6);
      const reach = length * o.reach * 0.42 * (1.1 - n * 0.14) * (1.1 - f * 0.4);
      const twig = addStem(b, [0, 0.5, 1].map((s) => V(0, reach * s, 0).applyMatrix4(frame)), 0.0008, 0.0005, dark, light, 3, 2);
      cord(twig, 13, 0.008);
    }
  }
  cord(main, 50, 0.01);
}

export const buildCypress = (b: MeshBuilder, length: number, variant: number) => buildScaly(b, length, variant, { seed: 4060, dark: 0x2f6a34, light: 0x6fa04a, arms: 12, lean: 0.85, reach: 0.42, droop: 0.1 });
export const buildCedar = (b: MeshBuilder, length: number, variant: number) => buildScaly(b, length, variant, { seed: 4070, dark: 0x6f8a2a, light: 0xc9c84a, arms: 14, lean: 0.42, reach: 0.32, droop: 0.5 });

// --- Palms ------------------------------------------------------------------------------------

export function buildRobelliniPalm(b: MeshBuilder, length: number, variant: number): void {
  const rng = createRng(4080 + variant);
  const green = hex(0x2f7238);
  for (let k = 0; k < 2; k++) {
    frond(b, rng, V(0, 0, 0), { yaw: k * 2.4 + 0.3, lean: 0.02 + k * 0.2, arch: 0.5, size: length * (1.15 - k * 0.15), pairs: 30, reach: 0.42, from: 0.3, profile: EVEN, sweep: [1.0, 0.25], color: green, stem: hex(0x7fa04e), radius: 0.0022 }, (frame, size) =>
      addLeaf(b, { frame, length: size, width: 0.0062, outline: OUTLINES.blade, color: shade(green, vary(rng, 1, 0.12)), edgeColor: hex(0x4f9a4a), bend: 0.55, fold: 0.5, across: 2, along: 6, vein: 0.3 }));
  }
}

export function buildFishtailPalm(b: MeshBuilder, length: number, variant: number): void {
  const rng = createRng(4090 + variant);
  const green = hex(0x2c6a34);
  const ragged = (v: number) => PETALS.wedge(v) * (v > 0.9 ? 0.9 : 1);
  for (let k = 0; k < 3; k++) {
    frond(b, rng, V(0, 0, 0), { yaw: k * 2.2 + 0.4, lean: 0.04 + k * 0.17, arch: 0.4, size: length * (1.1 - k * 0.1), pairs: 8, reach: 0.27, from: 0.32, profile: EVEN, sweep: [0.95, 0.4], color: green, stem: hex(0x6f9248), radius: 0.0019 }, (frame, size) => {
      const long = rng() < 0.5 ? -1 : 1;
      b.sheet(8, 7, (u, v, i, j) => {
        // One corner of every leaflet runs longer, like half a fish's tail.
        const cut = j === 7 && i % 2 === 1 ? 0.09 : 0;
        return { p: V(u * size * 0.21 * ragged(v), size * (v - cut + u * long * 0.2 * v * v), 0.16 * size * v * v - Math.abs(u) * size * 0.03), c: shade(mixColor(green, hex(0x4f9a4a), v * 0.6), vary(rng, 1, 0.04)) };
      }, { frame, vein: 0.35 });
    });
  }
}

export function buildAccordionPalm(b: MeshBuilder, length: number, variant: number): void {
  const rng = createRng(4100 + variant);
  const green = hex(0x3f7f3a);
  for (let k = 0; k < 3; k++) {
    const root = growFrame(V(0, 0, 0), k * 2.1 + 0.4, 0.06 + k * 0.12);
    const tall = length * 0.28;
    addStem(b, [0, 0.5, 1].map((s) => V(0, tall * s, 0).applyMatrix4(root)), 0.0024, 0.002, green, green, 5, 3);
    const size = length * (0.92 - k * 0.08);
    const bend = 0.4;
    b.sheet(20, 12, (u, v, i) => {
      const half = size * 0.125 * OUTLINES.lance(v);
      const pleat = (i % 2 === 0 ? 1 : -1) * half * 0.09;
      return { p: V(u * half, (Math.sin(v * bend) * size) / bend, ((1 - Math.cos(v * bend)) * size) / bend + pleat), c: shade(mixColor(green, hex(0x7fb55a), v * 0.5 + u * u * 0.2), i % 2 === 0 ? 1.12 : 0.85) };
    }, { frame: root.clone().multiply(growFrame(V(0, tall, 0), 0, vary(rng, 0.02, 0.03))) });
  }
}

// --- Grasses ----------------------------------------------------------------------------------

function buildGrass(b: MeshBuilder, length: number, variant: number, o: { seed: number; blades: number; width: number; bend: number; color: number; light: number }): void {
  const rng = createRng(o.seed + variant);
  for (let k = 0; k < o.blades; k++) {
    const f = k / o.blades;
    const size = length * vary(rng, 1.3, 0.12);
    const color = shade(mixColor(hex(o.color), hex(o.light), rng() * 0.6), vary(rng, 1, 0.1));
    addLeaf(b, { frame: growFrame(V(Math.sin(k * GOLDEN) * 0.006 * f, 0, Math.cos(k * GOLDEN) * 0.006 * f), k * GOLDEN, 0.02 + f * 0.2), length: size, width: o.width, outline: OUTLINES.blade, color, bend: 0.25 + f * o.bend * vary(rng, 1, 0.3), fold: 0.4, across: 2, along: 9, vein: 0 });
  }
}

export const buildBearGrass = (b: MeshBuilder, length: number, variant: number) => buildGrass(b, length, variant, { seed: 4110, blades: 64, width: 0.0022, bend: 0.8, color: 0x4f7a42, light: 0x9ab86a });
export const buildLilyGrass = (b: MeshBuilder, length: number, variant: number) => buildGrass(b, length, variant, { seed: 4120, blades: 26, width: 0.0095, bend: 1.9, color: 0x1f5a2c, light: 0x3f8a3c });
