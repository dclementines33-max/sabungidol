// Test helpers for whole games: a series with plain decks, skipping setup, playing actions in a row.
import type { Action, BestOf, Card, Faction, GameState, LeaderAbility, Side } from "../types";
import { deck, leaderCard } from "../testCards";
import { apply } from "./apply";
import { legalActions } from "./legal";
import { createSeries } from "./series";

type SideSetup = { faction?: Faction; ability?: LeaderAbility; deck?: Card[] };
export function newGame(o: { seed?: string; bestOf?: BestOf; allowDraw?: boolean; A?: SideSetup; B?: SideSetup } = {}): GameState {
  const side = (s: SideSetup = {}, prefix: string) => {
    const faction = s.faction ?? "sm";
    return { faction, leader: leaderCard(s.ability ?? "peek3", faction), deck: s.deck ?? deck(30, prefix) };
  };
  return createSeries({ seed: o.seed ?? "t", bestOf: o.bestOf ?? 3, allowDraw: o.allowDraw ?? o.bestOf === 4, A: side(o.A, "a"), B: side(o.B, "b") });
}
export const run = (s: GameState, ...actions: Action[]) => actions.reduce(apply, s);
export const noMulligan = (s: GameState) => run(s, { type: "mulligan", side: "A", cardIds: [] }, { type: "mulligan", side: "B", cardIds: [] });
export const pass = (side: Side): Action => ({ type: "pass", side });
// Play the first card of the side's hand to its first row.
export const playFirst = (s: GameState, side: Side): Action => {
  const c = s.sides[side].hand[0];
  return { type: "play", side, cardId: c.id, row: c.kind === "unit" ? c.rows[0] : undefined };
};
// Put chosen cards straight into a hand (front), for effect tests.
export function withHand(s: GameState, side: Side, cards: Card[]): GameState {
  return { ...s, sides: { ...s.sides, [side]: { ...s.sides[side], hand: [...cards, ...s.sides[side].hand] } } };
}

// Plays random legal actions to the end; every one must be accepted.
export function randomGame(start: GameState, pick: (n: number) => number): GameState {
  let s = start;
  for (let guard = 0; s.phase !== "over"; guard++) {
    if (guard > 2000) throw new Error("game never ended");
    const side: Side = s.phase === "mulligan" ? (s.sides.A.mulliganDone ? "B" : "A") : s.turn;
    const acts = legalActions(s, side);
    s = apply(s, acts[pick(acts.length)]);
  }
  return s;
}
