// What the rival could still answer with, from public information only (part C "main fair"): the strength of its units seen
// this series (board + discard) and its hand size. Never its hand or deck contents.
import type { GameState, Side, UnitCard } from "../types";
import { other } from "../game/state";

const DEFAULT_MEAN = 6; // a typical unit before any is seen

export function estimateRival(s: GameState, side: Side): { best: number; all: number } {
  const rival = s.sides[other(side)];
  const n = rival.hand.length;
  if (!n) return { best: 0, all: 0 };
  const seen = [...Object.values(rival.board).flat(), ...rival.discard].filter((c): c is UnitCard => c.kind === "unit" && !c.standIn && !c.abilities.includes("collab")); // our own spies sit on its board
  const mean = seen.length ? seen.reduce((t, c) => t + c.strength, 0) / seen.length : DEFAULT_MEAN;
  return { best: mean + 3, all: n * mean }; // +3: its best card beats its average one
}
