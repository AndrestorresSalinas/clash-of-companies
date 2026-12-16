/**
 * Eco structures: buildable with Green Credits on fixed plots around the base.
 * Each can be upgraded to level 3. Effects scale with level and plug into the
 * same aggregated-effects pipeline as technology upgrades, so the finance and ESG
 * engine stays deterministic.
 */
import type { GameState, UpgradeEffects } from "./types";

export type StructureId =
  | "park" | "rainwater" | "wetland" | "ev_hub" | "solar_canopy"
  | "compost" | "lean_lab" | "vault" | "greenhouse" | "visitor_centre";

export interface StructureDef {
  id: StructureId;
  name: string;
  icon: string;
  cost: number; // credits for level 1; level L costs cost × L
  description: string;
  effect: string; // human-readable effect per level
  effects: UpgradeEffects; // per level: multipliers compound, additive fields stack
  storage?: number; // extra credit storage per level
  /** Plot on the 3D map (grid cells, map is MAP_SIZE × MAP_SIZE). */
  plot: { x: number; y: number; w: number; d: number };
}

export const MAP_SIZE = 24;
export const MAX_STRUCTURE_LEVEL = 3;

export const STRUCTURES: StructureDef[] = [
  { id: "park", name: "Community Park", icon: "🌳", cost: 30, description: "A public park and playground next to your HQ.", effect: "+1% demand", effects: { demandMult: 1.01 }, plot: { x: 15, y: 9, w: 3, d: 3 } },
  { id: "rainwater", name: "Rainwater Harvesting", icon: "💧", cost: 40, description: "Roof catchment and storage tanks for process water.", effect: "−8% water use", effects: { waterMult: 0.92 }, plot: { x: 1, y: 14, w: 2, d: 2 } },
  { id: "wetland", name: "Reed-bed Wetland", icon: "🪷", cost: 50, description: "Natural wastewater treatment that also restores habitat.", effect: "−7% water, −4% waste", effects: { waterMult: 0.93, wasteMult: 0.96 }, plot: { x: 19, y: 17, w: 4, d: 3 } },
  { id: "ev_hub", name: "EV Charging Hub", icon: "🔌", cost: 45, description: "Fast chargers for your fleet and visitors.", effect: "−6% logistics emissions", effects: { logisticsEmissionMult: 0.94 }, plot: { x: 3, y: 19, w: 3, d: 2 } },
  { id: "solar_canopy", name: "Solar Car-park Canopy", icon: "☀️", cost: 60, description: "Solar roofs over the staff car park.", effect: "+60 MWh clean power", effects: { selfGenMWh: 60 }, plot: { x: 15, y: 1, w: 4, d: 2 } },
  { id: "compost", name: "Compost Yard", icon: "🪱", cost: 35, description: "Turns organic waste into soil for local farms.", effect: "−7% waste, +2 recycled pts", effects: { wasteMult: 0.93, recycledPct: 2 }, plot: { x: 9, y: 19, w: 3, d: 2 } },
  { id: "lean_lab", name: "Lean Process Lab", icon: "🧪", cost: 55, description: "Engineers who hunt for energy and process waste.", effect: "−3% process emissions, −3% energy/unit", effects: { processEmissionMult: 0.97, energyIntensityMult: 0.97 }, plot: { x: 20, y: 3, w: 2, d: 3 } },
  { id: "vault", name: "Credit Vault", icon: "🏦", cost: 40, description: "Stores more Green Credits for big audit campaigns.", effect: "+150 credit storage", effects: {}, storage: 150, plot: { x: 20, y: 11, w: 2, d: 2 } },
  { id: "greenhouse", name: "Vertical Greenhouse", icon: "🥬", cost: 50, description: "Grows food for the staff canteen and the neighbourhood.", effect: "+2% demand", effects: { demandMult: 1.02 }, plot: { x: 14, y: 20, w: 2, d: 2 } },
  { id: "visitor_centre", name: "Eco Visitor Centre", icon: "🏛️", cost: 45, description: "Open your doors: tours, school visits and transparency.", effect: "+1% eco price premium", effects: { priceMult: 1.01 }, plot: { x: 9, y: 1, w: 3, d: 2 } },
];

export const STRUCTURE_BY_ID = Object.fromEntries(STRUCTURES.map((s) => [s.id, s])) as Record<StructureId, StructureDef>;

export const structureLevel = (s: GameState, id: StructureId) => s.structures?.[id] ?? 0;

/** Credits needed to reach the next level (null when maxed). */
export function nextStructureCost(s: GameState, id: StructureId): number | null {
  const lv = structureLevel(s, id);
  if (lv >= MAX_STRUCTURE_LEVEL) return null;
  return STRUCTURE_BY_ID[id].cost * (lv + 1);
}

export function canBuildStructure(s: GameState, id: StructureId): { ok: boolean; reason?: string } {
  if (!STRUCTURE_BY_ID[id]) return { ok: false, reason: "Unknown structure" };
  if (s.phase === "finished") return { ok: false, reason: "The game is over" };
  const cost = nextStructureCost(s, id);
  if (cost === null) return { ok: false, reason: "Already at max level" };
  if (s.greenCredits < cost) return { ok: false, reason: `Needs ${cost} 🌿` };
  return { ok: true };
}

export function buildStructure(s: GameState, id: StructureId): { ok: true; state: GameState; message: string } | { ok: false; state: GameState; error: string } {
  const chk = canBuildStructure(s, id);
  if (!chk.ok) return { ok: false, state: s, error: chk.reason! };
  const cost = nextStructureCost(s, id)!;
  const lv = structureLevel(s, id) + 1;
  const def = STRUCTURE_BY_ID[id];
  return {
    ok: true,
    message: lv === 1 ? `${def.name} built!` : `${def.name} upgraded to level ${lv}`,
    state: {
      ...s,
      greenCredits: s.greenCredits - cost,
      structures: { ...s.structures, [id]: lv },
      news: [...s.news, { round: s.round, kind: "info", text: lv === 1 ? `${def.icon} ${def.name} opened on your campus.` : `${def.icon} ${def.name} reached level ${lv}.` }],
    },
  };
}

const ADDITIVE: (keyof UpgradeEffects)[] = ["selfGenMWh", "energyCapacity", "recycledPct", "supplierBonus"];

/** Effects of all built structures (levels applied), in the same shape as upgrade effects. */
export function structureEffects(s: GameState): { key: keyof UpgradeEffects; value: number; additive: boolean }[] {
  const out: { key: keyof UpgradeEffects; value: number; additive: boolean }[] = [];
  for (const def of STRUCTURES) {
    const lv = structureLevel(s, def.id);
    if (!lv) continue;
    for (const [k, v] of Object.entries(def.effects) as [keyof UpgradeEffects, number][]) {
      const additive = ADDITIVE.includes(k);
      out.push({ key: k, value: additive ? v * lv : Math.pow(v, lv), additive });
    }
  }
  return out;
}

export function structureStorage(s: GameState): number {
  return STRUCTURES.reduce((sum, d) => sum + (d.storage ?? 0) * structureLevel(s, d.id), 0);
}
