// The Sabung Deck career row and Gwent round scores (spec §9). Only the career database ever has a row.
import { eq, sql } from "drizzle-orm";
import type { Db, Tx } from "./openDb";
import { career, gwentRounds } from "./schema";

export type Deck = { leaderId: string; cardIds: string[] };
export type LiveSeries = { matchId: string; state: unknown };
export type CareerRow = { playerIdolId: string; custom: boolean; decks: Record<string, Deck>; live: LiveSeries | null };
export type RoundScore = { A: number; B: number };

export async function getCareer(db: Db | Tx): Promise<CareerRow | null> {
  const [row] = await db.select().from(career);
  return row ? { playerIdolId: row.playerIdolId, custom: row.custom, decks: row.decks as CareerRow["decks"], live: (row.live as LiveSeries | null) ?? null } : null;
}

export async function createCareer(db: Db | Tx, playerIdolId: string, custom: boolean) {
  if (await getCareer(db)) throw new Error("A career already exists");
  await db.insert(career).values({ playerIdolId, custom });
}

export async function saveDeck(db: Db, faction: string, deck: Deck) {
  await db.update(career).set({ decks: sql`${career.decks} || ${JSON.stringify({ [faction]: deck })}::jsonb` });
}

export async function saveLiveSeries(db: Db | Tx, live: LiveSeries | null) {
  await db.update(career).set({ live });
}

export async function saveGwentRounds(db: Db | Tx, matchId: string, seasonId: string, rounds: RoundScore[]) {
  await db.insert(gwentRounds).values({ matchId, seasonId, rounds });
}

export async function gwentRoundsOf(db: Db, seasonId: string): Promise<Record<string, RoundScore[]>> {
  const rows = await db.select().from(gwentRounds).where(eq(gwentRounds.seasonId, seasonId));
  return Object.fromEntries(rows.map((r) => [r.matchId, r.rounds as RoundScore[]]));
}
