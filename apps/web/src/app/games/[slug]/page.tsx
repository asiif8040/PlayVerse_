import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Play,
  Users,
  Lock,
  Gamepad2,
  Keyboard,
  BookOpen,
  ArrowLeft,
} from "lucide-react";
import { getGameById, getSimilarGames } from "@playverse/game-registry";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { GameCard } from "@/components/games/GameCard";

export default async function GameDetailsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const game = getGameById(slug);
  if (!game) notFound();

  const similar = getSimilarGames(game, 3);
  const playerRange =
    game.minPlayers === game.maxPlayers
      ? `${game.minPlayers} Players`
      : `${game.minPlayers}-${game.maxPlayers} Players`;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-10">
      <Link
        href="/games"
        className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Game Explorer
      </Link>

      {/* Header / Banner */}
      <div className="grid gap-8 lg:grid-cols-12 items-start">
        <div className="lg:col-span-7 overflow-hidden rounded-3xl border border-slate-800 bg-[#0E131F]">
          <img
            src={game.thumbnailUrl}
            alt={game.title}
            className="aspect-video w-full object-cover"
          />
        </div>

        <div className="lg:col-span-5 space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="primary">{game.category}</Badge>
            <Badge variant="secondary">
              <Users className="h-3 w-3" />
              {playerRange}
            </Badge>
            {game.tags.map((t) => (
              <Badge key={t}>{t}</Badge>
            ))}
          </div>

          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              {game.title}
            </h1>
            <p className="mt-3 text-sm sm:text-base text-slate-300 leading-relaxed">
              {game.description}
            </p>
          </div>

          <div className="space-y-2.5 pt-2">
            <Link href={`/play/${game.slug}`} className="block">
              <Button size="lg" variant="primary" className="w-full">
                <Play className="h-5 w-5 fill-current" />
                Play Now (Quick Match / Lobby)
              </Button>
            </Link>
            <div className="grid grid-cols-2 gap-2.5">
              <Link href={`/play/${game.slug}?action=private`} className="block">
                <Button size="md" variant="secondary" className="w-full">
                  <Lock className="h-4 w-4" />
                  Create Private Room
                </Button>
              </Link>
              <Link href="/friends" className="block">
                <Button size="md" variant="outline" className="w-full">
                  <Users className="h-4 w-4" />
                  Invite Friends
                </Button>
              </Link>
            </div>
          </div>

          {/* Available Modes */}
          <div className="rounded-2xl border border-slate-800 bg-[#0E131F] p-4 space-y-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Available Modes
            </h3>
            <div className="space-y-2">
              {game.modes.map((mode) => (
                <div
                  key={mode.id}
                  className="flex items-center justify-between rounded-xl bg-[#151C2C]/70 px-3 py-2"
                >
                  <div>
                    <p className="text-sm font-medium text-white">{mode.label}</p>
                    <p className="text-xs text-slate-400">{mode.description}</p>
                  </div>
                  <Gamepad2 className="h-4 w-4 text-blue-400" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Instructions & Controls */}
      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BookOpen className="h-5 w-5 text-blue-400" />
              How to Play
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ol className="space-y-2.5 text-sm text-slate-300 list-decimal list-inside">
              {game.instructions.map((step, i) => (
                <li key={i} className="leading-relaxed">
                  {step}
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Keyboard className="h-5 w-5 text-violet-400" />
              Controls
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {game.controls.map((ctrl, i) => (
              <div
                key={i}
                className="flex items-center justify-between rounded-xl bg-[#151C2C]/60 px-3.5 py-2.5"
              >
                <span className="text-sm text-slate-300">{ctrl.action}</span>
                <kbd className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs font-mono text-blue-300">
                  {ctrl.key}
                </kbd>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Similar Games */}
      {similar.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-xl font-bold text-white">Similar Games</h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {similar.map((g) => (
              <GameCard key={g.id} game={g} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
