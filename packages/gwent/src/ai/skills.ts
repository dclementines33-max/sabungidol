// Part C skills: bonuses on a candidate play (Collab steal and timing, Savage/Dispatch timing, memory) and how much the
// current game is worth for faction reasons. Public information only, like the rest of the AI.
import { seriesTarget } from "@sabung/engine";
import type { Action, Card, GameState, Side, UnitCard } from "../types";
import { apply } from "../game/apply";
import { scoreOf } from "../game/score";
import { other } from "../game/state";

export type Play = { a: Action; swing: number; cards: number };

export const lead = (s: GameState, side: Side) => { const sc = scoreOf(s); return sc[side].total - sc[other(side)].total; };
// Cards this side has played since the game started.
export function playedThisRound(s: GameState, side: Side): number {
  let n = 0;
  for (let i = s.log.length - 1; i >= 0 && s.log[i].kind !== "gameWon"; i--) if (s.log[i].kind === "play" && s.log[i].side === side) n++;
  return n;
}
const units = (s: GameState, side: Side): UnitCard[] => Object.values(s.sides[side].board).flat();
const isDispatch = (c: Card) => c.kind === "special" && c.special === "dispatch";
// Base strength of the rival's units the move took off the board.
function knockedOut(s: GameState, side: Side, next: GameState): number {
  const left = new Set(units(next, other(side)).map((c) => c.id));
  return units(s, other(side)).filter((c) => !left.has(c.id)).reduce((t, c) => t + c.strength, 0);
}

export function skillBonus(s: GameState, side: Side, p: Play): number {
  const a = p.a;
  if (a.type !== "play") return 0;
  const card = s.sides[side].hand.find((c) => c.id === a.cardId);
  if (!card) return 0;
  const rival = s.sides[other(side)];
  if (card.kind === "special" && card.special === "standIn") {
    const t = units(s, side).find((c) => c.id === a.targetId);
    return t && !t.hero && t.abilities.includes("collab") ? 12 : 0; // the rival's spy back to hand, to replay as ours
  }
  const next = apply(s, a);
  if (card.kind === "unit" && card.abilities.includes("collab")) {
    if (rival.passed && lead(next, side) < 0) return -6; // its points would hand the rival this game
    return playedThisRound(s, side) < 2 ? 4 : 0; // draws are worth most early in a game
  }
  if (isDispatch(card) || (card.kind === "unit" && card.abilities.includes("savage"))) {
    const ko = knockedOut(s, side, next);
    if (ko < 8 && !(rival.passed && lead(next, side) > 0)) return -8; // save it for a fat row
    return ko >= 12 ? 3 : 0;
  }
  if (card.kind === "unit" && a.row) {
    const sc = scoreOf(s)[side];
    const strongest = Math.max(sc.vocal, sc.dance, sc.rap);
    const dispatchGone = [...rival.discard, ...rival.field].some(isDispatch);
    if (sc[a.row] === strongest && strongest >= 15 && !dispatchGone && rival.hand.length) return -2; // don't feed a Dispatch
  }
  return 0;
}

// Extra worth of winning the current game (≥ 0): HYBE draws on its first win (wanted by HYBE, denied by its rival); vs The
// Idols, losing now means a decider where they revive 2 units.
export function factionNeed(s: GameState, side: Side): number {
  const target = seriesTarget(s.bestOf);
  const wins = (x: Side) => s.games.filter((g) => g === x).length;
  let need = 0;
  if (s.sides[side].faction === "hybe" && wins(side) === 0) need++;
  if (s.sides[other(side)].faction === "hybe" && wins(other(side)) === 0) need++; // a HYBE win draws it a card: deny it
  if (s.sides[other(side)].faction === "idols" && wins(side) === target - 1 && wins(other(side)) === target - 2) need++;
  return need;
}
