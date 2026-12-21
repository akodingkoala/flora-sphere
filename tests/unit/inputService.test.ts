import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { InputService } from '../../src/engine/input/inputService';

const pointer = (type: string, init: Partial<{ pointerId: number; clientX: number; clientY: number; button: number; pointerType: string; buttons: number }>) =>
  Object.assign(new Event(type), { pointerId: 1, clientX: 0, clientY: 0, button: 0, ...init });
const key = (name: string) => new KeyboardEvent('keydown', { key: name, cancelable: true });

describe('InputService', () => {
  let input: InputService;
  let view: HTMLElement;
  let log: string[];

  beforeEach(() => {
    input = new InputService();
    view = document.createElement('div');
    log = [];
    input.events.on('dragStart', () => log.push('start'));
    input.events.on('drag', ({ dx, dy }) => log.push(`${dx},${dy}`));
    input.events.on('dragEnd', () => log.push('end'));
    input.events.on('swipe', ({ dx }) => log.push(`swipe ${dx}`));
    input.events.on('zoom', ({ factor, x, y }) => log.push(`zoom ${factor.toFixed(2)} at ${x},${y}`));
    input.events.on('zoomStep', (d) => log.push(`step ${d}`));
    input.events.on('nudge', ({ x, y }) => log.push(`key ${x},${y}`));
    input.events.on('action', (a) => log.push(a));
    input.attach(view);
    input.setViewEnabled(true);
  });
  afterEach(() => input.detach());

  it('reports how far a drag moved, and ignores movement without a press', () => {
    view.dispatchEvent(pointer('pointermove', { clientX: 50 }));
    view.dispatchEvent(pointer('pointerdown', { clientX: 10, clientY: 10 }));
    view.dispatchEvent(pointer('pointermove', { clientX: 25, clientY: 8 }));
    view.dispatchEvent(pointer('pointerup', {}));
    view.dispatchEvent(pointer('pointermove', { clientX: 90 }));
    expect(log).toEqual(['start', '15,-2', 'end']);
  });

  it('follows one finger only, and only the main mouse button', () => {
    view.dispatchEvent(pointer('pointerdown', { button: 2 }));
    expect(log).toEqual([]);
    view.dispatchEvent(pointer('pointerdown', {}));
    view.dispatchEvent(pointer('pointerdown', { pointerId: 2 }));
    view.dispatchEvent(pointer('pointermove', { pointerId: 2, clientX: 99 }));
    view.dispatchEvent(pointer('pointerup', { pointerId: 2 }));
    expect(log).toEqual(['start']);
  });

  it('recovers when the release of a drag was missed', () => {
    view.dispatchEvent(pointer('pointerdown', { pointerType: 'mouse' }));
    view.dispatchEvent(pointer('pointermove', { pointerType: 'mouse', buttons: 0, clientX: 40 }));
    view.dispatchEvent(pointer('pointerdown', { pointerType: 'mouse' }));
    view.dispatchEvent(pointer('pointerdown', { pointerType: 'mouse' }));
    view.dispatchEvent(pointer('pointermove', { pointerType: 'mouse', buttons: 1, clientX: 7 }));
    expect(log).toEqual(['start', 'end', 'start', 'end', 'start', '7,0']);
  });

  it('zooms with two fingers, then goes back to turning with one', () => {
    const touch = (type: string, pointerId: number, clientX: number) => view.dispatchEvent(pointer(type, { pointerId, clientX, pointerType: 'touch' }));
    touch('pointerdown', 1, 0);
    touch('pointerdown', 2, 100);
    touch('pointermove', 2, 200);
    touch('pointerup', 2, 200);
    touch('pointermove', 1, 5);
    touch('pointerup', 1, 5);
    expect(log).toEqual(['start', 'end', 'zoom 2.00 at 100,0', 'start', '5,0', 'end']);
  });

  it('zooms with the scroll wheel, turns with a sideways swipe, and keeps the page still', () => {
    const wheel = (init: WheelEventInit) => {
      const e = new WheelEvent('wheel', { cancelable: true, ...init });
      view.dispatchEvent(e);
      return e.defaultPrevented;
    };
    expect(wheel({ deltaY: -100, clientX: 30, clientY: 40 })).toBe(true);
    expect(wheel({ deltaX: -20, deltaY: 3 })).toBe(true);
    window.dispatchEvent(key('+'));
    window.dispatchEvent(key('-'));
    input.setViewEnabled(false);
    expect(wheel({ deltaY: -100 })).toBe(false);
    expect(log).toEqual(['zoom 1.22 at 30,40', 'swipe 20', 'step 1', 'step -1']);
  });

  it('turns with arrow keys only while the bouquet is on screen; Escape always works', () => {
    const arrow = key('ArrowRight');
    window.dispatchEvent(arrow);
    expect(arrow.defaultPrevented).toBe(true);
    input.setViewEnabled(false);
    const inMenu = key('ArrowRight');
    window.dispatchEvent(inMenu);
    expect(inMenu.defaultPrevented).toBe(false);
    window.dispatchEvent(key('Escape'));
    expect(log).toEqual(['key 1,0', 'back']);
  });

  it('ends a drag when the bouquet leaves the screen', () => {
    view.dispatchEvent(pointer('pointerdown', {}));
    input.setViewEnabled(false);
    expect(log).toEqual(['start', 'end']);
  });
});
