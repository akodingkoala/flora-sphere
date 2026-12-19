import { describe, expect, it } from 'vitest';
import { FLOWERS, STEM_SIZES, stemHeightCm } from '../../src/game/items/flowerCatalog';
import { buildPlantGeometry, PLANT_VARIANTS, plantLengthM } from '../../src/game/worlds/workbench/plants/plantLibrary';

const LENGTH = 0.25;

describe('plant models', () => {
  for (const [flower, size] of FLOWERS.flatMap((f) => STEM_SIZES.map((s) => [f, s] as const))) {
    const length = plantLengthM(stemHeightCm(flower, size));
    it(`${size} ${flower.id}: every variant is a valid mesh of plausible size`, () => {
      for (let variant = 0; variant < PLANT_VARIANTS; variant++) {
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

  it('grows the same plant every time, but makes variants differ', () => {
    const points = (variant: number) => [...buildPlantGeometry('rose', LENGTH, variant).getAttribute('position')!.array];
    expect(points(0)).toEqual(points(0));
    expect(points(0)).not.toEqual(points(1));
  });

  it('explains what to do when a flower has no model', () => {
    expect(() => buildPlantGeometry('cactus', LENGTH, 0)).toThrow(/plantLibrary/);
  });
});
