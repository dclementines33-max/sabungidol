// @vitest-environment jsdom
// The deck editor's rules and the per-faction saved decks (spec goal 7).
import { afterEach, describe, expect, it } from "vitest";
import { POOL } from "../shared/pool";
import { addSpecial, deckSummary, toggleUnit } from "./deckRules";
import { clearDeck, loadDeck, saveDeck } from "./savedDecks";

const hybe = POOL.units.filter((u) => u.faction === "hybe").map((u) => u.id);
const sm = POOL.units.find((u) => u.faction === "sm")!.id;

describe("deckSummary", () => {
  it("counts idols, specials, strength per row and says what is wrong in Indonesian", () => {
    const s = deckSummary([...hybe.slice(0, 20), "fanchant-1"]);
    expect(s).toMatchObject({ units: 20, specials: 1, ok: false });
    expect(s.problems).toEqual(["Butuh 22 idol — kamu baru punya 20."]);
    expect(s.rows.vocal + s.rows.dance + s.rows.rap).toBe(s.total);
    expect(deckSummary(hybe.slice(0, 22)).ok).toBe(true);
    expect(deckSummary([...hybe.slice(0, 22), ...["fanchant", "dispatch", "standIn", "soundCheck"].flatMap((k) => [1, 2, 3].map((n) => `${k}-${n}`))]).problems).toEqual(["Maksimal 10 spesial — kamu punya 12."]);
  });
});

describe("editing", () => {
  it("toggles an idol in and out", () => {
    expect(toggleUnit(["a"], "b")).toEqual(["a", "b"]);
    expect(toggleUnit(["a", "b"], "a")).toEqual(["b"]);
  });
  it("adds a special copy until all 3 are in", () => {
    let ids: string[] = [];
    for (let i = 0; i < 4; i++) ids = addSpecial(ids, "dispatch");
    expect(ids).toEqual(["dispatch-1", "dispatch-2", "dispatch-3"]);
  });
});

describe("saved decks", () => {
  afterEach(() => localStorage.clear());
  it("keeps one deck per faction on this device", () => {
    expect(loadDeck("hybe")).toBeNull();
    saveDeck("hybe", hybe.slice(0, 22));
    expect(loadDeck("hybe")).toEqual(hybe.slice(0, 22));
    expect(loadDeck("sm")).toBeNull();
    clearDeck("hybe");
    expect(loadDeck("hybe")).toBeNull();
  });
  it("drops cards that are unknown or of another faction", () => {
    localStorage.setItem("deck-hybe", JSON.stringify([hybe[0], sm, "nobody", "fanchant-1"]));
    expect(loadDeck("hybe")).toEqual([hybe[0], "fanchant-1"]);
    localStorage.setItem("deck-hybe", "{broken");
    expect(loadDeck("hybe")).toBeNull();
  });
});
