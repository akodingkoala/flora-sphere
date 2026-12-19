import { describe, expect, it } from 'vitest';
import en from '../../src/i18n/locales/en.json';
import { I18n, PSEUDO_LOCALE } from '../../src/i18n/i18nService';
import { parseMessage } from '../../src/i18n/messageFormat';
import { FLOWER_GROUPS, FLOWERS, VASES } from '../../src/game/items/flowerCatalog';
import { GUIDANCE_CODES, ROLES } from '../../src/game/rules/bouquetRules';
import { QUALITY_CHOICES } from '../../src/shared/saveSchema';

const messages = en as Record<string, string>;
const keys = Object.keys(messages);

describe('English messages', () => {
  it('every message parses', () => {
    for (const key of keys) expect(() => parseMessage(messages[key] as string), key).not.toThrow();
  });

  it('has text for everything the game can show', () => {
    const needed = [
      ...GUIDANCE_CODES.map((c) => `guidance.${c}`),
      ...ROLES.map((r) => `role.${r}`),
      ...FLOWER_GROUPS.map((g) => `group.${g}`),
      ...FLOWERS.map((f) => f.nameKey),
      ...VASES.map((v) => v.nameKey),
      ...QUALITY_CHOICES.map((q) => `settings.quality.${q}`),
      ...['graphics', 'deviceLost', 'generic'].flatMap((k) => [`error.${k}.title`, `error.${k}.body`]),
      'language.en',
      'language.en-XA',
    ];
    expect(needed.filter((k) => !(k in messages))).toEqual([]);
  });

  it('player-facing text never leaks developer wording', () => {
    const banned = /(exception|stack ?trace|undefined|null\b|\bNaN\b|TODO|lorem|0x[0-9a-f]+|\bHTTP\b|\b[45]\d\d\b)/i;
    const offenders = keys.filter((k) => banned.test(messages[k] as string));
    expect(offenders).toEqual([]);
  });

  it('error messages tell the player their saved bouquets are safe and what to do next', () => {
    for (const kind of ['graphics', 'deviceLost', 'generic']) {
      expect(messages[`error.${kind}.body`]).toMatch(/saved bouquets are safe/i);
      expect(messages[`error.${kind}.body`]).toMatch(/try|reload|update/i);
    }
  });
});

describe('pseudolocalization', () => {
  it('renders every message without throwing, and always expands the English text', () => {
    const english = new I18n({ fallbackLocale: 'en', resources: { en } });
    const pseudo = new I18n({ fallbackLocale: 'en', resources: { en } });
    pseudo.setLocale(PSEUDO_LOCALE);
    const params = { count: 3, n: 3, name: 'Ana' };
    for (const key of keys) {
      const plain = english.t(key, params);
      const out = pseudo.t(key, params);
      expect(out, key).not.toBe('\u2014');
      expect(out.length, key).toBeGreaterThan(plain.length);
    }
    expect(pseudo.t('hud.stemCount', { count: 3 })).toContain('3');
  });
});
