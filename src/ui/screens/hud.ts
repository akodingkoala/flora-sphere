import type { I18n } from '../../i18n/i18nService';
import { colorCount, STEM_SIZES, type FlowerDef, type StemSize } from '../../game/items/flowerCatalog';
import { ROLES, type GuidanceCode } from '../../game/rules/bouquetRules';
import { createColorRow, type TurningPicture } from '../components/colorRow';
import { Bindings, el } from '../components/dom';
import { createFlowerPanel, type PanelView, type PictureSource } from '../components/flowerPanel';
import { createButton } from '../components/gameButton';
import type { Stem } from '../../game/session/bouquetSession';
import { createVaseList } from '../components/vaseList';
import type { Screen } from '../screenManager';

export interface HudState {
  stems: readonly Stem[];
  guidance: readonly GuidanceCode[];
  canUndo: boolean;
}

export interface Hud extends Screen {
  update(state: HudState): void;
  setFinishing(finishing: boolean): void;
  /** Call once the player has turned the bouquet: they know how, so the hint goes away. */
  hideTurnHint(): void;
  /** Forgets the colors the player picked, for a fresh start. */
  reset(): void;
  /** Closes the flower panel. Returns false if it was not open. */
  closePanel(): boolean;
  /** Pixels hidden by the side panel (0 while it is closed). Nothing covers the left. */
  coveredPx(): { left: number; right: number };
}

export interface HudActions {
  onAdd: (flower: FlowerDef, size: StemSize, color: number) => void;
  onUndo: () => void;
  onRemove: (stemId: number) => void;
  onRestart: () => void;
  onFinish: () => void;
  onMenu: () => void;
  /** 1 is closer, -1 is farther away. */
  onZoom: (direction: number) => void;
}

export function createHud(
  doc: Document,
  i18n: I18n,
  flowers: readonly FlowerDef[],
  pictures: { of: PictureSource; copyOf: PictureSource; turning: TurningPicture },
  actions: HudActions,
): Hud {
  const b = new Bindings();
  let state: HudState = { stems: [], guidance: ['start-with-showstopper'], canUndo: false };
  let finishing = false;
  let knowsTurning = false;
  let size: StemSize = 'medium';
  /** The last color picked for each flower, used whenever that flower is added again. */
  const colors = new Map<string, number>();
  /** The flower the color row belongs to. It goes in the vase when its picture is clicked again. */
  let choosing: FlowerDef | null = null;
  /** The color last clicked in the row for `choosing`. Clicking it a second time adds the flower in that color. */
  let pickedColor: number | null = null;
  const colorOf = (flower: FlowerDef) => colors.get(flower.id) ?? 0;

  const menu = createButton(doc, { variant: 'quiet', onClick: actions.onMenu });
  menu.element.dataset['testid'] = 'menu';

  const vaseList = createVaseList(doc, i18n, pictures.copyOf, { onRemove: actions.onRemove, focusWhenEmpty: () => undo.element.focus({ preventScroll: true }) });

  // Category buttons, and "In your vase", open the one panel at the side; clicking the open one closes it again.
  const panel = createFlowerPanel(doc, i18n, flowers, pictures.of, {
    onPick: (flower) => {
      const hasColors = colorCount(flower) > 1;
      const ready = !hasColors || choosing === flower;
      if (choosing !== flower) pickedColor = null;
      choosing = hasColors ? flower : null;
      if (ready) actions.onAdd(flower, size, colorOf(flower));
      render();
    },
    onClose: () => closePanel(),
  }, vaseList.element);
  const colorRow = createColorRow(doc, i18n, pictures.copyOf, pictures.turning, (color) => {
    if (!choosing) return;
    if (pickedColor === color) {
      actions.onAdd(choosing, size, color);
    } else {
      pickedColor = color;
      colors.set(choosing.id, color);
      panel.setColors(colors);
    }
    render();
  });
  const showPanel = (view: PanelView | null) => {
    choosing = null; // its picture is about to disappear
    panel.show(view);
    render();
  };
  const categories = ROLES.map((role) => {
    const btn = createButton(doc, { variant: 'secondary', guardMs: 0, onClick: () => showPanel(panel.open === role ? null : role) });
    btn.element.classList.add('category-btn', `category-${role}`);
    btn.element.dataset['testid'] = `category-${role}`;
    btn.element.setAttribute('aria-controls', panel.element.id);
    b.add(() => btn.setLabel(i18n.t(`role.${role}`)));
    return { role, btn };
  });
  const vaseTotal = el(doc, 'span', { className: 'vase-total', attrs: { 'aria-hidden': 'true' } });
  const vaseButton = createButton(doc, { variant: 'secondary', guardMs: 0, onClick: () => showPanel(panel.open === 'vase' ? null : 'vase') });
  vaseButton.element.classList.add('vase-btn');
  vaseButton.element.dataset['testid'] = 'vase-tab';
  vaseButton.element.setAttribute('aria-controls', panel.element.id);
  vaseButton.element.append(vaseTotal);
  b.add(() => vaseButton.setLabel(i18n.t('vase.title')));
  const openers: Array<{ view: PanelView; btn: { element: HTMLButtonElement } }> = [...categories.map((c) => ({ view: c.role, btn: c.btn })), { view: 'vase', btn: vaseButton }];
  const closePanel = (): boolean => {
    const opener = openers.find((o) => o.view === panel.open);
    if (!opener) return false;
    showPanel(null);
    opener.btn.element.focus({ preventScroll: true });
    return true;
  };
  const tabs = el(doc, 'div', { className: 'categories', attrs: { role: 'group' } }, ...categories.map((c) => c.btn.element));
  b.attr(tabs, 'aria-label', () => i18n.t('a11y.categories'));

  // Not shown, to keep the screen simple, but read aloud to players who cannot see the vase.
  const guidance = el(doc, 'p', { className: 'guidance sr-only', attrs: { role: 'status' } });
  // Also read aloud only: players who cannot see the vase still hear that a stem was added.
  const count = el(doc, 'p', { className: 'sr-only', attrs: { role: 'status' } });

  // The chosen height applies to every flower added from now on, until the player picks another.
  const heightLabel = el(doc, 'span', { className: 'height-label', attrs: { 'aria-hidden': 'true' } });
  b.text(heightLabel, () => i18n.t('height.label'));
  const heights = STEM_SIZES.map((option) => {
    const btn = createButton(doc, {
      variant: 'quiet',
      guardMs: 0,
      onClick: () => {
        size = option;
        render();
      },
    });
    btn.element.dataset['testid'] = `height-${option}`;
    b.add(() => btn.setLabel(i18n.t(`height.${option}`)));
    return { option, btn };
  });
  const heightPicker = el(doc, 'div', { className: 'height-picker', attrs: { role: 'group' } }, heightLabel, ...heights.map((h) => h.btn.element));
  b.attr(heightPicker, 'aria-label', () => i18n.t('height.label'));

  const undo = createButton(doc, { variant: 'secondary', guardMs: 0, onClick: actions.onUndo });
  undo.element.dataset['testid'] = 'undo';
  const restart = createButton(doc, { variant: 'secondary', onClick: actions.onRestart });
  restart.element.dataset['testid'] = 'restart';
  const finish = createButton(doc, { variant: 'primary', onClick: actions.onFinish });
  finish.element.dataset['testid'] = 'finish';
  const banner = el(doc, 'div', { className: 'finishing-banner', attrs: { role: 'status' } }, el(doc, 'span', { className: 'orb-spinner small', attrs: { 'aria-hidden': 'true' } }));
  const bannerText = el(doc, 'span');
  banner.append(bannerText);
  banner.hidden = true;

  const zoomButtons = ([1, -1] as const).map((direction) => {
    const btn = createButton(doc, { variant: 'quiet', guardMs: 0, onClick: () => actions.onZoom(direction) });
    btn.element.dataset['testid'] = direction > 0 ? 'zoom-in' : 'zoom-out';
    btn.setLabel(direction > 0 ? '+' : '−');
    b.attr(btn.element, 'aria-label', () => (direction > 0 ? i18n.t('a11y.zoomIn') : i18n.t('a11y.zoomOut')));
    return btn.element;
  });

  const turnHint = el(doc, 'p', { className: 'turn-hint' });
  b.text(turnHint, () => i18n.t('hud.turnHint'));

  const element = el(
    doc,
    'section',
    { className: 'screen screen-hud' },
    el(doc, 'div', { className: 'hud-top' }, menu.element, tabs),
    panel.element,
    el(doc, 'div', { className: 'hud-message' }, guidance, banner, count),
    el(doc, 'div', { className: 'hud-left' }, vaseButton.element, el(doc, 'div', { className: 'zoom-buttons' }, ...zoomButtons)),
    el(doc, 'div', { className: 'hud-bottom' }, turnHint, colorRow.element, el(doc, 'div', { className: 'hud-controls' }, heightPicker, el(doc, 'div', { className: 'hud-actions' }, undo.element, restart.element, finish.element))),
  );
  b.attr(guidance, 'aria-label', () => i18n.t('a11y.guidance'));
  b.add(() => menu.setLabel(i18n.t('hud.menu')));
  b.add(() => undo.setLabel(i18n.t('hud.undo')));
  b.add(() => restart.setLabel(i18n.t('hud.restart')));
  b.add(() => finish.setLabel(i18n.t('hud.finish')));
  b.text(bannerText, () => i18n.t('hud.addingFood'));

  const render = () => {
    const empty = state.stems.length === 0;
    count.textContent = i18n.t('hud.stemCount', { count: state.stems.length });
    guidance.textContent = i18n.t(`guidance.${state.guidance[0] ?? 'balanced'}`);
    undo.setDisabled(finishing || !state.canUndo);
    // Shown once there is something in the vase, and kept while its list is open, even if that empties it.
    vaseButton.element.hidden = empty && panel.open !== 'vase';
    vaseButton.setDisabled(finishing);
    vaseButton.element.setAttribute('aria-expanded', String(panel.open === 'vase'));
    vaseTotal.textContent = String(state.stems.length);
    restart.setDisabled(finishing || empty);
    finish.setDisabled(finishing || empty);
    finish.setBusy(finishing);
    banner.hidden = !finishing;
    turnHint.hidden = knowsTurning || finishing || empty;
    panel.setDisabled(finishing);
    panel.setChosen(choosing);
    colorRow.show(choosing, choosing ? colorOf(choosing) : 0, choosing !== null && pickedColor === colorOf(choosing));
    for (const { role, btn } of categories) {
      btn.setDisabled(finishing);
      btn.element.setAttribute('aria-expanded', String(panel.open === role));
    }
    for (const { option, btn } of heights) {
      btn.setDisabled(finishing);
      btn.element.setAttribute('aria-pressed', String(option === size));
    }
  };
  b.add(render);

  return {
    id: 'hud',
    element,
    refresh() {
      b.refresh();
      panel.refresh();
      vaseList.refresh();
    },
    focusTarget: () => categories[0]?.btn.element ?? null,
    update(next) {
      state = next;
      vaseList.update(next.stems);
      render();
    },
    hideTurnHint() {
      if (knowsTurning) return;
      knowsTurning = true;
      render();
    },
    setFinishing(value) {
      finishing = value;
      if (value) showPanel(null); // nothing should cover the finishing spin
      else render();
    },
    reset() {
      colors.clear();
      choosing = null;
      panel.setColors(colors);
      render();
    },
    closePanel,
    coveredPx: () => ({ left: 0, right: element.isConnected ? panel.element.offsetWidth : 0 }),
  };
}
