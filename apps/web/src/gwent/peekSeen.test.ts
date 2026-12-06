// Peek (part A Task 8): which rival cards your Look-at-3 leader showed, while they are still in the rival hand.
import { apply, createSeries, type GameState, type UnitCard } from "@sabung/gwent";
import { describe, expect, it } from "vitest";
import { peekSeen } from "./peekSeen";

const unit = (id: string): UnitCard => ({ kind: "unit", id, idolId: id, name: id, group: null, faction: "neutral", strength: 3, rows: ["vocal"], hero: false, abilities: [] });
function game(): GameState {
  const leader = { kind: "leader" as const, id: "L", idolId: "L", name: "Juun", faction: "sm" as const, ability: "peek3" as const };
  const s = createSeries({ seed: "k", bestOf: 3, allowDraw: false,
    A: { faction: "sm", leader, deck: Array.from({ length: 22 }, (_, i) => unit(`a${i}`)) },
    B: { faction: "sm", leader, deck: Array.from({ length: 22 }, (_, i) => unit(`b${i}`)) } });
  return { ...s, phase: "turn", turn: "A", sides: { A: { ...s.sides.A, mulliganDone: true }, B: { ...s.sides.B, mulliganDone: true } } };
}

describe("peekSeen", () => {
  it("is empty before any peek", () => expect(peekSeen(game(), "A")).toEqual([]));

  it("lists the 3 peeked rival cards, minus any that left the hand", () => {
    const s = apply(game(), { type: "leader", side: "A" });
    const seen = peekSeen(s, "A");
    expect(seen).toHaveLength(3);
    expect(seen.every((id) => s.sides.B.hand.some((c) => c.id === id))).toBe(true);
    const later = { ...s, sides: { ...s.sides, B: { ...s.sides.B, hand: s.sides.B.hand.filter((c) => c.id !== seen[0]) } } };
    expect(peekSeen(later, "A")).toEqual(seen.slice(1));
    expect(peekSeen(s, "B")).toEqual([]);
  });
});
