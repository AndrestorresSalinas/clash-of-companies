import type { Competitor, IndustryId } from "./types";
import { clamp, hashString } from "./util";
import { overallScore } from "./scoring";

/** Simulated (demo) competitors with deterministic score trajectories per round. */
interface CompetitorDef {
  id: string;
  name: string;
  university: string;
  squad: string;
  industry: IndustryId;
  archetype: string;
  logo: string;
  fin: [number, number]; // score at round 1, round 8
  esg: [number, number];
}

const DEFS: CompetitorDef[] = [
  { id: "apex", name: "Apex Extractive Corp", university: "Hult — London Campus", squad: "Carbon Crushers", industry: "energy", archetype: "Profit Maximiser", logo: "bolt", fin: [70, 93], esg: [38, 21] },
  { id: "verdant", name: "Verdant Dynamics", university: "Hult — Boston Campus", squad: "Team Photosynthesis", industry: "technology", archetype: "Balanced Strategist", logo: "leaf", fin: [55, 71], esg: [54, 76] },
  { id: "bloom", name: "Bloom & Bark Co.", university: "Hult — Dubai Campus", squad: "The Circular Collective", industry: "fashion", archetype: "Green Idealist", logo: "flower", fin: [42, 47], esg: [60, 90] },
  { id: "neongrid", name: "NeonGrid Energy", university: "Hult — San Francisco Campus", squad: "Net Zero Heroes", industry: "energy", archetype: "Fast Transitioner", logo: "sun", fin: [56, 72], esg: [47, 72] },
  { id: "loop", name: "Loop Logistics", university: "Hult — London Campus", squad: "The Circular Collective", industry: "logistics", archetype: "Steady Operator", logo: "wave", fin: [52, 61], esg: [50, 65] },
  { id: "fastfash", name: "FastFash Ltd.", university: "Hult — Boston Campus", squad: "Carbon Crushers", industry: "fashion", archetype: "Trend Chaser", logo: "rocket", fin: [62, 71], esg: [36, 31] },
  { id: "circuitry", name: "Circuitry Labs", university: "Hult — Dubai Campus", squad: "Net Zero Heroes", industry: "technology", archetype: "Cautious Innovator", logo: "atom", fin: [60, 67], esg: [51, 61] },
];

export function competitorsAtRound(round: number): Competitor[] {
  const r = Math.max(1, Math.min(8, round));
  const t = (r - 1) / 7;
  return DEFS.map((d) => {
    const phase = (hashString(d.id) % 628) / 100;
    const noiseF = 2.5 * Math.sin(r * 1.7 + phase);
    const noiseE = 2 * Math.cos(r * 1.3 + phase);
    const financialScore = Math.round(clamp(d.fin[0] + (d.fin[1] - d.fin[0]) * t + noiseF));
    const esgScore = Math.round(clamp(d.esg[0] + (d.esg[1] - d.esg[0]) * t + noiseE));
    return {
      id: d.id, name: d.name, university: d.university, squad: d.squad, industry: d.industry, archetype: d.archetype, logo: d.logo,
      financialScore, esgScore, overallScore: overallScore(financialScore, esgScore), simulated: true as const,
    };
  });
}
