"use client";

import * as React from "react";
import Link from "next/link";
import {
  Play,
  Magnet,
  Zap,
  Compass,
  Trophy,
  AlertTriangle,
  Waves,
} from "lucide-react";
import type { GameConfig } from "@playverse/shared-types";
import { useProgressionStore } from "@/stores/useProgressionStore";
import { GameCard } from "@/components/games/GameCard";

export function JungleEscapeDetailClient({
  relatedGames,
}: {
  relatedGames: GameConfig[];
}) {
  const { highScores, bestDistances } = useProgressionStore();
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  const bestScore = mounted ? highScores["jungle-escape"] ?? 0 : 0;
  const bestDistance = mounted ? bestDistances["jungle-escape"] ?? 0 : 0;

  return (
    <div className="bg-white text-[#191D19]">
      {/* SECTION A — Cinematic Game Hero */}
      <section className="relative bg-[#14251C] text-white overflow-hidden">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-8 lg:py-12">
          <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#171B18]">
            <img
              src="/images/games/jungle/hero.svg"
              alt="Jungle Escape — Endless 3D Survival Runner"
              className="aspect-video w-full object-cover max-h-[540px]"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#14251C]/95 via-[#14251C]/65 to-transparent" />

            <div className="relative sm:absolute sm:inset-0 flex items-center p-6 sm:p-10 lg:p-14">
              <div className="max-w-lg space-y-4">
                <span className="inline-block text-[11px] font-semibold uppercase tracking-[0.18em] text-[#A7F3D0]">
                  ENDLESS ADVENTURE
                </span>
                <h1 className="text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-tight text-white">
                  Jungle Escape
                </h1>
                <p className="text-sm sm:text-base text-slate-200 leading-relaxed">
                  Outrun a relentless jungle predator across infinite trails, ancient temples, shallow river crossings, and suspended forest bridges.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <Link
                    href="/play/jungle-escape?mode=SOLO"
                    className="inline-flex items-center justify-center rounded-lg bg-[#2E6F40] px-6 py-3 text-sm font-semibold text-white hover:bg-[#255C34] transition-colors"
                  >
                    PLAY NOW
                  </Link>
                  <a
                    href="#environments"
                    className="inline-flex items-center justify-center rounded-lg border border-white/25 bg-white/10 px-5 py-3 text-sm font-medium text-white hover:bg-white/15 transition-colors"
                  >
                    EXPLORE WORLD
                  </a>
                </div>

                <div className="pt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-300">
                  <span>Endless 3D Survival</span>
                  <span>·</span>
                  <span>Procedural Worlds</span>
                  <span>·</span>
                  <span>Solo Mode</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION B — Game Launch / Play Experience */}
      <section className="border-b border-[#E7EAE6] bg-white py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 grid gap-10 lg:grid-cols-12 items-start">
          <div className="lg:col-span-7 space-y-5">
            <h2 className="text-2xl font-semibold tracking-tight text-[#191D19]">
              One Endless Run. Zero Second Chances.
            </h2>
            <p className="text-sm sm:text-base text-[#747B75] leading-relaxed">
              Every run generates a continuous path through dense jungle trails, ancient temple ruins, traversable river crossings, and wooden bridges. As distance climbs, your speed rises steadily—and one solid collision brings the predator right onto you.
            </p>
            <div className="grid sm:grid-cols-2 gap-4 pt-2">
              <div className="rounded-xl border border-[#E7EAE6] bg-[#F6F7F5] p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#191D19]">
                  Distance &amp; Coin Scoring
                </p>
                <p className="mt-1.5 text-xs text-[#747B75] leading-relaxed">
                  Combine continuous distance covered with collected gold coins to set new personal records.
                </p>
              </div>
              <div className="rounded-xl border border-[#E7EAE6] bg-[#F6F7F5] p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#191D19]">
                  Magnet &amp; Speed Boosts
                </p>
                <p className="mt-1.5 text-xs text-[#747B75] leading-relaxed">
                  Grab 3D Horseshoe Magnets to pull nearby coins and Lightning Boosts to surge ahead.
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-2xl border border-[#E7EAE6] bg-[#F6F7F5] p-6 space-y-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#747B75]">
                Launch Endless Run
              </span>
              <span className="text-xs font-medium text-[#2E6F40]">Ready</span>
            </div>

            <div className="rounded-xl border border-[#E7EAE6] bg-white p-4 space-y-1">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-[#191D19]">Endless Survival</p>
                <span className="text-xs font-medium text-[#2E6F40]">Solo</span>
              </div>
              <p className="text-xs text-[#737373]">
                Continuous procedural jungle, temple, water &amp; bridge segments.
              </p>
            </div>

            <Link
              href="/play/jungle-escape?mode=SOLO"
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#2E6F40] px-5 py-3 text-sm font-semibold text-white hover:bg-[#255C34] transition-colors"
            >
              <Play className="h-4 w-4 fill-current" />
              Start Endless Run
            </Link>
          </div>
        </div>
      </section>

      {/* SECTION C — Procedural Environments */}
      <section id="environments" className="border-b border-[#E7EAE6] bg-[#F6F7F5] py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 space-y-6">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight text-[#191D19]">
              Seamless Endless Environments
            </h2>
            <p className="mt-1 text-sm text-[#747B75]">
              Procedural segments recycle continuously as you sprint forward.
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                title: "Jungle Trail",
                desc: "Sunlit dirt paths flanked by lush trees, ferns, and fallen tree trunks.",
                img: "/images/games/jungle/env-jungle.svg",
              },
              {
                title: "Ancient Temple",
                desc: "Carved stone causeways, towering pillars, and low stone gates to slide under.",
                img: "/images/games/jungle/env-temple.svg",
              },
              {
                title: "Water Crossings",
                desc: "Shallow animated rivers with wet stone paths and real water splash effects.",
                img: "/images/games/jungle/env-cave.svg",
              },
              {
                title: "Forest Bridges",
                desc: "Suspended wooden plank bridges over deep gorges with jumpable gaps.",
                img: "/images/games/jungle/env-volcanic.svg",
              },
            ].map((item) => (
              <div
                key={item.title}
                className="overflow-hidden rounded-xl border border-[#E7EAE6] bg-white"
              >
                <img
                  src={item.img}
                  alt={item.title}
                  className="aspect-video w-full object-cover bg-[#171B18]"
                />
                <div className="p-4">
                  <p className="text-sm font-semibold text-[#191D19]">{item.title}</p>
                  <p className="mt-1 text-xs text-[#747B75] leading-relaxed">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION D — Key Mechanics */}
      <section className="border-b border-[#E7EAE6] bg-white py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 space-y-6">
          <h2 className="text-2xl font-semibold tracking-tight text-[#191D19]">
            Core Survival Mechanics
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                icon: AlertTriangle,
                title: "Predator Pursuit & Capture",
                desc: "An articulated jungle predator chases behind you and captures you if you collide with an obstacle.",
              },
              {
                icon: Waves,
                title: "Traversable Water & Bridges",
                desc: "Splash through shallow river crossings and leap across broken wooden bridge gaps.",
              },
              {
                icon: Magnet,
                title: "3D Horseshoe Magnet",
                desc: "Pulls nearby gold coins smoothly toward your runner for 9 seconds.",
              },
              {
                icon: Zap,
                title: "Lightning Speed Boost",
                desc: "Surges forward speed with swept collision protection for 5 seconds.",
              },
              {
                icon: Compass,
                title: "Distance-Scaled Speed",
                desc: "Running speed increases smoothly as your distance climbs.",
              },
              {
                icon: Trophy,
                title: "Persistent Best Records",
                desc: "Tracks your all-time Best Distance and Best Score locally and in your profile.",
              },
            ].map((f) => {
              const Icon = f.icon;
              return (
                <div
                  key={f.title}
                  className="rounded-xl border border-[#E7EAE6] bg-[#F6F7F5] p-5 space-y-2"
                >
                  <Icon className="h-5 w-5 text-[#2E6F40]" />
                  <h3 className="text-sm font-semibold text-[#191D19]">{f.title}</h3>
                  <p className="text-xs text-[#747B75] leading-relaxed">{f.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION E — Controls & Personal Records */}
      <section className="border-b border-[#E7EAE6] bg-[#F6F7F5] py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-4">
            <h2 className="text-2xl font-semibold tracking-tight text-[#191D19]">
              How to Play
            </h2>
            <p className="text-sm text-[#747B75]">
              Run, dodge obstacles, collect coins, and survive as long as possible.
            </p>
            <div className="grid sm:grid-cols-2 gap-3 pt-1">
              {[
                { key: "A / D  or  ← / →", action: "Move Left / Right" },
                { key: "W / Space / ↑", action: "Jump" },
                { key: "S / ↓", action: "Slide" },
                { key: "Swipe (Mobile)", action: "Lane switch, jump & slide" },
              ].map((c) => (
                <div
                  key={c.key}
                  className="flex items-center justify-between rounded-xl border border-[#E7EAE6] bg-white px-4 py-3"
                >
                  <span className="text-xs text-[#747B75]">{c.action}</span>
                  <kbd className="rounded-md border border-[#E7EAE6] bg-[#F6F7F5] px-2.5 py-1 text-xs font-mono text-[#191D19] shrink-0 ml-2">
                    {c.key}
                  </kbd>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 space-y-4">
            <h2 className="text-2xl font-semibold tracking-tight text-[#191D19]">
              Personal Records
            </h2>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-[#E7EAE6] bg-white p-5 text-center">
                <p className="text-2xl font-semibold text-[#191D19]">{bestDistance}m</p>
                <p className="text-xs text-[#747B75] mt-1">Best Distance</p>
              </div>
              <div className="rounded-xl border border-[#E7EAE6] bg-white p-5 text-center">
                <p className="text-2xl font-semibold text-[#191D19]">{bestScore}</p>
                <p className="text-xs text-[#747B75] mt-1">Best Score</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION F — More Adventures */}
      <section className="bg-white py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 space-y-6">
          <h2 className="text-2xl font-semibold tracking-tight text-[#191D19]">
            Explore More Adventures
          </h2>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {relatedGames.map((g) => (
              <GameCard key={g.id} game={g} />
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
