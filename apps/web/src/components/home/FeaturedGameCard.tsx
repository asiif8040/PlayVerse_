"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { GameConfig } from "@playverse/shared-types";
import { Button } from "@/components/ui/button";

export function FeaturedGameCard({
  game,
  label = "Spotlight",
}: {
  game: GameConfig;
  label?: string;
}) {
  return (
    <article className="group flex h-full w-full flex-col">
      <Link
        href={`/games/${game.slug}`}
        className="relative aspect-[16/10] w-full overflow-hidden bg-[#111111] block"
      >
        <img
          src={game.thumbnailUrl}
          alt={game.title}
          className="h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
        />
      </Link>
      <div className="flex flex-1 flex-col justify-between pt-5 border-b border-[#111111]/15 pb-5">
        <div className="space-y-2.5">
          <div className="flex items-center gap-3 text-[10px] font-bold uppercase tracking-[0.16em]">
            <span className="text-[#D92B2B]">{label}</span>
            <span className="text-[#777777]">/</span>
            <span className="text-[#777777]">
              {game.category} · {game.engine === "THREE_JS" ? "3D" : "2D"}
            </span>
          </div>
          <Link
            href={`/games/${game.slug}`}
            className="block text-3xl sm:text-4xl font-bold uppercase tracking-[-0.03em] leading-[1.02] text-[#111111] group-hover:text-[#D92B2B] transition-colors"
          >
            {game.title}
          </Link>
          <p className="max-w-lg text-sm text-[#777777] leading-relaxed line-clamp-2">
            {game.description}
          </p>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Link href={`/play/${game.slug}`}>
            <Button variant="primary" size="md">
              Play Now
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Button>
          </Link>
          <Link href={`/games/${game.slug}`}>
            <Button variant="outline" size="md">
              Details
            </Button>
          </Link>
        </div>
      </div>
    </article>
  );
}
