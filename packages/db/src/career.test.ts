import { beforeEach, describe, expect, it } from "vitest";
import { readBackupTables } from "./backupRead";
import { importBackup } from "./backupWrite";
import { createCareer, getCareer, gwentRoundsOf, saveDeck, saveGwentRounds, saveLiveSeries } from "./career";
import { addIdols } from "./idols";
import { type Db, openDb } from "./openDb";
import { saveMatches } from "./saveMatches";
import { seasons } from "./schema";
import { deleteMatches } from "./seasonPlay";
import { createDraftSeason } from "./seasons";

const idol = (name: string, rating = 70) => ({ name, groupName: "Aurora", rating, seed: null, nationality: null, birthday: null });
const asFile = (tables: unknown) => JSON.parse(JSON.stringify(tables));
const MATCH = "S01-D1A-LG-MD01-M01";
let db: Db;
let x: string;

beforeEach(async () => {
  db = await openDb();
  const { added } = await addIdols(db, [idol("Mina", 92), idol("Yuna", 84)]);
  x = added[0]!;
  await createDraftSeason(db, { id: "S01", number: 1, name: "Season 1", seed: "s", leagues: { D1A: [added[0]!, added[1]!] } });
  await db.update(seasons).set({ status: "live" });
  await saveMatches(db, "S01", [{ id: MATCH, comp: "D1A", stage: "LG", round: "MD01", idolA: added[0]!, idolB: added[1]!, games: ["A", "B", "A"],
    scoreA: 2, scoreB: 1, result: "A", ratingA: 92, ratingB: 84, formA: "Steady", formB: "Steady" }], "gwent");
});

describe("career row (spec §9: player idol, decks, live series)", () => {
  it("starts empty, is created once, keeps decks per faction and the live series", async () => {
    expect(await getCareer(db)).toBeNull();
    await createCareer(db, x, true);
    expect(await getCareer(db)).toEqual({ playerIdolId: x, custom: true, decks: {}, live: null });
    await expect(createCareer(db, x, false)).rejects.toThrow("A career already exists");
    await saveDeck(db, "hybe", { leaderId: "L1", cardIds: ["a", "b"] });
    await saveDeck(db, "sm", { leaderId: "L2", cardIds: ["c"] });
    await saveDeck(db, "hybe", { leaderId: "L3", cardIds: [] });
    expect((await getCareer(db))!.decks).toEqual({ hybe: { leaderId: "L3", cardIds: [] }, sm: { leaderId: "L2", cardIds: ["c"] } });
    await saveLiveSeries(db, { matchId: MATCH, state: { round: 2 } });
    expect((await getCareer(db))!.live).toEqual({ matchId: MATCH, state: { round: 2 } });
    await saveLiveSeries(db, null);
    expect((await getCareer(db))!.live).toBeNull();
  });
});

describe("Gwent round scores", () => {
  it("are kept per match and go when the match goes", async () => {
    await saveGwentRounds(db, MATCH, "S01", [{ A: 30, B: 20 }, { A: 10, B: 25 }, { A: 40, B: 12 }]);
    expect(await gwentRoundsOf(db, "S01")).toEqual({ [MATCH]: [{ A: 30, B: 20 }, { A: 10, B: 25 }, { A: 40, B: 12 }] });
    await deleteMatches(db, "S01", [MATCH]);
    expect(await gwentRoundsOf(db, "S01")).toEqual({});
  });
});

describe("full backups carry the career (Review Focus 5)", () => {
  it("restores player, decks and rounds into a fresh database", async () => {
    await createCareer(db, x, false);
    await saveDeck(db, "yg", { leaderId: "L", cardIds: ["q"] });
    await saveGwentRounds(db, MATCH, "S01", [{ A: 1, B: 0 }]);
    const fresh = await openDb();
    await importBackup(fresh, asFile(await readBackupTables(db, "full")), "replace", false);
    expect(await getCareer(fresh)).toEqual(await getCareer(db));
    expect(await gwentRoundsOf(fresh, "S01")).toEqual({ [MATCH]: [{ A: 1, B: 0 }] });
  });
  it("an old full backup without the career tables replaces a career database cleanly", async () => {
    await createCareer(db, x, false);
    await saveGwentRounds(db, MATCH, "S01", [{ A: 1, B: 0 }]);
    const old = asFile(await readBackupTables(db, "full"));
    delete old.career;
    delete old.gwent_rounds;
    await importBackup(db, old, "replace", false);
    expect(await getCareer(db)).toBeNull();
    expect(await gwentRoundsOf(db, "S01")).toEqual({});
  });
  it("other sections never carry them", async () => {
    const base = await readBackupTables(db, "base", "S01");
    expect(Object.keys(base)).not.toContain("career");
    expect(Object.keys(base)).not.toContain("gwent_rounds");
  });
});
