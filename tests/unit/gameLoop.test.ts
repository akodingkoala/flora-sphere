import { describe, expect, it } from 'vitest';
import { FixedStepClock, GameLoop, presentationSeconds } from '../../src/engine/time/gameLoop';

const opts = { stepMs: 10, maxFrameMs: 100, maxStepsPerFrame: 5 };

describe('FixedStepClock', () => {
  it('runs whole steps and returns the leftover as interpolation alpha', () => {
    const clock = new FixedStepClock(opts);
    let steps = 0;
    const alpha = clock.advance(25, () => steps++);
    expect(steps).toBe(2);
    expect(alpha).toBeCloseTo(0.5);
  });

  it('clamps very long frames and never exceeds the step cap', () => {
    const clock = new FixedStepClock(opts);
    let steps = 0;
    clock.advance(10_000, () => steps++);
    expect(steps).toBe(5);
    let again = 0;
    clock.advance(0, () => again++);
    expect(again).toBe(0); // backlog was dropped, no spiral
  });

  it('ignores negative time', () => {
    const clock = new FixedStepClock(opts);
    let steps = 0;
    clock.advance(-50, () => steps++);
    expect(steps).toBe(0);
  });
});

describe('GameLoop', () => {
  it('updates on fixed steps and renders every tick', () => {
    let updates = 0;
    let renders = 0;
    const loop = new GameLoop(new FixedStepClock(opts), { update: () => updates++, render: () => renders++ });
    loop.tick(1000); // first tick only establishes the time base
    loop.tick(1030);
    expect(updates).toBe(3);
    expect(renders).toBe(2);
  });

  it('stops simulating while paused but keeps rendering, and does not jump after resume', () => {
    let updates = 0;
    let renders = 0;
    const loop = new GameLoop(new FixedStepClock(opts), { update: () => updates++, render: () => renders++ });
    loop.tick(0);
    loop.pause();
    loop.tick(5000);
    expect(updates).toBe(0);
    expect(renders).toBe(2);
    loop.resume();
    loop.tick(9000);
    loop.tick(9010);
    expect(updates).toBe(1);
  });
});

describe('presentationSeconds', () => {
  it('follows real frame time, clamped, never negative', () => {
    expect(presentationSeconds(40)).toBeCloseTo(0.04);
    expect(presentationSeconds(5000)).toBeCloseTo(0.25);
    expect(presentationSeconds(-10)).toBe(0);
  });

  it('keeps a 2s animation near 2s even at 10 fps (unlike fixed steps capped at 5 per frame)', () => {
    let seconds = 0;
    let frames = 0;
    while (seconds < 2) {
      seconds += presentationSeconds(100);
      frames++;
    }
    expect(frames).toBe(20); // 20 frames at 10 fps = 2s
  });
});
