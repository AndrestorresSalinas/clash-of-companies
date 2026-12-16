import { describe, expect, test } from "vitest";
import { creditStorage } from "../base";
import { simulateQuarter } from "../finance";
import { createGame } from "../game";
import { LESSONS, UNITS } from "../lessons";
import { completeLesson, isLessonUnlocked, lessonStars } from "../practice";
import { allFootprints } from "../layout";
import { buildStructure, MAP_SIZE, nextStructureCost, STRUCTURES } from "../structures";

const newGame = (credits = 200) => ({
  ...createGame({ name: "Ada", university: "Hult International Business School", squad: "Solo", logo: "leaf" }, { name: "Test Co", industry: "technology" }, 9),
  greenCredits: credits,
});

describe("eco structures", () => {
  test("building costs credits and levels up to 3 with rising cost", () => {
    let s = newGame(1000);
    expect(nextStructureCost(s, "park")).toBe(30);
    s = buildStructure(s, "park").state;
    expect(s.structures.park).toBe(1);
    expect(s.greenCredits).toBe(970);
    expect(nextStructureCost(s, "park")).toBe(60);
    s = buildStructure(s, "park").state;
    s = buildStructure(s, "park").state;
    expect(s.structures.park).toBe(3);
    expect(nextStructureCost(s, "park")).toBeNull();
    expect(buildStructure(s, "park").ok).toBe(false);
  });

  test("cannot build without enough credits", () => {
    const r = buildStructure(newGame(10), "solar_canopy");
    expect(r.ok).toBe(false);
  });

  test("structures change engine outcomes deterministically", () => {
    const base = newGame(500);
    const withSolar = buildStructure(base, "solar_canopy").state;
    const withWater = buildStructure(base, "rainwater").state;
    expect(simulateQuarter(withSolar).metrics.renewablePct).toBeGreaterThan(simulateQuarter(base).metrics.renewablePct);
    expect(simulateQuarter(withWater).metrics.waterML).toBeLessThan(simulateQuarter(base).metrics.waterML);
    expect(simulateQuarter(withSolar)).toEqual(simulateQuarter(buildStructure(base, "solar_canopy").state));
  });

  test("credit vault raises storage", () => {
    const s = newGame(500);
    expect(creditStorage(buildStructure(s, "vault").state)).toBe(creditStorage(s) + 150);
  });

  test("buildings, roads and plots fit on the map and never overlap", () => {
    const cells = new Set<string>();
    expect(STRUCTURES.length).toBe(10);
    for (const { r } of allFootprints()) {
      const { x, y, w, d: dd } = r;
      expect(x >= 0 && y >= 0 && x + w <= MAP_SIZE && y + dd <= MAP_SIZE).toBe(true);
      for (let i = x; i < x + w; i++) for (let j = y; j < y + dd; j++) {
        expect(cells.has(`${i},${j}`)).toBe(false);
        cells.add(`${i},${j}`);
      }
    }
  });
});

describe("practice academy", () => {
  test("content is well formed", () => {
    expect(LESSONS.length).toBeGreaterThanOrEqual(10);
    for (const u of UNITS) for (const l of u.lessons) for (const e of l.exercises) {
      if (e.type === "mc" || e.type === "fill") expect(e.answer).toBeLessThan(e.options.length);
      if (e.type === "match") expect(e.pairs.length).toBeGreaterThanOrEqual(3);
      if (e.type === "order") expect(e.steps.length).toBeGreaterThanOrEqual(3);
    }
  });

  test("lessons unlock in order", () => {
    const s = newGame();
    expect(isLessonUnlocked(s.practice, LESSONS[0].id)).toBe(true);
    expect(isLessonUnlocked(s.practice, LESSONS[1].id)).toBe(false);
    expect(completeLesson(s, LESSONS[1].id, 5, 0, "2026-12-07").ok).toBe(false);
    const r = completeLesson(s, LESSONS[0].id, 5, 0, "2026-12-07");
    expect(r.ok && isLessonUnlocked(r.state.practice, LESSONS[1].id)).toBe(true);
  });

  test("stars, XP and credits; replays only pay for improvement", () => {
    const s = newGame(0);
    expect(lessonStars(0)).toBe(3);
    expect(lessonStars(3)).toBe(0);
    const first = completeLesson(s, LESSONS[0].id, 4, 1, "2026-12-07");
    if (!first.ok) throw new Error("expected ok");
    expect(first.stars).toBe(2);
    expect(first.credits).toBe(20);
    expect(first.state.greenCredits).toBe(20);
    expect(first.xp).toBe(40);
    const same = completeLesson(first.state, LESSONS[0].id, 4, 1, "2026-12-07");
    expect(same.ok && same.credits).toBe(0);
    const better = completeLesson(first.state, LESSONS[0].id, 5, 0, "2026-12-07");
    expect(better.ok && better.credits).toBe(5);
  });

  test("failing a lesson (out of hearts) gives no credits or unlock", () => {
    const r = completeLesson(newGame(0), LESSONS[0].id, 2, 3, "2026-12-07");
    expect(r.ok && r.credits).toBe(0);
    expect(r.ok && isLessonUnlocked(r.state.practice, LESSONS[1].id)).toBe(false);
  });

  test("streak grows on consecutive days and resets after a gap", () => {
    let s = newGame(0);
    const d1 = completeLesson(s, LESSONS[0].id, 5, 0, "2026-12-07");
    if (!d1.ok) throw new Error();
    const d2 = completeLesson(d1.state, LESSONS[1].id, 5, 0, "2026-12-08");
    if (!d2.ok) throw new Error();
    expect(d2.streak).toBe(2);
    s = d2.state;
    const d5 = completeLesson(s, LESSONS[2].id, 5, 0, "2026-12-11");
    expect(d5.ok && d5.streak).toBe(1);
  });
});

describe("campaign prize", () => {
  test("prize zone is the top 3 real players, skipping simulated companies", async () => {
    const { prizeZone } = await import("../campaign");
    const e = (id: string, overallScore: number, simulated: boolean) => ({ id, name: id, university: "", squad: "", industry: "food", logo: "leaf", financialScore: 0, esgScore: 0, overallScore, simulated, isPlayer: false });
    const z = prizeZone([e("sim1", 90, true), e("a", 80, false), e("sim2", 75, true), e("b", 70, false), e("c", 60, false), e("d", 50, false)]);
    expect([...z.entries()]).toEqual([["a", 1], ["b", 2], ["c", 3]]);
  });
});
