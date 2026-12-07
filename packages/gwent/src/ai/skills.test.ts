// Part C skills, checked at Dewi Pertiwi (no mistakes) on hand-built spots.
import { expect, test } from "vitest";
import type { GameState } from "../types";
import { special, unit } from "../testCards";
import { aiAction } from "./ai";
import { factionNeed, skillBonus } from "./skills";
import { board, spot } from "./testSeries";

const stealSpot = (hero = false) =>
  spot({ board: board({ vocal: [unit("spy", 4, ["vocal"], { abilities: ["collab"], hero }), unit("own", 2)] }), hand: [special("standIn", "si"), unit("u5", 5), unit("u6", 6)] },
    { board: board({ vocal: [unit("b", 3)] }) });

test("steals the rival's Collab with a Stand-in", () => {
  expect(aiAction(stealSpot(), "A", "dewi")).toMatchObject({ type: "play", cardId: "si", targetId: "spy" });
});

test("no steal without a non-hero rival Collab", () => {
  const a = aiAction(stealSpot(true), "A", "dewi");
  expect(a.type === "play" && a.cardId === "si").toBe(false);
});

test("lower tiers sometimes forget the steal; dewi never does", () => {
  const steals = (level: "jelata" | "dewi") =>
    Array.from({ length: 40 }, (_, i): GameState => ({ ...stealSpot(), seed: `f${i}` })).filter((s) => {
      const a = aiAction(s, "A", level);
      return a.type === "play" && a.cardId === "si";
    }).length;
  expect(steals("dewi")).toBe(40);
  expect(steals("jelata")).toBeLessThan(40);
});

test("holds Savage on a thin row (even when it is the cheapest card that takes the lead)", () => {
  const s = spot({ hand: [unit("sv", 6, ["vocal"], { abilities: ["savage"] }), unit("u7", 7)] }, { board: board({ vocal: [unit("b", 5)] }) });
  expect(aiAction(s, "A", "dewi")).toMatchObject({ cardId: "u7" });
});

test("fires Savage on a fat row", () => {
  const s = spot({ hand: [unit("sv", 6, ["vocal"], { abilities: ["savage"] }), unit("u5", 5)] }, { board: board({ vocal: [unit("b1", 8), unit("b2", 7)] }) });
  expect(aiAction(s, "A", "dewi")).toMatchObject({ cardId: "sv" });
});

test("plays its own Collab early in a game", () => {
  const s = spot({ hand: [unit("c", 3, ["vocal"], { abilities: ["collab"] }), unit("u5", 5), unit("u6", 6)] }, {});
  expect(aiAction(s, "A", "dewi")).toMatchObject({ cardId: "c" });
});

test("memory: stacking a big row costs a little while the rival may still hold a Dispatch", () => {
  const big = { board: board({ vocal: [unit("x", 9), unit("y", 8)] }), hand: [unit("u5", 5)] };
  const play = { a: { type: "play" as const, side: "A" as const, cardId: "u5", row: "vocal" as const }, swing: 5, cards: -1 };
  expect(skillBonus(spot(big, {}), "A", play)).toBe(-2);
  expect(skillBonus(spot(big, { discard: [special("dispatch", "d")] }), "A", play)).toBe(0);
});

test("factionNeed: HYBE wants its first game win; facing The Idols, the game before their decider counts more", () => {
  const s = spot({}, {});
  expect(factionNeed(s, "A")).toBe(2); // spot sides are HYBE: its own first win + denying the rival's
  expect(factionNeed({ ...s, games: ["A", "B"] }, "A")).toBe(0);
  const idols = { ...s, games: ["A", "B", "A"] as ("A" | "B")[], sides: { ...s.sides, A: { ...s.sides.A, faction: "sm" as const }, B: { ...s.sides.B, faction: "idols" as const } } };
  expect(factionNeed(idols, "A")).toBe(1);
});

test("factionNeed reads the rival too: beating HYBE before its first win denies its draw", () => {
  const s = spot({}, {});
  const vsHybe = { ...s, sides: { ...s.sides, A: { ...s.sides.A, faction: "sm" as const } } };
  expect(factionNeed(vsHybe, "A")).toBe(1);
  expect(factionNeed({ ...vsHybe, games: ["B"] as ("A" | "B")[] }, "A")).toBe(0);
});
