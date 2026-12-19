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
  const games = getPublishedGames().filter((g) => g.supportsMultiplayer);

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

    if (selectedGame !== "all") query = query.eq("game_id", selectedGame);
    if (period === "weekly") {
      query = query.gte("updated_at", new Date(Date.now() - 7 * 86400_000).toISOString());
    } else if (period === "monthly") {
      query = query.gte("updated_at", new Date(Date.now() - 30 * 86400_000).toISOString());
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
          <h1 className="text-2xl font-semibold tracking-tight text-[#171717]">
            Leaderboard
          </h1>
          <p className="mt-1 text-sm text-[#737373]">
            Server-verified rankings from completed online multiplayer matches.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {["all", "weekly", "monthly"].map((p) => (
            <Link
              key={p}
              href={`/leaderboard?game=${selectedGame}&period=${p}`}
              className={`rounded-full px-3.5 py-1 text-xs font-medium border transition-colors ${
                period === p
                  ? "border-[#171717] bg-[#171717] text-white"
                  : "border-[#E7E5E4] bg-white text-[#737373] hover:text-[#171717]"
              }`}
            >
              {p === "all" ? "All Time" : p === "weekly" ? "Weekly" : "Monthly"}
            </Link>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5 border-b border-[#E7E5E4] pb-4">
        <Link
          href={`/leaderboard?game=all&period=${period}`}
          className={`rounded-lg px-3 py-1.5 text-xs font-medium border ${
            selectedGame === "all"
              ? "border-[#171717] bg-[#F7F7F5] text-[#171717]"
              : "border-[#E7E5E4] bg-white text-[#737373] hover:text-[#171717]"
          }`}
        >
          All Games
        </Link>
        {games.map((g) => (
          <Link
            key={g.id}
            href={`/leaderboard?game=${g.id}&period=${period}`}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium border ${
              selectedGame === g.id
                ? "border-[#171717] bg-[#F7F7F5] text-[#171717]"
                : "border-[#E7E5E4] bg-white text-[#737373] hover:text-[#171717]"
            }`}
          >
            {g.title}
          </Link>
        ))}
      </div>

      {rows.length === 0 ? (
        <EmptyState
          icon={<Trophy className="h-5 w-5" />}
          title="No leaderboard entries yet"
          description="Complete online multiplayer matches to appear on the leaderboard."
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-[#E7E5E4] bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#E7E5E4] bg-[#FAFAF9] text-xs uppercase text-[#737373]">
              <tr>
                <th className="px-4 py-3 font-medium">Rank</th>
                <th className="px-4 py-3 font-medium">Player</th>
                <th className="px-4 py-3 font-medium">Game</th>
                <th className="px-4 py-3 font-medium">Wins</th>
                <th className="px-4 py-3 font-medium">Score</th>
                <th className="px-4 py-3 font-medium text-right">Rating</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E7E5E4]">
              {rows.map((r, i) => (
                <tr key={r.id} className="hover:bg-[#FAFAF9] transition-colors">
                  <td className="px-4 py-3 font-mono text-xs text-[#737373]">
                    #{(page - 1) * pageSize + i + 1}
                  </td>
                  <td className="px-4 py-3">
                    <Link href={`/profile/${r.user_id}`} className="font-medium text-[#171717] hover:underline">
                      {r.username}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-xs text-[#737373]">{r.game_id}</td>
                  <td className="px-4 py-3 text-xs font-medium text-[#171717]">{r.wins}</td>
                  <td className="px-4 py-3 font-mono text-xs text-[#737373]">{r.score}</td>
                  <td className="px-4 py-3 text-right">
                    <Badge>{r.rating} ELO</Badge>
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
