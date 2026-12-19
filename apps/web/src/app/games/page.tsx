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
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#171717]">
            {favoritesOnly ? "Favorite Games" : "Explore Games"}
          </h1>
          <p className="mt-1 text-sm text-[#737373]">
            {filtered.length} games available across Solo, AI, 3D, Simulation &amp; Multiplayer.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative w-full sm:w-56">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#737373]" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search games..."
              className="pl-8"
            />
          </div>

          <select
            value={dimension}
            onChange={(e) => setDimension(e.target.value as "ALL" | "2D" | "3D")}
            aria-label="Filter 2D or 3D"
            className="h-9 rounded-lg border border-[#E7E5E4] bg-white px-3 text-xs text-[#171717]"
          >
            <option value="ALL">2D &amp; 3D</option>
            <option value="3D">3D Only</option>
            <option value="2D">2D Only</option>
          </select>

          <select
            value={modeFilter}
            onChange={(e) => setModeFilter(e.target.value as PlayMode | "ALL")}
            aria-label="Filter by mode"
            className="h-9 rounded-lg border border-[#E7E5E4] bg-white px-3 text-xs text-[#171717]"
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
            className="h-9 rounded-lg border border-[#E7E5E4] bg-white px-3 text-xs text-[#171717]"
          >
            <option value="popular">Popular</option>
            <option value="newest">Recently Added</option>
          </select>
        </div>
      </div>

      {/* Category Tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-[#E7E5E4] pb-4">
        {["All", ...GAME_CATEGORIES].map((cat) => (
          <button
            key={cat}
            onClick={() => setCategory(cat)}
            className={cn(
              "rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer border",
              category === cat
                ? "border-[#171717] bg-[#171717] text-white"
                : "border-[#E7E5E4] bg-white text-[#737373] hover:text-[#171717] hover:bg-[#FAFAF9]"
            )}
          >
            {cat}
          </button>
        ))}
      </div>

      {filtered.length > 0 ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((game) => (
            <GameCard key={game.id} game={game} />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={<Gamepad2 className="h-5 w-5" />}
          title="No games match your filters"
          description="Try clearing your search query or switching to another category."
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
    <Suspense fallback={<div className="mx-auto max-w-7xl px-4 py-10 text-sm text-[#737373]">Loading games...</div>}>
      <GamesExplorerContent />
    </Suspense>
  );
}
