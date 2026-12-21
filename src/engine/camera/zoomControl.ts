export const MIN_ZOOM = 0.7;
export const MAX_ZOOM = 4;
const GLIDE = 14; // per second

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

/**
 * How far the player has zoomed in, and on which part of the picture. The spot under the pointer
 * stays under the pointer while zooming, so any part of the room can be looked at up close.
 * Distances are pixels of the picture at zoom 1, measured from the middle of the free area.
 */
export class ZoomControl {
  zoom = 1;
  panX = 0;
  panY = 0;
  private wanted = 1;
  private anchorX = 0;
  private anchorY = 0;

  /** Zooms in (factor above 1) or out around a spot on screen, in pixels from the middle of the free area. */
  by(factor: number, anchorX = 0, anchorY = 0): void {
    this.wanted = clamp(this.wanted * factor, MIN_ZOOM, MAX_ZOOM);
    this.anchorX = anchorX;
    this.anchorY = anchorY;
  }

  /** Glides back to the normal view. */
  reset(): void {
    this.wanted = 1;
    this.anchorX = 0;
    this.anchorY = 0;
  }

  /** Moves toward the wanted zoom. Returns true while the picture is changing. */
  update(seconds: number, width: number, height: number): boolean {
    if (this.zoom === this.wanted) return false;
    const before = this.zoom;
    const next = before + (this.wanted - before) * (1 - Math.exp(-GLIDE * seconds));
    this.zoom = Math.abs(this.wanted - next) < 0.001 ? this.wanted : next;
    const keep = 1 / before - 1 / this.zoom;
    // Never look past the edge of the normal view; zoomed out, the picture is always centered.
    const room = Math.max(0, 1 - 1 / this.zoom) / 2;
    this.panX = clamp(this.panX + this.anchorX * keep, -width * room, width * room);
    this.panY = clamp(this.panY + this.anchorY * keep, -height * room, height * room);
    return true;
  }
}
