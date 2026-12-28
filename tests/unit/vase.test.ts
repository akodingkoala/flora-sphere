import { describe, expect, it } from 'vitest';
import { createVase, VASE_HEIGHT_M, VASE_RIM_INNER_M } from '../../src/game/worlds/workbench/vase';
import { stemPose } from '../../src/game/worlds/workbench/stemLayout';

describe('vase', () => {
  const vase = createVase();
  vase.geometry.computeBoundingBox();
  const box = vase.geometry.boundingBox!;

  it('stands on the table and is as tall as the bouquet expects', () => {
    expect(box.min.y).toBeCloseTo(0, 5);
    expect(box.max.y).toBeCloseTo(VASE_HEIGHT_M, 4);
  });

  it('is wide open enough at the top for every stem', () => {
    for (let i = 0; i < 40; i++) {
      const p = stemPose(i);
      const atRim = Math.hypot(p.x, p.z) + Math.tan(Math.hypot(p.tiltX, p.tiltZ)) * (0.06 - p.lift);
      expect(atRim).toBeLessThan(VASE_RIM_INNER_M);
    }
  });

  it('paints every point of the glaze', () => {
    const color = vase.geometry.getAttribute('color');
    expect(color.count).toBe(vase.geometry.getAttribute('position').count);
    for (let i = 0; i < color.array.length; i++) expect(Number.isFinite(color.array[i])).toBe(true);
  });
});
