import { describe, expect, it, vi } from 'vitest';
import { I18n, PSEUDO_LOCALE, isRtlLocale } from '../../src/i18n/i18nService';
import { MessageSyntaxError, parseMessage } from '../../src/i18n/messageFormat';
import { pseudolocalize } from '../../src/i18n/pseudo';

const make = (onMissing?: (k: string, l: string) => void) =>
  new I18n({
    fallbackLocale: 'en',
    resources: {
      en: { hi: 'Hello {name}', count: '{n, plural, =0 {None} one {# stem} other {# stems}}', onlyEn: 'English only' },
      fr: { hi: 'Bonjour {name}', count: '{n, plural, one {# tige} other {# tiges}}' },
    },
    ...(onMissing ? { onMissing } : {}),
  });

describe('I18n', () => {
  it('substitutes parameters', () => {
    expect(make().t('hi', { name: 'Ana' })).toBe('Hello Ana');
  });

  it('handles plurals, including exact matches and formatted numbers', () => {
    const i = make();
    expect(i.t('count', { n: 0 })).toBe('None');
    expect(i.t('count', { n: 1 })).toBe('1 stem');
    expect(i.t('count', { n: 1200 })).toBe('1,200 stems');
  });

  it('switches locale, resolves region variants, and falls back to the default', () => {
    const i = make();
    i.setLocale('fr-CA');
    expect(i.locale).toBe('fr');
    expect(i.t('hi', { name: 'Ana' })).toBe('Bonjour Ana');
    expect(i.t('onlyEn')).toBe('English only'); // missing in fr, falls back to en
    i.setLocale('xx');
    expect(i.locale).toBe('en');
  });

  it('never shows a raw key for a missing message and reports it once', () => {
    const missing = vi.fn();
    const i = make(missing);
    expect(i.t('nope')).toBe('—');
    expect(i.t('nope')).toBe('—');
    expect(missing).toHaveBeenCalledTimes(1);
  });

  it('notifies on locale change', () => {
    const i = make();
    const fn = vi.fn();
    i.onChange(fn);
    i.setLocale('fr');
    i.setLocale('fr');
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('pseudolocalizes text but not placeholders, and expands it', () => {
    const i = make();
    i.setLocale(PSEUDO_LOCALE);
    const out = i.t('hi', { name: 'Ana' });
    expect(out).toContain('Ana');
    expect(out).not.toBe('Hello Ana');
    expect(out.length).toBeGreaterThan('Hello Ana'.length);
    expect(i.t('count', { n: 2 })).toContain('2');
  });

  it('knows right-to-left languages', () => {
    expect(isRtlLocale('ar-EG')).toBe(true);
    expect(isRtlLocale('he')).toBe(true);
    expect(isRtlLocale('en')).toBe(false);
  });
});

describe('message format', () => {
  it('rejects malformed messages', () => {
    expect(() => parseMessage('Hello {name')).toThrow(MessageSyntaxError);
    expect(() => parseMessage('Hello }')).toThrow(MessageSyntaxError);
    expect(() => parseMessage('{n, select, a {x}}')).toThrow(MessageSyntaxError);
  });
  it('pseudolocalize keeps empty strings empty', () => {
    expect(pseudolocalize('')).toBe('');
  });
});
