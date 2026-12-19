"use client";

import * as React from "react";
import { Suspense } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  Search,
  Heart,
  Menu,
  X,
  LogOut,
  User as UserIcon,
  Settings,
  Users,
  ArrowRight,
} from "lucide-react";
import { getPublishedGames } from "@playverse/game-registry";
import { useAuthStore } from "@/stores/useAuthStore";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { SettingsModal } from "@/components/ui/SettingsModal";
import { cn } from "@/lib/utils";

function NavbarInner() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const { userId, profile, isGuest, favorites } = useAuthStore();

  const [mounted, setMounted] = React.useState(false);
  const [searchOpen, setSearchOpen] = React.useState(false);
  const [searchQuery, setSearchQuery] = React.useState("");
  const [profileMenuOpen, setProfileMenuOpen] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [settingsOpen, setSettingsOpen] = React.useState(false);

  const profileMenuRef = React.useRef<HTMLDivElement>(null);
  const searchInputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  // Close menus on Escape or outside click
  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((v) => !v);
      }
      if (e.key === "Escape") {
        setSearchOpen(false);
        setProfileMenuOpen(false);
        setMobileOpen(false);
      }
    };
    const onMouseDown = (e: MouseEvent) => {
      if (
        profileMenuRef.current &&
        !profileMenuRef.current.contains(e.target as Node)
      ) {
        setProfileMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("mousedown", onMouseDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("mousedown", onMouseDown);
    };
  }, []);

  React.useEffect(() => {
    if (searchOpen) {
      setTimeout(() => searchInputRef.current?.focus(), 40);
    }
  }, [searchOpen]);

  const currentMode = searchParams.get("mode");
  const currentCategory = searchParams.get("category");
  const currentView = searchParams.get("view");

  const navItems = [
    {
      href: "/",
      label: "Home",
      active: pathname === "/",
    },
    {
      href: "/games",
      label: "Explore",
      active:
        pathname === "/games" &&
        !currentMode &&
        !currentCategory &&
        !currentView &&
        searchParams.get("favorites") !== "true",
    },
    {
      href: "/games?view=categories",
      label: "Categories",
      active: pathname === "/games" && currentView === "categories",
    },
    {
      href: "/games?mode=ONLINE",
      label: "Multiplayer",
      active: pathname === "/games" && currentMode === "ONLINE",
    },
    {
      href: "/games?category=Simulation",
      label: "Simulations",
      active: pathname === "/games" && currentCategory === "Simulation",
    },
  ];

  const allGames = React.useMemo(() => getPublishedGames(), []);
  const liveSearchResults = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return allGames.slice(0, 5);
    return allGames
      .filter(
        (g) =>
          g.title.toLowerCase().includes(q) ||
          g.category.toLowerCase().includes(q) ||
          g.tags.some((t) => t.toLowerCase().includes(q))
      )
      .slice(0, 6);
  }, [allGames, searchQuery]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    setSearchOpen(false);
    setMobileOpen(false);
    router.push(q ? `/games?q=${encodeURIComponent(q)}` : "/games");
  };

  const handleLogout = async () => {
    setProfileMenuOpen(false);
    const supabase = createClient();
    if (supabase) await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  };

  const favCount = mounted ? favorites.length : 0;

  return (
    <>
      <header className="sticky top-0 z-40 h-[72px] border-b border-[#EAEAEA] bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between px-4 sm:px-6">
          {/* LEFT — Brand */}
          <Link
            href="/"
            className="flex items-center gap-2.5 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#171717]/20 rounded-lg"
          >
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-[#171717] text-xs font-semibold text-white">
              P
            </div>
            <span className="text-[15px] font-semibold tracking-tight text-[#171717]">
              PLAYVERSE
            </span>
          </Link>

          {/* CENTER — Main Navigation */}
          <nav
            aria-label="Main navigation"
            className="hidden md:flex items-center gap-7"
          >
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "relative py-1 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#171717]/20 rounded",
                  item.active
                    ? "text-[#171717] after:absolute after:-bottom-[23px] after:left-0 after:right-0 after:h-[1.5px] after:bg-[#171717]"
                    : "text-[#737373] hover:text-[#171717]"
                )}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          {/* RIGHT — User Actions (Desktop) */}
          <div className="hidden md:flex items-center gap-3 shrink-0">
            {/* 1. Search Icon Button */}
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search games"
              title="Search games (⌘K)"
              className="flex h-9 w-9 items-center justify-center rounded-lg text-[#737373] hover:bg-[#F8F8F7] hover:text-[#171717] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#171717]/20"
            >
              <Search className="h-[18px] w-[18px]" />
            </button>

            {/* 2. Favorites Icon */}
            <Link
              href="/games?favorites=true"
              aria-label="Saved favorites"
              title="Favorites"
              className="relative flex h-9 items-center justify-center gap-1.5 rounded-lg px-2 text-[#737373] hover:bg-[#F8F8F7] hover:text-[#171717] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#171717]/20"
            >
              <Heart className="h-[18px] w-[18px]" />
              {favCount > 0 && (
                <span className="text-xs font-medium text-[#171717] tabular-nums">
                  {favCount}
                </span>
              )}
            </Link>

            <div className="h-4 w-px bg-[#EAEAEA]" />

            {/* 3. Profile or Auth Action */}
            {mounted && !isGuest && userId ? (
              <div className="relative" ref={profileMenuRef}>
                <button
                  type="button"
                  onClick={() => setProfileMenuOpen((v) => !v)}
                  aria-expanded={profileMenuOpen}
                  aria-label="Open account menu"
                  className="flex items-center gap-2 rounded-full border border-[#EAEAEA] bg-white p-1 pr-2.5 hover:border-[#D4D4D4] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#171717]/20"
                >
                  <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#171717] text-xs font-medium text-white">
                    {(profile?.username?.[0] ?? "P").toUpperCase()}
                  </div>
                  <span className="text-xs font-medium text-[#171717] max-w-[96px] truncate">
                    {profile?.username ?? "Account"}
                  </span>
                </button>

                {profileMenuOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 mt-2 w-52 rounded-xl border border-[#EAEAEA] bg-white p-1.5 shadow-lg"
                  >
                    <Link
                      href={`/profile/${userId}`}
                      onClick={() => setProfileMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-[#171717] hover:bg-[#F8F8F7]"
                    >
                      <UserIcon className="h-4 w-4 text-[#737373]" />
                      My Profile
                    </Link>
                    <Link
                      href="/games?favorites=true"
                      onClick={() => setProfileMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-[#171717] hover:bg-[#F8F8F7]"
                    >
                      <Heart className="h-4 w-4 text-[#737373]" />
                      Favorites
                    </Link>
                    <Link
                      href="/friends"
                      onClick={() => setProfileMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-[#171717] hover:bg-[#F8F8F7]"
                    >
                      <Users className="h-4 w-4 text-[#737373]" />
                      Friends
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setProfileMenuOpen(false);
                        setSettingsOpen(true);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-[#171717] hover:bg-[#F8F8F7] cursor-pointer"
                    >
                      <Settings className="h-4 w-4 text-[#737373]" />
                      Settings
                    </button>
                    <div className="my-1 border-t border-[#EAEAEA]" />
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 cursor-pointer"
                    >
                      <LogOut className="h-4 w-4" />
                      Sign Out
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  href="/auth/login"
                  className="rounded-lg px-3 py-1.5 text-sm font-medium text-[#737373] hover:text-[#171717] transition-colors"
                >
                  Sign in
                </Link>
                <Link href="/auth/signup">
                  <Button variant="primary" size="sm" className="h-8 px-3.5 text-xs">
                    Get Started
                  </Button>
                </Link>
              </div>
            )}
          </div>

          {/* MOBILE RIGHT — Search + Hamburger */}
          <div className="flex md:hidden items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search games"
              className="flex h-9 w-9 items-center justify-center rounded-lg text-[#737373] hover:bg-[#F8F8F7] hover:text-[#171717]"
            >
              <Search className="h-[18px] w-[18px]" />
            </button>
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-expanded={mobileOpen}
              aria-label="Toggle navigation menu"
              className="flex h-9 w-9 items-center justify-center rounded-lg text-[#171717] hover:bg-[#F8F8F7]"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Full-Width Dropdown */}
        {mobileOpen && (
          <div className="md:hidden border-b border-[#EAEAEA] bg-white px-4 py-4 shadow-sm">
            <nav aria-label="Mobile navigation" className="flex flex-col space-y-1">
              {navItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    "rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                    item.active
                      ? "bg-[#F8F8F7] text-[#171717]"
                      : "text-[#737373] hover:bg-[#F8F8F7] hover:text-[#171717]"
                  )}
                >
                  {item.label}
                </Link>
              ))}
              <Link
                href="/games?favorites=true"
                onClick={() => setMobileOpen(false)}
                className="flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium text-[#737373] hover:bg-[#F8F8F7] hover:text-[#171717]"
              >
                <span>Favorites</span>
                {favCount > 0 && <span className="text-xs text-[#171717]">{favCount}</span>}
              </Link>
              <div className="my-2 border-t border-[#EAEAEA]" />
              {mounted && !isGuest && userId ? (
                <>
                  <Link
                    href={`/profile/${userId}`}
                    onClick={() => setMobileOpen(false)}
                    className="rounded-lg px-3 py-2.5 text-sm font-medium text-[#171717] hover:bg-[#F8F8F7]"
                  >
                    My Profile ({profile?.username ?? "Account"})
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="text-left rounded-lg px-3 py-2.5 text-sm font-medium text-rose-600 hover:bg-rose-50"
                  >
                    Sign Out
                  </button>
                </>
              ) : (
                <div className="flex gap-2 pt-1">
                  <Link href="/auth/login" onClick={() => setMobileOpen(false)} className="flex-1">
                    <Button variant="outline" className="w-full">Sign in</Button>
                  </Link>
                  <Link href="/auth/signup" onClick={() => setMobileOpen(false)} className="flex-1">
                    <Button variant="primary" className="w-full">Get Started</Button>
                  </Link>
                </div>
              )}
            </nav>
          </div>
        )}
      </header>

      {/* SaaS Command Search Overlay */}
      {searchOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4">
          <div
            className="fixed inset-0 bg-black/25 backdrop-blur-[1px]"
            onClick={() => setSearchOpen(false)}
          />
          <div className="relative z-10 w-full max-w-lg overflow-hidden rounded-2xl border border-[#EAEAEA] bg-white shadow-xl">
            <form
              onSubmit={handleSearchSubmit}
              className="flex items-center border-b border-[#EAEAEA] px-4"
            >
              <Search className="h-4 w-4 text-[#737373] shrink-0" />
              <input
                ref={searchInputRef}
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search games..."
                className="h-12 w-full bg-transparent px-3 text-sm text-[#171717] placeholder:text-[#737373] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="rounded-md border border-[#EAEAEA] px-1.5 py-0.5 text-[10px] font-medium text-[#737373] hover:text-[#171717] cursor-pointer"
              >
                ESC
              </button>
            </form>

            <div className="max-h-72 overflow-y-auto p-2 space-y-1">
              {liveSearchResults.length === 0 ? (
                <p className="py-6 text-center text-xs text-[#737373]">
                  No games matching &ldquo;{searchQuery}&rdquo;
                </p>
              ) : (
                liveSearchResults.map((g) => (
                  <Link
                    key={g.id}
                    href={`/games/${g.slug}`}
                    onClick={() => setSearchOpen(false)}
                    className="flex items-center justify-between rounded-xl px-3 py-2 hover:bg-[#F8F8F7] transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={g.thumbnailUrl}
                        alt={g.title}
                        className="h-9 w-14 rounded-md object-cover bg-[#F8F8F7] shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#171717] truncate">{g.title}</p>
                        <p className="text-xs text-[#737373]">{g.category}</p>
                      </div>
                    </div>
                    <ArrowRight className="h-3.5 w-3.5 text-[#737373] shrink-0" />
                  </Link>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </>
  );
}

export function Navbar() {
  return (
    <Suspense
      fallback={
        <header className="sticky top-0 z-40 h-[72px] border-b border-[#EAEAEA] bg-white" />
      }
    >
      <NavbarInner />
    </Suspense>
  );
}
