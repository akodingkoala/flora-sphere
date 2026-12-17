import { EventBus } from '../events/eventBus';

export type InputAction = 'back';

export interface InputEvents extends Record<string, unknown> {
  action: InputAction;
}

/** Turns keys into game actions. UI buttons use normal DOM events and focus. */
export class InputService {
  readonly events = new EventBus<InputEvents>();

  private readonly onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== 'Escape') return; // Enter/Space are handled by focused buttons
    this.events.emit('action', 'back');
  };

  attach(): void {
    this.detach();
    window.addEventListener('keydown', this.onKeyDown);
  }

  detach(): void {
    window.removeEventListener('keydown', this.onKeyDown);
  }
}
