import { EventBus } from '../events/eventBus';

export type InputAction = 'back';

export interface InputEvents extends Record<string, unknown> {
  action: InputAction;
  dragStart: null;
  /** Movement in CSS pixels since the last event; mouse, touch and pen alike. */
  drag: { dx: number; dy: number };
  dragEnd: null;
  /** A two-finger sideways swipe on a trackpad, in CSS pixels. */
  swipe: { dx: number };
  /** Scroll wheel or pinch: zoom by this factor around a spot in the view (pixels from its top left). */
  zoom: { factor: number; x: number; y: number };
  /** The + and - keys: 1 is in, -1 is out. */
  zoomStep: number;
  /** Arrow keys: x and y are -1, 0 or 1 (right and down are positive). */
  nudge: { x: number; y: number };
}

const ARROWS: Readonly<Record<string, { x: number; y: number }>> = {
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
};
const ZOOM_KEYS: Readonly<Record<string, number>> = { '+': 1, '=': 1, '-': -1, _: -1 };

const SCROLL_ZOOM = 0.002;
const PINCH_ZOOM = 0.012; // browsers report a trackpad pinch as small scrolls with Ctrl held
const LINE_PX = 16;

interface Point {
  x: number;
  y: number;
}

/** Turns drags, pinches and scrolling on the 3D view, and keys, into game input. UI buttons use normal DOM events and focus. */
export class InputService {
  readonly events = new EventBus<InputEvents>();
  private view: HTMLElement | null = null;
  private viewEnabled = false;
  /** What is pressed on the view: one pointer drags, two fingers pinch. */
  private readonly pointers = new Map<number, Point>();

  private readonly onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') this.events.emit('action', 'back'); // Enter/Space are handled by focused buttons
    if (!this.viewEnabled || e.ctrlKey || e.metaKey || e.altKey) return;
    const arrow = ARROWS[e.key];
    const zoom = ZOOM_KEYS[e.key];
    if (arrow) this.events.emit('nudge', arrow);
    else if (zoom) this.events.emit('zoomStep', zoom);
    else return;
    e.preventDefault();
  };

  private readonly onPointerDown = (e: PointerEvent) => {
    if (!this.viewEnabled || e.button !== 0) return;
    if (this.pointers.has(e.pointerId)) this.endDrag(); // its release never reached us: start fresh
    if (this.pointers.size === 1 && e.pointerType !== 'touch') return;
    if (this.pointers.size === 2) return;
    this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try {
      this.view?.setPointerCapture(e.pointerId); // keeps the drag going over buttons and outside the window
    } catch {
      // The pointer was already released: dragging still works while it stays over the view.
    }
    this.view?.classList.add('dragging');
    this.events.emit(this.pointers.size === 1 ? 'dragStart' : 'dragEnd', null); // a second finger turns the drag into a pinch
  };

  private readonly onPointerMove = (e: PointerEvent) => {
    const point = this.pointers.get(e.pointerId);
    if (!point) return;
    if (e.pointerType === 'mouse' && e.buttons === 0) return this.endDrag(); // released where we could not see it
    const spread = this.spread();
    const dx = e.clientX - point.x;
    const dy = e.clientY - point.y;
    point.x = e.clientX;
    point.y = e.clientY;
    if (this.pointers.size === 1) {
      if (dx !== 0 || dy !== 0) this.events.emit('drag', { dx, dy });
      return;
    }
    const [a, b] = [...this.pointers.values()] as [Point, Point];
    if (spread > 0) this.emitZoom(this.spread() / spread, (a.x + b.x) / 2, (a.y + b.y) / 2);
  };

  private readonly onPointerEnd = (e: PointerEvent) => {
    if (!this.pointers.has(e.pointerId)) return;
    if (this.pointers.size === 1) return this.endDrag();
    this.pointers.delete(e.pointerId);
    this.events.emit('dragStart', null); // the finger that is left goes back to turning the bouquet
  };

  private readonly onWheel = (e: WheelEvent) => {
    if (!this.viewEnabled) return;
    e.preventDefault(); // no page zoom, and no "swipe to go back"
    const unit = e.deltaMode === 0 ? 1 : LINE_PX;
    if (!e.ctrlKey && Math.abs(e.deltaX) > Math.abs(e.deltaY)) this.events.emit('swipe', { dx: -e.deltaX * unit });
    else if (e.deltaY !== 0) this.emitZoom(Math.exp(-e.deltaY * unit * (e.ctrlKey ? PINCH_ZOOM : SCROLL_ZOOM)), e.clientX, e.clientY);
  };

  attach(view: HTMLElement): void {
    this.detach();
    this.view = view;
    view.classList.add('draggable-view');
    view.addEventListener('pointerdown', this.onPointerDown);
    view.addEventListener('pointermove', this.onPointerMove);
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) view.addEventListener(type, this.onPointerEnd);
    view.addEventListener('wheel', this.onWheel, { passive: false });
    window.addEventListener('keydown', this.onKeyDown);
  }

  /** Dragging, zooming and their keys only work while the bouquet is on screen, not in the menu. */
  setViewEnabled(enabled: boolean): void {
    this.viewEnabled = enabled;
    if (!enabled) this.endDrag();
  }

  detach(): void {
    this.endDrag();
    const view = this.view;
    if (view) {
      view.classList.remove('draggable-view');
      view.removeEventListener('pointerdown', this.onPointerDown);
      view.removeEventListener('pointermove', this.onPointerMove);
      for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) view.removeEventListener(type, this.onPointerEnd);
      view.removeEventListener('wheel', this.onWheel);
    }
    this.view = null;
    window.removeEventListener('keydown', this.onKeyDown);
  }

  private emitZoom(factor: number, clientX: number, clientY: number): void {
    const box = this.view?.getBoundingClientRect();
    this.events.emit('zoom', { factor, x: clientX - (box?.left ?? 0), y: clientY - (box?.top ?? 0) });
  }

  /** Distance between two fingers; 0 while there are not two. */
  private spread(): number {
    const [a, b] = [...this.pointers.values()];
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  }

  private endDrag(): void {
    if (this.pointers.size === 0) return;
    const wasDragging = this.pointers.size === 1;
    this.pointers.clear();
    this.view?.classList.remove('dragging');
    if (wasDragging) this.events.emit('dragEnd', null);
  }
}
