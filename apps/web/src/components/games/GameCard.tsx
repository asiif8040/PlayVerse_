"use client";

import Link from "next/link";
import { ArrowUpRight, Heart } from "lucide-react";
import type { GameConfig } from "@playverse/shared-types";
import { useAuthStore } from "@/stores/useAuthStore";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

interface GameCardProps {
  game: GameConfig;
  actionLabel?: string;
  metaText?: string;
  onlineCount?: number;
  dark?: boolean;
}

export function GameCard({
  game,
  actionLabel = "Play",
  metaText,
  onlineCount,
  dark = false,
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
    <article className="group flex h-full flex-col">
      <Link
        href={`/games/${game.slug}`}
        className={cn(
          "relative aspect-[16/10] w-full overflow-hidden block",
          dark ? "bg-[#242424]" : "bg-[#F5F5F2]"
        )}
      >
        <img
          src={game.thumbnailUrl}
          alt={game.title}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]"
        />
        <button
          onClick={handleToggleFavorite}
          aria-label={isFavorite ? "Remove from favorites" : "Add to favorites"}
          className={cn(
            "absolute top-3 right-3 flex h-8 w-8 items-center justify-center bg-white/95 text-[#111111] transition-opacity duration-200 cursor-pointer",
            isFavorite
              ? "opacity-100 text-[#D92B2B]"
              : "opacity-0 group-hover:opacity-100 focus:opacity-100 hover:text-[#D92B2B]"
          )}
        >
          <Heart className={cn("h-3.5 w-3.5", isFavorite && "fill-current")} />
        </button>
      </Link>

      <div
        className={cn(
          "flex flex-1 flex-col justify-between pt-4 pb-2 border-b",
          dark ? "border-white/15" : "border-[#111111]/15"
        )}
      >
        <div>
          <div className="flex items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-[0.14em]">
            <span className="text-[#D92B2B]">{game.category}</span>
            <span className={dark ? "text-white/50" : "text-[#777777]"}>
              {typeof onlineCount === "number"
                ? `${onlineCount} online`
                : game.engine === "THREE_JS"
                ? "3D"
                : "2D"}
            </span>
          </div>

          <Link
            href={`/games/${game.slug}`}
            className={cn(
              "mt-1.5 block text-xl font-bold tracking-[-0.025em] leading-tight transition-colors",
              dark
                ? "text-white group-hover:text-[#D92B2B]"
                : "text-[#111111] group-hover:text-[#D92B2B]"
            )}
          >
            {game.title}
          </Link>

          <p
            className={cn(
              "mt-1.5 text-[13px] leading-relaxed line-clamp-1",
              dark ? "text-white/60" : "text-[#777777]"
            )}
          >
            {metaText || game.tagline}
          </p>
        </div>

        <div className="mt-5 pb-2 flex items-center justify-between">
          <Link
            href={`/games/${game.slug}`}
            className={cn(
              "text-[10px] font-bold uppercase tracking-[0.14em] transition-colors",
              dark
                ? "text-white/55 hover:text-white"
                : "text-[#777777] hover:text-[#111111]"
            )}
          >
            Overview
          </Link>
          <Link
            href={`/play/${game.slug}`}
            className={cn(
              "inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-[0.14em] transition-colors",
              dark
                ? "text-white hover:text-[#D92B2B]"
                : "text-[#111111] hover:text-[#D92B2B]"
            )}
          >
            <span>{actionLabel}</span>
            <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={2.5} />
          </Link>
        </div>
      </div>
    </article>
  );
}
