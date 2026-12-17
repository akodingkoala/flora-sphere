import { describe, expect, it } from 'vitest';
import { GameStateMachine, InvalidTransitionError } from '../../src/game/states/gameStateMachine';

describe('GameStateMachine', () => {
  it('follows the core loop', () => {
    const m = new GameStateMachine();
    for (const next of ['loading', 'menu', 'arranging', 'finishing', 'observing', 'arranging'] as const) m.go(next);
    expect(m.current).toBe('arranging');
  });

  it('rejects skipping states', () => {
    const m = new GameStateMachine();
    expect(() => m.go('arranging')).toThrow(InvalidTransitionError);
    expect(m.current).toBe('boot');
  });

  it('can fail from anywhere and recover through loading', () => {
    const m = new GameStateMachine();
    m.go('loading');
    m.go('menu');
    m.fail();
    expect(m.current).toBe('failed');
    expect(m.canGo('loading')).toBe(true);
    expect(m.canGo('arranging')).toBe(false);
  });

  it('emits change events', () => {
    const m = new GameStateMachine();
    const seen: string[] = [];
    m.events.on('changed', ({ from, to }) => seen.push(`${from}>${to}`));
    m.go('loading');
    m.fail();
    expect(seen).toEqual(['boot>loading', 'loading>failed']);
  });
});
