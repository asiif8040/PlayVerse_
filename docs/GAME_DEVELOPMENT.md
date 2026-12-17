# Adding a New Game to PLAYVERSE

PLAYVERSE uses a modular Game Registry + Colyseus `BaseGameRoom` architecture so new games can be added without modifying platform infrastructure.

## 4-Step Guide

1. **Create Pure Rules (Optional/Recommended)**: Add shared validation logic to `packages/game-core/src/<yourGame>.ts`.
2. **Create Authoritative Colyseus Room**: Extend `BaseGameRoom` in `apps/game-server/src/rooms/<YourGame>Room.ts` and register it in `apps/game-server/src/index.ts`.
3. **Register Metadata**: Add your `GameConfig` entry to `packages/game-registry/src/index.ts` and an SVG/PNG thumbnail in `apps/web/public/images/games/`.
4. **Create Client Renderer**: Add `apps/web/src/games/<YourGame>Game.tsx` and wire its `game.id` in `apps/web/src/app/play/[slug]/page.tsx`.
