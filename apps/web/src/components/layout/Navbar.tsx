"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Gamepad2,
  Search,
  Trophy,
  Shield,
  Menu,
  X,
  LogOut,
  User as UserIcon,
  Home,
  Compass,
  Box,
  Bot,
} from "lucide-react";
import { useAuthStore } from "@/stores/useAuthStore";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { userId, profile, guestName, isGuest } = useAuthStore();
  const [search, setSearch] = React.useState("");
  const [mobileOpen, setMobileOpen] = React.useState(false);

  const navItems = [
    { href: "/", label: "Home" },
    { href: "/games", label: "Explore" },
    { href: "/games?mode=SOLO", label: "Solo" },
    { href: "/games?mode=VS_AI", label: "Bots" },
    { href: "/games?category=3D%20Games", label: "3D" },
    { href: "/games?category=Simulation", label: "Simulations" },
    { href: "/leaderboard", label: "Leaderboard" },
  ];

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = search.trim();
    router.push(q ? `/games?q=${encodeURIComponent(q)}` : "/games");
    setMobileOpen(false);
  };

  const handleLogout = async () => {
    const supabase = createClient();
    if (supabase) await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  };

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#07090F]/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5 shrink-0">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-violet-600 shadow-lg shadow-blue-500/25">
              <Gamepad2 className="h-5 w-5 text-white" />
            </div>
            <span className="text-lg font-bold tracking-tight text-white">
              PLAY<span className="text-blue-400">VERSE</span>
            </span>
          </Link>

          <nav className="hidden xl:flex items-center gap-1">
            {navItems.map((item) => {
              const active = item.href === "/" ? pathname === "/" : pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors",
                    active
                      ? "bg-slate-800/80 text-white"
                      : "text-slate-400 hover:bg-slate-800/40 hover:text-slate-100"
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
            {profile?.role === "admin" && (
              <Link
                href="/admin"
                className="flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-violet-400 hover:bg-violet-500/10"
              >
                <Shield className="h-3.5 w-3.5" />
                Admin
              </Link>
            )}
          </nav>

          <form onSubmit={handleSearch} className="hidden md:flex flex-1 max-w-xs">
            <div className="relative w-full">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search 15+ games..."
                className="h-9 w-full rounded-xl border border-slate-800 bg-[#0E131F] pl-9 pr-3 text-sm text-slate-100 placeholder:text-slate-500 focus:border-blue-500/60 focus:outline-none"
              />
            </div>
          </form>

          <div className="hidden sm:flex items-center gap-2 shrink-0">
            {!isGuest && userId ? (
              <div className="flex items-center gap-2">
                <Link
                  href={`/profile/${userId}`}
                  className="flex items-center gap-2 rounded-xl border border-slate-800 bg-[#0E131F] px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-slate-700"
                >
                  <div className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-violet-500 text-xs font-bold text-white">
                    {(profile?.username?.[0] ?? "P").toUpperCase()}
                  </div>
                  <span className="max-w-[100px] truncate">{profile?.username ?? "Player"}</span>
                </Link>
                <Button variant="ghost" size="icon" onClick={handleLogout} aria-label="Log out">
                  <LogOut className="h-4 w-4" />
                </Button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <span className="hidden lg:inline-flex items-center gap-1.5 rounded-lg bg-slate-800/70 px-2.5 py-1 text-xs text-slate-400">
                  <UserIcon className="h-3.5 w-3.5" />
                  {guestName}
                </span>
                <Link href="/auth/login">
                  <Button variant="ghost" size="sm">Log in</Button>
                </Link>
                <Link href="/auth/signup">
                  <Button variant="primary" size="sm">Sign up</Button>
                </Link>
              </div>
            )}
          </div>

          <button
            onClick={() => setMobileOpen((v) => !v)}
            className="xl:hidden rounded-xl p-2 text-slate-300 hover:bg-slate-800"
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileOpen && (
          <div className="xl:hidden border-t border-slate-800 bg-[#0B0F1A] px-4 py-4 space-y-3">
            <form onSubmit={handleSearch}>
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search games..."
                className="h-10 w-full rounded-xl border border-slate-800 bg-[#0E131F] px-3 text-sm text-slate-100"
              />
            </form>
            <div className="grid grid-cols-2 gap-1.5">
              {navItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg px-3 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800"
                >
                  {item.label}
                </Link>
              ))}
              <Link
                href="/friends"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800"
              >
                Friends
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* Mobile Bottom Navigation */}
      <nav className="sm:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-slate-800 bg-[#07090F]/95 backdrop-blur-xl flex items-center justify-around py-2">
        <Link href="/" className="flex flex-col items-center gap-0.5 text-[10px] text-slate-300">
          <Home className="h-4 w-4" />
          Home
        </Link>
        <Link href="/games" className="flex flex-col items-center gap-0.5 text-[10px] text-slate-300">
          <Compass className="h-4 w-4" />
          Explore
        </Link>
        <Link href="/games?category=3D%20Games" className="flex flex-col items-center gap-0.5 text-[10px] text-slate-300">
          <Box className="h-4 w-4" />
          3D
        </Link>
        <Link href="/games?mode=VS_AI" className="flex flex-col items-center gap-0.5 text-[10px] text-slate-300">
          <Bot className="h-4 w-4" />
          Bots
        </Link>
        <Link href="/leaderboard" className="flex flex-col items-center gap-0.5 text-[10px] text-slate-300">
          <Trophy className="h-4 w-4" />
          Ranks
        </Link>
      </nav>
    </>
  );
}
