// The one Worker entry for the career world (worker.ts is full): `career(call)` → the matching function.
import { type BackupTables, type Db, type Deck, type LiveSeries, saveDeck, saveLiveSeries } from "@sabung/db";
import { type PlayerChoice, type RoundResult, acceptGwent, careerSource, careerState, startCareer } from "./careerWorld";
import { CAREER_DATABASE } from "./storageChoice";

export type CareerCall =
  | { kind: "source" }
  | { kind: "start"; tables: BackupTables; player: PlayerChoice }
  | { kind: "state" }
  | { kind: "saveDeck"; faction: string; deck: Deck }
  | { kind: "saveLive"; live: LiveSeries | null }
  | { kind: "acceptGwent"; matchId: string; rounds: RoundResult[] };
export type CareerResults = {
  source: BackupTables; start: Awaited<ReturnType<typeof startCareer>>; state: Awaited<ReturnType<typeof careerState>>; saveDeck: void; saveLive: void;
  acceptGwent: Awaited<ReturnType<typeof acceptGwent>>;
};

export async function careerCall<C extends CareerCall>(db: Db, database: string, call: C, storePhoto: (image: Blob) => Promise<{ id: string }>): Promise<CareerResults[C["kind"]]> {
  if (call.kind !== "source" && database !== CAREER_DATABASE) throw new Error("This only works in the Career world");
  const c = call as CareerCall;
  switch (c.kind) {
    case "source": return careerSource(db) as never;
    case "start": return startCareer(db, c.tables, c.player, storePhoto) as never;
    case "state": return careerState(db) as never;
    case "saveDeck": return saveDeck(db, c.faction, c.deck) as never;
    case "saveLive": return saveLiveSeries(db, c.live) as never;
    case "acceptGwent": return acceptGwent(db, c.matchId, c.rounds) as never;
  }
}
