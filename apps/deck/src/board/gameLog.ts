// One finished game's play-by-play (n = 1-based) and its key moments, for the Game won and Series result screens
// (mockups GameEnd "Why it went your way", Result "Game by game").
import type { GameEvent, GameState } from "@sabung/gwent";
import { eventLine } from "./gwentText";

const KEY = new Set(["fanchant", "dispatch", "savage", "leaderScorch", "incident", "soundCheck", "standIn", "comeback", "fullUnit", "collab", "leaderUsed", "pass"]);

export function gameEvents(s: GameState, n: number): GameEvent[] {
  const ends = s.log.flatMap((e, i) => (e.kind === "gameWon" ? [i] : []));
  return s.log.slice(n > 1 ? ends[n - 2]! + 1 : 0, ends[n - 1]);
}

export function keyMoments(s: GameState, n: number, names: (id: string) => string, who: (side?: string) => string, max = 3): string[] {
  return gameEvents(s, n).filter((e) => KEY.has(e.kind)).map((e) => eventLine(e, names, who)).filter((l): l is string => !!l).slice(-max);
}
