/**
 * Versioned save-data format. This is the only "protocol" the game has today:
 * it is shared by the client store and (later) any cloud-save backend.
 * It contains stable, language-independent IDs only - never display text.
 */
export const SAVE_VERSION = 1;

export type QualityChoice = 'auto' | 'low' | 'balanced' | 'high' | 'ultra';
export const QUALITY_CHOICES: readonly QualityChoice[] = ['auto', 'low', 'balanced', 'high', 'ultra'];

export interface SavedBouquet {
  id: string;
  vaseId: string;
  stems: { flowerId: string }[];
  savedAt: string; // ISO date
}

export interface SettingsData {
  locale: string | null; // null = follow the browser
  quality: QualityChoice;
  reducedMotion: boolean | null; // null = follow the system
  tablecloth: string; // a tablecloth ID; 'none' = the bare wooden bench. Older saves without it get 'none'
}

export interface SaveData {
  version: typeof SAVE_VERSION;
  settings: SettingsData;
  bouquets: SavedBouquet[];
}

export type ParseResult =
  | { ok: true; data: SaveData }
  | { ok: false; reason: 'not-an-object' | 'unknown-version' | 'invalid-shape' };

export function defaultSave(): SaveData {
  return { version: SAVE_VERSION, settings: { locale: null, quality: 'auto', reducedMotion: null, tablecloth: 'none' }, bouquets: [] };
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

function parseBouquet(v: unknown): SavedBouquet | null {
  if (!isRecord(v)) return null;
  const { id, vaseId, stems, savedAt } = v;
  if (typeof id !== 'string' || typeof vaseId !== 'string' || typeof savedAt !== 'string' || !Array.isArray(stems)) return null;
  const parsed: { flowerId: string }[] = [];
  for (const s of stems) {
    if (!isRecord(s) || typeof s['flowerId'] !== 'string') return null;
    parsed.push({ flowerId: s['flowerId'] });
  }
  return { id, vaseId, stems: parsed, savedAt };
}

export function parseSave(raw: unknown): ParseResult {
  if (!isRecord(raw)) return { ok: false, reason: 'not-an-object' };
  if (raw['version'] !== SAVE_VERSION) return { ok: false, reason: 'unknown-version' };
  const settings = raw['settings'];
  const bouquets = raw['bouquets'];
  if (!isRecord(settings) || !Array.isArray(bouquets)) return { ok: false, reason: 'invalid-shape' };

  const locale = settings['locale'];
  const quality = settings['quality'];
  const reduced = settings['reducedMotion'];
  const cloth = settings['tablecloth'];
  if (locale !== null && typeof locale !== 'string') return { ok: false, reason: 'invalid-shape' };
  if (typeof quality !== 'string' || !QUALITY_CHOICES.includes(quality as QualityChoice)) return { ok: false, reason: 'invalid-shape' };
  if (reduced !== null && typeof reduced !== 'boolean') return { ok: false, reason: 'invalid-shape' };
  if (cloth !== undefined && typeof cloth !== 'string') return { ok: false, reason: 'invalid-shape' };

  const parsedBouquets: SavedBouquet[] = [];
  for (const b of bouquets) {
    const pb = parseBouquet(b);
    if (!pb) return { ok: false, reason: 'invalid-shape' };
    parsedBouquets.push(pb);
  }
  return {
    ok: true,
    data: { version: SAVE_VERSION, settings: { locale, quality: quality as QualityChoice, reducedMotion: reduced, tablecloth: cloth ?? 'none' }, bouquets: parsedBouquets },
  };
}
