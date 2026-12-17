import Link from "next/link";
import { Gamepad2 } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t border-slate-800/80 bg-[#07090F] py-10 mt-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-violet-600">
            <Gamepad2 className="h-4 w-4 text-white" />
          </div>
          <span className="text-sm font-bold tracking-tight text-white">
            PLAY<span className="text-blue-400">VERSE</span>
          </span>
          <span className="text-xs text-slate-500 ml-2">
            Real-Time Multiplayer Gaming Universe
          </span>
        </div>
        <div className="flex items-center gap-6 text-xs text-slate-400">
          <Link href="/games" className="hover:text-white transition-colors">
            Games
          </Link>
          <Link href="/leaderboard" className="hover:text-white transition-colors">
            Leaderboard
          </Link>
          <Link href="/friends" className="hover:text-white transition-colors">
            Friends
          </Link>
        </div>
      </div>
    </footer>
  );
}
