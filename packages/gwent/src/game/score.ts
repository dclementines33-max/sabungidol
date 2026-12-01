// Row and total scores after every effect on the board.
import type { GameState, Row, Side } from "../types";
import { ROWS } from "./state";

// The current strength of each card in a row, in board order.
export function rowStrengths(s: GameState, side: Side, row: Row): number[] {
  return s.sides[side].board[row].map((c) => c.strength);
}

export function scoreOf(s: GameState): Record<Side, Record<Row | "total", number>> {
  const of = (side: Side) => {
    const r = Object.fromEntries(ROWS.map((row) => [row, rowStrengths(s, side, row).reduce((a, b) => a + b, 0)])) as Record<Row, number>;
    return { ...r, total: r.vocal + r.dance + r.rap };
  };
  return { A: of("A"), B: of("B") };
}
