"use client";

let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!audioCtx) {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (Ctx) audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  freq: number,
  duration: number,
  type: OscillatorType = "sine",
  volume = 0.15
) {
  const ctx = getCtx();
  if (!ctx || volume <= 0) return;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime);
  gain.gain.setValueAtTime(volume, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + duration);
}

export const sfx = {
  click: (vol = 0.12) => playTone(520, 0.06, "triangle", vol),
  move: (vol = 0.12) => playTone(380, 0.08, "sine", vol),
  coin: (vol = 0.14) => {
    playTone(880, 0.08, "sine", vol);
    setTimeout(() => playTone(1174, 0.12, "sine", vol), 65);
  },
  jump: (vol = 0.12) => playTone(320, 0.12, "triangle", vol),
  hit: (vol = 0.18) => playTone(140, 0.18, "sawtooth", vol),
  win: (vol = 0.16) => {
    playTone(523, 0.12, "triangle", vol);
    setTimeout(() => playTone(659, 0.12, "triangle", vol), 100);
    setTimeout(() => playTone(784, 0.22, "triangle", vol), 200);
  },
  lose: (vol = 0.14) => {
    playTone(300, 0.15, "sawtooth", vol);
    setTimeout(() => playTone(220, 0.25, "sawtooth", vol), 140);
  },
};
