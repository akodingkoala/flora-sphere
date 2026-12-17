import { describe, expect, it, vi } from 'vitest';
import { AssetLoadError, AssetLoader } from '../../src/assets/loaders/assetLoader';
import type { AssetEntry } from '../../src/assets/manifest';

const entry = (id: string, kind: AssetEntry['kind'] = 'json'): AssetEntry => ({ id, kind, url: `/${id}`, preload: true });

describe('AssetLoader', () => {
  it('loads, caches and reports progress', async () => {
    const loader = new AssetLoader();
    const load = vi.fn(async (e: AssetEntry) => ({ id: e.id }));
    loader.registerLoader('json', load);
    const progress: number[] = [];
    await loader.load([entry('a'), entry('b')], (p) => progress.push(p.loaded));
    expect(progress.at(-1)).toBe(2);
    expect(loader.get('a')).toEqual({ id: 'a' });
    await loader.load([entry('a')]);
    expect(load).toHaveBeenCalledTimes(2); // 'a' came from the cache the second time
  });

  it('reports which asset failed', async () => {
    const loader = new AssetLoader();
    loader.registerLoader('json', async () => {
      throw new Error('boom');
    });
    await expect(loader.load([entry('broken')])).rejects.toMatchObject({ assetId: 'broken', name: 'AssetLoadError' });
    await expect(loader.load([entry('x', 'audio')])).rejects.toBeInstanceOf(AssetLoadError);
  });

  it('disposes assets explicitly', async () => {
    const loader = new AssetLoader();
    loader.registerLoader('json', async () => ({}));
    const dispose = vi.fn();
    await loader.load([entry('a')]);
    loader.registerDisposer('a', dispose);
    loader.unload('a');
    expect(dispose).toHaveBeenCalledTimes(1);
    expect(loader.get('a')).toBeUndefined();
  });
});
