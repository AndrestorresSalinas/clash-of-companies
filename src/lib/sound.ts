"use client";
// Tiny WebAudio synth: no audio assets needed.
let ctx: AudioContext | null = null;
let enabled = true;

export function setSoundEnabled(v: boolean) {
  enabled = v;
}

function tone(freq: number, start: number, dur: number, type: OscillatorType = "square", gain = 0.05) {
  if (!ctx) return;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, ctx.currentTime + start);
  g.gain.setValueAtTime(gain, ctx.currentTime + start);
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + start + dur);
  o.connect(g).connect(ctx.destination);
  o.start(ctx.currentTime + start);
  o.stop(ctx.currentTime + start + dur + 0.02);
}

export type Sfx = "click" | "buy" | "error" | "unlock" | "quarter" | "event" | "fanfare";

export function play(sfx: Sfx) {
  if (!enabled || typeof window === "undefined") return;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === "suspended") void ctx.resume();
    switch (sfx) {
      case "click": tone(660, 0, 0.05, "square", 0.03); break;
      case "buy": tone(523, 0, 0.08); tone(784, 0.07, 0.12); break;
      case "error": tone(180, 0, 0.15, "sawtooth", 0.04); tone(140, 0.12, 0.2, "sawtooth", 0.04); break;
      case "unlock": [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.07, 0.14, "triangle", 0.06)); break;
      case "quarter": tone(392, 0, 0.1, "triangle"); tone(523, 0.1, 0.1, "triangle"); tone(659, 0.2, 0.2, "triangle"); break;
      case "event": tone(880, 0, 0.1, "square", 0.04); tone(660, 0.12, 0.1, "square", 0.04); tone(880, 0.24, 0.1, "square", 0.04); break;
      case "fanfare": [392, 523, 659, 784, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.11, 0.2, "triangle", 0.07)); break;
    }
  } catch {
    /* audio not available */
  }
}
