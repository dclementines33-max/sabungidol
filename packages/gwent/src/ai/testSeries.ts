// Test helpers shared by the AI tests: seeded AI-deck series, random states, hand-built spots.
import type { AiLevel, BestOf, Card, GameState, IdolIn, Row, Side, SideState } from "../types";
import fixture from "../cards/fixtureIdols.json";
import { buildCardPool } from "../cards/pool";
import { buildAiDeck, FACTIONS } from "../deck/aiDeck";
import { apply } from "../game/apply";
import { legalActions } from "../game/legal";
import { createSeries } from "../game/series";
import { newGame, noMulligan } from "../game/testGame";
import { aiAction } from "./ai";

export const pool = buildCardPool(fixture as IdolIn[]);
export const actor = (s: GameState): Side => (s.phase === "mulligan" ? (s.sides.A.mulliganDone ? "B" : "A") : s.turn);
export function series(seed: string, fa: number, fb: number, bestOf: BestOf = 5, mirror = false, level: AiLevel = "biniable") {
  const side = (f: number, tag: string) => {
    const d = buildAiDeck(pool, FACTIONS[f], level, mirror ? seed : seed + tag);
    return { faction: FACTIONS[f], leader: d.leader, deck: d.cards.map((c) => ({ ...c, id: `${tag}:${c.id}` })) };
  };
  return createSeries({ seed, bestOf, allowDraw: bestOf === 4, A: side(fa, "A"), B: side(fb, "B") });
}
// Plays a whole series with one level per side.
export function playOut(s: GameState, levels: Record<Side, AiLevel>): GameState {
  while (s.phase !== "over") s = apply(s, aiAction(s, actor(s), levels[actor(s)]));
  return s;
}
// A series after `steps` seeded random legal moves.
export function randomState(n: number, fa: number, fb: number, steps: number, bestOf: BestOf = 3): GameState {
  let s = series(String(n), fa, fb, bestOf);
  let x = n;
  for (let i = 0; i < steps && s.phase !== "over"; i++) {
    const acts = legalActions(s, actor(s));
    s = apply(s, acts[((x = (Math.imul(x, 1103515245) + 12345) | 0) >>> 0) % acts.length]);
  }
  return s;
}
export const board = (rows: Partial<Record<Row, Card[]>>) => ({ vocal: [], dance: [], rap: [], ...rows }) as SideState["board"];
export function spot(a: Partial<SideState>, b: Partial<SideState>): GameState {
  const s = noMulligan(newGame({ bestOf: 5, A: { faction: "hybe" }, B: { faction: "hybe" } }));
  return { ...s, turn: "A", sides: { A: { ...s.sides.A, ...a }, B: { ...s.sides.B, ...b } } };
}
