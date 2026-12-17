import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { MatchCompletionPayload } from "@playverse/shared-types";
import { calculateElo } from "@playverse/game-utils";

let adminClient: SupabaseClient | null = null;

export function getSupabaseAdmin(): SupabaseClient | null {
  if (adminClient) return adminClient;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;

  adminClient = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return adminClient;
}

export async function verifySupabaseJwt(token?: string): Promise<{
  userId: string;
  username: string;
  avatarUrl?: string;
} | null> {
  if (!token) return null;
  const supabase = getSupabaseAdmin();
  if (!supabase) return null;

  try {
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser(token);
    if (error || !user) return null;

    const { data: profile } = await supabase
      .from("profiles")
      .select("username, avatar_url, is_banned")
      .eq("id", user.id)
      .maybeSingle();

    if (profile?.is_banned) return null;

    return {
      userId: user.id,
      username: profile?.username ?? user.email?.split("@")[0] ?? "Player",
      avatarUrl: profile?.avatar_url ?? undefined,
    };
  } catch {
    return null;
  }
}

export async function persistMatchResult(payload: MatchCompletionPayload): Promise<void> {
  const supabase = getSupabaseAdmin();
  if (!supabase) return;

  try {
    const { data: matchRow, error: matchErr } = await supabase
      .from("matches")
      .insert({
        game_id: payload.gameId,
        room_id: payload.roomId,
        room_code: payload.roomCode ?? null,
        mode: payload.mode,
        status: "completed",
        winner_id: payload.winnerId ?? null,
        started_at: payload.startedAt,
        completed_at: payload.completedAt,
      })
      .select("id")
      .single();

    if (matchErr || !matchRow) {
      console.error("[Supabase] Failed to insert match:", matchErr?.message);
      return;
    }

    const matchPlayersRows = payload.players.map((p) => ({
      match_id: matchRow.id,
      user_id: p.userId,
      guest_name: p.userId ? null : p.username,
      score: p.score,
      result: p.result,
      rank: p.rank,
    }));

    await supabase.from("match_players").insert(matchPlayersRows);

    // Update leaderboard entries for authenticated players
    const authPlayers = payload.players.filter((p) => p.userId !== null);
    if (authPlayers.length === 2) {
      const [p1, p2] = authPlayers;
      const { data: existing } = await supabase
        .from("leaderboard_entries")
        .select("*")
        .eq("game_id", payload.gameId)
        .in("user_id", [p1.userId!, p2.userId!]);

      const map = new Map<string, { rating: number; score: number; wins: number; losses: number; draws: number }>();
      for (const row of existing ?? []) {
        map.set(row.user_id, row);
      }

      const r1 = map.get(p1.userId!)?.rating ?? 1000;
      const r2 = map.get(p2.userId!)?.rating ?? 1000;
      const score1: 0 | 0.5 | 1 = p1.result === "win" ? 1 : p1.result === "draw" ? 0.5 : 0;
      const { newRatingA, newRatingB } = calculateElo(r1, r2, score1);

      const updates = [
        { p: p1, newRating: newRatingA },
        { p: p2, newRating: newRatingB },
      ];

      for (const { p, newRating } of updates) {
        const prev = map.get(p.userId!);
        await supabase.from("leaderboard_entries").upsert(
          {
            game_id: payload.gameId,
            user_id: p.userId!,
            rating: newRating,
            score: (prev?.score ?? 0) + p.score,
            wins: (prev?.wins ?? 0) + (p.result === "win" ? 1 : 0),
            losses: (prev?.losses ?? 0) + (p.result === "loss" || p.result === "abandoned" ? 1 : 0),
            draws: (prev?.draws ?? 0) + (p.result === "draw" ? 1 : 0),
            updated_at: new Date().toISOString(),
          },
          { onConflict: "game_id,user_id" }
        );
      }
    } else {
      // Multi-player arcade leaderboard update
      for (const p of authPlayers) {
        const { data: prev } = await supabase
          .from("leaderboard_entries")
          .select("*")
          .eq("game_id", payload.gameId)
          .eq("user_id", p.userId!)
          .maybeSingle();

        const ratingDelta = p.result === "win" ? 25 : p.rank === 2 ? 10 : -10;
        await supabase.from("leaderboard_entries").upsert(
          {
            game_id: payload.gameId,
            user_id: p.userId!,
            rating: Math.max(100, (prev?.rating ?? 1000) + ratingDelta),
            score: (prev?.score ?? 0) + p.score,
            wins: (prev?.wins ?? 0) + (p.result === "win" ? 1 : 0),
            losses: (prev?.losses ?? 0) + (p.result === "loss" ? 1 : 0),
            draws: (prev?.draws ?? 0) + (p.result === "draw" ? 1 : 0),
            updated_at: new Date().toISOString(),
          },
          { onConflict: "game_id,user_id" }
        );
      }
    }
  } catch (err) {
    console.error("[Supabase] Match persistence error:", err);
  }
}
