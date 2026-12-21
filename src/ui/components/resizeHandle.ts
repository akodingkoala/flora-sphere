import { el } from './dom';

const KEY_STEP_PX = 24;

/**
 * A grip on the inner edge of a panel that sits at the end of the screen. Drag it, or focus it
 * and use the left and right arrow keys, to make the panel wider or narrower.
 */
export function createResizeHandle(doc: Document, panel: { width: () => number; setWidth: (pixels: number) => void }): HTMLElement {
  const handle = el(doc, 'div', { className: 'resize-handle', attrs: { role: 'separator', 'aria-orientation': 'vertical', tabindex: '0' } });
  /** Toward the start of the line makes the panel wider; that is to the right in right-to-left languages. */
  const wider = () => (doc.documentElement.dir === 'rtl' ? 1 : -1);
  let grab: { id: number; x: number; width: number } | null = null;

  handle.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    e.preventDefault(); // no text selection while dragging
    grab = { id: e.pointerId, x: e.clientX, width: panel.width() };
    handle.setPointerCapture?.(e.pointerId);
  });
  handle.addEventListener('pointermove', (e) => {
    if (e.pointerId === grab?.id) panel.setWidth(grab.width + (e.clientX - grab.x) * wider());
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) handle.addEventListener(type, () => (grab = null));
  handle.addEventListener('keydown', (e) => {
    const direction = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (direction === 0) return;
    e.preventDefault();
    e.stopPropagation(); // otherwise the arrow keys would turn the bouquet as well
    panel.setWidth(panel.width() + direction * wider() * KEY_STEP_PX);
  });
  return handle;
}
