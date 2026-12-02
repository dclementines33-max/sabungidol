// Where a dragged hand card may land and what that drop plays (spec goal 5).
import { createSeries, type GameState, legalActions, type Row, type SpecialCard, type SpecialKind, type UnitCard } from "@sabung/gwent";
import { describe, expect, it } from "vitest";
import { dropActions } from "./dropActions";

const unit = (id: string, o: Partial<UnitCard> = {}): UnitCard => ({ kind: "unit", id, idolId: id, name: id, group: null, faction: "neutral", strength: 5, rows: ["vocal"], hero: false, abilities: [], ...o });
const special = (special: SpecialKind): SpecialCard => ({ kind: "special", id: special, special });
const leader = { kind: "leader" as const, id: "L", idolId: "L", name: "L", faction: "hybe" as const, ability: "doubleRap" as const };
function game(hand: (UnitCard | SpecialCard)[], mine: Partial<Record<Row, UnitCard[]>> = {}, discard: UnitCard[] = []): GameState {
  const s = createSeries({ seed: "d", bestOf: 3, allowDraw: false,
    A: { faction: "hybe", leader, deck: Array.from({ length: 22 }, (_, i) => unit(`a${i}`)) },
    B: { faction: "hybe", leader, deck: Array.from({ length: 22 }, (_, i) => unit(`b${i}`)) } });
  return { ...s, phase: "turn", turn: "A", sides: { ...s.sides,
    A: { ...s.sides.A, mulliganDone: true, hand, discard, board: { vocal: [], dance: [], rap: [], ...mine } },
    B: { ...s.sides.B, mulliganDone: true, board: { vocal: [unit("rv")], dance: [], rap: [] } } } };
}
const drop = (s: GameState, cardId: string, target: string) => dropActions(s, legalActions(s, "A"), cardId, target, "A");

describe("dropActions", () => {
  it("a unit plays on its own row of yours, not on another row or the rival's", () => {
    const s = game([unit("v")]);
    expect(drop(s, "v", "A:vocal")).toEqual([{ type: "play", side: "A", cardId: "v", row: "vocal", targetId: undefined }]);
    expect(drop(s, "v", "A:dance")).toEqual([]);
    expect(drop(s, "v", "B:vocal")).toEqual([]);
  });

  it("an all-rounder takes the row it is dropped on; a drop on an idol counts as her row", () => {
    const s = game([unit("ar", { rows: ["vocal", "dance"] })], { dance: [unit("d1", { rows: ["dance"] })] });
    expect(drop(s, "ar", "A:dance").map((a) => a.type === "play" && a.row)).toEqual(["dance"]);
    expect(drop(s, "ar", "card:d1").map((a) => a.type === "play" && a.row)).toEqual(["dance"]);
  });

  it("a collab idol goes on the rival's side only", () => {
    const s = game([unit("c", { abilities: ["collab"] })]);
    expect(drop(s, "c", "B:vocal")).toHaveLength(1);
    expect(drop(s, "c", "A:vocal")).toEqual([]);
  });

  it("Fanchant takes your row", () => {
    expect(drop(game([special("fanchant")]), "fanchant", "A:rap").map((a) => a.type === "play" && a.row)).toEqual(["rap"]);
    expect(drop(game([special("fanchant")]), "fanchant", "B:rap")).toEqual([]);
  });

  it("Stand-in swaps the idol it is dropped on", () => {
    const s = game([special("standIn")], { vocal: [unit("m")] });
    expect(drop(s, "standIn", "card:m").map((a) => a.type === "play" && a.targetId)).toEqual(["m"]);
    expect(drop(s, "standIn", "A:vocal")).toEqual([]);
  });

  it("an incident, Dispatch or Sound check plays anywhere on the stage", () => {
    for (const k of ["smokeMachine", "dispatch", "soundCheck"] as const) {
      expect(drop(game([special(k)]), k, "stage")).toHaveLength(1);
      expect(drop(game([special(k)]), k, "B:dance")).toHaveLength(1);
    }
  });

  it("a Comeback idol gives every bring-back choice", () => {
    const s = game([unit("cb", { abilities: ["comeback"] })], {}, [unit("x1"), unit("x2")]);
    expect(drop(s, "cb", "A:vocal")).toHaveLength(2);
  });

  it("nothing is played off the stage or when it is not your move", () => {
    const s = game([unit("v")]);
    expect(drop(s, "v", "nowhere")).toEqual([]);
    expect(dropActions(s, [], "v", "A:vocal", "A")).toEqual([]);
  });
});
