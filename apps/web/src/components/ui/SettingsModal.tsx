"use client";

import * as React from "react";
import { Modal } from "@/components/ui/modal";
import { useProgressionStore } from "@/stores/useProgressionStore";
import { Button } from "@/components/ui/button";

export function SettingsModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { settings, updateSettings } = useProgressionStore();

  return (
    <Modal open={open} onClose={onClose} title="Game Settings">
      <div className="space-y-5 text-sm">
        <div className="space-y-1.5">
          <div className="flex justify-between text-xs text-slate-300">
            <span>Sound Effects Volume</span>
            <span className="font-mono">{settings.soundVolume}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={settings.soundVolume}
            onChange={(e) => updateSettings({ soundVolume: Number(e.target.value) })}
            className="w-full accent-blue-500"
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex justify-between text-xs text-slate-300">
            <span>Music Volume</span>
            <span className="font-mono">{settings.musicVolume}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={settings.musicVolume}
            onChange={(e) => updateSettings({ musicVolume: Number(e.target.value) })}
            className="w-full accent-violet-500"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs text-slate-300 block">3D Graphics Quality</label>
          <div className="grid grid-cols-3 gap-2">
            {(["low", "medium", "high"] as const).map((q) => (
              <button
                key={q}
                onClick={() => updateSettings({ graphicsQuality: q })}
                className={`rounded-xl py-2 text-xs font-medium capitalize border cursor-pointer ${
                  settings.graphicsQuality === q
                    ? "border-blue-500 bg-blue-500/20 text-blue-200"
                    : "border-slate-800 bg-[#151C2C] text-slate-400"
                }`}
              >
                {q}
              </button>
            ))}
          </div>
        </div>

        <label className="flex items-center justify-between rounded-xl border border-slate-800 bg-[#151C2C]/60 px-3.5 py-2.5 cursor-pointer">
          <span className="text-xs text-slate-200">Reduced Motion</span>
          <input
            type="checkbox"
            checked={settings.reducedMotion}
            onChange={(e) => updateSettings({ reducedMotion: e.target.checked })}
            className="accent-blue-500 h-4 w-4"
          />
        </label>

        <label className="flex items-center justify-between rounded-xl border border-slate-800 bg-[#151C2C]/60 px-3.5 py-2.5 cursor-pointer">
          <span className="text-xs text-slate-200">Auto Bot Fallback (Online Queue)</span>
          <input
            type="checkbox"
            checked={settings.autoBotFallback}
            onChange={(e) => updateSettings({ autoBotFallback: e.target.checked })}
            className="accent-blue-500 h-4 w-4"
          />
        </label>

        <Button variant="primary" className="w-full" onClick={onClose}>
          Save & Close
        </Button>
      </div>
    </Modal>
  );
}
