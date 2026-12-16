import type { GameState } from "./types";

export interface AggregatedModifiers {
  carbonTaxAdd: number;
  energyPriceMult: number;
  fossilPriceMult: number;
  demandMult: number;
  greenDemandMult: number;
  materialCostMult: number;
  waterMult: number;
  priceMult: number;
  productionMult: number;
  esgBonus: number;
  welfareBonus: number;
  wageMult: number;
}

/** Combine all active temporary modifiers from events and operations. */
export function aggregateModifiers(state: Pick<GameState, "modifiers">): AggregatedModifiers {
  const a: AggregatedModifiers = {
    carbonTaxAdd: 0, energyPriceMult: 1, fossilPriceMult: 1, demandMult: 1, greenDemandMult: 1, materialCostMult: 1,
    waterMult: 1, priceMult: 1, productionMult: 1, esgBonus: 0, welfareBonus: 0, wageMult: 1,
  };
  for (const m of state.modifiers) {
    if (m.roundsLeft <= 0) continue;
    a.carbonTaxAdd += m.carbonTaxAdd ?? 0;
    a.esgBonus += m.esgBonus ?? 0;
    a.welfareBonus += m.welfareBonus ?? 0;
    a.energyPriceMult *= m.energyPriceMult ?? 1;
    a.fossilPriceMult *= m.fossilPriceMult ?? 1;
    a.demandMult *= m.demandMult ?? 1;
    a.greenDemandMult *= m.greenDemandMult ?? 1;
    a.materialCostMult *= m.materialCostMult ?? 1;
    a.waterMult *= m.waterMult ?? 1;
    a.priceMult *= m.priceMult ?? 1;
    a.productionMult *= m.productionMult ?? 1;
    a.wageMult *= m.wageMult ?? 1;
  }
  return a;
}
