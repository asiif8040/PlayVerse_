"use client";

import * as React from "react";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Search, Gamepad2 } from "lucide-react";
import type { PlayMode } from "@playverse/shared-types";
import { getPublishedGames, GAME_CATEGORIES } from "@playverse/game-registry";
import { GameCard } from "@/components/games/GameCard";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { useAuthStore } from "@/stores/useAuthStore";
import { Reveal, StaggerGroup, StaggerItem } from "@/components/motion/SwissMotion";
import { cn } from "@/lib/utils";

function GamesExplorerContent() {
  const searchParams = useSearchParams();
  const { favorites } = useAuthStore();

  const [query, setQuery] = React.useState(searchParams.get("q") ?? "");
  const [category, setCategory] = React.useState(searchParams.get("category") ?? "All");
  const [modeFilter, setModeFilter] = React.useState<PlayMode | "ALL">(
    (searchParams.get("mode") as PlayMode) ?? "ALL"
  );
  const [dimension, setDimension] = React.useState<"ALL" | "2D" | "3D">("ALL");
  const [favoritesOnly, setFavoritesOnly] = React.useState(
    searchParams.get("favorites") === "true"
  );
  const [sortBy, setSortBy] = React.useState(searchParams.get("sort") ?? "popular");

  React.useEffect(() => {
    setQuery(searchParams.get("q") ?? "");
    setCategory(searchParams.get("category") ?? "All");
    setModeFilter((searchParams.get("mode") as PlayMode) ?? "ALL");
    setFavoritesOnly(searchParams.get("favorites") === "true");
  }, [searchParams]);

  const allGames = React.useMemo(() => getPublishedGames(), []);

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = allGames.filter((g) => {
      if (category !== "All" && g.category !== category) return false;
      if (modeFilter !== "ALL" && !g.supportedModes.includes(modeFilter)) return false;
      if (dimension === "3D" && g.engine !== "THREE_JS") return false;
      if (dimension === "2D" && g.engine === "THREE_JS") return false;
      if (favoritesOnly && !favorites.includes(g.id)) return false;
      if (
        q &&
        !g.title.toLowerCase().includes(q) &&
        !g.description.toLowerCase().includes(q) &&
        !g.tags.some((t) => t.toLowerCase().includes(q))
      ) {
        return false;
      }
      return true;
    });

    if (sortBy === "newest") {
      return [...list].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    }
    return [...list].sort((a, b) => Number(b.isTrending) - Number(a.isTrending));
  }, [allGames, category, modeFilter, dimension, favoritesOnly, favorites, query, sortBy]);

  return (
    <div className="pv-container py-12 sm:py-16 space-y-10">
      <Reveal
        preset="reveal-up"
        className="grid gap-6 lg:grid-cols-12 items-end pb-7 border-b-2 border-[#111111]"
      >
        <div className="lg:col-span-6 space-y-2.5">
          <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em]">
            <span className="inline-block h-2 w-2 bg-[#D92B2B]" />
            <span className="text-[#D92B2B]">Index</span>
            <span className="text-[#777777]">/</span>
            <span className="text-[#777777]">
              {filtered.length} {filtered.length === 1 ? "Game" : "Games"}
            </span>
          </div>
          <h1 className="text-4xl sm:text-5xl font-bold uppercase tracking-[-0.035em] leading-[0.95] text-[#111111]">
            {favoritesOnly ? "Favorites" : "All Games"}
          </h1>
        </div>

        <div className="lg:col-span-6 flex flex-wrap lg:justify-end items-center gap-2.5">
          <div className="relative w-full sm:w-56">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#111111]" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search titles..."
              className="pl-8 rounded-none border-[#111111]/25 focus-visible:border-[#111111]"
            />
          </div>

          <select
            value={dimension}
            onChange={(e) => setDimension(e.target.value as "ALL" | "2D" | "3D")}
            aria-label="Filter 2D or 3D"
            className="h-9 rounded-none border border-[#111111]/25 bg-white px-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#111111]"
          >
            <option value="ALL">2D &amp; 3D</option>
            <option value="3D">3D Only</option>
            <option value="2D">2D Only</option>
          </select>

          <select
            value={modeFilter}
            onChange={(e) => setModeFilter(e.target.value as PlayMode | "ALL")}
            aria-label="Filter by mode"
            className="h-9 rounded-none border border-[#111111]/25 bg-white px-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#111111]"
          >
            <option value="ALL">All Modes</option>
            <option value="SOLO">Solo</option>
            <option value="VS_AI">Vs AI</option>
            <option value="ONLINE">Multiplayer</option>
            <option value="PRIVATE_ROOM">Private Room</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            aria-label="Sort games"
            className="h-9 rounded-none border border-[#111111]/25 bg-white px-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#111111]"
          >
            <option value="popular">Popular</option>
            <option value="newest">Newest</option>
          </select>
        </div>
      </Reveal>

      {/* Swiss Category Filter Strip */}
      <div className="flex flex-wrap gap-2">
        {["All", ...GAME_CATEGORIES].map((cat) => (
          <button
            key={cat}
            onClick={() => setCategory(cat)}
            className={cn(
              "rounded-none px-3.5 py-2 text-[10px] font-bold uppercase tracking-[0.12em] transition-colors cursor-pointer border",
              category === cat
                ? "border-[#D92B2B] bg-[#D92B2B] text-white"
                : "border-[#E2E2DC] bg-white text-[#111111] hover:border-[#111111]"
            )}
          >
            {cat}
          </button>
        ))}
      </div>

      {filtered.length > 0 ? (
        <StaggerGroup className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((game) => (
            <StaggerItem key={game.id}>
              <GameCard game={game} />
            </StaggerItem>
          ))}
        </StaggerGroup>
      ) : (
        <EmptyState
          icon={<Gamepad2 className="h-5 w-5" />}
          title="No games match your filters"
          description="Clear your search query or choose another genre."
          action={
            <Button
              variant="secondary"
              onClick={() => {
                setQuery("");
                setCategory("All");
                setModeFilter("ALL");
                setDimension("ALL");
                setFavoritesOnly(false);
              }}
            >
              Reset Filters
            </Button>
          }
        />
      )}
    </div>
  );
}

export default function GamesPage() {
  return (
    <Suspense
      fallback={
        <div className="pv-container py-16 text-xs font-bold uppercase tracking-[0.14em] text-[#777777]">
          Loading Games...
        </div>
      }
    >
      <GamesExplorerContent />
    </Suspense>
  );
}
