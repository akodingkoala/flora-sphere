const MAP: Record<string, string> = {
  a: 'à', e: 'é', i: 'î', o: 'ô', u: 'ü', c: 'ç', n: 'ñ', y: 'ý',
  A: 'Å', E: 'É', I: 'Î', O: 'Ô', U: 'Û', C: 'Ç', N: 'Ñ', Y: 'Ý',
};

/**
 * Pseudolocalization for testing: accents every letter, pads about 35% to mimic text expansion,
 * and wraps in brackets so clipped or hard-coded text is easy to spot.
 */
export function pseudolocalize(text: string): string {
  if (text.trim() === '') return text;
  const accented = [...text].map((ch) => MAP[ch] ?? ch).join('');
  const padding = '~'.repeat(Math.ceil([...text].length * 0.35));
  return `[${accented}${padding}]`;
}
