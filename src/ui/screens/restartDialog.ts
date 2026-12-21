import type { I18n } from '../../i18n/i18nService';
import { Bindings, el } from '../components/dom';
import { createButton } from '../components/gameButton';
import type { Screen } from '../screenManager';

/** Asks before the whole bouquet is cleared. The safe answer has the focus, so a stray Enter loses nothing. */
export function createRestartDialog(doc: Document, i18n: I18n, actions: { onRestart: () => void; onCancel: () => void }): Screen {
  const b = new Bindings();
  const title = el(doc, 'h2', { attrs: { id: 'restart-title' } });
  const body = el(doc, 'p', { className: 'help', attrs: { id: 'restart-body' } });
  const cancel = createButton(doc, { variant: 'secondary', onClick: actions.onCancel });
  const restart = createButton(doc, { variant: 'primary', onClick: actions.onRestart });
  cancel.element.dataset['testid'] = 'cancel-restart';
  restart.element.dataset['testid'] = 'confirm-restart';
  const element = el(
    doc,
    'section',
    { className: 'screen screen-modal', attrs: { role: 'alertdialog', 'aria-modal': 'true', 'aria-labelledby': 'restart-title', 'aria-describedby': 'restart-body' } },
    el(doc, 'div', { className: 'panel' }, title, body, el(doc, 'div', { className: 'hud-actions' }, cancel.element, restart.element)),
  );
  b.text(title, () => i18n.t('restart.title'));
  b.text(body, () => i18n.t('restart.body'));
  b.add(() => cancel.setLabel(i18n.t('restart.cancel')));
  b.add(() => restart.setLabel(i18n.t('restart.confirm')));
  return { id: 'restart', element, refresh: () => b.refresh(), focusTarget: () => cancel.element };
}
