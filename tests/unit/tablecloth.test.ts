import { describe, expect, it, vi } from 'vitest';
import { TABLECLOTHS, toTableclothId } from '../../src/game/items/tablecloths';
import { createTablecloth } from '../../src/game/worlds/workbench/tablecloth';
import { paintTablecloth } from '../../src/game/worlds/workbench/tableclothPattern';

/** Records where things are painted, without a real canvas. */
function recordingContext() {
  const points: [number, number][] = [];
  const noop = () => undefined;
  const ctx = {
    fillRect: vi.fn(),
    save: noop,
    restore: noop,
    rotate: noop,
    beginPath: noop,
    fill: noop,
    stroke: noop,
    quadraticCurveTo: noop,
    translate: (x: number, y: number) => points.push([x, y]),
    arc: (x: number, y: number) => points.push([x, y]),
    moveTo: noop,
    lineTo: noop,
  } as unknown as CanvasRenderingContext2D;
  return { ctx, points };
}

describe('tablecloth', () => {
  it('paints one tile with a flower at every diamond, past the edges so the tile repeats without a seam', () => {
    const { ctx, points } = recordingContext();
    paintTablecloth(ctx);
    expect(ctx.fillRect).toHaveBeenCalledWith(0, 0, 512, 640);
    const centers = points.map(([x, y]) => `${x},${y}`);
    // A flower on the left edge has its twin on the right edge, and the top one on the bottom.
    expect(centers).toContain('0,0');
    expect(centers).toContain('512,0');
    expect(centers).toContain('0,640');
    expect(centers).toContain('64,80');
  });

  it('falls back to plain cloth where there is no canvas to paint on', () => {
    const cloth = createTablecloth();
    expect(cloth.children).toHaveLength(2); // the cloth and its hem
  });

  it('starts everyone on the bare bench, and reads old or unknown saves as that', () => {
    expect(TABLECLOTHS[0]!.id).toBe('none');
    expect(toTableclothId('blue-daisy')).toBe('blue-daisy');
    expect(toTableclothId(undefined)).toBe('none');
    expect(toTableclothId('lace-from-the-future')).toBe('none');
  });
});
