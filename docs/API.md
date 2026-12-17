# PLAYVERSE API & WebSocket Reference

## Game Server HTTP Endpoints (`apps/game-server`)
- `GET /health` — Service health check (`{ status: "ok", service: "playverse-game-server" }`)
- `GET /api/rooms/by-code/:code` — Resolves a 6-character room invite code to a Colyseus `roomId`
- `GET /api/stats/online` — Returns live connected client counts per `gameId`

## Colyseus Room Messages (`BaseGameRoom`)
- Client → Server:
  - `toggle_ready` — Toggle ready status in waiting phase
  - `start_game` — Host starts match once `players.size >= minPlayers`
  - `chat` (`{ text: string }`) — Rate-limited room chat
  - `rematch` — Vote to start a rematch after `phase === "finished"`
  - `resign` — Concede an active match

## Next.js API Routes (`apps/web`)
- `GET /auth/callback` — Supabase PKCE OAuth callback
- `POST /api/admin` — RBAC-verified admin mutations (`role === 'admin'` required)
