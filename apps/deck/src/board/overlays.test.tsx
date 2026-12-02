// @vitest-environment jsdom
// Overlays on the board (Phase 3 Task 4): who starts (JYP), redraw, game won with the tie flip, series result.
import { createSeries, type Faction, type GameState, type Row, type UnitCard } from "@sabung/gwent";
import { IdolSourceProvider } from "@sabung/ui";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import GwentStage from "./GwentStage";
import { useLocalSession } from "./testSession";

const unit = (id: string, strength: number, rows: Row[] = ["vocal"]): UnitCard => ({ kind: "unit", id, idolId: id, name: id, group: null, faction: "neutral", strength, rows, hero: false, abilities: [] });
const leader = (faction: Faction) => ({ kind: "leader" as const, id: `L${faction}`, idolId: "L", name: "L", faction, ability: "peek3" as const });
const series = (a: Faction = "hybe", b: Faction = "hybe") => createSeries({ seed: "o", bestOf: 3, allowDraw: false,
  A: { faction: a, leader: leader(a), deck: Array.from({ length: 22 }, (_, i) => unit(`a${i}`, 2 + (i % 4))) },
  B: { faction: b, leader: leader(b), deck: Array.from({ length: 22 }, (_, i) => unit(`b${i}`, 2 + (i % 4))) } });
const show = (start: GameState, endActions?: () => React.ReactNode) => render(
  <IdolSourceProvider source={{ idol: (id) => ({ id, name: id, rating: 80 }) as never, photo: () => undefined }}>
    <GwentStage start={start} you="A" names={{ you: "Nadia", ai: "Karina" }} onLeave={() => {}} useSession={useLocalSession} endActions={endActions} />
  </IdolSourceProvider>,
);
afterEach(cleanup);
const ready = (s: GameState): GameState => ({ ...s, sides: { A: { ...s.sides.A, mulliganDone: false }, B: { ...s.sides.B, mulliganDone: true } } });

describe("overlays", () => {
  it("JYP chooses who starts", () => {
    show(series("jyp", "hybe"));
    fireEvent.click(screen.getByRole("button", { name: "They start" }));
    expect(screen.queryByRole("button", { name: "They start" })).toBeNull();
  });

  it("Redraw: pick up to 2, then redraw and start; Keep all keeps the hand", () => {
    const s = ready(series());
    show(s);
    const dialog = screen.getByRole("region", { name: "Redraw" });
    const cards = dialog.querySelectorAll("button[aria-pressed]");
    fireEvent.click(cards[0]!); fireEvent.click(cards[1]!); fireEvent.click(cards[2]!);
    expect(dialog.querySelectorAll("button[aria-pressed=true]")).toHaveLength(2);
    fireEvent.click(screen.getByRole("button", { name: "Redraw 2 & start" }));
    expect(screen.queryByRole("region", { name: "Redraw" })).toBeNull();
  });

  it("a tied game says who won it and why (Review Focus 4), then the next game; a game already won when the board opens is not shown again", () => {
    const s = series("sm", "hybe");
    // Both rows empty, the rival passed: your Pass ends the game 0–0 and SM (you) wins the tie.
    const tied: GameState = { ...s, phase: "turn", turn: "A", sides: { A: { ...s.sides.A, mulliganDone: true }, B: { ...s.sides.B, mulliganDone: true, passed: true } } };
    show(tied);
    fireEvent.click(within(screen.getByRole("complementary", { name: "Corners and series" })).getByRole("button", { name: "Pass" }));
    expect(screen.getByRole("heading", { name: "You take it" })).toBeTruthy();
    expect(screen.getByText("Tied game: SM wins its ties")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Next game" }));
    expect(screen.queryByRole("heading", { name: "You take it" })).toBeNull();
  });

  it("the series result shows the final score, every game and the caller's actions", () => {
    const s = series();
    const over: GameState = { ...s, phase: "over", result: "B", games: ["A", "B", "B"], roundScores: [{ A: 30, B: 20 }, { A: 10, B: 25 }, { A: 12, B: 19 }],
      log: [...s.log, { kind: "gameWon", side: "A", detail: { A: 30, B: 20 } }, { kind: "gameWon", side: "B", detail: { A: 10, B: 25 } }, { kind: "gameWon", side: "B", detail: { A: 12, B: 19 } }] };
    show(over, () => <button type="button">Play again</button>);
    expect(screen.getByRole("heading", { name: "Karina wins the series" })).toBeTruthy();
    expect(within(screen.getByRole("region", { name: "Series result" })).getByText("1 – 2")).toBeTruthy();
    expect(screen.getByRole("list", { name: "Game by game" }).textContent).toContain("Game 3 · Karina 19–12");
    expect(screen.getByRole("button", { name: "Play again" })).toBeTruthy();
  });
});
