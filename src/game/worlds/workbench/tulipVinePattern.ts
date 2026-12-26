import { drawWrapped, type ClothPattern } from './clothPattern';

const BASE = '#f4ecdc';
const VINE = '#a48d6b';
const PETAL = '#df8a98';
const PETAL_DEEP = '#bf5d71';
const PETAL_LIGHT = '#f2b9c2';
const TILE = { width: 300, height: 400 };
/** How far each vine swings to either side as it runs down the cloth. */
const SWING = 34;

/** The x position of a vine at height y. One full swing per tile, so the vine joins itself top to bottom. */
const vineX = (y: number) => SWING * Math.sin((y / TILE.height) * Math.PI * 2);

/** A tendril that leaves the vine and curls into a spiral. `side` is 1 for right, -1 for left. */
function tendril(ctx: CanvasRenderingContext2D, side: number): void {
  ctx.beginPath();
  const turns = 1.1;
  for (let t = 0; t <= 1.0001; t += 0.02) {
    const angle = t * turns * Math.PI * 2;
    const radius = 18 * (1 - t * 0.7);
    // Leaves the vine heading up and out, then winds in towards its centre.
    const x = side * (18 - Math.cos(angle) * radius);
    const y = -Math.sin(angle) * radius - 6;
    if (t === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
}

/** A slim leaf on the vine. */
function vineLeaf(ctx: CanvasRenderingContext2D, angle: number): void {
  ctx.save();
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(9, -14, 0, -32);
  ctx.quadraticCurveTo(-9, -14, 0, 0);
  ctx.fill();
  ctx.restore();
}

/** A tulip on a short stalk, opening at the end of the stalk; the stalk leans along `angle` (0 = up). */
function tulip(ctx: CanvasRenderingContext2D, angle: number): void {
  ctx.save();
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(6, -14, 0, -26);
  ctx.stroke();
  ctx.translate(0, -26);
  const petal = (tilt: number, colour: string, length: number, width: number) => {
    ctx.save();
    ctx.rotate(tilt);
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(width, -length * 0.3, width * 0.8, -length * 0.8, 0, -length);
    ctx.bezierCurveTo(-width * 0.6, -length * 0.75, -width * 0.7, -length * 0.3, 0, 0);
    ctx.fill();
    ctx.restore();
  };
  // Back petals first, then the front ones over them, with a light streak down the middle.
  petal(-0.45, PETAL_DEEP, 30, 12);
  petal(0.45, PETAL_DEEP, 30, 12);
  petal(-0.22, PETAL, 34, 14);
  petal(0.22, PETAL, 34, 14);
  petal(0, PETAL_LIGHT, 26, 6);
  ctx.fillStyle = VINE;
  ctx.beginPath();
  ctx.ellipse(0, -2, 6, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** One vine running down the tile, with tendrils, leaves and tulips on alternate sides. */
function vine(ctx: CanvasRenderingContext2D): void {
  ctx.strokeStyle = VINE;
  ctx.fillStyle = VINE;
  ctx.lineCap = 'round';
  ctx.lineWidth = 4;
  ctx.beginPath();
  for (let y = 0; y <= TILE.height; y += 4) {
    if (y === 0) ctx.moveTo(vineX(y), y);
    else ctx.lineTo(vineX(y), y);
  }
  ctx.stroke();
  // At the outer point of each swing: a tulip rising outwards, a curl and a leaf just below it,
  // and a second tulip nodding on the inside of the curve further down.
  for (const [y, side] of [[TILE.height * 0.25, 1], [TILE.height * 0.75, -1]] as const) {
    ctx.save();
    ctx.translate(vineX(y), y);
    ctx.lineWidth = 3;
    ctx.save();
    ctx.translate(0, 30);
    tendril(ctx, side);
    vineLeaf(ctx, -side * 2.2);
    ctx.restore();
    ctx.save();
    ctx.translate(0, -6);
    ctx.scale(1.45, 1.45);
    ctx.lineWidth = 2.2;
    tulip(ctx, side * 0.75);
    ctx.restore();
    ctx.translate(-side * 6, 92);
    ctx.scale(1.3, 1.3);
    ctx.lineWidth = 2.2;
    tulip(ctx, -side * 1.9);
    ctx.restore();
  }
}

/** Faint woven lines, so the cloth does not look like flat paper. */
function weave(ctx: CanvasRenderingContext2D): void {
  ctx.strokeStyle = '#e9dfca';
  ctx.lineWidth = 1;
  for (let x = 2; x < TILE.width; x += 5) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, TILE.height);
    ctx.stroke();
  }
}

/** Pink tulip vine: pink tulips on curling tan vines over cream. Original artwork, drawn from code. */
export const PINK_TULIP_VINE: ClothPattern = {
  base: BASE,
  hem: '#c97a89',
  tilePx: TILE,
  tileM: { width: 0.4, height: 0.533 },
  paint(ctx) {
    ctx.fillStyle = BASE;
    ctx.fillRect(0, 0, TILE.width, TILE.height);
    weave(ctx);
    // Two vines per tile, the second half a tile across and half a swing later.
    drawWrapped(ctx, TILE, TILE.width * 0.25, 0, () => vine(ctx));
    drawWrapped(ctx, TILE, TILE.width * 0.75, TILE.height / 2, () => vine(ctx));
  },
};
