// Ways to play the selected card, best first (part A Task 6): gain = how much the score gap moves your way.
import { createSeries, type GameState, legalActions, type UnitCard } from "@sabung/gwent";
import { describe, expect, it } from "vitest";
import { rankChoices, signed } from "./rankChoices";

const unit = (id: string, strength: number, o: Partial<UnitCard> = {}): UnitCard => ({ kind: "unit", id, idolId: id, name: id, group: null, faction: "neutral", strength, rows: ["vocal"], hero: false, abilities: [], ...o });
const leader = { kind: "leader" as const, id: "L", idolId: "L", name: "L", faction: "hybe" as const, ability: "doubleRap" as const };
function game(discard: UnitCard[]): GameState {
  const s = createSeries({ seed: "r", bestOf: 3, allowDraw: false,
    A: { faction: "hybe", leader, deck: Array.from({ length: 22 }, (_, i) => unit(`a${i}`, 3)) },
    B: { faction: "hybe", leader, deck: Array.from({ length: 22 }, (_, i) => unit(`b${i}`, 3)) } });
  return { ...s, phase: "turn", turn: "A", sides: { ...s.sides,
    A: { ...s.sides.A, mulliganDone: true, hand: [unit("cb", 2, { abilities: ["comeback"] })], discard, board: { vocal: [], dance: [], rap: [] } },
    B: { ...s.sides.B, mulliganDone: true } } };
}
const comeback = (s: GameState) => legalActions(s, "A").filter((a) => a.type === "play" && a.cardId === "cb");

describe("rankChoices", () => {
  it("puts the biggest swing first", () => {
    const s = game([unit("four", 4), unit("sixteen", 16), unit("ten", 10)]);
    const ranked = rankChoices(s, comeback(s), "A");
    expect(ranked.map((r) => r.action.type === "play" && r.action.targetId)).toEqual(["sixteen", "ten", "four"]);
    expect(ranked[0]).toMatchObject({ gain: 18, you: 18, rival: 0 });
  });

  it("keeps the engine's order for equal gains", () => {
    const s = game([unit("x", 5), unit("y", 5)]);
    const input = comeback(s);
    expect(rankChoices(s, input, "A").map((r) => r.action)).toEqual(input);
  });
});

describe("signed", () => {
  it("writes a gain with its sign and a true minus", () => {
    expect([signed(18), signed(0), signed(-4)]).toEqual(["+18", "0", "−4"]);
  });
});
