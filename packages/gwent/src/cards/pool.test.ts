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

test("at most one skill per card (part B: the card table decides which)", () => expect(pool.units.every((u) => u.abilities.length <= 1)).toBe(true));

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
