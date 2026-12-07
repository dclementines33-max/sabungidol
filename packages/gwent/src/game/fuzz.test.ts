import fc from "fast-check";
import { expect, test } from "vitest";
import type { BestOf, GameState, IdolIn } from "../types";
import fixture from "../cards/fixtureIdols.json";
import { buildCardPool } from "../cards/pool";
import { buildAiDeck, FACTIONS } from "../deck/aiDeck";
import { createSeries } from "./series";
import { randomGame } from "./testGame";

const pool = buildCardPool(fixture as IdolIn[]);
const allIds = (s: GameState) => (["A", "B"] as const).flatMap((side) => {
  const sd = s.sides[side];
  return [...sd.deck, ...sd.hand, ...sd.discard, ...sd.field, ...sd.board.vocal, ...sd.board.dance, ...sd.board.rap].map((c) => c.id);
});

test("real decks: random legal play never breaks a rule and no card is lost or doubled (150 games)", () => {
  fc.assert(
    fc.property(fc.integer(), fc.nat(4), fc.nat(4), fc.constantFrom<BestOf>(3, 4, 5, 7), (n, fa, fb, bestOf) => {
      const side = (f: number, tag: string) => {
        const d = buildAiDeck(pool, FACTIONS[f], "standard", `${n}${tag}`);
        return { faction: FACTIONS[f], leader: d.leader, deck: d.cards.map((c) => ({ ...c, id: `${tag}:${c.id}` })) }; // mirror decks share ids
      };
      const start = createSeries({ seed: String(n), bestOf, allowDraw: bestOf === 4, A: side(fa, "A"), B: side(fb, "B") });
      let x = n;
      const end = randomGame(start, (len) => ((x = (Math.imul(x, 1103515245) + 12345) | 0) >>> 0) % len);
      expect(end.result).not.toBeNull();
      const before = allIds(start).sort(), after = allIds(end).sort();
      expect(after).toEqual(before);
    }),
    { numRuns: 150 },
  );
});
