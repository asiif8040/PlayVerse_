# PLAYVERSE Deployment Guide

## 1. Database (Supabase)
1. Create a Supabase project.
2. Run `supabase/migrations/0001_initial_schema.sql` in the SQL Editor.
3. Run `supabase/seed.sql` to populate the `games` table.
4. Copy Project URL, Anon Key, and Service Role Key.

## 2. Multiplayer Game Server (`apps/game-server`)
Deploy to a persistent Node.js host (Colyseus Cloud, Railway, Render, or Fly.io):
- Build command: `npm run build`
- Start command: `npm --workspace=@playverse/game-server run start`
- Required env vars: `PORT`, `CORS_ORIGIN`, `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`
- Optional scaling: set `REDIS_URL` when running multiple Node.js instances.

## 3. Frontend (`apps/web`)
Deploy to Vercel:
- Root Directory: `apps/web` (or monorepo root with `npm --workspace=@playverse/web run build`)
- Required env vars:
  - `NEXT_PUBLIC_COLYSEUS_URL` (`wss://your-game-server.example.com`)
  - `NEXT_PUBLIC_COLYSEUS_HTTP_URL` (`https://your-game-server.example.com`)
  - `NEXT_PUBLIC_SUPABASE_URL`
  - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
