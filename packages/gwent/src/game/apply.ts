// apply(state, action) → the next state (pure: the input is never changed). Refused actions throw GwentError.
import type { Action, GameState, Side } from "../types";
import { problemOf } from "./legal";
import { endRound } from "./round";
import { applyLeader } from "../effects/leaders";
import { playSpecial } from "../effects/specials";
import { playUnit } from "../effects/units";
import { cloneState, GwentError, log, other, rand, takeCard } from "./state";

function redraw(s: GameState, side: Side, ids: string[]) {
  const sd = s.sides[side];
  for (const id of ids) {
    const card = takeCard(sd.hand, id);
    if (sd.deck.length) sd.hand.push(sd.deck.shift()!);
    sd.deck.splice(Math.floor(rand(s) * (sd.deck.length + 1)), 0, card); // back into the deck at a seeded spot
  }
  sd.mulliganDone = true;
  if (s.sides[other(side)].mulliganDone) s.phase = "turn";
}

// After a turn: the other side plays next unless it passed; both passed ends the round.
function nextTurn(s: GameState, side: Side) {
  if (s.sides.A.passed && s.sides.B.passed) return endRound(s);
  s.turn = s.sides[other(side)].passed ? side : other(side);
}

export function apply(state: GameState, a: Action): GameState {
  const problem = problemOf(state, a);
  if (problem) throw new GwentError(problem);
  const s = cloneState(state);
  const sd = s.sides[a.side];
  log(s, { kind: a.type, side: a.side, cardId: a.type === "play" ? a.cardId : undefined });
  if (a.type === "chooseStarter") {
    s.turn = a.starter;
    s.phase = "mulligan";
  } else if (a.type === "mulligan") redraw(s, a.side, a.cardIds);
  else if (a.type === "pass") {
    sd.passed = true;
    nextTurn(s, a.side);
  } else if (a.type === "play") {
    const card = takeCard(sd.hand, a.cardId);
    if (card.kind === "unit") playUnit(s, a.side, card, a.row ?? card.rows[0], a.targetId);
    else playSpecial(s, a.side, card, a.row, a.targetId);
    nextTurn(s, a.side);
  } else {
    applyLeader(s, a);
    nextTurn(s, a.side);
  }
  return s;
}
