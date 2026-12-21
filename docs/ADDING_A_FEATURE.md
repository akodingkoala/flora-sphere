# Adding a feature

1. **Start from the design.** Does it strengthen a core verb or the "no twists" signature? See the scope rules in `docs/game-design/mechanics-and-core-loop.md`.
2. **Put each piece in its layer** ([ARCHITECTURE.md](ARCHITECTURE.md)): rules and data in `game`, mechanisms in `engine`, screens in `ui`, text in `i18n`, wiring in `app`.
3. **Write the rule first, with tests** (pure code, no Three.js or DOM).
4. **Add text as keys** in `en.json`; no hard-coded strings. Player-facing wording only, with a next step for errors.
5. **Present it:** world changes in `game/worlds`, screens in `ui/screens`. Respect reduced motion and the quality tier.
6. **Run `npm run check`.** Fix the architecture test by moving code, not by loosening the rule.
7. **Update the docs** you affected and add a decision record if you changed a boundary.

## Examples

**A new flower:** add a `FlowerDef` to `game/items/flowerList.ts` (stable `id`, `nameKey`, role, group, shape, `colors` if it has more than one, medium height; short and tall are derived by `stemHeightCm`), add `flower.<name>` to `en.json`, and add a model in `game/worlds/workbench/plants`, registered in `plantLibrary.ts`. Its menu picture is taken from the model automatically. Start from something similar: leafy branches are one line in `branches.ts`, big leaves one entry in `bigLeaves.ts`; everything else combines petals (`petals.ts`) with stems, sprays and spikes (`growth.ts`). For a flower with colors, pick from a palette with exactly that many entries using `pick(PALETTE, variant)`. Keep it under 10,000 triangles and centered on `x = z = 0`, growing up from `y = 0`. The plant tests check every flower at every height and variant.

**A new guidance tip:** add the code to `GUIDANCE_CODES` and logic in `evaluateGuidance` with a test, then add `guidance.<code>` to `en.json`. The locale completeness test fails until the text exists.

**A new screen:** create `ui/screens/<name>.ts` returning a `Screen`, use `Bindings` for text, `createButton` for controls, show it through `ScreenManager`, drive it from a state or event in `app/bootstrap.ts`, and add an integration test for focus and button states.

**A new world or level:** implement `SceneDefinition` in `game/worlds/<name>/`, register it with `SceneManager`, apply the quality profile in `applyProfile`, dispose everything in `dispose`.
