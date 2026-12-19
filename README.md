# flora sphere

Never made a "game" like this before and I was trying to think of it as a "game" but I eventually realized it's just a cozy sandbox style game. I learned about different game genres and learned things like "point and click" and other terms to describe different games.  Florasphere is a bouquet simulator. Instead of buying flowers in real life and imagining what the flowers will look like with each other you can tinker with flowers, fillers, greenery and vases together on a
workbench *before* you buy them, with some tips I gathered from researching about professional bouquet making for weddings and social events on various blogs! (I will credit all the inspiring women below)

blogs I read which helped me learned about the components of a bouquet:

https://www.steviestorck.com/blog/2022/5/4/a-modern-guide-to-floral-arranging

https://christinecovinoblog.com/how-to-arrange-bouquets-like-a-pro-tips/

and also some websites which taught me about soem new fillers and greens I didn't know the names of:
https://www.bloomsbythebox.com/secondary-usage/?srsltid=AY6E963-jfi921owi91vhx7SuztL7yjDpS-yQxpA0xATcyDQ2Vzj8_ZL

https://flowermoxie.com/collections/green-flowers-foliage?srsltid=AY6E963p9kUOHvetRSfixzSIkHXFmQB5dRvUCfpcAmdoPdZW5sSxwyt9



Design source of truth: [docs/game-design/mechanics-and-core-loop.md](docs/game-design/mechanics-and-core-loop.md).


#frame
```
src/
  app/          composition root (wiring only)
  engine/       reusable systems: renderer, camera, scene, input, time/loop, animation, audio, quality, debug
  game/         flowerCatalog, bouquet rules, state machine, session, workbench world
  assets/       manifest + async loader
  ui/           screens, components, styles (game-styled DOM UI)
  i18n/         message formatter, service, locales/
  persistence/  versioned save store
  shared/       save format shared by client and any future backend
  networking/   intentionally empty (single-player)
tests/          unit, integration, protocol (save format), e2e
docs/           architecture and decisions
```

## Documentation

- [Architecture and dependency rules](docs/ARCHITECTURE.md)
- [Game loop and states](docs/GAME_LOOP.md)
- [Movement, animation and collision](docs/MOTION_AND_COLLISION.md)
- [UI, menus and buttons](docs/UI.md)
- [Localization](docs/LOCALIZATION.md)
- [Rendering, quality tiers and performance](docs/RENDERING.md)
- [Asset pipeline](docs/ASSET_PIPELINE.md)
- [Networking and saves](docs/NETWORKING.md)
- [Adding a feature](docs/ADDING_A_FEATURE.md)
- [Instructions for AI agents](docs/AI_INSTRUCTIONS.md)
- [Decision records](docs/decisions/)

## License

AGPL-3.0, see [LICENSE](LICENSE).