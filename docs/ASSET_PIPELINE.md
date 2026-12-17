# Asset pipeline

Status: the bootstrap draws everything from code. The manifest is empty and the loader is in place, so real art arrives without changing game code.

## Manifest and loader

- `src/assets/manifest.ts` lists assets: `id` (stable), `kind` (`texture | model | audio | video | json`), `url`, `preload`.
- `AssetLoader` (`src/assets/loaders/assetLoader.ts`) loads entries asynchronously, caches by ID, reports progress (the loading screen shows it), reports which asset failed (`AssetLoadError`), and disposes explicitly (`registerDisposer`, `unload`, `dispose`).
- Loaders per kind are registered by `src/app`, so the loader has no rendering dependency. Add a loader there when the first asset of a kind appears.
- Files served as-is go in `public/assets/<kind>/`.

## Rules for real assets (to be refined with the first assets)

- **Models:** glTF/GLB. Visual meshes are separate from collision proxies (see [MOTION_AND_COLLISION.md](MOTION_AND_COLLISION.md)). Share geometry and materials between stems of the same flower. Compress meshes only when measured worthwhile.
- **Textures:** KTX2/Basis for large textures with per-quality-tier variants; plain PNG/WebP for small UI art. Power of two where mipmapping matters.
- **UI art:** icons, panels, input glyphs, fonts and every button state are reusable assets, not one-off images.
- **Audio:** not loaded until the first cue exists. Proposed cue families (not yet created): soft button tap, stem placed, undo, finishing chime and "flower food" sparkle during the spin, gentle room-tone loop. Unlock audio on the first player gesture (`AudioService.unlock`).
- **Disposal:** anything created from an asset is disposed when its scene or screen goes away.
- **Naming:** lowercase kebab-case IDs, e.g. `flower-rose-head`, `vase-cylinder`, `ui-button-primary`.

## Adding an asset

1. Put the file under `public/assets/...`.
2. Add an entry to `ASSET_MANIFEST`.
3. Register a loader for its kind in `bootstrap.ts` if none exists, and read it with `assets.get(id)`.
4. Add a test with a fake loader if you add loader logic (`tests/unit/assetLoader.test.ts` shows the pattern).
5. Record size, format and budget notes in this file.
