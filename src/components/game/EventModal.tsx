"use client";

import { motion } from "framer-motion";
import { AlertTriangle, Sparkles, TrendingUp } from "lucide-react";
import { useEffect } from "react";
import { EVENT_BY_ID } from "@/engine/data";
import { describeEffect, optionAvailability } from "@/engine/events";
import { resolveEvent } from "@/engine/game";
import { fmtMoney } from "@/engine/util";
import { useGame } from "@/lib/store";

const KIND = {
  crisis: { label: "Crisis", color: "#FF8A2F", Icon: AlertTriangle },
  opportunity: { label: "Opportunity", color: "#6FDC1E", Icon: Sparkles },
  market: { label: "Market shift", color: "#2ED3E6", Icon: TrendingUp },
};

export default function EventModal() {
  const { state, act, sfx } = useGame();
  useEffect(() => sfx("event"), [sfx]);
  if (!state?.pendingEvent) return null;
  const ev = EVENT_BY_ID[state.pendingEvent];
  const k = KIND[ev.kind];
  const lastEmissions = state.history.at(-1)?.metrics.emissions ?? 0;

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-midnight/80 p-3 backdrop-blur-sm sm:items-center">
      <motion.div
        initial={{ y: 80, opacity: 0, rotate: -2 }}
        animate={{ y: 0, opacity: 1, rotate: 0 }}
        transition={{ type: "spring", stiffness: 160, damping: 16 }}
        className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl border-4 border-midnight bg-cream text-midnight"
        style={{ boxShadow: `8px 8px 0 0 ${k.color}` }}
        role="dialog" aria-modal="true" aria-labelledby="event-title"
      >
        <div className="relative overflow-hidden rounded-t-[20px] border-b-4 border-midnight px-6 py-5" style={{ background: k.color }}>
          <div className="sunburst absolute inset-0" />
          <div className="relative">
            <div className="flex items-center gap-2 font-display text-xs uppercase tracking-[0.25em]">
              <k.Icon size={16} /> Breaking · {k.label} · Q{state.round}
            </div>
            <h2 id="event-title" className="mt-1 font-groovy text-3xl leading-tight sm:text-4xl">{ev.title}</h2>
            <p className="mt-1 font-semibold">{ev.headline}</p>
          </div>
        </div>
        <div className="p-6">
          <p>{ev.description}</p>
          {ev.id === "carbon_tax" && lastEmissions > 0 && (
            <p className="mt-2 rounded-xl border-2 border-midnight bg-orange/30 px-3 py-2 text-sm font-semibold">
              At last quarter&apos;s emissions (~{Math.round(lastEmissions)} tCO₂), that&apos;s about <b>{fmtMoney(lastEmissions * 50)}</b> extra cost every quarter.
            </p>
          )}
          <div className="mt-5 grid gap-3">
            {ev.options.map((o, i) => {
              const av = optionAvailability(state, ev, o);
              return (
                <button
                  key={o.id}
                  disabled={!av.ok}
                  onClick={() => act((s) => resolveEvent(s, o.id), { sfx: "buy" })}
                  className="group rounded-2xl border-[3px] border-midnight bg-white/60 p-4 text-left transition enabled:hover:-translate-y-0.5 enabled:hover:bg-lime enabled:hover:shadow-retro disabled:opacity-45"
                >
                  <div className="flex items-start gap-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 border-midnight bg-midnight font-display text-sm text-lime">{String.fromCharCode(65 + i)}</span>
                    <div className="flex-1">
                      <div className="font-display text-base">{o.label}</div>
                      <div className="text-sm text-midnight/75">{o.description}</div>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {describeEffect(o).map((c) => (
                          <span key={c} className="rounded-full border-2 border-midnight bg-cream px-2 py-0.5 text-[11px] font-bold">{c}</span>
                        ))}
                      </div>
                      {!av.ok && <div className="mt-1 text-xs font-bold text-orange">🔒 {av.reason}</div>}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
          <p className="mt-4 text-xs text-midnight/60">Consequences are calculated by the game engine and applied to next quarter&apos;s results.</p>
        </div>
      </motion.div>
    </div>
  );
}
