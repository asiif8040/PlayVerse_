"use client";

import * as React from "react";
import { Suspense } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Search,
  Heart,
  Menu,
  LogOut,
  User as UserIcon,
  Settings,
  Users,
} from "lucide-react";
import { useAuthStore } from "@/stores/useAuthStore";
import { createClient } from "@/lib/supabase/client";
import { SettingsModal } from "@/components/ui/SettingsModal";
import { SearchPanel } from "@/components/layout/SearchPanel";
import { NavigationDrawer } from "@/components/layout/NavigationDrawer";
import { useScrollDirection, SWISS_EASE } from "@/components/motion/SwissMotion";
import { cn } from "@/lib/utils";

function NavbarInner() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const { userId, profile, isGuest, favorites } = useAuthStore();
  const { direction, scrolled } = useScrollDirection(14);

  const [mounted, setMounted] = React.useState(false);
  const [searchOpen, setSearchOpen] = React.useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [settingsOpen, setSettingsOpen] = React.useState(false);

  const profileMenuRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    setMounted(true);
  }, []);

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

  const currentMode = searchParams.get("mode");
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
  ];

  const handleLogout = async () => {
    setProfileMenuOpen(false);
    const supabase = createClient();
    if (supabase) await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  };

  const favCount = mounted ? favorites.length : 0;
  const isCompact = scrolled && direction === "down";

  return (
    <>
      <header
        className={cn(
          "sticky top-0 z-40 border-b border-[#111111]/12 bg-white/97 transition-[height] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
          isCompact ? "h-[58px]" : "h-[68px]"
        )}
      >
        <div className="pv-container flex h-full items-center justify-between gap-6">
          {/* LEFT — Swiss Brand Mark */}
          <Link
            href="/"
            className="flex items-center gap-2.5 shrink-0 focus-visible:outline-none"
          >
            <span className="inline-block h-3.5 w-3.5 bg-[#D92B2B]" aria-hidden="true" />
            <span className="text-[14px] font-bold uppercase tracking-[0.18em] text-[#111111]">
              PLAYVERSE
            </span>
          </Link>

          {/* CENTER — Clean Editorial Navigation */}
          <nav
            aria-label="Main navigation"
            className="hidden md:flex items-center gap-9 h-full"
          >
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "relative flex h-full items-center text-[11px] font-semibold uppercase tracking-[0.14em] transition-colors focus-visible:outline-none",
                  item.active
                    ? "text-[#111111]"
                    : "text-[#777777] hover:text-[#111111]"
                )}
              >
                {item.label}
                {item.active && (
                  <motion.span
                    layoutId="nav-active-underline"
                    transition={{ duration: 0.25, ease: SWISS_EASE }}
                    className="absolute bottom-[-1px] left-0 right-0 h-[2px] bg-[#D92B2B]"
                  />
                )}
              </Link>
            ))}
          </nav>

          {/* RIGHT — Minimal Actions */}
          <div className="hidden md:flex items-center gap-4 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search games"
              className="flex h-8 w-8 items-center justify-center text-[#111111] hover:text-[#D92B2B] transition-colors cursor-pointer"
            >
              <Search className="h-[17px] w-[17px]" strokeWidth={2} />
            </button>

            <Link
              href="/games?favorites=true"
              aria-label="Saved favorites"
              className="relative flex h-8 items-center gap-1 text-[#111111] hover:text-[#D92B2B] transition-colors"
            >
              <Heart className="h-[17px] w-[17px]" strokeWidth={2} />
              {favCount > 0 && (
                <span className="text-[10px] font-bold tabular-nums text-[#D92B2B]">
                  {favCount}
                </span>
              )}
            </Link>

            <span className="h-4 w-px bg-[#E2E2DC]" aria-hidden="true" />

            {mounted && !isGuest && userId ? (
              <div className="relative" ref={profileMenuRef}>
                <button
                  type="button"
                  onClick={() => setProfileMenuOpen((v) => !v)}
                  aria-expanded={profileMenuOpen}
                  aria-label="Open account menu"
                  className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#111111] hover:text-[#D92B2B] transition-colors cursor-pointer"
                >
                  <span className="flex h-6 w-6 items-center justify-center bg-[#111111] text-[10px] font-bold text-white">
                    {(profile?.username?.[0] ?? "P").toUpperCase()}
                  </span>
                  <span className="max-w-[90px] truncate">
                    {profile?.username ?? "Account"}
                  </span>
                </button>

                <AnimatePresence>
                  {profileMenuOpen && (
                    <motion.div
                      role="menu"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 4 }}
                      transition={{ duration: 0.16, ease: SWISS_EASE }}
                      className="absolute right-0 mt-3 w-52 border border-[#111111] bg-white p-1"
                    >
                      <Link
                        href={`/profile/${userId}`}
                        onClick={() => setProfileMenuOpen(false)}
                        className="flex items-center gap-2.5 px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-[#111111] hover:bg-[#F5F5F2]"
                      >
                        <UserIcon className="h-3.5 w-3.5 text-[#777777]" />
                        My Profile
                      </Link>
                      <Link
                        href="/games?favorites=true"
                        onClick={() => setProfileMenuOpen(false)}
                        className="flex items-center gap-2.5 px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-[#111111] hover:bg-[#F5F5F2]"
                      >
                        <Heart className="h-3.5 w-3.5 text-[#777777]" />
                        Favorites
                      </Link>
                      <Link
                        href="/friends"
                        onClick={() => setProfileMenuOpen(false)}
                        className="flex items-center gap-2.5 px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-[#111111] hover:bg-[#F5F5F2]"
                      >
                        <Users className="h-3.5 w-3.5 text-[#777777]" />
                        Friends
                      </Link>
                      <button
                        type="button"
                        onClick={() => {
                          setProfileMenuOpen(false);
                          setSettingsOpen(true);
                        }}
                        className="flex w-full items-center gap-2.5 px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-[#111111] hover:bg-[#F5F5F2] cursor-pointer"
                      >
                        <Settings className="h-3.5 w-3.5 text-[#777777]" />
                        Settings
                      </button>
                      <div className="my-1 border-t border-[#E2E2DC]" />
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="flex w-full items-center gap-2.5 px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-[#D92B2B] hover:bg-[#F5F5F2] cursor-pointer"
                      >
                        <LogOut className="h-3.5 w-3.5" />
                        Sign Out
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <div className="flex items-center gap-4">
                <Link
                  href="/auth/login"
                  className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#777777] hover:text-[#111111] transition-colors"
                >
                  Sign In
                </Link>
                <Link
                  href="/auth/signup"
                  className="bg-[#111111] px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-white hover:bg-[#D92B2B] transition-colors"
                >
                  Join
                </Link>
              </div>
            )}
          </div>

          {/* MOBILE RIGHT */}
          <div className="flex md:hidden items-center gap-1">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search games"
              className="flex h-10 w-10 items-center justify-center text-[#111111]"
            >
              <Search className="h-[18px] w-[18px]" strokeWidth={2} />
            </button>
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-expanded={mobileOpen}
              aria-label="Open navigation menu"
              className="flex h-10 w-10 items-center justify-center text-[#111111]"
            >
              <Menu className="h-5 w-5" strokeWidth={2} />
            </button>
          </div>
        </div>
      </header>

      <SearchPanel open={searchOpen} onClose={() => setSearchOpen(false)} />

      <NavigationDrawer
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        navItems={navItems}
        favCount={favCount}
        isAuthenticated={mounted && !isGuest && Boolean(userId)}
        userId={userId}
        username={profile?.username}
        onLogout={handleLogout}
      />

      <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </>
  );
}

export function Navbar() {
  return (
    <Suspense
      fallback={
        <header className="sticky top-0 z-40 h-[68px] border-b border-[#E2E2DC] bg-white" />
      }
    >
      <NavbarInner />
    </Suspense>
  );
}
