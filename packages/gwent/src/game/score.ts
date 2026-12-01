// Row and total scores after every effect on the board.
// W3 order: base → incident (1, or half with the halfIncidents leader) → chemistry (× same-group count) → leader aura
// (+1 per other aura card) → Fanchant / double row (× 2). Heroes skip every step.
import type { GameState, Row, Side } from "../types";
import { other, ROWS } from "./state";

const halvesIncidents = (s: GameState, side: Side) =>
  s.sides[side].leader.ability === "halfIncidents" && s.sides[other(side)].leader.ability !== "cancelLeader";

// The current strength of each card in a row, in board order.
export function rowStrengths(s: GameState, side: Side, row: Row): number[] {
  const cards = s.sides[side].board[row];
  const incident = s.incidents.includes(row);
  const half = halvesIncidents(s, side);
  const auras = cards.filter((c) => c.abilities.includes("leaderAura")).length;
  const horn = s.sides[side].horns[row];
  return cards.map((c) => {
    if (c.hero) return c.strength;
    let v = c.strength;
    if (incident) v = half ? Math.ceil(v / 2) : Math.min(v, 1);
    if (c.group && c.abilities.includes("chemistry")) v *= cards.filter((o) => o.group === c.group && o.abilities.includes("chemistry")).length;
    v += auras - (c.abilities.includes("leaderAura") ? 1 : 0);
    return horn ? v * 2 : v;
  });
}

export function scoreOf(s: GameState): Record<Side, Record<Row | "total", number>> {
  const of = (side: Side) => {
    const r = Object.fromEntries(ROWS.map((row) => [row, rowStrengths(s, side, row).reduce((a, b) => a + b, 0)])) as Record<Row, number>;
    return { ...r, total: r.vocal + r.dance + r.rap };
  };
  return { A: of("A"), B: of("B") };
}
