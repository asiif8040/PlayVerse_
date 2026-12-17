import Link from "next/link";
import {
  Sparkles,
  Gamepad2,
  Flame,
  Users,
  Trophy,
  Clock,
  ArrowRight,
  Zap,
  Box,
  Cpu,
  Bot,
  User,
} from "lucide-react";
import {
  getPublishedGames,
  getGamesByMode,
  GAME_CATEGORIES,
} from "@playverse/game-registry";
import { GameCard } from "@/components/games/GameCard";
import { ContinuePlayingSection } from "@/components/home/ContinuePlayingSection";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { createServerSupabase } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const games = getPublishedGames();
  const featuredGames = games.filter((g) => g.isFeatured);
  const games3D = games.filter((g) => g.engine === "THREE_JS");
  const simGames = games.filter((g) => g.gameType === "SIMULATION");
  const soloGames = getGamesByMode("SOLO");
  const botGames = getGamesByMode("VS_AI");
  const multiplayerGames = getGamesByMode("ONLINE");
  const trendingGames = games.filter((g) => g.isTrending);
  const newGames = games.filter((g) => g.isNew);
  const heroGame = featuredGames[0] ?? games[0];

  let topPlayers: Array<{
    user_id: string;
    username: string;
    rating: number;
    wins: number;
  }> = [];

  try {
    const supabase = await createServerSupabase();
    if (supabase) {
      const { data } = await supabase
        .from("leaderboard_entries")
        .select("user_id, rating, wins, profiles(username)")
        .order("rating", { ascending: false })
        .limit(5);

      if (data) {
        topPlayers = data.map((row: Record<string, unknown>) => {
          const prof = row.profiles as { username?: string } | null;
          return {
            user_id: String(row.user_id),
            username: prof?.username ?? "Player",
            rating: Number(row.rating ?? 1000),
            wins: Number(row.wins ?? 0),
          };
        });
      }
    }
  } catch {
    // Gracefully fallback
  }

  return (
    <div className="space-y-14 pb-20 sm:pb-12">
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-800/80 pv-hero-grid">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:py-16">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7 space-y-5">
              <Badge variant="primary" className="px-3 py-1">
                <Sparkles className="h-3.5 w-3.5" />
                Solo • AI Bots • Online Multiplayer • 3D • Simulations
              </Badge>
              <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl leading-[1.08]">
                Play Together.{" "}
                <span className="bg-gradient-to-r from-blue-400 via-cyan-300 to-violet-400 bg-clip-text text-transparent">
                  Compete Everywhere.
                </span>
              </h1>
              <p className="max-w-xl text-base text-slate-300 leading-relaxed">
                Jump instantly into {games.length} browser games across 3D worlds, living
                simulations, brain-teasing puzzles, AI challenges, and real-time Colyseus
                multiplayer arenas.
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link href="/games">
                  <Button size="lg" variant="primary">
                    <Gamepad2 className="h-5 w-5" />
                    Explore All Games
                  </Button>
                </Link>
                <Link href="/games?category=3D%20Games">
                  <Button size="lg" variant="secondary">
                    <Box className="h-5 w-5 text-cyan-400" />
                    3D Worlds
                  </Button>
                </Link>
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                {GAME_CATEGORIES.slice(0, 8).map((cat) => (
                  <Link
                    key={cat}
                    href={`/games?category=${encodeURIComponent(cat)}`}
                    className="rounded-full border border-slate-800 bg-[#0E131F]/80 px-3 py-1 text-xs font-medium text-slate-300 hover:border-blue-500/50 hover:text-white transition-colors"
                  >
                    {cat}
                  </Link>
                ))}
              </div>
            </div>

            {heroGame && (
              <div className="lg:col-span-5">
                <div className="pv-glass rounded-3xl p-4 shadow-2xl shadow-blue-950/30">
                  <div className="relative aspect-video overflow-hidden rounded-2xl bg-slate-900">
                    <img
                      src={heroGame.thumbnailUrl}
                      alt={heroGame.title}
                      className="h-full w-full object-cover"
                    />
                    <div className="absolute top-3 left-3">
                      <Badge variant="secondary">Featured Spotlight</Badge>
                    </div>
                  </div>
                  <div className="mt-4 flex items-center justify-between gap-4 px-1">
                    <div>
                      <h2 className="text-lg font-bold text-white">{heroGame.title}</h2>
                      <p className="text-xs text-slate-400 mt-0.5">{heroGame.tagline}</p>
                    </div>
                    <Link href={`/play/${heroGame.slug}`}>
                      <Button size="sm" variant="primary">
                        <Zap className="h-4 w-4" />
                        Play
                      </Button>
                    </Link>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 space-y-14">
        <ContinuePlayingSection />

        {/* 3D Games */}
        <section>
          <SectionHeader
            icon={<Box className="h-5 w-5 text-cyan-400" />}
            title="3D Games (Three.js)"
            href="/games?category=3D%20Games"
          />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {games3D.map((g) => (
              <GameCard key={g.id} game={g} />
            ))}
          </div>
        </section>

        {/* Simulation Games */}
        <section>
          <SectionHeader
            icon={<Cpu className="h-5 w-5 text-emerald-400" />}
            title="Simulation Games"
            href="/games?category=Simulation"
          />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {simGames.map((g) => (
              <GameCard key={g.id} game={g} />
            ))}
          </div>
        </section>

        {/* Solo & Puzzle */}
        <section>
          <SectionHeader
            icon={<User className="h-5 w-5 text-blue-400" />}
            title="Solo Games (Instant Play)"
            href="/games?mode=SOLO"
          />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {soloGames.slice(0, 4).map((g) => (
              <GameCard key={g.id} game={g} />
            ))}
          </div>
        </section>

        {/* Play With Bots */}
        <section>
          <SectionHeader
            icon={<Bot className="h-5 w-5 text-violet-400" />}
            title="Play With AI Bots"
            href="/games?mode=VS_AI"
          />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {botGames.map((g) => (
              <GameCard key={g.id} game={g} />
            ))}
          </div>
        </section>

        {/* Online Multiplayer + Top Players */}
        <section className="grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-8 space-y-5">
            <SectionHeader
              icon={<Users className="h-5 w-5 text-blue-400" />}
              title="Online Multiplayer"
              href="/games?mode=ONLINE"
            />
            <div className="grid gap-5 sm:grid-cols-2">
              {multiplayerGames.slice(0, 4).map((g) => (
                <GameCard key={g.id} game={g} />
              ))}
            </div>
          </div>

          <div className="lg:col-span-4 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-xl font-bold text-white">
                <Trophy className="h-5 w-5 text-amber-400" />
                Top Players
              </h2>
              <Link href="/leaderboard" className="text-xs font-medium text-blue-400">
                Full Ladder
              </Link>
            </div>
            <div className="rounded-2xl border border-slate-800/80 bg-[#0E131F] p-4 space-y-3">
              {topPlayers.length > 0 ? (
                topPlayers.map((player, idx) => (
                  <Link
                    key={player.user_id}
                    href={`/profile/${player.user_id}`}
                    className="flex items-center justify-between rounded-xl bg-[#151C2C]/60 px-3.5 py-2.5 hover:bg-[#151C2C]"
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-800 text-xs font-bold text-slate-200">
                        #{idx + 1}
                      </span>
                      <div>
                        <p className="text-sm font-medium text-white">{player.username}</p>
                        <p className="text-[11px] text-slate-400">{player.wins} wins</p>
                      </div>
                    </div>
                    <Badge variant="primary">{player.rating} ELO</Badge>
                  </Link>
                ))
              ) : (
                <div className="py-8 text-center">
                  <Trophy className="mx-auto h-8 w-8 text-slate-600 mb-2" />
                  <p className="text-sm font-medium text-slate-300">Ranked Season Ready</p>
                  <p className="text-xs text-slate-500 mt-1">
                    Complete online multiplayer matches to claim the #1 spot.
                  </p>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Trending & New Releases */}
        <section>
          <SectionHeader
            icon={<Flame className="h-5 w-5 text-amber-400" />}
            title="Trending & Recently Added"
            href="/games?sort=newest"
          />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {(newGames.length > 0 ? newGames : trendingGames).slice(0, 4).map((g) => (
              <GameCard key={g.id} game={g} />
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

function SectionHeader({
  icon,
  title,
  href,
}: {
  icon: React.ReactNode;
  title: string;
  href: string;
}) {
  return (
    <div className="mb-5 flex items-center justify-between">
      <h2 className="flex items-center gap-2.5 text-xl font-bold tracking-tight text-white">
        {icon}
        {title}
      </h2>
      <Link
        href={href}
        className="flex items-center gap-1 text-xs font-medium text-blue-400 hover:text-blue-300"
      >
        View all
        <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    </div>
  );
}
