import { ECON } from "./data";
import type { EsgMetrics, EsgSubscores, Industry } from "./types";
import { clamp } from "./util";

export const ESG_WEIGHTS: Record<keyof EsgSubscores, number> = {
  carbon: 0.22, renewables: 0.13, efficiency: 0.1, circularity: 0.13, water: 0.1, welfare: 0.16, suppliers: 0.16,
};

export const ESG_LABELS: Record<keyof EsgSubscores, string> = {
  carbon: "Carbon intensity", renewables: "Renewable energy", efficiency: "Energy efficiency", circularity: "Circularity & waste",
  water: "Water stewardship", welfare: "Workforce welfare", suppliers: "Supplier responsibility",
};

/** Carbon intensity (tCO2 per $M revenue) of an industry's starting configuration (grid power, standard price). */
export function baselineCarbonIntensity(ind: Industry): number {
  const perUnit = ind.energyPerUnit * ECON.emissionFactor.grid + ind.processEmissions + ind.logisticsEmissions;
  return perUnit / (ind.unitPrice / 1_000_000);
}

export interface EsgInputs {
  metrics: EsgMetrics;
  industry: Industry;
  wasteMult: number;
  waterIntensityMult: number;
}

export function computeEsgSubscores(i: EsgInputs): EsgSubscores {
  const base = baselineCarbonIntensity(i.industry);
  return {
    carbon: clamp(100 - (50 * i.metrics.carbonIntensity) / base),
    renewables: clamp(20 + 0.8 * i.metrics.renewablePct),
    efficiency: i.metrics.energyEfficiency,
    circularity: clamp(25 + 0.75 * i.metrics.recycledPct + (1 - i.wasteMult) * 60),
    water: clamp(100 - 50 * i.waterIntensityMult),
    welfare: i.metrics.workforceWelfare,
    suppliers: i.metrics.supplierResponsibility,
  };
}

export function weightedEsg(sub: EsgSubscores, bonus = 0): number {
  let total = 0;
  for (const k of Object.keys(ESG_WEIGHTS) as (keyof EsgSubscores)[]) total += sub[k] * ESG_WEIGHTS[k];
  return Math.round(clamp(total + bonus));
}
