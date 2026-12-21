import { describe, expect, it } from 'vitest';
import { MAX_ZOOM, MIN_ZOOM, ZoomControl } from '../../src/engine/camera/zoomControl';

const W = 800;
const H = 600;
const settle = (z: ZoomControl) => {
  for (let i = 0; i < 200; i++) z.update(1 / 60, W, H);
};
/** Which spot of the normal picture is seen at this spot of the screen. */
const seenAt = (z: ZoomControl, x: number, y: number) => [z.panX + x / z.zoom, z.panY + y / z.zoom];

describe('ZoomControl', () => {
  it('keeps the spot under the pointer in place while zooming', () => {
    const z = new ZoomControl();
    z.by(2, 150, -90);
    for (let i = 0; i < 30; i++) {
      z.update(1 / 60, W, H);
      const [x, y] = seenAt(z, 150, -90) as [number, number];
      expect(x).toBeCloseTo(150, 6);
      expect(y).toBeCloseTo(-90, 6);
    }
    settle(z);
    expect(z.zoom).toBe(2);
  });

  it('stays within its limits and never shows more than the normal view when close', () => {
    const z = new ZoomControl();
    z.by(1000, 400, 300);
    settle(z);
    expect(z.zoom).toBe(MAX_ZOOM);
    z.by(0.5, -400, -300);
    settle(z);
    expect(Math.abs(z.panX)).toBeLessThanOrEqual(W * (1 - 1 / z.zoom) * 0.5 + 1e-9);
    z.by(0.0001);
    settle(z);
    expect(z.zoom).toBe(MIN_ZOOM);
    expect([z.panX, z.panY].map(Math.abs)).toEqual([0, 0]);
  });

  it('goes back to the normal view', () => {
    const z = new ZoomControl();
    z.by(3, 300, 100);
    settle(z);
    z.reset();
    settle(z);
    expect([z.zoom, z.panX, z.panY].map(Math.abs)).toEqual([1, 0, 0]);
    expect(z.update(1 / 60, W, H)).toBe(false);
  });
});
