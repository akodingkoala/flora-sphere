import * as THREE from 'three/webgpu';
import { alongFrame, createRng, curve, growFrame, mixColor, shade, vary, type MeshBuilder } from './meshKit';
import { addBud, addLeaf, addStem, branchPoints, OUTLINES, sideFrame } from './plantParts';

const hex = (value: number) => new THREE.Color(value);
const TAU = Math.PI * 2;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

// --- Lavender: a spray of spikes covered in pointed violet buds -------------------------------

const SPEAR_BUD = curve([0, 0.3], [0.4, 1], [0.75, 0.6], [1, 0.02]);

export function buildLavender(b: MeshBuilder, length: number, variant: number): void {
  const rng = createRng(400 + variant);
  const green = hex(0x3f7a2c);
  const main = addStem(b, [V(0, 0, 0), V(vary(rng, 0, 0.008), length * 0.5, 0), V(vary(rng, 0, 0.012), length * 1.12, vary(rng, 0, 0.01))], 0.0024, 0.0009, green, green, 5);
  const spikes = [{ path: main, from: 0.48, buds: 46 }];
  const branches = 7;
  for (let k = 0; k < branches; k++) {
    const t = 0.34 + k * 0.065;
    const points = branchPoints(main, t, k * 2.4 + vary(rng, 0, 0.3), vary(rng, 0.62, 0.12), length * vary(rng, 0.52 - k * 0.035, 0.04));
    spikes.push({ path: addStem(b, points, 0.0015, 0.0007, green, green, 4, 6), from: 0.22, buds: 36 });
  }

  const violet = hex(0x9c2fc4);
  const pink = hex(0xea9cfb);
  for (const spike of spikes) {
    for (let k = 0; k < spike.buds; k++) {
      const f = k / (spike.buds - 1);
      const size = (0.0145 - 0.006 * f) * vary(rng, 1, 0.15);
      const frame = sideFrame(spike.path, spike.from + (1 - spike.from) * f, k * 2.4, vary(rng, 0.85 - 0.5 * f, 0.2));
      const standOff = new THREE.Matrix4().makeTranslation(0, 0.006 * (1 - f * 0.7), 0);
      addBud(b, frame.multiply(standOff), size, size * 0.21, SPEAR_BUD, shade(violet, vary(rng, 1, 0.2)), pink, 5, 3);
    }
  }

  // Slim, dark leaves up the stem and below each spike.
  for (let k = 0; k < 26; k++) {
    const path = k < 12 ? main : spikes[1 + (k % branches)]!.path;
    addLeaf(b, { frame: sideFrame(path, k < 12 ? 0.25 + k * 0.03 : 0.05 + rng() * 0.25, k * 2.4, vary(rng, 0.8, 0.2)), length: vary(rng, 0.023, 0.006), width: 0.0046, outline: OUTLINES.needle, color: hex(0x2f6a2a), bend: 0.7, across: 2, along: 4, vein: 0 });
  }
}

// --- Baby's breath: a cloud of tiny ruffled blossoms on forking threads -----------------------

export function buildBabyBreath(b: MeshBuilder, length: number, variant: number): void {
  const rng = createRng(500 + variant);
  const green = hex(0x6b7d48);
  const trunk = addStem(b, [V(0, 0, 0), V(0.002, length * 0.25, 0), V(0, length * 0.5, 0)], 0.0019, 0.0014, green, green, 5, 4);
  const arms = 8;
  for (let a = 0; a < arms; a++) {
    const roll = a * 2.4 + vary(rng, 0, 0.25);
    // Inner arms rise to the crown, outer ones spread low, making a soft dome.
    const spread = a === 0 ? 0.05 : 0.34 + 0.1 * a;
    const arm = addStem(b, branchPoints(trunk, 0.62 + 0.38 * (1 - a / arms), roll, spread, length * vary(rng, 0.46 - a * 0.012, 0.03), 0.2), 0.0012, 0.0008, green, green, 4, 4);
    for (let s = 0; s < 4; s++) {
      const twig = addStem(b, branchPoints(arm, s === 0 ? 0.97 : 0.4 + s * 0.17, roll + s * 2.2, s === 0 ? 0.1 : 0.65, length * vary(rng, 0.19, 0.04), 0.3), 0.0007, 0.0005, green, green, 3, 2);
      const tip = twig.getPointAt(1);
      const facing = twig.getTangentAt(1);
      for (let n = 0; n < 7; n++) {
        const frame = alongFrame(tip, facing, n * 2.4 + rng()).multiply(new THREE.Matrix4().makeRotationX(n === 0 ? 0 : vary(rng, 0.95, 0.2)));
        const reach = n === 0 ? 0.009 : vary(rng, 0.011, 0.002);
        const end = V(0, reach, 0).applyMatrix4(frame);
        addStem(b, [tip, V(0, reach / 2, 0).applyMatrix4(frame), end], 0.0004, 0.0004, green, green, 3, 1);
        addBlossom(b, frame.multiply(new THREE.Matrix4().makeTranslation(0, reach, 0)), vary(rng, 0.0056, 0.0008), rng() * TAU);
      }
    }
  }
}

/** One ruffled, many-petaled blossom: a wide frilled cup with a smaller one inside. */
function addBlossom(b: MeshBuilder, frame: THREE.Matrix4, radius: number, turn: number): void {
  const heart = hex(0xcdc2c4);
  const white = hex(0xffffff);
  for (const layer of [0, 1]) {
    const r0 = radius * (layer === 0 ? 1 : 0.58);
    b.sheet(
      8,
      layer === 0 ? 2 : 1,
      (u, v, i) => {
        const angle = u * Math.PI + turn + layer * 0.3;
        const r = r0 * v * (i % 2 === 0 ? 1.03 : 0.95);
        const y = radius * (0.5 * v - (layer === 0 ? 0.62 : 0.2) * v * v + layer * 0.26 + (i % 2 === 0 ? 0.08 : -0.06) * v);
        return { p: V(Math.cos(angle) * r, y, Math.sin(angle) * r), c: mixColor(heart, white, v * 1.5) };
      },
      { frame, wrap: true },
    );
  }
}

// --- Silver dollar eucalyptus: round, dusty leaves on wiry branching twigs --------------------

export function buildEucalyptus(b: MeshBuilder, length: number, variant: number): void {
  const rng = createRng(600 + variant);
  const bark = hex(0x7f8a4e);
  const main = addStem(b, [V(0, 0, 0), V(vary(rng, 0.004, 0.004), length * 0.55, 0), V(vary(rng, 0, 0.015), length * 1.18, vary(rng, 0, 0.01))], 0.0024, 0.0009, hex(0x7a7444), bark, 5);
  const twigs = [{ path: main, from: 0.4, leaves: 16 }];
  const sides = [
    { t: 0.36, roll: 1.5, lean: 0.7, size: 0.62 },
    { t: 0.42, roll: 4.7, lean: 0.75, size: 0.6 },
    { t: 0.55, roll: 0.2, lean: 0.55, size: 0.42 },
    { t: 0.6, roll: 3.3, lean: 0.6, size: 0.4 },
  ];
  for (const s of sides) {
    const points = branchPoints(main, s.t, s.roll + vary(rng, 0, 0.3), s.lean + vary(rng, 0, 0.08), length * s.size, 0.4);
    twigs.push({ path: addStem(b, points, 0.0014, 0.0007, bark, bark, 4, 6), from: 0.28, leaves: 10 });
  }

  const dusty = hex(0x5f8a72);
  const silver = hex(0xa9c6bb);
  for (const twig of twigs) {
    for (let k = 0; k < twig.leaves; k++) {
      const f = k / (twig.leaves - 1);
      const last = k === twig.leaves - 1;
      const frame = sideFrame(twig.path, twig.from + (1 - twig.from) * f, k * 2.5 + vary(rng, 0, 0.4), last ? 0.15 : vary(rng, 0.95, 0.25));
      const petiole = last ? 0.002 : vary(rng, 0.008, 0.002);
      addStem(b, [V(0, 0, 0), V(0, petiole / 2, 0), V(0, petiole, 0)].map((p) => p.applyMatrix4(frame)), 0.0006, 0.0005, bark, bark, 3, 1);
      const size = (0.034 - 0.011 * f) * vary(rng, 1, 0.15);
      const color = mixColor(dusty, silver, rng() * 0.75);
      // Each leaf twists on its stalk, so some show their face and others only an edge.
      const twist = new THREE.Matrix4().makeTranslation(0, petiole, 0).multiply(new THREE.Matrix4().makeRotationY(vary(rng, 0, 1.1)));
      addLeaf(b, { frame: frame.multiply(twist), length: size, width: size * vary(rng, 0.96, 0.08), outline: OUTLINES.coin, color, edgeColor: mixColor(color, silver, 0.35), bend: vary(rng, 0.35, 0.3), fold: 0.12, along: 9, vein: 0.45 });
    }
  }
}

// --- Fern: arching fronds with rows of tapering, toothed leaflets -----------------------------

const FROND = curve([0, 0.35], [0.12, 0.72], [0.35, 1], [0.6, 0.78], [0.85, 0.3], [1, 0.07]);

export function buildFern(b: MeshBuilder, length: number, variant: number): void {
  const rng = createRng(700 + variant);
  const fresh = hex(0x7fae2e);
  const dark = hex(0x3f6d1c);
  const base = V(0, 0.05, 0);
  addStem(b, [V(0, 0, 0), V(0, 0.025, 0), base.clone()], 0.0028, 0.0026, dark, dark, 6, 2);
  const fronds = 7;
  for (let k = 0; k < fronds; k++) {
    const yaw = k * 2.4 + vary(rng, 0, 0.25);
    const size = length * vary(rng, 1.15 - k * 0.04, 0.05);
    const lean = 0.12 + k * 0.1;
    const arch = 0.7 + k * 0.08;
    const frame = growFrame(base, yaw, lean);
    const at = (s: number) => V(0, (Math.sin(s * arch) * size) / arch, ((1 - Math.cos(s * arch)) * size) / arch).applyMatrix4(frame);
    addStem(b, [at(0), at(0.33), at(0.66), at(1)], 0.0014, 0.0003, dark, fresh, 4, 9);

    const pairs = 20;
    for (let n = 0; n < pairs; n++) {
      const f = n / (pairs - 1);
      const s = 0.17 + 0.8 * f;
      // Leaflets lie in the frond's own plane and sweep toward its tip.
      const plane = growFrame(at(s), yaw, lean + s * arch);
      const reach = size * 0.19 * FROND(f);
      for (const side of [-1, 1]) {
        const sweep = new THREE.Matrix4().makeRotationZ(-side * (1.22 - 0.4 * f));
        addLeaf(b, { frame: plane.clone().multiply(sweep), length: reach, width: Math.min(reach * 0.36, size * 0.031), outline: OUTLINES.ovate, color: mixColor(dark, fresh, 0.45 + s * 0.5 + vary(rng, 0, 0.08)), edgeColor: hex(0x9cc84a), bend: 0.35, fold: 0.15, teeth: 0.16, across: 2, along: 8, vein: 0.5 });
      }
    }
    addLeaf(b, { frame: growFrame(at(0.96), yaw, lean + arch), length: size * 0.07, width: 0.0022, outline: OUTLINES.needle, color: fresh, bend: 0.1, across: 2, along: 3, vein: 0 });
  }
}
