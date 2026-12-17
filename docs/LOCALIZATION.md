# Localization (i18n)

Built in from the start: no player-facing text is hard-coded in gameplay, UI or data.

## How it works

- Messages live in `src/i18n/locales/<locale>.json` as flat `key: message` pairs. English (`en`) is the fallback.
- Code asks for text with `i18n.t('key', params)`. Data files hold keys (`nameKey`), never display strings.
- `src/i18n/messageFormat.ts` is a small ICU-style formatter: `{name}` and `{count, plural, =0 {...} one {# stem} other {# stems}}`.
  Not supported by design: `select`, date/number skeletons, apostrophe escaping. Add them (or adopt a full ICU library) when a language needs them.
- Numbers are formatted with `Intl.NumberFormat` for the active locale. Dates, times, currency and units: use `Intl` at the call site.
- Internal IDs (flower IDs, guidance codes, save data, analytics) are language-independent and never translated.

## Missing keys

Missing in the active locale: use the English text. Missing everywhere: show a neutral dash and log once in development. Players never see raw keys.

## Language selection and direction

`I18n.resolveLocale` accepts `fr-CA` and falls back to `fr`, then `en`. The choice is saved in settings (`null` follows the browser).
`applyDocumentLocale` sets `<html lang>` and `dir` (right-to-left for `ar`, `he`, `fa`, `ur`).

## Pseudolocalization

Settings offers "Test language (accents)" in development builds only (`en-XA`): accents letters, pads about 35 percent and wraps in brackets,
which exposes hard-coded text, clipped layouts and missing fallbacks. A saved test language is ignored in production builds.

## Adding a language

1. Copy `en.json` to `<locale>.json`, translate values, keep `{placeholders}` and plural categories valid for that language.
2. Register it in `src/app/bootstrap.ts` (`resources`) and add `language.<locale>` to `en.json`.
3. Run `npm run check`. `i18n:check` fails on missing keys used by code and on placeholder mismatches, and warns on keys missing from a locale.
4. Check fonts and glyph coverage, right-to-left layout and text expansion visually (pseudolocale first).

## Supported locales

Launch: English only. Later locales and translator ownership are not decided yet.

## Not yet done

Locale screenshots in CI, font/glyph checks, CJK line-breaking checks, IME, localized audio/assets, a real right-to-left locale test.
