// A finished series' games as the match saves them (spec §9): scores and winner per game in MATCH orientation
// (A = the match's idolA). The board always seats the player on `playerSide`.
import type { GameState, Side } from "@sabung/gwent";

export function roundsForMatch(state: GameState, playerSide: Side, playerIsMatchA: boolean) {
  const toMatch = (s: Side): Side => ((s === playerSide) === playerIsMatchA ? "A" : "B");
  return state.roundScores.map((r, i) => {
    const a: Side = toMatch("A") === "A" ? "A" : "B"; // the state side that is the match's A
    return { A: a === "A" ? r.A : r.B, B: a === "A" ? r.B : r.A, winner: toMatch(state.games[i]!) };
  });
}
