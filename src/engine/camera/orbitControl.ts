const TURN_PER_PIXEL = 0.014; // a full turn is a drag of about 450 px, so it also works beside an open panel
const TILT_PER_PIXEL = 1 / 180;
const KEY_TURN = Math.PI / 12;
const KEY_TILT = 0.2;
/** How quickly the glide after letting go dies out (per second). */
const DECAY = 5;
/** Fastest glide from arrow keys, in steps at once: quick taps add up, holding a key stays steady. */
const MAX_KEY_STEPS = 3;

/** Fastest glide after a flick, in radians per second, so a slow frame cannot fling the bouquet around. */
const MAX_FLICK = 9;

const clamp = (value: number, limit: number) => Math.min(limit, Math.max(-limit, value));
const clampTilt = (value: number) => clamp(value, 1);

/**
 * Turns drags and arrow keys into a viewing angle: `turn` goes all the way around without limit,
 * `tilt` runs from -1 (lowest view) through 0 (the normal view) to 1 (looking down from above).
 */
export class OrbitControl {
  turn = 0;
  tilt = 0;
  private turnSpeed = 0;
  private tiltSpeed = 0;
  private movedTurn = 0;
  private movedTilt = 0;
  private dragging = false;
  private reducedMotion = false;

  setReducedMotion(value: boolean): void {
    this.reducedMotion = value;
    if (value) this.stop();
  }

  start(): void {
    this.stop();
    this.dragging = true;
  }

  /** The bouquet follows the finger: drag right to turn it right, drag down to see it from above. */
  drag(dxPixels: number, dyPixels: number): void {
    const before = this.tilt;
    this.turn += dxPixels * TURN_PER_PIXEL;
    this.tilt = clampTilt(this.tilt + dyPixels * TILT_PER_PIXEL);
    this.movedTurn += dxPixels * TURN_PER_PIXEL;
    this.movedTilt += this.tilt - before;
  }

  end(): void {
    this.dragging = false;
    if (this.reducedMotion) this.stop();
  }

  /** One arrow-key press; x and y are -1, 0 or 1. Holding the key keeps it moving smoothly. */
  nudge(x: number, y: number): void {
    if (this.reducedMotion) {
      this.turn += x * KEY_TURN;
      this.tilt = clampTilt(this.tilt + y * KEY_TILT);
      return;
    }
    this.turnSpeed = clamp(this.turnSpeed + x * KEY_TURN * DECAY, MAX_KEY_STEPS * KEY_TURN * DECAY);
    this.tiltSpeed = clamp(this.tiltSpeed + y * KEY_TILT * DECAY, MAX_KEY_STEPS * KEY_TILT * DECAY);
  }

  reset(): void {
    this.stop();
    this.turn = 0;
    this.tilt = 0;
  }

  update(seconds: number): void {
    if (seconds <= 0) return;
    if (this.dragging) {
      // Remember the recent speed, so a flick keeps going but a pause before letting go does not.
      const k = 1 - Math.exp(-20 * seconds);
      this.turnSpeed = clamp(this.turnSpeed + (this.movedTurn / seconds - this.turnSpeed) * k, MAX_FLICK);
      this.tiltSpeed += (this.movedTilt / seconds - this.tiltSpeed) * k;
      this.movedTurn = 0;
      this.movedTilt = 0;
      return;
    }
    const fade = Math.exp(-DECAY * seconds);
    const travel = (1 - fade) / DECAY;
    this.turn += this.turnSpeed * travel;
    this.tilt = clampTilt(this.tilt + this.tiltSpeed * travel);
    this.turnSpeed *= fade;
    this.tiltSpeed *= fade;
  }

  private stop(): void {
    this.dragging = false;
    this.turnSpeed = 0;
    this.tiltSpeed = 0;
    this.movedTurn = 0;
    this.movedTilt = 0;
  }
}
