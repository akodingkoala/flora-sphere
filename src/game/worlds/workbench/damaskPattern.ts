import { drawWrapped, type ClothPattern } from './clothPattern';

const BASE = '#efe4cc';
const INK = '#d5bd90';
const TILE = { width: 240, height: 360 };

/** The right half of a shape; `mirrored` draws it again flipped, so every motif is symmetric. */
function mirrored(ctx: CanvasRenderingContext2D, half: () => void): void {
  half();
  ctx.save();
  ctx.scale(-1, 1);
  half();
  ctx.restore();
}

/** A pointed leaf from (x, y), `length` long, pointing along `angle` (0 = up). */
function leaf(ctx: CanvasRenderingContext2D, x: number, y: number, length: number, width: number, angle: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(width, -length * 0.45, 0, -length);
  ctx.quadraticCurveTo(-width, -length * 0.45, 0, 0);
  ctx.fill();
  ctx.restore();
}

/** One damask medallion, centred on the origin, about 110 by 170 pixels: crown, pod, scrolls, leaves. */
function medallion(ctx: CanvasRenderingContext2D): void {
  // The pod in the middle, with a cut-out and a seed inside.
  ctx.beginPath();
  ctx.moveTo(0, -38);
  ctx.bezierCurveTo(26, -22, 26, 18, 0, 32);
  ctx.bezierCurveTo(-26, 18, -26, -22, 0, -38);
  ctx.fill();
  ctx.fillStyle = BASE;
  ctx.beginPath();
  ctx.moveTo(0, -22);
  ctx.bezierCurveTo(14, -12, 14, 12, 0, 20);
  ctx.bezierCurveTo(-14, 12, -14, -12, 0, -22);
  ctx.fill();
  ctx.fillStyle = INK;
  leaf(ctx, 0, 12, 22, 6, 0);

  // The crown: a tall middle leaf and two that lean out, with a bud on top.
  leaf(ctx, 0, -40, 34, 8, 0);
  ctx.beginPath();
  ctx.arc(0, -80, 4, 0, Math.PI * 2);
  ctx.fill();
  mirrored(ctx, () => {
    leaf(ctx, 4, -42, 28, 7, 0.55);
    leaf(ctx, 8, -38, 20, 5, 1.1);
  });

  // Scrolls that sweep out and curl back, and leaves curling up beneath them.
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  mirrored(ctx, () => {
    ctx.beginPath();
    ctx.moveTo(4, 30);
    ctx.bezierCurveTo(30, 42, 58, 28, 54, 2);
    ctx.bezierCurveTo(51, -12, 36, -12, 36, -2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(38, -3, 4, 0, Math.PI * 2);
    ctx.fill();
    leaf(ctx, 8, 36, 40, 9, 2.3);
    leaf(ctx, 30, 58, 22, 6, 0.9);
    leaf(ctx, 46, 12, 18, 5, 1.6);
  });

  // Upper scrolls from the base of the crown, and fronds fanning out from the sides of the pod.
  mirrored(ctx, () => {
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(6, -40);
    ctx.bezierCurveTo(22, -62, 50, -58, 48, -36);
    ctx.bezierCurveTo(47, -26, 36, -26, 36, -33);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(37, -32, 3, 0, Math.PI * 2);
    ctx.fill();
    leaf(ctx, 48, -40, 22, 6, 0.4);
    leaf(ctx, 22, -8, 26, 6, 1.35);
    leaf(ctx, 58, 30, 26, 7, 2.0);
    leaf(ctx, 14, 64, 26, 6, 2.7);
  });

  // The foot: a drop hanging below.
  leaf(ctx, 0, 34, 30, 7, Math.PI);
  ctx.beginPath();
  ctx.arc(0, 68, 4, 0, Math.PI * 2);
  ctx.fill();
}

/**
 * A dotted outline around each medallion. Its four sides run midway between neighbouring medallions,
 * so together the outlines form a stitched trellis over the whole cloth.
 */
function dotOutline(ctx: CanvasRenderingContext2D): void {
  const halfW = TILE.width / 2;
  const halfH = TILE.height / 2;
  const corners = [[0, -halfH], [halfW, 0], [0, halfH], [-halfW, 0]] as const;
  const dots = 16;
  corners.forEach(([ax, ay], side) => {
    const [bx, by] = corners[(side + 1) % 4]!;
    for (let d = 0; d < dots; d++) {
      // Bowed slightly outwards, so the trellis has the soft curves of an ogee rather than straight lines.
      const t = d / dots;
      const bow = Math.sin(t * Math.PI) * 10;
      const x = ax + (bx - ax) * t + Math.sign(ax + bx) * bow;
      const y = ay + (by - ay) * t + Math.sign(ay + by) * bow * 0.6;
      ctx.beginPath();
      ctx.arc(x, y, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

/** Cream damask: pale gold medallions on cream, tone on tone. Original artwork, drawn from code. */
export const CREAM_DAMASK: ClothPattern = {
  base: BASE,
  hem: '#cdb489',
  tilePx: TILE,
  tileM: { width: 0.3, height: 0.45 },
  paint(ctx) {
    ctx.fillStyle = BASE;
    ctx.fillRect(0, 0, TILE.width, TILE.height);
    ctx.fillStyle = INK;
    ctx.strokeStyle = INK;
    // Two medallions per tile, the second half a step across and down, as damask is usually laid out.
    for (const [x, y] of [[TILE.width / 4, TILE.height / 4], [(TILE.width * 3) / 4, (TILE.height * 3) / 4]] as const) {
      drawWrapped(ctx, TILE, x, y, () => {
        ctx.globalAlpha = 0.75;
        dotOutline(ctx); // each side is drawn twice, by the medallions on either side, in the same place
        ctx.globalAlpha = 1;
        ctx.scale(1.3, 1.3);
        medallion(ctx);
      });
    }
  },
};
