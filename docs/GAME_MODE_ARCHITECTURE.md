# PLAYVERSE V2 — Universal Game Mode & Engine Architecture

## 1. Engine-Independent Game Registry
Every game in `packages/game-registry` declares:
- `engine`: `"PHASER" | "THREE_JS" | "REACT_THREE_FIBER" | "CUSTOM_CANVAS" | "DOM_GAME"`
- `gameType`: `"ARCADE" | "PUZZLE" | "BOARD" | "RACING" | "SIMULATION" | "STRATEGY" | "SPORTS" | "ACTION" | "EXPLORATION"`
- `supportedModes`: subset of `["SOLO", "VS_AI", "ONLINE", "PRIVATE_ROOM", "LOCAL_MULTIPLAYER"]`
- `supportsSolo`, `supportsAI`, `supportsMultiplayer`, `difficulty`, `estimatedPlayTime`

## 2. Mode Routing (`/play/[slug]`)
1. If `?mode=` is not specified, render the **Universal Game Mode Selector** showing only `game.supportedModes` as interactive cards.
2. Selecting **SOLO** or **VS_AI** or **LOCAL_MULTIPLAYER** launches `SoloGameShell` immediately with zero WebSocket dependency, optional difficulty selector, pause menu, Web Audio SFX, and local/Supabase progression saving.
3. Selecting **ONLINE** opens `SmartMatchmaking` which searches for an open Colyseus room; if none is found within the search window, it offers explicit consent-based **Bot Fallback** (launching `VS_AI` with a clear `AI / BOT` badge).
4. Selecting **PRIVATE_ROOM** opens private room creation / 6-character code join via Colyseus.
