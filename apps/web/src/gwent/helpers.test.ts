// Task 1 (Phase 3): the pure helpers the board reads — card pool input, play-by-play lines, special photos, saved rounds.
import { apply, createSeries, type GameState, type LeaderAbility, type Row, type SpecialKind, type UnitCard } from "@sabung/gwent";
import { describe, expect, it } from "vitest";
import { idolsForCards } from "../data/gwentPool";
import { eventLine } from "./gwentText";
import { roundsForMatch } from "./matchRounds";
import { specialPhoto } from "./specialPhoto";

const unit = (id: string, strength: number, rows: Row[] = ["vocal"]): UnitCard => ({ kind: "unit", id, idolId: id, name: id, group: null, faction: "neutral", strength, rows, hero: false, abilities: [] });
const special = (kind: SpecialKind, id: string) => ({ kind: "special" as const, id, special: kind });
const leaderCard = (ability: LeaderAbility) => ({ kind: "leader" as const, id: "L", idolId: "L", name: "L", faction: "hybe" as const, ability });

describe("idolsForCards", () => {
  it("takes the league from the rosters and leaves the excluded (custom player) idol out", () => {
    const idols = [{ id: "a", name: "A", groupName: "G", rating: 90, role: "Vocalist" }, { id: "b", name: "B", groupName: null, rating: 70, role: null }, { id: "me", name: "Me", groupName: null, rating: 80, role: "Dancer" }];
    expect(idolsForCards(idols, { D1C: ["a"], D2F: ["x"] }, ["me"])).toEqual([
      { id: "a", name: "A", group: "G", rating: 90, role: "Vocalist", league: "D1C" },
      { id: "b", name: "B", group: null, rating: 70, role: null, league: null },
    ]);
  });
});

const names = (id: string) => ({ k: "Karina", y: "Yujin", w: "Winter", "dispatch-1": "Dispatch" })[id] ?? id;
const who = (side?: string) => (side === "A" ? "You" : "Karina");
describe("eventLine", () => {
  it("writes the play-by-play the board shows", () => {
    expect(eventLine({ kind: "play", side: "A", cardId: "y" }, names, who)).toBe("You played Yujin");
    expect(eventLine({ kind: "pass", side: "B" }, names, who)).toBe("Karina passed");
    expect(eventLine({ kind: "dispatch", side: "B", cardId: "dispatch-1", detail: { knockedOut: ["y", "w"] } }, names, who)).toBe("Dispatch: Yujin, Winter knocked out");
    expect(eventLine({ kind: "dispatch", side: "B", detail: { knockedOut: [] } }, names, who)).toBe("Dispatch: nobody was hit");
    expect(eventLine({ kind: "collab", side: "A", cardId: "k", detail: { gained: ["1", "2"] } }, names, who)).toBe("Karina goes to the rival's stage · You draw 2");
    expect(eventLine({ kind: "tieSM", side: "B" }, names, who)).toBe("Tied game: SM wins its ties · Karina takes it");
    expect(eventLine({ kind: "tieFlip", side: "A" }, names, who)).toBe("Tied game: the spotlight picks You");
    expect(eventLine({ kind: "gameWon", side: "A", detail: { A: 41, B: 35 } }, names, who)).toBe("You win the game 41–35");
    expect(eventLine({ kind: "gameWon", side: "B", detail: { A: 10, B: 22 } }, names, who)).toBe("Karina wins the game 22–10");
    expect(eventLine({ kind: "collab", side: "B", cardId: "y", detail: { gained: ["1"] } }, names, who)).toBe("Yujin goes to the rival's stage · Karina draws 1");
    expect(eventLine({ kind: "coin", side: "B" }, names, who)).toBe("Coin toss: Karina starts");
    expect(eventLine({ kind: "gameDraw", side: "A" }, names, who)).toBeNull();
  });
});

const game = (a = {}, b = {}): GameState => {
  const s = createSeries({ seed: "p", bestOf: 3, allowDraw: false,
    A: { faction: "hybe", leader: leaderCard("peek3"), deck: Array.from({ length: 22 }, (_, i) => unit(`a${i}`, 1 + (i % 5))) },
    B: { faction: "hybe", leader: leaderCard("peek3"), deck: Array.from({ length: 22 }, (_, i) => unit(`b${i}`, 1 + (i % 5))) } });
  return { ...s, phase: "turn", turn: "A", sides: { A: { ...s.sides.A, ...a }, B: { ...s.sides.B, ...b } } };
};
const board = (rows: Record<string, unknown[]>) => ({ vocal: [], dance: [], rap: [], ...rows }) as never;

describe("specialPhoto (spec §6.2)", () => {
  it("in hand: Dispatch shows who it would hit now; another special shows an idol from your own cards", () => {
    const d = special("dispatch", "d1");
    const s = game({ hand: [d], board: board({ vocal: [unit("small", 3)] }) }, { board: board({ dance: [unit("big", 9, ["dance"])] }) });
    expect(specialPhoto(s, "A", d, "hand")).toBe("big");
    const horn = special("fanchant", "h1");
    expect([...s.sides.A.hand, ...s.sides.A.deck].map((c) => c.id)).toContain(specialPhoto({ ...s, sides: { ...s.sides, A: { ...s.sides.A, hand: [horn, ...s.sides.A.hand] } } }, "A", horn, "hand"));
  });
  it("on stage: Fanchant = the row's strongest, Stand-in = who it swapped, incident = hit hardest, Dispatch = knocked out", () => {
    let s = game({ hand: [special("fanchant", "h1"), special("standIn", "s1"), special("powerCut", "p1")], board: board({ rap: [unit("r3", 3, ["rap"]), unit("r8", 8, ["rap"])], vocal: [unit("v5", 5)] }) }, { passed: true });
    s = apply(s, { type: "play", side: "A", cardId: "h1", row: "rap" });
    expect(specialPhoto(s, "A", special("fanchant", "h1"), "stage")).toBe("r8");
    s = apply(s, { type: "play", side: "A", cardId: "s1", targetId: "v5" });
    expect(specialPhoto(s, "A", special("standIn", "s1"), "stage")).toBe("v5");
    s = apply(s, { type: "play", side: "A", cardId: "p1" });
    expect(specialPhoto(s, "A", special("powerCut", "p1"), "stage")).toBe("r8");
    const d = special("dispatch", "d2");
    const t = apply(game({ hand: [d], board: board({ vocal: [unit("x9", 9)] }) }), { type: "play", side: "A", cardId: "d2" });
    expect(specialPhoto(t, "A", d, "stage")).toBe("x9");
  });
});

describe("roundsForMatch", () => {
  const ended = { ...game(), roundScores: [{ A: 30, B: 20 }, { A: 10, B: 10 }], games: ["A", "B"] } as GameState;
  it("keeps the scores when the player (state side A) is the match's idolA", () => {
    expect(roundsForMatch(ended, "A", true)).toEqual([{ A: 30, B: 20, winner: "A" }, { A: 10, B: 10, winner: "B" }]);
  });
  it("flips scores and winners when the player is the match's idolB", () => {
    expect(roundsForMatch(ended, "A", false)).toEqual([{ A: 20, B: 30, winner: "B" }, { A: 10, B: 10, winner: "A" }]);
  });
});
