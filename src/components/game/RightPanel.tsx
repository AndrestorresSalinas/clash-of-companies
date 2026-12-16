"use client";

import { AlertTriangle, Lightbulb, Newspaper, Target, Zap } from "lucide-react";
import { useMemo } from "react";
import { CHALLENGES, challengeProgress } from "@/engine/challenges";
import { UPGRADE_BY_ID } from "@/engine/data";
import { upgradeStatus } from "@/engine/upgrades";
import type { GameState, QuarterResult } from "@/engine/types";
import { fmtMoney } from "@/engine/util";
import { useGame } from "@/lib/store";
import { Bar, Panel } from "../ui";
import { projection } from "./derive";
import type { TabId } from "./Shell";

export interface Recommendation {
  text: string;
  tab: TabId;
}

export function recommendations(s: GameState, p: QuarterResult): Recommendation[] {
  const r: Recommendation[] = [];
  if (p.profit < 0) r.push({ text: `Projected loss of ${fmtMoney(-p.profit)} — review pricing, wages and spend.`, tab: "operations" });
  if (p.unitsProduced > p.unitsSold) r.push({ text: `${p.unitsProduced - p.unitsSold} units would go unsold. Lower utilisation to cut waste and cost.`, tab: "operations" });
  if (p.demand > p.unitsProduced * 1.15) r.push({ text: `Demand (${p.demand}) beats output (${p.unitsProduced}). Raise utilisation or expand capacity.`, tab: "operations" });
  if (s.decisions.energyMix === "fossil") r.push({ text: "Fossil power is cheap today, but carbon taxes and ESG penalties add up.", tab: "operations" });
  if (upgradeStatus(s, "solar_panels") === "available" && s.capital >= UPGRADE_BY_ID.solar_panels.cost) r.push({ text: "Solar panels cut energy bills and emissions — a strong first green investment.", tab: "technology" });
  if (upgradeStatus(s, "route_optimisation") === "available" && s.capital >= 90_000) r.push({ text: "Route optimisation is a cheap win: −15% logistics cost and emissions.", tab: "technology" });
  if (s.decisions.suppliers === "cheapest") r.push({ text: "Certified suppliers lift your supplier-responsibility score (+35).", tab: "operations" });
  if (s.decisions.wages === "low") r.push({ text: "Low wages hurt workforce welfare and invite strikes.", tab: "operations" });
  if (p.esgScore < 50) r.push({ text: "Your ESG is below 50 — half your score depends on it.", tab: "sustainability" });
  if (!r.length) r.push({ text: "Looking strong. Push for a challenge to earn bonus capital.", tab: "challenges" });
  return r.slice(0, 4);
}

export default function RightPanel({ go }: { go: (t: TabId) => void }) {
  const { state } = useGame();
  const p = useMemo(() => (state ? projection(state) : null), [state]);
  if (!state || !p) return null;
  const objectives = CHALLENGES.filter((c) => !state.completedChallenges.some((x) => x.id === c.id))
    .map((c) => ({ c, prog: challengeProgress(state, c.id) }))
    .sort((a, b) => b.prog - a.prog)
    .slice(0, 3);
  const last = state.history.at(-1);
  const alerts: string[] = [];
  if (p.carbonTaxRate > 25) alerts.push(`Carbon tax active: $${p.carbonTaxRate}/tonne (≈ ${fmtMoney(p.costs.carbonTax)} this quarter).`);
  if (last && last.esgSub.carbon < 40) alerts.push("High carbon intensity: smog is visible over your city.");
  if (last && last.metrics.workforceWelfare < 40) alerts.push("Workforce welfare is low — strike risk rising.");
  if (last && last.metrics.renewablePct < 20) alerts.push("Under 20% renewable energy.");
  if (state.debt > 0) alerts.push(`Outstanding debt: ${fmtMoney(state.debt)} at 6%/quarter.`);
  const news = [...state.news].reverse().slice(0, 8);

  return (
    <div className="space-y-3">
      <Panel title={<><Target size={14} /> Objectives</>} accent="#FF8A2F">
        <div className="space-y-3">
          {objectives.map(({ c, prog }) => (
            <button key={c.id} onClick={() => go("challenges")} className="block w-full text-left">
              <div className="flex justify-between text-xs"><span className="font-semibold">{c.badge} {c.title}</span><span className="text-cream/60">{Math.round(prog * 100)}%</span></div>
              <div className="text-[11px] text-cream/55">{c.objective}</div>
              <Bar value={prog * 100} color="#FF8A2F" className="mt-1" />
            </button>
          ))}
          {!objectives.length && <p className="text-xs text-lime">All challenges complete! 🎉</p>}
        </div>
      </Panel>

      {state.phase !== "finished" && <Panel title={<><Lightbulb size={14} /> Recommended</>} accent="#6FDC1E">
        <ul className="space-y-2 text-xs">
          {recommendations(state, p).map((r) => (
            <li key={r.text}>
              <button onClick={() => go(r.tab)} className="w-full rounded-lg bg-ink px-2 py-1.5 text-left hover:bg-forest">→ {r.text}</button>
            </li>
          ))}
        </ul>
      </Panel>}

      {(alerts.length > 0 || state.modifiers.length > 0) && (
        <Panel title={<><AlertTriangle size={14} /> Environmental alerts</>} accent="#FF8A2F">
          <ul className="space-y-1.5 text-xs">
            {alerts.map((a) => <li key={a} className="text-orange">⚠ {a}</li>)}
            {state.modifiers.map((m) => (
              <li key={m.id} className="flex items-center gap-1 text-cream/80"><Zap size={12} className="text-sky" /> {m.label} <span className="text-cream/45">· {m.roundsLeft >= 90 ? "permanent" : `${m.roundsLeft}Q left`}</span></li>
            ))}
          </ul>
        </Panel>
      )}

      <Panel title={<><Newspaper size={14} /> Market news</>} accent="#2ED3E6">
        <ul className="space-y-2 text-xs">
          {news.map((n, i) => (
            <li key={i} className={`border-l-2 pl-2 ${n.kind === "alert" ? "border-orange" : n.kind === "achievement" ? "border-lime" : n.kind === "event" ? "border-purple" : "border-sky"}`}>
              <span className="text-cream/45">Q{n.round} · </span>{n.text}
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}
