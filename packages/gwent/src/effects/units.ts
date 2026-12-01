// Unit abilities when a unit card is played (W3 morale/bond are in score.ts): Collab (spy), Full unit (muster),
// Comeback (medic), Savage (scorch a row). Works on the clone apply() made.
import type { Card, GameState, Row, Side, UnitCard } from "../types";
import { rowStrengths, scoreOf } from "../game/score";
import { draw, log, other, takeCard } from "../game/state";

// A card Comeback may bring back: a non-hero unit.
export const revivable = (c: Card): c is UnitCard => c.kind === "unit" && !c.hero;

// Destroy the strongest non-hero units of `side` in `row` when that row totals ≥ 10 (Savage, scorch leaders).
export function scorchRow(s: GameState, side: Side, row: Row, by: string) {
  if (scoreOf(s)[side][row] < 10) return;
  const cards = s.sides[side].board[row];
  const str = rowStrengths(s, side, row);
  const top = Math.max(...cards.map((c, i) => (c.hero ? -1 : str[i])));
  const dead = cards.filter((c, i) => !c.hero && str[i] === top);
  s.sides[side].board[row] = cards.filter((c) => !dead.includes(c));
  s.sides[side].discard.push(...dead);
  log(s, { kind: by, side: other(side), detail: { knockedOut: dead.map((c) => c.id) } });
}

export function playUnit(s: GameState, side: Side, card: UnitCard, row: Row, targetId?: string): GameState {
  const sd = s.sides[side];
  if (card.abilities.includes("collab")) {
    s.sides[other(side)].board[row].push(card);
    log(s, { kind: "collab", side, cardId: card.id, detail: { gained: draw(s, side, 2).map((c) => c.id) } });
    return s;
  }
  sd.board[row].push(card);
  if (card.abilities.includes("fullUnit") && card.group) {
    const mates = sd.deck.filter((c): c is UnitCard => c.kind === "unit" && c.group === card.group && c.abilities.includes("fullUnit"));
    sd.deck = sd.deck.filter((c) => !mates.includes(c as UnitCard));
    for (const m of mates) sd.board[m.rows.includes(row) ? row : m.rows[0]].push(m);
    log(s, { kind: "fullUnit", side, cardId: card.id, detail: { pulled: mates.map((c) => c.id) } });
  }
  if (card.abilities.includes("comeback")) {
    // No target given (a chained Comeback) → the strongest card it can bring back.
    const pick = targetId ?? sd.discard.filter(revivable).sort((a, b) => b.strength - a.strength)[0]?.id;
    if (pick) {
      const back = takeCard(sd.discard, pick) as UnitCard;
      log(s, { kind: "comeback", side, cardId: card.id, detail: { revived: back.id } });
      playUnit(s, side, back, back.rows[0]);
    }
  }
  if (card.abilities.includes("savage")) scorchRow(s, other(side), row, "savage");
  return s;
}
