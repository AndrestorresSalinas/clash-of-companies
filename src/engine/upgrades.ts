import { structureEffects } from "./structures";
import { UPGRADE_BY_ID } from "./data";
import type { GameState, UpgradeEffects, Upgrade } from "./types";

/** Like builder huts: how many technologies can be under construction at once. */
export const BUILD_CREWS = 2;

export type UpgradeStatus = "active" | "building" | "available" | "locked";

export function isActive(state: GameState, id: string) {
  return state.upgrades.some((u) => u.id === id && u.roundsLeft === 0);
}

export function upgradeStatus(state: GameState, id: string): UpgradeStatus {
  const owned = state.upgrades.find((u) => u.id === id);
  if (owned) return owned.roundsLeft === 0 ? "active" : "building";
  const up = UPGRADE_BY_ID[id];
  return up.requires.every((r) => isActive(state, r)) ? "available" : "locked";
}

export function canBuyUpgrade(state: GameState, id: string): { ok: boolean; reason?: string } {
  const up: Upgrade | undefined = UPGRADE_BY_ID[id];
  if (!up) return { ok: false, reason: "Unknown upgrade" };
  if (state.phase !== "decide") return { ok: false, reason: "You can only invest during the decision phase" };
  const st = upgradeStatus(state, id);
  if (st === "active" || st === "building") return { ok: false, reason: "Already purchased" };
  if (st === "locked") return { ok: false, reason: `Requires: ${up.requires.map((r) => UPGRADE_BY_ID[r].name).join(" + ")}` };
  if (state.upgrades.filter((u) => u.roundsLeft > 0).length >= BUILD_CREWS) return { ok: false, reason: `All ${BUILD_CREWS} build crews are busy` };
  if (state.capital < up.cost) return { ok: false, reason: "Not enough capital" };
  return { ok: true };
}

export interface AggregatedEffects {
  selfGenMWh: number;
  energyIntensityMult: number;
  energyCapacity: number;
  processEmissionMult: number;
  logisticsEmissionMult: number;
  logisticsCostMult: number;
  materialCostMult: number;
  wasteMult: number;
  recycledPct: number;
  waterMult: number;
  supplierBonus: number;
  demandMult: number;
  priceMult: number;
  energyPriceMult: number;
  maintenanceBase: number;
}

const ADDITIVE: (keyof UpgradeEffects)[] = ["selfGenMWh", "energyCapacity", "recycledPct", "supplierBonus"];

/** Combine effects of all ACTIVE upgrades: additive fields are summed, multipliers are multiplied. */
export function aggregateUpgradeEffects(state: GameState): AggregatedEffects {
  const agg: AggregatedEffects = {
    selfGenMWh: 0, energyIntensityMult: 1, energyCapacity: 0, processEmissionMult: 1, logisticsEmissionMult: 1,
    logisticsCostMult: 1, materialCostMult: 1, wasteMult: 1, recycledPct: 0, waterMult: 1, supplierBonus: 0,
    demandMult: 1, priceMult: 1, energyPriceMult: 1, maintenanceBase: 0,
  };
  for (const owned of state.upgrades) {
    if (owned.roundsLeft > 0) continue;
    const up = UPGRADE_BY_ID[owned.id];
    if (!up) continue;
    agg.maintenanceBase += up.cost;
    for (const [k, v] of Object.entries(up.effects) as [keyof UpgradeEffects, number][]) {
      if (ADDITIVE.includes(k)) (agg[k] as number) += v;
      else (agg[k] as number) *= v;
    }
  }
  for (const e of structureEffects(state)) {
    if (e.additive) (agg[e.key] as number) += e.value;
    else (agg[e.key] as number) *= e.value;
  }
  return agg;
}
