// The series a career match is played as (Phase 3 Task 8): same match → same deal; the AI's faction, level and deck come
// from the opponent; your saved deck is used when it is legal; a custom player idol is never a card.
import { describe, expect, it } from "vitest";
import { careerSeries } from "./careerSeries";

const idols = [
  ...Array.from({ length: 60 }, (_, i) => ({ id: `n${i}`, name: `N${i}`, groupName: `G${i % 9}`, rating: 60 + (i % 35), role: "Vocalist" })),
  { id: "me", name: "Nadia", groupName: null, rating: 88, role: "Main Vocalist" },
  { id: "op", name: "Winter", groupName: "aespa", rating: 93, role: "Main Vocalist" },
  { id: "wn", name: "Umji", groupName: "VIVIZ", rating: 70, role: "Vocalist" },
  { id: "kc", name: "Kim Chaewon", groupName: "LE SSERAFIM", rating: 96, role: "Leader, Vocalist" }, // a HYBE leader idol
  { id: "ts", name: "Kim Chaewon", groupName: "tripleS", rating: 80, role: "Vocalist" }, // rostered in A, a YG card (part B)
  { id: "lz", name: "Liz", groupName: "IVE", rating: 85, role: "Main Vocalist" }, // an Idols leader idol, so an Idols deck can be legal
];
const rosters = { D1B: ["me", "kc", ...idols.slice(0, 20).map((i) => i.id)], D1C: ["op", ...idols.slice(20, 40).map((i) => i.id)], D1F: ["wn"], D1A: ["ts", "lz", ...idols.slice(40, 60).map((i) => i.id)] };
const base = { idols, rosters, seasonSeed: "S", match: { id: "S01-D1B-LG-MD01-M01", idolA: "me", idolB: "op", bestOf: 4 as const }, playerFaction: "hybe" as const };
const career = (o = {}) => ({ playerIdolId: "me", custom: true, decks: {}, ...o });

describe("careerSeries", () => {
  it("deals the same series for the same match; you sit on side A", () => {
    const a = careerSeries({ ...base, career: career() });
    expect(a.start).toEqual(careerSeries({ ...base, career: career() }).start);
    expect([a.you, a.start.bestOf, a.start.allowDraw, a.aiName]).toEqual(["A", 4, true, "Winter"]);
  });
  it("the AI plays her league's faction at the level her rating gives", () => {
    const s = careerSeries({ ...base, career: career() });
    expect([s.start.sides.B.faction, s.level]).toEqual(["sm", "majestic"]);
  });
  it("a West Nation / no-league opponent gets a seeded random faction", () => {
    const s = careerSeries({ ...base, match: { ...base.match, idolB: "wn" }, career: career() });
    expect(["idols", "hybe", "sm", "jyp", "yg"]).toContain(s.start.sides.B.faction);
    expect(s.level).toBe("standard");
  });
  it("the custom player idol is never a card", () => {
    const s = careerSeries({ ...base, career: career() });
    const all = [...s.start.sides.A.deck, ...s.start.sides.A.hand, ...s.start.sides.B.deck, ...s.start.sides.B.hand];
    expect(all.some((c) => c.id.endsWith(":me"))).toBe(false);
    expect(new Set(all.map((c) => c.id)).size).toBe(all.length); // no id twice across the two sides
  });
  it("uses your saved deck when it is legal, else builds one", () => {
    const auto = careerSeries({ ...base, career: career() });
    const own = [...auto.start.sides.A.deck, ...auto.start.sides.A.hand];
    // a legal deck: 22 units + 1 special, as pool ids (the board prefixes a: / b:)
    const ids = [...own.filter((c) => c.kind === "unit").slice(0, 22), ...own.filter((c) => c.kind === "special").slice(0, 1)].map((c) => c.id.slice(2));
    const saved = careerSeries({ ...base, career: career({ decks: { hybe: { leaderId: auto.start.sides.A.leader.id, cardIds: ids } } }) });
    expect([...saved.start.sides.A.deck, ...saved.start.sides.A.hand].map((c) => c.id.slice(2)).sort()).toEqual(ids.sort());
    const broken = careerSeries({ ...base, career: career({ decks: { hybe: { leaderId: "nobody", cardIds: ids.slice(0, 3) } } }) });
    expect(broken.start).toEqual(auto.start);
  });
  it("part B: a tripleS opponent plays YG whatever her league letter", () => {
    expect(careerSeries({ ...base, match: { ...base.match, idolB: "ts" }, career: career() }).start.sides.B.faction).toBe("yg");
  });
  it("part B: a saved deck holding a card that moved faction falls back to the auto deck", () => {
    const idolsBase = { ...base, playerFaction: "idols" as const };
    const auto = careerSeries({ ...idolsBase, career: career() });
    const units = [...auto.start.sides.A.deck, ...auto.start.sides.A.hand].filter((c) => c.kind === "unit").slice(0, 21).map((c) => c.id.slice(2));
    const deckOf = (last: string) => careerSeries({ ...idolsBase, career: career({ decks: { idols: { leaderId: auto.start.sides.A.leader.id, cardIds: [...units, last] } } }) }).start;
    const spare = [...auto.start.sides.A.deck, ...auto.start.sides.A.hand].filter((c) => c.kind === "unit")[21].id.slice(2);
    expect(deckOf(spare)).not.toEqual(auto.start); // control: the same deck with an Idols card is legal and used
    expect(deckOf("ts")).toEqual(auto.start);
  });
});
