import type { I18n } from '../../i18n/i18nService';
import { colorCount, type FlowerDef } from '../../game/items/flowerCatalog';
import { el } from './dom';

/** Starts a picture that turns all the way around. Only one turns at a time; null stops it. */
export type TurningPicture = (flower: FlowerDef | null, color: number) => Node | null;

export interface ColorRow {
  element: HTMLElement;
  /** Shows the colors of a flower with one of them marked, or hides the row (also for flowers with one color). */
  show(flower: FlowerDef | null, chosen: number): void;
}

/** A row with a picture of the same flower in each of its colors. Pointing at one shows it turning, larger. */
export function createColorRow(
  doc: Document,
  i18n: I18n,
  pictureOf: (flower: FlowerDef, color: number) => Node,
  turning: TurningPicture,
  onPick: (color: number) => void,
): ColorRow {
  const label = el(doc, 'span', { className: 'color-label', attrs: { 'aria-hidden': 'true' } });
  const options = el(doc, 'div', { className: 'color-options' });
  const preview = el(doc, 'div', { className: 'color-preview', attrs: { 'aria-hidden': 'true' } });
  const element = el(doc, 'div', { className: 'color-row', attrs: { role: 'group' } }, preview, label, options);
  element.hidden = true;
  preview.hidden = true;
  let flower: FlowerDef | null = null;
  let buttons: HTMLButtonElement[] = [];
  let previewed: number | null = null;

  const showPreview = (color: number | null) => {
    if (color === previewed) return;
    previewed = color;
    const picture = turning(color === null ? null : flower, color ?? 0);
    preview.replaceChildren(...(picture ? [picture] : []));
    preview.hidden = !picture;
  };

  const createOption = (shown: FlowerDef, color: number) => {
    const button = el(doc, 'button', { className: 'color-option', attrs: { type: 'button' } }, pictureOf(shown, color));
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
    return button;
  };

  return {
    element,
    show(next, chosen) {
      const shown = next && colorCount(next) > 1 ? next : null;
      if (shown !== flower) {
        showPreview(null); // a color that disappears never reports that the pointer left it
        flower = shown;
        if (shown) {
          buttons = Array.from({ length: colorCount(shown) }, (_, color) => createOption(shown, color));
          options.replaceChildren(...buttons);
        }
      }
      element.hidden = !flower;
      if (!flower) return;
      const name = i18n.t(flower.nameKey);
      label.textContent = i18n.t('hud.pickColor', { flower: name });
      element.setAttribute('aria-label', label.textContent);
      buttons.forEach((button, color) => {
        button.setAttribute('aria-label', i18n.t('a11y.colorOption', { flower: name, number: color + 1, total: buttons.length }));
        button.setAttribute('aria-pressed', String(color === chosen));
      });
    },
  };
}
