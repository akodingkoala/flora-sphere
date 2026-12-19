import type { I18n } from '../../i18n/i18nService';
import { STEM_SIZES, type FlowerDef, type StemRole, type StemSize } from '../../game/items/flowerCatalog';
import { ROLES, type GuidanceCode } from '../../game/rules/bouquetRules';
import { Bindings, el } from '../components/dom';
import { createFlowerPanel, type PictureSource } from '../components/flowerPanel';
import { createButton } from '../components/gameButton';
import type { Screen } from '../screenManager';

export interface HudState {
  stems: ReadonlyArray<{ flower: FlowerDef }>;
  guidance: readonly GuidanceCode[];
}

export interface Hud extends Screen {
  update(state: HudState): void;
  setFinishing(finishing: boolean): void;
  /** Call once the player has turned the bouquet: they know how, so the hint goes away. */
  hideTurnHint(): void;
  /** Closes the flower panel. Returns false if it was not open. */
  closePanel(): boolean;
  /** Width hidden by the flower panel at the right edge, in pixels (0 while it is closed). */
  coveredPx(): number;
}

export function createHud(
  doc: Document,
  i18n: I18n,
  flowers: readonly FlowerDef[],
  pictureOf: PictureSource,
  actions: { onAdd: (flower: FlowerDef, size: StemSize) => void; onUndo: () => void; onFinish: () => void; onMenu: () => void },
): Hud {
  const b = new Bindings();
  let state: HudState = { stems: [], guidance: ['start-with-showstopper'] };
  let finishing = false;
  let knowsTurning = false;
  let size: StemSize = 'medium';

  const menu = createButton(doc, { variant: 'quiet', onClick: actions.onMenu });
  menu.element.dataset['testid'] = 'menu';

  // Category buttons open a panel of pictures at the side; clicking the open one closes it again.
  const panel = createFlowerPanel(doc, i18n, flowers, pictureOf, { onPick: (flower) => actions.onAdd(flower, size), onClose: () => closePanel() });
  const showPanel = (role: StemRole | null) => {
    panel.show(role);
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
  const closePanel = (): boolean => {
    const opener = categories.find((c) => c.role === panel.open);
    if (!opener) return false;
    showPanel(null);
    opener.btn.element.focus({ preventScroll: true });
    return true;
  };
  const tabs = el(doc, 'div', { className: 'categories', attrs: { role: 'group' } }, ...categories.map((c) => c.btn.element));
  b.attr(tabs, 'aria-label', () => i18n.t('a11y.categories'));

  const guidance = el(doc, 'p', { className: 'guidance', attrs: { role: 'status' } });
  // Not shown, but read aloud: players who cannot see the vase still hear that a stem was added.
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
  const finish = createButton(doc, { variant: 'primary', onClick: actions.onFinish });
  finish.element.dataset['testid'] = 'finish';
  const banner = el(doc, 'div', { className: 'finishing-banner', attrs: { role: 'status' } }, el(doc, 'span', { className: 'orb-spinner small', attrs: { 'aria-hidden': 'true' } }));
  const bannerText = el(doc, 'span');
  banner.append(bannerText);
  banner.hidden = true;

  const turnHint = el(doc, 'p', { className: 'turn-hint' });
  b.text(turnHint, () => i18n.t('hud.turnHint'));

  const element = el(
    doc,
    'section',
    { className: 'screen screen-hud' },
    el(doc, 'div', { className: 'hud-top' }, menu.element, tabs),
    panel.element,
    el(doc, 'div', { className: 'hud-message' }, guidance, banner, count),
    el(doc, 'div', { className: 'hud-bottom' }, turnHint, el(doc, 'div', { className: 'hud-controls' }, heightPicker, el(doc, 'div', { className: 'hud-actions' }, undo.element, finish.element))),
  );
  b.attr(guidance, 'aria-label', () => i18n.t('a11y.guidance'));
  b.add(() => menu.setLabel(i18n.t('hud.menu')));
  b.add(() => undo.setLabel(i18n.t('hud.undo')));
  b.add(() => finish.setLabel(i18n.t('hud.finish')));
  b.text(bannerText, () => i18n.t('hud.addingFood'));

  const render = () => {
    const empty = state.stems.length === 0;
    count.textContent = i18n.t('hud.stemCount', { count: state.stems.length });
    guidance.textContent = i18n.t(`guidance.${state.guidance[0] ?? 'balanced'}`);
    undo.setDisabled(finishing || empty);
    finish.setDisabled(finishing || empty);
    finish.setBusy(finishing);
    banner.hidden = !finishing;
    turnHint.hidden = knowsTurning || finishing || empty;
    panel.setDisabled(finishing);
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
    },
    focusTarget: () => categories[0]?.btn.element ?? null,
    update(next) {
      state = next;
      const grown = new Map<string, number>();
      for (const { flower } of next.stems) grown.set(flower.id, (grown.get(flower.id) ?? 0) + 1);
      panel.setGrown(grown);
      render();
    },
    hideTurnHint() {
      if (knowsTurning) return;
      knowsTurning = true;
      render();
    },
    setFinishing(value) {
      finishing = value;
      if (value) panel.show(null); // nothing should cover the finishing spin
      render();
    },
    closePanel,
    coveredPx: () => (element.isConnected ? panel.element.offsetWidth : 0),
  };
}
