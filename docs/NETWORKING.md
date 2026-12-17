# Networking and saves

flora sphere is single-player with no multiplayer, accounts, purchases, leaderboards or cloud saves, so there is **no client transport,
server transport, connection state or server-authoritative validation**. `src/networking/` is intentionally empty.

## What exists: the save format

`src/shared/saveSchema.ts` defines the versioned save data: settings (language, quality choice, reduced motion) and saved bouquets
(vase ID plus flower IDs). It contains stable, language-independent IDs only, never display text.

- Parsing is strict (`parseSave`): unknown versions and malformed data are rejected, not guessed at.
- `SaveStore` keeps a copy of unreadable data under `<key>.backup` instead of destroying it, survives blocked or full storage, and reports whether a save succeeded (the settings dialog warns the player if not).
- Tests: `tests/protocol/saveSchema.test.ts`.
- Saved bouquets are not yet written by the game; only settings are saved today.

## If cloud saves or sharing are added later

- Keep trusted state on the server. The client sends IDs; the server validates them against the catalog (known flower and vase IDs, sane stem limits) and never trusts client-computed results.
- Put message schemas in `src/shared` (no private server logic) and the client transport in `src/networking`. Keep the server in a separate package or folder.
- Add a save-version migration for each schema change and keep old-version fixtures in `tests/protocol`.
- Recommended backend when needed: a small Node service (for example Next.js route handlers) with schema validation. No backend is needed before that.
- Tests to add: protocol validation, rejection of tampered payloads, offline and reconnect behavior, save conflict handling.
