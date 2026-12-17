export interface DiagnosticsSnapshot {
  backend: string;
  profile: string;
  fps: number;
  drawCalls: number;
  triangles: number;
}

export function diagnosticsEnabled(search: string, isDev: boolean): boolean {
  return isDev || new URLSearchParams(search).get('debug') === '1';
}

/**
 * Developer-only overlay (add ?debug=1 to the URL). It shows raw technical numbers, so it
 * is never shown to players and its text is intentionally not translated.
 */
export class DiagnosticsOverlay {
  private readonly element: HTMLElement;
  private frames = 0;
  private elapsedMs = 0;
  private fps = 0;

  constructor(parent: HTMLElement) {
    this.element = parent.ownerDocument.createElement('pre');
    this.element.className = 'dev-diagnostics';
    this.element.setAttribute('aria-hidden', 'true');
    parent.appendChild(this.element);
  }

  onFrame(frameMs: number): void {
    this.frames++;
    this.elapsedMs += frameMs;
    if (this.elapsedMs >= 500) {
      this.fps = Math.round((this.frames * 1000) / this.elapsedMs);
      this.frames = 0;
      this.elapsedMs = 0;
    }
  }

  get currentFps(): number {
    return this.fps;
  }

  show(snapshot: Omit<DiagnosticsSnapshot, 'fps'>): void {
    this.element.textContent = `backend ${snapshot.backend}\nprofile ${snapshot.profile}\n${this.fps} fps\n${snapshot.drawCalls} draw calls\n${snapshot.triangles} triangles`;
  }

  dispose(): void {
    this.element.remove();
  }
}
