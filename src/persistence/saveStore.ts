import { defaultSave, parseSave, type SaveData } from '../shared/saveSchema';

/** The subset of the Storage API we use, so tests can pass a fake. */
export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export const SAVE_KEY = 'flora-sphere.save';

/**
 * Reads and writes the player's save. If stored data is damaged or from an unknown version,
 * the original text is kept under a ".backup" key (never silently destroyed) and a fresh save is used.
 */
export class SaveStore {
  constructor(private readonly storage: StorageLike | null, private readonly key: string = SAVE_KEY) {}

  load(): SaveData {
    if (!this.storage) return defaultSave();
    let text: string | null;
    try {
      text = this.storage.getItem(this.key);
    } catch {
      return defaultSave(); // storage blocked (private mode, policy)
    }
    if (text === null) return defaultSave();

    let raw: unknown;
    try {
      raw = JSON.parse(text);
    } catch {
      this.backup(text);
      return defaultSave();
    }
    const result = parseSave(raw);
    if (result.ok) return result.data;
    this.backup(text);
    return defaultSave();
  }

  /** Returns false when the save could not be written (full or blocked storage). */
  save(data: SaveData): boolean {
    if (!this.storage) return false;
    try {
      this.storage.setItem(this.key, JSON.stringify(data));
      return true;
    } catch {
      return false;
    }
  }

  update(mutator: (draft: SaveData) => void): { data: SaveData; saved: boolean } {
    const data = this.load();
    mutator(data);
    return { data, saved: this.save(data) };
  }

  private backup(text: string): void {
    try {
      this.storage?.setItem(`${this.key}.backup`, text);
    } catch {
      /* nothing more we can do */
    }
  }
}
