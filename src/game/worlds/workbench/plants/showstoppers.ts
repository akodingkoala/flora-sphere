import * as THREE from 'three/webgpu';
import { alongFrame, createRng, curve, growFrame, mixColor, shade, towardTip, vary, type MeshBuilder, type Rng } from './meshKit';
import { addCupBloom, hex, TAU, V } from './petals';
import { addBud, addLeaf, addStem, OUTLINES, sideFrame } from './plantParts';


// --- Tulip: smooth closed egg of overlapping petals, slim stem, broad folded blades -----------

/** Orange, pink, yellow, coral: one per variant. */
const TULIP_COLORS = [0xf4703f, 0xf29ab8, 0xf8bd3c, 0xe25b5b] as const;
const TULIP_EGG = curve([0, 0.26], [0.05, 0.56], [0.14, 0.82], [0.26, 0.95], [0.42, 1], [0.6, 0.97], [0.8, 0.8], [0.93, 0.54], [1, 0.24]);
const TULIP_PETAL = curve([0, 0.7], [0.25, 1], [0.65, 1], [0.84, 0.92], [0.94, 0.72], [0.985, 0.4], [1, 0]);

export function buildTulip(b: MeshBuilder, length: number, variant: number): void {
  const rng = createRng(100 + variant);
  const stemLow = hex(0x5c9a4c);
  const stemHigh = hex(0x8cc06a);
  const bendX = vary(rng, 0, 0.012);
  const path = addStem(b, [V(0, 0, 0), V(bendX, length * 0.5, 0.004), V(0, length, 0)], 0.0034, 0.003, stemLow, stemHigh, 8);

  const color = hex(TULIP_COLORS[variant % TULIP_COLORS.length]!);
  const pale = mixColor(color, hex(0xffffff), 0.22);
  const height = 0.064;
  const radius = 0.0215;
  const frame = alongFrame(V(0, length - 0.001, 0), path.getTangentAt(1), rng() * TAU);

  // Inner petals first (taller, tucked in), then the outer ones that wrap them.
  for (const layer of [0, 1]) {
    for (let k = 0; k < 3; k++) {
      const center = (k / 3) * TAU + layer * (TAU / 6);
      const tall = height * (layer === 0 ? 1 : 0.95) * vary(rng, 1, 0.03);
      const grow = layer === 0 ? 0.93 : 1.03;
      b.sheet(
        12,
        16,
        (u, row) => {
          const v = towardTip(row);
          const angle = center + u * 1.08 * TULIP_PETAL(v);
          // A raised middle and tucked edges give each petal its own soft, rounded lobe.
          const lobe = 1.08 - 0.24 * Math.abs(u) ** 2.2;
          const r = radius * grow * TULIP_EGG(v) * lobe;
          const y = tall * (v - 0.05 * u * u * v * v);
          return { p: V(Math.sin(angle) * r, y, Math.cos(angle) * r), c: mixColor(color, pale, 0.2 + v * 0.45 - u * u * 0.5) };
        },
        { frame },
      );
    }
  }

  // Leaves grow with the stem, so they never cover the bloom of a short tulip.
  const growth = length / 0.22;
  const leaf = hex(0x6fae5c);
  const leaves = [
    { yaw: 0.4, lean: 0.2, length: 0.17, bend: 0.35 },
    { yaw: 2.7, lean: 0.28, length: 0.15, bend: 0.45 },
    { yaw: 4.6, lean: 0.55, length: 0.11, bend: 0.75 },
  ];
  for (const l of leaves) {
    const yaw = l.yaw + vary(rng, 0, 0.6);
    addLeaf(b, {
      frame: growFrame(V(0, 0.035 * growth, 0), yaw, l.lean),
      length: l.length * growth,
      width: l.length * 0.3 * Math.min(1, growth),
      outline: OUTLINES.blade,
      color: leaf,
      edgeColor: hex(0x93cb7a),
      bend: l.bend,
      fold: 0.45,
      across: 6,
      along: 12,
      vein: 0.25,
    });
  }
}

// --- Rose: spiral heart inside cupped petals whose rims roll outward --------------------------

/** Deep heart, petal, rim: red, white, pink, yellow. */
const ROSE = [[0x5e0410, 0xc8102a, 0xd21a2c], [0xdcd2a6, 0xfbf5e6, 0xffffff], [0xb8456e, 0xf08cae, 0xf8b4c8], [0xd98a1c, 0xf8c93c, 0xfbdb74]] as const;

export function buildRose(b: MeshBuilder, length: number, variant: number): void {
  const rng = createRng(200 + variant);
  const [deep, color, rim] = ROSE[variant % ROSE.length]!;
  const green = hex(0x4d7a35);
  const path = addStem(b, [V(0, 0, 0), V(vary(rng, 0, 0.008), length * 0.45, vary(rng, 0, 0.006)), V(0, length, 0)], 0.0032, 0.0028, hex(0x7d8a45), green, 7);
  const frame = alongFrame(V(0, length, 0), path.getTangentAt(1), rng() * TAU);
  addCupBloom(b, rng, frame, {
    height: 0.058,
    width: 0.041,
    deep: hex(deep),
    color: hex(color),
    rim: hex(rim),
    layers: [
      { count: 3, radius: 0.46, top: 1.0, curl: 0.02, half: 1.15 },
      { count: 4, radius: 0.6, top: 1.02, curl: 0.05, half: 1.0 },
      { count: 5, radius: 0.77, top: 1.0, curl: 0.1, half: 0.9 },
      { count: 5, radius: 0.95, top: 0.95, curl: 0.19, half: 0.9 },
    ],
  });

  // Green cup and five pointed sepals under the bloom.
  addBud(b, frame.clone().multiply(new THREE.Matrix4().makeTranslation(0, -0.006, 0)), 0.014, 0.0075, curve([0, 0.35], [0.5, 1], [1, 0.7]), green, green, 8, 3);
  for (let k = 0; k < 5; k++) {
    addLeaf(b, { frame: frame.clone().multiply(growFrame(V(0, -0.004, 0), (k / 5) * TAU, vary(rng, 1.4, 0.1))), length: 0.033, width: 0.012, outline: OUTLINES.ovate, color: hex(0x5c8f3c), bend: vary(rng, -0.1, 0.75), along: 6, across: 2, vein: 0 });
  }

  // Sprigs of saw-toothed leaves, and a few thorns.
  const sprigs = [0.46, 0.6, 0.74];
  sprigs.forEach((t, i) => addRoseSprig(b, rng, path, t, i * 2.5 + vary(rng, 0.4, 0.3), i === 1 ? 1 : 3));
  for (let k = 0; k < 5; k++) {
    addBud(b, sideFrame(path, 0.35 + k * 0.1, rng() * TAU, 1.3), 0.006, 0.0016, curve([0, 1], [1, 0.02]), green, hex(0x8a5a3a), 4, 1);
  }
}

export function addRoseSprig(b: MeshBuilder, rng: Rng, path: THREE.CatmullRomCurve3, t: number, roll: number, leaflets: number, scale = 1): void {
  const frame = sideFrame(path, t, roll, 1.0);
  const reach = (leaflets > 1 ? 0.028 : 0.012) * scale;
  const twig = addStem(b, [path.getPointAt(t), V(0, reach * 0.5, 0.001).applyMatrix4(frame), V(0, reach, 0).applyMatrix4(frame)], 0.0012, 0.0009, hex(0x5c7a3c), hex(0x5c7a3c), 5, 3);
  const color = hex(0x3f7534);
  const leaf = (at: number, side: number, size: number) =>
    addLeaf(b, { frame: sideFrame(twig, at, 0, 0).multiply(new THREE.Matrix4().makeRotationZ(side)).multiply(new THREE.Matrix4().makeRotationX(vary(rng, 0.1, 0.15))), length: size, width: size * 0.66, outline: OUTLINES.ovate, color: shade(color, vary(rng, 1, 0.12)), bend: vary(rng, 0.5, 0.2), fold: 0.3, teeth: 0.11, across: 4, along: 18 });
  leaf(1, 0, 0.042 * scale);
  if (leaflets > 1) {
    leaf(0.6, 1.15, 0.032 * scale);
    leaf(0.55, -1.15, 0.032 * scale);
  }
}

// --- Dahlia: a ball of cupped, overlapping petals on a nodding stem ---------------------------

const DAHLIA_PETAL = curve([0, 0.42], [0.35, 0.82], [0.62, 1], [0.82, 0.92], [0.94, 0.62], [1, 0]);

/** Petal, throat, outer blush: coral, burgundy, cream, pink. */
const DAHLIA = [[0xd9472b, 0xa82c1a, 0xf7c9b4], [0x8a1a3c, 0x54091f, 0xb84a68], [0xf4e6c4, 0xe2c27e, 0xffffff], [0xd0609a, 0x98336c, 0xf7cfe2]] as const;

export function buildDahlia(b: MeshBuilder, length: number, variant: number): void {
  const rng = createRng(300 + variant);
  const green = hex(0x4f8a35);
  const nod = 0.03;
  const path = addStem(b, [V(0, 0, 0), V(-0.004, length * 0.45, 0), V(0.002, length * 0.8, 0.006), V(0, length, nod)], 0.0038, 0.003, hex(0x6f9a48), green, 8, 14);
  const tilt = new THREE.Vector3(0, 1, 0.62).normalize();
  const base = path.getPointAt(1);
  const bloom = alongFrame(base, tilt);

  const [color, deep, blush] = DAHLIA[variant % DAHLIA.length]!.map(hex) as [THREE.Color, THREE.Color, THREE.Color];
  const count = 136;
  const ball = V(0, 0.026, 0);
  for (let k = 0; k < count; k++) {
    const f = (k + 0.5) / count;
    const yaw = k * 2.399963;
    // 0 = straight up out of the heart, about 130 degrees = folded down under the bloom.
    const lean = 0.1 + 1.85 * f ** 0.62;
    const size = 0.016 + 0.018 * Math.min(1, f * 2.2);
    const core = 0.004 + 0.012 * Math.sqrt(f);
    const root = V(Math.sin(yaw) * Math.sin(lean) * core, Math.cos(lean) * core * 0.8, Math.cos(yaw) * Math.sin(lean) * core).add(ball);
    const petal = mixColor(color, blush, (f - 0.25) * 1.05 + vary(rng, 0, 0.05));
    const throat = mixColor(deep, color, f);
    b.sheet(
      4,
      6,
      (u, row) => {
        const v = towardTip(row);
        const half = size * 0.41 * DAHLIA_PETAL(v);
        // Deep cup: the edges curl up around the middle, and the tip turns back out.
        const cup = -(u * u) * half * 0.7 - Math.sin(v * Math.PI) * size * -0.1;
        return { p: V(u * half, v * size, cup + v * v * size * 0.08), c: mixColor(throat, petal, v * 1.15 - 0.1 + u * u * 0.25) };
      },
      { frame: bloom.clone().multiply(growFrame(root, yaw, lean + vary(rng, 0, 0.09))) },
    );
  }

  // Green bracts hugging the underside.
  for (let k = 0; k < 9; k++) {
    addLeaf(b, { frame: bloom.clone().multiply(growFrame(V(0, 0.001, 0), (k / 9) * TAU + vary(rng, 0, 0.15), vary(rng, 1.75, 0.25))), length: vary(rng, 0.034, 0.004), width: 0.015, outline: OUTLINES.ovate, color: hex(0x4f8a35), bend: vary(rng, 0.5, 0.4), along: 6, across: 2, vein: 0.5 });
  }

  // Big saw-toothed leaves in pairs.
  const leaves = [
    { t: 0.4, roll: 1.4, lean: 1.1, size: 0.072 },
    { t: 0.42, roll: 4.5, lean: 0.95, size: 0.066 },
    { t: 0.56, roll: 3.4, lean: 0.4, size: 0.1 },
    { t: 0.6, roll: 0.6, lean: 0.85, size: 0.066 },
  ];
  for (const l of leaves) {
    addLeaf(b, { frame: sideFrame(path, l.t, l.roll + vary(rng, 0, 0.25), l.lean), length: l.size, width: l.size * 0.58, outline: OUTLINES.ovate, color: shade(hex(0x44812f), vary(rng, 1, 0.1)), edgeColor: hex(0x6da547), bend: vary(rng, 0.7, 0.3), fold: 0.3, teeth: 0.09, ripple: 0.05, across: 6, along: 18 });
  }
}
