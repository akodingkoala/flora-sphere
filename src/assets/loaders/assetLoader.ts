import type { AssetEntry, AssetKind } from '../manifest';

export type LoadFn = (entry: AssetEntry, signal: AbortSignal) => Promise<unknown>;

export interface LoadProgress {
  loaded: number;
  total: number;
}

export class AssetLoadError extends Error {
  constructor(readonly assetId: string, options?: ErrorOptions) {
    super(`Could not load asset "${assetId}"`, options);
    this.name = 'AssetLoadError';
  }
}

/**
 * Loads manifest entries asynchronously, caches results by ID, reports progress,
 * and disposes assets explicitly. Loaders per kind are registered by the app so this
 * module has no rendering dependency.
 */
export class AssetLoader {
  private readonly loaders = new Map<AssetKind, LoadFn>();
  private readonly cache = new Map<string, unknown>();
  private readonly disposers = new Map<string, () => void>();

  registerLoader(kind: AssetKind, load: LoadFn): void {
    this.loaders.set(kind, load);
  }

  registerDisposer(assetId: string, dispose: () => void): void {
    this.disposers.set(assetId, dispose);
  }

  get<T>(id: string): T | undefined {
    return this.cache.get(id) as T | undefined;
  }

  async load(entries: readonly AssetEntry[], onProgress?: (p: LoadProgress) => void, signal: AbortSignal = new AbortController().signal): Promise<void> {
    const pending = entries.filter((e) => !this.cache.has(e.id));
    const total = entries.length;
    let loaded = total - pending.length;
    onProgress?.({ loaded, total });
    await Promise.all(
      pending.map(async (entry) => {
        const load = this.loaders.get(entry.kind);
        if (!load) throw new AssetLoadError(entry.id, { cause: new Error(`No loader for kind "${entry.kind}"`) });
        try {
          this.cache.set(entry.id, await load(entry, signal));
        } catch (cause) {
          throw new AssetLoadError(entry.id, { cause });
        }
        loaded++;
        onProgress?.({ loaded, total });
      }),
    );
  }

  unload(id: string): void {
    this.disposers.get(id)?.();
    this.disposers.delete(id);
    this.cache.delete(id);
  }

  dispose(): void {
    for (const id of [...this.cache.keys()]) this.unload(id);
  }
}
