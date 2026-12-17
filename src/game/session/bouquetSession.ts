import { EventBus } from '../../engine/events/eventBus';
import { evaluateGuidance, type GuidanceCode } from '../rules/bouquetRules';
import type { FlowerDef, VaseDef } from '../items/flowerCatalog';

export interface Stem {
  /** Unique within the session. */
  id: number;
  flower: FlowerDef;
}

export interface SessionEvents extends Record<string, unknown> {
  changed: { stems: readonly Stem[]; guidance: readonly GuidanceCode[] };
}

/**
 * The bouquet the player is currently arranging. Every change is reversible:
 * experimenting costs nothing, which is the "no twists" rule in code.
 */
export class BouquetSession {
  readonly events = new EventBus<SessionEvents>();
  private stems: Stem[] = [];
  private nextId = 1;

  constructor(private vase: VaseDef) {}

  get currentStems(): readonly Stem[] {
    return this.stems;
  }

  get currentVase(): VaseDef {
    return this.vase;
  }

  get guidance(): GuidanceCode[] {
    return evaluateGuidance(this.stems.map((s) => ({ role: s.flower.role, heightCm: s.flower.heightCm })), this.vase.heightCm);
  }

  setVase(vase: VaseDef): void {
    this.vase = vase;
    this.notify();
  }

  add(flower: FlowerDef): Stem {
    const stem: Stem = { id: this.nextId++, flower };
    this.stems = [...this.stems, stem];
    this.notify();
    return stem;
  }

  remove(stemId: number): boolean {
    const next = this.stems.filter((s) => s.id !== stemId);
    if (next.length === this.stems.length) return false;
    this.stems = next;
    this.notify();
    return true;
  }

  /** Removes the most recently added stem. */
  undo(): boolean {
    const last = this.stems[this.stems.length - 1];
    return last ? this.remove(last.id) : false;
  }

  clear(): void {
    if (this.stems.length === 0) return;
    this.stems = [];
    this.notify();
  }

  private notify(): void {
    this.events.emit('changed', { stems: this.stems, guidance: this.guidance });
  }
}
