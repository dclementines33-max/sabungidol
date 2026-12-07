// The AI: one-ply look-ahead (apply each legal action, read the score) plus simple Gwent sense about passing.
// Pure and seeded by the state: the same state always gives the same action.
import { matchRng, seriesTarget } from "@sabung/engine";
import type { Action, AiLevel, Card, GameState, Side } from "../types";
import { INCIDENT_ROW } from "../effects/specials";
import { apply } from "../game/apply";
import { legalActions } from "../game/legal";
import { scoreOf } from "../game/score";
import { other } from "../game/state";
import { estimateRival } from "./estimate";
import { PROFILES } from "./profile";


const lead = (s: GameState, side: Side) => { const sc = scoreOf(s); return sc[side].total - sc[other(side)].total; };
const cardEdge = (s: GameState, side: Side) => s.sides[side].hand.length - s.sides[other(side)].hand.length;
// Cards this side has played since the round started.
function playedThisRound(s: GameState, side: Side): number {
  let n = 0;
  for (let i = s.log.length - 1; i >= 0 && s.log[i].kind !== "gameWon"; i--) if (s.log[i].kind === "play" && s.log[i].side === side) n++;
  return n;
}

export function aiAction(s: GameState, side: Side, level: AiLevel): Action {
  const rng = matchRng(s.seed, `ai|${side}|${s.log.length}`);
  const P = PROFILES[level];
  const me = s.sides[side];
  if (s.phase === "chooseStarter") return { type: "chooseStarter", side, starter: other(side) }; // going second sees more
  if (s.phase === "mulligan") {
    // Weakest first: incidents (they often hurt you too), other specials ≈ a 5, units by strength; Collab cards are kept.
    const worth = (c: Card) => (c.kind === "unit" ? (c.abilities.includes("collab") ? 99 : c.strength) : c.special in INCIDENT_ROW ? 0 : 5);
    const weak = rng.next() < P.mulligan ? [] : [...me.hand].sort((a, b) => worth(a) - worth(b)).slice(0, 2);
    return { type: "mulligan", side, cardIds: me.hand.filter((c) => weak.includes(c)).map((c) => c.id) }; // hand order = legalActions order
  }
  const acts = legalActions(s, side);
  const pass: Action = { type: "pass", side };
  if (acts.length === 1) return acts[0];
  if (rng.next() < P.blunder) return acts[Math.floor(rng.next() * acts.length)];
  const onTime = rng.next() >= P.timing; // a timing slip skips the pass/concede rules below

  const rival = s.sides[other(side)];
  const now = lead(s, side);
  const winsTies = me.faction === "sm" && rival.faction !== "sm";
  const ahead = (d: number) => d > 0 || (d === 0 && winsTies);
  const target = seriesTarget(s.bestOf);
  const wins = (x: Side) => s.games.filter((g) => g === x).length;
  const mustWin = wins(other(side)) === target - 1; // losing this game loses the series
  const swingsOf = (st: GameState, who: Side, list: Action[]) => list.filter((x) => x.type !== "pass").map((x) => {
    const next = apply(st, x);
    return { a: x, swing: lead(next, who) - lead(st, who), cards: cardEdge(next, who) - cardEdge(st, who) };
  });
  const plays = swingsOf(s, side, acts);
  const bestSwing = Math.max(...plays.map((p) => p.swing));
  const cheapestWin = plays.filter((p) => ahead(now + p.swing)).sort((x, y) => y.cards - x.cards || x.swing - y.swing)[0];

  if (!onTime) {
    // no pass rules this turn
  } else if (rival.passed) {
    if (ahead(now)) return pass;
    if (cheapestWin) return cheapestWin.a;
    if (!mustWin && -now > bestSwing) return pass; // needs 2+ cards: save them for the next game
  } else if (ahead(now) && rival.hand.length === 0) return pass;
  else {
    const threat = estimateRival(s, side); // public information only (part C)
    if (ahead(now) && now > (mustWin ? threat.all : threat.best)) return pass; // they need 2+ cards (or cannot) to take this game
    if (!ahead(now) && !mustWin && -now > bestSwing - 4 && playedThisRound(s, side) > 0) return pass; // concede, keep cards
    if (!ahead(now) && cheapestWin) return cheapestWin.a;
  }
  const useful = plays.filter((p) => p.swing > 0 || p.cards > 0);
  if (!useful.length) return pass;

  // Play just enough (capped swing), weakest first, and value card advantage; a slip takes the 2nd or 3rd best.
  const need = Math.max(1, -now + 1);
  const value = (p: (typeof plays)[number]) => Math.min(p.swing, need + 5) + P.cardWorth * p.cards - 0.05 * p.swing - (p.a.type === "leader" ? 4 : 0);
  const ranked = useful.map((p) => ({ p, v: value(p) })).sort((x, y) => y.v - x.v);
  const slip = ranked.length > 1 && rng.next() < P.slip ? 1 + Math.floor(rng.next() * Math.min(2, ranked.length - 1)) : 0;
  return ranked[slip].p.a;
}
