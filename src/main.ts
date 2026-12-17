import './ui/styles/ui.css';
import en from './i18n/locales/en.json';
import { bootstrap } from './app/bootstrap';

/** Last-resort screen if startup fails before the normal error screens exist. Text still comes from the locale file. */
function showStartupFailure(): void {
  const panel = document.createElement('section');
  panel.className = 'screen screen-error';
  panel.setAttribute('role', 'alert');
  const inner = document.createElement('div');
  inner.className = 'panel';
  const title = document.createElement('h2');
  title.textContent = en['error.generic.title'];
  const body = document.createElement('p');
  body.textContent = en['error.generic.body'];
  inner.append(title, body);
  panel.append(inner);
  (document.getElementById('ui-root') ?? document.body).append(panel);
}

bootstrap(document).catch((error: unknown) => {
  console.error(error);
  showStartupFailure();
});
