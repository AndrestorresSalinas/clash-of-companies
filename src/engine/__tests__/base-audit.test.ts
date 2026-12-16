import { describe, expect, test } from "vitest";
import { AUDIT_COST_PER_AREA, AUDITS_PER_QUARTER, performAudit, simulatedTargets, type AuditTarget } from "../audit";
import { collect, creditStorage, STARTING_CREDITS } from "../base";
import { buyUpgrade, createGame, endQuarter } from "../game";
import { BUILD_CREWS } from "../upgrades";

const newGame = () =>
  createGame({ name: "Ada", university: "Hult International Business School", squad: "Solo", logo: "leaf" }, { name: "Test Co", industry: "technology" }, 9);

const target = (scores: number[]): AuditTarget => ({
  id: "t1", name: "Target", logo: "leaf", industry: "food", simulated: true, esgScore: 50, overallScore: 50,
  sub: { carbon: scores[0], renewables: scores[1], circularity: scores[2], water: scores[3], welfare: scores[4], suppliers: scores[5] },
});

describe("base building", () => {
  test("collectors fill at quarter end and can be collected into storage", () => {
    let s = buyUpgrade(newGame(), "solar_panels").state;
    s = endQuarter(s).state;
    expect(s.uncollected.hq).toBeGreaterThan(0);
    const before = s.greenCredits;
    const r = collect(s, "hq");
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.state.greenCredits).toBe(before + r.amount);
      expect(r.state.uncollected.hq).toBe(0);
      expect(collect(r.state, "hq").ok).toBe(false);
    }
  });
  test("storage caps collected credits", () => {
    const s = { ...newGame(), greenCredits: 300, uncollected: { hq: 50 } };
    expect(creditStorage(s)).toBe(300);
    expect(collect(s, "hq").ok).toBe(false);
  });
  test("only BUILD_CREWS technologies can be under construction at once", () => {
    let s = { ...newGame(), capital: 5_000_000 };
    for (const id of ["solar_panels", "recycling_infra", "route_optimisation"]) {
      const r = buyUpgrade(s, id);
      if (r.ok) s = r.state;
    }
    expect(s.upgrades.length).toBe(BUILD_CREWS);
    expect(buyUpgrade(s, "sustainable_design").ok).toBe(false);
  });
});

describe("audits", () => {
  test("weak areas yield findings and bounty; strong areas teach best practice", () => {
    const s = { ...newGame(), greenCredits: 100 };
    const r = performAudit(s, target([30, 55, 95, 50, 50, 50]), ["carbon", "renewables", "circularity"]);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const [c, re, ci] = r.record.findings;
    expect(c.result).toBe("major");
    expect(re.result).toBe("minor");
    expect(ci.result).toBe("clean");
    expect(ci.learned).toBe(true);
    expect(r.record.stars).toBe(3);
    expect(r.state.greenCredits).toBe(100 - 3 * AUDIT_COST_PER_AREA + 45);
    expect(STARTING_CREDITS).toBeGreaterThanOrEqual(2 * AUDIT_COST_PER_AREA); // a 2-area audit is possible in Q1
    expect(r.state.modifiers.some((m) => m.esgBonus === 1)).toBe(true);
  });
  test("an audit of a similar, compliant company earns no stars", () => {
    const you = { ...newGame(), history: [{ esgSub: { carbon: 70, renewables: 70, circularity: 70, water: 70, welfare: 70, suppliers: 70 } }] } as unknown as ReturnType<typeof newGame>;
    const r = performAudit(you, target([72, 72, 72, 72, 72, 72]), ["carbon"]);
    expect(r.ok && r.record.stars).toBe(0);
  });
  test("audits are limited by credits, per-quarter count and repeat targets", () => {
    let s = { ...newGame(), greenCredits: 500 };
    const ts = simulatedTargets(1);
    let r = performAudit(s, ts[0], ["carbon"]);
    expect(r.ok).toBe(true);
    s = r.state;
    expect(performAudit(s, ts[0], ["water"]).ok).toBe(false);
    for (let i = 1; i < AUDITS_PER_QUARTER; i++) s = (performAudit(s, ts[i], ["water"]) as { state: typeof s }).state;
    expect(performAudit(s, ts[5], ["water"]).ok).toBe(false);
    r = performAudit({ ...newGame(), greenCredits: 10 }, ts[0], ["carbon"]);
    expect(r.ok).toBe(false);
  });
  test("simulated targets are deterministic", () => {
    expect(simulatedTargets(3)).toEqual(simulatedTargets(3));
  });
});
