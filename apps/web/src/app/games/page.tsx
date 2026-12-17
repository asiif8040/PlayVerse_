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
import { cn } from "@/lib/utils";

function GamesExplorerContent() {
  const searchParams = useSearchParams();
  const [query, setQuery] = React.useState(searchParams.get("q") ?? "");
  const [category, setCategory] = React.useState(searchParams.get("category") ?? "All");
  const [modeFilter, setModeFilter] = React.useState<PlayMode | "ALL">(
    (searchParams.get("mode") as PlayMode) ?? "ALL"
  );
  const [sortBy, setSortBy] = React.useState(searchParams.get("sort") ?? "popular");

  React.useEffect(() => {
    setQuery(searchParams.get("q") ?? "");
    setCategory(searchParams.get("category") ?? "All");
    setModeFilter((searchParams.get("mode") as PlayMode) ?? "ALL");
  }, [searchParams]);

  const allGames = React.useMemo(() => getPublishedGames(), []);

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = allGames.filter((g) => {
      if (category !== "All" && g.category !== category) return false;
      if (modeFilter !== "ALL" && !g.supportedModes.includes(modeFilter)) return false;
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
  }, [allGames, category, modeFilter, query, sortBy]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 space-y-6 pb-20">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white">Explore Games</h1>
          <p className="mt-1 text-sm text-slate-400">
            {filtered.length} playable games across Solo, AI Bots, 3D, Simulation & Online Multiplayer.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search title or tag..."
              className="pl-9"
            />
          </div>

          <select
            value={modeFilter}
            onChange={(e) => setModeFilter(e.target.value as PlayMode | "ALL")}
            aria-label="Filter by mode"
            className="h-10 rounded-xl border border-slate-800 bg-[#0B101B] px-3 text-sm text-slate-200"
          >
            <option value="ALL">All Modes</option>
            <option value="SOLO">Solo Mode</option>
            <option value="VS_AI">Vs AI Bot</option>
            <option value="ONLINE">Online Multiplayer</option>
            <option value="PRIVATE_ROOM">Private Room</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            aria-label="Sort games"
            className="h-10 rounded-xl border border-slate-800 bg-[#0B101B] px-3 text-sm text-slate-200"
          >
            <option value="popular">Sort: Popular</option>
            <option value="newest">Sort: Newest</option>
          </select>
        </div>
      </div>

      {/* Categories */}
      <div className="flex flex-wrap gap-2">
        {["All", ...GAME_CATEGORIES].map((cat) => (
          <button
            key={cat}
            onClick={() => setCategory(cat)}
            className={cn(
              "rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer border",
              category === cat
                ? "border-blue-500/60 bg-blue-500/20 text-blue-200"
                : "border-slate-800 bg-[#0E131F] text-slate-400 hover:border-slate-700 hover:text-white"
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
          icon={<Gamepad2 className="h-6 w-6" />}
          title="No matching games found"
          description="Try clearing your search query or switching filters."
          action={
            <Button
              variant="secondary"
              onClick={() => {
                setQuery("");
                setCategory("All");
                setModeFilter("ALL");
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
    <Suspense fallback={<div className="mx-auto max-w-7xl px-4 py-10 text-slate-400">Loading games...</div>}>
      <GamesExplorerContent />
    </Suspense>
  );
}
