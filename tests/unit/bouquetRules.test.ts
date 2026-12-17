import { describe, expect, it } from 'vitest';
import { evaluateBalance, evaluateGuidance, isShorterThanVase, type StemLike } from '../../src/game/rules/bouquetRules';

const s = (role: StemLike['role'], heightCm = 40): StemLike => ({ role, heightCm });

describe('evaluateBalance', () => {
  it('reports counts and shares', () => {
    const b = evaluateBalance([s('showstopper'), s('filler'), s('filler'), s('greenery')]);
    expect(b.total).toBe(4);
    expect(b.counts).toEqual({ showstopper: 1, filler: 2, greenery: 1 });
    expect(b.shares.filler).toBeCloseTo(0.5);
  });
  it('handles an empty bouquet', () => {
    expect(evaluateBalance([]).shares).toEqual({ showstopper: 0, filler: 0, greenery: 0 });
  });
});

describe('evaluateGuidance', () => {
  it('starts with a showstopper', () => {
    expect(evaluateGuidance([], 20)).toEqual(['start-with-showstopper']);
  });

  it('asks for greenery before filler when both are missing (priority order)', () => {
    expect(evaluateGuidance([s('showstopper')], 20)).toEqual(['add-greenery', 'add-filler']);
  });

  it('is balanced at one third each', () => {
    expect(evaluateGuidance([s('showstopper'), s('filler'), s('greenery')], 20)).toEqual(['balanced']);
  });

  it('suggests an odd number of showstoppers when there are an even number of two or more', () => {
    const stems = [s('showstopper'), s('showstopper'), s('filler'), s('filler'), s('greenery'), s('greenery')];
    expect(evaluateGuidance(stems, 20)).toEqual(['make-focal-count-odd']);
  });

  it('does not nag about a single showstopper being "odd or even"', () => {
    expect(evaluateGuidance([s('showstopper'), s('filler'), s('greenery')], 20)).not.toContain('make-focal-count-odd');
  });

  it('warns when every stem is shorter than the vase', () => {
    expect(isShorterThanVase([s('showstopper', 10)], 22)).toBe(true);
    expect(evaluateGuidance([s('showstopper', 10), s('filler', 10), s('greenery', 10)], 22)).toEqual(['bouquet-shorter-than-vase']);
  });

  it('flags a clearly too-greenery bouquet as needing showstoppers', () => {
    expect(evaluateGuidance([s('greenery'), s('greenery'), s('greenery'), s('filler')], 20)[0]).toBe('add-showstopper');
  });
});
