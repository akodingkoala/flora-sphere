import { EventBus } from '../../engine/events/eventBus';
import { evaluateGuidance, type GuidanceCode } from '../rules/bouquetRules';
import { stemHeightCm, type FlowerDef, type StemSize, type VaseDef } from '../items/flowerCatalog';

export interface Stem {
  /** Unique within the session. */
  id: number;
  flower: FlowerDef;
  size: StemSize;
  /** Which of the flower's colors, counting from 0. */
  color: number;
  /** Its place in the vase, from the middle outwards. Taking a stem out leaves the others where they are. */
  slot: number;
}

export interface SessionEvents extends Record<string, unknown> {
  changed: { stems: readonly Stem[]; guidance: readonly GuidanceCode[]; canUndo: boolean };
}

/** What Undo takes back: a stem that was added, or one that was taken out (and where it was in the list). */
type Change = { added: number } | { removed: Stem; index: number };

/**
 * The bouquet the player is currently arranging. Every change is reversible:
 * experimenting costs nothing, which is the "no twists" rule in code.
 */
export class BouquetSession {
  readonly events = new EventBus<SessionEvents>();
  private stems: Stem[] = [];
  private history: Change[] = [];
  private nextId = 1;

  constructor(private vase: VaseDef) {}

  get currentStems(): readonly Stem[] {
    return this.stems;
  }

  get currentVase(): VaseDef {
    return this.vase;
  }

  get canUndo(): boolean {
    return this.history.length > 0;
  }

  get guidance(): GuidanceCode[] {
    return evaluateGuidance(this.stems.map((s) => ({ role: s.flower.role, heightCm: stemHeightCm(s.flower, s.size) })), this.vase.heightCm);
  }

  setVase(vase: VaseDef): void {
    this.vase = vase;
    this.notify();
  }

  add(flower: FlowerDef, size: StemSize = 'medium', color = 0): Stem {
    const taken = new Set(this.stems.map((s) => s.slot));
    let slot = 0;
    while (taken.has(slot)) slot++;
    const stem: Stem = { id: this.nextId++, flower, size, color, slot };
    this.stems = [...this.stems, stem];
    this.history.push({ added: stem.id });
    this.notify();
    return stem;
  }

  /** Takes a stem out of the vase. Undo puts it back. */
  remove(stemId: number): boolean {
    const index = this.stems.findIndex((s) => s.id === stemId);
    const stem = this.stems[index];
    if (!stem) return false;
    this.stems = this.stems.filter((s) => s !== stem);
    this.history.push({ removed: stem, index });
    this.notify();
    return true;
  }

  /** Takes back the last change: removes the stem added last, or puts back the stem taken out last. */
  undo(): boolean {
    const change = this.history.pop();
    if (!change) return false;
    if ('added' in change) {
      this.stems = this.stems.filter((s) => s.id !== change.added);
    } else {
      this.stems = [...this.stems.slice(0, change.index), change.removed, ...this.stems.slice(change.index)];
    }
    this.notify();
    return true;
  }

  /** Empties the vase for a fresh start. This cannot be undone, so the player is asked first. */
  clear(): void {
    if (this.stems.length === 0 && this.history.length === 0) return;
    this.stems = [];
    this.history = [];
    this.notify();
  }

  private notify(): void {
    this.events.emit('changed', { stems: this.stems, guidance: this.guidance, canUndo: this.canUndo });
  }
}
