// @vitest-environment jsdom
// The Gelanggang board (Phase 3 Task 3): rows and scores, the selected card's preview and choices, Pass and Leader.
import { createSeries, type GameState, type LeaderAbility, type Row, type SpecialKind, type UnitCard } from "@sabung/gwent";
import { IdolSourceProvider } from "@sabung/ui";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import GwentStage from "./GwentStage";
import { useLocalSession } from "./testSession";

const unit = (id: string, strength: number, rows: Row[] = ["vocal"], o: Partial<UnitCard> = {}): UnitCard => ({ kind: "unit", id, idolId: id, name: id, group: null, faction: "neutral", strength, rows, hero: false, abilities: [], ...o });
const special = (kind: SpecialKind, id: string) => ({ kind: "special" as const, id, special: kind });
const leader = (ability: LeaderAbility = "doubleRap") => ({ kind: "leader" as const, id: "L", idolId: "L", name: "Hanni", faction: "hybe" as const, ability });
const board = (rows: Partial<Record<Row, UnitCard[]>>) => ({ vocal: [], dance: [], rap: [], ...rows });

function game(a: Partial<GameState["sides"]["A"]> = {}, b: Partial<GameState["sides"]["B"]> = {}, turn: "A" | "B" = "A"): GameState {
  const s = createSeries({ seed: "b", bestOf: 3, allowDraw: false,
    A: { faction: "hybe", leader: leader(), deck: Array.from({ length: 22 }, (_, i) => unit(`a${i}`, 3)) },
    B: { faction: "sm", leader: { ...leader("peek3"), faction: "sm" as const }, deck: Array.from({ length: 22 }, (_, i) => unit(`b${i}`, 3)) } });
  return { ...s, phase: "turn", turn, sides: { A: { ...s.sides.A, mulliganDone: true, ...a }, B: { ...s.sides.B, mulliganDone: true, ...b } } };
}
const show = (start: GameState) => render(
  <IdolSourceProvider source={{ idol: (id) => ({ id, name: id, rating: 80 }) as never, photo: () => undefined }}>
    <GwentStage start={start} you="A" names={{ you: "Nadia", ai: "Karina" }} onLeave={() => {}} useSession={useLocalSession} />
  </IdolSourceProvider>,
);
afterEach(cleanup);

describe("Gelanggang board", () => {
  it("shows both sides' rows with their scores; heroes are marked", () => {
    show(game({ board: board({ vocal: [unit("v1", 4), unit("h", 11, ["vocal"], { hero: true })] }) }, { board: board({ rap: [unit("r1", 6, ["rap"])] }) }));
    expect(screen.getByRole("region", { name: "You: Vocal row, 15" })).toBeTruthy();
    expect(screen.getByRole("region", { name: "Karina: Rap row, 6" })).toBeTruthy();
    expect(screen.getByRole("img", { name: "h, strength 11, hero" })).toBeTruthy();
  });

  it("a selected Dispatch previews who it knocks out", () => {
    show(game({ hand: [special("dispatch", "d1")] }, { board: board({ dance: [unit("Winter", 9, ["dance"])] }) }));
    fireEvent.click(screen.getByRole("button", { name: "Dispatch" }));
    expect(screen.getByText(/knocks out Winter/)).toBeTruthy();
    expect(screen.getByRole("button", { name: "Play" })).toBeTruthy();
  });

  it("an All-rounder asks for her row; nothing is spent until one is picked, Cancel keeps her (Review Focus 2)", () => {
    show(game({ hand: [unit("Ari", 5, ["vocal", "dance"])] }));
    fireEvent.click(screen.getByRole("button", { name: "Ari, strength 5" }));
    const ways = screen.getByRole("list", { name: "Ways to play it" });
    expect(within(ways).getAllByRole("button").map((b) => b.textContent)).toEqual(["Vocal row", "Dance row"]);
    expect(screen.queryByRole("button", { name: "Play" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.getByRole("group", { name: "Your hand, 1 cards" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Ari, strength 5" }));
    fireEvent.click(screen.getByRole("button", { name: "Dance row" }));
    expect(screen.getByRole("region", { name: "You: Dance row, 5" })).toBeTruthy();
  });

  it("Pass waits for your turn; the leader is offered until used", () => {
    const { unmount } = show(game({}, {}, "B"));
    expect((within(screen.getByRole("complementary", { name: "Corners and series" })).getByRole("button", { name: "Pass" }) as HTMLButtonElement).disabled).toBe(true);
    unmount();
    show(game());
    fireEvent.click(within(screen.getByRole("complementary", { name: "Corners and series" })).getByRole("button", { name: "Use leader" }));
    fireEvent.click(screen.getByRole("button", { name: "Use the leader" }));
    expect((within(screen.getByRole("complementary", { name: "Corners and series" })).getByRole("button", { name: "Use leader" }) as HTMLButtonElement).disabled).toBe(true);
  });
});
