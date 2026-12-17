export type StemRole = 'showstopper' | 'filler' | 'greenery';
export type StemShape = 'vertical' | 'bushy' | 'trailing';

export interface FlowerDef {
  /** Stable ID used in saves and analytics. Never shown to players. */
  id: string;
  /** Translation key for the player-facing name. */
  nameKey: string;
  role: StemRole;
  shape: StemShape;
  /** Color of the dot in the flower picker (sRGB hex). The 3D model's colors live in worlds/workbench/plants. */
  color: number;
  heightCm: number;
}

export const FLOWERS: readonly FlowerDef[] = [
  { id: 'rose', nameKey: 'flower.rose', role: 'showstopper', shape: 'vertical', color: 0xc8102a, heightCm: 45 },
  { id: 'tulip', nameKey: 'flower.tulip', role: 'showstopper', shape: 'vertical', color: 0xf4703f, heightCm: 40 },
  { id: 'dahlia', nameKey: 'flower.dahlia', role: 'showstopper', shape: 'bushy', color: 0xe88468, heightCm: 50 },
  { id: 'lavender', nameKey: 'flower.lavender', role: 'filler', shape: 'vertical', color: 0xb35fd0, heightCm: 40 },
  { id: 'baby-breath', nameKey: 'flower.babyBreath', role: 'filler', shape: 'bushy', color: 0xf4f0ea, heightCm: 35 },
  { id: 'eucalyptus', nameKey: 'flower.eucalyptus', role: 'greenery', shape: 'trailing', color: 0x7fa88f, heightCm: 45 },
  { id: 'fern', nameKey: 'flower.fern', role: 'greenery', shape: 'bushy', color: 0x6f9c2c, heightCm: 35 },
];

export function getFlower(id: string): FlowerDef | undefined {
  return FLOWERS.find((f) => f.id === id);
}

export interface VaseDef {
  id: string;
  nameKey: string;
  heightCm: number;
}

export const VASES: readonly VaseDef[] = [
  { id: 'cylinder', nameKey: 'vase.cylinder', heightCm: 22 },
  { id: 'round-jar', nameKey: 'vase.roundJar', heightCm: 18 },
  { id: 'bud-vase', nameKey: 'vase.bud', heightCm: 14 },
];

export function getVase(id: string): VaseDef | undefined {
  return VASES.find((v) => v.id === id);
}
