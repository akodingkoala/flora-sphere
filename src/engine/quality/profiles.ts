import type { QualityChoice } from '../../shared/saveSchema';

export type QualityProfileId = Exclude<QualityChoice, 'auto'>;

export interface QualityProfile {
  id: QualityProfileId;
  /** Multiplier on the drawing-buffer resolution. */
  renderScale: number;
  maxPixelRatio: number;
  antialias: boolean;
  shadows: 'off' | 'basic' | 'soft';
  shadowMapSize: number;
  targetFps: 30 | 60;
  /** Planning budgets only. They are hypotheses until measured on real devices (see docs/RENDERING.md). */
  maxDrawCalls: number;
  maxTriangles: number;
  /** Petals, dust motes, sparkle effects. */
  particleDensity: number;
}

export const QUALITY_ORDER: readonly QualityProfileId[] = ['low', 'balanced', 'high', 'ultra'];

export const QUALITY_PROFILES: Record<QualityProfileId, QualityProfile> = {
  low: { id: 'low', renderScale: 0.75, maxPixelRatio: 1, antialias: false, shadows: 'off', shadowMapSize: 0, targetFps: 30, maxDrawCalls: 200, maxTriangles: 150_000, particleDensity: 0.25 },
  balanced: { id: 'balanced', renderScale: 1, maxPixelRatio: 1.5, antialias: true, shadows: 'basic', shadowMapSize: 1024, targetFps: 60, maxDrawCalls: 400, maxTriangles: 500_000, particleDensity: 0.6 },
  high: { id: 'high', renderScale: 1, maxPixelRatio: 2, antialias: true, shadows: 'soft', shadowMapSize: 2048, targetFps: 60, maxDrawCalls: 600, maxTriangles: 1_500_000, particleDensity: 1 },
  ultra: { id: 'ultra', renderScale: 1, maxPixelRatio: 3, antialias: true, shadows: 'soft', shadowMapSize: 4096, targetFps: 60, maxDrawCalls: 800, maxTriangles: 3_000_000, particleDensity: 1.5 },
};
