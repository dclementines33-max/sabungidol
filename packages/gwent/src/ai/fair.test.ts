// Part C "main fair": the AI's move depends only on public information.
import fc from "fast-check";
import { expect, test } from "vitest";
import { AI_LEVELS, type Card, type GameState, type Side } from "../types";
import { other } from "../game/state";
import { aiAction } from "./ai";
import { estimateRival } from "./estimate";
import { unit } from "../testCards";
import { board, pool, randomState, spot } from "./testSeries";

// The same game, but `who` holds other cards (same hand and deck sizes) that appear nowhere else.
function withOtherHidden(s: GameState, who: Side, n: number): GameState {
  const sd = s.sides[who];
  const all: Card[] = [...pool.units, ...pool.specials];
  const fresh = Array.from({ length: sd.hand.length + sd.deck.length }, (_, i) => ({ ...all[(n + i * 7) % all.length], id: `swap${i}` }) as Card);
  return { ...s, sides: { ...s.sides, [who]: { ...sd, hand: fresh.slice(0, sd.hand.length), deck: fresh.slice(sd.hand.length) } } };
}

test("fair: other hidden rival cards (same counts) never change the AI's move", () => {
  fc.assert(
    fc.property(fc.integer(), fc.nat(4), fc.nat(4), fc.nat(60), fc.constantFrom(3, 4, 5) , fc.constantFrom(...AI_LEVELS), (n, fa, fb, steps, bestOf, level) => {
      const s = randomState(n, fa, fb, steps, bestOf as 3 | 4 | 5);
      if (s.phase !== "turn") return;
      const me = s.turn;
      expect(aiAction(withOtherHidden(s, other(me), n >>> 0), me, level)).toEqual(aiAction(s, me, level));
    }),
    { numRuns: 300 },
  );
});

test("estimateRival is 0 when the rival holds no cards", () => {
  expect(estimateRival(spot({}, { hand: [] }), "A")).toEqual({ best: 0, all: 0 });
});

test("estimateRival ignores the AI's own Collab spies sitting on the rival's board", () => {
  const s = spot({}, { board: board({ vocal: [unit("spy", 1, ["vocal"], { abilities: ["collab"] }), unit("b", 9)] }), hand: [unit("h", 5)] });
  expect(estimateRival(s, "A")).toEqual({ best: 12, all: 9 });
});
