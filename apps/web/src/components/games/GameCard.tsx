"use client";

import * as React from "react";
import Link from "next/link";
import { Heart, Play, User, Bot, Globe } from "lucide-react";
import type { GameConfig } from "@playverse/shared-types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAuthStore } from "@/stores/useAuthStore";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

interface GameCardProps {
  game: GameConfig;
  onlineCount?: number;
}

export function GameCard({ game, onlineCount }: GameCardProps) {
  const { userId, favorites, toggleFavoriteLocal } = useAuthStore();
  const isFavorite = favorites.includes(game.id);

  const handleToggleFavorite = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggleFavoriteLocal(game.id);

    const supabase = createClient();
    if (supabase && userId) {
      if (isFavorite) {
        await supabase
          .from("user_favorites")
          .delete()
          .eq("user_id", userId)
          .eq("game_id", game.id);
      } else {
        await supabase
          .from("user_favorites")
          .insert({ user_id: userId, game_id: game.id });
      }
    }
  };

  return (
    <div className="group relative flex flex-col overflow-hidden rounded-2xl border border-slate-800/80 bg-[#0E131F] transition-all duration-200 hover:-translate-y-1 hover:border-blue-500/40 hover:shadow-2xl hover:shadow-blue-500/10">
      <Link href={`/games/${game.slug}`} className="relative aspect-video overflow-hidden bg-slate-900">
        <img
          src={game.thumbnailUrl}
          alt={game.title}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0E131F] via-transparent to-transparent opacity-75" />

        <div className="absolute top-3 left-3 flex items-center gap-1.5">
          <Badge variant="primary" className="backdrop-blur-md">
            {game.category}
          </Badge>
          {game.engine === "THREE_JS" && (
            <Badge variant="secondary" className="backdrop-blur-md">
              3D
            </Badge>
          )}
          {game.isNew && (
            <Badge variant="success" className="backdrop-blur-md">
              New
            </Badge>
          )}
        </div>

        <button
          onClick={handleToggleFavorite}
          aria-label={isFavorite ? "Remove from favorites" : "Add to favorites"}
          className={cn(
            "absolute top-3 right-3 flex h-8 w-8 items-center justify-center rounded-full border backdrop-blur-md transition-colors",
            isFavorite
              ? "border-rose-500/50 bg-rose-500/20 text-rose-400"
              : "border-slate-700/80 bg-slate-900/70 text-slate-300 hover:text-white"
          )}
        >
          <Heart className={cn("h-4 w-4", isFavorite && "fill-current")} />
        </button>

        {typeof onlineCount === "number" && (
          <div className="absolute bottom-2.5 left-3 flex items-center gap-1.5 rounded-full bg-slate-950/80 px-2.5 py-1 text-[11px] font-medium text-emerald-300 border border-emerald-500/25">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
            {onlineCount} online
          </div>
        )}
      </Link>

      <div className="flex flex-1 flex-col justify-between p-4">
        <div>
          <Link
            href={`/games/${game.slug}`}
            className="text-base font-semibold text-white group-hover:text-blue-400 transition-colors"
          >
            {game.title}
          </Link>
          <p className="mt-1 text-xs text-slate-400 line-clamp-2">{game.tagline}</p>
        </div>

        <div className="mt-4 flex items-center justify-between pt-3 border-t border-slate-800/70">
          <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
            {game.supportsSolo && (
              <span className="inline-flex items-center gap-0.5 rounded bg-slate-800/80 px-1.5 py-0.5" title="Solo">
                <User className="h-3 w-3 text-cyan-400" />
              </span>
            )}
            {game.supportsAI && (
              <span className="inline-flex items-center gap-0.5 rounded bg-slate-800/80 px-1.5 py-0.5" title="Vs Bot">
                <Bot className="h-3 w-3 text-violet-400" />
              </span>
            )}
            {game.supportsMultiplayer && (
              <span className="inline-flex items-center gap-0.5 rounded bg-slate-800/80 px-1.5 py-0.5" title="Multiplayer">
                <Globe className="h-3 w-3 text-blue-400" />
              </span>
            )}
          </div>
          <Link href={`/play/${game.slug}`}>
            <Button size="sm" variant="primary" className="h-8 px-3">
              <Play className="h-3.5 w-3.5 fill-current" />
              Play
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
