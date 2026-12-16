import { EVENTS, EVENT_BY_ID, OPTION_ESG_REQUIREMENT, TOTAL_ROUNDS } from "./data";
import { lastEsg } from "./finance";
import type { EventOption, GameEvent, GameState } from "./types";
import { mulberry32 } from "./util";

/** Round in which the carbon-tax crisis is guaranteed to strike (powers Challenge 4). */
export const CARBON_TAX_ROUND = 4;

/**
 * Deterministic event schedule for a game seed.
 * Round 1 is a calm tutorial quarter; every later round gets one event.
 */
export function eventSchedule(seed: number): Record<number, string> {
  const rng = mulberry32(seed);
  const pool = EVENTS.map((e) => e.id).filter((id) => id !== "carbon_tax");
  // Fisher–Yates shuffle with seeded RNG
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const schedule: Record<number, string> = {};
  let k = 0;
  for (let r = 2; r <= TOTAL_ROUNDS; r++) {
    schedule[r] = r === CARBON_TAX_ROUND ? "carbon_tax" : pool[k++];
  }
  return schedule;
}

export function eventForRound(seed: number, round: number): GameEvent | null {
  const id = eventSchedule(seed)[round];
  return id ? EVENT_BY_ID[id] : null;
}

export function optionAvailability(state: GameState, event: GameEvent, option: EventOption): { ok: boolean; reason?: string } {
  const grant = option.effect.grantUpgrade;
  if (grant && state.upgrades.some((u) => u.id === grant && u.roundsLeft === 0)) return { ok: false, reason: "You already run this technology" };
  if (option.requiresCapital && state.capital < option.requiresCapital) return { ok: false, reason: "Not enough capital" };
  const esgReq = OPTION_ESG_REQUIREMENT[`${event.id}:${option.id}`];
  if (esgReq !== undefined && lastEsg(state) < esgReq) return { ok: false, reason: `Requires ESG score ≥ ${esgReq}` };
  return { ok: true };
}

/** Human-readable consequence chips derived from the effect definition (no invented numbers). */
export function describeEffect(option: EventOption): string[] {
  const e = option.effect;
  const chips: string[] = [];
  if (e.capital) chips.push(`${e.capital > 0 ? "+" : "−"}$${Math.abs(e.capital / 1000)}k capital`);
  if (e.reputation) chips.push(`${e.reputation > 0 ? "+" : ""}${e.reputation} reputation`);
  if (e.grantUpgrade) chips.push("Instant upgrade");
  const mods = e.modifier ? (Array.isArray(e.modifier) ? e.modifier : [e.modifier]) : [];
  for (const m of mods) {
    const q = m.roundsLeft >= 99 ? "rest of game" : `${m.roundsLeft}Q`;
    if (m.carbonTaxAdd) chips.push(`Carbon tax +$${m.carbonTaxAdd}/t (${q})`);
    if (m.energyPriceMult && m.energyPriceMult !== 1) chips.push(`Energy price ${pct(m.energyPriceMult)} (${q})`);
    if (m.demandMult && m.demandMult !== 1) chips.push(`Demand ${pct(m.demandMult)} (${q})`);
    if (m.greenDemandMult && m.greenDemandMult !== 1) chips.push(`Green demand ×${m.greenDemandMult} (${q})`);
    if (m.materialCostMult && m.materialCostMult !== 1) chips.push(`Materials ${pct(m.materialCostMult)} (${q})`);
    if (m.priceMult && m.priceMult !== 1) chips.push(`Price ${pct(m.priceMult)} (${q})`);
    if (m.productionMult && m.productionMult !== 1) chips.push(`Output ${pct(m.productionMult)} (${q})`);
    if (m.waterMult && m.waterMult !== 1) chips.push(`Water ${pct(m.waterMult)} (${q})`);
    if (m.wageMult && m.wageMult !== 1) chips.push(`Wages ${pct(m.wageMult)} (${q})`);
    if (m.esgBonus) chips.push(`ESG ${m.esgBonus > 0 ? "+" : ""}${m.esgBonus} (${q})`);
    if (m.welfareBonus) chips.push(`Welfare ${m.welfareBonus > 0 ? "+" : ""}${m.welfareBonus} (${q})`);
  }
  if (!chips.length) chips.push("No change");
  return chips;
}

const pct = (m: number) => `${m > 1 ? "+" : "−"}${Math.round(Math.abs(m - 1) * 100)}%`;
