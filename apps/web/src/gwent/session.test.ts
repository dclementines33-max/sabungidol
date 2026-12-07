// @vitest-environment jsdom
// The game session the board drives (Phase 3 Task 2): you act, the AI answers after a think delay, every action is reported.
import { createSeries, type GameState, type Row, type UnitCard } from "@sabung/gwent";
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useGwentSession } from "./session";

const unit = (id: string, strength: number, rows: Row[] = ["vocal"]): UnitCard => ({ kind: "unit", id, idolId: id, name: id, group: null, faction: "neutral", strength, rows, hero: false, abilities: [] });
const leader = { kind: "leader" as const, id: "L", idolId: "L", name: "L", faction: "hybe" as const, ability: "peek3" as const };
const start = (seed = "s"): GameState => createSeries({ seed, bestOf: 3, allowDraw: false,
  A: { faction: "hybe", leader, deck: Array.from({ length: 24 }, (_, i) => unit(`a${i}`, 1 + (i % 7))) },
  B: { faction: "yg", leader: { ...leader, faction: "yg" }, deck: Array.from({ length: 24 }, (_, i) => unit(`b${i}`, 1 + (i % 7))) } });

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

// You always take the first legal action; the AI's turns run on the clock. Returns the final state and what was reported.
function playOut(begin: GameState) {
  const reported: GameState[] = [];
  const { result } = renderHook(() => useGwentSession({ start: begin, you: "A", level: "jelata", thinkMs: [5, 5], onAction: (s) => reported.push(s) }));
  for (let guard = 0; result.current.state.phase !== "over"; guard++) {
    if (guard > 2000) throw new Error("never ended");
    if (result.current.yourMove) act(() => result.current.act(result.current.legal[0]!));
    else act(() => { vi.advanceTimersByTime(10); });
  }
  return { end: result.current.state, reported };
}

describe("useGwentSession", () => {
  it("plays a whole Bo3 against the AI; every action is reported once; the AI never acts on your move", () => {
    const { end, reported } = playOut(start());
    expect(end.result).not.toBeNull();
    const actions = end.log.filter((e) => ["play", "pass", "leader", "mulligan", "chooseStarter"].includes(e.kind));
    expect(reported).toHaveLength(actions.length);
    expect(reported.at(-1)).toEqual(end);
  });

  it("same start + same actions = same end", () => {
    expect(playOut(start("x")).end).toEqual(playOut(start("x")).end);
  });

  it("with an empty hand only Pass (or the leader) is left, and the AI finishes the game alone (Review Focus 3)", () => {
    const s = start();
    const begin: GameState = { ...s, phase: "turn", turn: "A", sides: { A: { ...s.sides.A, hand: [], mulliganDone: true }, B: { ...s.sides.B, mulliganDone: true } } };
    const { result } = renderHook(() => useGwentSession({ start: begin, you: "A", level: "jelata", thinkMs: [5, 5] }));
    expect(result.current.legal.every((a) => a.type === "pass" || a.type === "leader")).toBe(true);
    act(() => result.current.act({ type: "pass", side: "A" }));
    for (let i = 0; i < 40 && result.current.state.games.length === 0; i++) act(() => { vi.advanceTimersByTime(10); });
    expect(result.current.state.games).toHaveLength(1);
  });

  it("a selected card offers exactly its legal ways to play it", () => {
    const s = start();
    const agile = unit("ar", 5, ["vocal", "dance"]);
    const begin: GameState = { ...s, phase: "turn", turn: "A", sides: { ...s.sides, A: { ...s.sides.A, hand: [agile], mulliganDone: true }, B: { ...s.sides.B, mulliganDone: true } } };
    const { result } = renderHook(() => useGwentSession({ start: begin, you: "A", level: "jelata" }));
    act(() => result.current.select("ar"));
    expect(result.current.options.map((a) => (a as { row: Row }).row)).toEqual(["vocal", "dance"]);
    act(() => result.current.select(null));
    expect(result.current.options).toEqual([]);
  });
});
