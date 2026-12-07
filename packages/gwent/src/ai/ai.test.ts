import fc from "fast-check";
import { expect, test } from "vitest";
import { AI_LEVELS, type Side } from "../types";
import { legalActions } from "../game/legal";
import { special, unit } from "../testCards";
import { aiAction } from "./ai";
import { PROFILES } from "./profile";
import { actor, board, playOut, randomState, series, spot } from "./testSeries";

const LEVELS = AI_LEVELS;

test("always returns a legal action (300 random states from random play)", () => {
  fc.assert(
    fc.property(fc.integer(), fc.nat(4), fc.nat(4), fc.nat(60), fc.constantFrom(3, 4, 5), fc.constantFrom(...LEVELS), (n, fa, fb, steps, bestOf, level) => {
      const s = randomState(n, fa, fb, steps, bestOf as 3 | 4 | 5);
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
  expect([[], ["u3", "mic"]]).toContainEqual((aiAction(m, "A", "jelata") as { cardIds: string[] }).cardIds); // keeps all on a mistake
});

test("passes when it already leads and the rival has passed", () => {
  const s = spot({ board: board({ vocal: [unit("a", 9)] }) }, { board: board({ vocal: [unit("b", 4)] }), passed: true });
  for (const level of ["majestic", "dewi"] as const) expect(aiAction(s, "A", level)).toEqual({ type: "pass", side: "A" });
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

test("profiles: dewi makes no mistakes; every chance falls (or holds) as the tier rises", () => {
  const kinds = ["blunder", "slip", "timing", "forget", "mulligan"] as const;
  expect(kinds.map((k) => PROFILES.dewi[k])).toEqual([0, 0, 0, 0, 0]);
  for (const k of kinds) for (let i = 1; i < LEVELS.length; i++) expect(PROFILES[LEVELS[i]][k]).toBeLessThanOrEqual(PROFILES[LEVELS[i - 1]][k]);
});

test("jelata plays a different move than dewi in 10–80% of 300 random states (errs, yet is no random player)", () => {
  let differ = 0, n = 0;
  for (let i = 0; n < 300; i++) {
    const s = randomState(i * 7919, i % 5, (i * 3) % 5, i % 40, 5);
    if (s.phase !== "turn") continue;
    n++;
    if (JSON.stringify(aiAction(s, s.turn, "jelata")) !== JSON.stringify(aiAction(s, s.turn, "dewi"))) differ++;
  }
  expect(differ).toBeGreaterThanOrEqual(30);
  expect(differ).toBeLessThanOrEqual(240);
});

test("every tier keeps every skill: no tier always forgets its skills or always skips the mulligan", () => {
  for (const l of LEVELS) expect({ l, forget: PROFILES[l].forget < 1, mulligan: PROFILES[l].mulligan < 1 }).toEqual({ l, forget: true, mulligan: true });
});
