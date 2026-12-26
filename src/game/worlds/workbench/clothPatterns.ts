import type { TableclothId } from '../../items/tablecloths';
import { BLUE_DAISY } from './blueDaisyPattern';
import type { ClothPattern } from './clothPattern';
import { CREAM_DAMASK } from './damaskPattern';
import { PINK_TULIP_VINE } from './tulipVinePattern';

/** The pattern of every cloth the player can pick. The bare bench ('none') has none. */
export const CLOTH_PATTERNS: Record<Exclude<TableclothId, 'none'>, ClothPattern> = {
  'blue-daisy': BLUE_DAISY,
  'cream-damask': CREAM_DAMASK,
  'pink-tulip': PINK_TULIP_VINE,
};
