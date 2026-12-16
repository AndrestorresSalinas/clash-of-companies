import { UPGRADE_BY_ID } from "./data";
import type { GameState } from "./types";
import { clamp } from "./util";

export const FINANCIAL_WEIGHT = 0.5;
export const ESG_WEIGHT = 0.5;

/** FINAL SCORE = (FINANCIAL × 0.50) + (ESG × 0.50), both normalised 0–100. */
export function overallScore(financial: number, esg: number): number {
  return Math.round(financial * FINANCIAL_WEIGHT + esg * ESG_WEIGHT);
}

export function marginScore(margin: number) {
  return clamp(50 + (margin - 0.08) * 250);
}
export function growthScore(revenue: number, baselineRevenue: number) {
  return clamp(50 + (revenue / baselineRevenue - 1) * 150);
}
export function wealthScore(netWorth: number, round: number) {
  const expected = 1_000_000 + 300_000 * round;
  return clamp(50 + (netWorth / expected - 1) * 100);
}

/** Net worth = cash − debt + 50% of upgrade book value + 40% of capacity expansion spend. */
export function netWorth(state: Pick<GameState, "capital" | "debt" | "upgrades" | "capexLog">, capitalOverride?: number, debtOverride?: number) {
  const cap = capitalOverride ?? state.capital;
  const debt = debtOverride ?? state.debt;
  const upgradeValue = state.upgrades.reduce((s, u) => s + (UPGRADE_BY_ID[u.id]?.cost ?? 0), 0) * 0.5;
  const expansionValue = state.capexLog.filter((c) => c.label.startsWith("Expand")).reduce((s, c) => s + c.amount, 0) * 0.4;
  return cap - debt + upgradeValue + expansionValue;
}

export function financialScore(p: { margin: number; revenue: number; baselineRevenue: number; netWorth: number; round: number }) {
  return Math.round(0.4 * marginScore(p.margin) + 0.3 * growthScore(p.revenue, p.baselineRevenue) + 0.3 * wealthScore(p.netWorth, p.round));
}
