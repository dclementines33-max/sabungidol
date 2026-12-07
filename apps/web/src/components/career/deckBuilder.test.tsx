// @vitest-environment jsdom
// Deck builder (Phase 3 Task 9): a tab per faction, the faction's + neutral cards, the deck rules shown live, Save.
import type { CardPool, Faction, LeaderAbility, SpecialKind, UnitCard } from "@sabung/gwent";
import { IdolSourceProvider } from "@sabung/ui";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DeckBuilder } from "./DeckBuilder";

const unit = (id: string, faction: UnitCard["faction"], strength = 5): UnitCard => ({ kind: "unit", id, idolId: id, name: id, group: null, faction, strength, rows: ["vocal"], hero: false, abilities: [] });
const KINDS: SpecialKind[] = ["fanchant", "dispatch", "standIn", "micFeedback", "smokeMachine", "powerCut", "soundCheck"];
const leader = (id: string, faction: Faction, ability: LeaderAbility) => ({ kind: "leader" as const, id, idolId: id, name: id, faction, ability });
const pool: CardPool = {
  units: [...Array.from({ length: 25 }, (_, i) => unit(`h${i}`, "hybe")), ...Array.from({ length: 25 }, (_, i) => unit(`s${i}`, "sm")), unit("n0", "neutral")],
  specials: KINDS.flatMap((k) => [1, 2, 3].map((n) => ({ kind: "special" as const, id: `${k}-${n}`, special: k }))),
  leaders: [leader("Lh", "hybe", "doubleRap"), leader("Ls", "sm", "peek3")],
};
const show = (saved: Record<string, { leaderId: string; cardIds: string[] }>, onSave = vi.fn()) => {
  render(<IdolSourceProvider source={{ idol: (id) => ({ id, name: id, rating: 80 }) as never, photo: () => undefined }}><DeckBuilder pool={pool} saved={saved} onSave={onSave} /></IdolSourceProvider>);
  return onSave;
};
const problems = () => screen.getByRole("list", { name: "Deck problems" }).textContent ?? "";
afterEach(cleanup);

describe("DeckBuilder", () => {
  it("a saved card that moved to another faction (part B) is dropped on load, not shown as a problem", () => {
    show({ hybe: { leaderId: "Lh", cardIds: [...Array.from({ length: 22 }, (_, i) => `h${i}`), "s0", "n0", "gone"] } });
    expect(problems()).not.toContain("belongs to");
  });

  it("the 22nd unit clears the minimum; Save waits until the deck is legal", () => {
    const onSave = show({ hybe: { leaderId: "Lh", cardIds: Array.from({ length: 21 }, (_, i) => `h${i}`) } });
    expect(problems()).toContain("Need at least 22 unit cards (you have 21)");
    expect((screen.getByRole("button", { name: "Save deck" }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "h21, strength 5" }));
    expect(problems()).not.toContain("Need at least 22");
    fireEvent.click(screen.getByRole("button", { name: "Save deck" }));
    expect(onSave).toHaveBeenCalledWith("hybe", { leaderId: "Lh", cardIds: [...Array.from({ length: 21 }, (_, i) => `h${i}`), "h21"] });
  });

  it("an 11th special shows the rule and blocks Save", () => {
    const specials = pool.specials.slice(0, 10).map((s) => s.id);
    show({ hybe: { leaderId: "Lh", cardIds: [...Array.from({ length: 22 }, (_, i) => `h${i}`), ...specials] } });
    fireEvent.click(within(screen.getByRole("group", { name: "Cards you can add" })).getAllByRole("button", { name: "Sound check" })[0]!);
    expect(problems()).toContain("At most 10 special cards (you have 11)");
    expect((screen.getByRole("button", { name: "Save deck" }) as HTMLButtonElement).disabled).toBe(true);
  });

  it("each faction tab has its own deck and only its own + neutral cards", () => {
    show({ hybe: { leaderId: "Lh", cardIds: Array.from({ length: 22 }, (_, i) => `h${i}`) }, sm: { leaderId: "Ls", cardIds: ["s0"] } });
    expect(screen.queryByRole("button", { name: "s0, strength 5" })).toBeNull();
    fireEvent.click(screen.getByRole("group", { name: "Faction" }).querySelector("button:nth-of-type(3)")!);
    expect(problems()).toContain("Need at least 22 unit cards (you have 1)");
    expect(screen.queryByRole("button", { name: "h0, strength 5" })).toBeNull();
    expect(screen.getByRole("button", { name: "n0, strength 5" })).toBeTruthy();
  });
});
