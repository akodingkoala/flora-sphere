import { describe, expect, it } from 'vitest';
import { AnimationService, easings } from '../../src/engine/animation/animationService';

describe('AnimationService', () => {
  it('progresses to 1 and resolves when finished', async () => {
    const anim = new AnimationService();
    const values: number[] = [];
    let done = false;
    const p = anim.play({ durationMs: 100, ease: easings.linear, apply: (v) => values.push(v) }).then(() => (done = true));
    anim.update(0.05);
    expect(values.at(-1)).toBeCloseTo(0.5);
    expect(anim.isAnimating).toBe(true);
    anim.update(0.06);
    await p;
    expect(values.at(-1)).toBe(1);
    expect(done).toBe(true);
    expect(anim.isAnimating).toBe(false);
  });

  it('jumps straight to the end with reduced motion', async () => {
    const anim = new AnimationService();
    anim.setReducedMotion(true);
    let last = -1;
    await anim.play({ durationMs: 5000, apply: (v) => (last = v) });
    expect(last).toBe(1);
    expect(anim.isAnimating).toBe(false);
  });

  it('completeAll finishes running animations', async () => {
    const anim = new AnimationService();
    let last = 0;
    const p = anim.play({ durationMs: 5000, apply: (v) => (last = v) });
    anim.completeAll();
    await p;
    expect(last).toBe(1);
  });
});
