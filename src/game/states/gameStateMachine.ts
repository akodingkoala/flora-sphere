import { EventBus } from '../../engine/events/eventBus';

export type GameStateId = 'boot' | 'loading' | 'menu' | 'arranging' | 'finishing' | 'observing' | 'failed';

/** Allowed moves. `failed` is reachable from anywhere through `fail()`. */
const TRANSITIONS: Record<GameStateId, readonly GameStateId[]> = {
  boot: ['loading'],
  loading: ['menu'],
  menu: ['arranging'],
  arranging: ['finishing', 'menu'],
  finishing: ['observing', 'arranging'],
  observing: ['arranging', 'menu'],
  failed: ['loading'],
};

export class InvalidTransitionError extends Error {
  constructor(readonly from: GameStateId, readonly to: GameStateId) {
    super(`Cannot move from "${from}" to "${to}"`);
    this.name = 'InvalidTransitionError';
  }
}

export interface StateEvents extends Record<string, unknown> {
  changed: { from: GameStateId; to: GameStateId };
}

export class GameStateMachine {
  readonly events = new EventBus<StateEvents>();
  private state: GameStateId = 'boot';

  get current(): GameStateId {
    return this.state;
  }

  canGo(to: GameStateId): boolean {
    return TRANSITIONS[this.state].includes(to);
  }

  go(to: GameStateId): void {
    if (!this.canGo(to)) throw new InvalidTransitionError(this.state, to);
    this.set(to);
  }

  /** Always allowed: something went wrong and the player needs a clear recovery screen. */
  fail(): void {
    if (this.state !== 'failed') this.set('failed');
  }

  private set(to: GameStateId): void {
    const from = this.state;
    this.state = to;
    this.events.emit('changed', { from, to });
  }
}
