import { beforeEach, describe, expect, it, vi } from 'vitest';
import en from '../../src/i18n/locales/en.json';
import { I18n } from '../../src/i18n/i18nService';
import { FLOWERS, VASES } from '../../src/game/items/flowerCatalog';
import { BouquetSession } from '../../src/game/session/bouquetSession';
import { GameStateMachine } from '../../src/game/states/gameStateMachine';
import { createButton } from '../../src/ui/components/gameButton';
import { createHud } from '../../src/ui/screens/hud';

/** Stands in for the rendered pictures: an element that remembers which picture was asked for. */
const pictures = new Map<string, HTMLElement>();
const pictureOf = (flower: { id: string }, nth: number) => {
  const key = `${flower.id}:${nth}`;
  if (!pictures.has(key)) pictures.set(key, Object.assign(document.createElement('i'), { title: key }));
  return pictures.get(key)!;
};

const i18n = () => new I18n({ fallbackLocale: 'en', resources: { en } });

function setup() {
  document.body.innerHTML = '';
  const session = new BouquetSession(VASES[0]!);
  const machine = new GameStateMachine();
  machine.go('loading');
  machine.go('menu');
  machine.go('arranging');
  const text = i18n();
  const hud = createHud(document, text, FLOWERS, pictureOf, {
    onAdd: (f, size) => session.add(f, size),
    onUndo: () => void session.undo(),
    onFinish: () => machine.go('finishing'),
    onMenu: () => machine.go('menu'),
  });
  session.events.on('changed', ({ stems, guidance }) => {
    hud.update({ stems, guidance });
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

  it('opens one category of pictures at a time, and closes it again', () => {
    const { hud, q } = setup();
    const panel = hud.element.querySelector<HTMLElement>('.flower-panel')!;
    const shown = () => [...panel.querySelectorAll<HTMLElement>('.flower-card')].filter((c) => !c.closest('[hidden]')).map((c) => c.dataset['testid']!.slice(4));
    expect(panel.hidden).toBe(true);
    for (const role of ['showstopper', 'greenery', 'filler'] as const) {
      q(`category-${role}`).click();
      expect(panel.hidden).toBe(false);
      expect(q(`category-${role}`).getAttribute('aria-expanded')).toBe('true');
      expect(shown().sort()).toEqual(FLOWERS.filter((f) => f.role === role).map((f) => f.id).sort());
      expect([...panel.querySelectorAll('.flower-card')].filter((c) => !c.closest('[hidden]')).every((c) => c.querySelector('.flower-picture i'))).toBe(true);
    }
    expect(q('category-showstopper').getAttribute('aria-expanded')).toBe('false');
    q('category-filler').click(); // the open one again
    expect(panel.hidden).toBe(true);
    q('category-greenery').click();
    q('close-panel').click();
    expect(panel.hidden).toBe(true);
    expect(document.activeElement).toBe(q('category-greenery'));
    expect(hud.closePanel()).toBe(false);
  });

  it('sorts fillers under line, secondary and airy headings', () => {
    const { hud, q } = setup();
    q('category-filler').click();
    const headings = [...hud.element.querySelectorAll<HTMLElement>('.flower-group')].filter((h) => !h.closest('[hidden]')).map((h) => h.textContent);
    expect(headings).toEqual([en['group.line'], en['group.secondary'], en['group.airy']]);
  });

  it('shows the picture of the variant that comes next', () => {
    const { q } = setup();
    q('category-showstopper').click();
    const title = () => q('add-tulip').querySelector('i')!.title;
    expect(title()).toBe('tulip:0');
    q('add-tulip').click();
    expect(title()).toBe('tulip:1');
    q('undo').click();
    expect(title()).toBe('tulip:0');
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
    q('category-greenery').click();
    hud.setFinishing(true);
    expect(hud.element.querySelector<HTMLElement>('.flower-panel')!.hidden).toBe(true);
    expect(q('category-greenery').disabled).toBe(true);
    expect(q('finish').dataset['busy']).toBe('true');
    expect(q('finish').disabled).toBe(true);
    expect(q('add-fern').disabled).toBe(true);
    const banner = hud.element.querySelector<HTMLElement>('.finishing-banner')!;
    expect(banner.hidden).toBe(false);
    expect(banner.textContent).toBe(en['hud.addingFood']);
    hud.setFinishing(false);
    expect(banner.hidden).toBe(true);
  });

  it('adds flowers at the chosen height until another is chosen', () => {
    const { q, session } = setup();
    expect(q('height-medium').getAttribute('aria-pressed')).toBe('true');
    q('add-rose').click();
    q('height-tall').click();
    expect(q('height-tall').getAttribute('aria-pressed')).toBe('true');
    expect(q('height-medium').getAttribute('aria-pressed')).toBe('false');
    q('add-fern').click();
    q('add-dahlia').click();
    q('height-short').click();
    q('add-lavender').click();
    expect(session.currentStems.map((s) => s.size)).toEqual(['medium', 'tall', 'tall', 'short']);
  });

  it('explains dragging once there is something to turn, until the player has done it', () => {
    const { hud, q } = setup();
    const hint = hud.element.querySelector<HTMLElement>('.turn-hint')!;
    hud.refresh();
    expect(hint.hidden).toBe(true);
    q('add-rose').click();
    expect(hint.hidden).toBe(false);
    hud.hideTurnHint();
    q('add-rose').click();
    expect(hint.hidden).toBe(true);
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
