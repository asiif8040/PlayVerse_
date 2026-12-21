"use client";

import * as React from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { X, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SWISS_EASE } from "@/components/motion/SwissMotion";
import { cn } from "@/lib/utils";

interface NavItem {
  href: string;
  label: string;
  active: boolean;
}

interface NavigationDrawerProps {
  open: boolean;
  onClose: () => void;
  navItems: NavItem[];
  favCount: number;
  isAuthenticated: boolean;
  userId: string | null;
  username?: string;
  onLogout: () => void;
}

export function NavigationDrawer({
  open,
  onClose,
  navItems,
  favCount,
  isAuthenticated,
  userId,
  username,
  onLogout,
}: NavigationDrawerProps) {
  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 md:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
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
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.28, ease: SWISS_EASE }}
            className="fixed inset-y-0 right-0 flex w-full max-w-xs flex-col bg-white border-l border-[#111111]"
          >
            <div className="flex h-[68px] items-center justify-between border-b border-[#111111] px-5">
              <div className="flex items-center gap-2">
                <span className="inline-block h-3 w-3 bg-[#D92B2B]" />
                <span className="text-xs font-bold uppercase tracking-[0.18em] text-[#111111]">
                  Menu
                </span>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close menu"
                className="flex h-9 w-9 items-center justify-center text-[#111111] hover:text-[#D92B2B]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <nav className="flex-1 overflow-y-auto px-5 py-4">
              <ul className="divide-y divide-[#E2E2DC]">
                {navItems.map((item, idx) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={onClose}
                      className={cn(
                        "flex items-center justify-between py-4 text-sm font-bold uppercase tracking-[0.1em] transition-colors",
                        item.active
                          ? "text-[#D92B2B]"
                          : "text-[#111111] hover:text-[#D92B2B]"
                      )}
                    >
                      <span className="flex items-center gap-3">
                        <span className="text-[10px] font-bold tabular-nums text-[#777777]">
                          0{idx + 1}
                        </span>
                        {item.label}
                      </span>
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </li>
                ))}
                <li>
                  <Link
                    href="/games?favorites=true"
                    onClick={onClose}
                    className="flex items-center justify-between py-4 text-sm font-bold uppercase tracking-[0.1em] text-[#111111] hover:text-[#D92B2B]"
                  >
                    <span>Favorites</span>
                    {favCount > 0 && (
                      <span className="text-xs font-bold tabular-nums text-[#D92B2B]">
                        {favCount}
                      </span>
                    )}
                  </Link>
                </li>
              </ul>
            </nav>

            <div className="border-t border-[#111111] p-5 space-y-2.5 bg-[#F5F5F2]">
              {isAuthenticated && userId ? (
                <>
                  <Link
                    href={`/profile/${userId}`}
                    onClick={onClose}
                    className="block w-full border border-[#111111] bg-white px-4 py-2.5 text-center text-[11px] font-bold uppercase tracking-[0.12em] text-[#111111]"
                  >
                    {username ?? "My Profile"}
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onLogout();
                    }}
                    className="block w-full px-4 py-2 text-center text-[11px] font-bold uppercase tracking-[0.12em] text-[#D92B2B]"
                  >
                    Sign Out
                  </button>
                </>
              ) : (
                <div className="grid grid-cols-2 gap-2.5">
                  <Link href="/auth/login" onClick={onClose}>
                    <Button variant="outline" className="w-full">
                      Sign In
                    </Button>
                  </Link>
                  <Link href="/auth/signup" onClick={onClose}>
                    <Button variant="primary" className="w-full">
                      Join
                    </Button>
                  </Link>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
