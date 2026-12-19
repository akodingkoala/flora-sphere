import { EventBus } from '../events/eventBus';

export type InputAction = 'back';

export interface InputEvents extends Record<string, unknown> {
  action: InputAction;
  dragStart: null;
  /** Movement in CSS pixels since the last event; mouse, touch and pen alike. */
  drag: { dx: number; dy: number };
  dragEnd: null;
  /** Arrow keys: x and y are -1, 0 or 1 (right and down are positive). */
  nudge: { x: number; y: number };
}

const ARROWS: Readonly<Record<string, { x: number; y: number }>> = {
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
};

/** Turns drags on the 3D view and keys into game input. UI buttons use normal DOM events and focus. */
export class InputService {
  readonly events = new EventBus<InputEvents>();
  private view: HTMLElement | null = null;
  private viewEnabled = false;
  private pointer: { id: number; x: number; y: number } | null = null;

  private readonly onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') this.events.emit('action', 'back'); // Enter/Space are handled by focused buttons
    const arrow = ARROWS[e.key];
    if (!arrow || !this.viewEnabled || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault();
    this.events.emit('nudge', arrow);
  };

  private readonly onPointerDown = (e: PointerEvent) => {
    if (!this.viewEnabled || this.pointer || e.button !== 0) return; // a second finger does not take over
    this.pointer = { id: e.pointerId, x: e.clientX, y: e.clientY };
    try {
      this.view?.setPointerCapture(e.pointerId); // keeps the drag going over buttons and outside the window
    } catch {
      // The pointer was already released: dragging still works while it stays over the view.
    }
    this.view?.classList.add('dragging');
    this.events.emit('dragStart', null);
  };

  private readonly onPointerMove = (e: PointerEvent) => {
    if (e.pointerId !== this.pointer?.id) return;
    const dx = e.clientX - this.pointer.x;
    const dy = e.clientY - this.pointer.y;
    this.pointer.x = e.clientX;
    this.pointer.y = e.clientY;
    if (dx !== 0 || dy !== 0) this.events.emit('drag', { dx, dy });
  };

  private readonly onPointerEnd = (e: PointerEvent) => {
    if (e.pointerId === this.pointer?.id) this.endDrag();
  };

  attach(view: HTMLElement): void {
    this.detach();
    this.view = view;
    view.classList.add('draggable-view');
    view.addEventListener('pointerdown', this.onPointerDown);
    view.addEventListener('pointermove', this.onPointerMove);
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) view.addEventListener(type, this.onPointerEnd);
    window.addEventListener('keydown', this.onKeyDown);
  }

  /** Dragging and arrow keys only work while the bouquet is on screen, not in the menu. */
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
    }
    this.view = null;
    window.removeEventListener('keydown', this.onKeyDown);
  }

  private endDrag(): void {
    if (!this.pointer) return;
    this.pointer = null;
    this.view?.classList.remove('dragging');
    this.events.emit('dragEnd', null);
  }
}
