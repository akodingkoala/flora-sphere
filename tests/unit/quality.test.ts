import { describe, expect, it } from 'vitest';
import { selectInitialProfile } from '../../src/engine/quality/capabilities';
import { QualityController, DEFAULT_TUNING } from '../../src/engine/quality/qualityController';
import { QUALITY_PROFILES } from '../../src/engine/quality/profiles';

const NO_WARMUP = { ...DEFAULT_TUNING, warmupMs: 0 };
const caps = { deviceMemoryGb: 8, cpuCores: 8, devicePixelRatio: 2, coarsePointer: false, backend: 'webgl2' as const };

describe('selectInitialProfile', () => {
  it('picks low for weak devices', () => {
    expect(selectInitialProfile({ ...caps, deviceMemoryGb: 2 })).toBe('low');
    expect(selectInitialProfile({ ...caps, cpuCores: 2 })).toBe('low');
  });
  it('never picks ultra automatically', () => {
    expect(selectInitialProfile({ ...caps, backend: 'webgpu', deviceMemoryGb: 32, cpuCores: 32 })).not.toBe('ultra');
  });
  it('is conservative on touch devices', () => {
    expect(selectInitialProfile({ ...caps, coarsePointer: true, deviceMemoryGb: 4 })).toBe('balanced');
  });
  it('copes with missing information', () => {
    expect(selectInitialProfile({ ...caps, deviceMemoryGb: null, cpuCores: null })).toBe('balanced');
  });
});

function feed(controller: QualityController, ms: number, frames: number) {
  let changed = null;
  for (let i = 0; i < frames; i++) changed = controller.onFrame(ms) ?? changed;
  return changed;
}

describe('QualityController', () => {
  it('steps down after sustained slow frames', () => {
    const c = new QualityController('high', NO_WARMUP);
    const changed = feed(c, 50, 100); // 50ms frames for 5s, budget ~16ms
    expect(changed?.id).toBe('balanced');
  });

  it('does not change on a short hitch', () => {
    const c = new QualityController('high', NO_WARMUP);
    expect(feed(c, 60, 10)).toBeNull();
    expect(c.profile.id).toBe('high');
  });

  it('steps up only after long headroom, and never past high automatically', () => {
    const c = new QualityController('balanced', NO_WARMUP);
    expect(feed(c, 5, 1000)).toBeNull(); // 5s of headroom is not enough yet (needs 10s)
    expect(feed(c, 5, 1100)?.id).toBe('high'); // past 10s of sustained headroom
    feed(c, 5, 20_000); // plenty more headroom
    expect(c.profile.id).toBe('high'); // ultra is a player choice only
  });

  it('waits out the cooldown before changing again (no oscillation)', () => {
    const c = new QualityController('high', { ...NO_WARMUP, cooldownMs: 5000 });
    feed(c, 50, 100); // degrade
    expect(c.profile.id).toBe('balanced');
    expect(feed(c, 50, 20)).toBeNull(); // 1s later: still cooling down
  });

  it('does not upgrade during a critical moment', () => {
    const c = new QualityController('balanced', NO_WARMUP);
    let changed = null;
    for (let i = 0; i < 4000; i++) changed = c.onFrame(5, { critical: true }) ?? changed;
    expect(changed).toBeNull();
  });

  it('respects an explicit player choice', () => {
    const c = new QualityController('balanced', NO_WARMUP);
    c.setChoice('ultra');
    expect(c.profile).toBe(QUALITY_PROFILES.ultra);
    expect(feed(c, 100, 500)).toBeNull();
    expect(c.isAutomatic).toBe(false);
    c.setChoice('auto');
    expect(c.isAutomatic).toBe(true);
  });

  it('ignores load-time hitches during warm-up', () => {
    const c = new QualityController('high'); // default tuning: 3s warm-up
    expect(feed(c, 60, 50)).toBeNull(); // 3s of slow frames are ignored
    expect(c.profile.id).toBe('high');
    expect(feed(c, 60, 100)?.id).toBe('balanced'); // but real, sustained slowness afterwards still counts
  });

  it('treats a stalled page (very long frame) as not representative, and warms up again', () => {
    const c = new QualityController('high', { ...NO_WARMUP, warmupMs: 1000 });
    feed(c, 16, 100); // warm-up over, healthy
    expect(c.onFrame(5000)).toBeNull(); // page was suspended
    expect(feed(c, 60, 15)).toBeNull(); // slow frames right after the stall are ignored
    expect(c.profile.id).toBe('high');
  });
});
