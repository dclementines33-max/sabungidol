// @vitest-environment jsdom
// The Gelanggang board (Phase 3 Task 3): rows and scores, the selected card's preview and choices, Pass and Leader.
import { createSeries, type GameState, type LeaderAbility, type Row, type SpecialKind, type UnitCard } from "@sabung/gwent";
import { IdolSourceProvider } from "@sabung/ui";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import GwentStage from "./GwentStage";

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
    <GwentStage start={start} you="A" level="jelata" names={{ you: "Nadia", ai: "Karina" }} onLeave={() => {}} thinkMs={[1e9, 1e9]} />
  </IdolSourceProvider>,
);
afterEach(cleanup);

describe("Gelanggang board", () => {
  it("shows both sides' rows with their scores; heroes are marked", () => {
    show(game({ board: board({ vocal: [unit("v1", 4), unit("h", 11, ["vocal"], { hero: true })] }) }, { board: board({ rap: [unit("r1", 6, ["rap"])] }) }));
    expect(screen.getByRole("region", { name: "You: Vocal row, 15" })).toBeTruthy();
    expect(screen.getByRole("region", { name: "Karina: Rap row, 6" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "h, strength 11, hero" })).toBeTruthy();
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
    expect(within(ways).getAllByRole("button").map((b) => b.getAttribute("aria-label"))).toEqual(["Vocal row", "Dance row"]);
    expect(within(ways).getAllByRole("listitem")[0]!.textContent).toMatch(/^\+5Best/);
    expect(screen.getByRole("button", { name: "Play best · +5" })).toBeTruthy();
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

describe("Card info, piles and leaders (part A Task 2)", () => {
  it("the rival discard opens a viewer; the rival deck has no button", () => {
    show(game({}, { discard: [unit("gone", 7)] }));
    const corners = screen.getByRole("complementary", { name: "Corners and series" });
    expect(within(corners).queryAllByRole("button", { name: /^\d+ deck$/ })).toHaveLength(1); // yours only
    fireEvent.click(within(corners).getByRole("button", { name: "1 discard" }));
    expect(screen.getByRole("dialog", { name: "Karina discard" })).toBeTruthy();
  });

  it("a card on the board and an unplayable hand card open their info; both leaders show their state", () => {
    show(game({ board: board({ vocal: [unit("Minji", 5)] }), hand: [special("fanchant", "f1")], horns: { vocal: true, dance: true, rap: true } }));
    fireEvent.click(screen.getByRole("button", { name: /^Minji, strength/ }));
    expect(screen.getByRole("dialog", { name: "Info: Minji" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    fireEvent.click(screen.getByRole("button", { name: /can't be played yet/ }));
    expect(screen.getByRole("dialog", { name: "Info: Fanchant" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(screen.getByRole("button", { name: /^Leader · Hanni Double your Rap row Ready/ })).toBeTruthy();
    expect(screen.getByRole("button", { name: /^Leader · Hanni Look at 3 .* Ready/ })).toBeTruthy();
  });
});

describe("The series as one fixed line (part A Task 4)", () => {
  it("a Bo5 after 2 games shows 5 ticks: two results, the live one, two empty", () => {
    const s = { ...game(), bestOf: 5 as const, games: ["B", "A"] as ("A" | "B")[], roundScores: [{ A: 28, B: 31 }, { A: 40, B: 22 }] };
    show(s as GameState);
    const ticks = within(screen.getByRole("list", { name: "Games" })).getAllByRole("listitem");
    expect(ticks.map((t) => t.textContent)).toEqual(["G1 31–28", "G2 40–22", "G3 live", "G4", "G5"]);
    expect(ticks[0]!.className).toMatch(/\bl\b/);
    expect(ticks[1]!.className).toMatch(/\bw\b/);
  });
});

describe("A crowded row (part A Task 5)", () => {
  it("9 idols in one row: the row says 9 IDOLS and every card is still a button", () => {
    show(game({ board: board({ vocal: Array.from({ length: 9 }, (_, i) => unit(`v${i}`, 4)) }) }));
    const row = screen.getByRole("region", { name: "You: Vocal row, 36" });
    expect(row.textContent).toMatch(/9 idols/i);
    expect(within(row).getAllByRole("button", { name: /^v\d, strength/ })).toHaveLength(9);
    expect((within(row).getByRole("list") as HTMLElement).style.getPropertyValue("--n")).toBe("9");
  });
});

describe("Leader picks (part A Task 7)", () => {
  it("Discard 2 · take 1 opens its own screen instead of a side list", () => {
    show(game({ leader: leader("discard2draw1"), hand: [unit("h1", 2), unit("h2", 3)] }));
    fireEvent.click(within(screen.getByRole("complementary", { name: "Corners and series" })).getByRole("button", { name: "Use leader" }));
    expect(screen.getByRole("dialog", { name: "Leader: Hanni" })).toBeTruthy();
    expect(screen.queryByRole("list", { name: "Ways to play it" })).toBeNull();
  });
});

describe("Peek (part A Task 8)", () => {
  it("your Look-at-3 leader shows the 3 rival cards, then marks them in the rival corner", () => {
    show(game({ leader: leader("peek3") }));
    fireEvent.click(within(screen.getByRole("complementary", { name: "Corners and series" })).getByRole("button", { name: "Use leader" }));
    fireEvent.click(screen.getByRole("button", { name: "Use the leader" }));
    const reveal = screen.getByRole("dialog", { name: /^3 of Karina's \d+ cards$/ });
    expect(within(reveal).getAllByRole("button", { name: /strength/ })).toHaveLength(3);
    fireEvent.click(within(reveal).getByRole("button", { name: "Got it" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    fireEvent.click(within(screen.getByRole("complementary", { name: "Corners and series" })).getByRole("button", { name: /3 seen/ }));
    expect(screen.getByRole("dialog", { name: /^3 of Karina's/ })).toBeTruthy();
  });

  it("Got it has the focus and Esc closes the reveal (final review #4)", () => {
    show(game({ leader: leader("peek3") }));
    fireEvent.click(within(screen.getByRole("complementary", { name: "Corners and series" })).getByRole("button", { name: "Use leader" }));
    fireEvent.click(screen.getByRole("button", { name: "Use the leader" }));
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Got it" }));
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("Esc closes only the top layer: info over the viewer (final review #1)", () => {
    show(game({}));
    fireEvent.click(screen.getByRole("button", { name: /\d+ deck$/ }));
    fireEvent.click(within(screen.getByRole("list", { name: /^Your deck:/ })).getAllByRole("button")[0]!);
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog", { name: /^Info: / })).toBeNull();
    expect(screen.getByRole("dialog", { name: "Your deck" })).toBeTruthy();
  });
});
