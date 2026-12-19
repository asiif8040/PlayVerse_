import Link from "next/link";

export function Footer() {
  return (
    <footer className="border-t border-[#E7E5E4] bg-[#FAFAF9] py-8 mt-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-6 w-6 items-center justify-center rounded-md bg-[#171717] text-[11px] font-bold text-white">
            P
          </div>
          <span className="text-sm font-semibold tracking-tight text-[#171717]">
            PLAYVERSE
          </span>
          <span className="text-xs text-[#737373] ml-1">
            Solo, AI &amp; Multiplayer Browser Games
          </span>
        </div>
        <div className="flex items-center gap-6 text-xs text-[#737373]">
          <Link href="/games" className="hover:text-[#171717] transition-colors">
            Explore
          </Link>
          <Link href="/leaderboard" className="hover:text-[#171717] transition-colors">
            Leaderboard
          </Link>
          <Link href="/friends" className="hover:text-[#171717] transition-colors">
            Friends
          </Link>
        </div>
      </div>
    </footer>
  );
}
