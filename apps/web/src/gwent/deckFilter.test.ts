// Deck builder filters and sort (part D Task 1).
import type { Card, UnitCard } from "@sabung/gwent";
import { describe, expect, it } from "vitest";
import { cardTier, type DeckFilter, filterCards } from "./deckFilter";

const unit = (id: string, strength: number, o: Partial<UnitCard> = {}): UnitCard => ({ kind: "unit", id, idolId: id, name: id, group: null, faction: "hybe", strength, rows: ["vocal"], hero: false, abilities: [], ...o });
const NONE: DeckFilter = { row: null, skill: null, tier: null, sort: "strength", query: "" };
const fan: Card = { kind: "special", id: "f1", special: "fanchant" };
const ids = (cs: Card[]) => cs.map((c) => c.id);

describe("filterCards", () => {
  const all = [unit("Bona", 5, { rows: ["vocal", "dance"], group: "WJSN" }), unit("Ana", 5, { rows: ["rap"], abilities: ["savage"] }), unit("Cho", 10, { hero: true }), fan];

  it("sorts by strength, strongest first, then by name; specials last", () => {
    expect(ids(filterCards(all, NONE))).toEqual(["Cho", "Ana", "Bona", "f1"]);
  });
  it("a row filter keeps an All-rounder in both of her rows and drops specials", () => {
    expect(ids(filterCards(all, { ...NONE, row: "dance" }))).toEqual(["Bona"]);
    expect(ids(filterCards(all, { ...NONE, row: "vocal" }))).toEqual(["Cho", "Bona"]);
  });
  it("skill hero keeps heroes only; a skill keeps who has it", () => {
    expect(ids(filterCards(all, { ...NONE, skill: "hero" }))).toEqual(["Cho"]);
    expect(ids(filterCards(all, { ...NONE, skill: "savage" }))).toEqual(["Ana"]);
  });
  it("tier filters by the card tab's tier", () => {
    expect(ids(filterCards(all, { ...NONE, tier: "S" }))).toEqual(["Cho"]);
  });
  it("search matches the name or the group, any case", () => {
    expect(ids(filterCards(all, { ...NONE, query: "wjs" }))).toEqual(["Bona"]);
    expect(ids(filterCards(all, { ...NONE, query: "fan" }))).toEqual(["f1"]);
  });
  it("sort by name and by group", () => {
    expect(ids(filterCards(all, { ...NONE, sort: "name" }))).toEqual(["Ana", "Bona", "Cho", "f1"]);
    expect(ids(filterCards(all, { ...NONE, sort: "group" }))[0]).toBe("Bona");
  });
});

describe("cardTier", () => {
  it("cuts like the card tab: 11+ S+, 10 S, 8 A, 6 B, else C", () => {
    expect([11, 10, 8, 6, 5].map((s) => cardTier(unit("x", s)))).toEqual(["S+", "S", "A", "B", "C"]);
  });
});
