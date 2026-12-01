// The Sabung Deck career world (spec §5, §9), Worker side: the normal world's setup to copy, starting a career from it
// with the player's idol, and where the career stands. The normal database is only ever read here.
import { type BackupTables, type Db, addIdols, createCareer, currentSeason, getCareer, importBackup, leagueRosters, listIdols, logEvent, readBackupTables, replaceInRoster, saveGwentRounds, saveLiveSeries } from "@sabung/db";
import type { Side } from "@sabung/engine";
import { D1_LEAGUES, D2_LEAGUES, ulid } from "@sabung/shared";
import { acceptMatch, matchPreview } from "./singleMatch";

export type PlayerChoice =
  | { kind: "existing"; idolId: string; league?: string }
  | { kind: "custom"; name: string; groupName: string | null; role: string; nationality: string | null; rating: number; league: string; photo?: Blob };
type StorePhoto = (image: Blob) => Promise<{ id: string }>;

const LEAGUES = new Set<string>([...D1_LEAGUES, ...D2_LEAGUES]);
const NEED_LEAGUE = "Pick a league for your idol";

// Runs in the NORMAL world's Worker: its current season's setup as Season 1 (the "base" backup section).
export async function careerSource(db: Db): Promise<BackupTables> {
  const season = await currentSeason(db);
  if (!season) throw new Error("The Sabung Idol world has no season to copy yet.");
  return readBackupTables(db, "base", season.id);
}

const leagueOf = (rosters: Record<string, string[]>, id: string) => Object.entries(rosters).find(([, ids]) => ids.includes(id))?.[0] ?? null;

// Runs in the CAREER Worker. Every check happens before the first write, so a refused start leaves the database empty.
export async function startCareer(db: Db, tables: BackupTables, player: PlayerChoice, storePhoto: StorePhoto) {
  if ((await listIdols(db)).length) throw new Error("A career already exists — start a New career in Settings → Danger Zone");
  const [season] = tables.seasons ?? [];
  if (!season) throw new Error("The Sabung Idol world has no season to copy yet.");
  const copiedRosters: Record<string, string[]> = {};
  for (const e of tables.entries ?? []) (copiedRosters[e.comp as string] ??= []).push(e.idolId as string);
  if (player.kind === "existing") {
    if (!(tables.idols ?? []).some((i) => i.id === player.idolId)) throw new Error("That idol is not in the Sabung Idol world");
    if (!leagueOf(copiedRosters, player.idolId) && !LEAGUES.has(player.league ?? "")) throw new Error(NEED_LEAGUE);
  } else {
    if (!Number.isInteger(player.rating) || player.rating < 45 || player.rating > 98) throw new Error("Rating must be 45–98");
    if (!LEAGUES.has(player.league)) throw new Error(NEED_LEAGUE);
  }

  await importBackup(db, { ...tables, seasons: [{ ...season, seed: ulid() }] }, "replace", false); // its own randomness
  let playerIdolId = player.kind === "existing" ? player.idolId : "";
  if (player.kind === "custom") {
    const photoId = player.photo ? (await storePhoto(player.photo)).id : null;
    const { name, groupName, role, nationality, rating } = player;
    const { added, refused } = await addIdols(db, [{ name, groupName, role, nationality, rating, seed: null, birthday: null, photoId }]);
    if (!added[0]) throw new Error(refused[0]?.reason ?? `${name} could not be added`);
    playerIdolId = added[0];
  }
  let replaced: string | null = null;
  const rosters = await leagueRosters(db, "S01");
  if (!leagueOf(rosters, playerIdolId)) {
    const rating = new Map((await listIdols(db)).map((i) => [i.id, i]));
    // The lowest-rated idol of that league makes way (ties: the later name A–Z) and stays as a reserve.
    replaced = [...rosters[player.league!]!].sort((a, b) => rating.get(a)!.rating - rating.get(b)!.rating || rating.get(b)!.name.localeCompare(rating.get(a)!.name))[0]!;
    await replaceInRoster(db, "S01", replaced, playerIdolId);
  }
  await createCareer(db, playerIdolId, player.kind === "custom");
  await logEvent(db, { level: "success", code: "I-CAREER-001", message: "Career started" });
  return { playerIdolId, replaced };
}

export async function careerState(db: Db) {
  const career = await getCareer(db);
  if (!career) return { started: false as const, player: null, decks: {}, live: null };
  const idol = (await listIdols(db)).find((i) => i.id === career.playerIdolId)!;
  const season = await currentSeason(db);
  const league = season ? leagueOf(await leagueRosters(db, season.id), idol.id) : null;
  return { started: true as const, player: { id: idol.id, name: idol.name, custom: career.custom, league }, decks: career.decks, live: career.live };
}

// A Gwent series as played, one entry per round in match orientation (A = the match's idolA).
export type RoundResult = { A: number; B: number; winner: Side };

// One game per round. A tied round keeps the winner the tie rule chose (SM or the flip); otherwise the higher score wins.
export function gamesFromRounds(rounds: RoundResult[]): Side[] {
  return rounds.map((r, i) => {
    if (r.A !== r.B && (r.A > r.B ? "A" : "B") !== r.winner) throw new Error(`Round ${i + 1}: the winner does not match the scores`);
    return r.winner;
  });
}

// Saves the player's match as played in Gwent: the result (method gwent), its round scores, and clears the live series.
// shortcut: three writes, not one transaction; a crash between them leaves the result without its round scores.
export async function acceptGwent(db: Db, matchId: string, rounds: RoundResult[]) {
  const career = await getCareer(db);
  const { idolA, idolB } = await matchPreview(db, matchId);
  if (!career || (idolA !== career.playerIdolId && idolB !== career.playerIdolId)) throw new Error("Only your idol's matches are played as Gwent");
  const result = await acceptMatch(db, matchId, gamesFromRounds(rounds), "gwent");
  await saveGwentRounds(db, matchId, (await currentSeason(db))!.id, rounds.map(({ A, B }) => ({ A, B })));
  await saveLiveSeries(db, null);
  return result;
}
