import Link from "next/link";
import { Trophy } from "lucide-react";
import { createServerSupabase } from "@/lib/supabase/server";
import { getPublishedGames } from "@playverse/game-registry";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";

export const dynamic = "force-dynamic";

export default async function LeaderboardPage({
  searchParams,
}: {
  searchParams: Promise<{ game?: string; period?: string; page?: string }>;
}) {
  const sp = await searchParams;
  const selectedGame = sp.game ?? "all";
  const period = sp.period ?? "all";
  const page = Math.max(1, Number(sp.page ?? 1));
  const pageSize = 20;
  const games = getPublishedGames();

  const supabase = await createServerSupabase();
  let rows: Array<{
    id: string;
    user_id: string;
    game_id: string;
    username: string;
    rating: number;
    score: number;
    wins: number;
    losses: number;
  }> = [];

  if (supabase) {
    let query = supabase
      .from("leaderboard_entries")
      .select("id, user_id, game_id, rating, score, wins, losses, updated_at, profiles(username)")
      .order("rating", { ascending: false })
      .range((page - 1) * pageSize, page * pageSize - 1);

    if (selectedGame !== "all") {
      query = query.eq("game_id", selectedGame);
    }
    if (period === "weekly") {
      const since = new Date(Date.now() - 7 * 86400_000).toISOString();
      query = query.gte("updated_at", since);
    } else if (period === "monthly") {
      const since = new Date(Date.now() - 30 * 86400_000).toISOString();
      query = query.gte("updated_at", since);
    }

    const { data } = await query;
    if (data) {
      rows = data.map((r: Record<string, unknown>) => {
        const prof = r.profiles as { username?: string } | null;
        return {
          id: String(r.id),
          user_id: String(r.user_id),
          game_id: String(r.game_id),
          username: prof?.username ?? "Player",
          rating: Number(r.rating ?? 1000),
          score: Number(r.score ?? 0),
          wins: Number(r.wins ?? 0),
          losses: Number(r.losses ?? 0),
        };
      });
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2.5 text-3xl font-bold text-white">
            <Trophy className="h-7 w-7 text-amber-400" />
            Global Leaderboards
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Server-verified rankings updated after every completed multiplayer match.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {["all", "weekly", "monthly"].map((p) => (
            <Link
              key={p}
              href={`/leaderboard?game=${selectedGame}&period=${p}`}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium border transition-colors ${
                period === p
                  ? "border-blue-500 bg-blue-500/20 text-blue-200"
                  : "border-slate-800 bg-[#0E131F] text-slate-400 hover:text-white"
              }`}
            >
              {p === "all" ? "All Time" : p === "weekly" ? "Weekly" : "Monthly"}
            </Link>
          ))}
        </div>
      </div>

      {/* Game filter tabs */}
      <div className="flex flex-wrap gap-2">
        <Link
          href={`/leaderboard?game=all&period=${period}`}
          className={`rounded-xl px-3.5 py-1.5 text-xs font-medium border ${
            selectedGame === "all"
              ? "border-violet-500 bg-violet-500/20 text-violet-200"
              : "border-slate-800 bg-[#0E131F] text-slate-400 hover:text-white"
          }`}
        >
          All Games
        </Link>
        {games.map((g) => (
          <Link
            key={g.id}
            href={`/leaderboard?game=${g.id}&period=${period}`}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-medium border ${
              selectedGame === g.id
                ? "border-violet-500 bg-violet-500/20 text-violet-200"
                : "border-slate-800 bg-[#0E131F] text-slate-400 hover:text-white"
            }`}
          >
            {g.title}
          </Link>
        ))}
      </div>

      {rows.length === 0 ? (
        <EmptyState
          icon={<Trophy className="h-6 w-6" />}
          title="No leaderboard entries yet"
          description="Complete ranked multiplayer matches to appear on the leaderboard."
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-800 bg-[#0E131F]">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-800 bg-[#151C2C]/70 text-xs uppercase text-slate-400">
              <tr>
                <th className="px-4 py-3">Rank</th>
                <th className="px-4 py-3">Player</th>
                <th className="px-4 py-3">Game</th>
                <th className="px-4 py-3">Wins</th>
                <th className="px-4 py-3">Score</th>
                <th className="px-4 py-3 text-right">Rating</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {rows.map((r, i) => (
                <tr key={r.id} className="hover:bg-slate-800/30 transition-colors">
                  <td className="px-4 py-3 font-mono text-slate-300">
                    #{(page - 1) * pageSize + i + 1}
                  </td>
                  <td className="px-4 py-3">
                    <Link
                      href={`/profile/${r.user_id}`}
                      className="font-medium text-white hover:text-blue-400"
                    >
                      {r.username}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-slate-400">{r.game_id}</td>
                  <td className="px-4 py-3 text-emerald-400 font-medium">{r.wins}</td>
                  <td className="px-4 py-3 font-mono text-slate-300">{r.score}</td>
                  <td className="px-4 py-3 text-right">
                    <Badge variant="primary">{r.rating} ELO</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
