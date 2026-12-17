import { beforeEach, describe, expect, it, vi } from 'vitest';
import en from '../../src/i18n/locales/en.json';
import { I18n } from '../../src/i18n/i18nService';
import { FLOWERS, VASES } from '../../src/game/items/flowerCatalog';
import { BouquetSession } from '../../src/game/session/bouquetSession';
import { GameStateMachine } from '../../src/game/states/gameStateMachine';
import { createButton } from '../../src/ui/components/gameButton';
import { createHud } from '../../src/ui/screens/hud';

const i18n = () => new I18n({ fallbackLocale: 'en', resources: { en } });

function setup() {
  document.body.innerHTML = '';
  const session = new BouquetSession(VASES[0]!);
  const machine = new GameStateMachine();
  machine.go('loading');
  machine.go('menu');
  machine.go('arranging');
  const text = i18n();
  const hud = createHud(document, text, FLOWERS, {
    onAdd: (f) => session.add(f),
    onUndo: () => void session.undo(),
    onFinish: () => machine.go('finishing'),
    onMenu: () => machine.go('menu'),
  });
  session.events.on('changed', ({ stems, guidance }) => {
    const counts = { showstopper: 0, filler: 0, greenery: 0 };
    for (const s of stems) counts[s.flower.role]++;
    hud.update({ total: stems.length, counts, guidance });
  });
  document.body.appendChild(hud.element);
  const q = (id: string) => hud.element.querySelector<HTMLButtonElement>(`[data-testid="${id}"]`)!;
  return { session, machine, hud, q, text };
}

describe('HUD flow', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  it('starts with a friendly prompt and nothing to finish or undo', () => {
    const { hud, q } = setup();
    expect(hud.element.querySelector('.guidance')?.textContent).toBe(en['guidance.start-with-showstopper']);
    expect(q('finish').disabled).toBe(true);
    expect(q('undo').disabled).toBe(true);
  });

  it('updates guidance as flowers are added and can undo', () => {
    const { hud, q, session } = setup();
    q('add-rose').click();
    expect(session.currentStems).toHaveLength(1);
    expect(hud.element.querySelector('.guidance')?.textContent).toBe(en['guidance.add-greenery']);
    expect(q('finish').disabled).toBe(false);
    q('undo').click();
    expect(session.currentStems).toHaveLength(0);
    expect(q('finish').disabled).toBe(true);
  });

  it('lets players add several flowers quickly', () => {
    const { q, session } = setup();
    q('add-rose').click();
    q('add-rose').click();
    q('add-rose').click();
    expect(session.currentStems).toHaveLength(3);
  });

  it('locks the controls and shows the "adding flower food" message while finishing', () => {
    const { hud, q } = setup();
    q('add-rose').click();
    hud.setFinishing(true);
    expect(q('finish').dataset['busy']).toBe('true');
    expect(q('finish').disabled).toBe(true);
    expect(q('add-fern').disabled).toBe(true);
    const banner = hud.element.querySelector<HTMLElement>('.finishing-banner')!;
    expect(banner.hidden).toBe(false);
    expect(banner.textContent).toBe(en['hud.addingFood']);
    hud.setFinishing(false);
    expect(banner.hidden).toBe(true);
  });

  it('re-renders text when the language changes', () => {
    const { hud, text } = setup();
    const spy = vi.spyOn(text, 't');
    hud.refresh();
    expect(spy).toHaveBeenCalled();
  });
});

describe('game button', () => {
  it('ignores rapid repeat clicks and clicks while busy', () => {
    const onClick = vi.fn();
    const btn = createButton(document, { onClick, guardMs: 1000 });
    btn.element.click();
    btn.element.click();
    expect(onClick).toHaveBeenCalledTimes(1);

    const busy = vi.fn();
    const b2 = createButton(document, { onClick: busy, guardMs: 0 });
    b2.setBusy(true);
    b2.element.click();
    expect(busy).not.toHaveBeenCalled();
    b2.setBusy(false);
    b2.element.click();
    expect(busy).toHaveBeenCalledTimes(1);
  });
});
