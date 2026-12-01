import fc from "fast-check";
import { expect, test } from "vitest";
import type { BestOf, GameState, Side } from "../types";
import { unit } from "../testCards";
import { apply } from "./apply";
import { legalActions } from "./legal";
import { scoreOf } from "./score";
import { HAND_SIZE } from "./series";
import { newGame, noMulligan, pass, playFirst, run } from "./testGame";

const other = (s: Side): Side => (s === "A" ? "B" : "A");

test("hands dealt by HAND_SIZE, decks shuffled by seed", () => {
  for (const bestOf of [3, 4, 5, 7] as BestOf[]) expect(newGame({ bestOf }).sides.A.hand).toHaveLength(HAND_SIZE[bestOf]);
  expect(HAND_SIZE).toEqual({ 3: 10, 4: 12, 5: 14, 7: 18 });
  expect(newGame({ seed: "x" }).sides.A.hand).toEqual(newGame({ seed: "x" }).sides.A.hand);
  expect(newGame({ seed: "x" }).sides.A.hand).not.toEqual(newGame({ seed: "y" }).sides.A.hand);
});

test("mulligan: 0–2 cards once each, then the game starts", () => {
  const s = newGame();
  expect(s.phase).toBe("mulligan");
  const [c1, c2, c3] = s.sides.A.hand.map((c) => c.id);
  expect(() => apply(s, { type: "mulligan", side: "A", cardIds: [c1, c2, c3] })).toThrow("Redraw at most 2 cards");
  const m = apply(s, { type: "mulligan", side: "A", cardIds: [c1, c2] });
  expect(m.sides.A.hand).toHaveLength(10);
  expect(m.sides.A.hand.map((c) => c.id)).not.toContain(c1);
  expect(m.sides.A.deck.map((c) => c.id)).toContain(c1);
  expect(() => apply(m, { type: "mulligan", side: "A", cardIds: [] })).toThrow("Already redrew");
  expect(() => apply(m, playFirst(m, m.turn))).toThrow();
  expect(apply(m, { type: "mulligan", side: "B", cardIds: [] }).phase).toBe("turn");
});

test("first starter is a coin by seed", () => {
  const starters = new Set(["a", "b", "c", "d", "e", "f", "g", "h"].map((seed) => newGame({ seed }).turn));
  expect(starters).toEqual(new Set(["A", "B"]));
});

test("turns alternate; a pass locks the side out; the other plays alone; both passed ends the round", () => {
  let s = noMulligan(newGame());
  const first = s.turn, second = other(first);
  s = run(s, playFirst(s, first));
  expect(s.turn).toBe(second);
  s = run(s, pass(second));
  expect(s.turn).toBe(first);
  expect(() => apply(s, playFirst(s, second))).toThrow();
  s = run(s, playFirst(s, first));
  expect(s.turn).toBe(first); // keeps playing alone
  const handBefore = s.sides[second].hand.length;
  s = run(s, pass(first));
  expect(s.games).toEqual([first]); // the side with cards on the board won
  expect(s.round).toBe(2);
  expect(s.turn).toBe(first); // round winner starts
  expect(s.sides[first].board.vocal.length + s.sides[first].board.dance.length + s.sides[first].board.rap.length).toBe(0);
  expect(s.sides[first].discard).toHaveLength(2);
  expect(s.sides[second].hand).toHaveLength(handBefore); // no draws between rounds
  expect(s.sides.A.passed || s.sides.B.passed).toBe(false);
});

test("scoreOf sums unit strengths per row and total", () => {
  let s = noMulligan(newGame({ A: { deck: [unit("v", 4), unit("d", 3, ["dance"]), unit("r", 2, ["rap"]), ...Array.from({ length: 20 }, (_, i) => unit(`x${i}`, 1))] } }));
  const play = (id: string) => ({ type: "play" as const, side: "A" as const, cardId: id });
  s = { ...s, turn: "A", sides: { ...s.sides, B: { ...s.sides.B, passed: true } } };
  for (const id of ["v", "d", "r"]) if (s.sides.A.hand.some((c) => c.id === id)) s = run(s, play(id));
  const onBoard = ["v", "d", "r"].filter((id) => [...s.sides.A.board.vocal, ...s.sides.A.board.dance, ...s.sides.A.board.rap].some((c) => c.id === id));
  const want = { v: 4, d: 3, r: 2 } as Record<string, number>;
  const sc = scoreOf(s).A;
  expect(sc.total).toBe(onBoard.reduce((t, id) => t + want[id], 0));
  expect(sc.vocal + sc.dance + sc.rap).toBe(sc.total);
});

test("tie: SM wins it when only one side is SM, else a logged flip", () => {
  const tie = (a: "sm" | "hybe", b: "sm" | "hybe", seed = "t") => {
    const s = noMulligan(newGame({ seed, A: { faction: a }, B: { faction: b } }));
    return run(s, pass(s.turn), pass(other(s.turn)));
  };
  expect(tie("sm", "hybe").games).toEqual(["A"]);
  expect(tie("hybe", "sm").games).toEqual(["B"]);
  const flips = ["a", "b", "c", "d", "e", "f", "g", "h"].map((seed) => tie("hybe", "hybe", seed));
  expect(flips.every((s) => s.log.some((e) => e.kind === "tieFlip"))).toBe(true);
  expect(new Set(flips.map((s) => s.games[0]))).toEqual(new Set(["A", "B"]));
});

test("both hands empty: 0–0 rounds still end the series", () => {
  for (const bestOf of [3, 5, 7] as BestOf[]) {
    let s = noMulligan(newGame({ bestOf, A: { faction: "hybe" }, B: { faction: "hybe" } }));
    s = { ...s, sides: { A: { ...s.sides.A, hand: [] }, B: { ...s.sides.B, hand: [] } } };
    for (let r = 0; r < bestOf && !s.result; r++) s = run(s, pass(s.turn), pass(other(s.turn)));
    expect(s.result).not.toBeNull();
    expect(s.phase).toBe("over");
    expect(legalActions(s, "A")).toEqual([]);
  }
});

test("Bo4 2–2 is a draw; a Bo4 that cannot draw is refused", () => {
  let s = noMulligan(newGame({ bestOf: 4, A: { faction: "hybe" }, B: { faction: "hybe" } }));
  // A wins rounds 1 and 3 by playing, B wins 2 and 4.
  for (const w of ["A", "B", "A", "B"] as Side[]) {
    if (s.turn !== w) s = run(s, pass(s.turn));
    s = run(s, playFirst(s, w));
    if (!s.sides[other(w)].passed) s = run(s, pass(other(w)));
    s = run(s, pass(w));
  }
  expect(s.games).toEqual(["A", "B", "A", "B"]);
  expect(s.result).toBe("D");
  expect(() => newGame({ bestOf: 4, allowDraw: false })).toThrow("Bo4 is only played where a draw is allowed");
});

// Plays random legal actions to the end; every one must be accepted.
export function randomGame(start: GameState, pick: (n: number) => number): GameState {
  let s = start;
  for (let guard = 0; s.phase !== "over"; guard++) {
    if (guard > 2000) throw new Error("game never ended");
    const side: Side = s.phase === "mulligan" ? (s.sides.A.mulliganDone ? "B" : "A") : s.turn;
    const acts = legalActions(s, side);
    s = apply(s, acts[pick(acts.length)]);
  }
  return s;
}

test("legalActions never contains an action apply rejects (200 random games)", () => {
  fc.assert(
    fc.property(fc.integer(), fc.constantFrom<BestOf>(3, 4, 5, 7), (n, bestOf) => {
      let x = n;
      const pick = (len: number) => ((x = (Math.imul(x, 1103515245) + 12345) | 0) >>> 0) % len;
      const end = randomGame(newGame({ seed: String(n), bestOf }), pick);
      expect(end.result).not.toBeNull();
    }),
    { numRuns: 200 },
  );
});
