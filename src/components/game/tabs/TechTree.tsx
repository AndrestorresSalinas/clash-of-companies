"use client";

import { motion } from "framer-motion";
import { Check, Clock, Lock, Sparkles } from "lucide-react";
import { BRANCHES, UPGRADES, UPGRADE_BY_ID } from "@/engine/data";
import { buyUpgrade } from "@/engine/game";
import { canBuyUpgrade, upgradeStatus } from "@/engine/upgrades";
import type { Upgrade, UpgradeBranch } from "@/engine/types";
import { fmtMoney } from "@/engine/util";
import { useGame } from "@/lib/store";

const ICONS: Record<string, string> = {
  solar_panels: "☀️", smart_grid: "🧠", wind_turbines: "🌬️", energy_storage: "🔋",
  recycling_infra: "♻️", material_recovery: "🧲", waste_reduction: "🗑️", reusable_packaging: "📦",
  route_optimisation: "🗺️", ev_fleet: "🚐", sustainable_suppliers: "🤝", low_carbon_distribution: "🚲",
  sustainable_design: "✏️", biodegradable_materials: "🌱", alternative_materials: "🍄", green_manufacturing: "🏭",
};

function Node({ u }: { u: Upgrade }) {
  const { state, act } = useGame();
  if (!state) return null;
  const st = upgradeStatus(state, u.id);
  const can = canBuyUpgrade(state, u.id);
  const color = BRANCHES[u.branch].color;
  const owned = state.upgrades.find((x) => x.id === u.id);
  return (
    <motion.div
      layout
      initial={false}
      animate={st === "active" ? { scale: [1, 1.04, 1] } : {}}
      transition={{ duration: 0.5 }}
      className={`relative rounded-2xl border-[3px] p-3 ${st === "active" ? "border-midnight text-midnight" : st === "locked" ? "border-cream/10 bg-ink/60 opacity-70" : "border-cream/25 bg-ink"}`}
      style={st === "active" ? { background: color, boxShadow: "4px 4px 0 #0E1A2B" } : st === "building" ? { borderColor: color } : undefined}
    >
      <div className="flex items-start gap-2">
        <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 text-xl ${st === "active" ? "border-midnight bg-cream" : "border-cream/20 bg-panel"}`}>
          {st === "locked" ? <Lock size={16} /> : ICONS[u.id]}
        </div>
        <div className="min-w-0 flex-1">
          <div className="font-display text-[13px] leading-tight">{u.name}</div>
          <div className={`text-[11px] ${st === "active" ? "text-midnight/70" : "text-cream/55"}`}>Tier {u.tier} · {fmtMoney(u.cost)} · {u.buildTime}Q build</div>
        </div>
      </div>
      <p className={`mt-2 text-[11px] leading-snug ${st === "active" ? "text-midnight/80" : "text-cream/70"}`}>{u.description}</p>
      <div className="mt-2 space-y-0.5 text-[11px]">
        <div>💰 {u.financialBenefit}</div>
        <div>🌿 {u.esgBenefit}</div>
        {u.requires.length > 0 && <div className={st === "active" ? "text-midnight/60" : "text-cream/45"}>Requires: {u.requires.map((r) => UPGRADE_BY_ID[r].name).join(" + ")}</div>}
      </div>
      <div className="mt-3">
        {st === "active" && <div className="flex items-center gap-1 font-display text-xs"><Check size={14} /> Online</div>}
        {st === "building" && <div className="flex items-center gap-1 text-xs font-semibold" style={{ color }}><Clock size={14} /> Online in {owned?.roundsLeft}Q</div>}
        {(st === "available" || st === "locked") && (
          <button
            disabled={!can.ok}
            onClick={() => act((s) => buyUpgrade(s, u.id), { sfx: "buy" })}
            className="w-full rounded-xl border-[3px] border-midnight px-3 py-1.5 font-display text-xs uppercase text-midnight shadow-retro transition enabled:hover:-translate-y-0.5 disabled:opacity-40"
            style={{ background: can.ok ? color : "#3a4752" }}
            title={can.reason}
          >
            {can.ok ? <span className="inline-flex items-center gap-1"><Sparkles size={12} /> Unlock {fmtMoney(u.cost)}</span> : can.reason}
          </button>
        )}
      </div>
    </motion.div>
  );
}

export default function TechTree() {
  const { state } = useGame();
  if (!state) return null;
  const branches = Object.keys(BRANCHES) as UpgradeBranch[];
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="font-display text-2xl text-purple sm:text-3xl">Technology tree</h1>
          <p className="text-sm text-cream/70">Spend capital to unlock technologies. Each takes time to build, then pays back in costs and ESG. Upkeep is 2% of cost per quarter.</p>
        </div>
        <div className="rounded-xl border-2 border-midnight bg-lime px-3 py-1.5 font-display text-sm text-midnight shadow-retro">{fmtMoney(state.capital)} available</div>
      </div>
      <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-4">
        {branches.map((b) => (
          <div key={b} className="rounded-3xl border-2 border-cream/10 bg-panel/70 p-3">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-display text-base" style={{ color: BRANCHES[b].color }}>{BRANCHES[b].name}</h2>
              <span className="text-xs text-cream/50">{UPGRADES.filter((u) => u.branch === b && upgradeStatus(state, u.id) === "active").length}/4</span>
            </div>
            <div className="space-y-2">
              {[1, 2, 3].map((tier) => (
                <div key={tier} className="space-y-2">
                  {tier > 1 && <div className="mx-auto h-3 w-1 rounded" style={{ background: BRANCHES[b].color, opacity: 0.4 }} />}
                  <div className={`grid gap-2 ${UPGRADES.filter((u) => u.branch === b && u.tier === tier).length > 1 ? "sm:grid-cols-2 md:grid-cols-1 xl:grid-cols-2 2xl:grid-cols-1" : ""}`}>
                    {UPGRADES.filter((u) => u.branch === b && u.tier === tier).map((u) => <Node key={u.id} u={u} />)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
