// The player's matches in a running career season (spec §5.1): bulk play leaves them pending; a Gwent result is saved
// with its round scores.
import { type Db, createCareer, createDraftSeason, groups, gwentRoundsOf, idols, matches, openDb, seasons } from "@sabung/db";
import { syntheticSeasons } from "@sabung/engine";
import { beforeAll, describe, expect, it } from "vitest";
import { acceptGwent, gamesFromRounds } from "./careerWorld";
import { playSeason, seasonOverview } from "./seasonRunner";

describe("gamesFromRounds", () => {
  it("one game per round; a tied round keeps the winner the tie rule chose; a wrong winner is refused", () => {
    expect(gamesFromRounds([{ A: 30, B: 20, winner: "A" }, { A: 10, B: 10, winner: "B" }])).toEqual(["A", "B"]);
    expect(() => gamesFromRounds([{ A: 5, B: 9, winner: "A" }])).toThrow("Round 1: the winner does not match the scores");
  });
});

describe("a career season", () => {
  let db: Db;
  let me: string;
  beforeAll(async () => {
    db = await openDb();
    const { input } = [...syntheticSeasons(1, "career")][0]!;
    const groupIds = [...new Set(input.idols.map((i) => i.groupId).filter((g): g is string => !!g))];
    await db.insert(groups).values(groupIds.map((id) => ({ id, name: id })));
    await db.insert(idols).values(input.idols.map((i) => ({ id: i.id, name: i.id, groupId: i.groupId, rating: i.rating })));
    await createDraftSeason(db, { id: "S01", number: 1, name: "Season 1", seed: input.seed, leagues: { ...input.leagues, IDL: input.theIdols! } });
    await db.update(seasons).set({ status: "live" });
    me = input.leagues.D1A![0]!;
    await createCareer(db, me, false);
  }, 60_000);

  it("refuses a Gwent result for a match without the player", async () => {
    const theirs = (await seasonOverview(db)).pending.find((m) => m.idolA !== me && m.idolB !== me)!;
    await expect(acceptGwent(db, theirs.id, [{ A: 1, B: 0, winner: "A" }])).rejects.toThrow("Only your idol's matches are played as Gwent");
  });

  it("Play phase leaves only her league matches pending, and stops (Review Focus 3)", async () => {
    await playSeason(db, { kind: "phase" }, () => {});
    const pending = (await seasonOverview(db)).pending;
    expect(pending.length).toBeGreaterThan(0);
    expect(pending.every((m) => m.idolA === me || m.idolB === me)).toBe(true);
    expect((await playSeason(db, { kind: "phase" }, () => {})).added).toBe(0);
  }, 120_000);

  it("a Bo4 league match drawn 2–2 in Gwent is saved as a draw with 4 round scores (Review Focus 4)", async () => {
    const mine = (await seasonOverview(db)).pending[0]!;
    await acceptGwent(db, mine.id, [{ A: 10, B: 5, winner: "A" }, { A: 3, B: 9, winner: "B" }, { A: 7, B: 2, winner: "A" }, { A: 4, B: 4, winner: "B" }]);
    const row = (await db.select().from(matches)).find((m) => m.id === mine.id);
    expect([row!.result, row!.method, row!.scoreA, row!.scoreB]).toEqual(["D", "gwent", 2, 2]);
    expect((await gwentRoundsOf(db, "S01"))[mine.id]).toEqual([{ A: 10, B: 5 }, { A: 3, B: 9 }, { A: 7, B: 2 }, { A: 4, B: 4 }]);
  });

  it("Simulate (target ids) plays her match with the normal engine", async () => {
    const mine = (await seasonOverview(db)).pending[0]!;
    expect((await playSeason(db, { kind: "ids", ids: [mine.id] }, () => {})).added).toBe(1);
    const row = (await db.select().from(matches)).find((m) => m.id === mine.id);
    expect(row!.method).toBe("sim");
  }, 60_000);
});
