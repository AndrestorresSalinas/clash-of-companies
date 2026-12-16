/**
 * Headless strategy runner — plays full games with scripted strategies.
 * Used by tests to verify balance and determinism.
 */
import { EVENT_BY_ID, UPGRADES } from "./data";
import { optionAvailability } from "./events";
import { advance, buyUpgrade, createGame, endQuarter, operate, resolveEvent, setDecisions, type OperationId } from "./game";
import type { Decisions, GameState, IndustryId } from "./types";

export interface Strategy {
  name: string;
  decisions: Partial<Decisions>;
  upgradeOrder: string[];
  /** Keep at least this much cash after buying upgrades. */
  reserve: number;
  operations?: (s: GameState) => OperationId[];
  eventPreference: "first" | "green" | "cheap";
}

export const STRATEGIES: Record<string, Strategy> = {
  idle: { name: "Status quo", decisions: {}, upgradeOrder: [], reserve: Infinity, eventPreference: "first" },
  profit: {
    name: "Profit maximiser",
    decisions: { energyMix: "fossil", wages: "low", suppliers: "cheapest", utilisation: 105, marketing: 100_000, price: "standard" },
    upgradeOrder: [], reserve: 200_000, eventPreference: "cheap",
    operations: (s) => (s.capital > 1_500_000 && s.productionCapacity < 120 ? ["expand_capacity", "expand_energy", "hire", "hire"] : []),
  },
  balanced: {
    name: "Balanced",
    decisions: { energyMix: "grid", wages: "market", suppliers: "certified", utilisation: 105, marketing: 75_000, community: 30_000, price: "premium" },
    upgradeOrder: ["route_optimisation", "solar_panels", "recycling_infra", "sustainable_design", "smart_grid", "waste_reduction", "sustainable_suppliers", "wind_turbines", "material_recovery", "alternative_materials", "biodegradable_materials", "ev_fleet", "energy_storage", "reusable_packaging", "green_manufacturing", "low_carbon_distribution"],
    reserve: 250_000, eventPreference: "green",
  },
  green: {
    name: "Green idealist",
    decisions: { energyMix: "renewable", wages: "high", suppliers: "certified", utilisation: 100, marketing: 50_000, community: 80_000, price: "premium" },
    upgradeOrder: UPGRADES.map((u) => u.id),
    reserve: 50_000, eventPreference: "green",
  },
};

const GREEN_PICKS = new Set(["invest", "hedge", "pledge", "local", "buy", "comply", "purpose", "launch", "negotiate", "recycle", "accept", "switch", "resilient"]);

export function playGame(strategy: Strategy, industry: IndustryId = "technology", seed = 12345) {
  let s = createGame({ name: "Bot", university: "Hult International Business School", squad: "Solo", logo: "leaf" }, { name: `${strategy.name} Inc`, industry }, seed);
  const step = (r: ReturnType<typeof advance>) => {
    if (!r.ok) throw new Error(r.error);
    s = r.state;
  };
  while (s.phase !== "finished") {
    if (s.phase === "event" && s.pendingEvent) {
      const ev = EVENT_BY_ID[s.pendingEvent];
      const avail = ev.options.filter((o) => optionAvailability(s, ev, o).ok);
      let pick = avail[0];
      if (strategy.eventPreference === "green") pick = avail.find((o) => GREEN_PICKS.has(o.id)) ?? avail[0];
      if (strategy.eventPreference === "cheap") pick = avail.find((o) => !o.effect.capital || o.effect.capital > 0) ?? avail[0];
      step(resolveEvent(s, pick.id));
    }
    const dr = setDecisions(s, strategy.decisions);
    if (dr.ok) s = dr.state;
    for (const op of strategy.operations?.(s) ?? []) {
      const r = operate(s, op);
      if (r.ok) s = r.state;
    }
    for (const id of strategy.upgradeOrder) {
      const r = buyUpgrade(s, id);
      if (r.ok && r.state.capital >= strategy.reserve) s = r.state;
    }
    step(endQuarter(s));
    step(advance(s));
  }
  return s;
}
