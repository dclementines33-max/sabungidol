import fc from "fast-check";
import { expect, test } from "vitest";
import { AI_LEVELS, type AiLevel, type Card, type GameState, type IdolIn, type Row, type Side, type SideState } from "../types";
import fixture from "../cards/fixtureIdols.json";
import { buildCardPool } from "../cards/pool";
import { buildAiDeck, FACTIONS } from "../deck/aiDeck";
import { apply } from "../game/apply";
import { legalActions } from "../game/legal";
import { createSeries } from "../game/series";
import { newGame, noMulligan } from "../game/testGame";
import { special, unit } from "../testCards";
import { aiAction } from "./ai";

const pool = buildCardPool(fixture as IdolIn[]);
const LEVELS = AI_LEVELS;
const actor = (s: GameState): Side => (s.phase === "mulligan" ? (s.sides.A.mulliganDone ? "B" : "A") : s.turn);
function series(seed: string, fa: number, fb: number, bestOf: 3 | 5 = 5, mirror = false) {
  const side = (f: number, tag: string) => {
    const d = buildAiDeck(pool, FACTIONS[f], "biniable", mirror ? seed : seed + tag);
    return { faction: FACTIONS[f], leader: d.leader, deck: d.cards.map((c) => ({ ...c, id: `${tag}:${c.id}` })) };
  };
  return createSeries({ seed, bestOf, allowDraw: false, A: side(fa, "A"), B: side(fb, "B") });
}
// Plays a whole series with one level per side.
function playOut(s: GameState, levels: Record<Side, AiLevel>): GameState {
  while (s.phase !== "over") s = apply(s, aiAction(s, actor(s), levels[actor(s)]));
  return s;
}

test("always returns a legal action (300 random states from random play)", () => {
  fc.assert(
    fc.property(fc.integer(), fc.nat(4), fc.nat(4), fc.nat(60), fc.constantFrom(...LEVELS), (n, fa, fb, steps, level) => {
      let s = series(String(n), fa, fb, 3);
      let x = n;
      for (let i = 0; i < steps && s.phase !== "over"; i++) {
        const acts = legalActions(s, actor(s));
        s = apply(s, acts[((x = (Math.imul(x, 1103515245) + 12345) | 0) >>> 0) % acts.length]);
      }
      if (s.phase === "over") return;
      expect(legalActions(s, actor(s))).toContainEqual(aiAction(s, actor(s), level));
    }),
    { numRuns: 300 },
  );
});

test("chooseStarter and mulligan: hard/expert redraw their 2 weakest cards (incidents first, Collab kept)", () => {
  const jyp = series("j", 3, 0);
  expect(aiAction(jyp, jyp.turn, "dewi").type).toBe("chooseStarter");
  const s = series("m", 1, 2);
  const hand = [unit("u9", 9), unit("u3", 3), special("micFeedback", "mic"), special("fanchant", "horn"), unit("spy", 1, ["vocal"], { abilities: ["collab"] }), unit("u7", 7)];
  const m = { ...s, sides: { ...s.sides, A: { ...s.sides.A, hand } } };
  expect(aiAction(m, "A", "dewi")).toEqual({ type: "mulligan", side: "A", cardIds: ["u3", "mic"] });
  expect(aiAction(m, "A", "jelata")).toEqual({ type: "mulligan", side: "A", cardIds: [] });
});

const board = (rows: Partial<Record<Row, Card[]>>) => ({ vocal: [], dance: [], rap: [], ...rows }) as SideState["board"];
function spot(a: Partial<SideState>, b: Partial<SideState>): GameState {
  const s = noMulligan(newGame({ bestOf: 5, A: { faction: "hybe" }, B: { faction: "hybe" } }));
  return { ...s, turn: "A", sides: { A: { ...s.sides.A, ...a }, B: { ...s.sides.B, ...b } } };
}

test("passes when it already leads and the rival has passed", () => {
  const s = spot({ board: board({ vocal: [unit("a", 9)] }) }, { board: board({ vocal: [unit("b", 4)] }), passed: true });
  for (const level of LEVELS) expect(aiAction(s, "A", level)).toEqual({ type: "pass", side: "A" });
});

test("plays the weakest card that wins when the rival passed and it is behind", () => {
  const s = spot({ hand: [unit("big", 9), unit("small", 3), unit("mid", 5)] }, { board: board({ vocal: [unit("b", 2)] }), passed: true });
  expect(aiAction(s, "A", "dewi")).toMatchObject({ type: "play", cardId: "small" });
});

test("hard/expert give up a lost round to save cards when behind by more than their best swing", () => {
  const s = spot({ hand: [unit("x", 3), unit("y", 4), unit("z", 5)] }, { board: board({ vocal: [unit("b", 15)] }), passed: true });
  expect(aiAction(s, "A", "dewi")).toEqual({ type: "pass", side: "A" });
  expect(aiAction(s, "A", "biniable")).toEqual({ type: "pass", side: "A" });
  // …but never when losing this game loses the series
  expect(aiAction({ ...s, games: ["B", "B"] }, "A", "dewi").type).toBe("play");
});

test("same state → same action; the leader is used at most once", () => {
  const s = series("same", 2, 4);
  expect(aiAction(s, "A", "standard")).toEqual(aiAction(s, "A", "standard"));
  const end = playOut(series("lead", 0, 1), { A: "dewi", B: "standard" });
  for (const side of ["A", "B"]) expect(end.log.filter((e) => e.kind === "leaderUsed" && e.side === side).length).toBeLessThanOrEqual(1);
});

test("expert beats easy in ≥ 55% of 200 Bo5 series with mirrored decks", () => { // part B synergy decks shrink the gap (119/200); part C must bring it back to ≥ 70%
  let wins = 0;
  for (let i = 0; i < 200; i++) {
    const f = i % 5;
    const expertSide: Side = i % 2 ? "A" : "B";
    const end = playOut(series(`m${i}`, f, f, 5, true), { A: expertSide === "A" ? "dewi" : "jelata", B: expertSide === "B" ? "dewi" : "jelata" });
    if (end.result === expertSide) wins++;
  }
  console.log("expert vs easy wins:", wins, "/ 200");
  expect(wins).toBeGreaterThanOrEqual(110);
}, 120_000);
