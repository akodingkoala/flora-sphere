import type { I18n } from '../../i18n/i18nService';
import { Bindings, el } from '../components/dom';
import { createButton } from '../components/gameButton';
import type { Screen } from '../screenManager';

export function createObserveScreen(doc: Document, i18n: I18n, actions: { onKeepArranging: () => void; onRestart: () => void }): Screen {
  const b = new Bindings();
  const title = el(doc, 'h2', { className: 'observe-title' });
  const hint = el(doc, 'p', { className: 'observe-hint' });
  const keep = createButton(doc, { variant: 'primary', onClick: actions.onKeepArranging });
  const over = createButton(doc, { variant: 'secondary', onClick: actions.onRestart });
  keep.element.dataset['testid'] = 'keep-arranging';
  over.element.dataset['testid'] = 'restart';
  const element = el(doc, 'section', { className: 'screen screen-observe' }, el(doc, 'div', { className: 'panel' }, title, hint, el(doc, 'div', { className: 'hud-actions' }, over.element, keep.element)));
  b.text(title, () => i18n.t('observe.title'));
  b.text(hint, () => i18n.t('observe.hint'));
  b.add(() => keep.setLabel(i18n.t('observe.keepArranging')));
  b.add(() => over.setLabel(i18n.t('hud.restart')));
  return { id: 'observe', element, refresh: () => b.refresh(), focusTarget: () => keep.element };
}
