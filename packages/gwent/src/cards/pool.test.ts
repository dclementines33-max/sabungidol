import { expect, test } from "vitest";
import type { IdolIn } from "../types";
import fixture from "./fixtureIdols.json";
import { buildCardPool, factionOfLeague } from "./pool";

const fixtureIdols = fixture as IdolIn[];
const idol = (name: string, group: string | null, league: string | null, o: Partial<IdolIn> = {}): IdolIn =>
  ({ id: `${name}-${group}`, name, group, rating: 70, role: "Vocalist", league, ...o });
const pool = buildCardPool(fixtureIdols);
const find = (name: string) => pool.units.find((u) => u.name === name)!;

test("custom idols are never cards", () => expect(buildCardPool([idol("Carmen Clementine", null, "D1C")]).units).toHaveLength(0));

test("faction from league letter", () =>
  expect(["D1A", "D2B", "D1C", "D2D", "D1E", "D1F", null].map(factionOfLeague)).toEqual(["idols", "hybe", "sm", "jyp", "yg", "neutral", "neutral"]));

test("heroes", () => {
  const h = pool.units.filter((u) => u.hero);
  expect(h).toHaveLength(24);
  expect(find("Umji").strength).toBe(0);
  expect(find("Umji").abilities).toEqual(["collab"]);
  expect(find("Carmen").strength).toBe(10);
  expect(find("Ella Gross").rows).toEqual(["vocal", "dance"]);
  expect(h.filter((u) => !u.abilities.length).every((u) => u.strength >= 10)).toBe(true);
  expect(h.filter((u) => u.abilities.length && u.name !== "Umji").every((u) => u.strength === 10)).toBe(true);
  expect(pool.units.find((u) => u.name === "Kim Chaewon" && u.group === "tripleS")!.hero).toBe(false); // the other Kim Chaewon
});

test("leader aura for Leader role, not Co-/Sub-Leader", () => {
  const p = buildCardPool([
    idol("A", "G1", "D1B", { role: "Leader, Vocalist" }),
    idol("B", "G2", "D1B", { role: "Co-Leader, Vocalist" }),
    idol("C", "G3", "D1F", { role: "Sub-Leader" }),
  ]);
  expect(p.units.map((u) => u.abilities.includes("leaderAura"))).toEqual([true, false, false]);
});

test("per faction: 2 collab, 2 comeback, 1 savage among non-heroes, never on heroes", () => {
  for (const f of ["idols", "hybe", "sm", "jyp", "yg"]) {
    const free = pool.units.filter((u) => u.faction === f && !u.hero);
    const count = (a: string) => free.filter((u) => u.abilities.includes(a as never)).length;
    expect([count("collab"), count("comeback"), count("savage")]).toEqual([2, 2, 1]);
  }
  const neutral = pool.units.filter((u) => u.faction === "neutral" && !u.hero);
  expect(neutral.some((u) => u.abilities.some((a) => a === "collab" || a === "comeback" || a === "savage"))).toBe(false);
  // heroes keep only the config abilities (§6.4)
  expect(pool.units.filter((u) => u.hero && u.abilities.length).map((u) => u.name).sort())
    .toEqual(["Ahn Yujin", "Carmen", "Chanelle Moon", "Ella Gross", "Kim Chaewon", "Umji", "Yeji"]);
});

test("collab goes to the 2 lowest-rated eligible idols of a faction", () => {
  const p = buildCardPool([50, 60, 70, 80, 90, 85].map((r, i) => idol(`N${i}`, `G${i}`, "D1C", { rating: r })));
  expect(p.units.filter((u) => u.abilities.includes("collab")).map((u) => u.name).sort()).toEqual(["N0", "N1"]);
});

test("group with ≥4 in a faction → fullUnit, 2–3 → chemistry, 1 → none", () => {
  const p = buildCardPool([
    ...[1, 2, 3, 4].map((n) => idol(`F${n}`, "Four", "D1F")),
    ...[1, 2].map((n) => idol(`T${n}`, "Two", "D1F")),
    idol("S1", "Solo", "D1F"),
    idol("X1", "Two", "D1B"), // same group name in another faction does not count
  ]);
  const ab = (n: string) => p.units.find((u) => u.name === n)!.abilities;
  expect([ab("F1"), ab("T1"), ab("S1")]).toEqual([["fullUnit"], ["chemistry"], []]);
});

test("one ability per non-hero; priority leaderAura > collab/comeback/savage > fullUnit/chemistry", () => {
  expect(pool.units.every((u) => u.abilities.length <= 1)).toBe(true);
  const p = buildCardPool(["Leader, Vocalist", "Vocalist", "Vocalist", "Vocalist"].map((role, i) => idol(`L${i}`, "Grp", "D1E", { role, rating: 50 + i })));
  const ab = p.units.map((u) => u.abilities[0]);
  expect(ab[0]).toBe("leaderAura");
  expect(ab.slice(1).filter((a) => a === "collab")).toHaveLength(2);
});

test("assignment is stable: same idols in a different order → same abilities", () => {
  const again = buildCardPool([...fixtureIdols].reverse());
  const map = (p: typeof pool) => Object.fromEntries(p.units.map((u) => [u.id, u.abilities.join()]));
  expect(map(again)).toEqual(map(pool));
});

test("18 leaders: 2 idols, 4 each agency; specials: 7 kinds × 3", () => {
  const per = (f: string) => pool.leaders.filter((l) => l.faction === f).length;
  expect(pool.leaders).toHaveLength(18);
  expect([per("idols"), per("hybe"), per("sm"), per("jyp"), per("yg")]).toEqual([2, 4, 4, 4, 4]);
  expect(new Set(pool.leaders.map((l) => l.ability)).size).toBe(18);
  expect(pool.specials).toHaveLength(21);
  expect(new Set(pool.specials.map((s) => s.id)).size).toBe(21);
});
