import type { StemRole } from '../items/flowerCatalog';

/** Language-independent guidance codes. The UI maps them to translated text (`guidance.<code>`). */
export const GUIDANCE_CODES = [
  'start-with-showstopper',
  'add-showstopper',
  'add-greenery',
  'add-filler',
  'make-focal-count-odd',
  'bouquet-shorter-than-vase',
  'balanced',
] as const;

export type GuidanceCode = (typeof GUIDANCE_CODES)[number];

export interface StemLike {
  role: StemRole;
  heightCm: number;
}

export type RoleCounts = Record<StemRole, number>;

export const ROLES: readonly StemRole[] = ['showstopper', 'greenery', 'filler']; // also the tie-break priority
export const TARGET_SHARE = 1 / 3;
/** A role is "off balance" when it is more than this far below one third of the stems. */
export const SHARE_TOLERANCE = 0.12;

export function countRoles(stems: readonly StemLike[]): RoleCounts {
  const counts: RoleCounts = { showstopper: 0, filler: 0, greenery: 0 };
  for (const s of stems) counts[s.role]++;
  return counts;
}

export interface Balance {
  total: number;
  counts: RoleCounts;
  shares: RoleCounts;
}

export function evaluateBalance(stems: readonly StemLike[]): Balance {
  const counts = countRoles(stems);
  const total = stems.length;
  const share = (n: number) => (total === 0 ? 0 : n / total);
  return { total, counts, shares: { showstopper: share(counts.showstopper), filler: share(counts.filler), greenery: share(counts.greenery) } };
}

/** Bouquet should be at least as tall as the vase (and up to about double). */
export function isShorterThanVase(stems: readonly StemLike[], vaseHeightCm: number): boolean {
  if (stems.length === 0) return false;
  const tallest = Math.max(...stems.map((s) => s.heightCm));
  return tallest < vaseHeightCm;
}

/**
 * Ordered guidance, most useful first. Guidance is always a gentle suggestion:
 * nothing here blocks the player or ends a session.
 */
export function evaluateGuidance(stems: readonly StemLike[], vaseHeightCm: number): GuidanceCode[] {
  if (stems.length === 0) return ['start-with-showstopper'];

  const { counts, shares } = evaluateBalance(stems);
  const out: GuidanceCode[] = [];

  const deficits = ROLES.map((role) => ({ role, deficit: TARGET_SHARE - shares[role] })).filter((d) => d.deficit > SHARE_TOLERANCE);
  deficits.sort((a, b) => b.deficit - a.deficit); // stable: ties keep ROLES order
  for (const { role } of deficits) out.push(role === 'showstopper' ? 'add-showstopper' : role === 'greenery' ? 'add-greenery' : 'add-filler');

  if (counts.showstopper >= 2 && counts.showstopper % 2 === 0) out.push('make-focal-count-odd');
  if (isShorterThanVase(stems, vaseHeightCm)) out.push('bouquet-shorter-than-vase');

  return out.length > 0 ? out : ['balanced'];
}
