import { PSEUDO_LOCALE, type I18n } from '../../i18n/i18nService';
import { QUALITY_CHOICES, type QualityChoice } from '../../shared/saveSchema';
import { Bindings, el } from '../components/dom';
import { createButton } from '../components/gameButton';
import type { Screen } from '../screenManager';

export interface SettingsView {
  locale: string;
  quality: QualityChoice;
  reducedMotion: boolean;
}

export interface SettingsPanel extends Screen {
  setSaveFailed(failed: boolean): void;
}

export function createSettingsPanel(
  doc: Document,
  i18n: I18n,
  showTestLanguage: boolean,
  read: () => SettingsView,
  actions: {
    onLocale: (locale: string) => void;
    onQuality: (choice: QualityChoice) => void;
    onReducedMotion: (value: boolean) => void;
    onClose: () => void;
  },
): SettingsPanel {
  const b = new Bindings();
  const titleId = 'settings-title';
  const title = el(doc, 'h2', { attrs: { id: titleId } });

  const field = (id: string) => {
    const label = el(doc, 'label', { attrs: { for: id } });
    return label;
  };

  const langLabel = field('setting-language');
  const lang = el(doc, 'select', { attrs: { id: 'setting-language' } });
  const qualityLabel = field('setting-quality');
  const quality = el(doc, 'select', { attrs: { id: 'setting-quality' } });
  const motion = el(doc, 'input', { attrs: { id: 'setting-motion', type: 'checkbox' } });
  const motionLabel = field('setting-motion');
  const motionHelp = el(doc, 'p', { className: 'help' });
  const saveFailed = el(doc, 'p', { className: 'help warn', attrs: { role: 'status' } });
  saveFailed.hidden = true;
  const close = createButton(doc, { variant: 'primary', onClick: actions.onClose });
  close.element.dataset['testid'] = 'close-settings';

  const element = el(
    doc,
    'section',
    { className: 'screen screen-modal', attrs: { role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': titleId } },
    el(
      doc,
      'div',
      { className: 'panel' },
      title,
      el(doc, 'div', { className: 'field' }, langLabel, lang),
      el(doc, 'div', { className: 'field' }, qualityLabel, quality),
      el(doc, 'div', { className: 'field field-check' }, motion, motionLabel),
      motionHelp,
      saveFailed,
      close.element,
    ),
  );

  const locales = [...i18n.availableLocales, ...(showTestLanguage ? [PSEUDO_LOCALE] : [])];
  b.add(() => {
    lang.replaceChildren(...locales.map((l) => el(doc, 'option', { attrs: { value: l } }, i18n.t(`language.${l}`))));
    quality.replaceChildren(...QUALITY_CHOICES.map((q) => el(doc, 'option', { attrs: { value: q } }, i18n.t(`settings.quality.${q}`))));
    const view = read();
    lang.value = view.locale;
    quality.value = view.quality;
    motion.checked = view.reducedMotion;
  });
  b.text(title, () => i18n.t('settings.title'));
  b.text(langLabel, () => i18n.t('settings.language'));
  b.text(qualityLabel, () => i18n.t('settings.quality'));
  b.text(motionLabel, () => i18n.t('settings.reducedMotion'));
  b.text(motionHelp, () => i18n.t('settings.reducedMotion.help'));
  b.text(saveFailed, () => i18n.t('settings.saveFailed'));
  b.add(() => close.setLabel(i18n.t('settings.close')));

  lang.addEventListener('change', () => actions.onLocale(lang.value));
  quality.addEventListener('change', () => actions.onQuality(quality.value as QualityChoice));
  motion.addEventListener('change', () => actions.onReducedMotion(motion.checked));

  return {
    id: 'settings',
    element,
    refresh: () => b.refresh(),
    focusTarget: () => lang,
    setSaveFailed(failed) {
      saveFailed.hidden = !failed;
    },
  };
}
