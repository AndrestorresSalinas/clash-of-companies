/**
 * Base-building layer: Green Credit collectors and storage.
 * Collectors fill up at the end of every quarter; players tap them to collect.
 */
import { UPGRADES } from "./data";
import { isActive } from "./upgrades";
import { structureStorage } from "./structures";
import type { GameState, UpgradeBranch } from "./types";

export const STARTING_CREDITS = 40;

export type CollectorId = "hq" | UpgradeBranch;

export const COLLECTORS: Record<CollectorId, { name: string; icon: string; color: string; source: string }> = {
  hq: { name: "Impact Office", icon: "🌿", color: "#6FDC1E", source: "Produces credits from your ESG score" },
  energy: { name: "Power Yard", icon: "⚡", color: "#6FDC1E", source: "Green Energy technologies" },
  circular: { name: "Loop Plant", icon: "♻️", color: "#2ED3E6", source: "Circular Economy technologies" },
  logistics: { name: "Fleet Depot", icon: "🚚", color: "#FF8A2F", source: "Sustainable Logistics technologies" },
  bio: { name: "Bio Lab", icon: "🧬", color: "#B06BFF", source: "Bio-Innovation technologies" },
};

const branchActive = (s: GameState, b: UpgradeBranch) => UPGRADES.filter((u) => u.branch === b && isActive(s, u.id));

/** Credits a collector produces per quarter. */
export function collectorRate(s: GameState, id: CollectorId, esg: number): number {
  if (id === "hq") return 10 + Math.round(esg / 5);
  return branchActive(s, id).reduce((sum, u) => sum + 6 * u.tier, 0);
}

/** How many credits a collector can hold before it is full. */
export function collectorCapacity(s: GameState, id: CollectorId): number {
  if (id === "hq") return 60;
  return 30 + 25 * branchActive(s, id).length;
}

/** Maximum Green Credits the company can store. */
export function creditStorage(s: GameState): number {
  return 300 + 50 * s.upgrades.filter((u) => u.roundsLeft === 0).length + structureStorage(s);
}

export function accrueCredits(s: GameState, esg: number): GameState {
  const uncollected = { ...s.uncollected };
  const full: string[] = [];
  for (const id of Object.keys(COLLECTORS) as CollectorId[]) {
    const rate = collectorRate(s, id, esg);
    if (!rate) continue;
    const cap = collectorCapacity(s, id);
    const next = (uncollected[id] ?? 0) + rate;
    if (next > cap) full.push(COLLECTORS[id].name);
    uncollected[id] = Math.min(cap, next);
  }
  const news = full.length ? [...s.news, { round: s.round, kind: "alert" as const, text: `Collector full: ${full.join(", ")}. Collect your credits!` }] : s.news;
  return { ...s, uncollected, news };
}

export function collect(s: GameState, id: CollectorId): { ok: true; state: GameState; amount: number } | { ok: false; state: GameState; error: string } {
  const amount = Math.floor(s.uncollected[id] ?? 0);
  if (amount <= 0) return { ok: false, state: s, error: "Nothing to collect yet" };
  const room = creditStorage(s) - s.greenCredits;
  if (room <= 0) return { ok: false, state: s, error: "Credit storage is full. Spend credits on audits." };
  const take = Math.min(room, amount);
  return { ok: true, amount: take, state: { ...s, greenCredits: s.greenCredits + take, uncollected: { ...s.uncollected, [id]: amount - take } } };
}
