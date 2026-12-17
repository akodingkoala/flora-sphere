export interface Screen {
  readonly id: string;
  readonly element: HTMLElement;
  /** Re-reads translated text (called when the language changes). */
  refresh(): void;
  /** Element that should receive keyboard focus when the screen appears. */
  focusTarget(): HTMLElement | null;
}

interface Layer {
  screen: Screen;
  returnFocus: HTMLElement | null;
}

/**
 * One base screen at a time (menu, HUD, results) plus a stack of modal dialogs on top.
 * Layers underneath a modal are made inert, focus returns to where it was when a modal
 * closes, and Escape closes the top modal.
 */
export class ScreenManager {
  private base: Screen | null = null;
  private readonly modals: Layer[] = [];

  constructor(private readonly root: HTMLElement) {}

  get baseScreen(): Screen | null {
    return this.base;
  }

  get modalDepth(): number {
    return this.modals.length;
  }

  setBase(screen: Screen): void {
    this.closeAllModals();
    this.base?.element.remove();
    this.base = screen;
    this.root.appendChild(screen.element);
    screen.focusTarget()?.focus({ preventScroll: true });
  }

  pushModal(screen: Screen): void {
    const doc = this.root.ownerDocument;
    this.modals.push({ screen, returnFocus: doc.activeElement instanceof HTMLElement ? doc.activeElement : null });
    this.root.appendChild(screen.element);
    this.updateInert();
    screen.focusTarget()?.focus({ preventScroll: true });
  }

  popModal(): boolean {
    const layer = this.modals.pop();
    if (!layer) return false;
    layer.screen.element.remove();
    this.updateInert();
    const target = layer.returnFocus && layer.returnFocus.isConnected ? layer.returnFocus : this.base?.focusTarget() ?? null;
    target?.focus({ preventScroll: true });
    return true;
  }

  /** Handles the Back/Escape action. Returns true if a modal was closed. */
  handleBack(): boolean {
    return this.popModal();
  }

  refreshAll(): void {
    this.base?.refresh();
    for (const m of this.modals) m.screen.refresh();
  }

  private closeAllModals(): void {
    while (this.popModal());
  }

  private updateInert(): void {
    const topIndex = this.modals.length - 1;
    if (this.base) this.base.element.inert = this.modals.length > 0;
    this.modals.forEach((layer, i) => {
      layer.screen.element.inert = i !== topIndex;
    });
  }
}
