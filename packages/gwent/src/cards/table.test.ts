// Part B: the frozen card table decides each card's faction, rows and skill (spec 2026-12-07-career-gwent-part-b).
import { expect, test } from "vitest";
import type { Ability, Faction, IdolIn } from "../types";
import fixture from "./fixtureIdols.json";
import { buildCardPool, factionOfLeague } from "./pool";
import { entries, factionOf } from "./table";

const idols = fixture as IdolIn[];
const pool = buildCardPool(idols);
// Each faction's own skills (main first); anything else on a faction card is borrowed.
const HOME: Record<Faction, { main: Ability[]; second: Ability[] }> = {
  yg: { main: ["fullUnit"], second: ["leaderAura"] },
  hybe: { main: ["chemistry"], second: ["comeback"] },
  sm: { main: ["collab", "comeback"], second: ["chemistry"] },
  jyp: { main: ["leaderAura"], second: ["savage"] },
  idols: { main: ["comeback"], second: ["savage"] },
};

test("every tripleS card is YG", () => {
  const t = pool.units.filter((u) => u.group === "tripleS");
  expect(t).toHaveLength(24);
  expect(t.every((u) => u.faction === "yg")).toBe(true);
});

test("outside tripleS a card keeps her league-letter faction", () => {
  const off = idols.filter((i) => i.group !== "tripleS" && factionOf(i) !== factionOfLeague(i.league)).map((i) => i.name);
  expect(off).toEqual([]);
});

test("shares per faction: main ≥ 35%, plain 25–30%, borrowed ≤ 8%", () => {
  for (const f of Object.keys(HOME) as Faction[]) {
    const cards = pool.units.filter((u) => u.faction === f && !u.hero);
    const share = (pred: (a: Ability | undefined) => boolean) => cards.filter((u) => pred(u.abilities[0])).length / cards.length;
    const { main, second } = HOME[f];
    expect({ f, main: share((a) => !!a && main.includes(a)) >= 0.35 }).toEqual({ f, main: true });
    expect(share((a) => !a)).toBeGreaterThanOrEqual(0.25);
    expect(share((a) => !a)).toBeLessThanOrEqual(0.3);
    // Collab is counted per faction instead (the user, 2026-12-07)
    expect(share((a) => !!a && a !== "collab" && !main.includes(a) && !second.includes(a))).toBeLessThanOrEqual(0.08);
  }
});

test("Collab cards per faction, plus the neutral Umji every faction can take (the user, 2026-12-07)", () => {
  const count = (f: string) => pool.units.filter((u) => u.faction === f && u.abilities.includes("collab")).length;
  expect({ idols: count("idols"), hybe: count("hybe"), sm: count("sm"), jyp: count("jyp"), yg: count("yg"), neutral: count("neutral") })
    .toEqual({ idols: 2, hybe: 2, sm: 5, jyp: 2, yg: 1, neutral: 1 });
});

test("a Chemistry group shares one row", () => {
  const rows = new Map<string, string>();
  for (const u of pool.units.filter((x) => x.abilities.includes("chemistry"))) {
    const k = `${u.faction}|${u.group}`;
    expect({ k, rows: u.rows.join("") }).toEqual({ k, rows: rows.get(k) ?? u.rows.join("") });
    rows.set(k, u.rows.join(""));
  }
});

test("strength overrides stay within ±2", () => {
  expect(Object.values(entries).filter((e) => e[3] !== undefined && Math.abs(e[3]) > 2)).toEqual([]);
});

test("an idol not in the table → a plain card in her league faction, rows from her role", () => {
  const [u] = buildCardPool([{ id: "x", name: "Nobody", group: "Nogroup", rating: 70, role: "Main Rapper", league: "D2C" }]).units;
  expect({ faction: u.faction, rows: u.rows, abilities: u.abilities }).toEqual({ faction: "sm", rows: ["rap"], abilities: [] });
});

test("a Full Unit card always has a Full Unit mate to pull (heroes too)", () => {
  const lonely = pool.units.filter((u) => u.abilities.includes("fullUnit") && !pool.units.some((m) => m !== u && m.group === u.group && m.faction === u.faction && m.abilities.includes("fullUnit")));
  expect(lonely.map((u) => u.name)).toEqual([]);
});
