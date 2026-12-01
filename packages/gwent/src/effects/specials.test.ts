import { expect, test } from "vitest";
import type { Card, GameState, Row, Side, SideState } from "../types";
import { deck, special, unit } from "../testCards";
import { apply } from "../game/apply";
import { legalActions } from "../game/legal";
import { rowStrengths } from "../game/score";
import { newGame, noMulligan, run } from "../game/testGame";

function ready(a: Partial<SideState> = {}, b: Partial<SideState> = {}, turn: Side = "A"): GameState {
  const s = noMulligan(newGame({ A: { faction: "hybe" }, B: { faction: "hybe" } }));
  return { ...s, turn, sides: { A: { ...s.sides.A, ...a }, B: { ...s.sides.B, ...b } } };
}
const board = (rows: Partial<Record<Row, Card[]>>) => ({ vocal: [], dance: [], rap: [], ...rows }) as SideState["board"];
const play = (cardId: string, row?: Row, targetId?: string, side: Side = "A") => ({ type: "play" as const, side, cardId, row, targetId });
const ids = (cards: Card[]) => cards.map((c) => c.id);

test("incidents set their row on BOTH sides and stay on stage; Sound check clears and goes to the discard", () => {
  const s = ready(
    { hand: [special("micFeedback", "mic"), special("smokeMachine", "smoke"), special("powerCut", "cut"), special("soundCheck", "clear")], board: board({ vocal: [unit("a", 6)] }) },
    { board: board({ vocal: [unit("b", 8)], rap: [unit("r", 5, ["rap"])] }), passed: true },
  );
  const mic = apply(s, play("mic"));
  expect(mic.incidents).toEqual(["vocal"]);
  expect([rowStrengths(mic, "A", "vocal"), rowStrengths(mic, "B", "vocal")]).toEqual([[1], [1]]);
  expect(ids(mic.sides.A.field)).toEqual(["mic"]);
  expect(mic.log.at(-1)?.detail?.hit).toEqual(["a", "b"]);
  const all = run(mic, play("smoke"), play("cut"));
  expect(all.incidents).toEqual(["vocal", "dance", "rap"]);
  const clear = apply(all, play("clear"));
  expect(clear.incidents).toEqual([]);
  expect(ids(clear.sides.A.discard)).toEqual(["clear"]);
  expect(clear.log.at(-1)?.detail?.gained).toEqual(["a", "b", "r"]);
});

test("Fanchant needs a row, one per row, doubles the non-heroes there", () => {
  const s = ready({ hand: [special("fanchant", "h1"), special("fanchant", "h2")], board: board({ dance: [unit("d", 4, ["dance"]), unit("hero", 10, ["dance"], { hero: true })] }) }, { passed: true });
  expect(() => apply(s, play("h1"))).toThrow("Pick a row");
  const horned = apply(s, play("h1", "dance"));
  expect(rowStrengths(horned, "A", "dance")).toEqual([8, 10]);
  expect(() => apply(horned, play("h2", "dance"))).toThrow("Only one Fanchant per row");
  expect(legalActions(horned, "A").filter((a) => a.type === "play" && a.cardId === "h2").map((a) => (a as { row: Row }).row)).toEqual(["vocal", "rap"]);
  expect(ids(horned.sides.A.field)).toEqual(["h1"]);
});

test("Dispatch removes every non-hero with the highest strength on the whole board, both sides; heroes stay", () => {
  const s = ready(
    { hand: [special("dispatch", "x")], board: board({ vocal: [unit("a7", 7), unit("a3", 3)], rap: [unit("ah", 12, ["rap"], { hero: true })] }) },
    { board: board({ dance: [unit("b7", 7, ["dance"]), unit("b5", 5, ["dance"])] }) },
  );
  const after = apply(s, play("x"));
  expect(ids(after.sides.A.board.vocal)).toEqual(["a3"]);
  expect(ids(after.sides.B.board.dance)).toEqual(["b5"]);
  expect(ids(after.sides.A.board.rap)).toEqual(["ah"]);
  expect(ids(after.sides.A.discard)).toEqual(["a7", "x"]);
  expect(ids(after.sides.B.discard)).toEqual(["b7"]);
  expect(after.log.at(-1)?.detail?.knockedOut).toEqual(["a7", "b7"]);
  const heroesOnly = apply(ready({ hand: [special("dispatch", "x")], board: board({ rap: [unit("ah", 12, ["rap"], { hero: true })] }) }), play("x"));
  expect(ids(heroesOnly.sides.A.board.rap)).toEqual(["ah"]);
});

test("Stand-in swaps an own non-hero back to hand, leaves a 0 on the board, refuses heroes", () => {
  const s = ready({ hand: [special("standIn", "si")], board: board({ dance: [unit("d", 6, ["dance"]), unit("hero", 10, ["dance"], { hero: true })] }) });
  expect(() => apply(s, play("si", undefined, "hero"))).toThrow();
  expect(() => apply(s, play("si"))).toThrow();
  const after = apply(s, play("si", undefined, "d"));
  expect(ids(after.sides.A.hand)).toContain("d");
  expect(ids(after.sides.A.board.dance)).toEqual(["hero", "si"]);
  expect(rowStrengths(after, "A", "dance")).toEqual([10, 0]);
  expect(after.log.at(-1)?.detail?.swapped).toBe("d");
});

test("W3 trick: Stand-in a Collab card on your side, replay it → it draws 2 again", () => {
  const spy = unit("spy", 4, ["rap"], { abilities: ["collab"] });
  let s = ready({ hand: [spy], deck: deck(6, "a") }, { hand: [special("standIn", "si")], deck: deck(6, "b") });
  s = apply(s, play("spy"));
  expect(ids(s.sides.B.board.rap)).toEqual(["spy"]);
  s = run(s, play("si", undefined, "spy", "B"));
  expect(ids(s.sides.B.hand)).toContain("spy");
  s = run(s, { type: "pass", side: "A" }, play("spy", undefined, undefined, "B"));
  expect(ids(s.sides.A.board.rap)).toEqual(["spy"]);
  expect(ids(s.sides.B.hand)).toEqual(["b1", "b2"]);
});

test("every played special lands in its owner's discard at round end", () => {
  const s = ready(
    { hand: [special("fanchant", "h"), special("powerCut", "cut"), special("standIn", "si")], board: board({ vocal: [unit("a", 6)] }) },
    { passed: true },
  );
  const end = run(s, play("h", "vocal"), play("cut"), play("si", undefined, "a"), play("a"), { type: "pass", side: "A" });
  expect(ids(end.sides.A.discard).sort()).toEqual(["a", "cut", "h", "si"]);
  expect(end.sides.A.discard.find((c) => c.id === "si")?.kind).toBe("special");
  expect(end.sides.A.field).toEqual([]);
  expect(end.incidents).toEqual([]);
});
