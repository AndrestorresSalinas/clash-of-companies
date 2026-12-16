import { describe, expect, test } from "vitest";
import { EVENTS, STARTING, TOTAL_ROUNDS, UPGRADES } from "../data";
import { CARBON_TAX_ROUND, eventSchedule } from "../events";
import { simulateQuarter } from "../finance";
import { buyUpgrade, createGame, endQuarter, greenTicketEligibility, operate, setDecisions, submitPitch } from "../game";
import { overallScore } from "../scoring";
import { STRATEGIES, playGame } from "../sim";
import { upgradeStatus } from "../upgrades";
import { competitorsAtRound } from "../competitors";

const newGame = (seed = 42) =>
  createGame({ name: "Ada", university: "Hult International Business School", squad: "Solo", logo: "leaf" }, { name: "Test Co", industry: "technology" }, seed);

describe("setup", () => {
  test("every player starts with identical resources", () => {
    const s = newGame();
    expect(s.capital).toBe(STARTING.capital);
    expect(s.productionCapacity).toBe(100);
    expect(s.workforce).toBe(100);
    expect(s.reputation).toBe(50);
    expect(s.energyCapacity).toBe(100);
    expect(s.round).toBe(1);
  });
  test("company name is required", () => {
    expect(() => createGame({ name: "A", university: "", squad: "", logo: "leaf" }, { name: "  ", industry: "food" })).toThrow();
  });
});

describe("financial engine", () => {
  test("simulation is deterministic and pure", () => {
    const s = newGame();
    const a = simulateQuarter(s);
    const b = simulateQuarter(s);
    expect(a).toEqual(b);
    expect(s.history.length).toBe(0);
  });
  test("profit = revenue − operating costs − tax", () => {
    const q = simulateQuarter(newGame());
    expect(q.revenue - q.operatingCosts).toBeCloseTo(q.preTaxProfit, 6);
    expect(q.preTaxProfit - q.tax).toBeCloseTo(q.profit, 6);
    expect(q.unitsSold).toBeLessThanOrEqual(q.unitsProduced);
  });
  test("fossil energy is cheaper now but emits more than renewables", () => {
    const fossil = simulateQuarter(setDecisions(newGame(), { energyMix: "fossil" }).state);
    const green = simulateQuarter(setDecisions(newGame(), { energyMix: "renewable" }).state);
    expect(fossil.costs.energy).toBeLessThan(green.costs.energy);
    expect(fossil.metrics.emissions).toBeGreaterThan(green.metrics.emissions);
    expect(fossil.costs.carbonTax).toBeGreaterThan(green.costs.carbonTax);
    expect(green.esgScore).toBeGreaterThan(fossil.esgScore);
  });
  test("solar panels reduce energy costs and emissions once active", () => {
    let s = newGame();
    const before = simulateQuarter(s);
    s = buyUpgrade(s, "solar_panels").state;
    const building = simulateQuarter(s);
    expect(building.metrics.renewablePct).toBe(before.metrics.renewablePct); // not active yet
    s = endQuarter(s).state; // construction completes at quarter end
    expect(upgradeStatus(s, "solar_panels")).toBe("active");
    const after = simulateQuarter(s);
    expect(after.metrics.renewablePct).toBeGreaterThan(before.metrics.renewablePct);
    expect(after.metrics.emissions).toBeLessThan(before.metrics.emissions);
    expect(after.costs.energy).toBeLessThan(before.costs.energy);
  });
});

describe("transactions are validated", () => {
  test("cannot spend more capital than available", () => {
    let s = { ...newGame(), capital: 50_000 };
    const r = buyUpgrade(s, "solar_panels");
    expect(r.ok).toBe(false);
    expect(r.state.capital).toBe(50_000);
    const op = operate(s, "expand_capacity");
    expect(op.ok).toBe(false);
    s = newGame();
    expect(setDecisions({ ...s, capital: 10_000 }, { marketing: 200_000 }).ok).toBe(false);
  });
  test("upgrade dependencies are enforced", () => {
    const s = newGame();
    expect(upgradeStatus(s, "wind_turbines")).toBe("locked");
    expect(buyUpgrade(s, "wind_turbines").ok).toBe(false);
    const r = buyUpgrade(s, "solar_panels");
    expect(r.ok).toBe(true);
    expect(r.state.capital).toBe(STARTING.capital - 220_000);
    expect(upgradeStatus(r.state, "solar_panels")).toBe("building");
    expect(buyUpgrade(r.state, "solar_panels").ok).toBe(false);
  });
  test("decisions are clamped to legal ranges", () => {
    const r = setDecisions(newGame(), { utilisation: 500, marketing: -5 });
    expect(r.state.decisions.utilisation).toBe(120);
    expect(r.state.decisions.marketing).toBe(0);
  });
  test("workforce can never drop below the floor", () => {
    let s: ReturnType<typeof newGame> = { ...newGame(), capital: 10_000_000 };
    for (let i = 0; i < 20; i++) {
      const r = operate(s, "layoff");
      if (r.ok) s = r.state;
    }
    expect(s.workforce).toBeGreaterThanOrEqual(40);
    expect(s.reputation).toBeGreaterThanOrEqual(0);
  });
});

describe("events", () => {
  test("at least 12 events, each with ≥ 2 options", () => {
    expect(EVENTS.length).toBeGreaterThanOrEqual(12);
    for (const e of EVENTS) expect(e.options.length).toBeGreaterThanOrEqual(2);
  });
  test("every event has at least one option that costs nothing up-front", () => {
    for (const e of EVENTS) expect(e.options.some((o) => !o.requiresCapital)).toBe(true);
  });
  test("schedule is deterministic per seed and includes the carbon tax", () => {
    expect(eventSchedule(7)).toEqual(eventSchedule(7));
    expect(eventSchedule(7)[CARBON_TAX_ROUND]).toBe("carbon_tax");
    const ids = Object.values(eventSchedule(99));
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.length).toBe(TOTAL_ROUNDS - 1);
  });
});

describe("scoring", () => {
  test("overall = 50% financial + 50% ESG", () => {
    expect(overallScore(80, 40)).toBe(60);
    expect(overallScore(100, 0)).toBe(50);
  });
  test("a profitable polluter loses to a balanced competitor", () => {
    const comps = competitorsAtRound(8);
    const apex = comps.find((c) => c.id === "apex")!;
    const verdant = comps.find((c) => c.id === "verdant")!;
    expect(apex.financialScore).toBeGreaterThan(verdant.financialScore);
    expect(verdant.overallScore).toBeGreaterThan(apex.overallScore);
  });
});

describe("full games", () => {
  test("a complete game runs 8 quarters with no impossible values", () => {
    for (const st of Object.values(STRATEGIES)) {
      const s = playGame(st, "fashion", 2024);
      expect(s.phase).toBe("finished");
      expect(s.history.length).toBe(TOTAL_ROUNDS);
      expect(s.capital).toBeGreaterThanOrEqual(0);
      for (const q of s.history) {
        for (const v of [q.esgScore, q.financialScore, q.overallScore, q.reputation]) {
          expect(v).toBeGreaterThanOrEqual(0);
          expect(v).toBeLessThanOrEqual(100);
        }
        expect(q.metrics.renewablePct).toBeLessThanOrEqual(100.0001);
      }
    }
  });
  test("games are reproducible from the same seed", () => {
    const a = playGame(STRATEGIES.balanced, "food", 555);
    const b = playGame(STRATEGIES.balanced, "food", 555);
    expect(a.history.map((h) => h.overallScore)).toEqual(b.history.map((h) => h.overallScore));
  });
  test("balanced strategy beats status quo and the profit maximiser", () => {
    for (const ind of ["technology", "manufacturing", "logistics"] as const) {
      const bal = playGame(STRATEGIES.balanced, ind, 31).history.at(-1)!.overallScore;
      const idle = playGame(STRATEGIES.idle, ind, 31).history.at(-1)!.overallScore;
      const greedy = playGame(STRATEGIES.profit, ind, 31).history.at(-1)!.overallScore;
      expect(bal).toBeGreaterThan(idle);
      expect(bal).toBeGreaterThan(greedy);
    }
  });
  test("strong players complete challenges, unlock credentials and the Green Ticket", () => {
    const s = playGame(STRATEGIES.balanced, "technology", 31);
    expect(s.completedChallenges.length).toBeGreaterThanOrEqual(3);
    expect(s.achievements.length).toBeGreaterThan(2);
    expect(greenTicketEligibility(s).eligible).toBe(true);
    const short = submitPitch(s, { overview: "x", businessModel: "x", financial: "x", sustainability: "x", decisions: "x", growth: "x" });
    expect(short.ok).toBe(false);
    const long = "A sufficiently long pitch section.";
    const ok = submitPitch(s, { overview: long, businessModel: long, financial: long, sustainability: long, decisions: long, growth: long });
    expect(ok.ok).toBe(true);
  });
  test("all 16 technologies exist across 4 branches", () => {
    expect(UPGRADES.length).toBe(16);
    expect(new Set(UPGRADES.map((u) => u.branch)).size).toBe(4);
  });
});

describe("event options", () => {
  test("options that grant an already-running technology are disabled", async () => {
    const { optionAvailability } = await import("../events");
    const { EVENT_BY_ID } = await import("../data");
    const s = { ...newGame(), upgrades: [{ id: "solar_panels", purchasedRound: 1, roundsLeft: 0 }] };
    const ev = EVENT_BY_ID.carbon_tax;
    expect(optionAvailability(s, ev, ev.options.find((o) => o.id === "invest")!).ok).toBe(false);
    expect(optionAvailability(s, ev, ev.options.find((o) => o.id === "pay")!).ok).toBe(true);
  });
});
