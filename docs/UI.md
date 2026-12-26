# UI, menus, HUD and buttons

The UI is game-styled DOM layered over the canvas (`#ui-root`), not a website: warm paper panels, rounded shapes, soft shadows
(`src/ui/styles/ui.css`). Logical CSS properties are used so right-to-left layouts mirror correctly.

## Screens

| Screen | File | Purpose |
| --- | --- | --- |
| Loading | `screens/loadingScreen.ts` | Progress while the renderer and assets start |
| Main menu | `screens/mainMenu.ts` | One primary action (Start arranging), Tablecloth and Settings secondary |
| Tablecloth picker | `screens/tableclothPicker.ts`, wired in `app/tableclothChoice.ts` | Opened from the main menu. A swatch per cloth (`game/items/tablecloths.ts`); the bare wooden bench is the default for everyone. The pick shows on the table at once and is kept in the save (`settings.tablecloth`; older saves read as `none`). Every pattern (blue daisy, cream damask, pink tulip vine) is original artwork painted from code, listed in `game/worlds/workbench/clothPatterns.ts`; the same code paints the cloth on the table and its swatch, at the same scale. To add one, write a `ClothPattern` (see `clothPattern.ts`), add its ID to `tablecloths.ts` and its name to `en.json` |
| HUD | `screens/hud.ts`, `components/flowerPanel.ts`, `components/colorRow.ts`, `components/vaseList.ts` | Three category buttons (Showstoppers, Greenery, Line/secondary flowers) that open a panel of flower pictures at the right, an "In your vase" button that shows the vase list in the side panel (each row can take one stem out), guidance that is read aloud but not shown, height chooser (short, medium, tall; applies to flowers added next), a row of colors for the chosen flower with a turning preview, zoom buttons, Undo, Restart, Finish, and a drag hint until the player first turns the bouquet |
| Observe | `screens/observeScreen.ts` | Result: Keep arranging (primary) or Restart |
| Restart (modal) | `screens/restartDialog.ts` | Asks before the vase is emptied; the safe answer has the focus |
| Settings (modal) | `screens/settingsPanel.ts` | Language, picture quality, reduce motion |
| Error | `screens/errorScreen.ts` | Graphics unavailable, picture paused, generic; always offers Try again |

Not needed yet (add when the mechanic exists): inventory, shop, dialogue, quests, save slots, tutorials/onboarding, victory/failure (there is no failure).

## Rules

- One responsibility per screen. Game state stays outside; screens read events and call callbacks.
- `ScreenManager` holds one base screen plus a stack of modals. Layers beneath a modal are `inert`, focus returns to the previous element when a modal closes, Escape closes the top modal.
- Screens rebuild their text from `I18n` on language change (`Bindings`/`refresh`).

## Button states (`components/gameButton.ts` + CSS)

| State | How |
| --- | --- |
| Idle / hover | default / `:hover` (lift) |
| Keyboard focus | `:focus-visible` outline (3 px) |
| Pressed | `:active` |
| Disabled | `disabled`, reduced opacity |
| Selected | `aria-pressed="true"` |
| Busy | `data-busy="true"` + `aria-busy`; clicks ignored |
| Cooldown | rapid repeat clicks ignored for 250 ms (flower and undo buttons opt out so players can add quickly) |
| Error | not used by any control yet |

Targets are at least 48 px tall. Transitions are 200 ms and disabled by `prefers-reduced-motion`.

## Layout and accessibility

- Safe-area insets padding on `#ui-root`; categories at the top and controls at the bottom so the vase stays visible. Guidance tips are not shown, to keep the screen simple; they stay in a `role="status"` element for screen readers.
- "In your vase" (`vaseList.ts`) is a button at the left that appears with the first stem and shows the total. It opens the list in the same side panel as the flower pictures, so only one panel is ever open. Stems with the same flower, color and height share a row with a count; × takes out the newest of them. Taking a stem out leaves the others where they are: each stem keeps its own `slot` in the vase.
- Undo takes back the last change, whether that was adding a stem or taking one out (`BouquetSession` keeps a history). Restart empties the history too, which is why it asks first.
- The flower panel takes a column at the right; the camera glides the vase into the space left over (`CameraRig.setCovered`). Below 720 px wide the panel takes half the screen and the height and Finish controls keep the full width below it. Escape, Close or the category button closes it, and it closes by itself while finishing.
- Pictures come from the 3D models (`plantPortraits.ts`), taken while the loading screen shows. Each picture shows the color the player gets next.
- The grip on the panel's inner edge (`resizeHandle.ts`) makes it wider or narrower by drag or arrow keys, down to one picture per row.
- Clicking a picture adds a flower with one color at once. If it has more, the first click only chooses it: its picture gets a "+ Add" badge and a row of its colors, with no text, appears at the bottom. Clicking the picture again adds it in the marked color, as often as the player likes. Clicking a color picks it and puts a "+ Add" badge on it; clicking that same color again also adds the flower in it (every further click adds one more). Choosing another flower starts its colors over, so a first color click never adds. The color is remembered for that flower until Restart.
- Pointing at a color (or reaching it with Tab) shows a larger preview that turns all the way around. It appears nowhere else. `PlantPortraits.turning` draws it with the game's own renderer, just before each normal frame. With reduced motion it stays still.
- On landscape screens 900 px and wider, the "Your bouquet is ready" card sits at the side so it never covers the bouquet.
- The canvas has `role="img"` and a translated label. Guidance and the finishing message use `role="status"`; errors use `role="alert"`; the settings dialog uses `aria-modal` and `aria-labelledby`.
- Color is never the only signal: categories and flowers are always named in text. The stem count is not shown but is announced to screen readers.
- Not yet verified: screen-reader walkthroughs, controller input, text scaling beyond browser zoom, contrast audit.

## Player-readable output

Everything shown to players comes from `src/i18n/locales/*.json` as plain language with a next step. Errors say what happened,
that saved bouquets are safe, and what to do. A test (`localeCompleteness.test.ts`) fails if player text contains developer wording
(exceptions, `null`, HTTP codes, hex, TODO). Technical detail goes to the console or the developer overlay (`?debug=1`, never shown by default in production).

## Tests

`tests/integration/screenManager.test.ts` (focus, inert, stacking), `hudFlow.test.ts` (guidance, locking, rapid input),
`tests/e2e/smoke.spec.ts` (settings focus restoration, layout, core loop).
