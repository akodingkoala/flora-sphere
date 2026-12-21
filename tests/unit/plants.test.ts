import { describe, expect, it } from 'vitest';
import { colorCount, FLOWERS, STEM_SIZES, stemHeightCm } from '../../src/game/items/flowerCatalog';
import { buildPlantGeometry, PLANT_VARIANTS, plantLengthM, plantVariant } from '../../src/game/worlds/workbench/plants/plantLibrary';

const LENGTH = 0.25;

/** The color spread of a model: how much of it falls in each of a few coarse color boxes. */
function colorPrint(id: string, variant: number): Map<string, number> {
  const colors = buildPlantGeometry(id, LENGTH, variant).getAttribute('color')!;
  const print = new Map<string, number>();
  for (let i = 0; i < colors.count; i++) {
    const key = [colors.getX(i), colors.getY(i), colors.getZ(i)].map((c) => Math.round(Math.sqrt(Math.max(c, 0)) * 8)).join();
    print.set(key, (print.get(key) ?? 0) + 1 / colors.count);
  }
  return print;
}
const difference = (a: Map<string, number>, b: Map<string, number>) => [...new Set([...a.keys(), ...b.keys()])].reduce((sum, k) => sum + Math.abs((a.get(k) ?? 0) - (b.get(k) ?? 0)), 0);

describe('plant models', () => {
  for (const [flower, size] of FLOWERS.flatMap((f) => STEM_SIZES.map((s) => [f, s] as const))) {
    const length = plantLengthM(stemHeightCm(flower, size));
    it(`${size} ${flower.id}: every variant is a valid mesh of plausible size`, () => {
      for (let variant = 0; variant < Math.max(PLANT_VARIANTS, colorCount(flower) * 2); variant++) {
        const g = buildPlantGeometry(flower.id, length, variant);
        for (const name of ['position', 'normal', 'color', 'vein']) {
          expect([...g.getAttribute(name)!.array].every(Number.isFinite), `${name} of variant ${variant}`).toBe(true);
        }
        const { min, max } = g.boundingBox!;
        expect(min.y).toBeGreaterThan(-0.02);
        expect(max.y).toBeGreaterThan(length * 0.8);
        expect(max.y).toBeLessThan(length * 1.5);
        // Budget per stem, so a 15-stem bouquet fits the low profile's 150k triangles.
        expect(g.index!.count / 3).toBeLessThanOrEqual(10_000);
      }
    });
  }

  for (const flower of FLOWERS.filter((f) => colorCount(f) > 1)) {
    it(`${flower.id}: every color is its own, and stays the same in other forms`, () => {
      const colors = Array.from({ length: colorCount(flower) }, (_, c) => c);
      const prints = colors.map((c) => colorPrint(flower.id, plantVariant(flower, c, 0)));
      const others = colors.map((c) => colorPrint(flower.id, plantVariant(flower, c, 1)));
      for (const a of colors) for (const b of colors) if (a !== b) expect(difference(prints[a]!, others[a]!)).toBeLessThan(difference(prints[a]!, prints[b]!));
    });
  }

  it('grows the same plant every time, but makes variants differ', () => {
    const points = (variant: number) => [...buildPlantGeometry('rose', LENGTH, variant).getAttribute('position')!.array];
    expect(points(0)).toEqual(points(0));
    expect(points(0)).not.toEqual(points(1));
  });

  it('explains what to do when a flower has no model', () => {
    expect(() => buildPlantGeometry('cactus', LENGTH, 0)).toThrow(/plantLibrary/);
  });
});
