import { expect, test } from "vitest";
import type { Card, GameState, Row, Side, SideState } from "../types";
import { deck, special, unit } from "../testCards";
import { apply } from "../game/apply";
import { legalActions } from "../game/legal";
import { rowStrengths, scoreOf } from "../game/score";
import { newGame, noMulligan } from "../game/testGame";

// A's turn with a chosen hand/board/deck/discard (B keeps a plain hand).
function ready(a: Partial<SideState> = {}, b: Partial<SideState> = {}): GameState {
  const s = noMulligan(newGame({ A: { faction: "hybe" }, B: { faction: "hybe" } }));
  return { ...s, turn: "A", sides: { A: { ...s.sides.A, ...a }, B: { ...s.sides.B, ...b } } };
}
const board = (rows: Partial<Record<Row, Card[]>>) => ({ vocal: [], dance: [], rap: [], ...rows }) as SideState["board"];
const play = (cardId: string, row?: Row, targetId?: string) => ({ type: "play" as const, side: "A" as Side, cardId, row, targetId });
const ids = (cards: Card[]) => cards.map((c) => c.id);

test("All-rounder needs a row of vocal/dance and stays there", () => {
  const s = ready({ hand: [unit("ar", 5, ["vocal", "dance"])] });
  expect(() => apply(s, play("ar"))).toThrow("Pick a row");
  expect(() => apply(s, play("ar", "rap"))).toThrow("Pick a row");
  expect(ids(apply(s, play("ar", "dance")).sides.A.board.dance)).toEqual(["ar"]);
});

test("Leader aura: +1 to the others in the row, not itself", () => {
  const s = ready({ hand: [unit("lead", 5, ["vocal"], { abilities: ["leaderAura"] })], board: board({ vocal: [unit("x", 3)], dance: [unit("y", 3, ["dance"])] }) });
  const after = apply(s, play("lead"));
  expect(rowStrengths(after, "A", "vocal")).toEqual([4, 5]);
  expect(rowStrengths(after, "A", "dance")).toEqual([3]);
});

test("Chemistry: 3 of a group in a row → each ×3; Fanchant then ×2; incident first sets 1", () => {
  const chem = (id: string) => unit(id, 4, ["vocal"], { group: "G", abilities: ["chemistry"] });
  const s = ready({ board: board({ vocal: [chem("c1"), chem("c2"), chem("c3"), unit("p", 4, ["vocal"], { group: "G" })] }) });
  expect(rowStrengths(s, "A", "vocal")).toEqual([12, 12, 12, 4]);
  const horn = { ...s, sides: { ...s.sides, A: { ...s.sides.A, horns: { vocal: true, dance: false, rap: false } } } };
  expect(rowStrengths(horn, "A", "vocal")).toEqual([24, 24, 24, 8]);
  expect(rowStrengths({ ...horn, incidents: ["vocal"] }, "A", "vocal")).toEqual([6, 6, 6, 2]);
});

test("Collab goes to the rival's row and draws 2 for the owner (only what the deck has)", () => {
  const spy = unit("spy", 3, ["rap"], { abilities: ["collab"] });
  const after = apply(ready({ hand: [spy], deck: deck(5, "d") }), play("spy"));
  expect(ids(after.sides.B.board.rap)).toEqual(["spy"]);
  expect(ids(after.sides.A.hand)).toEqual(["d1", "d2"]);
  expect(apply(ready({ hand: [spy], deck: [unit("d1", 1)] }), play("spy")).sides.A.hand).toHaveLength(1);
  expect(scoreOf(after).B.rap).toBe(3);
});

test("Comeback replays a non-hero unit from the discard; refuses heroes and specials; empty discard does nothing", () => {
  const medic = unit("medic", 5, ["vocal"], { abilities: ["comeback"] });
  const discard = [unit("old", 7, ["rap"]), unit("hero", 10, ["vocal"], { hero: true }), special("fanchant", "horn")];
  const s = ready({ hand: [medic], discard });
  const after = apply(s, play("medic", "vocal", "old"));
  expect(ids(after.sides.A.board.rap)).toEqual(["old"]);
  expect(ids(after.sides.A.discard)).toEqual(["hero", "horn"]);
  expect(() => apply(s, play("medic", "vocal", "hero"))).toThrow();
  expect(() => apply(s, play("medic", "vocal", "horn"))).toThrow();
  expect(legalActions(s, "A").filter((a) => a.type === "play").map((a) => (a as { targetId?: string }).targetId)).toEqual(["old"]);
  const empty = apply(ready({ hand: [medic], discard: [] }), play("medic"));
  expect(ids(empty.sides.A.board.vocal)).toEqual(["medic"]);
});

test("Comeback chains: a revived spy goes to the rival and draws 2", () => {
  const medic = unit("medic", 5, ["vocal"], { abilities: ["comeback"] });
  const spy = unit("spy", 2, ["dance"], { abilities: ["collab"] });
  const after = apply(ready({ hand: [medic], discard: [spy], deck: deck(4, "d") }), play("medic", "vocal", "spy"));
  expect(ids(after.sides.B.board.dance)).toEqual(["spy"]);
  expect(after.sides.A.hand).toHaveLength(2);
});

test("Full unit plays every same-group Full unit card from the deck, each once; no mates → just the card", () => {
  const fu = (id: string, g = "IVE") => unit(id, 6, ["dance"], { group: g, abilities: ["fullUnit"] });
  const s = ready({ hand: [fu("f1")], deck: [fu("f2"), unit("x", 1), fu("f3"), fu("o1", "Other"), unit("f9", 3, ["dance"], { group: "IVE" })] });
  const after = apply(s, play("f1"));
  expect(ids(after.sides.A.board.dance)).toEqual(["f1", "f2", "f3"]);
  expect(ids(after.sides.A.deck)).toEqual(["x", "o1", "f9"]);
  const alone = apply(ready({ hand: [fu("f1")], deck: [unit("x", 1)] }), play("f1"));
  expect(ids(alone.sides.A.board.dance)).toEqual(["f1"]);
  expect(ids(alone.sides.A.deck)).toEqual(["x"]);
});

test("Savage destroys the rival's strongest non-heroes in that row only if the row ≥ 10", () => {
  const sav = unit("sav", 4, ["rap"], { abilities: ["savage"] });
  const rival = [unit("a", 5, ["rap"]), unit("b", 5, ["rap"]), unit("c", 2, ["rap"]), unit("h", 10, ["rap"], { hero: true })];
  const after = apply(ready({ hand: [sav] }, { board: board({ rap: rival }) }), play("sav"));
  expect(ids(after.sides.B.board.rap)).toEqual(["c", "h"]);
  expect(ids(after.sides.B.discard)).toEqual(["a", "b"]);
  expect(after.log.at(-1)?.detail?.knockedOut).toEqual(["a", "b"]);
  const small = apply(ready({ hand: [sav] }, { board: board({ rap: [unit("a", 5, ["rap"]), unit("c", 4, ["rap"])] }) }), play("sav"));
  expect(ids(small.sides.B.board.rap)).toEqual(["a", "c"]);
});

test("heroes are immune: no aura, chemistry, Fanchant or incident", () => {
  const hero = unit("hero", 11, ["vocal"], { hero: true });
  const s = ready({ board: board({ vocal: [hero, unit("lead", 3, ["vocal"], { abilities: ["leaderAura"] })] }), horns: { vocal: true, dance: false, rap: false } });
  expect(rowStrengths({ ...s, incidents: ["vocal"] }, "A", "vocal")).toEqual([11, 2]);
});
