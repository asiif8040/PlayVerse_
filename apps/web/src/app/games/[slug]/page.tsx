import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  User,
  Bot,
  Globe,
  Lock,
  Users,
} from "lucide-react";
import { getGameById, getSimilarGames } from "@playverse/game-registry";
import type { PlayMode } from "@playverse/shared-types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { GameCard } from "@/components/games/GameCard";

const MODE_LABELS: Record<PlayMode, { label: string; desc: string; icon: typeof User }> = {
  SOLO: { label: "Solo", desc: "Play at your own pace", icon: User },
  VS_AI: { label: "Play Against AI", desc: "Challenge smart bots", icon: Bot },
  ONLINE: { label: "Online Multiplayer", desc: "Match with players online", icon: Globe },
  PRIVATE_ROOM: { label: "Private Room", desc: "Invite friends with a code", icon: Lock },
  LOCAL_MULTIPLAYER: { label: "Local 2-Player", desc: "Pass-and-play on one device", icon: Users },
};

export default async function GameDetailsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const game = getGameById(slug);
  if (!game) notFound();

  const similar = getSimilarGames(game, 3);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 space-y-10">
      <Link
        href="/games"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#737373] hover:text-[#171717] transition-colors"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Explore
      </Link>

      {/* Top Layout */}
      <div className="grid gap-8 lg:grid-cols-12 items-start">
        <div className="lg:col-span-7 overflow-hidden rounded-2xl border border-[#E7E5E4] bg-[#F7F7F5]">
          <img
            src={game.thumbnailUrl}
            alt={game.title}
            className="aspect-video w-full object-cover"
          />
        </div>

        <div className="lg:col-span-5 space-y-5">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge>{game.category}</Badge>
            <Badge>{game.engine === "THREE_JS" ? "3D" : "2D"}</Badge>
            <Badge>{game.difficulty}</Badge>
            <Badge>{game.estimatedPlayTime}</Badge>
          </div>

          <div>
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#171717]">
              {game.title}
            </h1>
            <p className="mt-2.5 text-sm text-[#737373] leading-relaxed">
              {game.description}
            </p>
          </div>

          {/* Supported Modes */}
          <div className="space-y-2">
            <p className="text-xs font-medium uppercase tracking-wider text-[#737373]">
              Select Mode
            </p>
            <div className="grid grid-cols-2 gap-2">
              {game.supportedModes.map((m) => {
                const info = MODE_LABELS[m];
                const Icon = info.icon;
                return (
                  <Link
                    key={m}
                    href={`/play/${game.slug}?mode=${m}`}
                    className="flex items-start gap-2.5 rounded-xl border border-[#E7E5E4] bg-white p-3 hover:border-[#171717] hover:bg-[#FAFAF9] transition-colors"
                  >
                    <Icon className="h-4 w-4 text-[#171717] shrink-0 mt-0.5" />
                    <div>
                      <p className="text-xs font-semibold text-[#171717]">{info.label}</p>
                      <p className="text-[11px] text-[#737373]">{info.desc}</p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>

          <Link href={`/play/${game.slug}`} className="block pt-1">
            <Button size="lg" variant="primary" className="w-full">
              Play {game.title}
            </Button>
          </Link>
        </div>
      </div>

      {/* Instructions & Controls */}
      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>How to Play</CardTitle>
          </CardHeader>
          <CardContent>
            <ol className="space-y-2 text-sm text-[#525252] list-decimal list-inside">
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
            <CardTitle>Controls</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {game.controls.map((ctrl, i) => (
              <div
                key={i}
                className="flex items-center justify-between rounded-xl bg-[#FAFAF9] border border-[#E7E5E4] px-3.5 py-2.5"
              >
                <span className="text-sm text-[#525252]">{ctrl.action}</span>
                <kbd className="rounded-md border border-[#E7E5E4] bg-white px-2 py-0.5 text-xs font-mono text-[#171717]">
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
          <h2 className="text-lg font-semibold text-[#171717]">Recommended Games</h2>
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
