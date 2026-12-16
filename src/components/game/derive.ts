import type { CityVisual } from "@/components/City";
import { UPGRADES } from "@/engine/data";
import { simulateQuarter } from "@/engine/finance";
import { netWorth } from "@/engine/scoring";
import type { GameState } from "@/engine/types";

export function cityVisual(s: GameState): CityVisual {
  const last = s.history.at(-1);
  const status: CityVisual["status"] = {};
  for (const u of UPGRADES) {
    const o = s.upgrades.find((x) => x.id === u.id);
    status[u.id] = o ? (o.roundsLeft === 0 ? "active" : "building") : "none";
  }
  const esg = last?.esgScore ?? 50;
  const nw = netWorth(s);
  return {
    hqFloors: Math.round(3 + Math.max(0, nw - 600_000) / 300_000),
    esg,
    fossil: s.decisions.energyMix === "fossil",
    carbonScore: last?.esgSub.carbon ?? 50,
    status,
    capacityLines: Math.max(0, Math.round((s.productionCapacity - 100) / 20)),
    trucks: Math.max(1, Math.min(5, Math.round((last?.unitsSold ?? 100) / 35))),
    roofGarden: esg >= 65,
    name: s.company.name,
  };
}

/** Live projection of the current quarter (deterministic preview of the engine). */
export function projection(s: GameState) {
  return simulateQuarter(s);
}
