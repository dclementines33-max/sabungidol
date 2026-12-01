import { writeFileSync } from "node:fs";
import { expect, test } from "vitest";
import type { BestOf, IdolIn } from "../types";
import fixture from "../cards/fixtureIdols.json";
import { buildCardPool } from "../cards/pool";
import { balanceReport, simulateMatchups } from "./simulate";

const pool = buildCardPool(fixture as IdolIn[]);

test("15 pairings (5 mirrors + 10 cross) and every series ends", () => {
  const res = simulateMatchups(pool, { series: 10, bestOf: 5, level: "expert", seed: "t" });
  expect(res).toHaveLength(15);
  expect(res.filter((r) => r.pair[0] === r.pair[1])).toHaveLength(5);
  for (const r of res) expect(r.winsA + r.winsB + r.draws).toBe(10);
  expect(simulateMatchups(pool, { series: 4, bestOf: 4, level: "normal", seed: "d" }).every((r) => r.winsA + r.winsB + r.draws === 4)).toBe(true);
});

// BALANCE=1 pnpm --filter @sabung/gwent test balance → 1,000 expert Bo5 series per pairing + the hand-size check per BoN.
test.skipIf(!process.env.BALANCE)("balance report", () => {
  const bo5 = simulateMatchups(pool, { series: 1000, bestOf: 5, level: "expert", seed: "balance" });
  const hands = ([3, 4, 5, 7] as BestOf[]).map((bestOf) => ({ bestOf, res: simulateMatchups(pool, { series: 200, bestOf, level: "expert", seed: `hand${bestOf}` }) }));
  const report = balanceReport(bo5, hands);
  console.log(report);
  writeFileSync(new URL("../../../../docs/superpowers/plans/2026-12-01-balance.md", import.meta.url), report);
}, 1_800_000);
