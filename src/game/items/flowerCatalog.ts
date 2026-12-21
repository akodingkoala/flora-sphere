import { FLOWER_LIST } from './flowerList';

export type StemRole = 'showstopper' | 'filler' | 'greenery';
export type StemShape = 'vertical' | 'bushy' | 'trailing';

/** Headings inside a category, in the order they appear. */
export const FLOWER_GROUPS = ['focal', 'line', 'secondary', 'airy', 'eucalyptus', 'leafy', 'fern', 'bigLeaf', 'texture'] as const;
export type FlowerGroup = (typeof FLOWER_GROUPS)[number];

export interface FlowerDef {
  /** Stable ID used in saves and analytics. Never shown to players. */
  id: string;
  /** Translation key for the player-facing name. */
  nameKey: string;
  role: StemRole;
  group: FlowerGroup;
  shape: StemShape;
  /** How many colors the player can choose from. Left out for plants that come in one color. */
  colors?: number;
  /** Height of a medium stem. Use stemHeightCm() for the height of a chosen size. */
  heightCm: number;
}

/** Every flower, filler and greenery can be added in each of these heights. */
export const STEM_SIZES = ['short', 'medium', 'tall'] as const;
export type StemSize = (typeof STEM_SIZES)[number];

const SIZE_SCALE: Readonly<Record<StemSize, number>> = { short: 0.75, medium: 1, tall: 1.3 };

export function stemHeightCm(flower: FlowerDef, size: StemSize): number {
  return flower.heightCm * SIZE_SCALE[size];
}

export const colorCount = (flower: FlowerDef): number => flower.colors ?? 1;

export const FLOWERS: readonly FlowerDef[] = FLOWER_LIST;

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
