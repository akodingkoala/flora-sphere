import type { I18n } from '../../i18n/i18nService';
import { colorCount, type FlowerDef } from '../../game/items/flowerCatalog';
import { el } from './dom';

/** Starts a picture that turns all the way around. Only one turns at a time; null stops it. */
export type TurningPicture = (flower: FlowerDef | null, color: number) => Node | null;

export interface ColorRow {
  element: HTMLElement;
  /**
   * Shows the colors of a flower with one of them marked, or hides the row (also for flowers with one color).
   * When `ready`, the marked color carries an "add" badge: clicking it again puts the flower in the vase.
   */
  show(flower: FlowerDef | null, chosen: number, ready: boolean): void;
}

/** A row with a picture of the same flower in each of its colors. Pointing at one shows it turning, larger. */
// onPick only reports the click: the HUD decides whether it picks the color or adds the flower.
export function createColorRow(
  doc: Document,
  i18n: I18n,
  pictureOf: (flower: FlowerDef, color: number) => Node,
  turning: TurningPicture,
  onPick: (color: number) => void,
): ColorRow {
  const options = el(doc, 'div', { className: 'color-options' });
  const preview = el(doc, 'div', { className: 'color-preview', attrs: { 'aria-hidden': 'true' } });
  const element = el(doc, 'div', { className: 'color-row', attrs: { role: 'group' } }, preview, options);
  element.hidden = true;
  preview.hidden = true;
  let flower: FlowerDef | null = null;
  let buttons: { button: HTMLButtonElement; badge: HTMLElement }[] = [];
  let previewed: number | null = null;

  const showPreview = (color: number | null) => {
    if (color === previewed) return;
    previewed = color;
    const picture = turning(color === null ? null : flower, color ?? 0);
    preview.replaceChildren(...(picture ? [picture] : []));
    preview.hidden = !picture;
  };

  const createOption = (shown: FlowerDef, color: number) => {
    const badge = el(doc, 'span', { className: 'color-add', attrs: { 'aria-hidden': 'true' } });
    badge.hidden = true;
    const button = el(doc, 'button', { className: 'color-option', attrs: { type: 'button' } }, pictureOf(shown, color), badge);
    button.dataset['testid'] = `color-${color}`;
    button.addEventListener('click', () => onPick(color));
    button.addEventListener('pointerenter', () => showPreview(color));
    button.addEventListener('pointerleave', () => showPreview(null));
    // The same for players who move between the colors with the Tab key.
    button.addEventListener('focus', () => {
      if (button.matches(':focus-visible')) showPreview(color);
    });
    button.addEventListener('blur', () => {
      if (previewed === color && !button.matches(':hover')) showPreview(null);
    });
    return { button, badge };
  };

  return {
    element,
    show(next, chosen, ready) {
      const shown = next && colorCount(next) > 1 ? next : null;
      if (shown !== flower) {
        showPreview(null); // a color that disappears never reports that the pointer left it
        flower = shown;
        if (shown) {
          buttons = Array.from({ length: colorCount(shown) }, (_, color) => createOption(shown, color));
          options.replaceChildren(...buttons.map((option) => option.button));
        }
      }
      element.hidden = !flower;
      if (!flower) return;
      const name = i18n.t(flower.nameKey);
      element.setAttribute('aria-label', i18n.t('hud.colorsOf', { flower: name }));
      buttons.forEach(({ button, badge }, color) => {
        const label = i18n.t('a11y.colorOption', { flower: name, number: color + 1, total: buttons.length });
        const addsNext = ready && color === chosen;
        button.setAttribute('aria-label', addsNext ? i18n.t('a11y.colorAdds', { color: label }) : label);
        button.setAttribute('aria-pressed', String(color === chosen));
        badge.textContent = i18n.t('hud.addChosen');
        badge.hidden = !addsNext;
      });
    },
  };
}
