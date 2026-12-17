import { parseMessage, renderMessage, type MessageParams } from './messageFormat';
import { pseudolocalize } from './pseudo';

export type Messages = Readonly<Record<string, string>>;

export const PSEUDO_LOCALE = 'en-XA';
const RTL_LANGUAGES = new Set(['ar', 'he', 'fa', 'ur']);

export function isRtlLocale(locale: string): boolean {
  const language = locale.split('-')[0] ?? '';
  return RTL_LANGUAGES.has(language.toLowerCase());
}

export interface I18nOptions {
  fallbackLocale: string;
  resources: Readonly<Record<string, Messages>>;
  /** Called once per missing key, for development diagnostics. Never shown to players. */
  onMissing?: (key: string, locale: string) => void;
}

export class I18n {
  private current: string;
  private readonly listeners = new Set<(locale: string) => void>();
  private readonly cache = new Map<string, ReturnType<typeof parseMessage>>();
  private readonly reported = new Set<string>();

  constructor(private readonly options: I18nOptions) {
    this.current = options.fallbackLocale;
  }

  get locale(): string {
    return this.current;
  }

  get availableLocales(): string[] {
    return Object.keys(this.options.resources);
  }

  get direction(): 'ltr' | 'rtl' {
    return isRtlLocale(this.current) ? 'rtl' : 'ltr';
  }

  /** Picks the best available locale for a preference such as "fr-CA" or "fr". Falls back safely. */
  resolveLocale(preferred: string | null | undefined): string {
    const { resources, fallbackLocale } = this.options;
    if (!preferred) return fallbackLocale;
    if (preferred === PSEUDO_LOCALE) return PSEUDO_LOCALE;
    if (resources[preferred]) return preferred;
    const language = preferred.split('-')[0] ?? '';
    return resources[language] ? language : fallbackLocale;
  }

  setLocale(locale: string): void {
    const next = this.resolveLocale(locale);
    if (next === this.current) return;
    this.current = next;
    for (const l of this.listeners) l(next);
  }

  onChange(listener: (locale: string) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  has(key: string): boolean {
    return this.lookup(key) !== undefined;
  }

  /** Translates a key. If it is missing everywhere, returns a neutral dash instead of a raw key. */
  t(key: string, params: MessageParams = {}): string {
    const found = this.lookup(key);
    if (found === undefined) {
      this.reportMissing(key);
      return '—';
    }
    const [source, locale] = found;
    const cacheKey = `${locale}\u0000${key}`;
    let nodes = this.cache.get(cacheKey);
    if (!nodes) {
      nodes = parseMessage(source);
      this.cache.set(cacheKey, nodes);
    }
    const pseudo = this.current === PSEUDO_LOCALE;
    return renderMessage(nodes, {
      locale: pseudo ? this.options.fallbackLocale : locale,
      params,
      ...(pseudo ? { transformText: pseudolocalize } : {}),
      onMissingParam: (name) => this.reportMissing(`${key}#${name}`),
    });
  }

  private lookup(key: string): [string, string] | undefined {
    const { resources, fallbackLocale } = this.options;
    const locale = this.current === PSEUDO_LOCALE ? fallbackLocale : this.current;
    const own = resources[locale]?.[key];
    if (own !== undefined) return [own, locale];
    const fallback = resources[fallbackLocale]?.[key];
    return fallback !== undefined ? [fallback, fallbackLocale] : undefined;
  }

  private reportMissing(key: string): void {
    if (this.reported.has(key)) return;
    this.reported.add(key);
    this.options.onMissing?.(key, this.current);
  }
}

export function applyDocumentLocale(doc: Document, i18n: I18n): void {
  doc.documentElement.lang = i18n.locale === PSEUDO_LOCALE ? 'en' : i18n.locale;
  doc.documentElement.dir = i18n.direction;
}
