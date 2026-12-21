import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { getPublishedGames, getGamesByMode } from "@playverse/game-registry";
import { GameCard } from "@/components/games/GameCard";
import { SectionHeader } from "@/components/home/SectionHeader";
import { CategoryCard } from "@/components/home/CategoryCard";
import { FeaturedGameCard } from "@/components/home/FeaturedGameCard";
import { ContinuePlayingSection } from "@/components/home/ContinuePlayingSection";
import { GameSection } from "@/components/home/GameSection";
import { EditorialBanner } from "@/components/home/EditorialBanner";
import { Button } from "@/components/ui/button";
import {
  Reveal,
  StaggerGroup,
  StaggerItem,
  ImageReveal,
} from "@/components/motion/SwissMotion";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const games = getPublishedGames();

  // Featured hero game
  const heroGame =
    games.find((g) => g.id === "jungle-escape") ??
    games.find((g) => g.id === "horizon-drive") ??
    games[0];

  // Popular Games — EXACTLY THREE featured games
  const popularThree = [
    games.find((g) => g.id === "jungle-escape"),
    games.find((g) => g.id === "horizon-drive"),
    games.find((g) => g.id === "chess"),
  ]
    .filter((g): g is NonNullable<typeof g> => Boolean(g))
    .slice(0, 3);

  // Asymmetric Category Mosaic (6 requested categories with real counts)
  const categoryTiles = [
    {
      index: "01",
      title: "Adventure",
      href: "/games?category=3D%20Games",
      thumbnailUrl: "/images/games/jungle/env-temple.svg",
      count: games.filter((g) => g.category === "3D Games").length,
      className: "lg:col-span-6 lg:min-h-[300px]",
    },
    {
      index: "02",
      title: "Racing",
      href: "/games?category=Racing",
      thumbnailUrl: "/images/games/horizon-drive.svg",
      count: games.filter((g) => g.category === "Racing").length,
      className: "lg:col-span-6 lg:min-h-[300px]",
    },
    {
      index: "03",
      title: "Simulation",
      href: "/games?category=Simulation",
      thumbnailUrl: "/images/games/city-builder.svg",
      count: games.filter((g) => g.category === "Simulation").length,
      className: "lg:col-span-4 lg:min-h-[240px]",
    },
    {
      index: "04",
      title: "Strategy",
      href: "/games?category=Strategy",
      thumbnailUrl: "/images/games/chess.svg",
      count: games.filter((g) => g.category === "Strategy").length,
      className: "lg:col-span-3 lg:min-h-[240px]",
    },
    {
      index: "05",
      title: "Multiplayer",
      href: "/games?mode=ONLINE",
      thumbnailUrl: "/images/games/snake-arena.svg",
      count: getGamesByMode("ONLINE").length,
      className: "lg:col-span-3 lg:min-h-[240px]",
    },
    {
      index: "06",
      title: "Casual",
      href: "/games?category=Casual",
      thumbnailUrl: "/images/games/memory-match.svg",
      count: games.filter(
        (g) => g.category === "Casual" || g.category === "Puzzle"
      ).length,
      className: "lg:col-span-2 lg:min-h-[240px]",
    },
  ];

  // Multiplayer (real ONLINE games)
  const multiplayerGames = getGamesByMode("ONLINE").slice(0, 3);

  // Solo Gaming (real SOLO games)
  const soloFeature = games.find((g) => g.id === "sudoku") ?? games[0];
  const soloList = getGamesByMode("SOLO")
    .filter((g) => ["minesweeper", "solitaire", "memory-match", "space-shooter"].includes(g.id))
    .slice(0, 4);

  // Racing & Adventure spotlight
  const racingHero = games.find((g) => g.id === "horizon-drive") ?? heroGame;
  const adventureSupporting = [
    games.find((g) => g.id === "jungle-escape"),
    games.find((g) => g.id === "3d-ball-roll"),
  ].filter((g): g is NonNullable<typeof g> => Boolean(g));

  // Simulations (real implemented simulation titles)
  const simulationGames = games.filter(
    (g) => g.category === "Simulation" || g.gameType === "SIMULATION"
  );

  return (
    <div className="bg-white">
      {/* HERO — Swiss Gaming Poster Layout */}
      <section className="bg-white pt-10 pb-14 sm:pt-14 sm:pb-20 lg:pt-16 lg:pb-24">
        <div className="pv-container space-y-8">
          <div className="grid gap-10 lg:grid-cols-12 lg:gap-12 items-end">
            <div className="lg:col-span-5 space-y-6">
              <Reveal preset="reveal-fade" duration={0.45}>
                <div className="inline-flex items-center gap-2.5 text-[11px] font-bold uppercase tracking-[0.18em]">
                  <span className="inline-block h-2.5 w-2.5 bg-[#D92B2B]" />
                  <span className="text-[#D92B2B]">Featured Game</span>
                  <span className="text-[#777777]">/</span>
                  <span className="text-[#111111]">
                    {heroGame?.category ?? "3D"}
                  </span>
                </div>
              </Reveal>

              <Reveal preset="reveal-up" delay={0.04} duration={0.6}>
                <h1 className="text-5xl sm:text-6xl lg:text-[68px] font-bold uppercase tracking-[-0.04em] text-[#111111] leading-[0.92]">
                  Enter The Game.
                </h1>
              </Reveal>

              <Reveal preset="reveal-up" delay={0.1} duration={0.55}>
                <p className="max-w-md text-sm sm:text-base text-[#777777] leading-relaxed">
                  {heroGame?.title ?? "Jungle Escape"} — outrun the predator across endless jungle trails, ancient temples, and river crossings right in your browser.
                </p>
              </Reveal>

              <Reveal preset="reveal-up" delay={0.16} duration={0.5}>
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <Link href={heroGame ? `/play/${heroGame.slug}` : "/games"}>
                    <Button size="lg" variant="primary">
                      Play Now
                      <ArrowUpRight className="h-4 w-4" />
                    </Button>
                  </Link>
                  <Link href="/games">
                    <Button size="lg" variant="outline">
                      Explore Games
                    </Button>
                  </Link>
                </div>
              </Reveal>
            </div>

            {heroGame && (
              <div className="lg:col-span-7">
                <ImageReveal className="bg-[#111111]">
                  <Link
                    href={`/games/${heroGame.slug}`}
                    className="group relative block aspect-[16/9] overflow-hidden"
                  >
                    <img
                      src="/images/games/jungle/hero.svg"
                      alt={heroGame.title}
                      className="h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
                    />
                  </Link>
                </ImageReveal>
              </div>
            )}
          </div>

          {/* Swiss Metadata Index Bar */}
          <Reveal
            preset="reveal-fade"
            delay={0.18}
            className="grid grid-cols-2 sm:grid-cols-4 gap-6 border-t-2 border-[#111111] pt-4 text-[11px] font-bold uppercase tracking-[0.12em]"
          >
            <div>
              <span className="block text-[#777777] text-[10px]">Catalog</span>
              <span className="text-[#111111]">{games.length} Playable Titles</span>
            </div>
            <div>
              <span className="block text-[#777777] text-[10px]">3D Worlds</span>
              <span className="text-[#111111]">
                {games.filter((g) => g.engine === "THREE_JS").length} Three.js Games
              </span>
            </div>
            <div>
              <span className="block text-[#777777] text-[10px]">Multiplayer</span>
              <span className="text-[#111111]">
                {getGamesByMode("ONLINE").length} Live Rooms
              </span>
            </div>
            <div className="sm:text-right">
              <Link
                href="/games"
                className="inline-flex items-center gap-1.5 text-[#D92B2B] hover:text-[#111111] transition-colors"
              >
                Full Index
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      {/* 01. POPULAR GAMES — EXACTLY THREE FEATURED GAMES */}
      <GameSection variant="surface">
        <SectionHeader
          index="01"
          eyebrow="Now Playing"
          title="Popular Games"
          subtitle="Three defining experiences across 3D survival, open-road racing, and strategy."
          href="/games"
          linkLabel="See All"
        />
        <StaggerGroup className="grid gap-8 grid-cols-1 md:grid-cols-3">
          {popularThree.map((game) => (
            <StaggerItem key={game.id}>
              <GameCard game={game} actionLabel="Play" />
            </StaggerItem>
          ))}
        </StaggerGroup>
      </GameSection>

      {/* 02. EXPLORE BY CATEGORY — ASYMMETRIC EDITORIAL MOSAIC */}
      <GameSection variant="white">
        <SectionHeader
          index="02"
          eyebrow="Genres"
          title="Choose Your World"
          subtitle="Navigate by genre, atmosphere, or play style."
          href="/games?view=categories"
          linkLabel="All Categories"
        />
        <StaggerGroup className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-12">
          {categoryTiles.map((cat) => (
            <StaggerItem key={cat.title} className={cat.className}>
              <CategoryCard
                index={cat.index}
                title={cat.title}
                href={cat.href}
                thumbnailUrl={cat.thumbnailUrl}
                count={cat.count}
                className="h-full"
              />
            </StaggerItem>
          ))}
        </StaggerGroup>
      </GameSection>

      {/* 03. MULTIPLAYER — HIGH-CONTRAST DARK SPREAD */}
      <GameSection variant="dark">
        <SectionHeader
          index="03"
          eyebrow="Live Competition"
          title="Multiplayer"
          subtitle="Real-time matchmaking and private rooms for head-to-head play."
          href="/games?mode=ONLINE"
          linkLabel="Play Online"
          dark
        />
        <StaggerGroup className="grid gap-8 grid-cols-1 md:grid-cols-3">
          {multiplayerGames.map((game) => (
            <StaggerItem key={game.id}>
              <GameCard
                game={game}
                dark
                actionLabel="Play Online"
                metaText={
                  game.supportedModes.includes("PRIVATE_ROOM")
                    ? "Online matchmaking · Private room code"
                    : "Real-time online matchmaking"
                }
              />
            </StaggerItem>
          ))}
        </StaggerGroup>
      </GameSection>

      {/* 04. SOLO GAMING — FEATURE + NUMBERED INDEX */}
      <GameSection variant="white">
        <SectionHeader
          index="04"
          eyebrow="Single Player"
          title="Solo Gaming"
          subtitle="Play immediately without waiting for another opponent."
          href="/games?mode=SOLO"
          linkLabel="All Solo"
        />

        <div className="grid gap-10 lg:grid-cols-12 items-start">
          {soloFeature && (
            <Reveal preset="reveal-left" className="lg:col-span-5">
              <FeaturedGameCard game={soloFeature} label="Solo Pick" />
            </Reveal>
          )}

          <Reveal preset="reveal-right" className="lg:col-span-7">
            <ul className="divide-y divide-[#111111]/15 border-t-2 border-b border-[#111111]">
              {soloList.map((game, i) => (
                <li key={game.id}>
                  <Link
                    href={`/play/${game.slug}?mode=SOLO`}
                    className="group flex items-center justify-between gap-4 py-5 hover:bg-[#F5F5F2] px-2 -mx-2 transition-colors"
                  >
                    <div className="flex items-center gap-5 min-w-0">
                      <span className="text-xs font-bold tabular-nums text-[#D92B2B] w-6 shrink-0">
                        0{i + 1}
                      </span>
                      <img
                        src={game.thumbnailUrl}
                        alt={game.title}
                        loading="lazy"
                        className="h-14 w-24 object-cover bg-[#111111] shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-lg font-bold uppercase tracking-[-0.02em] text-[#111111] group-hover:text-[#D92B2B] truncate transition-colors">
                          {game.title}
                        </p>
                        <p className="text-xs text-[#777777] truncate">
                          {game.category} · {game.tagline}
                        </p>
                      </div>
                    </div>
                    <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-[0.12em] text-[#111111] group-hover:text-[#D92B2B] shrink-0">
                      Play
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
      </GameSection>

      {/* 05. RACING & ADVENTURE — ASYMMETRIC SPOTLIGHT */}
      {racingHero && (
        <GameSection variant="surface">
          <SectionHeader
            index="05"
            eyebrow="Speed & Survival"
            title="Racing & Adventure"
            subtitle="Open-road 3D driving, endless jungle chases, and precision physics worlds."
            href="/games?category=Racing"
            linkLabel="Explore 3D"
          />
          <div className="grid gap-8 lg:grid-cols-12 items-start">
            <Reveal preset="reveal-left" className="lg:col-span-7">
              <FeaturedGameCard game={racingHero} label="Racing Spotlight" />
            </Reveal>
            <StaggerGroup className="lg:col-span-5 grid gap-8">
              {adventureSupporting.map((g) => (
                <StaggerItem key={g.id}>
                  <GameCard game={g} />
                </StaggerItem>
              ))}
            </StaggerGroup>
          </div>
        </GameSection>
      )}

      {/* 06. SIMULATION GAMES */}
      <GameSection variant="white">
        <SectionHeader
          index="06"
          eyebrow="Environments"
          title="Simulation Games"
          subtitle="Build cities, cultivate farms, and tackle precision parking courses."
          href="/games?category=Simulation"
          linkLabel="See All"
        />
        <StaggerGroup className="grid gap-8 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
          {simulationGames.map((game) => (
            <StaggerItem key={game.id}>
              <GameCard game={game} actionLabel="Launch" />
            </StaggerItem>
          ))}
        </StaggerGroup>
      </GameSection>

      {/* 07. RECENTLY PLAYED (Real play history only) */}
      <ContinuePlayingSection />

      {/* CLOSING POSTER BAND */}
      <EditorialBanner
        eyebrow="PLAYVERSE"
        headline="Built For Play."
        description="Jump straight into 3D adventures, racing tracks, simulations, and live multiplayer matches."
        ctaLabel="Explore All Games"
        ctaHref="/games"
        secondaryLabel="Leaderboard"
        secondaryHref="/leaderboard"
      />
    </div>
  );
}
