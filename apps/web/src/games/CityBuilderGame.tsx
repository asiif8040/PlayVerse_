"use client";

import * as React from "react";
import { Save, FolderOpen, Coins, Users, Zap, Droplets, Smile } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useAuthStore } from "@/stores/useAuthStore";
import { useUiStore } from "@/stores/useUiStore";
import { createClient } from "@/lib/supabase/client";
import { sfx } from "@/lib/audio/sfx";
import { cn } from "@/lib/utils";

type TileType = "empty" | "road" | "res" | "com" | "ind" | "power" | "water";

interface CitySave {
  grid: TileType[];
  money: number;
  taxRate: number;
  day: number;
}

const TOOLS: { id: TileType; label: string; cost: number; color: string; short: string }[] = [
  { id: "road", label: "Road", cost: 20, color: "bg-slate-600", short: "R" },
  { id: "res", label: "Residential", cost: 80, color: "bg-emerald-600", short: "H" },
  { id: "com", label: "Commercial", cost: 120, color: "bg-blue-600", short: "C" },
  { id: "ind", label: "Industrial", cost: 150, color: "bg-amber-600", short: "I" },
  { id: "power", label: "Power Plant", cost: 250, color: "bg-yellow-500 text-slate-950", short: "⚡" },
  { id: "water", label: "Water Tower", cost: 200, color: "bg-cyan-500 text-slate-950", short: "💧" },
  { id: "empty", label: "Bulldoze", cost: 10, color: "bg-rose-700", short: "×" },
];

const SAVE_KEY = "pv_save_city_builder";

export default function CityBuilderGame({
  paused,
  restartKey,
  soundVol,
}: {
  paused: boolean;
  restartKey: number;
  soundVol: number;
}) {
  const { userId } = useAuthStore();
  const { pushToast } = useUiStore();
  const [tool, setTool] = React.useState<TileType>("res");
  const [city, setCity] = React.useState<CitySave>(() => ({
    grid: Array<TileType>(64).fill("empty"),
    money: 1200,
    taxRate: 10,
    day: 1,
  }));

  React.useEffect(() => {
    setCity({
      grid: Array<TileType>(64).fill("empty"),
      money: 1200,
      taxRate: 10,
      day: 1,
    });
  }, [restartKey]);

  const counts = React.useMemo(() => {
    const c = { res: 0, com: 0, ind: 0, power: 0, water: 0 };
    for (const t of city.grid) {
      if (t in c) c[t as keyof typeof c]++;
    }
    const powerSupply = c.power * 6;
    const waterSupply = c.water * 6;
    const demand = c.res + c.com + c.ind;
    const hasUtilities = powerSupply >= demand && waterSupply >= demand;
    const pop = c.res * (hasUtilities ? 25 : 10);
    const happiness = Math.max(
      15,
      Math.min(100, (hasUtilities ? 85 : 45) - Math.max(0, city.taxRate - 12) * 3 - c.ind * 2)
    );
    return { ...c, powerSupply, waterSupply, demand, pop, happiness };
  }, [city.grid, city.taxRate]);

  // Simulation tick every 3s
  React.useEffect(() => {
    if (paused) return;
    const t = setInterval(() => {
      setCity((prev) => {
        const income = Math.round(
          (counts.pop * prev.taxRate) / 10 + counts.com * 20 + counts.ind * 30
        );
        return { ...prev, money: prev.money + income, day: prev.day + 1 };
      });
    }, 3000);
    return () => clearInterval(t);
  }, [paused, counts.pop, counts.com, counts.ind]);

  const placeTile = (idx: number) => {
    if (paused) return;
    const meta = TOOLS.find((t) => t.id === tool)!;
    if (city.money < meta.cost) {
      pushToast({ title: "Not enough funds", variant: "error" });
      return;
    }
    setCity((prev) => {
      const nextGrid = [...prev.grid];
      nextGrid[idx] = tool;
      return { ...prev, grid: nextGrid, money: prev.money - meta.cost };
    });
    sfx.click(soundVol);
  };

  const handleSave = async () => {
    window.localStorage.setItem(SAVE_KEY, JSON.stringify(city));
    const supabase = createClient();
    if (supabase && userId) {
      await supabase.from("simulation_saves").upsert(
        { user_id: userId, game_id: "city-builder", save_data: city, updated_at: new Date().toISOString() },
        { onConflict: "user_id,game_id" }
      );
    }
    sfx.coin(soundVol);
    pushToast({ title: "City saved!", variant: "success" });
  };

  const handleLoad = async () => {
    const supabase = createClient();
    if (supabase && userId) {
      const { data } = await supabase
        .from("simulation_saves")
        .select("save_data")
        .eq("user_id", userId)
        .eq("game_id", "city-builder")
        .maybeSingle();
      if (data?.save_data) {
        setCity(data.save_data as CitySave);
        pushToast({ title: "Loaded cloud city save!", variant: "success" });
        return;
      }
    }
    const raw = window.localStorage.getItem(SAVE_KEY);
    if (raw) {
      setCity(JSON.parse(raw) as CitySave);
      pushToast({ title: "Loaded local city save!", variant: "success" });
    } else {
      pushToast({ title: "No saved city found", variant: "error" });
    }
  };

  return (
    <div className="flex flex-col items-center gap-4 w-full max-w-3xl">
      {/* HUD */}
      <div className="flex flex-wrap items-center justify-between gap-2 w-full rounded-2xl border border-slate-800 bg-[#121827] px-4 py-3">
        <div className="flex flex-wrap gap-2">
          <Badge variant="warning"><Coins className="h-3 w-3" />${city.money}</Badge>
          <Badge variant="primary"><Users className="h-3 w-3" />Pop: {counts.pop}</Badge>
          <Badge variant={counts.powerSupply >= counts.demand ? "success" : "danger"}>
            <Zap className="h-3 w-3" />{counts.powerSupply}/{counts.demand}
          </Badge>
          <Badge variant={counts.waterSupply >= counts.demand ? "success" : "danger"}>
            <Droplets className="h-3 w-3" />{counts.waterSupply}/{counts.demand}
          </Badge>
          <Badge variant="secondary"><Smile className="h-3 w-3" />{counts.happiness}%</Badge>
        </div>
        <div className="flex gap-1.5">
          <Button size="sm" variant="secondary" onClick={handleSave}>
            <Save className="h-3.5 w-3.5" />Save
          </Button>
          <Button size="sm" variant="outline" onClick={handleLoad}>
            <FolderOpen className="h-3.5 w-3.5" />Load
          </Button>
        </div>
      </div>

      {/* Tools + Tax */}
      <div className="flex flex-wrap items-center justify-center gap-1.5">
        {TOOLS.map((t) => (
          <Button
            key={t.id}
            size="sm"
            variant={tool === t.id ? "primary" : "secondary"}
            onClick={() => setTool(t.id)}
          >
            {t.label} (${t.cost})
          </Button>
        ))}
        <div className="flex items-center gap-1.5 ml-2 text-xs text-slate-300">
          <span>Tax {city.taxRate}%</span>
          <input
            type="range"
            min={5}
            max={25}
            value={city.taxRate}
            onChange={(e) => setCity((c) => ({ ...c, taxRate: Number(e.target.value) }))}
            className="w-20 accent-blue-500"
          />
        </div>
      </div>

      {/* 8x8 City Grid */}
      <div className="grid grid-cols-8 gap-1.5 p-3 rounded-2xl border border-slate-800 bg-[#070B14]">
        {city.grid.map((tile, idx) => {
          const meta = TOOLS.find((t) => t.id === tile);
          return (
            <button
              key={idx}
              onClick={() => placeTile(idx)}
              className={cn(
                "h-10 w-10 sm:h-12 sm:w-12 rounded-lg border border-slate-800 text-xs font-bold flex items-center justify-center cursor-pointer transition-transform hover:scale-105",
                tile === "empty" ? "bg-[#0F172A] text-slate-700" : meta?.color
              )}
            >
              {tile === "empty" ? "·" : meta?.short}
            </button>
          );
        })}
      </div>
    </div>
  );
}
