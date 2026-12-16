import { UPGRADES } from "./data";
import { isActive } from "./upgrades";
import type { GameState, QuarterResult } from "./types";
import { clamp } from "./util";

export interface Challenge {
  id: string;
  week: number;
  title: string;
  description: string;
  objective: string;
  reward: { capital: number; reputation: number };
  badge: string;
  /** Progress 0..1 evaluated on the latest quarter (and state). 1 => complete. */
  progress: (state: GameState, q: QuarterResult | undefined) => number;
}

const first = (s: GameState) => s.history[0];
const circularActive = (s: GameState) => UPGRADES.filter((u) => u.branch === "circular" && isActive(s, u.id)).length;

export const CHALLENGES: Challenge[] = [
  {
    id: "carbon_cut", week: 1, title: "Carbon Cutter", badge: "🌫️",
    description: "Reduce carbon emissions by 20% without reducing profitability.",
    objective: "Emissions ≤ 80% of your Q1 level AND quarterly profit ≥ Q1 profit",
    reward: { capital: 100_000, reputation: 3 },
    progress: (s, q) => {
      const f = first(s);
      if (!q || !f || q.round === 1) return 0;
      const cut = clamp((1 - q.metrics.emissions / f.metrics.emissions) / 0.2, 0, 1);
      const profitOk = q.profit >= f.profit ? 1 : clamp(q.profit / Math.max(1, f.profit), 0, 0.99);
      return Math.min(cut, profitOk);
    },
  },
  {
    id: "renewable_80", week: 2, title: "Power Shift", badge: "☀️",
    description: "Achieve 80% renewable energy.",
    objective: "Renewable energy share ≥ 80% in a quarter",
    reward: { capital: 80_000, reputation: 3 },
    progress: (_s, q) => (q ? clamp(q.metrics.renewablePct / 80, 0, 1) : 0),
  },
  {
    id: "circular", week: 3, title: "Close the Loop", badge: "♻️",
    description: "Introduce circular production.",
    objective: "2+ Circular Economy upgrades active AND recycled materials ≥ 50%",
    reward: { capital: 80_000, reputation: 3 },
    progress: (s, q) => {
      const ups = clamp(circularActive(s) / 2, 0, 1);
      const rec = q ? clamp(q.metrics.recycledPct / 50, 0, 1) : 0;
      return Math.min(ups, rec);
    },
  },
  {
    id: "tax_survivor", week: 4, title: "Tax Storm Survivor", badge: "⛈️",
    description: "Maintain profitability during a carbon tax crisis.",
    objective: "Post a profit in a quarter where the carbon tax is above $25/t",
    reward: { capital: 120_000, reputation: 2 },
    progress: (s) => {
      const crisis = s.history.filter((h) => h.carbonTaxRate > 25);
      if (!crisis.length) return 0;
      return crisis.some((h) => h.profit > 0) ? 1 : 0.5;
    },
  },
  {
    id: "esg_85", week: 5, title: "ESG Elite", badge: "🏆",
    description: "Reach an ESG score above 85.",
    objective: "ESG score ≥ 85 in a quarter",
    reward: { capital: 150_000, reputation: 5 },
    progress: (_s, q) => (q ? clamp(q.esgScore / 85, 0, 1) : 0),
  },
  {
    id: "balanced", week: 6, title: "Balanced Titan", badge: "⚖️",
    description: "Prove profit and planet can coexist.",
    objective: "Financial score ≥ 65 AND ESG score ≥ 65 in the same quarter",
    reward: { capital: 100_000, reputation: 4 },
    progress: (_s, q) => (q ? Math.min(clamp(q.financialScore / 65, 0, 1), clamp(q.esgScore / 65, 0, 1)) : 0),
  },
  {
    id: "people_first", week: 7, title: "People First", badge: "🤝",
    description: "Look after the people who make your business run.",
    objective: "Workforce welfare ≥ 80 AND supplier responsibility ≥ 75",
    reward: { capital: 60_000, reputation: 5 },
    progress: (_s, q) => (q ? Math.min(clamp(q.metrics.workforceWelfare / 80, 0, 1), clamp(q.metrics.supplierResponsibility / 75, 0, 1)) : 0),
  },
];

export const CHALLENGE_BY_ID = Object.fromEntries(CHALLENGES.map((c) => [c.id, c]));

/** Number of completed challenges needed for ISEP membership eligibility (campaign demo). */
export const ISEP_MEMBERSHIP_THRESHOLD = 5;

export function challengeProgress(state: GameState, id: string): number {
  if (state.completedChallenges.some((c) => c.id === id)) return 1;
  const ch = CHALLENGE_BY_ID[id];
  return ch.progress(state, state.history.at(-1));
}
