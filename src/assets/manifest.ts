export type AssetKind = 'texture' | 'model' | 'audio' | 'video' | 'json';

export interface AssetEntry {
  /** Stable ID used by game code. */
  id: string;
  kind: AssetKind;
  /** Path under /public (served as-is) or a bundled URL. */
  url: string;
  /** Load during the loading screen (true) or on demand (false). */
  preload: boolean;
}

/** The first bootstrap draws everything from code; real art arrives through this list. */
export const ASSET_MANIFEST: readonly AssetEntry[] = [];
