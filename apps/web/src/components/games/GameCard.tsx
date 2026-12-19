"use client";

import * as React from "react";
import Link from "next/link";
import { Heart } from "lucide-react";
import type { GameConfig } from "@playverse/shared-types";
import { useAuthStore } from "@/stores/useAuthStore";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

interface GameCardProps {
  game: GameConfig;
  actionLabel?: string;
  metaText?: string;
  onlineCount?: number;
}

export function GameCard({
  game,
  actionLabel = "Play",
  metaText,
  onlineCount,
}: GameCardProps) {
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
    <div className="group flex flex-col overflow-hidden rounded-xl border border-[#EAEAEA] bg-white transition-all duration-200 hover:border-[#D4D4D4] hover:shadow-sm">
      <Link
        href={`/games/${game.slug}`}
        className="relative aspect-video overflow-hidden bg-[#F8F8F7]"
      >
        <img
          src={game.thumbnailUrl}
          alt={game.title}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
        <button
          onClick={handleToggleFavorite}
          aria-label={isFavorite ? "Remove from favorites" : "Add to favorites"}
          className={cn(
            "absolute top-2.5 right-2.5 flex h-7 w-7 items-center justify-center rounded-full border bg-white/90 transition-colors cursor-pointer opacity-0 group-hover:opacity-100 focus:opacity-100",
            isFavorite
              ? "opacity-100 border-rose-200 text-rose-600"
              : "border-[#EAEAEA] text-[#737373] hover:text-[#171717]"
          )}
        >
          <Heart className={cn("h-3.5 w-3.5", isFavorite && "fill-current")} />
        </button>
      </Link>

      <div className="flex flex-1 flex-col justify-between p-4">
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-[#737373]">
              {game.category}
            </span>
            {typeof onlineCount === "number" && (
              <span className="text-[11px] text-[#737373]">
                {onlineCount} online
              </span>
            )}
          </div>
          <Link
            href={`/games/${game.slug}`}
            className="mt-1 block text-base font-semibold tracking-tight text-[#171717] truncate"
          >
            {game.title}
          </Link>
          <p className="mt-0.5 text-xs text-[#737373] truncate">
            {metaText || game.tagline}
          </p>
        </div>

        <div className="mt-3.5 pt-3 border-t border-[#F4F4F2] flex items-center justify-between">
          <span className="text-[11px] text-[#737373]">
            {game.engine === "THREE_JS" ? "3D" : "2D"}
            {game.supportsMultiplayer ? " · Online" : game.supportsAI ? " · AI" : " · Solo"}
          </span>
          <Link
            href={`/play/${game.slug}`}
            className="rounded-lg bg-[#171717] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#2E2E2E] transition-colors"
          >
            {actionLabel}
          </Link>
        </div>
      </div>
    </div>
  );
}
