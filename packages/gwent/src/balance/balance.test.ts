import { writeFileSync } from "node:fs";
import { expect, test } from "vitest";
import type { BestOf, IdolIn } from "../types";
import fixture from "../cards/fixtureIdols.json";
import { buildCardPool } from "../cards/pool";
import { balanceReport, simulateLadder, simulateMatchups } from "./simulate";

const pool = buildCardPool(fixture as IdolIn[]);

test("15 pairings (5 mirrors + 10 cross) and every series ends", () => {
  const res = simulateMatchups(pool, { series: 10, bestOf: 5, level: "dewi", seed: "t" });
  expect(res).toHaveLength(15);
  expect(res.filter((r) => r.pair[0] === r.pair[1])).toHaveLength(5);
  for (const r of res) expect(r.winsA + r.winsB + r.draws).toBe(10);
  expect(simulateMatchups(pool, { series: 4, bestOf: 4, level: "standard", seed: "d" }).every((r) => r.winsA + r.winsB + r.draws === 4)).toBe(true);
});

// BALANCE=1 pnpm --filter @sabung/gwent test balance → 1,000 expert Bo5 series per pairing + the hand-size check per BoN.
test.skipIf(!process.env.BALANCE)("balance report", () => {
  const bo5 = simulateMatchups(pool, { series: 1000, bestOf: 5, level: "dewi", seed: "balance" });
  const hands = ([3, 4, 5, 7] as BestOf[]).map((bestOf) => ({ bestOf, res: simulateMatchups(pool, { series: 200, bestOf, level: "dewi", seed: `hand${bestOf}` }) }));
  const report = balanceReport(bo5, hands);
  console.log(report);
  writeFileSync(new URL("../../../../docs/superpowers/plans/2026-12-01-balance.md", import.meta.url), report);
}, 1_800_000);

// Part B gate (spec 2026-12-07-career-gwent-part-b): BALANCE=1 [BALANCE_SERIES=1600] [BALANCE_SEED=partB] pnpm --filter @sabung/gwent exec vitest run src/balance
test.skipIf(!process.env.BALANCE)("part B balance gate: cross pairs 40–60%, factions 47–53%, mirrors 45–55%", () => {
  const series = Number(process.env.BALANCE_SERIES ?? 1600);
  const res = simulateMatchups(pool, { series, bestOf: 5, level: "dewi", seed: process.env.BALANCE_SEED ?? "partB" });
  const share = (m: (typeof res)[number]) => (m.winsA + m.draws / 2) / series;
  const overall = Object.fromEntries((["idols", "hybe", "sm", "jyp", "yg"] as const).map((f) => {
    const cross = res.filter((m) => m.pair[0] !== m.pair[1] && m.pair.includes(f));
    return [f, cross.reduce((t, m) => t + (m.pair[0] === f ? share(m) : 1 - share(m)), 0) / cross.length];
  }));
  const lines = res.map((m) => `${m.pair.join(" vs ")}: ${(100 * share(m)).toFixed(1)}%`);
  const report = [`# Part B balance — ${series} expert Bo5 series per pair, seed ${process.env.BALANCE_SEED ?? "partB"}`, "", ...lines.map((l) => `- ${l}`), "",
    ...Object.entries(overall).map(([f, v]) => `- ${f} overall: ${(100 * v).toFixed(1)}%`)].join("\n");
  console.log(report);
  writeFileSync(new URL("../../../../docs/superpowers/plans/2026-12-07-part-b-balance.md", import.meta.url), report + "\n");
  for (const m of res) {
    const [lo, hi] = m.pair[0] === m.pair[1] ? [0.45, 0.55] : [0.4, 0.6];
    expect({ pair: m.pair.join("-"), ok: share(m) >= lo && share(m) <= hi }).toEqual({ pair: m.pair.join("-"), ok: true });
  }
  for (const [f, v] of Object.entries(overall)) expect({ f, ok: v >= 0.47 && v <= 0.53 }).toEqual({ f, ok: true });
}, 3_600_000);

test("part C ladder: 5 neighbour steps, each share in [0, 1]", () => {
  const res = simulateLadder(pool, { series: 4, seed: "t" });
  expect(res.map((r) => `${r.upper}>${r.lower}`)).toEqual(["standard>jelata", "fineShyt>standard", "biniable>fineShyt", "majestic>biniable", "dewi>majestic"]);
  for (const r of res) expect(r.share >= 0 && r.share <= 1).toBe(true);
});

// Part C gate (spec 2026-12-07-career-gwent-part-c, the only difficulty test): BALANCE=1 [BALANCE_SERIES=1000] [BALANCE_SEED=partC]
test.skipIf(!process.env.BALANCE)("part C ladder: each tier beats the one below in ≥ 60% of Bo5 series", () => {
  const series = Number(process.env.BALANCE_SERIES ?? 1000);
  const seed = process.env.BALANCE_SEED ?? "partC";
  const res = simulateLadder(pool, { series, seed });
  const report = [`# Part C ladder — ${series} Bo5 series per step, seed ${seed}`, "", ...res.map((r) => `- ${r.upper} vs ${r.lower}: ${(100 * r.share).toFixed(1)}%`)].join("\n");
  console.log(report);
  writeFileSync(new URL("../../../../docs/superpowers/plans/2026-12-07-part-c-ladder.md", import.meta.url), report + "\n");
  for (const r of res) expect({ step: `${r.upper}>${r.lower}`, ok: r.share >= 0.6 }).toEqual({ step: `${r.upper}>${r.lower}`, ok: true });
}, 3_600_000);
