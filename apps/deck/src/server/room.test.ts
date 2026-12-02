import { type Faction, legalActions } from "@sabung/gwent";
import { describe, expect, it } from "vitest";
import { POOL } from "../shared/pool";
import { act, newRoom, pickSide, rematch, type Room, setBestOf, takeSeat } from "./room";

const leaderOf = (f: Faction) => POOL.leaders.find((l) => l.faction === f)!.id;
const seated = (): Room => {
  const a = takeSeat(newRoom("ABCDEF", 0), "tA", "Dani");
  if (a === "full") throw new Error("full");
  const b = takeSeat(a.room, "tB", "Rio");
  if (b === "full") throw new Error("full");
  return b.room;
};
const started = (bestOf: 3 | 4 = 3) => {
  let r = seated();
  if (bestOf !== 3) r = setBestOf(r, "A", bestOf) as Room;
  r = pickSide(r, "A", { faction: "hybe", leaderId: leaderOf("hybe") }, "seed-1") as Room;
  return pickSide(r, "B", { faction: "sm", leaderId: leaderOf("sm") }, "seed-1") as Room;
};

describe("takeSeat", () => {
  it("gives A to the host, B to the guest, refuses a third, and gives a returning token its seat back", () => {
    const a = takeSeat(newRoom("ABCDEF", 0), "tA", "Dani");
    expect(a).not.toBe("full");
    if (a === "full") return;
    expect(a.seat).toBe("A");
    const b = takeSeat(a.room, "tB", "Rio");
    if (b === "full") throw new Error("full");
    expect(b.seat).toBe("B");
    expect(takeSeat(b.room, "tC", "Eve")).toBe("full");
    const again = takeSeat(b.room, "tA", "");
    if (again === "full") throw new Error("full");
    expect(again.seat).toBe("A");
    expect(again.room.names.A).toBe("Dani");
  });
});

describe("setBestOf", () => {
  it("only the host sets it, and only before the game", () => {
    const r = seated();
    expect(typeof setBestOf(r, "B", 5)).toBe("string");
    expect((setBestOf(r, "A", 5) as Room).bestOf).toBe(5);
    expect(typeof setBestOf(started(), "A", 5)).toBe("string");
  });
  it("refuses a Best of the game does not have (it comes from the network)", () => {
    expect(setBestOf(seated(), "A", 9 as never)).toBe("Best of 3, 4, 5 atau 7");
  });
});

describe("pickSide", () => {
  it("refuses a leader of another faction", () => {
    expect(typeof pickSide(seated(), "A", { faction: "hybe", leaderId: leaderOf("sm") }, "s")).toBe("string");
  });
  it("starts the series once both have picked", () => {
    const r = pickSide(seated(), "A", { faction: "hybe", leaderId: leaderOf("hybe") }, "s") as Room;
    expect(r.game).toBeNull();
    const g = started().game!;
    expect(g.bestOf).toBe(3);
    expect(g.sides.A.leader.id).toBe(leaderOf("hybe"));
    expect(g.sides.A.faction).toBe("hybe");
    expect(g.sides.B.faction).toBe("sm");
    expect(started(4).game!.allowDraw).toBe(true);
  });
});

describe("act", () => {
  it("refuses a move for the other seat and an illegal move, and applies a legal one once", () => {
    const r = started();
    const g = r.game!;
    const mine = legalActions(g, g.phase === "chooseStarter" ? g.turn : "A")[0]!;
    const seat = mine.side;
    const rival = seat === "A" ? "B" : "A";
    expect(typeof act(r, rival, mine)).toBe("string");
    expect(typeof act(r, seat, { type: "play", side: seat, cardId: "nope" })).toBe("string");
    const next = act(r, seat, mine) as Room;
    expect(next.game!.log.length).toBeGreaterThan(g.log.length);
    const twice = act(next, seat, mine);
    expect(typeof twice).toBe("string");
  });
});

describe("rematch", () => {
  it("clears picks and game, keeps seats and Best of", () => {
    const r = rematch(started(4));
    expect([r.game, r.picks.A, r.picks.B, r.bestOf, r.tokens.A, r.tokens.B]).toEqual([null, undefined, undefined, 4, "tA", "tB"]);
  });
});

describe("pickSide with a chosen deck", () => {
  const hybe = POOL.units.filter((u) => u.faction === "hybe").map((u) => u.id);
  const sm = POOL.units.find((u) => u.faction === "sm")!.id;
  const pick = (cardIds: unknown) => ({ faction: "hybe" as const, leaderId: leaderOf("hybe"), cardIds: cardIds as string[] });

  it("deals exactly the chosen cards", () => {
    const ids = [...hybe.slice(0, 22), "fanchant-1", "dispatch-2"];
    let r = pickSide(seated(), "A", pick(ids), "s") as Room;
    r = pickSide(r, "B", { faction: "sm", leaderId: leaderOf("sm") }, "s") as Room;
    const dealt = [...r.game!.sides.A.deck, ...r.game!.sides.A.hand].map((c) => c.id).sort();
    expect(dealt).toEqual([...ids].sort());
  });

  it("refuses a deck that breaks the rules or was tampered with", () => {
    const bad: unknown[] = [
      hybe.slice(0, 21), // too few idols
      [...hybe.slice(0, 21), sm], // another faction's idol
      [...hybe.slice(0, 21), hybe[0]], // the same idol twice
      [...hybe.slice(0, 22), "nobody"], // a card that does not exist
      [...hybe.slice(0, 22), ...["fanchant-1", "fanchant-2", "fanchant-3", "dispatch-1", "dispatch-2", "dispatch-3", "standIn-1", "standIn-2", "standIn-3", "soundCheck-1", "soundCheck-2"]], // 11 specials
      "not a list",
      [1, 2, 3],
    ];
    for (const ids of bad) expect(pickSide(seated(), "A", pick(ids), "s")).toMatch(/^Deck tidak sah/);
  });
});
