import type { QualityProfileId } from './profiles';

export interface DeviceCapabilities {
  /** GB of RAM as reported by the browser (rounded, may be missing). */
  deviceMemoryGb: number | null;
  cpuCores: number | null;
  devicePixelRatio: number;
  coarsePointer: boolean;
  backend: 'webgpu' | 'webgl2';
}

/**
 * Chooses a safe starting profile from measured capabilities (not user-agent strings).
 * "ultra" is never chosen automatically: players opt in.
 */
export function selectInitialProfile(caps: DeviceCapabilities): QualityProfileId {
  const memory = caps.deviceMemoryGb;
  const cores = caps.cpuCores;
  if ((memory !== null && memory <= 2) || (cores !== null && cores <= 2)) return 'low';
  if (caps.coarsePointer) return memory !== null && memory >= 6 && (cores ?? 0) >= 8 ? 'high' : 'balanced';
  if (caps.backend === 'webgpu' && (memory ?? 0) >= 8 && (cores ?? 0) >= 8) return 'high';
  return 'balanced';
}
