import type { I18n } from '../../i18n/i18nService';
import { FLOWER_GROUPS, type FlowerDef, type StemRole } from '../../game/items/flowerCatalog';
import { Bindings, el } from './dom';
import { createButton } from './gameButton';
import { createResizeHandle } from './resizeHandle';

/** What the panel shows: the flowers of one category, or what is in the vase. */
export type PanelView = StemRole | 'vase';

/** Supplies the picture of a flower in one of its colors. The same picture is always the same element. */
export type PictureSource = (flower: FlowerDef, color: number) => Node;

/** Narrow enough for one picture per row; wide enough for many, without hiding the vase. */
const MIN_WIDTH_PX = 150;
const MAX_WIDTH = 0.62; // of the screen

export interface FlowerPanel {
  element: HTMLElement;
  /** What is on show, or null while the panel is closed. */
  readonly open: PanelView | null;
  show(view: PanelView | null): void;
  /** The color each flower is shown in, by flower ID. Flowers that are not listed show their first color. */
  setColors(colors: ReadonlyMap<string, number>): void;
  /** Marks the flower that is added when its picture is clicked again. */
  setChosen(flower: FlowerDef | null): void;
  setDisabled(disabled: boolean): void;
  refresh(): void;
}

/** The side panel: a picture of every flower in one category. Clicking a picture picks that flower. */
export function createFlowerPanel(
  doc: Document,
  i18n: I18n,
  flowers: readonly FlowerDef[],
  pictureOf: PictureSource,
  actions: { onPick: (flower: FlowerDef) => void; onClose: () => void },
  /** What is in the vase, shown in place of the pictures. */
  vaseContents: HTMLElement,
): FlowerPanel {
  const b = new Bindings();
  let open: PanelView | null = null;
  let colors: ReadonlyMap<string, number> = new Map();

  const title = el(doc, 'h2', { className: 'flower-panel-title' });
  const close = createButton(doc, { variant: 'quiet', guardMs: 0, onClick: actions.onClose });
  close.element.dataset['testid'] = 'close-panel';
  b.add(() => close.setLabel(i18n.t('hud.closePanel')));
  const list = el(doc, 'div', { className: 'flower-list' });
  const content = el(doc, 'div', { className: 'flower-panel-content' }, el(doc, 'div', { className: 'flower-panel-head' }, title, close.element), list);
  const element = el(doc, 'aside', { className: 'flower-panel', attrs: { id: 'flower-panel' } });
  const handle = createResizeHandle(doc, {
    width: () => element.offsetWidth,
    setWidth: (pixels) => {
      const widest = (doc.defaultView?.innerWidth ?? 1024) * MAX_WIDTH;
      element.style.setProperty('--panel-width', `${Math.round(Math.max(MIN_WIDTH_PX, Math.min(widest, pixels)))}px`);
    },
  });
  handle.dataset['testid'] = 'resize-panel';
  b.attr(handle, 'aria-label', () => i18n.t('a11y.resizePanel'));
  b.attr(handle, 'title', () => i18n.t('a11y.resizePanel'));
  element.append(handle, content);

  const cards = flowers.map((flower) => {
    const picture = el(doc, 'span', { className: 'flower-picture', attrs: { 'aria-hidden': 'true' } });
    const btn = createButton(doc, { variant: 'secondary', guardMs: 0, onClick: () => actions.onPick(flower) });
    btn.element.classList.add('flower-card');
    btn.element.dataset['testid'] = `add-${flower.id}`;
    const badge = el(doc, 'span', { className: 'add-badge' });
    badge.hidden = true;
    b.text(badge, () => i18n.t('hud.addChosen'));
    btn.element.prepend(picture, badge);
    b.add(() => btn.setLabel(i18n.t(flower.nameKey)));
    return { flower, btn, picture, badge };
  });

  const sections = (['showstopper', 'greenery', 'filler'] as const).map((role) => {
    const section = el(doc, 'div', { className: 'flower-section' });
    const groups = FLOWER_GROUPS.map((group) => ({ group, cards: cards.filter((c) => c.flower.role === role && c.flower.group === group) })).filter((g) => g.cards.length > 0);
    for (const { group, cards: members } of groups) {
      if (groups.length > 1) {
        const heading = el(doc, 'h3', { className: 'flower-group' });
        b.text(heading, () => i18n.t(`group.${group}`));
        section.append(heading);
      }
      section.append(el(doc, 'div', { className: 'flower-grid' }, ...members.map((c) => c.btn.element)));
    }
    list.append(section);
    return { role, section };
  });
  list.append(vaseContents);

  const render = () => {
    element.hidden = open === null;
    if (open === null) return;
    vaseContents.hidden = open !== 'vase';
    title.textContent = open === 'vase' ? i18n.t('vase.title') : i18n.t(`role.${open}`);
    element.setAttribute('aria-label', open === 'vase' ? title.textContent : i18n.t('a11y.flowerPanel', { category: title.textContent }));
    for (const { role, section } of sections) section.hidden = role !== open;
    for (const { flower, picture } of cards) {
      if (flower.role !== open) continue;
      const next = pictureOf(flower, colors.get(flower.id) ?? 0);
      if (picture.firstChild !== next) picture.replaceChildren(next);
    }
  };
  b.add(render);

  return {
    element,
    get open() {
      return open;
    },
    show(view) {
      open = view;
      render();
      list.scrollTop = 0;
    },
    setColors(next) {
      colors = next;
      render();
    },
    setChosen(chosen) {
      for (const { flower, btn, badge } of cards) {
        btn.element.classList.toggle('chosen', flower === chosen);
        badge.hidden = flower !== chosen;
      }
    },
    setDisabled(disabled) {
      for (const { btn } of cards) btn.setDisabled(disabled);
    },
    refresh: () => b.refresh(),
  };
}
