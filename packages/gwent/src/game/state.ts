// Small state helpers every rules file shares. apply() clones once, then the effects change the clone.
import { matchRng } from "@sabung/engine";
import type { Card, GameEvent, GameState, Row, Side, SideState, UnitCard } from "../types";

export class GwentError extends Error {}
export const ROWS: Row[] = ["vocal", "dance", "rap"];
export const other = (side: Side): Side => (side === "A" ? "B" : "A");
export const rand = (s: GameState): number => matchRng(s.seed, "gwent", ++s.rngCounter).next();
export const log = (s: GameState, e: GameEvent) => void s.log.push(e);
export const boardUnits = (sd: SideState): UnitCard[] => [...sd.board.vocal, ...sd.board.dance, ...sd.board.rap];

// Cards are shared, never changed; everything that holds them is copied.
const cloneSide = (sd: SideState): SideState => ({
  ...sd, deck: [...sd.deck], hand: [...sd.hand], discard: [...sd.discard], field: [...sd.field],
  board: { vocal: [...sd.board.vocal], dance: [...sd.board.dance], rap: [...sd.board.rap] }, horns: { ...sd.horns },
});
export const cloneState = (s: GameState): GameState => ({
  ...s, incidents: [...s.incidents], sides: { A: cloneSide(s.sides.A), B: cloneSide(s.sides.B) },
  games: [...s.games], roundScores: [...s.roundScores], idolsFired: { ...s.idolsFired }, log: [...s.log],
});

// Draw up to n cards from the top of the deck.
export function draw(s: GameState, side: Side, n: number): Card[] {
  const sd = s.sides[side];
  const cards = sd.deck.splice(0, n);
  sd.hand.push(...cards);
  return cards;
}

// Take a card out of a list by id (hand, deck, discard).
export function takeCard<T extends Card>(list: T[], id: string): T {
  const i = list.findIndex((c) => c.id === id);
  if (i < 0) throw new GwentError("That card is not there");
  return list.splice(i, 1)[0];
}
