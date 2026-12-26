/**
 * What every tablecloth pattern provides. Patterns are painted on a 2D canvas, with no Three.js,
 * so the menu can paint a swatch from the same code as the cloth on the table.
 */
export interface ClothPattern {
  /** The cloth colour, also used where there is no canvas to paint on (tests). */
  base: string;
  /** The narrow band around the edge of the cloth. */
  hem: string;
  /** One tile in pixels, and how large it is on the table in metres. The tile repeats with no seam. */
  tilePx: { width: number; height: number };
  tileM: { width: number; height: number };
  paint(ctx: CanvasRenderingContext2D): void;
}

/**
 * Draws a motif at a point and at its copies one tile away on every side, so a motif that runs off
 * one edge of the tile comes back on the other and the pattern repeats without a seam.
 */
export function drawWrapped(ctx: CanvasRenderingContext2D, tile: { width: number; height: number }, x: number, y: number, draw: () => void): void {
  for (const dy of [-tile.height, 0, tile.height]) {
    for (const dx of [-tile.width, 0, tile.width]) {
      ctx.save();
      ctx.translate(x + dx, y + dy);
      draw();
      ctx.restore();
    }
  }
}
