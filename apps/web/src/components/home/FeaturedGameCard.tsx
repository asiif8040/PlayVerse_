import Link from "next/link";
import type { GameConfig } from "@playverse/shared-types";
import { Button } from "@/components/ui/button";

export function FeaturedGameCard({ game }: { game: GameConfig }) {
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
      </Link>
      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <span className="text-xs font-medium text-[#737373]">
            {game.category} · {game.engine === "THREE_JS" ? "3D" : "2D"}
          </span>
          <Link
            href={`/games/${game.slug}`}
            className="mt-1 block text-xl font-semibold tracking-tight text-[#171717]"
          >
            {game.title}
          </Link>
          <p className="mt-1.5 text-sm text-[#737373] leading-relaxed line-clamp-2">
            {game.description}
          </p>
        </div>
        <div className="mt-5 flex items-center gap-2.5">
          <Link href={`/play/${game.slug}`}>
            <Button variant="primary" size="md">
              Play Now
            </Button>
          </Link>
          <Link href={`/games/${game.slug}`}>
            <Button variant="outline" size="md">
              Details
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
