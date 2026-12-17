import type { I18n } from '../../i18n/i18nService';
import { Bindings, el } from '../components/dom';
import type { Screen } from '../screenManager';

export interface LoadingScreen extends Screen {
  setProgress(fraction: number): void;
}

export function createLoadingScreen(doc: Document, i18n: I18n): LoadingScreen {
  const b = new Bindings();
  const message = el(doc, 'p', { className: 'loading-message', attrs: { role: 'status' } });
  const fill = el(doc, 'div', { className: 'progress-fill' });
  const bar = el(doc, 'div', { className: 'progress', attrs: { 'aria-hidden': 'true' } }, fill);
  const element = el(doc, 'section', { className: 'screen screen-loading' }, el(doc, 'div', { className: 'orb-spinner', attrs: { 'aria-hidden': 'true' } }), message, bar);
  b.text(message, () => i18n.t('loading.message'));
  return {
    id: 'loading',
    element,
    refresh: () => b.refresh(),
    focusTarget: () => null,
    setProgress: (f) => {
      fill.style.width = `${Math.round(Math.min(Math.max(f, 0), 1) * 100)}%`;
    },
  };
}
