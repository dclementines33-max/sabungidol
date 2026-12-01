// Starting a career (spec §5): a copy of the normal world's setup + the player's idol; the normal database is only read.
import { type Db, addIdols, createDraftSeason, currentSeason, getCareer, insertPhoto, leagueRosters, listIdols, openDb, readBackupTables, saveCompetition } from "@sabung/db";
import { beforeEach, describe, expect, it } from "vitest";
import { careerSource, startCareer } from "./careerWorld";

const noPhoto = async () => { throw new Error("no photo expected"); };
let normal: Db;
let career: Db;
let ids: string[];
let reserve: string;

beforeEach(async () => {
  [normal, career] = await Promise.all([openDb(), openDb()]);
  await insertPhoto(normal, { id: "P1", sizes: { "256": { w: 256, h: 256 } } as never, bytes: 10 });
  const { added } = await addIdols(normal, Array.from({ length: 25 }, (_, i) => ({
    name: `Idol ${String(i).padStart(2, "0")}`, groupName: i % 2 ? "Aurora" : "Nova", rating: 60 + i, seed: null, nationality: null, birthday: null,
    ...(i === 0 ? { photoId: "P1" } : {}),
  })));
  ids = added;
  reserve = added[24]!;
  await createDraftSeason(normal, { id: "S03", number: 3, name: "Season 3", seed: "normal-seed", leagues: { D1A: added.slice(0, 12), D1B: added.slice(12, 24) }, config: { off: ["NUG"] } });
  await saveCompetition(normal, "S03", "D1A", "East Nation League", { color: "#ff0000" } as never);
}, 30_000); // two PGlite databases per test

const fingerprint = async () => JSON.stringify(await readBackupTables(normal, "full"));

describe("startCareer", () => {
  it("copies the setup with the same ids, as a Season 1 draft with a fresh seed; an existing league idol keeps her league", async () => {
    const before = await fingerprint();
    const result = await startCareer(career, await careerSource(normal), { kind: "existing", idolId: ids[3]! }, noPhoto);
    expect(result).toEqual({ playerIdolId: ids[3], replaced: null });
    expect((await listIdols(career)).map((i) => [i.id, i.rating, i.photoId])).toEqual((await listIdols(normal)).map((i) => [i.id, i.rating, i.photoId]));
    const season = (await currentSeason(career))!;
    expect([season.id, season.number, season.status]).toEqual(["S01", 1, "draft"]);
    expect(season.seed).not.toBe("normal-seed");
    expect(await leagueRosters(career, "S01")).toEqual(await leagueRosters(normal, "S03"));
    expect(await getCareer(career)).toEqual({ playerIdolId: ids[3], custom: false, decks: {}, live: null });
    expect(await fingerprint()).toBe(before); // the normal world is only read
  });

  it("a custom idol replaces the lowest-rated idol of the league she picks; that idol becomes a reserve", async () => {
    const photo = { id: "" };
    const result = await startCareer(career, await careerSource(normal), {
      kind: "custom", name: "Nadia", groupName: null, role: "Main Vocalist", nationality: "ID", rating: 88, league: "D1B", photo: new Blob(["x"]),
    }, async () => { await insertPhoto(career, { id: "PC", sizes: {} as never, bytes: 1 }); photo.id = "PC"; return photo; });
    expect(result.replaced).toBe(ids[12]); // rating 72, the lowest of D1B
    const rosters = await leagueRosters(career, "S01");
    expect(rosters.D1B).toContain(result.playerIdolId);
    expect(Object.values(rosters).flat()).not.toContain(ids[12]);
    const nadia = (await listIdols(career)).find((i) => i.id === result.playerIdolId)!;
    expect([nadia.name, nadia.rating, nadia.role, nadia.photoId, nadia.active]).toEqual(["Nadia", 88, "Main Vocalist", "PC", true]);
    expect((await listIdols(career)).find((i) => i.id === ids[12])!.active).toBe(true);
    expect((await getCareer(career))!.custom).toBe(true);
  });

  it("an existing idol in no league picks a league and replaces its lowest-rated idol (user, 2026-12-01)", async () => {
    const source = await careerSource(normal);
    await expect(startCareer(career, source, { kind: "existing", idolId: reserve }, noPhoto)).rejects.toThrow("Pick a league for your idol");
    expect(await listIdols(career)).toEqual([]); // refused before anything was written
    const result = await startCareer(career, source, { kind: "existing", idolId: reserve, league: "D1A" }, noPhoto);
    expect(result.replaced).toBe(ids[0]);
    expect((await leagueRosters(career, "S01")).D1A).toContain(reserve);
  });

  it("refuses bad input before writing, and a second career (Review Focus 1)", async () => {
    const source = await careerSource(normal);
    const custom = { kind: "custom" as const, name: "Nadia", groupName: null, role: "Vocalist", nationality: null, rating: 44, league: "D1A" };
    await expect(startCareer(career, source, custom, noPhoto)).rejects.toThrow("Rating must be 45–98");
    await expect(startCareer(career, source, { ...custom, rating: 70, league: "IDL" }, noPhoto)).rejects.toThrow("Pick a league for your idol");
    await expect(startCareer(career, source, { kind: "existing", idolId: "nobody" }, noPhoto)).rejects.toThrow("That idol is not in the Sabung Idol world");
    expect(await listIdols(career)).toEqual([]);
    await startCareer(career, source, { kind: "existing", idolId: ids[1]! }, noPhoto);
    await expect(startCareer(career, source, { kind: "existing", idolId: ids[2]! }, noPhoto)).rejects.toThrow("A career already exists");
  });
});
