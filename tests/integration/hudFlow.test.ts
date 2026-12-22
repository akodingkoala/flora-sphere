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
const pictureOf = (flower: { id: string }, color: number) => {
  const key = `${flower.id}:${color}`;
  if (!pictures.has(key)) pictures.set(key, Object.assign(document.createElement('i'), { title: key }));
  return pictures.get(key)!;
};
const copyOf = (flower: { id: string }, color: number) => pictureOf(flower, color).cloneNode();

const i18n = () => new I18n({ fallbackLocale: 'en', resources: { en } });

function setup() {
  document.body.innerHTML = '';
  const session = new BouquetSession(VASES[0]!);
  const machine = new GameStateMachine();
  machine.go('loading');
  machine.go('menu');
  machine.go('arranging');
  const text = i18n();
  const onZoom = vi.fn();
  const turning = vi.fn((flower: { id: string } | null, color: number) => flower && copyOf(flower, color));
  const hud = createHud(document, text, FLOWERS, { of: pictureOf, copyOf, turning }, {
    onAdd: (f, size, color) => session.add(f, size, color),
    onUndo: () => void session.undo(),
    onRemove: (id) => void session.remove(id),
    onRestart: () => session.clear(),
    onZoom,
    onFinish: () => machine.go('finishing'),
    onMenu: () => machine.go('menu'),
  });
  session.events.on('changed', (change) => {
    hud.update(change);
  });
  document.body.appendChild(hud.element);
  const q = (id: string) => hud.element.querySelector<HTMLButtonElement>(`[data-testid="${id}"]`)!;
  /** Adds one flower. Flowers with colors take a first click to choose them. */
  const add = (id: string) => {
    const before = session.currentStems.length;
    q(`add-${id}`).click();
    if (session.currentStems.length === before) q(`add-${id}`).click();
  };
  return { session, machine, hud, q, add, text, onZoom, turning };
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
    const { hud, q, session, add } = setup();
    add('rose');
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

  it('sorts line and secondary flowers under line, secondary and airy headings', () => {
    const { hud, q } = setup();
    q('category-filler').click();
    const headings = [...hud.element.querySelectorAll<HTMLElement>('.flower-group')].filter((h) => !h.closest('[hidden]')).map((h) => h.textContent);
    expect(headings).toEqual([en['group.line'], en['group.secondary'], en['group.airy']]);
  });

  it('adds a flower with colors only when it is clicked again, in the color picked by then', () => {
    const { hud, q, session } = setup();
    q('category-showstopper').click();
    const row = hud.element.querySelector<HTMLElement>('.color-row')!;
    const title = () => q('add-tulip').querySelector('i')!.title;
    const badge = () => q('add-tulip').querySelector<HTMLElement>('.add-badge')!;
    const inVase = () => session.currentStems.map((s) => `${s.flower.id}:${s.color}`);
    expect(row.hidden).toBe(true);
    expect(badge().hidden).toBe(true);
    q('add-tulip').click();
    expect(row.hidden).toBe(false);
    expect(badge().hidden).toBe(false);
    expect(row.querySelectorAll('button')).toHaveLength(4);
    expect(q('color-0').getAttribute('aria-pressed')).toBe('true');
    q('color-2').click();
    expect(q('color-2').getAttribute('aria-pressed')).toBe('true');
    expect(title()).toBe('tulip:2');
    expect(inVase()).toEqual([]); // nothing is placed yet
    q('add-tulip').click();
    expect(inVase()).toEqual(['tulip:2']);
    q('color-1').click();
    expect(inVase()).toEqual(['tulip:2']); // the one in the vase keeps its color
    q('add-tulip').click();
    q('add-tulip').click();
    expect(inVase()).toEqual(['tulip:2', 'tulip:1', 'tulip:1']);
    q('undo').click();
    expect(row.hidden).toBe(false); // still choosing
    q('add-rose').click(); // another flower: starts choosing again
    q('add-tulip').click();
    expect(inVase()).toHaveLength(2);
    expect(title()).toBe('tulip:1'); // remembered
    q('category-greenery').click();
    expect(row.hidden).toBe(true);
    hud.reset();
    q('category-showstopper').click();
    expect(title()).toBe('tulip:0');
  });

  it('adds a flower when the color picked for it is clicked a second time', () => {
    const { hud, q, session } = setup();
    q('category-showstopper').click();
    const inVase = () => session.currentStems.map((s) => `${s.flower.id}:${s.color}`);
    const addBadge = (color: number) => q(`color-${color}`).querySelector<HTMLElement>('.color-add')!;
    q('add-tulip').click();
    expect(addBadge(0).hidden).toBe(true); // the color marked at the start has not been clicked yet
    q('color-0').click();
    expect(inVase()).toEqual([]); // a first click only picks the color
    expect(addBadge(0).hidden).toBe(false);
    q('color-2').click();
    expect(addBadge(0).hidden).toBe(true);
    expect(addBadge(2).hidden).toBe(false);
    expect(q('color-2').getAttribute('aria-label')).toContain('Click again to add it');
    q('color-2').click();
    expect(inVase()).toEqual(['tulip:2']);
    q('color-2').click();
    expect(inVase()).toEqual(['tulip:2', 'tulip:2']); // each further click adds one more
    expect(hud.element.querySelector<HTMLElement>('.color-row')!.hidden).toBe(false);
    q('add-rose').click(); // another flower: its colors start over
    q('add-tulip').click();
    q('color-2').click();
    expect(inVase()).toHaveLength(2); // a first click again
  });

  it('turns a larger preview only while the pointer is on a color', () => {
    const { hud, q, turning } = setup();
    q('category-showstopper').click();
    const preview = hud.element.querySelector<HTMLElement>('.color-preview')!;
    const point = (id: string, type: string) => q(id).dispatchEvent(new Event(type));
    point('add-tulip', 'pointerenter');
    q('add-tulip').click();
    expect(preview.hidden).toBe(true);
    expect(turning).not.toHaveBeenCalled();
    point('color-3', 'pointerenter');
    expect(preview.hidden).toBe(false);
    expect(preview.querySelector('i')!.title).toBe('tulip:3');
    q('color-3').click();
    expect(preview.hidden).toBe(false); // picking does not interrupt it
    point('color-3', 'pointerleave');
    expect(preview.hidden).toBe(true);
    expect(turning).toHaveBeenLastCalledWith(null, 0);
    point('color-1', 'pointerenter');
    hud.closePanel(); // the color vanishes from under the pointer
    expect(preview.hidden).toBe(true);
    expect(turning).toHaveBeenLastCalledWith(null, 0);
  });

  it('shows no colors for a plant that has only one', () => {
    const { hud, q, add } = setup();
    add('tulip');
    q('add-fern').click();
    expect(hud.element.querySelector<HTMLElement>('.color-row')!.hidden).toBe(true);
  });

  it('makes the picture panel wider and narrower from the keyboard, within limits', () => {
    const { hud, q } = setup();
    const width = () => hud.element.querySelector<HTMLElement>('.flower-panel')!.style.getPropertyValue('--panel-width');
    q('category-greenery').click();
    const turned = vi.fn();
    window.addEventListener('keydown', turned);
    q('resize-panel').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(width()).toBe('150px'); // the page has no layout here, so this asks for less than the minimum
    expect(turned).not.toHaveBeenCalled(); // the bouquet must not turn as well
    window.removeEventListener('keydown', turned);
  });

  it('has zoom buttons, and a restart button once there is something to clear', () => {
    const { q, onZoom, add } = setup();
    expect(q('restart').disabled).toBe(true);
    add('rose');
    expect(q('restart').disabled).toBe(false);
    q('zoom-in').click();
    q('zoom-out').click();
    expect(onZoom.mock.calls).toEqual([[1], [-1]]);
  });

  it('lists what is in the vase in the side panel, takes stems out one at a time, and Undo puts them back', () => {
    const { hud, q, add, session } = setup();
    const panel = hud.element.querySelector<HTMLElement>('.flower-panel')!;
    const rows = () => [...panel.querySelectorAll('.vase-item')].map((r) => r.textContent);
    expect(q('vase-tab').hidden).toBe(true); // nothing to list yet
    add('rose');
    add('rose');
    q('height-tall').click();
    add('fern');
    expect(q('vase-tab').hidden).toBe(false);
    expect(q('vase-tab').textContent).toBe('In your vase3');
    q('category-greenery').click();
    q('vase-tab').click(); // takes the place of the pictures: one panel at a time
    expect(panel.querySelector('.flower-panel-title')!.textContent).toBe('In your vase');
    expect(q('vase-tab').getAttribute('aria-expanded')).toBe('true');
    expect(q('category-greenery').getAttribute('aria-expanded')).toBe('false');
    expect([...panel.querySelectorAll('.flower-card')].filter((c) => !c.closest('[hidden]'))).toHaveLength(0);
    expect(rows()).toEqual(['RoseMedium · ×2×', 'FernTall×']);
    expect(panel.querySelectorAll('.vase-item i')).toHaveLength(2);
    const first = session.currentStems[0]!;
    q('remove-rose-0-medium').click();
    expect(rows()).toEqual(['RoseMedium×', 'FernTall×']);
    expect(session.currentStems[0]).toBe(first); // the newest rose went, the first one stayed
    q('remove-fern-0-tall').click();
    expect(rows()).toEqual(['RoseMedium×']);
    q('undo').click(); // brings the fern back
    expect(rows()).toEqual(['RoseMedium×', 'FernTall×']);
    q('undo').click(); // and the rose
    expect(session.currentStems.map((s) => s.flower.id)).toEqual(['rose', 'rose', 'fern']);
    q('undo').click(); // then takes back what was added, newest first
    expect(session.currentStems.map((s) => s.flower.id)).toEqual(['rose', 'rose']);
    q('vase-tab').click();
    expect(panel.hidden).toBe(true);
  });

  it('keeps the vase list open when it is emptied, saying so', () => {
    const { hud, q, add } = setup();
    add('fern');
    q('vase-tab').click();
    q('remove-fern-0-medium').click();
    expect(hud.element.querySelector<HTMLElement>('.vase-empty')!.hidden).toBe(false);
    expect(q('vase-tab').hidden).toBe(false);
    expect(hud.closePanel()).toBe(true);
    expect(q('vase-tab').hidden).toBe(true);
  });

  it('moves the keyboard focus to the next row when a row disappears', async () => {
    const { q, add } = setup();
    add('rose');
    add('fern');
    q('vase-tab').click();
    q('remove-rose-0-medium').focus();
    q('remove-rose-0-medium').click();
    await Promise.resolve();
    expect(document.activeElement).toBe(q('remove-fern-0-medium'));
    q('remove-fern-0-medium').click();
    await Promise.resolve();
    expect(document.activeElement).toBe(q('undo')); // the list is gone, and Undo is what is likely wanted next
  });

  it('lets players add several flowers quickly', () => {
    const { q, session } = setup();
    for (let i = 0; i < 4; i++) q('add-rose').click(); // the first click opens its colors
    expect(session.currentStems).toHaveLength(3);
  });

  it('locks the controls and shows the "adding flower food" message while finishing', () => {
    const { hud, q, add } = setup();
    add('rose');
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
    const { q, session, add } = setup();
    expect(q('height-medium').getAttribute('aria-pressed')).toBe('true');
    add('rose');
    q('height-tall').click();
    expect(q('height-tall').getAttribute('aria-pressed')).toBe('true');
    expect(q('height-medium').getAttribute('aria-pressed')).toBe('false');
    q('add-fern').click();
    add('dahlia');
    q('height-short').click();
    add('lavender');
    expect(session.currentStems.map((s) => s.size)).toEqual(['medium', 'tall', 'tall', 'short']);
  });

  it('explains dragging once there is something to turn, until the player has done it', () => {
    const { hud, q, add } = setup();
    const hint = hud.element.querySelector<HTMLElement>('.turn-hint')!;
    hud.refresh();
    expect(hint.hidden).toBe(true);
    add('rose');
    expect(hint.hidden).toBe(false);
    hud.hideTurnHint();
    add('rose');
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
