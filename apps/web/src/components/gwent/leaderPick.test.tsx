// @vitest-environment jsdom
// Leader picks on their own screen (part A Task 7, mockup CareerA.html frame 2): Discard 2 · take 1 in two steps, other
// picking leaders in one; nothing is spent until Take.
import { createSeries, type GameState, type LeaderAbility, legalActions, type UnitCard } from "@sabung/gwent";
import { IdolSourceProvider } from "@sabung/ui";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LeaderPick } from "./LeaderPick";

afterEach(cleanup);
const unit = (id: string, strength: number): UnitCard => ({ kind: "unit", id, idolId: id, name: id, group: null, faction: "neutral", strength, rows: ["vocal"], hero: false, abilities: [] });
function game(ability: LeaderAbility): GameState {
  const leader = { kind: "leader" as const, id: "L", idolId: "L", name: "Karina", faction: "hybe" as const, ability };
  const s = createSeries({ seed: "l", bestOf: 3, allowDraw: false,
    A: { faction: "hybe", leader, deck: Array.from({ length: 22 }, (_, i) => unit(`a${i}`, 3)) },
    B: { faction: "hybe", leader, deck: Array.from({ length: 22 }, (_, i) => unit(`b${i}`, 3)) } });
  return { ...s, phase: "turn", turn: "A", sides: { ...s.sides,
    A: { ...s.sides.A, mulliganDone: true, hand: [unit("h1", 2), unit("h2", 6), unit("h3", 4)], deck: [unit("weak", 1), unit("star", 16), unit("mid", 9)], discard: [unit("back", 7)] },
    B: { ...s.sides.B, mulliganDone: true } } };
}
const show = (s: GameState, onAct = vi.fn(), onCancel = vi.fn()) => {
  render(<IdolSourceProvider source={{ idol: (id) => ({ id, name: id, rating: 80 }) as never, photo: () => undefined }}>
    <LeaderPick state={s} you="A" legal={legalActions(s, "A")} onAct={onAct} onCancel={onCancel} onInfo={() => {}} />
  </IdolSourceProvider>);
  return { onAct, onCancel };
};
const card = (id: string) => screen.getByRole("button", { name: new RegExp(`^${id}, strength`) });

describe("LeaderPick · Discard 2, take 1", () => {
  it("opens with the focus inside it, on Cancel (final review #5)", () => {
    show(game("discard2draw1"));
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Cancel" }));
  });

  it("shows the deck only after exactly 2 hand cards; a 3rd pick is ignored", () => {
    show(game("discard2draw1"));
    expect(screen.queryByRole("list", { name: "Your deck" })).toBeNull();
    const next = screen.getByRole("button", { name: "Next · take 1" }) as HTMLButtonElement;
    fireEvent.click(card("h1"));
    expect(next.disabled).toBe(true);
    fireEvent.click(card("h3"));
    fireEvent.click(card("h2"));
    expect(screen.getAllByRole("button", { pressed: true })).toHaveLength(2);
    fireEvent.click(next);
    expect(screen.getByRole("list", { name: "Your deck" }).textContent).toMatch(/star.*mid.*weak/);
  });

  it("Take sends the 2 picked cards and the target; Back and Cancel spend nothing", () => {
    const { onAct, onCancel } = show(game("discard2draw1"));
    fireEvent.click(card("h1"));
    fireEvent.click(card("h3"));
    fireEvent.click(screen.getByRole("button", { name: "Next · take 1" }));
    fireEvent.click(screen.getByRole("button", { name: "Back to step 1" }));
    fireEvent.click(screen.getByRole("button", { name: "Next · take 1" }));
    fireEvent.click(card("star"));
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onAct).not.toHaveBeenCalled();
    expect(onCancel).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: "Take star · discard 2" }));
    expect(onAct).toHaveBeenCalledWith({ type: "leader", side: "A", cardIds: ["h1", "h3"], targetId: "star" });
  });
});

describe("LeaderPick · one step", () => {
  it("Take a card back from your discard: pick then Take", () => {
    const { onAct } = show(game("recallDiscard"));
    fireEvent.click(card("back"));
    fireEvent.click(screen.getByRole("button", { name: "Take back" }));
    expect(onAct).toHaveBeenCalledWith({ type: "leader", side: "A", targetId: "back" });
  });
});
