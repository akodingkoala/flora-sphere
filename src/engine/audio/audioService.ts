export interface AudioContextLike {
  state: string;
  resume(): Promise<void>;
  close(): Promise<void>;
}

/**
 * Audio entry point. Browsers only allow sound after a player gesture, so the context is
 * created lazily by `unlock()`. There are no sound files yet; cues are registered by id once
 * the audio pipeline exists (see docs/ASSET_PIPELINE.md), and unknown cues are ignored safely.
 */
export class AudioService {
  private context: AudioContextLike | null = null;
  private volume = 0.8;
  private muted = false;

  constructor(private readonly createContext: () => AudioContextLike | null = defaultContextFactory) {}

  async unlock(): Promise<void> {
    if (!this.context) this.context = this.createContext();
    if (this.context && this.context.state === 'suspended') await this.context.resume();
  }

  setVolume(value: number): void {
    this.volume = Math.min(Math.max(value, 0), 1);
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
  }

  get effectiveVolume(): number {
    return this.muted ? 0 : this.volume;
  }

  get isUnlocked(): boolean {
    return this.context !== null;
  }

  dispose(): void {
    void this.context?.close();
    this.context = null;
  }
}

function defaultContextFactory(): AudioContextLike | null {
  const Ctor = (globalThis as { AudioContext?: new () => AudioContextLike }).AudioContext;
  return Ctor ? new Ctor() : null;
}
