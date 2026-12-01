import { expect, test } from "vitest";
import type { Faction, GameState, Side } from "../types";
import { unit } from "../testCards";
import { apply } from "../game/apply";
import { newGame, noMulligan, pass, run } from "../game/testGame";

const other = (s: Side): Side => (s === "A" ? "B" : "A");
const game = (a: Faction, b: Faction, o: { seed?: string; bestOf?: 3 | 5 } = {}) => noMulligan(newGame({ ...o, A: { faction: a }, B: { faction: b } }));
// `winner` plays one card per listed id (from its hand) and the round ends with it ahead.
function winRound(s: GameState, winner: Side, plays = 1): GameState {
  if (s.turn !== winner) s = run(s, pass(s.turn));
  for (let i = 0; i < plays; i++) {
    const c = s.sides[winner].hand.find((x) => x.kind === "unit")!;
    s = run(s, { type: "play", side: winner, cardId: c.id, row: c.kind === "unit" ? c.rows[0] : undefined });
    if (i === 0 && !s.sides[other(winner)].passed) s = run(s, pass(other(winner)));
  }
  return run(s, pass(winner));
}

test("HYBE draws 1 card after each game it wins", () => {
  const s = game("hybe", "yg");
  const after = winRound(s, "A");
  expect(after.sides.A.hand).toHaveLength(s.sides.A.hand.length + 1); // played 1, HYBE drew 1, new game drew 1
  expect(after.log.some((e) => e.kind === "hybeDraw" && e.side === "A")).toBe(true);
  const lost = winRound(s, "B");
  expect(lost.sides.A.hand).toHaveLength(s.sides.A.hand.length + 1); // only the new-game draw
  expect(lost.log.some((e) => e.kind === "hybeDraw")).toBe(false);
});

test("SM wins tied games; SM vs SM flips", () => {
  const tie = (a: Faction, b: Faction) => { const s = game(a, b); return run(s, pass(s.turn), pass(other(s.turn))); };
  expect(tie("yg", "sm").games).toEqual(["B"]);
  expect(tie("sm", "sm").log.some((e) => e.kind === "tieFlip")).toBe(true);
});

test("JYP chooses who starts the series; JYP vs JYP is a coin", () => {
  const s = newGame({ A: { faction: "hybe" }, B: { faction: "jyp" } });
  expect([s.phase, s.turn]).toEqual(["chooseStarter", "B"]);
  expect(() => apply(s, { type: "chooseStarter", side: "A", starter: "A" })).toThrow();
  const chosen = apply(s, { type: "chooseStarter", side: "B", starter: "A" });
  expect([chosen.phase, chosen.turn]).toEqual(["mulligan", "A"]);
  expect(newGame({ A: { faction: "jyp" }, B: { faction: "jyp" } }).phase).toBe("mulligan");
});

test("YG keeps one random unit on its board after each game (seeded)", () => {
  const end = (seed: string) => winRound(game("yg", "hybe", { seed }), "A", 3);
  const s = end("k1");
  const onBoard = [...s.sides.A.board.vocal, ...s.sides.A.board.dance, ...s.sides.A.board.rap];
  expect(onBoard).toHaveLength(1);
  expect(s.sides.A.discard).toHaveLength(2);
  expect(end("k1").sides.A.board).toEqual(s.sides.A.board);
  expect(s.log.some((e) => e.kind === "ygKeep" && e.cardId === onBoard[0].id)).toBe(true);
});

test("YG keeps a unit at most 2 times per series (user, 2026-12-01)", () => {
  const s = game("yg", "hybe");
  const kept2 = { ...s, log: [...s.log, { kind: "ygKeep", side: "A" as Side }, { kind: "ygKeep", side: "A" as Side }] };
  const end = winRound(kept2, "A", 3);
  expect([...end.sides.A.board.vocal, ...end.sides.A.board.dance, ...end.sides.A.board.rap]).toHaveLength(0);
  expect(end.sides.A.discard).toHaveLength(3);
});

test("The Idols: deciding game puts 2 random units from the discard on the board, once per series", () => {
  let s = game("idols", "hybe", { bestOf: 5 });
  s = winRound(s, "A", 2); // 1–0
  s = winRound(s, "B"); // 1–1: not deciding yet (target 3)
  expect(s.idolsFired.A).toBe(false);
  s = winRound(s, "B"); // 1–2 → game 4 can end the series
  expect(s.idolsFired.A).toBe(true);
  const back = [...s.sides.A.board.vocal, ...s.sides.A.board.dance, ...s.sides.A.board.rap];
  expect(back).toHaveLength(2);
  expect(s.log.some((e) => e.kind === "idolsReturn")).toBe(true);
  s = winRound(s, "A"); // 2–2, deciding again: does not fire twice
  expect(s.games).toEqual(["A", "B", "B", "A"]);
  expect([...s.sides.A.board.vocal, ...s.sides.A.board.dance, ...s.sides.A.board.rap]).toHaveLength(0);
  expect(s.log.filter((e) => e.kind === "idolsReturn")).toHaveLength(1);
});

test("The Idols ability never brings back heroes", () => {
  let s = game("idols", "hybe");
  s = { ...s, sides: { ...s.sides, A: { ...s.sides.A, discard: [unit("h", 10, ["vocal"], { hero: true }), unit("u", 3)] } } };
  s = winRound(s, "B"); // 0–1 → deciding
  expect([...s.sides.A.board.vocal].map((c) => c.id)).toEqual(["u"]);
});
