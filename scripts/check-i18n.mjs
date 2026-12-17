// Checks that every translation key used in code exists, that locales agree, and reports unused keys.
// Usage: npm run i18n:check
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, extname, basename } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const srcDir = join(root, 'src');
const localeDir = join(srcDir, 'i18n', 'locales');

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

const locales = {};
for (const file of readdirSync(localeDir).filter((f) => f.endsWith('.json'))) {
  locales[basename(file, '.json')] = JSON.parse(readFileSync(join(localeDir, file), 'utf8'));
}
const base = locales.en;
if (!base) {
  console.error('Missing fallback locale en.json');
  process.exit(1);
}

const used = new Set();
const templateRoots = new Set(); // keys built like `guidance.${code}` are checked by prefix
for (const file of walk(srcDir).filter((f) => ['.ts', '.tsx'].includes(extname(f)))) {
  const text = readFileSync(file, 'utf8');
  for (const m of text.matchAll(/\bt\(\s*['"`]([\w.\-]+)['"`]/g)) used.add(m[1]);
  for (const m of text.matchAll(/\b(?:nameKey|labelKey|titleKey|bodyKey)\s*:\s*['"`]([\w.\-]+)['"`]/g)) used.add(m[1]);
  for (const m of text.matchAll(/\bt\(\s*`([\w.\-]+)\.\$\{/g)) templateRoots.add(m[1] + '.');
}
// Keys built from data (error kinds, roles, languages, quality choices, guidance codes).
const dynamicPrefixes = [...templateRoots, 'guidance.', 'role.', 'language.', 'settings.quality.', 'error.'];

let failed = false;
for (const key of used) {
  if (!(key in base)) {
    console.error(`MISSING in en.json: ${key}`);
    failed = true;
  }
}
const placeholders = (s) => [...s.matchAll(/\{\s*(\w+)/g)].map((m) => m[1]).sort().join(',');
for (const [name, messages] of Object.entries(locales)) {
  if (name === 'en') continue;
  for (const key of Object.keys(base)) {
    if (!(key in messages)) console.warn(`[${name}] missing key (falls back to en): ${key}`);
    else if (placeholders(messages[key]) !== placeholders(base[key])) {
      console.error(`[${name}] placeholder mismatch: ${key}`);
      failed = true;
    }
  }
  for (const key of Object.keys(messages)) if (!(key in base)) console.warn(`[${name}] extra key not in en: ${key}`);
}
const unused = Object.keys(base).filter((k) => !used.has(k) && !dynamicPrefixes.some((p) => k.startsWith(p)));
for (const k of unused) console.warn(`unused key: ${k}`);

if (failed) process.exit(1);
console.log(`i18n OK: ${Object.keys(base).length} keys, ${Object.keys(locales).length} locale(s), ${used.size} static usages.`);
