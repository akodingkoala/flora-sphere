import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Enforces the layering in docs/ARCHITECTURE.md. If this fails, move the code or
 * (rarely) update the rule AND the document together.
 */
const SRC = resolve(process.cwd(), 'src');

const ALLOWED: Record<string, readonly string[]> = {
  shared: [],
  i18n: ['shared'],
  persistence: ['shared'],
  engine: ['shared'],
  assets: ['shared'],
  networking: ['shared'],
  game: ['shared', 'engine'],
  ui: ['shared', 'i18n', 'game', 'engine'],
  app: ['shared', 'i18n', 'persistence', 'engine', 'assets', 'networking', 'game', 'ui'],
};

/** Only these files may import Three.js: rendering and scene-building code. */
const THREE_ALLOWED = ['engine/renderer/', 'engine/camera/cameraRig.ts', 'engine/scene/', 'game/worlds/'];

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

const files = walk(SRC).filter((f) => f.endsWith('.ts'));
const importsOf = (file: string) => [...readFileSync(file, 'utf8').matchAll(/(?:from|import)\s+['"]([^'"]+)['"]/g)].map((m) => m[1] as string);
const rel = (file: string) => relative(SRC, file).split(sep).join('/');

describe('architecture rules', () => {
  it('finds the source files', () => {
    expect(files.length).toBeGreaterThan(20);
  });

  it('every layer only imports layers it is allowed to', () => {
    const violations: string[] = [];
    for (const file of files) {
      const path = rel(file);
      const layer = path.split('/')[0] as string;
      if (!path.includes('/')) continue; // src/main.ts is the entry point
      const allowed = ALLOWED[layer];
      if (!allowed) {
        violations.push(`${path}: unknown layer "${layer}"`);
        continue;
      }
      for (const spec of importsOf(file).filter((s) => s.startsWith('.'))) {
        const target = rel(resolve(dirname(file), spec));
        const targetLayer = target.split('/')[0] as string;
        if (targetLayer !== layer && !allowed.includes(targetLayer)) violations.push(`${path} imports ${spec} (${layer} -> ${targetLayer})`);
      }
    }
    expect(violations).toEqual([]);
  });

  it('only rendering code imports Three.js, and always through three/webgpu', () => {
    const violations: string[] = [];
    for (const file of files) {
      const path = rel(file);
      for (const spec of importsOf(file)) {
        if (spec === 'three') violations.push(`${path}: import from "three/webgpu" instead of "three" (one shared instance)`);
        if (/^three(\/|$)/.test(spec) && !THREE_ALLOWED.some((a) => path.startsWith(a))) violations.push(`${path}: Three.js is not allowed here`);
      }
    }
    expect(violations).toEqual([]);
  });

  it('keeps files small enough to review (no monoliths)', () => {
    const big = files.map((f) => ({ path: rel(f), lines: readFileSync(f, 'utf8').split('\n').length })).filter((f) => f.lines > 300);
    expect(big).toEqual([]);
  });
});
