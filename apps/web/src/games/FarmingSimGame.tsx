"use client";

import * as React from "react";
import { Save, FolderOpen, Sun, CloudRain, Coins, Sprout } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useAuthStore } from "@/stores/useAuthStore";
import { useUiStore } from "@/stores/useUiStore";
import { createClient } from "@/lib/supabase/client";
import { sfx } from "@/lib/audio/sfx";
import { cn } from "@/lib/utils";

interface Plot {
  crop: "wheat" | "corn" | "berry" | null;
  stage: number; // 0 = empty, 1 = planted, 2 = growing, 3 = ready
  watered: boolean;
}

interface FarmSave {
  money: number;
  day: number;
  weather: "sunny" | "rainy";
  sprinklerLevel: number;
  plots: Plot[];
}

const CROPS = {
  wheat: { label: "Wheat", seedCost: 10, sellPrice: 28, icon: "🌾" },
  corn: { label: "Corn", seedCost: 25, sellPrice: 65, icon: "🌽" },
  berry: { label: "Starberry", seedCost: 50, sellPrice: 140, icon: "🫐" },
};

const SAVE_KEY = "pv_save_farming_sim";

export default function FarmingSimGame({
  restartKey,
  soundVol,
}: {
  restartKey: number;
  soundVol: number;
}) {
  const { userId } = useAuthStore();
  const { pushToast } = useUiStore();
  const [selectedCrop, setSelectedCrop] = React.useState<keyof typeof CROPS>("wheat");
  const [farm, setFarm] = React.useState<FarmSave>(() => ({
    money: 150,
    day: 1,
    weather: "sunny",
    sprinklerLevel: 0,
    plots: Array.from({ length: 16 }, () => ({ crop: null, stage: 0, watered: false })),
  }));

  React.useEffect(() => {
    setFarm({
      money: 150,
      day: 1,
      weather: "sunny",
      sprinklerLevel: 0,
      plots: Array.from({ length: 16 }, () => ({ crop: null, stage: 0, watered: false })),
    });
  }, [restartKey]);

  const handlePlotClick = (idx: number) => {
    const plot = farm.plots[idx];
    if (!plot.crop) {
      const cost = CROPS[selectedCrop].seedCost;
      if (farm.money < cost) {
        pushToast({ title: "Not enough gold for seeds", variant: "error" });
        return;
      }
      const nextPlots = [...farm.plots];
      nextPlots[idx] = {
        crop: selectedCrop,
        stage: 1,
        watered: farm.weather === "rainy" || farm.sprinklerLevel > 0,
      };
      setFarm((f) => ({ ...f, money: f.money - cost, plots: nextPlots }));
      sfx.click(soundVol);
    } else if (plot.stage === 3) {
      const earned = CROPS[plot.crop].sellPrice;
      const nextPlots = [...farm.plots];
      nextPlots[idx] = { crop: null, stage: 0, watered: false };
      setFarm((f) => ({ ...f, money: f.money + earned, plots: nextPlots }));
      sfx.coin(soundVol);
    } else if (!plot.watered) {
      const nextPlots = [...farm.plots];
      nextPlots[idx] = { ...plot, watered: true };
      setFarm((f) => ({ ...f, plots: nextPlots }));
      sfx.move(soundVol);
    }
  };

  const nextDay = () => {
    const nextWeather: FarmSave["weather"] = Math.random() < 0.35 ? "rainy" : "sunny";
    setFarm((f) => ({
      ...f,
      day: f.day + 1,
      weather: nextWeather,
      plots: f.plots.map((p) => {
        if (!p.crop) return p;
        const nextStage = p.watered ? Math.min(3, p.stage + 1) : p.stage;
        return {
          ...p,
          stage: nextStage,
          watered: nextWeather === "rainy" || f.sprinklerLevel > 0,
        };
      }),
    }));
    sfx.move(soundVol);
  };

  const upgradeSprinklers = () => {
    const cost = 120 * (farm.sprinklerLevel + 1);
    if (farm.money < cost) {
      pushToast({ title: `Need $${cost} to upgrade sprinklers`, variant: "error" });
      return;
    }
    setFarm((f) => ({
      ...f,
      money: f.money - cost,
      sprinklerLevel: f.sprinklerLevel + 1,
    }));
    sfx.win(soundVol);
  };

  const handleSave = async () => {
    window.localStorage.setItem(SAVE_KEY, JSON.stringify(farm));
    const supabase = createClient();
    if (supabase && userId) {
      await supabase.from("simulation_saves").upsert(
        { user_id: userId, game_id: "farming-sim", save_data: farm, updated_at: new Date().toISOString() },
        { onConflict: "user_id,game_id" }
      );
    }
    pushToast({ title: "Farm saved!", variant: "success" });
  };

  const handleLoad = async () => {
    const raw = window.localStorage.getItem(SAVE_KEY);
    if (raw) {
      setFarm(JSON.parse(raw) as FarmSave);
      pushToast({ title: "Farm loaded!", variant: "success" });
    } else {
      pushToast({ title: "No farm save found", variant: "error" });
    }
  };

  return (
    <div className="flex flex-col items-center gap-4 w-full max-w-2xl">
      <div className="flex flex-wrap items-center justify-between gap-2 w-full rounded-2xl border border-slate-800 bg-[#121827] px-4 py-3">
        <div className="flex flex-wrap gap-2">
          <Badge variant="warning"><Coins className="h-3 w-3" />${farm.money}</Badge>
          <Badge variant="primary">Day {farm.day}</Badge>
          <Badge variant={farm.weather === "rainy" ? "secondary" : "default"}>
            {farm.weather === "rainy" ? <CloudRain className="h-3 w-3" /> : <Sun className="h-3 w-3" />}
            {farm.weather}
          </Badge>
        </div>
        <div className="flex gap-1.5">
          <Button size="sm" variant="primary" onClick={nextDay}>Next Day →</Button>
          <Button size="sm" variant="secondary" onClick={handleSave}><Save className="h-3.5 w-3.5" /></Button>
          <Button size="sm" variant="outline" onClick={handleLoad}><FolderOpen className="h-3.5 w-3.5" /></Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2">
        {(Object.keys(CROPS) as Array<keyof typeof CROPS>).map((k) => (
          <Button
            key={k}
            size="sm"
            variant={selectedCrop === k ? "primary" : "secondary"}
            onClick={() => setSelectedCrop(k)}
          >
            {CROPS[k].icon} {CROPS[k].label} (${CROPS[k].seedCost} → ${CROPS[k].sellPrice})
          </Button>
        ))}
        <Button size="sm" variant="outline" onClick={upgradeSprinklers}>
          <Sprout className="h-3.5 w-3.5" />
          Sprinkler Lv.{farm.sprinklerLevel} (${120 * (farm.sprinklerLevel + 1)})
        </Button>
      </div>

      <div className="grid grid-cols-4 gap-2.5 p-4 rounded-2xl border border-slate-800 bg-[#0A130C]">
        {farm.plots.map((p, idx) => (
          <button
            key={idx}
            onClick={() => handlePlotClick(idx)}
            className={cn(
              "h-20 w-20 sm:h-24 sm:w-24 rounded-2xl border-2 flex flex-col items-center justify-center gap-1 cursor-pointer transition-all",
              p.watered ? "border-cyan-500/50 bg-[#1B2B1E]" : "border-amber-900/50 bg-[#23190F]",
              p.stage === 3 && "ring-2 ring-emerald-400"
            )}
          >
            <span className="text-2xl">
              {!p.crop ? "🟫" : p.stage === 1 ? "🌱" : p.stage === 2 ? "🌿" : CROPS[p.crop].icon}
            </span>
            <span className="text-[10px] text-slate-300">
              {!p.crop
                ? "Plant"
                : p.stage === 3
                ? "Harvest!"
                : p.watered
                ? "Watered"
                : "Water me"}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
