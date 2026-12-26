/**
 * The blue daisy tablecloth pattern, painted on a 2D canvas. No Three.js here, so the menu can
 * paint a swatch of it too.
 */
export const CLOTH = '#f8f7f3';
export const INK = '#4f75a3';
/** Diamonds across and down one tile; the tile repeats with no visible seam. */
const COLS = 4;
const ROWS = 4;
const CELL_W = 128;
const CELL_H = 160;
/** One tile in pixels, and in metres on the table. */
export const TILE_PX = { width: COLS * CELL_W, height: ROWS * CELL_H };
export const TILE_M = { width: COLS * 0.12, height: ROWS * 0.12 * (CELL_H / CELL_W) };

/** A small repeatable random number per diamond, so every copy of a tile edge matches. */
function wobble(i: number, j: number, salt: number): number {
  const col = ((i % COLS) + COLS) % COLS;
  const row = ((j % ROWS) + ROWS) % ROWS;
  const x = Math.sin(col * 12.9898 + row * 78.233 + salt * 37.719) * 43758.5453;
  return x - Math.floor(x) - 0.5;
}

/** A hand-painted looking daisy: long and short petals in turn, and a dot in the middle. */
function drawFlower(ctx: CanvasRenderingContext2D, x: number, y: number, i: number, j: number): void {
  const petals = 8;
  const turn = wobble(i, j, 1) * 0.25;
  for (let p = 0; p < petals; p++) {
    const long = p % 2 === 0;
    const length = (long ? 40 : 30) * (1 + wobble(i, j, p + 2) * 0.12);
    const width = long ? 7.5 : 6;
    const angle = turn + (p / petals) * Math.PI * 2;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.globalAlpha = 0.8 + wobble(i, j, p + 20) * 0.3;
    // A teardrop: narrow near the middle, round at the tip.
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.quadraticCurveTo(width, -length * 0.55, 0, -length);
    ctx.quadraticCurveTo(-width, -length * 0.55, 0, -6);
    ctx.fill();
    ctx.restore();
  }
  ctx.globalAlpha = 1;
  ctx.beginPath();
  ctx.arc(x, y, 5, 0, Math.PI * 2);
  ctx.fill();
}

/** The trellis: each side of a diamond is a row of short brush dashes. */
function drawEdge(ctx: CanvasRenderingContext2D, ax: number, ay: number, bx: number, by: number, i: number, j: number, salt: number): void {
  const dashes = 9;
  const dx = (bx - ax) / dashes;
  const dy = (by - ay) / dashes;
  for (let d = 0; d < dashes; d++) {
    const jitter = wobble(i, j, salt + d) * 0.3;
    const sx = ax + dx * (d + 0.25 + jitter * 0.2);
    const sy = ay + dy * (d + 0.25 + jitter * 0.2);
    ctx.globalAlpha = 0.75 + jitter;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + dx * 0.45, sy + dy * 0.45);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

/** Paints one tile of the blue daisy cloth. Original artwork, drawn from code: no image files. */
export function paintTablecloth(ctx: CanvasRenderingContext2D): void {
  ctx.fillStyle = CLOTH;
  ctx.fillRect(0, 0, COLS * CELL_W, ROWS * CELL_H);
  ctx.fillStyle = INK;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  // Diamonds sit on two offset grids. Drawing a ring of extra ones lets the pattern run off each side
  // and come back on the other, so the tile repeats without a seam.
  for (let j = -1; j <= ROWS; j++) {
    for (let i = -1; i <= COLS; i++) {
      const x = i * CELL_W;
      const y = j * CELL_H;
      const halfW = CELL_W / 2;
      const halfH = CELL_H / 2;
      // Every side borders one diamond of each grid, so drawing the four sides of one grid draws them all.
      drawEdge(ctx, x, y - halfH, x + halfW, y, i, j, 30);
      drawEdge(ctx, x + halfW, y, x, y + halfH, i, j, 40);
      drawEdge(ctx, x, y + halfH, x - halfW, y, i, j, 50);
      drawEdge(ctx, x - halfW, y, x, y - halfH, i, j, 60);
      drawFlower(ctx, x, y, i, j);
      drawFlower(ctx, x + halfW, y + halfH, i + 101, j + 57);
    }
  }
}
