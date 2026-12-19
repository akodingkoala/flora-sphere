import * as THREE from 'three/webgpu';
import { curve, growFrame, mixColor, shade, towardTip, vary, type MeshBuilder, type Rng } from './meshKit';
import { addBud } from './plantParts';

export const hex = (value: number) => new THREE.Color(value);
export const TAU = Math.PI * 2;
export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
/** Turning by this much between neighbors is how real plants space petals and leaves. */
export const GOLDEN = 2.399963;

export const move = (frame: THREE.Matrix4, x: number, y: number, z: number) => frame.clone().multiply(new THREE.Matrix4().makeTranslation(x, y, z));

/** Petal outlines: half-width (0..1) from the base to the tip. */
export const PETALS = {
  round: curve([0, 0.3], [0.3, 0.76], [0.62, 1], [0.84, 0.9], [0.95, 0.58], [1, 0]),
  strap: curve([0, 0.45], [0.2, 0.78], [0.6, 1], [0.85, 0.86], [0.95, 0.55], [1, 0]),
  pointed: curve([0, 0.4], [0.3, 0.92], [0.52, 1], [0.8, 0.56], [1, 0]),
  /** Narrow at the base and cut off wide at the end, like a carnation. */
  wedge: curve([0, 0.14], [0.4, 0.5], [0.8, 1], [1, 0.86]),
  thread: curve([0, 0.6], [0.5, 0.8], [0.85, 1], [1, 0.3]),
} as const;

export type Paint = (u: number, v: number) => THREE.Color;

export interface PetalShape {
  length: number;
  width: number;
  outline?: (v: number) => number;
  /** Colors at the base and the tip. `paint` replaces both. */
  base: THREE.Color;
  tip: THREE.Color;
  paint?: Paint;
  /** Radians the petal curls outward from base to tip (negative = inward). */
  bend?: number;
  /** How much the edges rise around the middle. */
  cup?: number;
  /** Waviness of the far edge, in petal widths. */
  ruffle?: number;
  /** How many ripples `ruffle` makes. */
  waves?: number;
  /** Notches cut into the far end, as a share of the length. */
  fringe?: number;
  across?: number;
  along?: number;
}

/** A petal that grows along +Y of its frame. Its face is on the -Z side. */
export function addPetal(b: MeshBuilder, frame: THREE.Matrix4, o: PetalShape, wave = 0): void {
  const { length, width, outline = PETALS.round, base, tip, paint, bend = 0.3, cup = 0.4, ruffle = 0, waves = 5, fringe = 0, across = 2, along = 4 } = o;
  b.sheet(
    across,
    along,
    (u, row, i, j) => {
      const v = towardTip(row);
      const half = (width / 2) * outline(v);
      const cut = fringe > 0 && j === along && i % 2 === 1 ? fringe : 0;
      const s = length * (v - cut);
      const out = Math.abs(bend) < 1e-3 ? 0 : ((1 - Math.cos((s / length) * bend)) * length) / bend;
      const up = Math.abs(bend) < 1e-3 ? s : (Math.sin((s / length) * bend) * length) / bend;
      const lift = -u * u * half * cup + Math.sin(u * waves + wave) * ruffle * width * v * v;
      const a = v * bend;
      return { p: V(u * half, up - Math.sin(a) * lift, out + Math.cos(a) * lift), c: paint ? paint(u, v) : mixColor(base, tip, v) };
    },
    { frame },
  );
}

export interface PetalRing extends PetalShape {
  count: number;
  /** 0 = straight up, about 1.57 = lying flat. */
  lean: number;
  /** Where the ring starts: distance from the middle, and height. */
  radius?: number;
  y?: number;
  turn?: number;
  /** Random variation, 0..1. */
  wild?: number;
}

export function addRing(b: MeshBuilder, rng: Rng, frame: THREE.Matrix4, o: PetalRing): void {
  const { count, lean, radius = 0, y = 0, turn = 0, wild = 0.08 } = o;
  for (let k = 0; k < count; k++) {
    const yaw = turn + (k / count) * TAU + vary(rng, 0, wild * 0.6);
    const size = vary(rng, 1, wild);
    const root = V(Math.sin(yaw) * radius, y, Math.cos(yaw) * radius);
    addPetal(b, frame.clone().multiply(growFrame(root, yaw, lean + vary(rng, 0, wild))), { ...o, length: o.length * size }, rng() * TAU);
  }
}

const HEART = curve([0, 0.3], [0.25, 0.85], [0.5, 1], [0.8, 0.7], [1, 0]);

export interface PetalBall {
  count: number;
  /** Petal lengths in the heart and at the outside. */
  size: readonly [number, number];
  /** Petal width as a share of its length. */
  slim: number;
  /** How far down the outermost petals lean. 1.57 = flat bloom, 2.4 = a full ball. */
  leanTo: number;
  core?: number;
  bend?: readonly [number, number];
  heart: THREE.Color;
  outer: THREE.Color;
  /** How much darker the base of each petal is (1 = same). */
  throat?: number;
  petal?: Partial<PetalShape>;
  wild?: number;
}

/** Petals packed around a ball like a dahlia or mum, small in the heart and larger outside. */
export function addBall(b: MeshBuilder, rng: Rng, frame: THREE.Matrix4, o: PetalBall): void {
  const { count, size, slim, leanTo, core = size[1] * 0.35, bend = [-0.5, 0.2], throat = 0.75, wild = 0.09 } = o;
  // A dark heart behind the petals, so nothing shines through the gaps.
  addBud(b, move(frame, 0, core * 0.1, 0), core * 2.1, core * 1.05, HEART, shade(o.outer, 0.45), shade(o.heart, 0.55), 8, 4);
  for (let k = 0; k < count; k++) {
    const f = (k + 0.5) / count;
    const yaw = k * GOLDEN;
    const lean = 0.06 + (leanTo - 0.06) * f ** 0.6;
    const length = (size[0] + (size[1] - size[0]) * Math.min(1, f * 1.8)) * vary(rng, 1, wild);
    // Short petals in the heart start higher, so the bloom stays domed instead of hollow.
    const raise = Math.max(0, Math.cos(lean)) * (core * 0.8 + (size[1] - length) * 0.85);
    const root = V(Math.sin(yaw) * Math.sin(lean) * core, raise + core, Math.cos(yaw) * Math.sin(lean) * core);
    const tip = shade(mixColor(o.heart, o.outer, f * 1.4), vary(rng, 1, 0.05));
    addPetal(b, frame.clone().multiply(growFrame(root, yaw, lean + vary(rng, 0, wild))), { length, width: length * slim, base: shade(tip, throat), tip, bend: bend[0] + (bend[1] - bend[0]) * f, ...o.petal }, rng() * TAU);
  }
}

const CUPS = {
  /** Opens outward at the rim, like a rose. */
  open: curve([0, 0.14], [0.12, 0.42], [0.35, 0.7], [0.65, 0.87], [0.86, 0.98], [1, 1.08]),
  /** Closes over the heart, like a ranunculus. */
  ball: curve([0, 0.2], [0.18, 0.62], [0.45, 0.95], [0.7, 1], [0.88, 0.9], [1, 0.74]),
  /** A loose trumpet, like a lisianthus. */
  flare: curve([0, 0.12], [0.2, 0.34], [0.45, 0.54], [0.7, 0.78], [0.88, 1.06], [1, 1.3]),
} as const;
const CUP_RISE = curve([0, 0], [0.12, 0.08], [0.35, 0.36], [0.65, 0.73], [0.86, 0.96], [1, 1]);
const CUP_PETAL = curve([0, 0.6], [0.3, 1], [0.72, 1.02], [0.88, 0.86], [0.96, 0.56], [1, 0]);

export interface CupLayer {
  count: number;
  radius: number;
  top: number;
  curl: number;
  /** Half the angle one petal covers, in radians. */
  half: number;
}

export interface CupBloom {
  height: number;
  width: number;
  layers: readonly CupLayer[];
  deep: THREE.Color;
  color: THREE.Color;
  rim: THREE.Color;
  shape?: keyof typeof CUPS;
  /** The rolled-up petal in the middle: how many turns, and how many cells around it. */
  heart?: { turns: number; cells: number; height?: number } | null;
  ruffle?: number;
  across?: number;
  along?: number;
}

/** Wrapped, overlapping petals around a spiral heart: roses, ranunculus and lisianthus. */
export function addCupBloom(b: MeshBuilder, rng: Rng, frame: THREE.Matrix4, o: CupBloom): void {
  const { height, width, layers, deep, color, rim, shape = 'open', heart = { turns: 2.6, cells: 44 }, ruffle = 0.025, across = 8, along = 12 } = o;
  const cup = CUPS[shape];
  if (heart) {
    const tall = heart.height ?? 0.6;
    b.sheet(
      heart.cells,
      heart.cells > 30 ? 4 : 2,
      (u, v) => {
        const t = (u + 1) / 2;
        const r = width * (0.05 + 0.33 * t) * (0.75 + 0.25 * v);
        const angle = t * heart.turns * TAU;
        const y = height * (0.35 + v * (tall + 0.04 * Math.sin(angle * 1.5)) - 0.05 * (1 - t));
        return { p: V(Math.sin(angle) * r, y, Math.cos(angle) * r), c: mixColor(deep, color, v * v * 0.95) };
      },
      { frame },
    );
  }
  layers.forEach((layer, index) => {
    const offset = rng() * TAU;
    for (let k = 0; k < layer.count; k++) {
      const center = offset + (k / layer.count) * TAU + vary(rng, 0, 0.1);
      const top = height * layer.top * vary(rng, 1, 0.035);
      const wave = rng() * TAU;
      const outer = layers.length > 1 ? index / (layers.length - 1) : 1;
      b.sheet(
        across,
        along,
        (u, row) => {
          const v = towardTip(row);
          const angle = center + u * layer.half * CUP_PETAL(v);
          const roll = Math.max(0, (v - 0.72) / 0.28) ** 2;
          // One edge sits outside its neighbor and the other inside, so petals overlap like shingles.
          const r = width * layer.radius * (cup(v) + u * 0.045) + width * layer.curl * roll * (1 + 0.25 * Math.sin(wave + u * 3)) + width * ruffle * 1.6 * Math.sin(wave * 2 + u * 6) * v ** 5;
          const y = top * CUP_RISE(v) - top * layer.curl * 0.5 * roll - top * 0.07 * u * u * v + top * ruffle * Math.sin(wave + u * 4) * v ** 4;
          const light = Math.min(1, 0.2 + v * (0.5 + outer * 0.3) + outer * 0.45 - 0.2 * u ** 4);
          return { p: V(Math.sin(angle) * r, y, Math.cos(angle) * r), c: mixColor(mixColor(deep, color, light), rim, roll * 0.8) };
        },
        { frame },
      );
    }
  });
}

const DOME = curve([0, 1], [0.35, 0.96], [0.7, 0.7], [0.9, 0.36], [1, 0.02]);

/** The button in the middle of a daisy. `speckle` roughens its surface and color. */
export function addDome(b: MeshBuilder, rng: Rng, frame: THREE.Matrix4, radius: number, height: number, rim: THREE.Color, middle: THREE.Color, speckle = 0.2, sides = 14, rings = 5): void {
  b.sheet(
    sides,
    rings,
    (u, v) => {
      const bump = 1 + vary(rng, 0, speckle * 0.3);
      const r = radius * DOME(v) * bump;
      return { p: V(Math.cos(u * Math.PI) * r, v * height * bump, Math.sin(u * Math.PI) * r), c: shade(mixColor(rim, middle, v), vary(rng, 1, speckle)) };
    },
    { frame, wrap: true },
  );
}

const DROP = curve([0, 0.2], [0.5, 1], [1, 0.1]);

/** Round bead along +Y: a berry, seed or pollen tip. */
export function addBead(b: MeshBuilder, frame: THREE.Matrix4, radius: number, color: THREE.Color, stretch = 2, sides = 5): void {
  addBud(b, frame, radius * stretch, radius, DROP, shade(color, 0.8), shade(color, 1.1), sides, sides > 5 ? 4 : 2);
}

/** Fine threads with a pollen tip, in a ring around the middle of an open flower. */
export function addStamens(b: MeshBuilder, rng: Rng, frame: THREE.Matrix4, o: { count: number; lean: number; length: number; thread: THREE.Color; tip: THREE.Color; bead?: number; y?: number }): void {
  const { count, lean, length, thread, tip, bead = length * 0.09, y = 0 } = o;
  for (let k = 0; k < count; k++) {
    const reach = length * vary(rng, 1, 0.15);
    const f = frame.clone().multiply(growFrame(V(0, y, 0), k * GOLDEN, lean * vary(rng, 0.8, 0.2)));
    addBud(b, f, reach, bead * 0.35, () => 1, thread, thread, 3, 1);
    addBead(b, move(f, 0, reach * 0.94, 0), bead, tip, 2, 4);
  }
}
