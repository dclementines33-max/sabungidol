// After her match is saved (Sabung Deck or Simulate), the rest of that round plays by itself (user, 2026-12-02): a league
// matchday in every league, a cup round in that cup. Bulk play never plays her own matches (spec §5.1, skipsPlayer).
import { COMPETITION_CODES, classifyMatch } from "@sabung/shared";
import { arenaPool } from "./arenaSettings";
import { engine, onProgress } from "./engineClient";
import { notify } from "./notices";
import type { PlayTarget } from "./seasonRunner";

export function restOfRound(matchId: string): PlayTarget {
  const { comp, stage, round } = classifyMatch(matchId);
  return stage === "LG" ? { kind: "comps", comps: [...COMPETITION_CODES], round } : { kind: "round", comp, stage, round };
}

export async function playRestOfRound(matchId: string) {
  try {
    const { added } = await engine().playSeason(restOfRound(matchId), onProgress(() => {}), arenaPool());
    if (added) notify({ level: "success", message: `The rest of ${classifyMatch(matchId).round} simulated: ${added} matches` });
  } catch (e) {
    notify({ level: "error", code: "E-PLAY-002", message: "The rest of the round wasn't simulated.", context: e instanceof Error ? e.message : String(e) });
  }
}
