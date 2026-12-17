import { describe, expect, it, vi } from 'vitest';
import { EventBus } from '../../src/engine/events/eventBus';

interface Ev extends Record<string, unknown> {
  hello: string;
  ping: undefined;
}

describe('EventBus', () => {
  it('delivers payloads to listeners and supports unsubscribe', () => {
    const bus = new EventBus<Ev>();
    const fn = vi.fn();
    const off = bus.on('hello', fn);
    bus.emit('hello', 'a');
    off();
    bus.emit('hello', 'b');
    expect(fn).toHaveBeenCalledTimes(1);
    expect(fn).toHaveBeenCalledWith('a');
  });

  it('is safe when a listener unsubscribes during emit', () => {
    const bus = new EventBus<Ev>();
    const calls: string[] = [];
    const off = bus.on('ping', () => {
      calls.push('first');
      off();
    });
    bus.on('ping', () => calls.push('second'));
    bus.emit('ping', undefined);
    bus.emit('ping', undefined);
    expect(calls).toEqual(['first', 'second', 'second']);
  });
});
