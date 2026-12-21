"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, ArrowRight, X } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { getPublishedGames } from "@playverse/game-registry";
import { SWISS_EASE } from "@/components/motion/SwissMotion";

interface SearchPanelProps {
  open: boolean;
  onClose: () => void;
}

export function SearchPanel({ open, onClose }: SearchPanelProps) {
  const router = useRouter();
  const [query, setQuery] = React.useState("");
  const inputRef = React.useRef<HTMLInputElement>(null);

  const allGames = React.useMemo(() => getPublishedGames(), []);
  const results = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allGames.slice(0, 6);
    return allGames
      .filter(
        (g) =>
          g.title.toLowerCase().includes(q) ||
          g.category.toLowerCase().includes(q) ||
          g.tags.some((t) => t.toLowerCase().includes(q))
      )
      .slice(0, 8);
  }, [allGames, query]);

  React.useEffect(() => {
    if (open) {
      const id = window.setTimeout(() => inputRef.current?.focus(), 60);
      return () => window.clearTimeout(id);
    }
    setQuery("");
  }, [open]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    onClose();
    router.push(q ? `/games?q=${encodeURIComponent(q)}` : "/games");
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4"
          role="dialog"
          aria-modal="true"
          aria-label="Search games"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 bg-[#111111]/60"
            onClick={onClose}
          />
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.24, ease: SWISS_EASE }}
            className="relative z-10 w-full max-w-xl border border-[#111111] bg-white"
          >
            <form
              onSubmit={handleSubmit}
              className="flex items-center border-b border-[#111111] px-4"
            >
              <Search className="h-4 w-4 text-[#111111] shrink-0" strokeWidth={2.2} />
              <input
                ref={inputRef}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="SEARCH GAMES, GENRES, OR MODES..."
                className="h-14 w-full bg-transparent px-3 text-xs font-semibold uppercase tracking-[0.1em] text-[#111111] placeholder:text-[#777777] focus:outline-none"
              />
              <button
                type="button"
                onClick={onClose}
                aria-label="Close search"
                className="flex h-8 w-8 items-center justify-center text-[#111111] hover:text-[#D92B2B] transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" strokeWidth={2.2} />
              </button>
            </form>

            <div className="max-h-80 overflow-y-auto">
              <div className="px-4 py-2 border-b border-[#E2E2DC] bg-[#F5F5F2] text-[10px] font-bold uppercase tracking-[0.14em] text-[#777777]">
                {query.trim() ? `${results.length} matches` : "Featured Games"}
              </div>
              {results.length === 0 ? (
                <p className="py-10 text-center text-xs uppercase tracking-[0.1em] text-[#777777]">
                  No games matching &ldquo;{query}&rdquo;
                </p>
              ) : (
                <ul className="divide-y divide-[#E2E2DC]">
                  {results.map((g) => (
                    <li key={g.id}>
                      <Link
                        href={`/games/${g.slug}`}
                        onClick={onClose}
                        className="group flex items-center justify-between px-4 py-3 hover:bg-[#F5F5F2] transition-colors"
                      >
                        <div className="flex items-center gap-4 min-w-0">
                          <img
                            src={g.thumbnailUrl}
                            alt={g.title}
                            className="h-11 w-18 object-cover bg-[#111111] shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="text-sm font-bold uppercase tracking-[-0.01em] text-[#111111] group-hover:text-[#D92B2B] truncate transition-colors">
                              {g.title}
                            </p>
                            <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#777777]">
                              {g.category} · {g.engine === "THREE_JS" ? "3D" : "2D"}
                            </p>
                          </div>
                        </div>
                        <ArrowRight className="h-4 w-4 text-[#111111] transition-transform duration-200 group-hover:translate-x-1 group-hover:text-[#D92B2B] shrink-0" />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
