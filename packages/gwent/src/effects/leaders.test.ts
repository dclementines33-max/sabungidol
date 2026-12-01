import { expect, test } from "vitest";
import type { Action, Card, GameState, LeaderAbility, Row, SideState } from "../types";
import { deck, special, unit } from "../testCards";
import { apply } from "../game/apply";
import { legalActions } from "../game/legal";
import { rowStrengths } from "../game/score";
import { newGame, noMulligan } from "../game/testGame";

function ready(ability: LeaderAbility, a: Partial<SideState> = {}, b: Partial<SideState> = {}, rival: LeaderAbility = "peek3"): GameState {
  const s = noMulligan(newGame({ A: { faction: "hybe", ability }, B: { faction: "hybe", ability: rival } }));
  return { ...s, turn: "A", sides: { A: { ...s.sides.A, ...a }, B: { ...s.sides.B, ...b } } };
}
const board = (rows: Partial<Record<Row, Card[]>>) => ({ vocal: [], dance: [], rap: [], ...rows }) as SideState["board"];
const lead = (o: Partial<Extract<Action, { type: "leader" }>> = {}): Action => ({ type: "leader", side: "A", ...o });
const ids = (cards: Card[]) => cards.map((c) => c.id);
const leaderActs = (s: GameState) => legalActions(s, "A").filter((a) => a.type === "leader");

test.each([
  ["playSmoke", "smokeMachine", "dance"],
  ["playPowerCut", "powerCut", "rap"],
  ["playMicFeedback", "micFeedback", "vocal"],
] as const)("%s plays that incident from the deck", (ability, kind, row) => {
  const s = ready(ability, { deck: [unit("x", 1), special(kind, "w")] });
  const after = apply(s, lead());
  expect(after.incidents).toEqual([row]);
  expect(ids(after.sides.A.field)).toEqual(["w"]);
  expect(ids(after.sides.A.deck)).toEqual(["x"]);
  expect(after.sides.A.leaderUsed).toBe(true);
  expect(() => apply({ ...after, turn: "A" }, lead())).toThrow("Leader already used");
  expect(leaderActs(ready(ability, { deck: [unit("x", 1)] }))).toEqual([]); // nothing to play: not offered
});

test("playAnyIncident plays the chosen incident from the deck", () => {
  const s = ready("playAnyIncident", { deck: [special("micFeedback", "m"), special("powerCut", "p")] });
  expect(leaderActs(s).map((a) => (a as { targetId: string }).targetId)).toEqual(["m", "p"]);
  expect(apply(s, lead({ targetId: "p" })).incidents).toEqual(["rap"]);
});

test("soundCheck clears the incidents", () => {
  const s = { ...ready("soundCheck"), incidents: ["vocal", "rap"] as Row[] };
  expect(apply(s, lead()).incidents).toEqual([]);
});

test.each([["doubleRap", "rap"], ["doubleDance", "dance"], ["doubleVocal", "vocal"]] as const)("%s doubles that row", (ability, row) => {
  const after = apply(ready(ability, { board: board({ [row]: [unit("x", 4, [row])] }) }), lead());
  expect(rowStrengths(after, "A", row)).toEqual([8]);
});

test.each([["scorchRap", "rap"], ["scorchVocal", "vocal"]] as const)("%s destroys the rival's strongest units there if that row ≥ 10", (ability, row) => {
  const s = ready(ability, {}, { board: board({ [row]: [unit("a", 5, [row]), unit("b", 5, [row]), unit("c", 2, [row])] }) });
  expect(ids(apply(s, lead()).sides.B.board[row])).toEqual(["c"]);
});

test("peek3 shows 3 random rival hand cards", () => {
  const after = apply(ready("peek3"), lead());
  const seen = after.log.at(-1)?.detail?.seen as string[];
  expect(seen).toHaveLength(3);
  expect(seen.every((id) => after.sides.B.hand.some((c) => c.id === id))).toBe(true);
});

test("cancelLeader: the rival's leader is unusable from the start", () => {
  const s = ready("peek3", {}, {}, "cancelLeader");
  expect(s.sides.B.leaderUsed).toBe(true);
  expect(s.sides.A.leaderUsed).toBe(true);
  expect(() => apply(s, lead())).toThrow("Leader already used");
});

test("stealDiscard takes a card from the rival's discard", () => {
  const after = apply(ready("stealDiscard", {}, { discard: [unit("x", 6)] }), lead({ targetId: "x" }));
  expect(ids(after.sides.A.hand)).toContain("x");
  expect(after.sides.B.discard).toEqual([]);
});

test("extraCard: +1 card when the series starts (passive)", () => {
  const s = newGame({ A: { faction: "hybe", ability: "extraCard" } });
  expect(s.sides.A.hand).toHaveLength(11);
  expect(s.sides.B.hand).toHaveLength(10);
  expect(s.sides.A.leaderUsed).toBe(true);
  expect(newGame({ A: { faction: "hybe", ability: "extraCard" }, B: { faction: "hybe", ability: "cancelLeader" } }).sides.A.hand).toHaveLength(10);
});

test("discard2draw1: discard 2, take 1 card of your choice from the deck", () => {
  const s = ready("discard2draw1", { hand: [unit("h1", 1), unit("h2", 2), unit("h3", 3)], deck: deck(3, "d") });
  const after = apply(s, lead({ cardIds: ["h1", "h2"], targetId: "d3" }));
  expect(ids(after.sides.A.hand)).toEqual(["h3", "d3"]);
  expect(ids(after.sides.A.discard)).toEqual(["h1", "h2"]);
  expect(() => apply(s, lead({ cardIds: ["h1"], targetId: "d3" }))).toThrow();
});

test("recallDiscard returns a card from your discard to your hand, not a hero", () => {
  const s = ready("recallDiscard", { discard: [unit("x", 6), unit("h", 10, ["vocal"], { hero: true })] });
  expect(ids(apply(s, lead({ targetId: "x" })).sides.A.hand)).toContain("x");
  expect(() => apply(s, lead({ targetId: "h" }))).toThrow();
});

test("halfIncidents: your units lose only half under incidents (rival as normal); cancelled by cancelLeader", () => {
  const s = { ...ready("halfIncidents", { board: board({ vocal: [unit("a", 7)] }) }, { board: board({ vocal: [unit("b", 7)] }) }), incidents: ["vocal"] as Row[] };
  expect([rowStrengths(s, "A", "vocal"), rowStrengths(s, "B", "vocal")]).toEqual([[4], [1]]);
  expect(s.sides.A.leaderUsed).toBe(true);
  const cancelled = { ...ready("halfIncidents", { board: board({ vocal: [unit("a", 7)] }) }, {}, "cancelLeader"), incidents: ["vocal"] as Row[] };
  expect(rowStrengths(cancelled, "A", "vocal")).toEqual([1]);
});

test("reshuffleDiscards shuffles both discards back into the decks", () => {
  const s = ready("reshuffleDiscards", { discard: [unit("x", 1)], deck: [] }, { discard: [unit("y", 1), unit("z", 1)], deck: [] });
  const after = apply(s, lead());
  expect([after.sides.A.discard, after.sides.B.discard]).toEqual([[], []]);
  expect([ids(after.sides.A.deck), ids(after.sides.B.deck).sort()]).toEqual([["x"], ["y", "z"]]);
});

test("a leader is used once per series", () => {
  const s = ready("doubleRap");
  const after = apply(s, lead());
  expect(() => apply({ ...after, turn: "A" }, lead())).toThrow("Leader already used");
});
