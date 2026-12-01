// What a side may do now: problemOf() explains why an action is refused; legalActions() lists every allowed one.
import type { Action, GameState, Row, Side } from "../types";

export function problemOf(s: GameState, a: Action): string | null {
  const sd = s.sides[a.side];
  if (s.phase === "over") return "The series is over";
  if (a.type === "chooseStarter") return s.phase === "chooseStarter" && a.side === s.turn ? null : "Not your choice to make";
  if (a.type === "mulligan") {
    if (s.phase !== "mulligan") return "Redraw happens before the first round";
    if (sd.mulliganDone) return "Already redrew";
    if (a.cardIds.length > 2) return "Redraw at most 2 cards";
    if (new Set(a.cardIds).size !== a.cardIds.length || !a.cardIds.every((id) => sd.hand.some((c) => c.id === id))) return "Redraw cards from your hand";
    return null;
  }
  if (s.phase !== "turn" || a.side !== s.turn) return "Not your turn";
  if (sd.passed) return "You passed this round";
  if (a.type === "pass") return null;
  if (a.type === "leader") return "Leader abilities come later";
  const card = sd.hand.find((c) => c.id === a.cardId);
  if (!card) return "That card is not in your hand";
  if (card.kind !== "unit") return "Special cards come later";
  if (a.row ? !card.rows.includes(a.row) : card.rows.length > 1) return `Pick a row: ${card.rows.join(" or ")}`;
  return null;
}

function candidates(s: GameState, side: Side): Action[] {
  const sd = s.sides[side];
  if (s.phase === "chooseStarter") return (["A", "B"] as Side[]).map((starter) => ({ type: "chooseStarter", side, starter }));
  if (s.phase === "mulligan") {
    const ids = sd.hand.map((c) => c.id);
    const pairs = ids.flatMap((x, i) => ids.slice(i + 1).map((y) => [x, y]));
    return [[], ...ids.map((x) => [x]), ...pairs].map((cardIds) => ({ type: "mulligan", side, cardIds }));
  }
  const plays = sd.hand.flatMap((c): Action[] =>
    c.kind === "unit" ? c.rows.map((row: Row) => ({ type: "play", side, cardId: c.id, row })) : []);
  return [...plays, { type: "pass", side }];
}

export const legalActions = (s: GameState, side: Side): Action[] => candidates(s, side).filter((a) => problemOf(s, a) === null);
