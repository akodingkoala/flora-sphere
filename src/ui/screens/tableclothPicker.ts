import type { I18n } from '../../i18n/i18nService';
import { TABLECLOTHS, type TableclothId } from '../../game/items/tablecloths';
import { paintTablecloth } from '../../game/worlds/workbench/tableclothPattern';
import { Bindings, el } from '../components/dom';
import { createButton } from '../components/gameButton';
import type { Screen } from '../screenManager';

const SWATCH = { width: 150, height: 96, scale: 0.4 };

/** A small piece of the cloth, painted from the same code as the one on the table. */
function swatch(doc: Document, id: TableclothId): HTMLElement {
  const box = el(doc, 'span', { className: `cloth-swatch cloth-${id}`, attrs: { 'aria-hidden': 'true' } });
  if (id === 'none') return box; // the wood colour comes from the stylesheet
  const canvas = doc.createElement('canvas');
  canvas.width = SWATCH.width;
  canvas.height = SWATCH.height;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.scale(SWATCH.scale, SWATCH.scale);
    paintTablecloth(ctx);
  }
  box.append(canvas);
  return box;
}

/** Lets the player pick the cloth on the workbench. The choice applies at once and is kept in the save. */
export function createTableclothPicker(
  doc: Document,
  i18n: I18n,
  read: () => TableclothId,
  actions: { onPick: (id: TableclothId) => void; onClose: () => void },
): Screen {
  const b = new Bindings();
  const title = el(doc, 'h2', { attrs: { id: 'tablecloth-title' } });
  const choices = TABLECLOTHS.map((cloth) => {
    const btn = createButton(doc, {
      variant: 'secondary',
      guardMs: 0,
      onClick: () => {
        actions.onPick(cloth.id);
        b.refresh();
      },
    });
    btn.element.classList.add('cloth-choice');
    btn.element.dataset['testid'] = `tablecloth-${cloth.id}`;
    btn.element.prepend(swatch(doc, cloth.id));
    b.add(() => {
      btn.setLabel(i18n.t(cloth.nameKey));
      btn.element.setAttribute('aria-pressed', String(read() === cloth.id));
    });
    return btn;
  });
  const done = createButton(doc, { variant: 'primary', onClick: actions.onClose });
  done.element.dataset['testid'] = 'close-tablecloth';
  const element = el(
    doc,
    'section',
    { className: 'screen screen-modal', attrs: { role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'tablecloth-title' } },
    el(doc, 'div', { className: 'panel' }, title, el(doc, 'div', { className: 'cloth-choices', attrs: { role: 'group', 'aria-labelledby': 'tablecloth-title' } }, ...choices.map((c) => c.element)), done.element),
  );
  b.text(title, () => i18n.t('tablecloth.title'));
  b.add(() => done.setLabel(i18n.t('tablecloth.done')));
  return {
    id: 'tablecloth',
    element,
    refresh: () => b.refresh(),
    focusTarget: () => choices.find((c) => c.element.getAttribute('aria-pressed') === 'true')?.element ?? done.element,
  };
}
