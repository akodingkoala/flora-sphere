import type { I18n } from '../../i18n/i18nService';
import { FLOWER_GROUPS, type FlowerDef, type StemRole } from '../../game/items/flowerCatalog';
import { Bindings, el } from './dom';
import { createButton } from './gameButton';

/** Supplies the picture of a flower when `nth` stems of it are already in the vase. */
export type PictureSource = (flower: FlowerDef, nth: number) => Node;

export interface FlowerPanel {
  element: HTMLElement;
  /** The category on show, or null while the panel is closed. */
  readonly open: StemRole | null;
  show(role: StemRole | null): void;
  /** How many stems of each flower are in the vase, by flower ID. */
  setGrown(grown: ReadonlyMap<string, number>): void;
  setDisabled(disabled: boolean): void;
  refresh(): void;
}

/** The side panel: a picture of every flower in one category. Clicking a picture adds that flower. */
export function createFlowerPanel(
  doc: Document,
  i18n: I18n,
  flowers: readonly FlowerDef[],
  pictureOf: PictureSource,
  actions: { onPick: (flower: FlowerDef) => void; onClose: () => void },
): FlowerPanel {
  const b = new Bindings();
  let open: StemRole | null = null;
  let grown: ReadonlyMap<string, number> = new Map();

  const title = el(doc, 'h2', { className: 'flower-panel-title' });
  const close = createButton(doc, { variant: 'quiet', guardMs: 0, onClick: actions.onClose });
  close.element.dataset['testid'] = 'close-panel';
  b.add(() => close.setLabel(i18n.t('hud.closePanel')));
  const list = el(doc, 'div', { className: 'flower-list' });
  const element = el(doc, 'aside', { className: 'flower-panel', attrs: { id: 'flower-panel' } }, el(doc, 'div', { className: 'flower-panel-head' }, title, close.element), list);

  const cards = flowers.map((flower) => {
    const picture = el(doc, 'span', { className: 'flower-picture', attrs: { 'aria-hidden': 'true' } });
    const btn = createButton(doc, { variant: 'secondary', guardMs: 0, onClick: () => actions.onPick(flower) });
    btn.element.classList.add('flower-card');
    btn.element.dataset['testid'] = `add-${flower.id}`;
    btn.element.prepend(picture);
    b.add(() => btn.setLabel(i18n.t(flower.nameKey)));
    return { flower, btn, picture };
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

  const render = () => {
    element.hidden = open === null;
    if (open === null) return;
    title.textContent = i18n.t(`role.${open}`);
    element.setAttribute('aria-label', i18n.t('a11y.flowerPanel', { category: i18n.t(`role.${open}`) }));
    for (const { role, section } of sections) section.hidden = role !== open;
    for (const { flower, picture } of cards) {
      if (flower.role !== open) continue;
      const next = pictureOf(flower, grown.get(flower.id) ?? 0);
      if (picture.firstChild !== next) picture.replaceChildren(next);
    }
  };
  b.add(render);

  return {
    element,
    get open() {
      return open;
    },
    show(role) {
      open = role;
      render();
      list.scrollTop = 0;
    },
    setGrown(next) {
      grown = next;
      render();
    },
    setDisabled(disabled) {
      for (const { btn } of cards) btn.setDisabled(disabled);
    },
    refresh: () => b.refresh(),
  };
}
