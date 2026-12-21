import type { DeviceCapabilities } from '../engine/quality/capabilities';

export function safeLocalStorage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null; // blocked by privacy settings
  }
}

/** What the browser tells us about the device, for choosing the starting picture quality. */
export function readDevice(doc: Document): DeviceCapabilities {
  const view = doc.defaultView;
  const nav = view?.navigator as (Navigator & { deviceMemory?: number }) | undefined;
  return {
    deviceMemoryGb: nav?.deviceMemory ?? null,
    cpuCores: nav?.hardwareConcurrency ?? null,
    devicePixelRatio: view?.devicePixelRatio ?? 1,
    coarsePointer: view?.matchMedia('(pointer: coarse)').matches ?? false,
    backend: 'webgl2', // conservative until the real backend is known
  };
}
