import type { I18n } from '../../i18n/i18nService';
import { Bindings, el } from '../components/dom';
import { createButton } from '../components/gameButton';
import type { Screen } from '../screenManager';

export function createMainMenu(doc: Document, i18n: I18n, actions: { onStart: () => void; onTablecloth: () => void; onSettings: () => void }): Screen {
  const b = new Bindings();
  const title = el(doc, 'h1', { className: 'menu-title' });
  const tagline = el(doc, 'p', { className: 'menu-tagline' });
  const start = createButton(doc, { variant: 'primary', onClick: actions.onStart });
  const tablecloth = createButton(doc, { variant: 'secondary', onClick: actions.onTablecloth });
  const settings = createButton(doc, { variant: 'secondary', onClick: actions.onSettings });
  tablecloth.element.dataset['testid'] = 'open-tablecloth';
  start.element.dataset['testid'] = 'start';
  settings.element.dataset['testid'] = 'open-settings';
  const element = el(doc, 'section', { className: 'screen screen-menu' }, title, tagline, el(doc, 'div', { className: 'menu-actions' }, start.element, tablecloth.element, settings.element));
  b.text(title, () => i18n.t('app.title'));
  b.text(tagline, () => i18n.t('menu.tagline'));
  b.add(() => start.setLabel(i18n.t('menu.start')));
  b.add(() => tablecloth.setLabel(i18n.t('menu.tablecloth')));
  b.add(() => settings.setLabel(i18n.t('menu.settings')));
  return { id: 'menu', element, refresh: () => b.refresh(), focusTarget: () => start.element };
}
