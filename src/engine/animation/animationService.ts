export type Easing = (t: number) => number;

export const easings = {
  linear: ((t) => t) as Easing,
  easeInOutCubic: ((t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)) as Easing,
  easeOutCubic: ((t) => 1 - Math.pow(1 - t, 3)) as Easing,
};

interface ActiveTween {
  elapsedMs: number;
  durationMs: number;
  ease: Easing;
  apply: (value: number) => void;
  done: () => void;
}

export interface PlayOptions {
  durationMs: number;
  ease?: Easing;
  /** Called every step with the eased progress 0..1. Always called with 1 at the end. */
  apply: (value: number) => void;
}

/**
 * Orchestrates timed, presentation-only animations (e.g. the bouquet spin).
 * It never owns gameplay state. With reduced motion on, animations jump to their end value.
 */
export class AnimationService {
  private active: ActiveTween[] = [];
  private reducedMotion = false;

  setReducedMotion(value: boolean): void {
    this.reducedMotion = value;
  }

  play(options: PlayOptions): Promise<void> {
    if (this.reducedMotion || options.durationMs <= 0) {
      options.apply(1);
      return Promise.resolve();
    }
    return new Promise<void>((resolve) => {
      this.active.push({
        elapsedMs: 0,
        durationMs: options.durationMs,
        ease: options.ease ?? easings.easeInOutCubic,
        apply: options.apply,
        done: resolve,
      });
    });
  }

  update(stepSeconds: number): void {
    if (this.active.length === 0) return;
    const finished: ActiveTween[] = [];
    for (const tween of this.active) {
      tween.elapsedMs += stepSeconds * 1000;
      const t = Math.min(tween.elapsedMs / tween.durationMs, 1);
      tween.apply(t >= 1 ? 1 : tween.ease(t));
      if (t >= 1) finished.push(tween);
    }
    if (finished.length > 0) {
      this.active = this.active.filter((t) => !finished.includes(t));
      for (const t of finished) t.done();
    }
  }

  /** Finishes every running animation immediately (used when leaving a state early). */
  completeAll(): void {
    const running = this.active;
    this.active = [];
    for (const t of running) {
      t.apply(1);
      t.done();
    }
  }

  get isAnimating(): boolean {
    return this.active.length > 0;
  }
}
