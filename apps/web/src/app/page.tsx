import Link from "next/link";
import { getPublishedGames, getGamesByMode } from "@playverse/game-registry";
import { GameCard } from "@/components/games/GameCard";
import { SectionHeader } from "@/components/home/SectionHeader";
import { CategoryCard } from "@/components/home/CategoryCard";
import { FeaturedGameCard } from "@/components/home/FeaturedGameCard";
import { ContinuePlayingSection } from "@/components/home/ContinuePlayingSection";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const games = getPublishedGames();

  // Hero & Popular Games (EXACTLY 3 cards)
  const heroGame =
    games.find((g) => g.id === "horizon-drive") ?? games[0];
  const popularThree = [
    games.find((g) => g.id === "jungle-escape"),
    games.find((g) => g.id === "horizon-drive"),
    games.find((g) => g.id === "chess"),
  ]
    .filter((g): g is NonNullable<typeof g> => Boolean(g))
    .slice(0, 3);

  // Category tiles with real counts from registry
  const categoryTiles = [
    {
      title: "Racing",
      href: "/games?category=Racing",
      thumbnailUrl: "/images/games/horizon-drive.svg",
      count: games.filter((g) => g.category === "Racing").length,
    },
    {
      title: "Adventure",
      href: "/games?category=3D%20Games",
      thumbnailUrl: "/images/games/jungle-escape.svg",
      count: games.filter((g) => g.category === "3D Games").length,
    },
    {
      title: "Simulation",
      href: "/games?category=Simulation",
      thumbnailUrl: "/images/games/city-builder.svg",
      count: games.filter((g) => g.category === "Simulation").length,
    },
    {
      title: "Strategy",
      href: "/games?category=Strategy",
      thumbnailUrl: "/images/games/chess.svg",
      count: games.filter((g) => g.category === "Strategy").length,
    },
    {
      title: "Arcade",
      href: "/games?category=Arcade",
      thumbnailUrl: "/images/games/snake-arena.svg",
      count: games.filter((g) => g.category === "Arcade").length,
    },
    {
      title: "Puzzle",
      href: "/games?category=Puzzle",
      thumbnailUrl: "/images/games/sudoku.svg",
      count: games.filter((g) => g.category === "Puzzle").length,
    },
  ];

  // Single Player (max 3)
  const soloThree = getGamesByMode("SOLO")
    .filter((g) => ["sudoku", "minesweeper", "solitaire"].includes(g.id))
    .slice(0, 3);

  // Multiplayer (max 3)
  const multiplayerThree = getGamesByMode("ONLINE").slice(0, 3);

  // Racing & Adventure editorial (1 large + 2 supporting)
  const adventureHero = games.find((g) => g.id === "jungle-escape") ?? heroGame;
  const adventureSupporting = [
    games.find((g) => g.id === "horizon-drive"),
    games.find((g) => g.id === "3d-ball-roll"),
  ].filter((g): g is NonNullable<typeof g> => Boolean(g));

  // Simulations (only real implemented simulation games)
  const simulationGames = games.filter(
    (g) => g.category === "Simulation" || g.gameType === "SIMULATION"
  );

  return (
    <div className="bg-white">
      {/* A. Hero Section */}
      <section className="bg-white py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-6 space-y-5">
              <h1 className="text-3xl font-semibold tracking-tight text-[#171717] sm:text-4xl lg:text-[42px] leading-[1.15]">
                Find your next favorite game.
              </h1>
              <p className="max-w-lg text-base text-[#737373] leading-relaxed">
                Play solo, challenge AI, or compete with players around the world.
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link href="/games">
                  <Button size="lg" variant="primary">
                    Explore Games
                  </Button>
                </Link>
                <Link href="/games?mode=ONLINE">
                  <Button size="lg" variant="outline">
                    Play Multiplayer
                  </Button>
                </Link>
              </div>
            </div>

            {heroGame && (
              <div className="lg:col-span-6">
                <Link
                  href={`/games/${heroGame.slug}`}
                  className="group block overflow-hidden rounded-xl border border-[#EAEAEA] bg-[#F8F8F7] transition-shadow hover:shadow-sm"
                >
                  <img
                    src={heroGame.thumbnailUrl}
                    alt={heroGame.title}
                    className="aspect-video w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                  />
                </Link>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* B. Popular Games — EXACTLY THREE CARDS */}
      <section className="border-t border-[#EAEAEA] bg-[#F8F8F7] py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 space-y-6">
          <SectionHeader
            title="Popular Games"
            subtitle="Discover the games players are enjoying right now."
            href="/games"
            linkLabel="See All Games"
          />
          <div className="grid gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
            {popularThree.map((game) => (
              <GameCard key={game.id} game={game} />
            ))}
          </div>
        </div>
      </section>

      {/* C. Explore Categories */}
      <section className="border-t border-[#EAEAEA] bg-white py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 space-y-6">
          <SectionHeader title="Explore Categories" href="/games" linkLabel="All Categories" />
          <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {categoryTiles.map((cat) => (
              <CategoryCard key={cat.title} {...cat} />
            ))}
          </div>
        </div>
      </section>

      {/* D. Single Player Games */}
      <section className="border-t border-[#EAEAEA] bg-[#F8F8F7] py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 space-y-6">
          <SectionHeader
            title="Play at Your Own Pace"
            subtitle="Enjoy great games whenever you want."
            href="/games?mode=SOLO"
            linkLabel="See All"
          />
          <div className="grid gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
            {soloThree.map((game) => (
              <GameCard key={game.id} game={game} actionLabel="Play Solo" />
            ))}
          </div>
        </div>
      </section>

      {/* E. Multiplayer Games */}
      <section className="border-t border-[#EAEAEA] bg-white py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 space-y-6">
          <SectionHeader
            title="Play Together"
            subtitle="Challenge friends or meet new players."
            href="/games?mode=ONLINE"
            linkLabel="See All"
          />
          <div className="grid gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
            {multiplayerThree.map((game) => (
              <GameCard
                key={game.id}
                game={game}
                actionLabel="Play Together"
                metaText={
                  game.supportedModes.includes("PRIVATE_ROOM")
                    ? "Online matchmaking · Private rooms"
                    : "Online matchmaking"
                }
              />
            ))}
          </div>
        </div>
      </section>

      {/* F. Racing & Adventure — Editorial Layout (1 Large + 2 Supporting) */}
      {adventureHero && (
        <section className="border-t border-[#EAEAEA] bg-[#F8F8F7] py-14">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 space-y-6">
            <SectionHeader
              title="Ready for the Next Adventure?"
              href="/games?category=Racing"
              linkLabel="Explore Racing & 3D"
            />
            <div className="grid gap-6 lg:grid-cols-12 items-stretch">
              <div className="lg:col-span-7 flex">
                <FeaturedGameCard game={adventureHero} />
              </div>
              <div className="lg:col-span-5 grid gap-5">
                {adventureSupporting.map((g) => (
                  <GameCard key={g.id} game={g} />
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* G. Simulation Games */}
      <section className="border-t border-[#EAEAEA] bg-white py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 space-y-6">
          <SectionHeader
            title="Build, Drive & Explore"
            subtitle="Manage cities, farms, and precision parking challenges."
            href="/games?category=Simulation"
            linkLabel="See All"
          />
          <div className="grid gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
            {simulationGames.map((game) => (
              <GameCard key={game.id} game={game} />
            ))}
          </div>
        </div>
      </section>

      {/* H. Continue Playing (only shown when user has play history) */}
      <ContinuePlayingSection />

      {/* I. Final Discovery Section */}
      <section className="border-t border-[#EAEAEA] bg-[#F8F8F7] py-16">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 text-center space-y-4">
          <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#171717]">
            Your next adventure starts here.
          </h2>
          <p className="text-sm sm:text-base text-[#737373]">
            Discover something new and start playing.
          </p>
          <div className="pt-2">
            <Link href="/games">
              <Button size="lg" variant="primary">
                Explore All Games
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
