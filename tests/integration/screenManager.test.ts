import { beforeEach, describe, expect, it } from 'vitest';
import { ScreenManager, type Screen } from '../../src/ui/screenManager';

function makeScreen(id: string, withButton = true): Screen & { button: HTMLButtonElement | null } {
  const element = document.createElement('section');
  const button = withButton ? document.createElement('button') : null;
  if (button) element.appendChild(button);
  return { id, element, button, refresh: () => {}, focusTarget: () => button };
}

describe('ScreenManager', () => {
  let root: HTMLElement;
  let manager: ScreenManager;

  beforeEach(() => {
    document.body.innerHTML = '<div id="root"></div>';
    root = document.getElementById('root') as HTMLElement;
    manager = new ScreenManager(root);
  });

  it('focuses the base screen and replaces it when another is set', () => {
    const a = makeScreen('a');
    const b = makeScreen('b');
    manager.setBase(a);
    expect(document.activeElement).toBe(a.button);
    manager.setBase(b);
    expect(root.contains(a.element)).toBe(false);
    expect(document.activeElement).toBe(b.button);
  });

  it('moves focus into a modal, blocks the layer below, and restores focus when it closes', () => {
    const base = makeScreen('base');
    const modal = makeScreen('modal');
    manager.setBase(base);
    base.button?.focus();
    manager.pushModal(modal);
    expect(document.activeElement).toBe(modal.button);
    expect(base.element.inert).toBe(true);
    expect(modal.element.inert).toBe(false);
    expect(manager.handleBack()).toBe(true);
    expect(base.element.inert).toBe(false);
    expect(document.activeElement).toBe(base.button);
  });

  it('stacks modals so only the top one is interactive', () => {
    manager.setBase(makeScreen('base'));
    const first = makeScreen('first');
    const second = makeScreen('second');
    manager.pushModal(first);
    manager.pushModal(second);
    expect(first.element.inert).toBe(true);
    expect(second.element.inert).toBe(false);
    manager.popModal();
    expect(first.element.inert).toBe(false);
    expect(manager.modalDepth).toBe(1);
  });

  it('does nothing on Back when there is no modal', () => {
    manager.setBase(makeScreen('base'));
    expect(manager.handleBack()).toBe(false);
  });

  it('closes open modals when the base screen changes', () => {
    manager.setBase(makeScreen('a'));
    manager.pushModal(makeScreen('m'));
    manager.setBase(makeScreen('b'));
    expect(manager.modalDepth).toBe(0);
  });
});
