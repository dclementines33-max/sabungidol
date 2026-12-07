// The AI: one-ply look-ahead (apply each legal action, read the score) plus simple Gwent sense about passing.
// Pure and seeded by the state: the same state always gives the same action.
import { matchRng, seriesTarget } from "@sabung/engine";
import type { Action, AiLevel, Card, GameState, Side } from "../types";
import { INCIDENT_ROW } from "../effects/specials";
import { apply } from "../game/apply";
import { legalActions } from "../game/legal";
import { scoreOf } from "../game/score";
import { other } from "../game/state";

const MISTAKES: Record<AiLevel, number> = { jelata: 0.2, standard: 0.08, fineShyt: 0.08, biniable: 0.02, majestic: 0.02, dewi: 0 };
const CARD_WORTH: Record<AiLevel, number> = { jelata: 0, standard: 3, fineShyt: 3, biniable: 6, majestic: 6, dewi: 6 };
const smart = (level: AiLevel) => level === "biniable" || level === "majestic" || level === "dewi";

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
  const me = s.sides[side];
  if (s.phase === "chooseStarter") return { type: "chooseStarter", side, starter: other(side) }; // going second sees more
  if (s.phase === "mulligan") {
    // Weakest first: incidents (they often hurt you too), other specials ≈ a 5, units by strength; Collab cards are kept.
    const worth = (c: Card) => (c.kind === "unit" ? (c.abilities.includes("collab") ? 99 : c.strength) : c.special in INCIDENT_ROW ? 0 : 5);
    const weak = smart(level) ? [...me.hand].sort((a, b) => worth(a) - worth(b)).slice(0, 2) : [];
    return { type: "mulligan", side, cardIds: me.hand.filter((c) => weak.includes(c)).map((c) => c.id) }; // hand order = legalActions order
  }
  const acts = legalActions(s, side);
  const pass: Action = { type: "pass", side };
  if (acts.length === 1) return acts[0];
  if (rng.next() < MISTAKES[level]) return acts[Math.floor(rng.next() * acts.length)];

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

  if (rival.passed) {
    if (ahead(now)) return pass;
    if (cheapestWin) return cheapestWin.a;
    if (smart(level) && !mustWin && -now > bestSwing) return pass; // needs 2+ cards: save them for the next game
  } else if (ahead(now) && rival.hand.length === 0) return pass;
  else if (smart(level)) {
    // Full information (like W3's AI): the rival's best single answer.
    const asRival = { ...s, turn: other(side) };
    const rivalSwings = swingsOf(asRival, other(side), legalActions(asRival, other(side))).map((p) => p.swing);
    const rivalBest = Math.max(0, ...rivalSwings);
    const rivalAll = rivalSwings.filter((x) => x > 0).reduce((x, y) => x + y, 0);
    if (ahead(now) && now > (mustWin ? rivalAll : rivalBest)) return pass; // they need 2+ cards (or cannot) to take this game
    if (!ahead(now) && !mustWin && -now > bestSwing - 4 && playedThisRound(s, side) > 0) return pass; // concede, keep cards
    if (!ahead(now) && cheapestWin) return cheapestWin.a;
  } else if ((level === "standard" || level === "fineShyt")) {
    const gamesLeft = target - wins(side) + target - wins(other(side)) - 1;
    const played = playedThisRound(s, side);
    if (ahead(now) && !mustWin && played >= Math.max(1, Math.round((me.hand.length + played) / gamesLeft))) return pass;
  }
  const useful = plays.filter((p) => p.swing > 0 || p.cards > 0);
  if (level !== "jelata" && !useful.length) return pass;

  // Easy dumps its biggest swing; the others play just enough (capped swing), weakest first, and value card advantage.
  const need = Math.max(1, -now + 1);
  const value = (p: (typeof plays)[number]) =>
    level === "jelata" ? p.swing + rng.normal(2) : Math.min(p.swing, need + 5) + CARD_WORTH[level] * p.cards - 0.05 * p.swing - (p.a.type === "leader" ? 4 : 0);
  return (useful.length ? useful : plays).reduce((best, p) => (value(p) > value(best) ? p : best)).a;
}
