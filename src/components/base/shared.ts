import type { CityVisual } from "../City";
import type { CoreSlotId } from "@/engine/layout";

export type BaseSlot = CoreSlotId;

/** Which building each audit area inspects. */
export const AREA_SLOT: Record<string, BaseSlot> = {
  carbon: "factory", renewables: "energy", circularity: "circular", water: "bio", welfare: "hq", suppliers: "logistics",
};

export interface Marker {
  label: string; // e.g. "MAJOR", "★ LEARNED"
  color: string;
}

export const BRANCH_IDS: Record<string, string[]> = {
  energy: ["solar_panels", "smart_grid", "wind_turbines", "energy_storage"],
  circular: ["recycling_infra", "material_recovery", "waste_reduction", "reusable_packaging"],
  logistics: ["route_optimisation", "ev_fleet", "sustainable_suppliers", "low_carbon_distribution"],
  bio: ["sustainable_design", "biodegradable_materials", "alternative_materials", "green_manufacturing"],
};

/** Approximate base for a company we only know scores for (simulated or other players). */
export function visualFromScores(name: string, esg: number, overall: number, status?: Record<string, "active" | "building" | "none">): CityVisual {
  const order = ["solar_panels", "recycling_infra", "route_optimisation", "sustainable_design", "smart_grid", "waste_reduction", "ev_fleet", "wind_turbines", "material_recovery", "biodegradable_materials", "energy_storage", "alternative_materials"];
  const count = Math.round((esg / 100) * order.length * 1.1);
  const st = status ?? Object.fromEntries(order.map((id, i) => [id, i < count ? "active" : "none"])) as Record<string, "active" | "none">;
  return {
    hqFloors: Math.round(3 + (overall / 100) * 7), esg, fossil: esg < 40, carbonScore: esg, status: st,
    capacityLines: overall > 65 ? 2 : overall > 50 ? 1 : 0, trucks: 2, roofGarden: esg >= 65, name,
  };
}

/** Structures a simulated/other company plausibly has, from its ESG score. */
export function structuresFromScore(esg: number): Record<string, number> {
  const order = ["park", "rainwater", "solar_canopy", "compost", "ev_hub", "wetland", "greenhouse", "visitor_centre", "lean_lab", "vault"];
  const n = Math.round((esg / 100) * order.length);
  return Object.fromEntries(order.slice(0, n).map((id, i) => [id, 1 + ((i + Math.round(esg)) % 3 === 0 ? 1 : 0)]));
}
