import { QUALITY_ORDER, QUALITY_PROFILES, type QualityProfile, type QualityProfileId } from './profiles';
import type { QualityChoice } from '../../shared/saveSchema';

export interface QualityTuning {
  /** A frame counts as slow when it takes longer than budget * slowFactor. */
  slowFactor: number;
  /** A frame counts as fast when it takes less than budget * fastFactor. */
  fastFactor: number;
  degradeAfterMs: number;
  upgradeAfterMs: number;
  /** Minimum time between any two automatic changes (hysteresis). */
  cooldownMs: number;
  /** Ignore the first stretch after start or resume: shader compiling and uploads cause one-off hitches. */
  warmupMs: number;
  /** Frames longer than this are a stalled or throttled page (background tab), not a rendering cost. */
  ignoreAboveMs: number;
}

export const DEFAULT_TUNING: QualityTuning = { slowFactor: 1.3, fastFactor: 0.6, degradeAfterMs: 2000, upgradeAfterMs: 10_000, cooldownMs: 5000, warmupMs: 3000, ignoreAboveMs: 1000 };

/**
 * Adjusts quality from measured frame times. It steps down quickly when the game is
 * struggling and steps up only after sustained headroom, never during a critical moment,
 * so the quality does not flap. A player's explicit choice always wins.
 */
export class QualityController {
  private index: number;
  private slowMs = 0;
  private fastMs = 0;
  private sinceChangeMs = Number.POSITIVE_INFINITY;
  private choice: QualityChoice = 'auto';
  private warmupLeftMs: number;

  constructor(initial: QualityProfileId, private readonly tuning: QualityTuning = DEFAULT_TUNING) {
    this.index = QUALITY_ORDER.indexOf(initial);
    this.warmupLeftMs = tuning.warmupMs;
  }

  get profile(): QualityProfile {
    return QUALITY_PROFILES[QUALITY_ORDER[this.index] as QualityProfileId];
  }

  get isAutomatic(): boolean {
    return this.choice === 'auto';
  }

  setChoice(choice: QualityChoice): QualityProfile {
    this.choice = choice;
    if (choice !== 'auto') this.index = QUALITY_ORDER.indexOf(choice);
    this.slowMs = 0;
    this.fastMs = 0;
    return this.profile;
  }

  /** Call when the page comes back from the background: measurements restart after a short warm-up. */
  restartWarmup(): void {
    this.warmupLeftMs = this.tuning.warmupMs;
    this.slowMs = 0;
    this.fastMs = 0;
  }

  /** Feed every rendered frame. Returns the new profile when it changed. */
  onFrame(frameMs: number, options: { critical?: boolean } = {}): QualityProfile | null {
    if (frameMs > this.tuning.ignoreAboveMs) {
      this.restartWarmup(); // the page was stalled; what follows is not representative either
      return null;
    }
    this.sinceChangeMs += frameMs;
    if (this.choice !== 'auto' || frameMs <= 0) return null;
    if (this.warmupLeftMs > 0) {
      this.warmupLeftMs -= frameMs;
      return null;
    }

    const budget = 1000 / this.profile.targetFps;
    if (frameMs > budget * this.tuning.slowFactor) {
      this.slowMs += frameMs;
      this.fastMs = 0;
    } else if (frameMs < budget * this.tuning.fastFactor) {
      this.fastMs += frameMs;
      this.slowMs = 0;
    } else {
      this.slowMs = 0;
      this.fastMs = 0;
    }

    if (this.sinceChangeMs < this.tuning.cooldownMs) return null;

    if (this.slowMs >= this.tuning.degradeAfterMs && this.index > 0) return this.move(-1);
    // Automatic upgrades stop at "high": ultra is an explicit player choice.
    const highIndex = QUALITY_ORDER.indexOf('high');
    if (this.fastMs >= this.tuning.upgradeAfterMs && !options.critical && this.index < highIndex) return this.move(1);
    return null;
  }

  private move(direction: 1 | -1): QualityProfile {
    this.index += direction;
    this.slowMs = 0;
    this.fastMs = 0;
    this.sinceChangeMs = 0;
    return this.profile;
  }
}
