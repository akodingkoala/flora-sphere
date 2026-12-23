/**
 * Composition root: the only place that knows about every layer and wires them together.
 * Keep it as wiring only. Rules belong in src/game, mechanisms in src/engine, text in src/i18n.
 */
import en from '../i18n/locales/en.json';
import { ASSET_MANIFEST } from '../assets/manifest';
import { AssetLoader } from '../assets/loaders/assetLoader';
import { AnimationService } from '../engine/animation/animationService';
import { AudioService } from '../engine/audio/audioService';
import { CameraRig } from '../engine/camera/cameraRig';
import { DiagnosticsOverlay, diagnosticsEnabled } from '../engine/debug/diagnostics';
import { InputService } from '../engine/input/inputService';
import { selectInitialProfile } from '../engine/quality/capabilities';
import { QualityController } from '../engine/quality/qualityController';
import { createRenderSurface, RendererInitError, type RenderSurface } from '../engine/renderer/renderSurface';
import { SceneManager } from '../engine/scene/sceneManager';
import { FixedStepClock, GameLoop, presentationSeconds } from '../engine/time/gameLoop';
import { FLOWERS, VASES } from '../game/items/flowerCatalog';
import { BouquetSession } from '../game/session/bouquetSession';
import { GameStateMachine } from '../game/states/gameStateMachine';
import { PlantPortraits } from '../game/worlds/workbench/plants/plantPortraits';
import { WorkbenchWorld } from '../game/worlds/workbench/workbenchWorld';
import { applyDocumentLocale, I18n, PSEUDO_LOCALE } from '../i18n/i18nService';
import { SaveStore } from '../persistence/saveStore';
import type { QualityChoice } from '../shared/saveSchema';
import { ScreenManager, type Screen } from '../ui/screenManager';
import { createErrorScreen, type ErrorKind } from '../ui/screens/errorScreen';
import { createHud } from '../ui/screens/hud';
import { createLoadingScreen } from '../ui/screens/loadingScreen';
import { createMainMenu } from '../ui/screens/mainMenu';
import { createObserveScreen } from '../ui/screens/observeScreen';
import { createRestartDialog } from '../ui/screens/restartDialog';
import { createSettingsPanel } from '../ui/screens/settingsPanel';
import { readDevice, safeLocalStorage } from './device';
import { createTableclothChoice } from './tableclothChoice';
import { createViewControls } from './viewControls';

const FINISH_SPIN_MS = 2200;

export async function bootstrap(doc: Document): Promise<void> {
  const gameRoot = doc.getElementById('game-root');
  const uiRoot = doc.getElementById('ui-root');
  if (!gameRoot || !uiRoot) throw new Error('The page is missing its game containers');

  // --- text, saves, settings -------------------------------------------------
  const store = new SaveStore(safeLocalStorage());
  let save = store.load();
  const isDev = import.meta.env.DEV;
  const i18n = new I18n({
    fallbackLocale: 'en',
    resources: { en },
    onMissing: (key, locale) => console.warn(`[i18n] missing "${key}" for ${locale}`),
  });
  // The accented test language is a developer tool: ignore it if it was saved but is not offered in this build.
  const savedLocale = save.settings.locale === PSEUDO_LOCALE && !isDev ? null : save.settings.locale;
  i18n.setLocale(savedLocale ?? doc.defaultView?.navigator.language ?? 'en');
  applyDocumentLocale(doc, i18n);

  const systemReducedMotion = doc.defaultView?.matchMedia('(prefers-reduced-motion: reduce)');
  const reducedMotion = () => save.settings.reducedMotion ?? systemReducedMotion?.matches ?? false;
  let saveFailed = false;
  const persist = (mutator: (draft: typeof save) => void) => {
    const result = store.update(mutator);
    save = result.data;
    saveFailed = !result.saved;
    settings.setSaveFailed(saveFailed);
  };

  // --- state and screens -----------------------------------------------------
  const state = new GameStateMachine();
  const screens = new ScreenManager(uiRoot);
  const session = new BouquetSession(VASES[0]!);
  const animation = new AnimationService();
  const audio = new AudioService();
  const input = new InputService();
  const assets = new AssetLoader();

  let surface: RenderSurface | null = null;
  let quality: QualityController | null = null;
  let loop: GameLoop | null = null;

  const showError = (kind: ErrorKind) => {
    screens.setBase(createErrorScreen(doc, i18n, kind, () => doc.defaultView?.location.reload()));
  };
  state.events.on('changed', ({ to }) => {
    doc.body.dataset['state'] = to;
  });

  const loading = createLoadingScreen(doc, i18n);
  state.go('loading');
  screens.setBase(loading);

  // --- renderer (async; nothing else starts until it is ready) ----------------
  quality = new QualityController(selectInitialProfile(readDevice(doc)));
  quality.setChoice(save.settings.quality);

  try {
    // Developer switch for testing the WebGL 2 path on a WebGPU-capable machine: add ?renderer=webgl to the URL.
    const forceWebGL = diagnosticsEnabled(window.location.search, isDev) && new URLSearchParams(window.location.search).get('renderer') === 'webgl';
    surface = await createRenderSurface({
      profile: quality.profile,
      forceWebGL,
      onDeviceLost: () => {
        state.fail();
        loop?.pause();
        showError('deviceLost');
      },
    });
  } catch (error) {
    if (!(error instanceof RendererInitError)) console.error(error);
    state.fail();
    showError('graphics');
    return;
  }
  surface.canvas.setAttribute('role', 'img');
  surface.canvas.setAttribute('aria-label', i18n.t('a11y.workbench'));
  gameRoot.appendChild(surface.canvas);
  doc.body.dataset['backend'] = surface.backend;

  // --- world -----------------------------------------------------------------
  const rig = new CameraRig();
  const world = new WorkbenchWorld();
  const scenes = new SceneManager();
  scenes.register(world);
  const view = createViewControls(input, world, rig, { onTurned: () => hud.hideTurnHint(), coveredPx: () => hud.coveredPx() });
  const applyMotionPreference = () => {
    view.orbit.setReducedMotion(reducedMotion());
    animation.setReducedMotion(reducedMotion());
    world.setReducedMotion(reducedMotion());
  };
  applyMotionPreference();

  const applyQuality = () => {
    if (!surface || !quality) return;
    surface.applyProfile(quality.profile);
    scenes.applyProfile(quality.profile);
    resize();
  };
  const resize = () => {
    if (!surface) return;
    const w = gameRoot.clientWidth || window.innerWidth;
    const h = gameRoot.clientHeight || window.innerHeight;
    surface.resize(w, h);
    rig.resize(w, h);
  };
  new ResizeObserver(resize).observe(gameRoot);
  applyQuality();

  // --- assets (everything is drawn from code, including the menu's pictures of each flower) ---
  const portraits = new PlantPortraits(surface);
  try {
    await assets.load(ASSET_MANIFEST.filter((a) => a.preload), (p) => loading.setProgress(p.total === 0 ? 0 : p.loaded / p.total));
    await portraits.prepare(FLOWERS, loading.setProgress);
  } catch (error) {
    console.error(error);
    state.fail();
    showError('generic');
    return;
  }
  loading.setProgress(1);

  // --- screens ---------------------------------------------------------------
  const settings = createSettingsPanel(doc, i18n, isDev, () => ({ locale: i18n.locale, quality: save.settings.quality, reducedMotion: reducedMotion() }), {
    onLocale: (locale) => {
      persist((d) => void (d.settings.locale = locale));
      i18n.setLocale(locale);
    },
    onQuality: (choice: QualityChoice) => {
      persist((d) => void (d.settings.quality = choice));
      quality?.setChoice(choice);
      applyQuality();
    },
    onReducedMotion: (value) => {
      persist((d) => void (d.settings.reducedMotion = value));
      applyMotionPreference();
    },
    onClose: () => screens.popModal(),
  });
  i18n.onChange(() => {
    applyDocumentLocale(doc, i18n);
    surface?.canvas.setAttribute('aria-label', i18n.t('a11y.workbench'));
    screens.refreshAll();
  });

  const menu: Screen = createMainMenu(doc, i18n, {
    onStart: () => {
      void audio.unlock();
      state.go('arranging');
    },
    onTablecloth: () => screens.pushModal(tablecloths),
    onSettings: () => screens.pushModal(settings),
  });
  const tablecloths = createTableclothChoice(doc, i18n, world, screens, () => save.settings.tablecloth, (id) => persist((d) => void (d.settings.tablecloth = id)));

  const restartDialog = createRestartDialog(doc, i18n, {
    onCancel: () => screens.popModal(),
    onRestart: () => {
      screens.popModal();
      session.clear();
      view.reset();
      hud.reset();
      if (state.current === 'observing') state.go('arranging');
      hud.focusTarget()?.focus({ preventScroll: true });
    },
  });
  const askToRestart = () => screens.pushModal(restartDialog);

  const pictures = { of: portraits.picture.bind(portraits), copyOf: portraits.copy.bind(portraits), turning: portraits.turning.bind(portraits) };
  const hud = createHud(doc, i18n, FLOWERS, pictures, {
    onAdd: (flower, size, color) => void session.add(flower, size, color),
    onUndo: () => void session.undo(),
    onRemove: (stemId) => void session.remove(stemId),
    onRestart: askToRestart,
    onZoom: (direction) => view.zoomStep(direction),
    onFinish: () => state.go('finishing'),
    onMenu: () => state.go('menu'),
  });

  const observe = createObserveScreen(doc, i18n, {
    onKeepArranging: () => state.go('arranging'),
    onRestart: askToRestart,
  });

  session.events.on('changed', (change) => {
    world.syncStems(change.stems);
    hud.update(change);
  });

  state.events.on('changed', ({ to }) => {
    input.setViewEnabled(to === 'arranging' || to === 'finishing' || to === 'observing');
    switch (to) {
      case 'menu':
        screens.setBase(menu);
        break;
      case 'arranging':
        world.setSpin(0);
        hud.setFinishing(false);
        screens.setBase(hud);
        break;
      case 'finishing':
        hud.setFinishing(true);
        void animation.play({ durationMs: FINISH_SPIN_MS, apply: (v) => world.setSpin(v) }).then(() => {
          if (state.current === 'finishing') state.go('observing');
        });
        break;
      case 'observing':
        screens.setBase(observe);
        break;
      default:
        break;
    }
  });

  input.events.on('action', (action) => {
    if (action !== 'back' || screens.handleBack()) return;
    if (state.current === 'arranging' && !hud.closePanel()) state.go('menu');
  });
  input.attach(surface.canvas);

  // --- the central game loop -------------------------------------------------
  const diagnostics = diagnosticsEnabled(window.location.search, isDev) ? new DiagnosticsOverlay(uiRoot) : null;
  loop = new GameLoop(new FixedStepClock(), {
    // Fixed steps: gameplay simulation and anything that must be deterministic.
    update: (dt) => scenes.update(dt),
    render: (_alpha, frameMs) => {
      if (!surface || !quality) return;
      // Real (clamped) frame time: presentation-only animation.
      const seconds = presentationSeconds(frameMs);
      animation.update(seconds);
      view.update(seconds);
      portraits.update(seconds, reducedMotion()); // draws on the same canvas, so it must come before the real picture
      surface.render(scenes.active.scene, rig.camera);
      const changed = quality.onFrame(frameMs, { critical: state.current === 'finishing' });
      if (changed) applyQuality();
      if (diagnostics) {
        diagnostics.onFrame(frameMs);
        const stats = surface.stats();
        diagnostics.show({ backend: surface.backend, profile: quality.profile.id, ...stats });
      }
    },
  });
  doc.addEventListener('visibilitychange', () => {
    if (doc.hidden) {
      loop?.pause();
    } else {
      loop?.resume();
      quality?.restartWarmup(); // frames right after returning from the background are not representative
    }
  });
  surface.setLoop((time) => loop?.tick(time));

  if (i18n.locale === PSEUDO_LOCALE) screens.refreshAll();
  state.go('menu');
}
