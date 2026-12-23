import { describe, expect, it, vi } from 'vitest';
import en from '../../src/i18n/locales/en.json';
import { I18n } from '../../src/i18n/i18nService';
import type { TableclothId } from '../../src/game/items/tablecloths';
import { createMainMenu } from '../../src/ui/screens/mainMenu';
import { createTableclothPicker } from '../../src/ui/screens/tableclothPicker';

const i18n = () => new I18n({ fallbackLocale: 'en', resources: { en } });

describe('tablecloth picker', () => {
  it('opens from the main menu', () => {
    const onTablecloth = vi.fn();
    const menu = createMainMenu(document, i18n(), { onStart: vi.fn(), onTablecloth, onSettings: vi.fn() });
    menu.refresh();
    const button = menu.element.querySelector<HTMLButtonElement>('[data-testid="open-tablecloth"]')!;
    expect(button.textContent).toBe('Tablecloth');
    button.click();
    expect(onTablecloth).toHaveBeenCalledOnce();
  });

  it('marks the current cloth, starting on plain wood, and switches when another is picked', () => {
    let current: TableclothId = 'none';
    const onPick = vi.fn((id: TableclothId) => (current = id));
    const onClose = vi.fn();
    const picker = createTableclothPicker(document, i18n(), () => current, { onPick, onClose });
    picker.refresh();
    const q = (id: string) => picker.element.querySelector<HTMLButtonElement>(`[data-testid="${id}"]`)!;
    expect(q('tablecloth-none').textContent).toBe('Plain wood');
    expect(q('tablecloth-none').getAttribute('aria-pressed')).toBe('true');
    expect(q('tablecloth-blue-daisy').getAttribute('aria-pressed')).toBe('false');
    expect(picker.focusTarget?.()).toBe(q('tablecloth-none'));
    q('tablecloth-blue-daisy').click();
    expect(onPick).toHaveBeenCalledWith('blue-daisy');
    expect(q('tablecloth-blue-daisy').getAttribute('aria-pressed')).toBe('true');
    expect(q('tablecloth-none').getAttribute('aria-pressed')).toBe('false');
    q('close-tablecloth').click();
    expect(onClose).toHaveBeenCalledOnce();
  });
});
