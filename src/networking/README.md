# Networking (intentionally empty)

flora sphere is single-player, so there is no client transport, server transport,
connection state or server-authoritative validation yet. See `docs/NETWORKING.md` for
the plan and for what must be added here if cloud saves or sharing are introduced.

The only shared "protocol" today is the save format in `src/shared/saveSchema.ts`.
