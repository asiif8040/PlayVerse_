import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowUpRight,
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
import { GameCard } from "@/components/games/GameCard";
import {
  Reveal,
  ImageReveal,
  StaggerGroup,
  StaggerItem,
} from "@/components/motion/SwissMotion";

const MODE_LABELS: Record<
  PlayMode,
  { label: string; desc: string; icon: typeof User }
> = {
  SOLO: { label: "Solo", desc: "Play independently", icon: User },
  VS_AI: { label: "Play Against AI", desc: "Smart bot opponents", icon: Bot },
  ONLINE: {
    label: "Online Multiplayer",
    desc: "Match with online players",
    icon: Globe,
  },
  PRIVATE_ROOM: {
    label: "Private Room",
    desc: "Invite friends with a code",
    icon: Lock,
  },
  LOCAL_MULTIPLAYER: {
    label: "Local 2-Player",
    desc: "Shared device play",
    icon: Users,
  },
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
    <div className="pv-container py-10 sm:py-14 space-y-16">
      <Link
        href="/games"
        className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-[#777777] hover:text-[#D92B2B] transition-colors"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Games
      </Link>

      {/* Editorial Hero */}
      <div className="grid gap-10 lg:grid-cols-12 items-start">
        <ImageReveal className="lg:col-span-7 bg-[#111111]">
          <img
            src={game.thumbnailUrl}
            alt={game.title}
            className="aspect-[16/10] w-full object-cover"
          />
        </ImageReveal>

        <Reveal preset="reveal-right" className="lg:col-span-5 space-y-6">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant="primary">{game.category}</Badge>
            <Badge variant="secondary">
              {game.engine === "THREE_JS" ? "3D" : "2D"}
            </Badge>
            <Badge>{game.difficulty}</Badge>
            <Badge>{game.estimatedPlayTime}</Badge>
          </div>

          <div className="space-y-3 border-b-2 border-[#111111] pb-6">
            <h1 className="text-4xl sm:text-5xl font-bold uppercase tracking-[-0.035em] text-[#111111] leading-[0.95]">
              {game.title}
            </h1>
            <p className="text-sm sm:text-base text-[#777777] leading-relaxed">
              {game.description}
            </p>
          </div>

          {/* Supported Modes */}
          <div className="space-y-3">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#777777]">
              Available Modes
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {game.supportedModes.map((m) => {
                const info = MODE_LABELS[m];
                const Icon = info.icon;
                return (
                  <Link
                    key={m}
                    href={`/play/${game.slug}?mode=${m}`}
                    className="group flex items-start gap-3 border border-[#E2E2DC] bg-white p-3.5 hover:border-[#111111] hover:bg-[#F5F5F2] transition-colors"
                  >
                    <Icon className="h-4 w-4 text-[#D92B2B] shrink-0 mt-0.5" />
                    <div>
                      <p className="text-xs font-bold uppercase tracking-[0.06em] text-[#111111]">
                        {info.label}
                      </p>
                      <p className="text-[11px] text-[#777777]">{info.desc}</p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>

          <Link href={`/play/${game.slug}`} className="block pt-1">
            <Button size="lg" variant="primary" className="w-full">
              Play Now
              <ArrowUpRight className="h-4 w-4" />
            </Button>
          </Link>
        </Reveal>
      </div>

      {/* Instructions & Controls */}
      <div className="grid gap-10 md:grid-cols-2 border-t-2 border-[#111111] pt-12">
        <Reveal preset="reveal-up" className="space-y-4">
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#D92B2B]">
            01 / Objective
          </p>
          <h2 className="text-2xl font-bold uppercase tracking-[-0.025em] text-[#111111]">
            How to Play
          </h2>
          <ol className="divide-y divide-[#E2E2DC] border-t border-b border-[#E2E2DC]">
            {game.instructions.map((step, i) => (
              <li key={i} className="flex gap-4 py-3.5 text-sm text-[#242424]">
                <span className="text-[11px] font-bold tabular-nums text-[#D92B2B] pt-0.5">
                  0{i + 1}
                </span>
                <span className="leading-relaxed">{step}</span>
              </li>
            ))}
          </ol>
        </Reveal>

        <Reveal preset="reveal-up" delay={0.08} className="space-y-4">
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#D92B2B]">
            02 / Controls
          </p>
          <h2 className="text-2xl font-bold uppercase tracking-[-0.025em] text-[#111111]">
            Input Map
          </h2>
          <div className="divide-y divide-[#E2E2DC] border-t border-b border-[#E2E2DC]">
            {game.controls.map((ctrl, i) => (
              <div
                key={i}
                className="flex items-center justify-between py-3.5"
              >
                <span className="text-sm text-[#242424]">{ctrl.action}</span>
                <kbd className="border border-[#111111] bg-[#F5F5F2] px-2.5 py-1 text-[11px] font-mono font-semibold text-[#111111]">
                  {ctrl.key}
                </kbd>
              </div>
            ))}
          </div>
        </Reveal>
      </div>

      {/* Similar Games */}
      {similar.length > 0 && (
        <section className="space-y-8 border-t-2 border-[#111111] pt-12">
          <div className="space-y-1">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#D92B2B]">
              03 / Related
            </p>
            <h2 className="text-3xl font-bold uppercase tracking-[-0.025em] text-[#111111]">
              More Games
            </h2>
          </div>
          <StaggerGroup className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {similar.map((g) => (
              <StaggerItem key={g.id}>
                <GameCard game={g} />
              </StaggerItem>
            ))}
          </StaggerGroup>
        </section>
      )}
    </div>
  );
}
