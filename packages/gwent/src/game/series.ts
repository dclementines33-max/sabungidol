// A new series (= one Sabung match = one Gwent): shuffled decks, hands by series length, coin for the starter.
import { matchRng, shuffle } from "@sabung/engine";
import type { BestOf, Card, Faction, GameState, LeaderCard, SideState } from "../types";
import { onSeriesStart } from "../effects/factions";
import { draw, GwentError, log, rand } from "./state";

export const HAND_SIZE: Record<BestOf, number> = { 3: 10, 4: 12, 5: 14, 7: 18 };
type SideSetup = { faction: Faction; leader: LeaderCard; deck: Card[] };

const newSide = ({ faction, leader }: SideSetup, deck: Card[]): SideState => ({
  faction, leader, leaderUsed: false, deck, hand: [], discard: [], field: [], passed: false, mulliganDone: false,
  board: { vocal: [], dance: [], rap: [] }, horns: { vocal: false, dance: false, rap: false },
});

export function createSeries(setup: { seed: string; bestOf: BestOf; allowDraw: boolean; A: SideSetup; B: SideSetup }): GameState {
  const { seed, bestOf, allowDraw } = setup;
  if (bestOf === 4 && !allowDraw) throw new GwentError("Bo4 is only played where a draw is allowed");
  const s: GameState = {
    seed, bestOf, allowDraw, rngCounter: 0, phase: "mulligan", turn: "A", round: 1, incidents: [],
    sides: { A: newSide(setup.A, shuffle(setup.A.deck, matchRng(seed, "deck|A"))), B: newSide(setup.B, shuffle(setup.B.deck, matchRng(seed, "deck|B"))) },
    games: [], roundScores: [], idolsFired: { A: false, B: false }, result: null, log: [],
  };
  draw(s, "A", HAND_SIZE[bestOf]);
  draw(s, "B", HAND_SIZE[bestOf]);
  s.turn = rand(s) < 0.5 ? "A" : "B";
  log(s, { kind: "coin", side: s.turn });
  onSeriesStart(s);
  return s;
}
