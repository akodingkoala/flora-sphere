import type { I18n } from '../../i18n/i18nService';
import { Bindings, el } from '../components/dom';
import { createButton } from '../components/gameButton';
import type { Screen } from '../screenManager';

export type ErrorKind = 'graphics' | 'deviceLost' | 'generic';

/** Player-facing failure screen: what happened, that saved bouquets are safe, and what to do next. */
export function createErrorScreen(doc: Document, i18n: I18n, kind: ErrorKind, onRetry: () => void): Screen {
  const b = new Bindings();
  const title = el(doc, 'h2', { className: 'error-title' });
  const body = el(doc, 'p', { className: 'error-body' });
  const retry = createButton(doc, { variant: 'primary', onClick: onRetry });
  retry.element.dataset['testid'] = 'retry';
  const element = el(doc, 'section', { className: 'screen screen-error', attrs: { role: 'alert' } }, el(doc, 'div', { className: 'panel' }, title, body, retry.element));
  b.text(title, () => i18n.t(`error.${kind}.title`));
  b.text(body, () => i18n.t(`error.${kind}.body`));
  b.add(() => retry.setLabel(i18n.t('error.retry')));
  return { id: `error-${kind}`, element, refresh: () => b.refresh(), focusTarget: () => retry.element };
}
