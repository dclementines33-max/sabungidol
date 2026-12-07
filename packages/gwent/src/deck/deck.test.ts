import { expect, test } from "vitest";
import type { Faction, IdolIn } from "../types";
import fixture from "../cards/fixtureIdols.json";
import { buildCardPool } from "../cards/pool";
import { deck, leaderCard, special, unit } from "../testCards";
import { levelForRating } from "../ai/level";
import { AI_LEVELS, AI_NAMES } from "../types";
import { buildAiDeck, pickRandomFaction } from "./aiDeck";
import { validateDeck } from "./validate";

const pool = buildCardPool(fixture as IdolIn[]);
const hybe = leaderCard("doubleRap", "hybe");
const units22 = deck(22);

test("problems text", () => {
  expect(validateDeck(units22, null, "hybe").problems).toEqual(["Pick a leader"]);
  expect(validateDeck(deck(21), hybe, "hybe").problems).toEqual(["Need at least 22 unit cards (you have 21)"]);
  const elevenSpecials = [...Array(3)].map(() => special("fanchant")).concat([...Array(3)].map(() => special("dispatch")),
    [...Array(3)].map(() => special("standIn")), [special("powerCut"), special("soundCheck")]);
  expect(validateDeck([...units22, ...elevenSpecials], hybe, "hybe").problems).toEqual(["At most 10 special cards (you have 11)"]);
  expect(validateDeck([...units22, unit("Karina", 10, ["dance"], { faction: "sm" })], hybe, "hybe").problems).toEqual(["Karina belongs to SM, not HYBE"]);
  const fourHorns = [...Array(4)].map(() => special("fanchant"));
  expect(validateDeck([...units22, ...fourHorns], hybe, "hybe").problems).toEqual(["Only 3 copies of Fanchant allowed"]);
});

test("neutral units count toward 22; a legal deck is ok", () => {
  const mixed = [...deck(12), ...deck(10, "h").map((u) => ({ ...u, faction: "hybe" as const }))];
  expect(validateDeck(mixed, hybe, "hybe")).toEqual({ ok: true, problems: [] });
});

const FACTIONS: Faction[] = ["idols", "hybe", "sm", "jyp", "yg"];
const LEVELS = AI_LEVELS;
const total = (cards: { kind: string }[]) => cards.reduce((s, c) => s + ("strength" in c ? (c.strength as number) : 0), 0);

test("AI deck is always valid for all 5 factions × 6 tiers; dewi ≥ fineShyt ≥ jelata in strength; seeded", () => {
  for (const f of FACTIONS) {
    for (const level of LEVELS) {
      const d = buildAiDeck(pool, f, level, "s1");
      expect(validateDeck(d.cards, d.leader, f).problems).toEqual([]);
      expect(d.leader.faction).toBe(f);
    }
    const avg = (level: (typeof LEVELS)[number]) => Array.from({ length: 20 }, (_, i) => { const u = buildAiDeck(pool, f, level, `s${i}`).cards.filter((c) => c.kind === "unit"); return total(u) / u.length; }).reduce((a, b) => a + b) / 20;
    expect(avg("dewi")).toBeGreaterThanOrEqual(avg("fineShyt"));
    expect(avg("fineShyt")).toBeGreaterThanOrEqual(avg("jelata"));
    expect(buildAiDeck(pool, f, "standard", "s2")).toEqual(buildAiDeck(pool, f, "standard", "s2"));
  }
});

test("levelForRating follows the idol tier", () => {
  expect([54, 55, 64, 65, 74, 75, 82, 83, 89, 90, 95, 96].map(levelForRating)).toEqual(
    ["jelata", "jelata", "jelata", "standard", "standard", "fineShyt", "fineShyt", "biniable", "biniable", "majestic", "majestic", "dewi"]);
  expect(AI_NAMES.dewi).toBe("Dewi Pertiwi");
  expect(AI_NAMES.majestic).toBe("Majestic asf");
});

test("random faction is one of the 5 and seeded", () => {
  expect(FACTIONS).toContain(pickRandomFaction("x"));
  expect(pickRandomFaction("x")).toBe(pickRandomFaction("x"));
});

test("part B: AI decks are faction-first and keep Full Unit sets whole", () => {
  for (const f of FACTIONS) {
    for (const level of ["jelata", "dewi"] as const) {
      const units = buildAiDeck(pool, f, level, "pb").cards.filter((c) => c.kind === "unit");
      expect({ f, level, own: units.filter((u) => u.faction === f).length >= 16 }).toEqual({ f, level, own: true });
      const ids = new Set(units.map((u) => u.id));
      for (const g of new Set(units.filter((u) => u.abilities.includes("fullUnit")).map((u) => u.group))) {
        const set = pool.units.filter((u) => u.faction === f && u.group === g && u.abilities.includes("fullUnit"));
        expect({ f, g, whole: set.every((u) => ids.has(u.id)) }).toEqual({ f, g, whole: true });
      }
      const inSets = units.filter((u) => u.abilities.includes("fullUnit") || u.abilities.includes("chemistry")).length;
      expect({ f, level, room: units.length - inSets >= 6 }).toEqual({ f, level, room: true }); // the second skill gets in
    }
  }
});

// Neutral is in the fill pool; Jelata's seeded mix shows it (Dewi takes the strongest, which after part C's YG buff can be YG's own).
test("part B: past its 16 own cards an AI deck takes Neutral too", () => {
  for (const f of FACTIONS)
    for (const level of ["jelata"] as const) {
      const units = buildAiDeck(pool, f, level, "pb").cards.filter((c) => c.kind === "unit");
      expect({ f, level, neutral: units.some((u) => u.faction === "neutral") }).toEqual({ f, level, neutral: true });
    }
});
