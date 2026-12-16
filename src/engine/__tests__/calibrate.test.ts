import { test } from "vitest";
import { STRATEGIES, playGame } from "../sim";
import { INDUSTRIES } from "../data";
import type { IndustryId } from "../types";

test.skipIf(!process.env.CALIBRATE)("calibration report", () => {
  for (const ind of Object.keys(INDUSTRIES) as IndustryId[]) {
    for (const st of Object.values(STRATEGIES)) {
      const s = playGame(st, ind, 777);
      const rows = s.history.map((h) => `${h.round}:${Math.round(h.profit / 1000)}k/F${h.financialScore}/E${h.esgScore}`).join(" ");
      const last = s.history.at(-1)!;
      console.log(`${ind.padEnd(13)} ${st.name.padEnd(17)} cap=${Math.round(s.capital / 1000)}k debt=${Math.round(s.debt / 1000)}k ups=${s.upgrades.length} ch=${s.completedChallenges.length} OVERALL=${last.overallScore} | ${rows}`);
    }
  }
});
