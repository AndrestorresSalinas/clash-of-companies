/**
 * Campus map layout (grid cells). Shared by the 3D renderer and the tests that
 * check nothing overlaps. Map is MAP_SIZE × MAP_SIZE cells.
 */
import { MAP_SIZE, STRUCTURES } from "./structures";

export type CoreSlotId = "hq" | "factory" | "energy" | "circular" | "logistics" | "bio";
export interface Rect { x: number; y: number; w: number; d: number }

export const CORE_SLOTS: (Rect & { id: CoreSlotId; label: string })[] = [
  { id: "factory", x: 5, y: 5, w: 4, d: 3, label: "Factory" },
  { id: "energy", x: 13, y: 5, w: 4, d: 3, label: "Power Yard" },
  { id: "hq", x: 8, y: 9, w: 4, d: 4, label: "Headquarters" },
  { id: "logistics", x: 5, y: 13, w: 4, d: 3, label: "Fleet Depot" },
  { id: "circular", x: 14, y: 13, w: 3, d: 3, label: "Loop Plant" },
  { id: "bio", x: 9, y: 15, w: 3, d: 2, label: "Bio Lab" },
];

/** Roads, one cell wide: an outer ring, a middle avenue and a cross street. */
export const ROADS: Rect[] = [
  { x: 4, y: 4, w: 15, d: 1 }, // north
  { x: 4, y: 18, w: 15, d: 1 }, // south
  { x: 4, y: 5, w: 1, d: 13 }, // west
  { x: 18, y: 5, w: 1, d: 13 }, // east
  { x: 5, y: 8, w: 13, d: 1 }, // avenue
  { x: 13, y: 9, w: 1, d: 9 }, // cross street
];

/** The truck loop follows the outer ring (cell centres, clockwise). */
export const TRUCK_LOOP: [number, number][] = [[4.5, 4.5], [18.5, 4.5], [18.5, 18.5], [4.5, 18.5]];

export function allFootprints(): { name: string; r: Rect }[] {
  return [
    ...CORE_SLOTS.map((s) => ({ name: s.id, r: s as Rect })),
    ...ROADS.map((r, i) => ({ name: `road${i}`, r })),
    ...STRUCTURES.map((s) => ({ name: s.id, r: { x: s.plot.x, y: s.plot.y, w: s.plot.w, d: s.plot.d } })),
  ];
}

export { MAP_SIZE };
