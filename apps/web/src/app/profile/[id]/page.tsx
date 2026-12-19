import Link from "next/link";
import { Trophy, Award, Calendar, Gamepad2, Heart, History } from "lucide-react";
import { createServerSupabase } from "@/lib/supabase/server";
import { getGameById } from "@playverse/game-registry";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export default async function ProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createServerSupabase();

  if (!supabase) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <EmptyState
          icon={<Gamepad2 className="h-5 w-5" />}
          title="Profiles require Supabase"
          description="Configure Supabase to view persistent player profiles and match history."
          action={
            <Link href="/games">
              <Button variant="primary">Explore Games</Button>
            </Link>
          }
        />
      </div>
    );
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (!profile) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <EmptyState
          icon={<Gamepad2 className="h-5 w-5" />}
          title="Player not found"
          description="This player profile does not exist."
        />
      </div>
    );
  }

  const [{ data: matchRows }, { data: favRows }] = await Promise.all([
    supabase
      .from("match_players")
      .select("score, result, rank, created_at, matches(game_id, mode, completed_at)")
      .eq("user_id", id)
      .order("created_at", { ascending: false })
      .limit(20),
    supabase.from("user_favorites").select("game_id").eq("user_id", id),
  ]);

  const matches = matchRows ?? [];
  const totalMatches = matches.length;
  const wins = matches.filter((m) => m.result === "win").length;
  const losses = matches.filter((m) => m.result === "loss" || m.result === "abandoned").length;
  const winRate = totalMatches > 0 ? Math.round((wins / totalMatches) * 100) : 0;

  const achievements = [
    { label: "First Match", unlocked: totalMatches >= 1 },
    { label: "First Victory", unlocked: wins >= 1 },
    { label: "Veteran (10+ Matches)", unlocked: totalMatches >= 10 },
    { label: "Champion (5+ Wins)", unlocked: wins >= 5 },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 space-y-8">
      <div className="rounded-2xl border border-[#E7E5E4] bg-[#FAFAF9] p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#171717] text-2xl font-semibold text-white">
            {profile.username[0]?.toUpperCase() ?? "P"}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-semibold text-[#171717]">{profile.username}</h1>
              <Badge>{profile.role}</Badge>
            </div>
            <p className="mt-1 flex items-center gap-1.5 text-xs text-[#737373]">
              <Calendar className="h-3.5 w-3.5" />
              Joined {new Date(profile.created_at).toLocaleDateString()}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-4 gap-2.5 w-full sm:w-auto">
          <StatBox label="Matches" value={totalMatches} />
          <StatBox label="Wins" value={wins} />
          <StatBox label="Losses" value={losses} />
          <StatBox label="Win %" value={`${winRate}%`} />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <History className="h-4 w-4 text-[#737373]" />
              Recent Match History
            </CardTitle>
          </CardHeader>
          <CardContent>
            {matches.length === 0 ? (
              <p className="text-sm text-[#737373] py-6 text-center">
                No completed matches recorded yet.
              </p>
            ) : (
              <div className="space-y-2">
                {matches.map((m: Record<string, unknown>, idx: number) => {
                  const matchMeta = m.matches as { game_id?: string; mode?: string } | null;
                  const game = matchMeta?.game_id ? getGameById(matchMeta.game_id) : undefined;
                  const res = String(m.result);
                  return (
                    <div
                      key={idx}
                      className="flex items-center justify-between rounded-xl border border-[#E7E5E4] bg-white px-4 py-3"
                    >
                      <div>
                        <p className="text-sm font-medium text-[#171717]">
                          {game?.title ?? matchMeta?.game_id ?? "Match"}
                        </p>
                        <p className="text-xs text-[#737373]">
                          {matchMeta?.mode ?? "standard"} ·{" "}
                          {new Date(String(m.created_at)).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-xs font-mono text-[#737373]">
                          {Number(m.score ?? 0)} pts
                        </span>
                        <Badge
                          variant={
                            res === "win" ? "success" : res === "draw" ? "warning" : "danger"
                          }
                        >
                          {res.toUpperCase()}
                        </Badge>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        <div className="lg:col-span-4 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm">
                <Award className="h-4 w-4 text-[#737373]" />
                Achievements
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {achievements.map((a) => (
                <div
                  key={a.label}
                  className={`flex items-center justify-between rounded-xl px-3 py-2 text-xs border ${
                    a.unlocked
                      ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                      : "border-[#E7E5E4] bg-[#FAFAF9] text-[#737373]"
                  }`}
                >
                  <span>{a.label}</span>
                  <Trophy className="h-3.5 w-3.5" />
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm">
                <Heart className="h-4 w-4 text-[#737373]" />
                Favorites
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-1.5">
              {(favRows ?? []).length === 0 ? (
                <p className="text-xs text-[#737373]">No favorite games yet.</p>
              ) : (
                (favRows ?? []).map((f: { game_id: string }) => {
                  const g = getGameById(f.game_id);
                  if (!g) return null;
                  return (
                    <Link
                      key={g.id}
                      href={`/games/${g.slug}`}
                      className="block rounded-lg border border-[#E7E5E4] bg-white px-3 py-2 text-xs font-medium text-[#171717] hover:bg-[#FAFAF9]"
                    >
                      {g.title}
                    </Link>
                  );
                })
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function StatBox({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-xl border border-[#E7E5E4] bg-white px-3.5 py-2.5 text-center">
      <p className="text-base font-semibold text-[#171717]">{value}</p>
      <p className="text-[11px] text-[#737373]">{label}</p>
    </div>
  );
}
