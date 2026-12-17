import type { I18n } from '../../i18n/i18nService';
import type { FlowerDef } from '../../game/items/flowerCatalog';
import type { GuidanceCode, RoleCounts } from '../../game/rules/bouquetRules';
import { Bindings, el } from '../components/dom';
import { createButton } from '../components/gameButton';
import type { Screen } from '../screenManager';

export interface HudState {
  total: number;
  counts: RoleCounts;
  guidance: readonly GuidanceCode[];
}

export interface Hud extends Screen {
  update(state: HudState): void;
  setFinishing(finishing: boolean): void;
}

export function createHud(
  doc: Document,
  i18n: I18n,
  flowers: readonly FlowerDef[],
  actions: { onAdd: (flower: FlowerDef) => void; onUndo: () => void; onFinish: () => void; onMenu: () => void },
): Hud {
  const b = new Bindings();
  let state: HudState = { total: 0, counts: { showstopper: 0, filler: 0, greenery: 0 }, guidance: ['start-with-showstopper'] };
  let finishing = false;

  const count = el(doc, 'span', { className: 'chip chip-count', attrs: { 'aria-live': 'polite' } });
  const chips = (['showstopper', 'greenery', 'filler'] as const).map((role) => ({ role, node: el(doc, 'span', { className: `chip chip-${role}` }) }));
  const menu = createButton(doc, { variant: 'quiet', onClick: actions.onMenu });
  menu.element.dataset['testid'] = 'menu';
  const top = el(doc, 'div', { className: 'hud-top' }, menu.element, count, ...chips.map((c) => c.node));

  const guidance = el(doc, 'p', { className: 'guidance', attrs: { role: 'status' } });

  const picker = el(doc, 'div', { className: 'picker', attrs: { role: 'group' } });
  b.attr(picker, 'aria-label', () => i18n.t('a11y.flowerPicker'));
  for (const flower of flowers) {
    const btn = createButton(doc, { variant: 'secondary', guardMs: 0, onClick: () => actions.onAdd(flower) });
    btn.element.classList.add('flower-btn');
    btn.element.dataset['testid'] = `add-${flower.id}`;
    const swatch = el(doc, 'span', { className: 'swatch', attrs: { 'aria-hidden': 'true' } });
    swatch.style.background = `#${flower.color.toString(16).padStart(6, '0')}`;
    const role = el(doc, 'span', { className: 'role-tag' });
    btn.element.prepend(swatch);
    btn.element.append(role);
    b.add(() => {
      btn.setLabel(i18n.t(flower.nameKey));
      role.textContent = i18n.t(`role.${flower.role}`);
    });
    picker.appendChild(btn.element);
  }

  const undo = createButton(doc, { variant: 'secondary', guardMs: 0, onClick: actions.onUndo });
  undo.element.dataset['testid'] = 'undo';
  const finish = createButton(doc, { variant: 'primary', onClick: actions.onFinish });
  finish.element.dataset['testid'] = 'finish';
  const banner = el(doc, 'div', { className: 'finishing-banner', attrs: { role: 'status' } }, el(doc, 'span', { className: 'orb-spinner small', attrs: { 'aria-hidden': 'true' } }));
  const bannerText = el(doc, 'span');
  banner.append(bannerText);
  banner.hidden = true;

  const element = el(
    doc,
    'section',
    { className: 'screen screen-hud' },
    el(doc, 'div', { className: 'hud-head' }, top, guidance, banner),
    el(doc, 'div', { className: 'hud-bottom' }, picker, el(doc, 'div', { className: 'hud-actions' }, undo.element, finish.element)),
  );
  b.attr(guidance, 'aria-label', () => i18n.t('a11y.guidance'));
  b.add(() => menu.setLabel(i18n.t('hud.menu')));
  b.add(() => undo.setLabel(i18n.t('hud.undo')));
  b.add(() => finish.setLabel(i18n.t('hud.finish')));
  b.text(bannerText, () => i18n.t('hud.addingFood'));

  const render = () => {
    count.textContent = i18n.t('hud.stemCount', { count: state.total });
    const number = new Intl.NumberFormat(i18n.locale === 'en-XA' ? 'en' : i18n.locale);
    for (const c of chips) c.node.textContent = `${i18n.t(`role.${c.role}`)} ${number.format(state.counts[c.role])}`;
    guidance.textContent = i18n.t(`guidance.${state.guidance[0] ?? 'balanced'}`);
    undo.setDisabled(finishing || state.total === 0);
    finish.setDisabled(finishing || state.total === 0);
    finish.setBusy(finishing);
    banner.hidden = !finishing;
    for (const btn of picker.querySelectorAll('button')) btn.disabled = finishing;
  };
  b.add(render);

  return {
    id: 'hud',
    element,
    refresh: () => b.refresh(),
    focusTarget: () => picker.querySelector('button'),
    update(next) {
      state = next;
      render();
    },
    setFinishing(value) {
      finishing = value;
      render();
    },
  };
}
