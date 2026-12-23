import { describe, expect, it } from 'vitest';
import { SaveStore, type StorageLike } from '../../src/persistence/saveStore';
import { SAVE_VERSION, defaultSave, parseSave } from '../../src/shared/saveSchema';

class MemoryStorage implements StorageLike {
  data = new Map<string, string>();
  getItem(k: string) {
    return this.data.get(k) ?? null;
  }
  setItem(k: string, v: string) {
    this.data.set(k, v);
  }
}

const valid = {
  version: SAVE_VERSION,
  settings: { locale: 'en', quality: 'auto', reducedMotion: null, tablecloth: 'blue-daisy' },
  bouquets: [{ id: 'b1', vaseId: 'cylinder', stems: [{ flowerId: 'rose' }], savedAt: '2026-12-15T00:00:00.000Z' }],
};

describe('save schema', () => {
  it('accepts a valid save and round-trips it', () => {
    const parsed = parseSave(JSON.parse(JSON.stringify(valid)));
    expect(parsed).toEqual({ ok: true, data: valid });
  });

  it('keeps reading saves from before tablecloths, on the bare bench', () => {
    const { tablecloth: _dropped, ...older } = valid.settings;
    const parsed = parseSave({ ...valid, settings: older });
    expect(parsed.ok && parsed.data.settings.tablecloth).toBe('none');
  });

  it.each([
    ['null', null, 'not-an-object'],
    ['array', [], 'not-an-object'],
    ['future version', { ...valid, version: 99 }, 'unknown-version'],
    ['bad quality', { ...valid, settings: { ...valid.settings, quality: 'insane' } }, 'invalid-shape'],
    ['bad tablecloth', { ...valid, settings: { ...valid.settings, tablecloth: 7 } }, 'invalid-shape'],
    ['bad stem', { ...valid, bouquets: [{ ...valid.bouquets[0], stems: [{ flowerId: 7 }] }] }, 'invalid-shape'],
    ['missing bouquets', { version: SAVE_VERSION, settings: valid.settings }, 'invalid-shape'],
  ])('rejects %s', (_name, input, reason) => {
    expect(parseSave(input)).toEqual({ ok: false, reason });
  });
});

describe('SaveStore', () => {
  it('returns defaults when nothing is saved', () => {
    expect(new SaveStore(new MemoryStorage()).load()).toEqual(defaultSave());
  });

  it('saves and loads', () => {
    const storage = new MemoryStorage();
    const store = new SaveStore(storage);
    const { saved } = store.update((d) => void (d.settings.quality = 'high'));
    expect(saved).toBe(true);
    expect(new SaveStore(storage).load().settings.quality).toBe('high');
  });

  it('keeps a backup of damaged data instead of destroying it', () => {
    const storage = new MemoryStorage();
    storage.setItem('flora-sphere.save', '{not json');
    const store = new SaveStore(storage);
    expect(store.load()).toEqual(defaultSave());
    expect(storage.getItem('flora-sphere.save.backup')).toBe('{not json');
  });

  it('reports failure instead of throwing when storage is full or blocked', () => {
    const blocked: StorageLike = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('full');
      },
    };
    const store = new SaveStore(blocked);
    expect(store.load()).toEqual(defaultSave());
    expect(store.save(defaultSave())).toBe(false);
    expect(new SaveStore(null).save(defaultSave())).toBe(false);
  });
});
