import type * as THREE from 'three/webgpu';
import type { QualityProfile } from '../quality/profiles';

export interface SceneDefinition {
  readonly id: string;
  readonly scene: THREE.Scene;
  update(stepSeconds: number): void;
  applyProfile(profile: QualityProfile): void;
  dispose(): void;
}

/** Owns which world is active. Today there is one world (the workbench); levels would register here. */
export class SceneManager {
  private readonly scenes = new Map<string, SceneDefinition>();
  private activeId: string | null = null;

  register(definition: SceneDefinition): void {
    this.scenes.set(definition.id, definition);
    this.activeId ??= definition.id;
  }

  activate(id: string): void {
    if (!this.scenes.has(id)) throw new Error(`Unknown scene "${id}"`);
    this.activeId = id;
  }

  get active(): SceneDefinition {
    const def = this.activeId ? this.scenes.get(this.activeId) : undefined;
    if (!def) throw new Error('No scene is active');
    return def;
  }

  update(stepSeconds: number): void {
    this.active.update(stepSeconds);
  }

  applyProfile(profile: QualityProfile): void {
    for (const def of this.scenes.values()) def.applyProfile(profile);
  }

  dispose(): void {
    for (const def of this.scenes.values()) def.dispose();
    this.scenes.clear();
    this.activeId = null;
  }
}
