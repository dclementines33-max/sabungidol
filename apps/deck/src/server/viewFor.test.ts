import { type GameState, legalActions } from "@sabung/gwent";
import { describe, expect, it } from "vitest";
import { newGame, noMulligan } from "../../../../packages/gwent/src/game/testGame";
import { HIDDEN_PREFIX, viewFor } from "./viewFor";

const game = (): GameState => noMulligan(newGame({ seed: "view" }));

describe("viewFor", () => {
  it("hides the rival hand and deck, keeps counts and everything else", () => {
    const s = game();
    const v = viewFor(s, "A");
    for (const zone of ["hand", "deck"] as const) {
      expect(v.sides.B[zone]).toHaveLength(s.sides.B[zone].length);
      expect(v.sides.B[zone].every((c) => c.id.startsWith(HIDDEN_PREFIX) && c.kind === "unit" && c.strength === 0 && c.idolId === "")).toBe(true);
      expect(v.sides.A[zone]).toEqual(s.sides.A[zone]);
    }
    expect([v.sides.B.board, v.sides.B.discard, v.sides.B.leader, v.sides.B.field]).toEqual([s.sides.B.board, s.sides.B.discard, s.sides.B.leader, s.sides.B.field]);
  });

  it("drops log card ids that point into the rival's hidden cards", () => {
    const s = game();
    const secret = s.sides.B.hand[0]!.id;
    const withLog = { ...s, log: [...s.log, { kind: "draw", side: "B" as const, cardId: secret }, { kind: "pass", side: "A" as const }] };
    const v = viewFor(withLog, "A");
    expect(v.log.at(-2)).toEqual({ kind: "draw", side: "B" });
    expect(v.log.at(-1)).toEqual({ kind: "pass", side: "A" });
    expect(viewFor(withLog, "B").log.at(-2)).toEqual({ kind: "draw", side: "B", cardId: secret });
  });

  it("drops hidden ids from event details (cards drawn by Collab or a new game)", () => {
    const s = game();
    const [h1, h2] = s.sides.B.hand.map((c) => c.id);
    const mine = s.sides.A.hand[0]!.id;
    const withLog = { ...s, log: [...s.log, { kind: "gameDraw", side: "B" as const, detail: { gained: [h1, h2] } }, { kind: "gameDraw", side: "A" as const, detail: { gained: [mine], row: "vocal" } }] };
    const v = viewFor(withLog, "A");
    expect(v.log.at(-2)).toEqual({ kind: "gameDraw", side: "B", detail: { gained: [] } });
    expect(v.log.at(-1)).toEqual(withLog.log.at(-1));
  });

  it("keeps the cards the viewer peeked at (latest peek only)", () => {
    const s = game();
    const [x, y, z] = s.sides.B.hand.map((c) => c.id);
    const peeked = { ...s, log: [...s.log, { kind: "peek", side: "A" as const, detail: { seen: [z] } }, { kind: "peek", side: "A" as const, detail: { seen: [x, y] } }] };
    const ids = viewFor(peeked, "A").sides.B.hand.map((c) => c.id);
    expect(ids).toContain(x);
    expect(ids).toContain(y);
    expect(ids).not.toContain(z);
  });

  it("leaves the viewer's legal moves unchanged", () => {
    const s = game();
    expect(legalActions(viewFor(s, s.turn), s.turn)).toEqual(legalActions(s, s.turn));
  });
});
