# PLAYVERSE — Technical Architecture & Implementation Plan

## 1. System Overview

**PLAYVERSE** is a real-time multiplayer browser gaming platform built with a strict separation between:
- **Persistent Application Data & Auth** (Supabase PostgreSQL + Supabase Auth + Row Level Security)
- **Transient Authoritative Gameplay State** (Colyseus WebSocket Game Server on Node.js + TypeScript)
- **Responsive Web Frontend & Game Canvas** (Next.js App Router + Tailwind CSS v4 + Phaser 3 / React Canvas)

### High-Level Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────────┐
│                          CLIENT (Browser / Mobile)                      │
│  Next.js App Router (React 19, Tailwind v4, Zustand, Framer Motion)     │
│  ┌──────────────────────┐  ┌───────────────────┐  ┌──────────────────┐  │
│  │ Platform UI & Pages  │  │ Game Canvas Host  │  │ Colyseus Client  │  │
│  │ (Catalog, Lobby,     │  │ (Phaser 3 / React │  │ (@colyseus/sdk)  │  │
│  │  Profile, Friends)   │  │  Board Renderers) │  │                  │  │
│  └──────────┬───────────┘  └─────────┬─────────┘  └────────┬─────────┘  │
└─────────────┼────────────────────────┼─────────────────────┼────────────┘
              │ HTTPS / REST           │                     │ WSS (WebSocket)
              ▼                        │                     ▼
┌─────────────────────────┐            │       ┌──────────────────────────┐
│  Next.js Server / API   │            │       │  Colyseus Game Server    │
│  - SSR & Route Handlers │            │       │  (Node.js + TypeScript)  │
│  - Supabase SSR Auth    │            │       │  - Authoritative Rooms   │
│  - Admin RBAC APIs      │            │       │  - JWT Verification      │
└─────────────┬───────────┘            │       │  - Matchmaking & Codes   │
              │                        │       │  - Rate Limiting         │
              │                        │       └────────────┬─────────────┘
              │                        │                    │
              ▼                        ▼                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                        Supabase (PostgreSQL + Auth + Storage)           │
│  - profiles, games, matches, match_players, leaderboard_entries         │
│  - friendships, user_favorites, reports, notifications                  │
│  - Row Level Security (RLS) + Service Role for Server Match Persistence │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## 2. Verified Tech Stack

| Layer | Technology | Notes |
|-------|------------|-------|
| **Monorepo** | `pnpm` workspaces (fallback `npm` workspaces if `pnpm` unavailable) | Clean separation of `apps/*` and `packages/*` |
| **Frontend** | Next.js (App Router), React 19, TypeScript | SSR, Server Actions, Route Handlers |
| **Styling & UI** | Tailwind CSS v4, Lucide Icons, Framer Motion, Zustand | Custom PLAYVERSE dark gaming design system |
| **Game Engine** | Phaser `^3.88.2` (arcade games) + Canvas/SVG (board games) | Lazy-loaded per game module |
| **Multiplayer** | Colyseus (`colyseus`, `@colyseus/schema`, `@colyseus/sdk`) | Authoritative rooms, schema delta sync, reconnection |
| **Chess Rules** | `chess.js` (`^1.4.0`) | Shared server/client legal move & draw validation |
| **Database & Auth** | Supabase (`@supabase/supabase-js`, `@supabase/ssr`) | PostgreSQL, RLS, Email/Password & OAuth |
| **Testing** | Vitest (unit/integration), Playwright (2-browser E2E) | Real WebSocket & multi-session verification |

---

## 3. Monorepo Folder Structure

```text
playverse/
├── apps/
│   ├── web/                          # Next.js App Router frontend
│   │   ├── src/
│   │   │   ├── app/                  # App Router pages & API routes
│   │   │   ├── components/           # UI design system & feature components
│   │   │   ├── games/                # Client-side game renderers (lazy-loaded)
│   │   │   ├── lib/                  # Supabase clients, Colyseus client, utils
│   │   │   └── stores/               # Zustand stores (auth, lobby, sound, UI)
│   │   └── public/                   # Static assets & generated thumbnails
│   └── game-server/                  # Colyseus Node.js authoritative server
│       └── src/
│           ├── rooms/                # BaseGameRoom + per-game rooms
│           ├── schemas/              # @colyseus/schema state definitions
│           ├── services/             # Supabase persistence, JWT auth, rate-limit
│           └── index.ts              # Server bootstrap & health check
├── packages/
│   ├── shared-types/                 # Shared TypeScript interfaces & message types
│   ├── game-registry/                # Standardized game metadata & loader registry
│   ├── game-core/                    # Shared pure game logic (TicTacToe, Connect4, Chess)
│   └── game-utils/                   # Room code generator, ELO/rating calc, validators
├── supabase/
│   └── migrations/                   # PostgreSQL schema, indexes, RLS policies
├── docs/
│   ├── ARCHITECTURE.md
│   ├── GAME_DEVELOPMENT.md
│   ├── API.md
│   └── DEPLOYMENT.md
├── package.json
├── pnpm-workspace.yaml
├── tsconfig.base.json
└── .env.example
```

---

## 4. Technical Risks & Mitigations

1. **Multiplayer Desynchronization & Cheating**
   - *Risk*: Client-side state manipulation or out-of-order messages.
   - *Mitigation*: 100% server-authoritative Colyseus rooms. Clients only send intent (`move`, `input`, `resign`); server validates turn, legality, and bounds, then broadcasts `@colyseus/schema` delta updates.
2. **Disconnections & Tab Reloads**
   - *Risk*: Players accidentally closing tabs or experiencing brief network drops.
   - *Mitigation*: Colyseus `allowReconnection(client, 30)` grace period for active matches, plus client-side reconnection token persistence in `sessionStorage` and a clear Reconnection UI overlay.
3. **Authentication Spoofing on WebSockets**
   - *Risk*: Unauthenticated or spoofed `userId` sent in `onJoin`.
   - *Mitigation*: Server verifies Supabase JWT in `onAuth` (when Supabase is configured) and binds `client.auth.userId` server-side. Guest sessions receive signed/ephemeral guest IDs and cannot submit ranked leaderboard scores.
4. **Database Bottlenecks During Gameplay**
   - *Risk*: Writing every frame/move to PostgreSQL degrades latency.
   - *Mitigation*: Transient gameplay state lives strictly in Colyseus memory. PostgreSQL is only written on match start (`matches` row) and match completion (`matches`, `match_players`, `leaderboard_entries`).
5. **Horizontal Scaling**
   - *Risk*: Single Node.js process limit when scaling to thousands of concurrent rooms.
   - *Mitigation*: Colyseus `RedisPresence` and `RedisDriver` are documented and wired behind `REDIS_URL` so multi-process scaling requires zero room-logic changes.
6. **Rate Limiting & Abuse**
   - *Risk*: Flooded move messages or room-creation spam.
   - *Mitigation*: Per-client sliding-window message rate limiter in `BaseGameRoom` and input schema validation.

---

## 5. Phased Implementation Plan & Milestones

- **Phase 0: Research, Architecture & Database Schema** — Complete architecture doc, PostgreSQL migrations with RLS, folder structure, and phased plan.
- **Phase 1: Monorepo, Design System & Frontend Shell** — Workspace setup, PLAYVERSE dark gaming design tokens, reusable UI components, Home, Explorer, Game Details, and responsive navigation.
- **Phase 2: Supabase Auth & Database Integration** — `@supabase/ssr` setup, login/signup/forgot-password/reset, guest mode handling, profile & game catalog queries.
- **Phase 3: Colyseus Multiplayer Server & Lobby** — `BaseGameRoom` lifecycle (matchmaking, private room codes, passwords, ready state, host controls, chat, disconnect/reconnect, rate limiting, health check).
- **Phase 4: Game 1 — Tic Tac Toe (End-to-End)** — Shared rules in `game-core`, Colyseus room, interactive UI, rematch, result persistence, 2-browser verification.
- **Phase 5: Game 2 & 3 — Connect Four & Chess** — Connect Four gravity/win validation; Chess with `chess.js` legal moves, check/checkmate/draw, timed & untimed modes, move history, resignation.
- **Phase 6: Profiles, Friends & Leaderboards** — Player stats, match history, friend search/requests/invites, global/per-game/weekly/monthly leaderboards.
- **Phase 7: Admin Dashboard** — RBAC-protected admin routes for managing games, categories, users, reports, featured games, and platform metrics.
- **Phase 8: Real-Time Arcade Games** — Phaser 3 Snake Arena & Space Shooter (plus extensible registry for Mini Racing, Checkers, Bomb Arena).
- **Phase 9: Testing, Security & Deployment** — Vitest unit/integration tests, Playwright 2-browser E2E tests, production build verification, `.env.example`, and deployment guides.
