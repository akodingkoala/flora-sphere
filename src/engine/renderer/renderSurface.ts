import * as THREE from 'three/webgpu';
import type { QualityProfile } from '../quality/profiles';

export type BackendKind = 'webgpu' | 'webgl2';

export interface FrameStats {
  drawCalls: number;
  triangles: number;
}

/**
 * The single place the rest of the game sees the renderer through. Scenes and game systems
 * never branch on WebGPU vs WebGL: `three/webgpu`'s WebGPURenderer selects a WebGPU backend when
 * available and falls back to its WebGL 2 backend on its own.
 */
export interface RenderSurface {
  readonly backend: BackendKind;
  readonly canvas: HTMLCanvasElement;
  resize(cssWidth: number, cssHeight: number): void;
  applyProfile(profile: QualityProfile): void;
  render(scene: THREE.Scene, camera: THREE.Camera): void;
  /**
   * Draws `scene` once and returns a square picture of it. The square covers `halfSize` world units
   * on every side of the camera's axis. The next normal frame replaces what this put on the canvas.
   * Pass `into` to draw over an earlier picture instead of making a new one.
   */
  snapshot(scene: THREE.Scene, camera: THREE.OrthographicCamera, halfSize: number, pixels: number, into?: HTMLCanvasElement): HTMLCanvasElement;
  setLoop(callback: (timeMs: number) => void): void;
  stats(): FrameStats;
  dispose(): Promise<void>;
}

export type RendererFailureReason = 'init-failed' | 'device-lost';

export class RendererInitError extends Error {
  constructor(options?: ErrorOptions) {
    super('The renderer could not start', options);
    this.name = 'RendererInitError';
  }
}

export interface CreateSurfaceOptions {
  profile: QualityProfile;
  /** Compatibility switch: only set when an audited feature requires the WebGL 2 path. */
  forceWebGL?: boolean;
  onDeviceLost: () => void;
}

export async function createRenderSurface(options: CreateSurfaceOptions): Promise<RenderSurface> {
  const renderer = new THREE.WebGPURenderer({
    antialias: options.profile.antialias, // fixed at startup: changing it needs a new canvas
    powerPreference: 'high-performance',
    forceWebGL: options.forceWebGL ?? false,
  });

  try {
    // Do not start the loop, load assets onto the GPU, or resize before this resolves.
    await renderer.init();
  } catch (cause) {
    throw new RendererInitError({ cause });
  }

  const backend: BackendKind = (renderer.backend as unknown as { isWebGPUBackend?: boolean }).isWebGPUBackend === true ? 'webgpu' : 'webgl2';
  renderer.onDeviceLost = () => options.onDeviceLost();

  let profile = options.profile;
  let cssWidth = 1;
  let cssHeight = 1;

  const applySize = () => {
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, profile.maxPixelRatio) * profile.renderScale);
    renderer.setSize(cssWidth, cssHeight, false);
  };

  return {
    backend,
    canvas: renderer.domElement,
    resize(w, h) {
      cssWidth = Math.max(1, Math.floor(w));
      cssHeight = Math.max(1, Math.floor(h));
      applySize();
    },
    applyProfile(next) {
      profile = next;
      renderer.shadowMap.enabled = next.shadows !== 'off';
      renderer.shadowMap.type = next.shadows === 'soft' ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
      applySize();
    },
    render(scene, camera) {
      renderer.render(scene, camera);
    },
    snapshot(scene, camera, halfSize, pixels, into) {
      const { width, height } = renderer.domElement;
      const side = Math.min(width, height);
      camera.left = (-halfSize * width) / side;
      camera.right = (halfSize * width) / side;
      camera.top = (halfSize * height) / side;
      camera.bottom = (-halfSize * height) / side;
      camera.updateProjectionMatrix();
      renderer.render(scene, camera);
      const picture = into ?? document.createElement('canvas');
      if (picture.width !== pixels) picture.width = pixels;
      if (picture.height !== pixels) picture.height = pixels;
      const ctx = picture.getContext('2d');
      if (ctx) {
        ctx.imageSmoothingQuality = 'high';
        // Must happen right after rendering: the browser may clear the canvas once this task ends.
        ctx.drawImage(renderer.domElement, (width - side) / 2, (height - side) / 2, side, side, 0, 0, pixels, pixels);
      }
      return picture;
    },
    setLoop(callback) {
      void renderer.setAnimationLoop(callback);
    },
    stats() {
      return { drawCalls: renderer.info.render.drawCalls, triangles: renderer.info.render.triangles };
    },
    async dispose() {
      await renderer.setAnimationLoop(null);
      await renderer.dispose();
    },
  };
}
