import { describe, expect, it, vi } from 'vitest';
import { AudioService } from '../../src/engine/audio/audioService';

describe('AudioService', () => {
  it('stays locked until a gesture unlocks it, then resumes a suspended context', async () => {
    const ctx = { state: 'suspended', resume: vi.fn(async () => {}), close: vi.fn(async () => {}) };
    const audio = new AudioService(() => ctx);
    expect(audio.isUnlocked).toBe(false);
    await audio.unlock();
    expect(audio.isUnlocked).toBe(true);
    expect(ctx.resume).toHaveBeenCalled();
  });

  it('survives browsers without audio and clamps volume', async () => {
    const audio = new AudioService(() => null);
    await audio.unlock();
    audio.setVolume(5);
    expect(audio.effectiveVolume).toBe(1);
    audio.setMuted(true);
    expect(audio.effectiveVolume).toBe(0);
  });
});
