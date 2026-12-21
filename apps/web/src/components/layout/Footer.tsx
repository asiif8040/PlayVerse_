"use client";

import Link from "next/link";
import { ArrowUp } from "lucide-react";

export function Footer() {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <footer className="border-t border-white/15 bg-[#111111] text-white">
      <div className="pv-container py-14 sm:py-16">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5 space-y-4">
            <div className="flex items-center gap-2.5">
              <span className="inline-block h-3.5 w-3.5 bg-[#D92B2B]" aria-hidden="true" />
              <span className="text-sm font-bold uppercase tracking-[0.18em] text-white">
                PLAYVERSE
              </span>
            </div>
            <p className="max-w-sm text-sm text-white/55 leading-relaxed">
              Independent browser games built for solo play, AI challenge, 3D worlds, and real-time multiplayer.
            </p>
          </div>

          <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-8">
            <div className="space-y-3">
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#D92B2B]">
                Games
              </p>
              <ul className="space-y-2 text-xs font-medium uppercase tracking-[0.1em] text-white/75">
                <li>
                  <Link href="/games" className="hover:text-white transition-colors">
                    Explore All
                  </Link>
                </li>
                <li>
                  <Link href="/games?mode=SOLO" className="hover:text-white transition-colors">
                    Solo
                  </Link>
                </li>
                <li>
                  <Link href="/games?mode=ONLINE" className="hover:text-white transition-colors">
                    Multiplayer
                  </Link>
                </li>
                <li>
                  <Link href="/games?category=Simulation" className="hover:text-white transition-colors">
                    Simulation
                  </Link>
                </li>
              </ul>
            </div>

            <div className="space-y-3">
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#D92B2B]">
                Featured
              </p>
              <ul className="space-y-2 text-xs font-medium uppercase tracking-[0.1em] text-white/75">
                <li>
                  <Link href="/games/jungle-escape" className="hover:text-white transition-colors">
                    Jungle Escape
                  </Link>
                </li>
                <li>
                  <Link href="/games/horizon-drive" className="hover:text-white transition-colors">
                    Horizon Drive
                  </Link>
                </li>
                <li>
                  <Link href="/games/chess" className="hover:text-white transition-colors">
                    Grandmaster Chess
                  </Link>
                </li>
                <li>
                  <Link href="/games/parking-master" className="hover:text-white transition-colors">
                    Parking Master
                  </Link>
                </li>
              </ul>
            </div>

            <div className="space-y-3">
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#D92B2B]">
                Index
              </p>
              <ul className="space-y-2 text-xs font-medium uppercase tracking-[0.1em] text-white/75">
                <li>
                  <Link href="/leaderboard" className="hover:text-white transition-colors">
                    Leaderboard
                  </Link>
                </li>
                <li>
                  <Link href="/friends" className="hover:text-white transition-colors">
                    Friends
                  </Link>
                </li>
                <li>
                  <Link href="/games?favorites=true" className="hover:text-white transition-colors">
                    Favorites
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-14 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-[11px] uppercase tracking-[0.12em] text-white/45">
            © {new Date().getFullYear()} PLAYVERSE
          </p>
          <button
            type="button"
            onClick={scrollToTop}
            className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-white/60 hover:text-[#D92B2B] transition-colors cursor-pointer"
          >
            <span>Top</span>
            <ArrowUp className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </footer>
  );
}
