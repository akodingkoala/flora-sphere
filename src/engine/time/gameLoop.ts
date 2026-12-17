export interface FixedStepOptions {
  /** Simulation step length in milliseconds. */
  stepMs: number;
  /** Longest frame we will simulate; longer gaps (tab switch, breakpoint) are clamped. */
  maxFrameMs: number;
  /** Safety valve: never run more than this many steps in one frame. */
  maxStepsPerFrame: number;
}

export const DEFAULT_STEP_OPTIONS: FixedStepOptions = { stepMs: 1000 / 60, maxFrameMs: 250, maxStepsPerFrame: 5 };

/** Accumulates real time and runs fixed-size simulation steps. */
export class FixedStepClock {
  private accumulator = 0;

  constructor(private readonly options: FixedStepOptions = DEFAULT_STEP_OPTIONS) {}

  /** Returns the render interpolation alpha in [0, 1). */
  advance(frameMs: number, update: (stepSeconds: number) => void): number {
    const { stepMs, maxFrameMs, maxStepsPerFrame } = this.options;
    this.accumulator += Math.min(Math.max(frameMs, 0), maxFrameMs);
    let steps = 0;
    while (this.accumulator >= stepMs && steps < maxStepsPerFrame) {
      update(stepMs / 1000);
      this.accumulator -= stepMs;
      steps++;
    }
    if (steps === maxStepsPerFrame) this.accumulator %= stepMs; // drop the backlog instead of spiralling
    return this.accumulator / stepMs;
  }

  reset(): void {
    this.accumulator = 0;
  }
}

/**
 * Presentation animation (tweens) follows real frame time, clamped so a stalled
 * page does not jump. Gameplay rules use the fixed steps above. This keeps a 2-second spin
 * lasting about 2 seconds even on a slow device.
 */
export function presentationSeconds(frameMs: number, maxFrameMs: number = DEFAULT_STEP_OPTIONS.maxFrameMs): number {
  return Math.min(Math.max(frameMs, 0), maxFrameMs) / 1000;
}

export interface LoopHooks {
  update(stepSeconds: number): void;
  render(alpha: number, frameMs: number): void;
}

/**
 * The one central game loop. It does not own a timer: the renderer's animation loop
 * calls `tick(now)`, so rendering and simulation can never run before the renderer is ready.
 */
export class GameLoop {
  private last: number | null = null;
  private paused = false;

  constructor(private readonly clock: FixedStepClock, private readonly hooks: LoopHooks) {}

  tick(nowMs: number): void {
    const frameMs = this.last === null ? 0 : nowMs - this.last;
    this.last = nowMs;
    const alpha = this.paused ? 0 : this.clock.advance(frameMs, (dt) => this.hooks.update(dt));
    this.hooks.render(alpha, frameMs);
  }

  pause(): void {
    this.paused = true;
  }

  resume(): void {
    this.paused = false;
    this.last = null;
    this.clock.reset();
  }

  get isPaused(): boolean {
    return this.paused;
  }
}
